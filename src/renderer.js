// 渲染层：只画侧边栏/工具栏/分隔条，账号页面由主进程 WebContentsView 承载
const $ = (s) => document.querySelector(s);
let S = null; // 主进程状态

const COLORS = ['#4a74b8', '#b84a5e', '#4ab87f', '#b8864a', '#7f4ab8', '#4ab0b8', '#b84a9e', '#8ab84a'];
function colorOf(id) {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return COLORS[h % COLORS.length];
}

function render(state) {
  S = state;
  const list = $('#accounts');
  list.innerHTML = '';
  for (const acc of S.accounts) {
    const el = document.createElement('div');
    el.className = 'acct' + (acc.id === S.activeId ? ' active' : '')
      + (S.splitOn && acc.id === S.rightId ? ' right' : '');
    const tag = acc.id === S.activeId ? (S.splitOn ? '左侧' : '当前')
      : (S.splitOn && acc.id === S.rightId ? '右侧' : '');
    el.innerHTML = `
      <div class="avatar" style="background:${colorOf(acc.id)}">${escapeHtml(acc.name.trim().charAt(0) || '?')}</div>
      <div class="name" title="${escapeHtml(acc.name)}">${escapeHtml(acc.name)}</div>
      ${tag ? `<div class="tag">${tag}</div>` : ''}
      <button class="del" title="删除账号">✕</button>`;
    el.addEventListener('click', async () => render(await window.museduo.switchAccount(acc.id)));
    el.querySelector('.del').addEventListener('click', async (e) => {
      e.stopPropagation();
      render(await window.museduo.removeAccount(acc.id));
    });
    list.appendChild(el);
  }

  // 双屏控件
  $('#splitBtn').classList.toggle('on', S.splitOn);
  $('#splitBtn').textContent = S.splitOn ? '单屏' : '双屏';
  const sel = $('#rightSelect');
  sel.style.display = S.splitOn ? 'block' : 'none';
  sel.innerHTML = '';
  for (const acc of S.accounts.filter(a => a.id !== S.activeId)) {
    const opt = document.createElement('option');
    opt.value = acc.id;
    opt.textContent = '右：' + acc.name;
    if (acc.id === S.rightId) opt.selected = true;
    sel.appendChild(opt);
  }

  $('#welcome').style.display = S.accounts.length ? 'none' : 'flex';
  $('#splitBtn').disabled = S.accounts.length < 2;
  $('#splitBtn').style.opacity = S.accounts.length < 2 ? '.45' : '1';

  const focused = S.accounts.find(a => a.id === S.focusedId);
  $('#focusLabel').textContent = focused ? '操作：' + focused.name : '';

  positionDivider();
}

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// 分隔条定位：与主进程布局公式一致（主区宽 = 窗口宽 - 侧边栏）
function positionDivider() {
  const d = $('#divider');
  if (!S || !S.splitOn) { d.style.display = 'none'; return; }
  const areaW = window.innerWidth - S.sidebarW;
  const leftW = Math.round((areaW - S.dividerW) * S.splitRatio);
  d.style.display = 'block';
  d.style.left = leftW + 'px';
}

let dragging = false;
$('#divider').addEventListener('mousedown', (e) => {
  dragging = true;
  $('#divider').classList.add('dragging');
  e.preventDefault();
});
window.addEventListener('mousemove', async (e) => {
  if (!dragging || !S) return;
  const areaW = window.innerWidth - S.sidebarW;
  const x = e.clientX - S.sidebarW;
  const ratio = x / Math.max(1, areaW - S.dividerW);
  S.splitRatio = Math.min(0.85, Math.max(0.15, ratio));
  positionDivider();
  await window.museduo.setSplitRatio(S.splitRatio);
});
window.addEventListener('mouseup', () => {
  dragging = false;
  $('#divider').classList.remove('dragging');
});
window.addEventListener('resize', positionDivider);

// 工具栏
document.querySelectorAll('[data-nav]').forEach(btn => {
  btn.addEventListener('click', () => window.museduo.nav(btn.dataset.nav));
});
$('#splitBtn').addEventListener('click', async () => {
  render(await window.museduo.setSplit(!S.splitOn, $('#rightSelect').value || null));
});
$('#rightSelect').addEventListener('change', async (e) => {
  render(await window.museduo.setSplit(true, e.target.value));
});

// 新增账号
const modal = $('#modal');
function openAddModal() {
  window.museduo.setOverlay(true);
  modal.style.display = 'flex';
  $('#newName').value = '';
  $('#addError').style.display = 'none';
  $('#addError').textContent = '';
  $('#newName').focus();
}
$('#addBtn').addEventListener('click', openAddModal);
$('#welcomeAdd').addEventListener('click', openAddModal);
$('#cancelAdd').addEventListener('click', () => { modal.style.display = 'none'; window.museduo.setOverlay(false); });
async function confirmAdd() {
  const name = $('#newName').value.trim();
  const err = $('#addError');
  if (!name) { err.textContent = '账号名称不能为空'; err.style.display = 'block'; return; }
  if ([...name].length > 30) { err.textContent = '账号名称最多 30 个字'; err.style.display = 'block'; return; }
  if (S && S.accounts.some(a => a.name.toLowerCase() === name.toLowerCase())) {
    err.textContent = '已有同名账号，换个名字吧'; err.style.display = 'block'; return;
  }
  const res = await window.museduo.addAccount(name);
  if (res && res.ok) {
    modal.style.display = 'none';
    window.museduo.setOverlay(false);
    render(res.state);
  } else {
    err.textContent = (res && res.error) || '添加失败，请重试';
    err.style.display = 'block';
    if (res && res.state) render(res.state);
  }
}
$('#confirmAdd').addEventListener('click', confirmAdd);
$('#newName').addEventListener('keydown', (e) => { if (e.key === 'Enter') confirmAdd(); });

window.museduo.onState(render);
window.museduo.getState().then(render);
