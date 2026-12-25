// MuseDuo 主进程：多账号隔离视图管理
// 安全原则：
// - 应用本身不接触、不存储任何密码；登录全在 muse.ai 官方页面内完成。
// - 无遥测、无更新检查、无日志文件；除 muse.ai 页面自身及其登录流程外，
//   应用不主动发起任何网络请求。详见 SECURITY.md。
const { app, BrowserWindow, WebContentsView, ipcMain, shell, session, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');

const HOME_URL = 'https://muse.ai';
const SIDEBAR_W = 216;
const TOOLBAR_H = 48;
const DIVIDER_W = 6;
const MAX_NAME_LEN = 30;

// 主视图允许停留的域名（muse.ai 及其子域、agent.meta.ai 及其子域）
const INTERNAL_HOSTS = ['muse.ai', 'agent.meta.ai'];
// OAuth 登录流程域名：只允许在同 partition 弹窗/跳转中出现，保证登录态落回本账号。
// 采用精确主机名或受控后缀，避免把整个 google.com 之类的大域放进来。
const AUTH_HOSTS_EXACT = new Set([
  'accounts.google.com',
  'accounts.youtube.com',
  'appleid.apple.com',
  'login.live.com',
  'login.microsoftonline.com',
  'auth.meta.com',
  'accounts.meta.com',
  'accountscenter.meta.com',
  'accountscenter.facebook.com',
  'accountscenter.instagram.com',
]);
const AUTH_HOST_SUFFIXES = ['facebook.com', 'instagram.com', 'meta.com'];

let win = null;
let accounts = [];        // [{id, name}]，首次启动为空，由用户自己添加
let views = new Map();    // id -> WebContentsView（常驻不销毁）
let activeId = null;      // 左侧/单屏当前账号
let splitOn = false;
let rightId = null;       // 双屏右侧账号
let splitRatio = 0.5;
let focusedId = null;
let overlayOpen = false; // 新增账号弹层打开时隐藏账号视图，否则原生视图盖住弹层     // 工具栏操作作用的账号（最后点击的视图）

// 异常兜底：不向普通用户弹含本地路径/堆栈的错误框，也不写日志文件。
let errorShown = false;
function onFatal() {
  if (errorShown || !win || win.isDestroyed()) return;
  errorShown = true;
  dialog.showMessageBox(win, {
    type: 'error',
    title: 'MuseDuo',
    message: '出了点小问题',
    detail: '请重启应用再试。如果反复出现，请到项目仓库提交 issue（不要附带账号信息）。',
    buttons: ['知道了'],
  }).catch(() => {}).finally(() => { errorShown = false; });
}
process.on('uncaughtException', onFatal);
process.on('unhandledRejection', onFatal);

// 单实例：避免两个进程同时写同一份账号数据
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (win && !win.isDestroyed()) {
      if (win.isMinimized()) win.restore();
      win.focus();
    }
  });
}

// ---------- URL 分类 ----------
function parseUrl(url) {
  try { return new URL(url); } catch (_) { return null; }
}
function hostMatches(host, domains) {
  return domains.some(d => host === d || host.endsWith('.' + d));
}
function isInternalUrl(url) {
  const u = parseUrl(url);
  return !!u && u.protocol === 'https:' && hostMatches(u.hostname, INTERNAL_HOSTS);
}
function isAuthUrl(url) {
  const u = parseUrl(url);
  if (!u || u.protocol !== 'https:') return false;
  return AUTH_HOSTS_EXACT.has(u.hostname) || hostMatches(u.hostname, AUTH_HOST_SUFFIXES);
}
function isHttpUrl(url) {
  const u = parseUrl(url);
  return !!u && (u.protocol === 'https:' || u.protocol === 'http:');
}
function openExternalSafe(url) {
  // 只把 http/https 交给系统浏览器，file://、javascript: 等一律拦截
  if (isHttpUrl(url)) shell.openExternal(url).catch(() => {});
}

// ---------- 持久化 ----------
const accountsFile = () => path.join(app.getPath('userData'), 'accounts.json');
const windowFile = () => path.join(app.getPath('userData'), 'window.json');

const ID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function validateName(raw) {
  const name = String(raw ?? '').trim();
  if (!name) return { ok: false, error: '账号名称不能为空' };
  if ([...name].length > MAX_NAME_LEN) return { ok: false, error: `账号名称最多 ${MAX_NAME_LEN} 个字` };
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(name)) return { ok: false, error: '账号名称含有不支持的字符' };
  if (accounts.some(a => a.name.toLowerCase() === name.toLowerCase())) {
    return { ok: false, error: '已有同名账号，换个名字吧' };
  }
  return { ok: true, name };
}

