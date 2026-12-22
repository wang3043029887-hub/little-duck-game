"""Run directly with python -B test_rooms.py. All sockets stay on loopback."""

import json
import sys
import threading
import unittest
from concurrent.futures import ThreadPoolExecutor
from contextlib import contextmanager
from functools import partial
from http.client import HTTPConnection
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from unittest.mock import patch

HERE = Path(__file__).resolve().parent
sys.dont_write_bytecode = True
sys.path.insert(0, str(HERE.parents[1]))
import rooms


class GameHandler(rooms.RoomAPI, SimpleHTTPRequestHandler):
    def log_message(self, template, *args):
        self.server.logs.append(template % args)


class LocalServer(ThreadingHTTPServer):
    allow_reuse_address = False
    request_queue_size = 16


@contextmanager
def local_server():
    handler = partial(GameHandler, directory=str(HERE))
    with LocalServer(("127.0.0.1", 0), handler) as server:
        server.logs = []
        worker = threading.Thread(target=server.serve_forever, args=(0.01,))
        worker.start()
        try:
            yield server
        finally:
            server.shutdown()
            worker.join()


def encode(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8")


def identity(number=1):
    return {"avatar": ("dash", "bloom", "frost")[(number - 1) % 3],
            "profile": f"{number:016x}" if number % 2 else f"{number:032x}"}


def sync(player, **changes):
    return {"op": "sync", "code": player["code"], "token": player["token"],
            "state": {}, "after": 0, "events": [], **changes}


def leave(player):
    return {"op": "leave", "code": player["code"], "token": player["token"]}


class RoomTests(unittest.TestCase):
    def setUp(self):
        context = local_server()
        self.server = context.__enter__()
        self.addCleanup(context.__exit__, None, None, None)

    def request(self, body, *, server=None, path="/api/room", headers=None):
        client = HTTPConnection(*(server or self.server).server_address, timeout=4)
        try:
            client.putrequest("POST", path)
            if headers is None:
                headers = [("Content-Type", "application/json"), ("Content-Length", str(len(body)))]
            for name, value in headers:
                client.putheader(name, value)
            client.endheaders(body)
            response = client.getresponse()
            self.assertEqual(response.headers.get_content_type(), "application/json")
            self.assertEqual(response.getheader("Cache-Control"), "no-store")
            payload = response.read()
            self.assertEqual(len(payload), int(response.getheader("Content-Length")))
            result = json.loads(payload.decode("utf-8"))
            if response.status != 200:
                self.assertTrue(400 <= response.status < 500)
                self.assertEqual(set(result), {"error"})
                self.assertRegex(result["error"], "[一-龥]")
            return response.status, result
        finally:
            client.close()

    def post(self, body, expected=200, **options):
        status, reply = self.request(encode(body), **options)
        self.assertEqual(status, expected)
        return reply

    def enter(self, number=1, code=None, expected=200):
        body = {"op": "create", **identity(number)}
        if code is not None:
            body.update(op="join", code=code)
        result = self.post(body, expected)
        if expected == 200:
            self.assertEqual(set(result), {"code", "host", "id", "token"})
            self.assertRegex(result["code"], r"^[0-9]{6}$")
            self.assertGreaterEqual(len(result["token"]), 32)
            self.assertNotEqual(result["id"], body["profile"])
            if code is None:
                self.assertEqual(result["host"], result["id"])
            else:
                self.assertEqual(result["code"], code)
        return result

    def test_invitation_reentry_and_dissolution(self):
        host = self.enter()
        code = host["code"]
        guest = self.enter(2, code)
        self.assertEqual(guest["host"], host["id"])
        self.enter(1, code, 409)
        self.enter(2, code, 409)
        for number in (3, 4):
            self.enter(number, code)
        self.enter(5, code, 409)
        snapshot = self.post(sync(host))
        self.assertEqual(set(snapshot), {"host", "players", "world", "events", "cursor"})
        self.assertEqual(snapshot["host"], host["id"])
        self.assertEqual(len(snapshot["players"]), 4)
        self.assertIsNone(snapshot["world"])
        for player in snapshot["players"]:
            self.assertEqual(set(player), {"id", "avatar", "state"})
        self.assertEqual(self.post(leave(guest)), {"ok": True})
        new_guest = self.enter(2, code)
        self.assertEqual(new_guest["id"], guest["id"])
        self.assertNotEqual(new_guest["token"], guest["token"])
        self.post(sync(guest), 403)
        self.post(leave(guest), 403)
        self.assertEqual(self.post(leave(host)), {"ok": True})
        self.post(sync(new_guest), 404)
        self.enter(2, code, 404)
        new_host = self.enter()
        self.assertEqual(new_host["id"], host["id"])
        self.assertNotEqual(new_host["token"], host["token"])

    def test_credentials_and_server_isolation(self):
        host, other = self.enter(), self.enter()
        self.assertNotEqual(host["code"], other["code"])
        self.post(sync(host, code=other["code"]), 403)
        for bad in (identity()["profile"], host["id"], "", None, [], {}):
            self.post(sync(host, token=bad, **identity()), 403)
            self.post({**leave(host), "token": bad, **identity()}, 403)
        with local_server() as second:
            self.post(sync(host), 404, server=second)
        self.post(sync(host))
        self.post({}, 404, path="/api/room?token=" + host["token"])
        self.assertFalse(any(host["token"] in line for line in self.server.logs))

    def test_opaque_values_authority_and_event_sender(self):
        host = self.enter()
        guest = self.enter(2, host["code"])
        world = {"田": [{"x": -0.25, "花": "🌷"}, True, None]}
        self.post(sync(host, world=world, state=["甲", False, None]))
        self.post(sync(guest, world=None, host=guest["id"], **identity()), 403)
        event = {"kind": "water", "data": [0, "水", None], "seq": 900, "from": host["id"]}
        snap = self.post(sync(guest, state=False, events=[event], id=host["id"]))
        self.assertEqual(snap["world"], world)
        self.assertEqual(snap["players"], [
            {"id": host["id"], "avatar": "dash", "state": ["甲", False, None]},
            {"id": guest["id"], "avatar": "bloom", "state": False},
        ])
        self.assertEqual(snap["events"], [{**event, "seq": 1, "from": guest["id"]}])
        self.assertEqual(snap["cursor"], 1)
        self.assertEqual(self.post(sync(host))["events"], snap["events"])
        self.assertEqual(self.post(sync(host, after=1))["events"], [])
        self.assertEqual(self.post(sync(host, state=None))["world"], world)
        self.assertIsNone(self.post(sync(host, world=None))["world"])

    def test_event_history_and_cursor(self):
        host = self.enter()
        guest = self.enter(2, host["code"])
        kinds = "wave like friend water play ready shot skill cheer bye".split()
        for batch in range(11):
            events = [{"kind": kind, "data": i} for i, kind in enumerate(kinds)]
            snap = self.post(sync(host, events=events, after=batch * 10))
            self.assertEqual(snap["cursor"], (batch + 1) * 10)
            self.assertEqual([e["kind"] for e in snap["events"]], kinds)
        for after in (0, 10, 88, 109, 110, 111):
            snap = self.post(sync(guest, after=after))
            self.assertEqual([e["seq"] for e in snap["events"]], list(range(max(after, 10) + 1, 111)))
            self.assertEqual(snap["cursor"], 110)

    def test_invalid_batch_is_atomic(self):
        host = self.enter()
        guest = self.enter(2, host["code"])
        self.post(sync(host, state="原状态", world=123))
        good = {"kind": "wave", "data": {}}
        for bad in (None, {}, [None], [good] * 11, [good, {"kind": "Wave", "data": {}}],
                    [good, {"kind": "like"}], [{"kind": [], "data": 0}]):
            self.post(sync(host, world=0, state=0, events=bad), 400)
        for after in (-1, None, True, 0.5, "0", []):
            self.post(sync(host, after=after), 400)
        for key in ("state", "after"):
            body = sync(host)
            del body[key]
            self.post(body, 400)
        self.post(sync(host, events=[good, {**good, "data": "x" * 1023}]), 413)
        snapshot = self.post(sync(guest))
        self.assertEqual(snapshot["cursor"], 0)
        self.assertEqual(snapshot["players"][0]["state"], "原状态")
        self.assertEqual(snapshot["world"], 123)

    def test_utf8_byte_limits(self):
        host = self.enter()
        # Each quoted string takes two more bytes than its contents.
        state = "牙" * 5460 + "a"
        world = "x" * (25 * 1024 - 3)
        data = "x" * 1022
        event = {"kind": "play", "data": data}
        self.assertEqual(len(encode(state)), 16 * 1024 - 1)
        self.post(sync(host, state=state, world=world, events=[event]))
        self.post(sync(host, state=state + "a"), 413)
        self.post(sync(host, world=world + "a"), 413)
        self.post(sync(host, events=[{**event, "data": data + "a"}]), 413)
        exact = encode(sync(host)).ljust(50 * 1024, b" ")
        self.assertEqual(self.request(exact)[0], 200)
        self.assertEqual(self.request(exact + b" ")[0], 413)

    def test_invalid_fields_and_json(self):
        create = {"op": "create", **identity()}
        for profile in ("a" * 15, "9" * 17, "0" * 31, "A" * 16, "g" * 32, [], None):
            self.post({**create, "profile": profile}, 400)
        for avatar in ("Dash", "", None, [], 1):
            self.post({**create, "avatar": avatar}, 400)
        for code in (123456, "１２３４５６", "12345", "1234567", "", None, {}):
            self.post({**create, "op": "join", "code": code}, 400)
        for body in (None, [], {}, {"op": []}, {**create, "op": "Create"}):
            self.post(body, 400)
        for raw in (b"", b"{", b"\xff", b"[" * 1500 + b"]" * 1500,
                    b'{"n":NaN}', b'{"n":Infinity}'):
            self.assertEqual(self.request(raw)[0], 400)
        host = self.enter()
        invalid = json.dumps(sync(host, state="\ud800")).encode("ascii")
        self.assertEqual(self.request(invalid)[0], 400)
        self.post(sync(host))

    def test_http_headers_and_same_origin(self):
        body = encode({"op": "create", **identity()})
        mime = ("Content-Type", "application/json; charset=UTF-8")
        length = ("Content-Length", str(len(body)))
        origin = ("Origin", "http://%s:%s" % self.server.server_address)
        for headers, expected in [
            ([mime, length, origin], 200), ([mime, length], 200),
            ([mime, length, origin, origin], 403),
            ([mime, length, origin, ("Host", "other")], 403),
            ([length], 415), ([length, ("Content-Type", "text/plain")], 415),
            ([length, mime, mime], 415), ([mime], 411), ([mime, length, length], 411),
            ([mime, ("Content-Length", "-1")], 411),
            ([mime, length, ("Transfer-Encoding", "chunked")], 411),
        ]:
            self.assertEqual(self.request(body, headers=headers)[0], expected)
        for value in ("null", "http://local.invalid", "http://127.0.0.1",
                      origin[1].replace("http:", "https:"), origin[1] + ":80", origin[1] + "/"):
            headers = [mime, length, ("Origin", value)]
            self.assertEqual(self.request(body, headers=headers)[0], 403)
        self.assertEqual(self.request(body, path="/api/Room")[0], 404)

    def test_expiry_and_room_limit(self):
        with patch.object(rooms, "time") as clock, patch.object(rooms, "_MAX_ROOMS", 2):
            clock.monotonic.return_value = 0
            host = self.enter()
            guest = self.enter(2, host["code"])
            idle = self.enter(3)
            self.enter(4, expected=429)
            clock.monotonic.return_value = 59
            self.assertEqual(len(self.post(sync(host))["players"]), 2)
            clock.monotonic.return_value = 60
            self.enter(4)
            self.post(sync(idle), 404)
            self.post(sync(guest), 403)
            clock.monotonic.return_value = 61
            new_guest = self.enter(2, host["code"])
            self.assertEqual(guest["id"], new_guest["id"])
            clock.monotonic.return_value = 119
            self.post(sync(new_guest), 404)

    def test_simultaneous_join_and_sync(self):
        host = self.enter()
        start = threading.Barrier(8, timeout=5)

        def join(i):
            start.wait()
            return self.request(encode({"op": "join", "code": host["code"], **identity(i)}))

        def play(player):
            cursor = 0
            for tick in range(8):
                start.wait()
                event = {"kind": "ready", "data": tick}
                reply = self.post(sync(player, state=tick, events=[event], after=cursor))
                self.assertEqual(len(reply["players"]), 4)
                self.assertEqual([e["seq"] for e in reply["events"]],
                                 list(range(cursor + 1, reply["cursor"] + 1)))
                cursor = reply["cursor"]

        with ThreadPoolExecutor(max_workers=8) as pool:
            results = list(pool.map(join, range(2, 10)))
            self.assertEqual(sorted(status for status, _ in results), [200] * 3 + [409] * 5)
            players = [host] + [reply for status, reply in results if status == 200]
            start = threading.Barrier(4, timeout=5)
            list(pool.map(play, players))
        snapshot = self.post(sync(host, state=7))
        self.assertEqual(snapshot["cursor"], 32)
        self.assertEqual([p["state"] for p in snapshot["players"]], [7] * 4)
        for player in players:
            self.assertEqual([e["data"] for e in snapshot["events"] if e["from"] == player["id"]],
                             list(range(8)))

    def test_static_get_still_works(self):
        client = HTTPConnection(*self.server.server_address, timeout=4)
        try:
            client.request("GET", "/test_rooms.py")
            response = client.getresponse()
            self.assertEqual(response.status, 200)
            self.assertEqual(response.read(), Path(__file__).read_bytes())
        finally:
            client.close()


if __name__ == "__main__":
    unittest.main(verbosity=2)
