"""Two independent clients against the actual launcher, including a real 60 s expiry."""

import json
import secrets
import sys
import threading
import time
from functools import partial
from http.client import HTTPConnection
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
from launch import GAME, Handler, Host


def check(address):
    a, b = (HTTPConnection(*address, timeout=4) for _ in range(2))
    headers = {"Origin": "http://%s:%d" % address, "Content-Type": "application/json"}

    def post(client, data, expected=200):
        client.request("POST", "/api/room", json.dumps(data), headers)
        response = client.getresponse()
        result = json.loads(response.read())
        assert response.status == expected, (data["op"], response.status, expected)
        if expected != 200:
            assert set(result) == {"error"} and result["error"]
        return result

    def auth(player):
        return {"code": player["code"], "token": player["token"]}

    try:
        create = dict(op="create", game="hammer", avatar="dash", profile=secrets.token_hex(8))
        host = post(a, create)
        join = dict(op="join", game="hammer", avatar="bloom", profile=secrets.token_hex(16),
                    code=host["code"])
        guest = post(b, join)
        assert host["id"] == guest["host"] != guest["id"]
        origin = time.monotonic()
        cursor = 0
        for tick in range(24):
            time.sleep(max(0, origin + tick / 8 - time.monotonic()))
            frame = post(a, dict(op="sync", **auth(host), after=0, state={"x": tick},
                                 world={"tick": tick}, events=[{"kind": "play", "data": tick}]))
            assert len(frame["players"]) == 2
            if tick:
                assert frame["players"][1]["state"]["input"] == last_input
            if 6 <= tick < 14:
                b.close()
                continue
            last_input = tick
            snap = post(b, dict(op="sync", game="hammer", **auth(guest), after=cursor,
                                state={"input": tick}, events=[{"kind": "skill", "data": tick}]))
            assert snap["world"] == {"tick": tick}
            assert [e["seq"] for e in snap["events"]] == list(range(cursor + 1, snap["cursor"] + 1))
            assert all(e["from"] == (guest if e["kind"] == "skill" else host)["id"]
                       for e in snap["events"])
            cursor = snap["cursor"]
        assert cursor == 40
        print("PASS 8 Hz, 24 host frames, 16 guest inputs, one-second gap, 40 ordered events", flush=True)

        # Both clocks advance together. Keep the first host alive while the
        # guest and a separate room's host go completely idle.
        idle_host = post(b, {**create, "profile": join["profile"]})
        b.close()
        start = time.monotonic()
        poll = dict(op="sync", **auth(host), state={}, after=cursor)
        for elapsed in (15, 30, 45, 58, 60.5):
            time.sleep(max(0, start + elapsed - time.monotonic()))
            players = post(a, poll)["players"]
            assert len(players) == (2 if elapsed < 60 else 1)
        post(b, dict(op="sync", **auth(guest), state={}, after=cursor), 403)
        post(b, dict(op="sync", **auth(idle_host), state={}, after=0), 404)
        fresh = post(b, join)
        assert fresh["id"] == guest["id"] and fresh["token"] != guest["token"]
        post(b, dict(op="leave", **auth(guest)), 403)
        assert len(post(a, poll)["players"]) == 2
        assert post(a, dict(op="leave", game="hammer", **auth(host))) == {"ok": True}
        post(b, dict(op="sync", **auth(fresh), state={}, after=cursor), 404)
        print("PASS real timeout, new credentials, stale leave rejected, host dissolution")
    finally:
        a.close()
        b.close()


if __name__ == "__main__":
    if not __debug__:
        raise SystemExit("Run without -O to enable all assertions.")
    with Host(("127.0.0.1", 0), partial(Handler, directory=str(GAME))) as server:
        worker = threading.Thread(target=server.serve_forever, args=(0.05,))
        worker.start()
        try:
            check(server.server_address)
        finally:
            server.shutdown()
            worker.join()
    print("Closed loopback listener.")