function loadAccounts() {
  accounts = [];
  activeId = null;
  rightId = null;
  splitOn = false;
  splitRatio = 0.5;
  try {
    const data = JSON.parse(fs.readFileSync(accountsFile(), 'utf8'));
    if (Array.isArray(data.accounts)) {
      const seenIds = new Set();
      const seenNames = new Set();
      for (const a of data.accounts) {
        // 只接受本应用生成的 UUID 形式 id 与合法名称，脏数据直接丢弃
        if (!a || typeof a.id !== 'string' || !ID_RE.test(a.id) || seenIds.has(a.id)) continue;
        const name = typeof a.name === 'string' ? a.name.trim() : '';
        if (!name || [...name].length > MAX_NAME_LEN) continue;
        const key = name.toLowerCase();
        if (seenNames.has(key)) continue;
        seenIds.add(a.id);
        seenNames.add(key);
        accounts.push({ id: a.id, name });
      }
    }
    if (accounts.length) {
      activeId = accounts.some(a => a.id === data.activeId) ? data.activeId : accounts[0].id;
      rightId = accounts.some(a => a.id === data.rightId && a.id !== activeId) ? data.rightId : null;
      splitOn = !!data.splitOn && !!rightId;
      if (typeof data.splitRatio === 'number' && data.splitRatio >= 0.15 && data.splitRatio <= 0.85) {
        splitRatio = data.splitRatio;
      }
    }
  } catch (_) { /* 首次运行或数据损坏：从空账号开始，显示引导页 */ }
}

function saveAccounts() {
  try {
    fs.writeFileSync(accountsFile(), JSON.stringify({ accounts, activeId, rightId, splitOn, splitRatio }, null, 2));
  } catch (_) { /* 写失败不弹含路径的错误，静默降级 */ }
}

function loadWindowBounds() {
  try {
    const b = JSON.parse(fs.readFileSync(windowFile(), 'utf8'));
    if (b && b.width >= 800 && b.height >= 500) {
      const out = { width: Math.round(b.width), height: Math.round(b.height) };
      if (Number.isFinite(b.x) && Number.isFinite(b.y)) { out.x = Math.round(b.x); out.y = Math.round(b.y); }
      return out;
    }
  } catch (_) {}
  return { width: 1400, height: 900 };
}

function saveWindowBounds() {
  if (!win || win.isDestroyed()) return;
  try { fs.writeFileSync(windowFile(), JSON.stringify(win.getBounds())); } catch (_) {}
}

// ---------- 权限（最小必要） ----------
// 只对 muse.ai 来源放行：media（语音通话的麦克风/摄像头）、
// clipboard-sanitized-write（页面内复制按钮）、fullscreen。
// 定位、通知、剪贴板读取、MIDI、指针锁定等一律拒绝。
const ALLOWED_PERMISSIONS = new Set(['media', 'clipboard-sanitized-write', 'fullscreen']);
function applyPermissionPolicy(ses) {
  ses.setPermissionRequestHandler((_wc, permission, callback, details) => {
    const from = (details && (details.requestingUrl || details.securityOrigin)) || '';
    callback(ALLOWED_PERMISSIONS.has(permission) && isInternalUrl(from));
  });
  ses.setPermissionCheckHandler((_wc, permission, requestingOrigin) => {
    return ALLOWED_PERMISSIONS.has(permission) && isInternalUrl(requestingOrigin || '');
  });
}

// ---------- 导航守卫 ----------
// 主视图与登录弹窗共用：站内/登录域放行；普通 http/https 外链转系统浏览器；
// file://、javascript:、data: 等危险协议直接拦截。
function guardNavigation(wc) {
  const onNavigate = (event, url) => {
    if (isInternalUrl(url) || isAuthUrl(url)) return;
    event.preventDefault();
    openExternalSafe(url);
  };
  wc.on('will-navigate', onNavigate);
  wc.on('will-redirect', onNavigate);
  wc.on('will-attach-webview', (event) => event.preventDefault());
}

function windowOpenHandler(partition) {
  return ({ url }) => {
    if (isInternalUrl(url) || isAuthUrl(url)) {
      return {
        action: 'allow',
        overrideBrowserWindowOptions: {
          width: 520, height: 720, autoHideMenuBar: true,
          title: 'MuseDuo',
          webPreferences: {
            partition,
            contextIsolation: true,
            nodeIntegration: false,
            sandbox: true,
            webSecurity: true,
            allowRunningInsecureContent: false,
          },
        },
      };
    }
    openExternalSafe(url);
    return { action: 'deny' };
  };
}

