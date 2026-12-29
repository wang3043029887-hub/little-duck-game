"""In-memory room API for class GameHandler(RoomAPI, SimpleHTTPRequestHandler)."""

import hashlib
import json
import re
import secrets
import threading
import time
from collections import deque
from dataclasses import dataclass, field


_MAX_ROOMS = 128
_TIMEOUT = 60
_MAX_BODY = 50 * 1024
_CAPACITY = {"manor": 4, "hammer": 2}
_AVATARS = ("dash", "bloom", "frost")
_KINDS = ("wave", "like", "friend", "water", "play", "ready", "shot", "skill", "cheer", "bye")
_AUTHORITY = r"(?:[a-z0-9._-]+|\[[0-9a-f:]+\])(?::[0-9]{1,5})?"
_LOCK = threading.Lock()


class _Error(Exception):
    def __init__(self, status, message):
        super().__init__(message)
        self.status = status


def _encode(value):
    return json.dumps(value, ensure_ascii=False, allow_nan=False, separators=(",", ":")).encode("utf-8")


def _invalid_constant(_):
    raise _Error(400, "JSON格式无效")


def _check_size(value, limit, message):
    if len(_encode(value)) > limit:
        raise _Error(413, message)


@dataclass
class _Player:
    id: str
    avatar: str
    seen: float
    state: object = field(default_factory=dict)

    def public(self):
        return {"id": self.id, "avatar": self.avatar, "state": self.state}


@dataclass
class _Room:
    host: str
    game: str
    players: dict = field(default_factory=dict)  # keyed by private token
    world: object = None
    events: deque = field(default_factory=lambda: deque(maxlen=100))
    cursor: int = 0

    def sync(self, player, body, now):
        after = body.get("after")
        events = body.get("events", [])
        if type(after) is not int or after < 0:
            raise _Error(400, "事件序号无效")
        if "state" not in body:
            raise _Error(400, "缺少玩家状态")
        _check_size(body["state"], 16 * 1024 - 1, "玩家状态过大")
        if "world" in body:
            if player.id != self.host:
                raise _Error(403, "只有房主能更新世界")
            _check_size(body["world"], 25 * 1024 - 1, "世界数据过大")
        if not isinstance(events, list) or len(events) > 10:
            raise _Error(400, "每次最多发送10条事件")
        for event in events:
            if not isinstance(event, dict) or event.get("kind") not in _KINDS or "data" not in event:
                raise _Error(400, "事件格式无效")
            _check_size(event["data"], 1024, "事件数据过大")

        # Validate the entire batch before committing anything. Replace opaque JSON
        # values wholesale so a snapshot remains valid after releasing the lock.
        player.seen = now
        player.state = body["state"]
        if "world" in body:
            self.world = body["world"]
        for event in events:
            self.cursor += 1
            self.events.append({"seq": self.cursor, "from": player.id,
                                "kind": event["kind"], "data": event["data"]})
        return {"host": self.host, "players": [p.public() for p in self.players.values()],
                "world": self.world, "events": [e for e in self.events if e["seq"] > after],
                "cursor": self.cursor}


def _expire(rooms, now):
    # Sweep on access, including before capacity checks. No worker outlives the server.
    for code, room in list(rooms.items()):
        for token, player in list(room.players.items()):
            if now - player.seen >= _TIMEOUT:
                if player.id == room.host:
                    del rooms[code]
                    break
                del room.players[token]


