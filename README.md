# 小牙 · Heya

试玩版 **1214i**。从开场动画进入小镇，在蝴蝶结衣铺试装，或者到草坪散步、划船、钓鱼和拍摄。

## 换电脑继续开发

用有仓库权限的账号登录 GitHub Desktop，选择 **File → Clone Repository → URL**，粘贴 `https://github.com/aigcsusan-boop/little-duck-game.git`，然后用编辑器打开下载的文件夹。也可以在终端执行以下命令。

```sh
git clone https://github.com/aigcsusan-boop/little-duck-game.git
cd little-duck-game
```

切换设备前，请把当前修改提交并推送到 GitHub。另一台电脑上的已有副本可在工作区干净时用 **Fetch origin → Pull origin** 或 `git pull --ff-only` 更新。直接下载 ZIP 适合试玩，继续提交修改建议使用克隆。

## 本地启动

需要 Python 3 和支持 WebGL 2 的浏览器。游戏依赖和资源已随仓库提供，无需安装 npm 包。

- **macOS** 可双击仓库根目录的 `启动小牙.command`。也可以在仓库根目录执行 `zsh 启动小牙.command`。
- **Windows** 在仓库根目录打开 PowerShell，执行 `py -3 -m http.server 5186 --bind 127.0.0.1 --directory game`。
- **Linux 或 macOS** 在仓库根目录执行 `python3 -m http.server 5186 --bind 127.0.0.1 --directory game`。

启动后访问 [小牙开场](http://127.0.0.1:5186/heya.html?v=1214i)。请通过本地服务器打开游戏，直接双击 HTML 文件可能无法加载模块和模型。游玩时保留终端窗口，按 Ctrl+C 可停止服务。

## 操作

| 场景 | 操作 |
| --- | --- |
| 小镇 | 按 M 打开地图，选衣铺或草坪自动前往。Esc 收起地图 |
| 行走 | WASD 或方向键移动，双击同一方向并按住快走 |
| 草坪 | 轻点空格跳跃，长按跳远，快速按两次二连跳 |
| 小桥旁 | 按 E 上船或靠岸，按 F 抛竿，浮漂下沉时再按 F 收竿 |
| 划船 | R 切换正面和背面跟拍，正面跟拍时也可按住 W 继续划船 |
| 相机 | C 取景，拖动环视，滚轮缩放，P 拍照，V 开始或停止无声录像，Esc 退出 |

存档保存在当前浏览器。换设备后，金币、装扮进度和本地拍摄的文件不会随 Git 同步。

## 项目结构

- `game/heya.html` 是游戏入口，开场视频位于 `game/assets/intro.mp4`。
- `game/index.html`、`town.js`、`town-map.js` 和 `bows.js` 负责小镇、地图与试衣间。
- `game/meadow.html`、`game.js`、`river.js`、`fishing.js` 和 `studio.js` 负责草坪、划船、钓鱼与拍摄。
- `game/controls.mjs` 和 `game/movement.mjs` 负责输入和移动。装有 Node.js 的电脑可在仓库根目录运行 `node --test game/controls.test.mjs game/movement.test.mjs`。
- `game/assets/` 包含游戏用的 GLB 模型、PNG 图像和视频，音效由 `game/sound.js` 生成。高精度建模原稿与制作过程备份单独保留。
- `game/vendor/` 包含 Three.js 及其加载器，许可见 [vendor/LICENSE](game/vendor/LICENSE)。
