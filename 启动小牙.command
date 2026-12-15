#!/bin/zsh
root="${0:A:h}"
if [[ -f "$root/little-duck-game/game/heya.html" ]]; then
  cd "$root/little-duck-game/game" || exit 1
elif [[ -f "$root/game/heya.html" ]]; then
  cd "$root/game" || exit 1
else
  echo '找不到小牙游戏文件。请将启动器和游戏文件夹放在一起。'
  exit 1
fi
url='http://127.0.0.1:5186/heya.html?v=1214i'
ready() {
  curl -fs --max-time 2 "$url" | cmp -s - heya.html
}
if ready; then
  open "$url"
  exit 0
fi
if ! command -v python3 >/dev/null; then
  echo '启动本机游戏需要 Python 3。'
  exit 1
fi
python3 -m http.server 5186 --bind 127.0.0.1 &
server=$!
trap 'kill "$server" 2>/dev/null' EXIT
for n in {1..30}; do
  sleep 0.2
  if ready; then
    echo '游戏已启动，游玩时请保留这个窗口。按 Control+C 停止服务。'
    open "$url"
    wait "$server"
    exit
  fi
  kill -0 "$server" 2>/dev/null || break
done
echo '启动失败，请检查 5186 端口是否被其他程序占用。'
exit 1
