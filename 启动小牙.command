#!/bin/zsh
set -eu
cd "${0:A:h}"
if ! command -v python3 >/dev/null; then
  echo '请安装 Python 3.12 后重试。'
  exit 1
fi
exec python3 -B -X utf8 launch.py --port 5186 "$@"
