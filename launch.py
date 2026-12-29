"""Start the local 3D game. LAN play is opt-in and serves only the game directory."""
import argparse
import ipaddress
import os
from functools import partial
from http.client import HTTPConnection, HTTPException
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import socket
import subprocess
import sys
from urllib.parse import urlsplit
import webbrowser

BASE = Path(__file__).resolve().parent
sys.path.insert(0, str(BASE))
from rooms import RoomAPI

GAME = BASE / "game"
ENTRY = "/heya.html"
RELEASE = "2026.12.29.2"
VERSION = ("heya-complete-" + RELEASE).encode("ascii")

class Host(ThreadingHTTPServer):
    allow_reuse_address = False
    request_queue_size = 48
    daemon_threads = True

class Handler(RoomAPI, SimpleHTTPRequestHandler):
    extensions_map = {**SimpleHTTPRequestHandler.extensions_map,
        ".mjs":"text/javascript", ".js":"text/javascript", ".glb":"model/gltf-binary",
        ".png":"image/png", ".webp":"image/webp", ".mp4":"video/mp4"}

    def do_GET(self):
        path = urlsplit(self.path).path
        if path == "/api/manor":
            self.send_response(200)
            self.send_header("Content-Type","text/plain")
            self.send_header("Content-Length",str(len(VERSION)))
            self.end_headers()
            self.wfile.write(VERSION)
            return
        if path == "/":
            self.path = ENTRY
        return super().do_GET()

    def end_headers(self):
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Referrer-Policy","same-origin")
        self.send_header("Cache-Control","no-cache")
        super().end_headers()

    def list_directory(self, path):
        self.send_error(404)

    def log_request(self, code="-", size="-"):
        pass

    def copyfile(self, source, outputfile):
        try:
            return super().copyfile(source,outputfile)
        except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError):
            return

def local_addresses():
    try:
        addresses=socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET)
    except OSError:
        return []
    nets = [ipaddress.ip_network(x) for x in ("192.168.0.0/16","10.0.0.0/8","172.16.0.0/12")]
    return sorted({a[4][0] for a in addresses if any(ipaddress.ip_address(a[4][0]) in n for n in nets)})

def is_ours(addr,port):
    conn=HTTPConnection(addr,port,timeout=1)
    try:
        conn.request("GET","/api/manor")
        tag = conn.getresponse().read(96)
        if tag != VERSION:
            return False
        conn.close()
        expected = (GAME / "heya.html").read_bytes()
        conn.request("GET", ENTRY)
        res = conn.getresponse()
        return res.status == 200 and res.read(len(expected)+1) == expected
    except (OSError,HTTPException):
        return False
    finally:
        conn.close()

def show(url):
    for key in ("PROGRAMFILES(X86)","PROGRAMFILES","LOCALAPPDATA"):
        if key not in os.environ:
            continue
        for path in ("Microsoft/Edge/Application/msedge.exe","Google/Chrome/Application/chrome.exe"):
            exe=Path(os.environ[key]) / path
            if exe.is_file():
                try:
                    subprocess.Popen([str(exe),"--app="+url,"--window-size=1420,890"])
                    return
                except OSError:
                    continue
    webbrowser.open(url)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument("--lan",action="store_true")
    parser.add_argument("--no-browser",action="store_true")
    parser.add_argument("--port",type=int)
    entry=parser.add_mutually_exclusive_group()
    entry.add_argument("--town",action="store_true",help="直接进入小镇")
    entry.add_argument("--fair",action="store_true",help="直接打开麦芽街游园会，沿用原地址和存档")
    entry.add_argument("--hammer",action="store_true",help="直接打开星锤试炼，沿用原地址和存档")
    entry.add_argument("--manor",action="store_true",help="直接进入庄园，沿用原地址和存档")
    entry.add_argument("--phone",action="store_true",help="打开画质、设备实测与同网试玩入口，搭配 --lan 供手机扫码")
    opts=parser.parse_args()
    port=opts.port or (52993 if opts.lan else 52992)
    host="127.0.0.1"
    if opts.lan:
        choices=local_addresses()
        if not choices:
            raise SystemExit("没有找到局域网地址，请连接同一个家庭网络后再试。")
        print("仅在可信任的局域网里使用。运行期间，同网段设备可以访问游戏页面。")
        for i,item in enumerate(choices):
            print(i+1,item)
        idx=input("输入本机局域网地址的序号，直接回车选第一个。") if len(choices)>1 else ""
        if idx and (not idx.isdigit() or not 1<=int(idx)<=len(choices)):
            raise SystemExit("地址序号不正确。")
        host=choices[int(idx or "1")-1]
    for entry_file in ("heya.html","index.html","manor.html","meadow.html","hammer.html","hammer/play.js","phone.html","phone.js","home-shelf.mjs","hammer/pair.js"):
        if not (GAME/entry_file).is_file():
            raise SystemExit(f"缺少 game/{entry_file}，请从完整游戏文件夹启动。")
    page="/index.html" if opts.town else "/manor.html" if opts.manor or opts.lan else ENTRY
    if opts.fair:
        page="/index.html?fair=open"
    if opts.hammer:
        page="/hammer.html"
    if opts.phone:
        page="/phone.html"
    url=f"http://{host}:{port}"+page
    try:
        server=Host((host,port),partial(Handler,directory=str(GAME)))
    except OSError:
        if not is_ours(host,port):
            raise
        print("小牙完整版已经开启",url)
        if not opts.no_browser:
            show(url)
        return
    with server:
        print("小牙 · 完整版",RELEASE,url)
        if opts.phone and opts.lan:
            print("请手机连接同一可信 Wi-Fi，扫描本页二维码。双人精英需一人建房，另一人输入六位房间码。")
        elif opts.lan:
            print("联机时请朋友打开上面的地址，点双鸭图标，输入房间码。")
        else:
            print("本机试玩。可在两个窗口中联机。手机扫码请另用“启动手机试玩.cmd”。")
        print("请保留此窗口。按 Ctrl+C 停止。")
        if not opts.no_browser:
            show(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

if __name__=="__main__":
    main()