// ---------- 账号视图 ----------
function createView(account) {
  const partition = `persist:acct-${account.id}`;
  applyPermissionPolicy(session.fromPartition(partition));
  const view = new WebContentsView({
    webPreferences: {
      partition,               // 每账号独立 session：Cookie/缓存完全隔离防串号
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
  });
  const wc = view.webContents;
  guardNavigation(wc);
  wc.setWindowOpenHandler(windowOpenHandler(partition));
  wc.on('did-create-window', (child) => {
    guardNavigation(child.webContents);
    child.webContents.setWindowOpenHandler(windowOpenHandler(partition));
    child.setMenuBarVisibility(false);
  });
  // 下载：文件名净化后存到系统下载目录，不让页面决定本地路径
  wc.session.on('will-download', (_event, item) => {
    const safeName = path.basename(item.getFilename() || 'download').replace(/[\\/:*?"<>|]/g, '_') || 'download';
    item.setSavePath(path.join(app.getPath('downloads'), safeName));
  });
  wc.on('focus', () => { focusedId = account.id; pushState(); });
  wc.loadURL(HOME_URL);
  views.set(account.id, view);
  return view;
}

function ensureView(id) {
  const acc = accounts.find(a => a.id === id);
  if (!acc) return null;
  return views.get(id) || createView(acc);
}

// ---------- 布局 ----------
function layout() {
  if (!win || win.isDestroyed()) return;
  const [w, h] = win.getContentSize();
  const areaX = SIDEBAR_W;
  const areaY = TOOLBAR_H;
  const areaW = Math.max(0, w - SIDEBAR_W);
  const areaH = Math.max(0, h - TOOLBAR_H);

  const visible = new Set();
  if (!overlayOpen && activeId && accounts.some(a => a.id === activeId)) {
    if (splitOn && rightId && rightId !== activeId && accounts.some(a => a.id === rightId)) {
      const leftW = Math.round((areaW - DIVIDER_W) * splitRatio);
      place(activeId, { x: areaX, y: areaY, width: leftW, height: areaH });
      place(rightId, { x: areaX + leftW + DIVIDER_W, y: areaY, width: areaW - leftW - DIVIDER_W, height: areaH });
      visible.add(activeId); visible.add(rightId);
    } else {
      place(activeId, { x: areaX, y: areaY, width: areaW, height: areaH });
      visible.add(activeId);
    }
  }
  // 隐藏其余常驻视图（不销毁，切回不重载、不掉登录）；无账号时全部隐藏，露出引导页
  for (const [id, view] of views) {
    view.setVisible(visible.has(id));
  }
}

function place(id, bounds) {
  const view = ensureView(id);
  if (!view) return;
  if (!win.contentView.children.includes(view)) win.contentView.addChildView(view);
  view.setBounds(bounds);
  view.setVisible(true);
}

function state() {
  return { accounts, activeId, rightId, splitOn, splitRatio, focusedId: focusedId || activeId,
           sidebarW: SIDEBAR_W, toolbarH: TOOLBAR_H, dividerW: DIVIDER_W };
}
function pushState() {
  if (win && !win.isDestroyed()) win.webContents.send('state', state());
}
function refresh() { layout(); pushState(); saveAccounts(); }

// ---------- 窗口 ----------
function createWindow() {
  const bounds = loadWindowBounds();
  win = new BrowserWindow({
    ...bounds,
    minWidth: 900, minHeight: 560,
    backgroundColor: '#17181c',
    autoHideMenuBar: true,
    title: 'MuseDuo',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      allowRunningInsecureContent: false,
    },
  });
  win.setMenuBarVisibility(false);
  // 本地 UI 页面不允许导航到任何外部地址，也不允许弹窗
  win.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) event.preventDefault();
  });
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.loadFile(path.join(__dirname, 'index.html'));
  win.webContents.once('did-finish-load', () => { focusedId = activeId; refresh(); });
  win.on('resize', () => { layout(); });
  let saveTimer = null;
  const scheduleSave = () => { clearTimeout(saveTimer); saveTimer = setTimeout(saveWindowBounds, 400); };
  win.on('resize', scheduleSave);
  win.on('move', scheduleSave);
  win.on('close', saveWindowBounds);
  win.on('closed', () => { win = null; });
}

// ---------- IPC ----------
// 只接受本应用主窗口本地 UI 发来的调用；账号页面（WebContentsView）没有 preload，
// 本就无法触达这些通道，这里再校验发送者做纵深防御。
function isTrustedSender(event) {
  if (!win || win.isDestroyed()) return false;
  if (event.sender !== win.webContents) return false;
  const frameUrl = event.senderFrame && event.senderFrame.url ? event.senderFrame.url : '';
  return frameUrl.startsWith('file://') && frameUrl.endsWith('/index.html');
}
function handle(channel, fn) {
  ipcMain.handle(channel, (event, ...args) => {
    if (!isTrustedSender(event)) return null;
    return fn(...args);
  });
}

