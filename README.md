# MuseDuo

[English](README.md) | [简体中文](README.zh-CN.md)

<p align="center"><img src="assets/how-to-use.png" alt="How to use MuseDuo" width="520"></p>


A multi-account Muse desktop workspace (Windows): sign in to multiple Muse
accounts at once, fully isolated from each other, switch with one click, or
view two accounts side by side in split view.

> **Unofficial**: MuseDuo is a third-party open-source desktop shell and is
> not affiliated with Meta or Muse. It simply loads the muse.ai web app
> into isolated windows; your accounts, subscriptions, and conversations live
> on Muse's official servers. Use it in accordance with Muse's terms of
> service.

## Features

- **Account isolation**: each account gets its own sign-in space (cookies and
  cache fully separated), so accounts never bleed into each other.
- **One-click switching**: click the sidebar to switch; accounts you switch
  away from stay signed in in the background and don't reload when you return.
- **Split view**: two accounts side by side; pick the right-hand account from
  a dropdown and drag the divider to resize.
- **Add your own accounts**: nothing is preconfigured. On first launch you add
  accounts yourself and name them whatever you like.
- Toolbar: back / forward / reload / home / zoom / open current page in your
  system browser.
- Ordinary external links open in your default browser; sign-in popups open
  inside the corresponding account's isolated space.

> 📥 Install guide (one-line / manual / ask your AI agent): [INSTALL.md](INSTALL.md)

## One-line install (PowerShell)

```powershell
powershell -c "irm https://raw.githubusercontent.com/ni9259258/muse-duo/main/install.ps1 | iex"
```

Downloads the latest installer from Releases, verifies its SHA256 against
`SHA256SUMS.txt`, then opens the install wizard. Prefer manual download if
you do not run scripts from the internet — read `install.ps1` first either way.

## Download & install

### Option 1: Installer (recommended)

1. Download `MuseDuo-Setup-1.0.2.exe` from this repo's **Releases** page and
   verify it against `SHA256SUMS.txt` on the same page (in PowerShell:
   `Get-FileHash .\MuseDuo-Setup-1.0.2.exe`).
2. Double-click the installer and follow the wizard: you choose the install
   location (default `%LOCALAPPDATA%\Programs\MuseDuo`, no admin rights
   needed). It creates desktop and Start-menu shortcuts and can launch the
   app when done.
3. The installer is not code-signed, so Windows SmartScreen may block the
   first run: click "More info" → "Run anyway". Only do this for a file
   downloaded from this repo whose checksum matches.
4. Uninstall via Windows Settings → Apps → MuseDuo. Uninstalling does **not**
   delete account data; to remove everything, also delete the
   `%APPDATA%\museduo\` folder manually.

### Option 2: Portable zip

Download `museduo-win32-x64.zip`, verify the checksum, extract anywhere, and
double-click `MuseDuo.exe`. No installation; uninstall by deleting the
folder (plus the data folder above).

## First use

1. On first launch there are no accounts. Click "Add your first account" and
   give it a name (e.g. "Work", "Personal" — just a local label).
2. muse.ai opens automatically; sign in to that account on the official
   page.
3. Use "+ Add account" in the sidebar to add a second, third, … account,
   signing in once each. After that, switching never asks you to sign in
   again.
4. Hover an account row and click ✕ to delete it (with confirmation; all of
   its sign-in data inside the app is cleared). Deleting the last account
   returns to the welcome screen.

## Data & privacy

- Everything stays on your machine in `%APPDATA%\museduo\`: the account name
  list, window position, and each account's isolated cookies/cache. Delete
  that folder to wipe all local data.
- **The app never touches or stores any password**: sign-in happens entirely
  on the official muse.ai pages.
- **No telemetry, no analytics, no update checks, no log files.** Apart from
  the muse.ai pages themselves and their sign-in flow, the app makes no
  network requests of its own.
- See [SECURITY.md](SECURITY.md) for the navigation allowlist, minimal
  permissions, IPC validation, and other details.

## Known limitations

- Not code-signed (see above); the app icon is the default Electron icon.
- No auto-update: Electron/Chromium security fixes require manually
  downloading a new version. Watch this repo for updates.
- Microphone/camera permission is granted to muse.ai only (for voice calls);
  actual availability depends on the muse.ai web app and your system
  settings.
- Windows x64 only for now.

## Build from source

Requires Node.js ≥ 18.

```bash
npm ci
npm run check      # JS syntax check
npm start          # run locally (development)
npm run dist:win   # NSIS installer -> dist-installer/MuseDuo-Setup-1.0.2.exe
npm run pack:win   # portable build -> dist/MuseDuo-win32-x64/
```

On Linux you can compile `build/installer-manual.nsi` with a native
`makensis` (payload: the `dist-installer/win-unpacked/` output from
electron-builder); it produces an equivalent wizard to electron-builder's
default NSIS template.

Stack: Electron + WebContentsView multi-view; `electron-builder` (NSIS) for
the installer, `@electron/packager` for the portable build. The source is
just four files (`src/main.js` / `src/preload.js` / `src/index.html` /
`src/renderer.js`) — audit away.

## Relationship to the official desktop app (no conflict, use both)

MuseDuo is only a local web shell: it handles multi-account window
isolation, switching, and split view. **It cannot control your computer** —
it cannot read or write local files, operate other apps, or use websites
you're signed in to in Chrome.

Computer control, local file access, and operating pages in your own Chrome
come from the official Muse Windows desktop app (device pairing) and the
official Chrome extension, which are unrelated to MuseDuo. Recommended
setup: MuseDuo in front for dual-account chat, the official desktop app
running in the background as the "hands".

Running both at once does not conflict:

- Data is stored separately (MuseDuo in `%APPDATA%\museduo`); nothing is
  shared or cross-read, and the same Muse account can be signed in on
  multiple clients without kicking each other out.
- Conversations sync in the Muse cloud: what you say in MuseDuo shows up
  in the same conversation in the official app, and vice versa.
- As long as the official desktop app is online, Muse can still operate
  your computer through its device pairing even while you chat in MuseDuo.
  If the official app is closed or offline, chat in MuseDuo still works,
  but computer-control tasks cannot run.
- Minor costs: notifications may pop on both clients (MuseDuo denies web
  notification permission by default), and as an Electron app it uses a few
  hundred MB of RAM.

## License

[MIT](LICENSE)
