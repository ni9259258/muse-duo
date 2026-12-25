# 安全与隐私说明

MuseDuo 是一个本地桌面外壳：它把 muse.ai 网页装进互相隔离的窗口里，
本身没有服务器、不收集数据。下面是它的安全设计与边界，欢迎逐行审查源码核对。

## 它不做什么

- **不接触、不存储任何密码。** 登录全程在 muse.ai 官方页面（及 Google / Meta /
  Facebook / Instagram / Apple / Microsoft 等官方登录页）内完成，应用代码里没有
  读取、保存或转发凭据的逻辑。
- **无遥测、无统计、无更新检查、无日志文件。** 除 muse.ai 页面自身及其登录
  流程发起的请求外，应用不主动发起任何网络请求；崩溃时只弹一句通用提示，
  不显示本地路径或堆栈，也不落盘记录 URL 或账号信息。

## 账号隔离

- 每个账号一个独立的 Electron session 分区（`persist:acct-<随机UUID>`），
  Cookie、LocalStorage、缓存完全隔离，互不串号。
- 账号 id 为随机 UUID，不可猜测；账号列表只保存你自己起的名称和 id，
  存在本机 `%APPDATA%\museduo\accounts.json`。
- 删除账号时，先销毁其视图，再清除该分区的全部存储、缓存与 HTTP 认证缓存。

## 导航白名单

- 主视图只允许停留在 `muse.ai`、`agent.meta.ai` 及其子域（仅 https）。
- OAuth 登录域名（`accounts.google.com`、`appleid.apple.com`、
  `login.microsoftonline.com`、`facebook.com` / `instagram.com` / `meta.com`
  及其子域等）只允许在**同一账号分区**的弹窗或跳转中打开，
  保证登录态只落回当前账号，不会串到别的账号。
- 普通 http/https 外链一律转交系统默认浏览器打开，不在应用内加载。
- `file://`、`javascript:`、`data:` 等危险协议一律拦截，不导航、不外开。
- 本地 UI 页面禁止导航到外部地址、禁止弹窗；`<webview>` 附加一律拒绝。
- 下载文件的文件名经净化后存入系统下载目录，页面无法指定本地路径。

## 权限（最小必要）

网页权限请求只对 muse.ai 来源放行三项：

| 权限 | 用途 |
| --- | --- |
| `media` | 语音通话的麦克风 / 摄像头 |
| `clipboard-sanitized-write` | 页面内「复制」按钮 |
| `fullscreen` | 全屏查看 |

定位、通知、剪贴板**读取**、MIDI、指针锁定等其余权限一律拒绝；
非 muse.ai 来源的任何权限请求一律拒绝。本地 UI 的默认 session 同样拒绝一切权限。

## 渲染层与 IPC

- 所有窗口/视图：`contextIsolation` 开、`nodeIntegration` 关、`sandbox` 开、
  `webSecurity` 开、禁止不安全内容混载。
- 本地 UI 带严格 CSP（`default-src 'none'`，仅允许自身脚本与内联样式，
  禁止任何网络连接）。
- preload 只暴露 8 个最小 IPC（状态、切换/新增/删除账号、分屏、导航）；
  主进程逐个校验 IPC 发送者必须是本应用主窗口的本地 UI 页面，
  账号网页没有 preload，无法触达这些通道。
- 账号名称做校验：非空、≤30 字、无控制字符、不可重名；
  从磁盘读回的账号数据同样逐项校验，脏数据丢弃。

## 已知边界（请知情使用）

