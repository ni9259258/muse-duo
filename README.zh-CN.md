# MuseDuo

[English](README.md) | [简体中文](README.zh-CN.md)

<p align="center"><img src="assets/how-to-use.png" alt="MuseDuo 操作步骤" width="520"></p>


多账号 Muse 桌面工作台（Windows）：多个 Muse 账号同时登录、互不串号，
一键切换，也可左右双屏同看两个账号。

> **非官方声明**：MuseDuo 是第三方开源桌面外壳，与 Meta / Muse 官方无关。
> 它只是把 muse.ai 网页装进互相隔离的窗口里；账号、订阅、对话数据都在
> Muse 官方服务器上。使用须遵守 Muse 的服务条款。

## 功能

- **多账号隔离**：每个账号独立的登录空间（Cookie/缓存完全隔离），不会串号。
- **一键切换**：点侧边栏即切换；切走的账号在后台保持登录，切回来不重新加载。
- **双屏同看**：左右各显示一个账号，右侧账号可下拉更换，分隔条可拖动调宽。
- **自己添加账号**：不预置任何账号，首次启动按引导添加，名字随便起。
- 工具栏：后退 / 前进 / 刷新 / 回首页 / 缩放 / 在系统浏览器打开当前页。
- 普通外链在系统默认浏览器打开；登录弹窗在对应账号的隔离空间内打开。

> 📥 安装说明（一键 / 手动 / 让智能体装）：[INSTALL.md](INSTALL.md)

## 一键安装（PowerShell）

```powershell
powershell -c "irm https://raw.githubusercontent.com/ni9259258/muse-duo/main/install.ps1 | iex"
```

自动下载 Releases 最新安装包、核对 SHA256 校验值、打开安装向导。
不习惯跑网络脚本的请手动下载；跑之前建议先看一眼 `install.ps1` 内容。

## 下载安装

### 方式一：安装版（推荐）

1. 从本仓库 **Releases** 下载 `MuseDuo-Setup-1.0.2.exe`，
   并核对同页 `SHA256SUMS.txt` 里的校验值（PowerShell 里运行
   `Get-FileHash .\MuseDuo-Setup-1.0.2.exe` 对比）。
2. 双击安装包，按向导走：可自己选择安装位置（默认装到当前用户目录
   `%LOCALAPPDATA%\Programs\MuseDuo`，不需要管理员权限），
   会创建桌面和开始菜单快捷方式，装完可直接启动。
3. 未做代码签名，Windows SmartScreen 首次运行可能拦截：
   点「更多信息」→「仍要运行」。只从本仓库下载、且校验值对得上时再这样做。
4. 卸载：Windows「设置 → 应用」里卸载 MuseDuo。
   卸载**不会**删除账号数据；想彻底清除，再手动删 `%APPDATA%\museduo\` 文件夹。

### 方式二：便携版 zip（备选）

下载 `museduo-win32-x64.zip`，核对校验值后解压到任意文件夹，
双击 `MuseDuo.exe` 即可，无需安装；卸载就是删掉这个文件夹
（数据目录另删，见上）。

## 首次使用

1. 首次启动没有账号，点引导页的「添加第一个账号」，给它起个名字
   （如「工作号」「个人号」，只是本地标签，不影响账号本身）。
2. 添加后会自动打开 muse.ai，在官方页面里登录该账号。
3. 点侧边栏「＋ 新增账号」继续添加第二个、第三个，逐个登录一次即可，
   之后切换不用再登录。
4. 鼠标悬停账号行点 ✕ 可删除账号（会确认，并清除它在本应用内的全部登录数据；
   删掉最后一个账号会回到引导页）。

## 数据与隐私

- 所有数据都在本机 `%APPDATA%\museduo\`：账号名称列表、窗口位置，
  以及每个账号隔离分区的 Cookie/缓存。删掉这个文件夹即清除全部本地数据。
- **应用不接触、不存储任何密码**：登录全在 muse.ai 官方页面内完成。
- **无遥测、无统计、无更新检查、无日志文件**；除 muse.ai 页面自身及其
  登录流程外，应用不主动发起任何网络请求。
- 导航白名单、权限最小化、IPC 校验等细节见 [SECURITY.md](SECURITY.md)。

## 已知限制

- 未代码签名（见上）；图标为 Electron 默认图标。
- 不自动更新：Electron/Chromium 安全修复需手动下载新版替换，请留意仓库更新。
- 语音通话的麦克风/摄像头权限已按最小必要放行给 muse.ai，
  实际可用性取决于 muse.ai 网页版与系统权限设置。
- 目前只提供 Windows x64 包。

## 从源码构建

需要 Node.js ≥ 18。

```bash
npm ci
npm run check      # JS 语法校验
npm start          # 本地运行（开发）
npm run dist:win   # 打 NSIS 安装包，产出 dist-installer/MuseDuo-Setup-1.0.2.exe
npm run pack:win   # 打便携版目录，产出 dist/MuseDuo-win32-x64/
```

Linux 上打安装包可用原生 makensis 编译 `build/installer-manual.nsi`
（payload 为 electron-builder 产出的 `dist-installer/win-unpacked/`），
与 electron-builder 默认 NSIS 模板等效的向导行为。

技术栈：Electron + WebContentsView 多视图，`electron-builder`（NSIS）打安装包，
`@electron/packager` 打便携版。
源码就四个文件（`src/main.js` / `src/preload.js` / `src/index.html` /
`src/renderer.js`），欢迎审查。

## 与官方桌面端的关系（不冲突，可同时使用）

MuseDuo 只是一个本地网页壳：它负责多账号窗口隔离、切换与分屏，**本身不能控制你的电脑**——不能读写本地文件、不能操作其他应用、不能使用你 Chrome 里已登录的网站。

控制电脑、访问本地文件、在你自己的 Chrome 里操作网页，这些能力来自 Muse 官方 Windows 桌面端（设备配对）与官方 Chrome 扩展，与 MuseDuo 无关。推荐用法：MuseDuo 放前面双账号聊天，官方桌面端在后台保持在线作为“手”。

两者同时运行互不冲突：

- 数据各存各的（MuseDuo 在 `%APPDATA%\museduo`），互不读写，不会串号；同一 Muse 账号可同时登录多个客户端，不会互相踢下线。
- 对话记录在 Muse 云端同步，在 MuseDuo 里说的话，官方端打开同一对话可见，反之亦然。
- 只要官方桌面端在线，即使你在 MuseDuo 里聊天，Muse 仍可通过官方端的设备配对操作你的电脑；官方端关闭或离线时，MuseDuo 内聊天不受影响，但电脑控制类任务无法执行。
- 小代价：通知可能在两个客户端各弹一次（MuseDuo 默认拒绝网页通知权限）；MuseDuo 基于 Electron，会占用数百 MB 内存。

## 许可证

[MIT](LICENSE)
