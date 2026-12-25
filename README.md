# 小牙 · Heya

完整版 **2026.12.22.1**。开场、小镇、山野、庄园和云泡秘境已整合。衣铺使用可扩容的立体玻璃展柜，花房有三种立体花材，小牙会随动作改变表情。新版裱花可绕开糖饰，支持各层侧面和底边，可继续编辑 2026.12.16.2 的蛋糕。

## 换电脑继续开发

用有仓库权限的账号登录 GitHub Desktop，选择 **File → Clone Repository → URL**，粘贴 `https://github.com/wang3043029887-hub/little-duck-game.git`，然后用编辑器打开下载的文件夹。也可以在终端执行以下命令。

```sh
git clone https://github.com/wang3043029887-hub/little-duck-game.git
cd little-duck-game
```

切换设备前，请把当前修改提交并推送到 GitHub。另一台电脑上的已有副本可在工作区干净时用 **Fetch origin → Pull origin** 或 `git pull --ff-only` 更新。首次克隆私有仓库时，请使用有访问权限的 GitHub 账号。

## 本地启动

请使用支持 WebGL 2 的浏览器。游戏依赖和资源已随仓库提供，无需安装 npm 包。

- **Windows x64** 双击根目录的 `启动小牙.cmd`，使用自带 Python 运行环境。可在服务开启后[进入游戏](http://127.0.0.1:52992/heya.html)。
- **macOS** 安装 Python 3.12 后在仓库目录执行 `zsh 启动小牙.command`。沿用原 Mac 端口 5186。
- **Linux** 安装 Python 3.12 后在仓库目录执行 `python3 -B launch.py`。

启动后保留终端窗口，按 Ctrl+C 停止。要沿用旧浏览器存档，请保持原来的浏览器、主机名与端口。例如之前在 5186 端口游玩，可在 Windows 项目目录的 PowerShell 中运行 `.\启动小牙.cmd --port 5186`。局域网功能仅在可信网络使用，见[玩法说明](开始玩.txt)和[庄园指南](庄园指南.md)。

## 继续开发

直接修改仓库内的源码和素材。小镇、花房、衣铺和烘焙屋在 `game/`，庄园与秘境在 `game/manor/`。本机启动器和联机房间逻辑分别在 `launch.py` 和 `rooms.py`。浏览器存档、个人聊天记录及制作过程中的备份不会随 Git 迁移。

在仓库根目录使用 Node.js 24 和完整的 Python 3.12 运行测试。Windows 自带的精简 Python 仅用于玩游戏，运行房间测试请用单独安装的 Python。

```sh
node --test "game/*.test.mjs" "game/manor/*.test.mjs" "checks/*.test.mjs"
python -B -I checks/rooms/test_rooms.py
```

### 浏览器回归测试
需要桌面 Chrome 和 Playwright。在仓库根目录运行以下命令，脚本会启动临时单机服务并使用独立存档，测试开场、场景切换、购买、烘焙、送礼和旧版草稿。
```sh
npm install --no-save --no-package-lock playwright
node checks/browser/run.cjs
```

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