def _dispatch(rooms, body):
    op = body.get("op")
    if op not in ("create", "join", "sync", "leave"):
        raise _Error(400, "操作无效")
    game = body.get("game", "manor")
    if not isinstance(game, str) or game not in _CAPACITY:
        raise _Error(400, "游戏类型无效")
    now = time.monotonic()
    _expire(rooms, now)
    if op != "create":
        code = body.get("code")
        if not isinstance(code, str) or not re.fullmatch("[0-9]{6}", code):
            raise _Error(400, "请输入六位房间码")
        room = rooms.get(code)
        # A join must match the game. Existing sync/leave clients only send code and token.
        check_game = op == "join" or "game" in body
        if room is None or (check_game and room.game != game):
            raise _Error(404, "房间不存在或已解散")

    if op in ("create", "join"):
        avatar, profile = body.get("avatar"), body.get("profile")
        if avatar not in _AVATARS:
            raise _Error(400, "头像无效")
        if not isinstance(profile, str) or not re.fullmatch("(?:[0-9a-f]{16}){1,2}", profile):
            raise _Error(400, "玩家标识无效")
        public_id = hashlib.sha256(profile.encode("ascii")).hexdigest()[:16]
        if op == "create":
            if len(rooms) >= _MAX_ROOMS:
                raise _Error(429, "房间过多，请稍后再试")
            code = f"{secrets.randbelow(1_000_000):06d}"
            while code in rooms:
                code = f"{secrets.randbelow(1_000_000):06d}"
            room = rooms[code] = _Room(public_id, game)
        elif any(p.id == public_id for p in room.players.values()):
            raise _Error(409, "你已在房间中")
        elif len(room.players) >= _CAPACITY[room.game]:
            raise _Error(409, "房间已满")
        token = secrets.token_urlsafe(32)
        room.players[token] = _Player(public_id, avatar, now)
        return {"code": code, "token": token, "id": public_id, "host": room.host}

    token = body.get("token")
    if not isinstance(token, str) or token not in room.players:
        raise _Error(403, "入房凭证无效或已过期")
    player = room.players[token]
    if op == "leave":
        if player.id == room.host:
            del rooms[code]
        else:
            del room.players[token]
        return {"ok": True}
    return room.sync(player, body, now)


def _check_origin(headers):
    origins = headers.get_all("Origin", [])
    if not origins:
        return  # Non-browser clients may omit Origin.
    hosts = headers.get_all("Host", [])
    if len(origins) == len(hosts) == 1:
        host, origin = hosts[0].lower(), origins[0].lower()
        if re.fullmatch(_AUTHORITY, host) and re.fullmatch("http://" + _AUTHORITY, origin):
            if origin.removesuffix(":80") == "http://" + host.removesuffix(":80"):
                return
    raise _Error(403, "只允许同源请求")


class RoomAPI:
    """Mix in before SimpleHTTPRequestHandler on a plain HTTP server."""

    def _read_room_request(self):
        if self.path != "/api/room":
            raise _Error(404, "接口不存在")
        _check_origin(self.headers)
        if (len(self.headers.get_all("Content-Type", [])) != 1
                or self.headers.get_content_type() != "application/json"):
            raise _Error(415, "请发送JSON数据")
        lengths = self.headers.get_all("Content-Length", [])
        if "Transfer-Encoding" in self.headers or len(lengths) != 1 or not re.fullmatch("[0-9]+", lengths[0]):
            raise _Error(411, "请提供有效报文长度")
        size = int(lengths[0])
        if size > _MAX_BODY:
            raise _Error(413, "报文过大")
        timeout = self.connection.gettimeout()
        try:
            self.connection.settimeout(5)
            raw = self.rfile.read(size)
        finally:
            self.connection.settimeout(timeout)
        if len(raw) != size:
            raise _Error(400, "报文不完整")
        body = json.loads(raw.decode("utf-8"), parse_constant=_invalid_constant)
        if not isinstance(body, dict):
            raise _Error(400, "请求格式无效")
        return body

    def _discard_rejected_body(self):
        # A rejected header can race a separate body write. Closing with bytes
        # still in flight can reset the connection on Windows before the 4xx arrives.
        # The response is already sent. Never parse or trust the rejected framing.
        self.wfile.flush()
        remaining = _MAX_BODY + 1
        deadline = time.monotonic() + 0.1
        try:
            while remaining and (wait := deadline - time.monotonic()) > 0:
                self.connection.settimeout(wait)
                chunk = self.rfile.read1(min(8192, remaining))
                if not chunk:
                    break
                remaining -= len(chunk)
        except OSError:
            pass  # Client disconnected or the brief grace period ended.

    def do_POST(self):
        try:
            body = self._read_room_request()
            with _LOCK:
                rooms = vars(self.server).setdefault("_yaya_rooms", {})
                reply = _dispatch(rooms, body)
            status, payload = 200, _encode(reply)
        except _Error as error:
            status, payload = error.status, _encode({"error": str(error)})
        except (ValueError, RecursionError):
            status, payload = 400, _encode({"error": "JSON格式无效"})
        except TimeoutError:
            status, payload = 408, _encode({"error": "请求超时"})

        # Skip the default request-line log, even for malformed URLs containing secrets.
        self.send_response_only(status)
        self.send_header("Date", self.date_time_string())
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(payload)))
        if status >= 400:
            self.send_header("Connection", "close")
        self.end_headers()
        self.wfile.write(payload)
        if status >= 400:
            self._discard_rejected_body()