handle('get-state', () => state());

handle('set-overlay', (open) => { overlayOpen = !!open; layout(); return state(); });

handle('switch-account', (id) => {
  if (!accounts.some(a => a.id === id)) return state();
  activeId = id; focusedId = id;
  if (splitOn && rightId === id) { // 右侧与左侧撞了，右侧自动换另一个
    const other = accounts.find(a => a.id !== id);
    rightId = other ? other.id : null;
    if (!rightId) splitOn = false;
  }
  ensureView(id);
  refresh();
  return state();
});

handle('add-account', (name) => {
  const v = validateName(name);
  if (!v.ok) return { ok: false, error: v.error, state: state() };
  const account = { id: crypto.randomUUID(), name: v.name };
  accounts.push(account);
  activeId = account.id; focusedId = account.id;
  ensureView(account.id); // 自动打开 muse.ai，用户在页面内登录
  refresh();
  return { ok: true, state: state() };
});

handle('remove-account', async (id) => {
  const acc = accounts.find(a => a.id === id);
  if (!acc) return state();
  const { response } = await dialog.showMessageBox(win, {
    type: 'warning',
    buttons: ['取消', '删除账号并清除登录数据'],
    defaultId: 0, cancelId: 0,
    title: '删除账号',
    message: `确定删除「${acc.name}」吗？`,
    detail: '该账号在本应用内的登录状态、Cookie 和缓存会被一并清除，此操作不可恢复（不影响账号本身）。',
  });
  if (response !== 1) return state();

  const view = views.get(id);
  if (view) {
    try { win.contentView.removeChildView(view); } catch (_) {}
    try { view.webContents.close(); } catch (_) {}
    views.delete(id);
  }
  // 清掉该账号 session 的全部存储与缓存
  try {
    const ses = session.fromPartition(`persist:acct-${id}`);
    await ses.clearStorageData();
    await ses.clearCache();
    await ses.clearAuthCache();
  } catch (_) {}

  accounts = accounts.filter(a => a.id !== id);
  if (activeId === id) activeId = accounts.length ? accounts[0].id : null;
  if (rightId === id || rightId === activeId) {
    const other = accounts.find(a => a.id !== activeId);
    rightId = other ? other.id : null;
  }
  if (!rightId || accounts.length < 2) splitOn = false;
  focusedId = activeId;
  refresh(); // 删掉最后一个账号时 activeId=null，布局隐藏全部视图，回到引导页
  return state();
});

handle('set-split', (payload) => {
  const { on, right } = payload && typeof payload === 'object' ? payload : {};
  if (on) {
    const candidate = right && right !== activeId && accounts.some(a => a.id === right)
      ? right : (accounts.find(a => a.id !== activeId) || {}).id;
    if (!candidate) { splitOn = false; }
    else { splitOn = true; rightId = candidate; ensureView(rightId); }
  } else {
    splitOn = false;
  }
  refresh();
  return state();
});

handle('set-split-ratio', (ratio) => {
  splitRatio = Math.min(0.85, Math.max(0.15, Number(ratio) || 0.5));
  layout();
  saveAccounts();
  return splitRatio;
});

function targetWc() {
  const id = focusedId && views.has(focusedId) ? focusedId : activeId;
  const v = id ? views.get(id) : null;
  return v ? v.webContents : null;
}

const NAV_ACTIONS = new Set(['reload', 'back', 'forward', 'home', 'external', 'zoom-in', 'zoom-out', 'zoom-reset']);
handle('nav', (action) => {
  if (!NAV_ACTIONS.has(action)) return;
  const wc = targetWc();
  if (!wc) return;
  if (action === 'reload') wc.reload();
  else if (action === 'back' && wc.canGoBack()) wc.goBack();
  else if (action === 'forward' && wc.canGoForward()) wc.goForward();
  else if (action === 'home') wc.loadURL(HOME_URL);
  else if (action === 'external') openExternalSafe(wc.getURL());
  else if (action === 'zoom-in') wc.setZoomFactor(Math.min(2.5, wc.getZoomFactor() + 0.1));
  else if (action === 'zoom-out') wc.setZoomFactor(Math.max(0.4, wc.getZoomFactor() - 0.1));
  else if (action === 'zoom-reset') wc.setZoomFactor(1);
});

// ---------- 生命周期 ----------
app.whenReady().then(() => {
  // 默认 session（本地 UI）拒绝一切权限请求
  applyPermissionPolicy(session.defaultSession);
  loadAccounts();
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