- **登录态即钥匙。** 每个账号的 Cookie 存在本机 `%APPDATA%\museduo\` 下，
  与浏览器里保持登录的风险等价：能物理接触你电脑或让电脑中毒的人，
  理论上可以窃取登录态。请给 Windows 账户设强密码并保持系统/杀毒更新。
- **未代码签名。** 发布的 zip 未做微软代码签名，SmartScreen 首次运行会拦截；
  请只从本仓库 Release 下载，并核对随附的 `SHA256SUMS.txt` 校验值，
  或按 README 从源码自行构建。
- **Electron 内核更新靠手动。** 应用不做自动更新；Electron/Chromium 的安全
  修复需要新版发布后手动下载替换。长期使用请留意仓库更新。
- 本应用与 Meta / Muse 官方无关；账号、订阅与对话数据都在 Muse 官方服务器上，
  使用须遵守 Muse 的服务条款。

## 报告安全问题

请通过仓库的 GitHub Security Advisories（或 issue）报告，
**不要在公开 issue 中附带你的账号信息、Cookie 或截图中的个人内容**。

---

# Security & Privacy (English)

MuseDuo is a local desktop shell: it loads the muse.ai web app into
isolated windows. It has no server and collects no data. Below is its
security design and its boundaries — audit the source line by line to verify.

## What it does not do

- **Never touches or stores any password.** Sign-in happens entirely on the
  official muse.ai pages (and official Google / Meta / Facebook / Instagram
  / Apple / Microsoft sign-in pages). The app contains no code that reads,
  saves, or forwards credentials.
- **No telemetry, no analytics, no update checks, no log files.** Apart from
  requests made by the muse.ai pages and their sign-in flow, the app makes
  no network requests of its own. Crashes show a generic message only — no
  local paths or stack traces, and nothing about URLs or accounts is written
  to disk.

## Account isolation

- Each account gets its own Electron session partition
  (`persist:acct-<random UUID>`); cookies, LocalStorage, and cache are fully
  separated.
- Account ids are random UUIDs. The account list stores only the names you
  chose and their ids, locally in `%APPDATA%\museduo\accounts.json`.
- Deleting an account destroys its view, then clears all of that partition's
  storage, cache, and HTTP auth cache.

## Navigation allowlist

- The main view may only stay on `muse.ai`, `agent.meta.ai`, and their
  subdomains (https only).
- OAuth sign-in domains (`accounts.google.com`, `appleid.apple.com`,
  `login.microsoftonline.com`, `facebook.com` / `instagram.com` / `meta.com`
  and subdomains, etc.) may only open as popups or redirects **within the
  same account partition**, so sign-in state lands back in the current
  account only.
- Ordinary http/https external links are handed to your default browser,
  never loaded in-app.
- Dangerous schemes (`file://`, `javascript:`, `data:`, …) are blocked:
  no navigation, no external open.
- The local UI page cannot navigate externally or open popups; `<webview>`
  attachment is always denied.
- Download filenames are sanitized and saved to the system Downloads folder;
  pages cannot choose local paths.

## Permissions (least privilege)

Web permission requests are granted only for muse.ai origins, and only:

| Permission | Purpose |
| --- | --- |
| `media` | Microphone / camera for voice calls |
| `clipboard-sanitized-write` | In-page "copy" buttons |
| `fullscreen` | Full-screen viewing |

Geolocation, notifications, clipboard **reading**, MIDI, pointer lock, and
everything else are denied; any permission request from a non-muse.ai origin
is denied. The local UI's default session denies all permissions too.

## Renderer & IPC

- All windows/views: `contextIsolation` on, `nodeIntegration` off, `sandbox`
  on, `webSecurity` on, insecure mixed content blocked.
- The local UI ships a strict CSP (`default-src 'none'`, own scripts and
  inline styles only, no network connections).
- The preload exposes only 8 minimal IPC channels (state, switch/add/delete
  account, split view, navigation). The main process verifies every IPC
  sender is this app's main-window local UI; account web pages have no
  preload and cannot reach these channels.
- Account names are validated: non-empty, ≤30 chars, no control characters,
  no duplicates. Account data read back from disk is validated item by item;
  corrupt entries are dropped.

## Known boundaries (use informed)

- **Sign-in state is a key.** Each account's cookies live locally under
  `%APPDATA%\museduo\`, with the same risk as staying signed in in a
  browser: someone with physical access to your PC, or malware on it, could
  in principle steal the session. Use a strong Windows password and keep
  your OS/antivirus updated.
- **Not code-signed.** Releases are not Microsoft code-signed, so
  SmartScreen will block the first run. Download only from this repo's
  Releases, verify `SHA256SUMS.txt`, or build from source per the README.
- **Electron updates are manual.** There is no auto-update; Electron/Chromium
  security fixes require downloading a new release. Watch this repo if you
  use it long-term.
- This app is not affiliated with Meta or Muse. Accounts, subscriptions, and
  conversations live on Muse's official servers; use must comply with
  Muse's terms of service.

## Reporting security issues

Please report via this repo's GitHub Security Advisories (or an issue).
**Do not attach account information, cookies, or personal content from
screenshots in public issues.**
