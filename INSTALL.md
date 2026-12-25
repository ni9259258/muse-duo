# Install MuseDuo / 安装 MuseDuo

[English](#english) | [简体中文](#简体中文)

---

## English

MuseDuo is an unofficial multi-account Muse desktop client for Windows:
multiple Muse accounts signed in at once, fully isolated, one-click
switching and split view. Local only, no telemetry. It only loads
muse.ai and cannot control your computer (computer control requires the
official Muse desktop app).

**Repository:** https://github.com/ni9259258/muse-duo
(On GitHub, search `muse-duo` or `multi-account muse` — sharing the direct
link works best for a new repo.)

### Option 1 — One-line install (PowerShell)

Open PowerShell on Windows, paste this line, press Enter:

```powershell
powershell -c "irm https://raw.githubusercontent.com/ni9259258/muse-duo/main/install.ps1 | iex"
```

It downloads the latest installer from Releases, verifies its SHA256
against `SHA256SUMS.txt`, then opens the install wizard where you choose
the install folder. The script is public in this repo (`install.ps1`) —
read it before running if you prefer. Not code-signed: if SmartScreen
blocks the installer, click **More info → Run anyway** (only after the
checksum verification passes).

### Option 2 — Manual download

1. Go to [Releases](https://github.com/ni9259258/muse-duo/releases) and
   download `MuseDuo-Setup-<version>.exe` (or the portable
   `museduo-win32-x64.zip`).
2. Optionally verify the download against `SHA256SUMS.txt`
   (`Get-FileHash .\MuseDuo-Setup-<version>.exe` in PowerShell).
3. Double-click the installer and choose your install folder.

### Option 3 — Ask your AI agent to install it

If you use an AI agent that can operate your computer (Muse, Codex,
etc.), paste this instruction to it:

> Install MuseDuo (multi-account Muse desktop client) for me:
> repo https://github.com/ni9259258/muse-duo . Run in PowerShell:
> `powershell -c "irm https://raw.githubusercontent.com/ni9259258/muse-duo/main/install.ps1 | iex"`
> It downloads the latest release, verifies SHA256, and opens the install
> wizard; let me choose the install folder myself. When done, remind me to
> open MuseDuo, add my first account, and sign in on the official
> muse.ai page. Note: unofficial third-party client, local only, no
> telemetry, cannot control the computer.

### First use

1. Launch MuseDuo and click **Add your first account**, name it anything.
2. Sign in on the official muse.ai page inside the app. MuseDuo never
   sees or stores your password.
3. Click **＋ Add account** (bottom left) for more accounts — each is fully
   isolated. Switch from the sidebar, or use **Split** at the top to view
   two accounts side by side.
4. Updating: download the new Setup and install over the old version;
   accounts and sign-in state are kept.

---

## 简体中文

MuseDuo 是多账号 Muse 非官方桌面客户端（Windows）：多账号同时登录、
完全隔离、一键切换与左右双屏。本地运行，无遥测。只加载 muse.ai，
不能控制电脑（控制电脑需官方 Muse 桌面端）。

**仓库地址：** https://github.com/ni9259258/muse-duo
（在 GitHub 搜 `muse-duo` 或 `multi-account muse` 也能找到；新仓库
排名低，直接发链接最稳。）

### 方式一：一键安装（PowerShell）

在 Windows 打开 PowerShell，粘贴这一行回车：

```powershell
powershell -c "irm https://raw.githubusercontent.com/ni9259258/muse-duo/main/install.ps1 | iex"
```

自动从 Releases 下载最新版安装包、核对 SHA256 校验值、打开安装向导
让你自选安装位置。脚本就在本仓库公开可查（`install.ps1`），不放心
先看再跑。未代码签名：SmartScreen 拦截时点「更多信息 → 仍要运行」
（校验通过后再点）。

### 方式二：手动下载

1. 打开 [Releases](https://github.com/ni9259258/muse-duo/releases)，
   下载 `MuseDuo-Setup-<版本>.exe`（或便携版 `museduo-win32-x64.zip`）。
2. 可选：对照 `SHA256SUMS.txt` 核对校验值
   （PowerShell 里 `Get-FileHash .\MuseDuo-Setup-<版本>.exe`）。
3. 双击安装包，自选安装位置。

### 方式三：让你的智能体帮你装

如果你有能操作电脑的智能体（Muse、Codex 等），把这段发给它：

> 帮我安装 MuseDuo（多账号 Muse 桌面客户端）：仓库
> https://github.com/ni9259258/muse-duo 。在 PowerShell 执行
> `powershell -c "irm https://raw.githubusercontent.com/ni9259258/muse-duo/main/install.ps1 | iex"`，
> 它会自动下载最新版、校验 SHA256、打开安装向导；安装位置让我自己选。
> 装完提醒我打开软件添加账号、在 muse.ai 官方页面登录。注意这是
> 非官方第三方客户端，本地运行无遥测，不能控制电脑。

### 首次使用

1. 打开 MuseDuo，点「添加第一个账号」，名字随便起。
2. 在应用内的 muse.ai 官方页面登录。MuseDuo 不接触、不存储你的密码。
3. 左下角「＋ 新增账号」继续添加，账号之间完全隔离；侧边栏一键切换，
   顶部「双屏」左右各看一个。
4. 更新：下载新版 Setup 直接覆盖安装，账号和登录状态保留。
