/* bskpa-system — frontend (GitHub Pages) */
const API_URL = 'https://script.google.com/macros/s/AKfycbwAY2s0jvLP6sIQFEohu09ZuZaU5fn7u9cTxpkAVxgWDtXNPlQI73vSZpo_9Tl56JzF/exec';

const LS_TOKEN = 'bskpa_token';
const LS_USER = 'bskpa_user';
const app = document.getElementById('app');

const PREFIXES = ['นาย', 'นาง', 'นางสาว', 'เด็กชาย', 'เด็กหญิง', 'ว่าที่ร้อยตรี', 'ว่าที่ร้อยโท', 'ดร.'];
const PERSONNEL_TYPES = ['ข้าราชการ', 'พนักงานราชการ', 'ลูกจ้าง'];
const POSITIONS = ['ผู้อำนวยการ', 'รองผู้อำนวยการ', 'ครู', 'ครูผู้ช่วย', 'ครูผู้สอน', 'ครูพี่เลี้ยง'];
const DIRECTOR_POSITIONS = ['ผู้อำนวยการ', 'รองผู้อำนวยการ'];
const STANDINGS = ['เชี่ยวชาญพิเศษ', 'เชี่ยวชาญ', 'ชำนาญการพิเศษ', 'ชำนาญการ', 'ไม่มีวิทยฐานะ'];
const DEPARTMENTS = ['วิชาการ', 'งบประมาณ', 'งานบุคคล', 'บริหารทั่วไป', 'กิจการนักเรียน'];
const SUBJECTS = ['ภาษาไทย', 'คณิตศาสตร์', 'วิทยาศาสตร์และเทคโนโลยี', 'สังคมศึกษาฯ', 'สุขศึกษาและพลศึกษา', 'ศิลปะ', 'การงานอาชีพ', 'ภาษาต่างประเทศ', 'ปฐมวัย', 'ผู้บริหาร'];
const GRADES = ['อ.1', 'อ.2', 'อ.3', 'ป.1', 'ป.2', 'ป.3', 'ป.4', 'ป.5', 'ป.6'];
const RANKS = ['ครูผู้ช่วย', 'คศ.1', 'คศ.2', 'คศ.3', 'คศ.4', 'คศ.5'];
const PROFILE_ROLES = ['teacher', 'deputy', 'director', 'staff'];
const COM_POSITIONS = ['ผู้อำนวยการ', 'รองผู้อำนวยการ', 'ครู', 'ศึกษานิเทศก์', 'ผู้ทรงคุณวุฒิ', 'ผู้ช่วยศาสตราจารย์', 'รองศาสตราจารย์', 'ศาสตราจารย์'];
const ROLES = ['admin', 'staff', 'teacher', 'director', 'deputy'];
const ROLE_TH = { admin: 'ผู้ดูแลระบบ', staff: 'เจ้าหน้าที่', teacher: 'ครู', director: 'ผู้อำนวยการ', deputy: 'รองผู้อำนวยการ', committee: 'กรรมการ' };

let token = localStorage.getItem(LS_TOKEN) || '';
let user = null;
try { user = JSON.parse(localStorage.getItem(LS_USER) || 'null'); } catch (e) { user = null; }
let navFlags = null; // ผลจาก action navFlags — ใช้ซ่อนเมนูที่ไม่มีงานแต่งตั้ง

function defaultNavFlags_() {
  const role = user && user.role;
  const canScore = !!role && ['teacher', 'deputy', 'director', 'admin'].indexOf(role) !== -1;
  return { committee: role === 'committee', comp2: canScore, comp3: canScore };
}
function activeNavFlags_() { return navFlags || defaultNavFlags_(); }
async function refreshNavFlags_() {
  if (!token || !user) return;
  try {
    const nf = await api('navFlags');
    navFlags = nf.flags || navFlags || defaultNavFlags_();
  } catch (e) { /* คงค่าล่าสุดไว้ถ้าเรียกไม่สำเร็จ */ }
}

/* ---------- helpers ---------- */
function esc(v) {
  return String(v === null || v === undefined ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const FOOTER_TEXT = 'BSK-PA-System copyright 2569|| พัฒนาโดย Manasay Hajida-oh';
function footerHtml_(classes) {
  return '<footer class="text-center text-white-50 small ' + (classes || '') + '">' +
    esc(FOOTER_TEXT) + '</footer>';
}

function thaiIdValid(s) {
  s = String(s || '').replace(/\D/g, '');
  if (!/^\d{13}$/.test(s)) return false;
  let sum = 0;
  for (let i = 0; i < 12; i++) sum += parseInt(s.charAt(i), 10) * (13 - i);
  return ((11 - (sum % 11)) % 10) === parseInt(s.charAt(12), 10);
}

function opts(list, cur, includeBlank) {
  let s = includeBlank ? '<option value="">—</option>' : '';
  list.forEach(function (x) {
    s += '<option value="' + esc(x) + '"' + (x === cur ? ' selected' : '') + '>' + esc(x) + '</option>';
  });
  return s;
}

function multiOpts(list, cur) {
  const arr = Array.isArray(cur) ? cur : [];
  return list.map(function (x) {
    return '<option value="' + esc(x) + '"' + (arr.indexOf(x) !== -1 ? ' selected' : '') + '>' + esc(x) + '</option>';
  }).join('');
}

function msg(text, type) {
  const box = document.getElementById('msgbox');
  if (box) {
    box.innerHTML = '<div class="alert alert-' + (type || 'success') + ' py-2 mb-3">' + esc(text) + '</div>';
    box.scrollIntoView({ block: 'nearest' });
  } else {
    document.getElementById('live').textContent = text;
  }
}

function sigId(path) {
  const m = /[?&]id=([^&]+)/.exec(String(path || ''));
  return m ? decodeURIComponent(m[1]) : '';
}

async function hydrateSignatures(root) {
  const imgs = root.querySelectorAll('img[data-sig]');
  for (const el of imgs) {
    try {
      const r = await api('signature', { id: el.dataset.sig });
      el.src = 'data:' + r.mime + ';base64,' + r.data;
    } catch (e) {
      el.alt = 'โหลดลายเซ็นไม่ได้';
    }
  }
}

function clearSession() {
  token = ''; user = null; navFlags = null;
  localStorage.removeItem(LS_TOKEN);
  localStorage.removeItem(LS_USER);
}

async function api(action, payload) {
  const body = Object.assign({ action: action }, payload || {});
  if (token) body.token = token;
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
    body: JSON.stringify(body)
  });
  const data = await res.json();
  if (!data.ok) {
    if (data.code === 401) {
      clearSession();
      if (location.hash !== '#/login') location.hash = '#/login';
    }
    const err = new Error(data.error || 'เกิดข้อผิดพลาด');
    err.code = data.code;
    throw err;
  }
  return data;
}

/* ---------- navigation: minimal sidebar (desktop) + topbar (mobile) ---------- */
const NAV_ICONS = {
  home: '<path d="M3 10.6 12 3l9 7.6"/><path d="M5.5 9.4V21h13V9.4"/><path d="M9.5 21v-6h5v6"/>',
  users: '<circle cx="9" cy="8" r="3.1"/><path d="M3.6 20c0-3.1 2.4-5 5.4-5s5.4 1.9 5.4 5"/><path d="M16 5.6a3 3 0 0 1 0 5.4"/><path d="M17.4 14.6c2 .7 3 2.3 3 4.4"/>',
  userCheck: '<circle cx="10" cy="8" r="3.1"/><path d="M4 20c0-3 2.7-5 6-5 .9 0 1.8.2 2.6.5"/><path d="m15 17 2 2 4-4"/>',
  calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  chart: '<path d="M4 20V4M4 20h16"/><path d="m7 15 4-5 3 3 5-7"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 13 9 5 9-5"/>',
  file: '<path d="M6 3h8l5 5v13H6z"/><path d="M14 3v5h5"/><path d="M9 12h7M9 16h7"/>',
  activity: '<path d="M3 12h4l3-7 4 14 3-7h4"/>',
  upload: '<path d="M12 16V4"/><path d="m7 9 5-5 5 5"/><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
  award: '<circle cx="12" cy="9" r="5"/><path d="m8.5 13-2 8 5.5-3 5.5 3-2-8"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="m13 7 4 4"/>',
  clipboard: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2h6v2"/><path d="M9 10h6M9 14h6M9 18h4"/>',
  userCircle: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.6 19c.8-2.3 2.9-3.5 5.4-3.5s4.6 1.2 5.4 3.5"/>',
  key: '<circle cx="8" cy="15" r="4"/><path d="m11 12 8-8 2 2-2 2 2 2-3 3-2-2-2 2"/>',
  history: '<path d="M4 12a8 8 0 1 0 2.3-5.7"/><path d="M3.5 4v4h4"/><path d="M12 8v4l3 2"/>',
  panel: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
  logout: '<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4"/><path d="m14 8 4 4-4 4"/><path d="M18 12H9"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>'
};

function ico(name) {
  return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    (NAV_ICONS[name] || NAV_ICONS.home) + '</svg>';
}

function navGroups() {
  const canManage = user && ['admin', 'staff'].indexOf(user.role) !== -1;
  const isAdmin = user && user.role === 'admin';
  const canTrack = user && ['admin', 'staff'].indexOf(user.role) !== -1;
  const canSubmit = user && ['teacher', 'deputy'].indexOf(user.role) !== -1;
  const canC2Score = user && ['teacher', 'deputy', 'director', 'admin'].indexOf(user.role) !== -1;
  const isCommittee = user && user.role === 'committee';
  const canProfile = user && PROFILE_ROLES.indexOf(user.role) !== -1;
  const flags = activeNavFlags_();
  const groups = [
    { label: 'ภาพรวม', items: [
      { href: '#/dashboard', label: 'หน้าหลัก', icon: 'home' }
    ] },
    { label: 'บริหาร', items: [
      isAdmin && { href: '#/fiscal', label: 'ปีงบ', icon: 'calendar' },
      canTrack && { href: '#/pa-tracking', label: 'ติดตาม PA', icon: 'chart' },
      canTrack && { href: '#/assign', label: 'แต่งตั้งกรรมการ', icon: 'userCheck' },
      canTrack && { href: '#/comp2-assign', label: 'แต่งตั้ง อป.2', icon: 'layers' },
      canTrack && { href: '#/comp2-overview', label: 'ภาพรวม อป.2', icon: 'layers' },
      canTrack && { href: '#/comp3-assign', label: 'แต่งตั้ง อป.3', icon: 'layers' },
      canTrack && { href: '#/comp3-overview', label: 'ภาพรวม อป.3', icon: 'layers' }
    ].filter(Boolean) },
    { label: 'จัดการข้อมูล', items: [
      canManage && { href: '#/personnel', label: 'บุคลากร', icon: 'users' },
      canManage && { href: '#/committees', label: 'กรรมการ', icon: 'clipboard' }
    ].filter(Boolean) },
    { label: 'รายงาน', items: [
      canTrack && { href: '#/pa3-report', label: 'PA 3', icon: 'file' },
      canTrack && { href: '#/sum3-report', label: 'SUM3', icon: 'file' },
      canTrack && { href: '#/summary-3comp', label: 'สรุป 3 องค์', icon: 'file' },
      canTrack && { href: '#/promotion-report', label: 'เลื่อนขั้น', icon: 'file' },
      canTrack && { href: '#/assign-report', label: 'สถานะแต่งตั้ง', icon: 'file' },
      user.role === 'staff' && { href: '#/progress', label: 'ติดตาม Progress', icon: 'activity' }
    ].filter(Boolean) },
    { label: 'งานของฉัน', items: [
      canSubmit && { href: '#/pa', label: 'ส่ง PA', icon: 'upload' },
      canSubmit && { href: '#/results', label: 'ผลประเมิน', icon: 'award' },
      canC2Score && flags.comp2 && { href: '#/comp2', label: 'ให้คะแนน อป.2', icon: 'layers' },
      canC2Score && flags.comp3 && { href: '#/comp3', label: 'ให้คะแนน อป.3', icon: 'layers' },
      isCommittee && flags.committee && { href: '#/committee', label: 'งานประเมิน', icon: 'clipboard' }
    ].filter(Boolean) },
    { label: 'บัญชี', items: [
      canProfile && { href: '#/profile', label: 'ข้อมูลส่วนตัว', icon: 'userCircle' },
      { href: '#/password', label: 'เปลี่ยนรหัสผ่าน', icon: 'key' },
      isAdmin && { href: '#/audit', label: 'Audit Log', icon: 'history' }
    ].filter(Boolean) }
  ];
  return groups.filter(function (g) { return g.items.length; });
}

function navCurrent_() {
  const p = (location.hash || '#/dashboard').replace(/^#\/?/, '').split('/')[0] || 'dashboard';
  if (p === 'eval') return '#/committee';
  if (p === 'comp2-results' || p === 'comp3-results') return '#/results';
  return '#/' + p;
}

function navbar() {
  const cur = navCurrent_();
  const link = function (it) {
    const on = it.href === cur;
    return '<a class="pa-link' + (on ? ' active' : '') + '" href="' + it.href + '"' +
      (on ? ' aria-current="page"' : '') + ' title="' + esc(it.label) + '">' +
      ico(it.icon) + '<span>' + esc(it.label) + '</span></a>';
  };
  let nav = '<div class="pa-nav">' +
    '<button class="pa-nav-row" id="navCollapse" type="button" title="ยุบ / ขยายเมนู">' +
      ico('panel') + '<span>ยุบ / ขยายเมนู</span></button>';
  navGroups().forEach(function (g) {
    nav += '<div class="pa-group"><div class="pa-group-label">' + esc(g.label) + '</div>' +
      g.items.map(link).join('') + '</div>';
  });
  nav += '<div class="pa-group pa-group-last">' +
    '<button class="pa-nav-row" id="logoutBtn" type="button" title="ออกจากระบบ">' +
      ico('logout') + '<span>ออกจากระบบ</span></button></div></div>';

  const initial = String(user.name || '?').trim().charAt(0) || '?';
  return '<aside class="pa-sidebar" id="paSidebar" aria-label="เมนูหลัก">' +
      '<div class="pa-sidebar-head"><a class="pa-brand" href="#/dashboard" title="bskpa-system">' +
        '<span class="pa-logo">PA</span><span class="pa-brand-txt">bskpa<span>system</span></span></a></div>' +
      nav +
      '<div class="pa-sidebar-foot"><span class="pa-avatar" id="navAvatar">' + esc(initial) + '</span>' +
        '<span class="pa-user-meta"><strong>' + esc(user.name) + '</strong><small>' +
          esc(ROLE_TH[user.role] || user.role) + '</small></span></div>' +
    '</aside>';
}

let navEscBound = false;
function layout(title, body) {
  const collapsed = localStorage.getItem('bskpa_nav_collapsed') === '1';
  app.innerHTML = '<div class="pa-shell" data-role="' + esc(user.role) + '" data-collapsed="' +
      (collapsed ? '1' : '0') + '">' +
    navbar() +
    '<div class="pa-backdrop" id="navBackdrop"></div>' +
    '<div class="pa-content">' +
      '<header class="pa-topbar">' +
        '<button class="pa-icon-btn" id="navOpen" type="button" aria-label="เปิดเมนู" aria-expanded="false">' +
          ico('menu') + '</button>' +
        '<a class="pa-topbar-brand" href="#/dashboard">bskpa<span>system</span></a>' +
        '<span class="pa-topbar-role">' + esc(ROLE_TH[user.role] || user.role) + '</span>' +
      '</header>' +
      '<main class="pa-page container-fluid px-3 px-lg-4 py-4">' +
        '<div class="pa-page-head"><h1 class="pa-page-title">' + esc(title) + '</h1></div>' +
        '<div id="msgbox"></div>' + body +
        footerHtml_('mt-4 pt-3 border-top') +
      '</main>' +
    '</div>' +
  '</div>';

  const shell = app.querySelector('.pa-shell');
  const openBtn = document.getElementById('navOpen');
  const closeNav = function () {
    shell.classList.remove('nav-open');
    openBtn.setAttribute('aria-expanded', 'false');
  };
  document.getElementById('logoutBtn').addEventListener('click', async function () {
    try { await api('logout'); } catch (e) {}
    clearSession();
    location.hash = '#/login';
  });
  document.getElementById('navCollapse').addEventListener('click', function () {
    const v = shell.dataset.collapsed !== '1';
    shell.dataset.collapsed = v ? '1' : '0';
    localStorage.setItem('bskpa_nav_collapsed', v ? '1' : '0');
    closeNav();
  });
  openBtn.addEventListener('click', function () {
    const open = !shell.classList.contains('nav-open');
    shell.classList.toggle('nav-open', open);
    openBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  document.getElementById('navBackdrop').addEventListener('click', closeNav);
  shell.querySelectorAll('.pa-sidebar a[href^="#/"]').forEach(function (a) {
    a.addEventListener('click', closeNav);
  });
  if (!navEscBound) {
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        const open = document.querySelector('.pa-shell.nav-open');
        if (open) { open.classList.remove('nav-open'); const b = document.getElementById('navOpen'); if (b) b.setAttribute('aria-expanded', 'false'); }
      }
    });
    navEscBound = true;
  }
}

/* ---------- login ---------- */
function renderLogin() {
  app.innerHTML = '' +
  '<div class="aurora"><span></span><span></span><span></span></div>' +
  '<div class="login-page">' +
    '<main class="login-main">' +
      '<section class="login-card glass-card p-3 p-lg-4">' +
        '<div class="login-brand text-center mb-3">' +
          '<div class="logo-mark">PA</div>' +
          '<h1 class="h6 fw-bold mt-2 mb-1">ระบบส่งและประเมินผล PA</h1>' +
          '<p class="text-white-50 small mb-0">โรงเรียนบ้านสุไหงโก-ลก · สพป.นราธิวาส เขต 2</p>' +
        '</div>' +
        '<h2 class="h5 mb-3 text-center">เข้าสู่ระบบ</h2>' +
        '<div id="msgbox"></div>' +
        '<form id="loginForm" autocomplete="off">' +
          '<label class="form-label small text-white-50 mb-1" for="loginUsername">ชื่อผู้ใช้ (Username)</label>' +
          '<div class="input-group mb-2"><span class="input-group-text">@</span>' +
            '<input id="loginUsername" class="form-control" name="username" required maxlength="50" autofocus placeholder="เช่น 001234 หรือ com001" autocomplete="username"></div>' +
          '<label class="form-label small text-white-50 mb-1" for="loginPassword">รหัสผ่าน (Password)</label>' +
          '<div class="input-group mb-1"><span class="input-group-text">•••</span>' +
            '<input id="loginPassword" class="form-control" name="password" type="password" required placeholder="รหัสผ่านของบัญชีคุณ" autocomplete="current-password">' +
            '<button class="btn btn-outline-secondary pw-toggle" type="button" id="pwToggle" title="แสดงรหัสผ่าน"><span id="eyeIcon">👁</span></button></div>' +
          '<button class="btn btn-success w-100 mt-2" type="submit">เข้าสู่ระบบ</button>' +
        '</form>' +
        '<button class="btn btn-outline-info btn-sm w-100 mt-2" type="button" data-bs-toggle="modal" data-bs-target="#teacherDemoModal">▶ ดูสาธิตการใช้งาน (ครู): ส่งลิงก์ 3 รายการ</button>' +
        '<div class="login-help mt-3">' +
          '<div class="login-help-title mb-1">ตัวอย่างการกรอก</div>' +
          '<div class="login-help-group">' +
            '<div class="login-help-group-title">ครูและบุคลากร</div>' +
            '<div class="login-help-line"><span class="login-help-key">Username :</span> เลขท้าย 6 หลักของบัตรประชาชน (<code>001234</code>)</div>' +
            '<div class="login-help-line"><span class="login-help-key">Password :</span> <code>bsk+4</code> หลักท้ายบัตร (เช่น <code>bsk1234</code>)</div>' +
          '</div>' +
          '<div class="login-help-group mt-2">' +
            '<div class="login-help-group-title">กรรมการ</div>' +
            '<div class="login-help-line"><span class="login-help-key">Username:</span> <code>comxxx</code> ( xxx คือ เลขประจำตัว 3 หลัก)</div>' +
            '<div class="login-help-line"><span class="login-help-key">Password:</span> รหัส 6 ตัวตามสลิป</div>' +
          '</div>' +
          '<div class="small text-white-50 mt-2">เปลี่ยนรหัสเองแล้วจำไม่ได้ → ติดต่อ admin เพื่อรีเซ็ต</div>' +
        '</div>' +
        '<div class="role-chips mt-2 small text-white-50 text-center">รองรับทุกบทบาทในสถานศึกษา</div>' +
      '</section>' +
    '</main>' +
    '<div class="modal fade demo-modal" id="teacherDemoModal" tabindex="-1" aria-labelledby="teacherDemoLabel" aria-hidden="true">' +
      '<div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">' +
        '<div class="modal-content">' +
          '<div class="modal-header border-0 pb-1">' +
            '<div>' +
              '<div class="small text-white-50">สาธิตการใช้งาน · สำหรับครู/บุคลากร</div>' +
              '<h5 class="modal-title mt-1" id="teacherDemoLabel">การนำส่งลิงก์ PA 3 รายการ</h5>' +
            '</div>' +
            '<button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal" aria-label="ปิด"></button>' +
          '</div>' +
          '<div class="modal-body pt-1">' +
            '<div class="demo-progress mb-3">' +
              '<div class="progress" style="height:6px"><div class="progress-bar" id="demoBar" style="width:20%"></div></div>' +
              '<div class="small text-white-50 mt-1" id="demoCounter">ขั้นตอน 1 / 5</div>' +
            '</div>' +
            '<section class="demo-step active" data-step="1">' +
              '<h6 class="demo-step-title">1️⃣ เข้าสู่ระบบ</h6>' +
              '<div class="demo-mock">' +
                '<div class="demo-mock-row"><span>Username</span><code>001234</code></div>' +
                '<div class="demo-mock-row"><span>Password</span><code>••••••</code></div>' +
                '<div class="demo-mock-btn">เข้าสู่ระบบ</div>' +
              '</div>' +
              '<p class="demo-note mb-0">ใช้ <strong>Username</strong> = เลขท้าย 6 หลักของบัตรประชาชน · <strong>Password</strong> = <code>bsk</code> + 4 หลักท้ายบัตร (หรือรหัสที่เปลี่ยนเอง) · จำไม่ได้ติดต่อ admin</p>' +
            '</section>' +
            '<section class="demo-step" data-step="2">' +
              '<h6 class="demo-step-title">2️⃣ เปิดเมนู ส่ง PA</h6>' +
              '<div class="demo-mock">' +
                '<div class="demo-menu-item">🏠 ภาพรวม</div>' +
                '<div class="demo-menu-item active">📤 งานของฉัน → ส่ง PA</div>' +
                '<div class="demo-menu-item">📊 ผลประเมิน</div>' +
              '</div>' +
              '<p class="demo-note mb-0">หลังล็อกอินให้กด <strong>งานของฉัน → ส่ง PA</strong> (มือถือกด ☰ ก่อน) · หน้าจะแสดงปี active <code>2570</code> และสถานะ <span class="badge text-bg-warning">0/3</span></p>' +
            '</section>' +
            '<section class="demo-step" data-step="3">' +
              '<h6 class="demo-step-title">3️⃣ เตรียมลิงก์จาก Google Drive</h6>' +
              '<div class="demo-mock">' +
                '<div class="demo-list-row"><span class="demo-num">1</span><span>ข้อตกลง PA</span><code>https://drive.google.com/…</code></div>' +
                '<div class="demo-list-row"><span class="demo-num">2</span><span>รายงานรอบ 1</span><code>https://drive.google.com/…</code></div>' +
                '<div class="demo-list-row"><span class="demo-num">3</span><span>รายงานรอบ 2</span><code>https://drive.google.com/…</code></div>' +
              '</div>' +
              '<p class="demo-note mb-0">เปิดไฟล์ใน Drive → <strong>Share</strong> → เลือก <strong>ทุกคนที่มีลิงก์</strong> → คัดลอกลิงก์ · อย่าใส่ลิงก์ที่ต้องขอสิทธิ์</p>' +
            '</section>' +
            '<section class="demo-step" data-step="4">' +
              '<h6 class="demo-step-title">4️⃣ วางลิงก์แล้วกดบันทึก</h6>' +
              '<div class="demo-mock">' +
                '<label class="demo-field"><span>ข้อตกลง PA</span><input class="form-control form-control-sm" value="https://drive.google.com/…" readonly></label>' +
                '<label class="demo-field"><span>รายงานรอบ 1</span><input class="form-control form-control-sm" value="https://drive.google.com/…" readonly></label>' +
                '<label class="demo-field"><span>รายงานรอบ 2</span><input class="form-control form-control-sm" value="https://drive.google.com/…" readonly></label>' +
                '<div class="demo-mock-btn">บันทึกลิงก์</div>' +
              '</div>' +
              '<p class="demo-note mb-0">วางลิงก์ทีละช่องแล้วกด <strong>บันทึกลิงก์</strong> · เว้นช่องว่างแล้วบันทึก = ลบลิงก์นั้น · บันทึกตามปี active เท่านั้น</p>' +
            '</section>' +
            '<section class="demo-step" data-step="5">' +
              '<h6 class="demo-step-title">5️⃣ ตรวจสถานะ 3/3 และดูผล</h6>' +
              '<div class="demo-mock text-center">' +
                '<div class="demo-big-status">3 / 3</div>' +
                '<div class="small text-white-50">ส่งครบแล้ว ✅</div>' +
                '<div class="demo-mock-btn mt-2">ดูผลประเมิน / พิมพ์</div>' +
              '</div>' +
              '<p class="demo-note mb-0">กลับหน้าหลักจะเห็นจำนวนลิงก์ที่ส่งแล้ว · เมนู <strong>ผลประเมิน</strong> จะเปิดตามสวิตช์ที่ admin กด · <strong>ผู้อำนวยการไม่ต้องส่ง PA</strong></p>' +
            '</section>' +
          '</div>' +
          '<div class="modal-footer border-0 pt-1">' +
            '<a class="btn btn-link btn-sm text-white-50 me-auto" href="https://github.com/psbsk-school/pabsksystem/blob/main/docs/TEACHER_DEMO.md" target="_blank" rel="noopener">เปิดคู่มือฉบับเต็ม (.md)</a>' +
            '<button type="button" class="btn btn-outline-secondary btn-sm" id="demoPrev">ย้อนกลับ</button>' +
            '<button type="button" class="btn btn-success btn-sm" id="demoNext">ถัดไป</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</div>' +
    footerHtml_('py-2') +
  '</div>';

  const form = document.getElementById('loginForm');
  const pw = form.elements['password'];
  document.getElementById('pwToggle').addEventListener('click', function () {
    pw.type = pw.type === 'password' ? 'text' : 'password';
    document.getElementById('eyeIcon').textContent = pw.type === 'password' ? '👁' : '🙈';
    pw.focus();
  });
  form.addEventListener('submit', async function (e) {
    e.preventDefault();
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'กำลังเข้าสู่ระบบ…';
    try {
      const r = await api('login', { username: form.elements['username'].value.trim(), password: pw.value });
      token = r.token; user = r.user;
      localStorage.setItem(LS_TOKEN, token);
      localStorage.setItem(LS_USER, JSON.stringify(user));
      navFlags = null; // route() จะโหลดสิทธิ์เมนูจาก navFlags ใหม่
      location.hash = '#/dashboard';
    } catch (err) {
      msg(err.message, 'danger');
      btn.disabled = false; btn.textContent = 'เข้าสู่ระบบ';
    }
  });

  const demoEl = document.getElementById('teacherDemoModal');
  const demoSteps = Array.prototype.slice.call(demoEl.querySelectorAll('.demo-step'));
  const demoPrev = document.getElementById('demoPrev');
  const demoNext = document.getElementById('demoNext');
  const demoBar = document.getElementById('demoBar');
  const demoCounter = document.getElementById('demoCounter');
  let demoIdx = 0;
  function showDemoStep(i) {
    demoIdx = Math.max(0, Math.min(demoSteps.length - 1, i));
    demoSteps.forEach(function (el, k) { el.classList.toggle('active', k === demoIdx); });
    demoBar.style.width = ((demoIdx + 1) / demoSteps.length * 100) + '%';
    demoCounter.textContent = 'ขั้นตอน ' + (demoIdx + 1) + ' / ' + demoSteps.length;
    demoPrev.disabled = demoIdx === 0;
    demoNext.textContent = demoIdx === demoSteps.length - 1 ? 'เสร็จสิ้น' : 'ถัดไป';
  }
  demoEl.addEventListener('shown.bs.modal', function () { showDemoStep(0); });
  demoPrev.addEventListener('click', function () { showDemoStep(demoIdx - 1); });
  demoNext.addEventListener('click', function () {
    if (demoIdx === demoSteps.length - 1) {
      bootstrap.Modal.getOrCreateInstance(demoEl).hide();
    } else {
      showDemoStep(demoIdx + 1);
    }
  });
}

/* ---------- Phase 2F: โปรไฟล์ / เปลี่ยนรหัสผ่าน / audit ---------- */
async function renderProfile() {
  layout('ข้อมูลส่วนตัว', '<div id="profileBox">กำลังโหลด…</div>');
  const box = document.getElementById('profileBox');
  try {
    const r = await api('profile');
    const u = r.user || user;
    box.innerHTML = '' +
      '<div class="glass-card card"><div class="card-body">' +
        '<div class="small text-white-50 mb-3">' +
          'บัญชี <strong class="text-white">' + esc(u.username) + '</strong> · ' +
          'เลขบัตร <strong class="text-white">' + esc(u.id_card) + '</strong> · ' +
          'สิทธิ์ <strong class="text-white">' + esc(ROLE_TH[u.role] || u.role) + '</strong> · ' +
          'สถานะ ' + esc(u.status || 'active') +
        '</div>' +
        '<div class="alert alert-info py-2 small">ล็อก: เลขบัตรประชาชน / ชื่อผู้ใช้ / สิทธิ์ / สถานะ — ติดต่อ admin หากต้องการเปลี่ยน</div>' +
        '<form id="profileForm" autocomplete="off"><div class="row g-3">' +
          '<div class="col-md-2"><label class="form-label">คำนำหน้า *</label><select class="form-select" name="prefix" required>' + opts(PREFIXES, u.prefix, true) + '</select></div>' +
          '<div class="col-md-5"><label class="form-label">ชื่อ *</label><input class="form-control" name="first_name" maxlength="100" required></div>' +
          '<div class="col-md-5"><label class="form-label">นามสกุล *</label><input class="form-control" name="last_name" maxlength="100" required></div>' +
          '<div class="col-md-4"><label class="form-label">ประเภทบุคลากร *</label><select class="form-select" name="personnel_type" required>' + opts(PERSONNEL_TYPES, u.personnel_type, true) + '</select></div>' +
          '<div class="col-md-4"><label class="form-label">ตำแหน่ง *</label><select class="form-select" name="position" required>' + opts(POSITIONS, u.position, true) + '</select></div>' +
          '<div class="col-md-4"><label class="form-label">วิทยฐานะ <span class="multi-hint" id="pfStandingHint"></span></label><select class="form-select" name="academic_standing">' + opts(STANDINGS, u.academic_standing, true) + '</select></div>' +
          '<div class="col-md-4"><label class="form-label">กลุ่มงาน <span class="multi-hint" id="pfDeptHint"></span></label><select class="form-select" name="department" size="3">' + multiOpts(DEPARTMENTS, u.department) + '</select></div>' +
          '<div class="col-md-4"><label class="form-label">กลุ่มสาระ</label><select class="form-select" name="subject_group">' + opts(SUBJECTS, u.subject_group, true) + '</select></div>' +
          '<div class="col-md-4"><label class="form-label">สายชั้น <span class="multi-hint" id="pfGradeHint"></span></label><select class="form-select" name="grade_level" size="3">' + multiOpts(GRADES, u.grade_level) + '</select></div>' +
          '<div class="col-md-2"><label class="form-label">ห้อง</label><select class="form-select" name="room">' + opts(['1', '2', '3', '4', '5', '6'], String(u.room || ''), true) + '</select></div>' +
          '<div class="col-md-3"><label class="form-label">อันดับเงินเดือน</label><select class="form-select" name="salary_rank">' + opts(RANKS, u.salary_rank, true) + '</select></div>' +
          '<div class="col-md-3"><label class="form-label">อัตราเงินเดือน</label><input class="form-control" name="salary_amount" type="number" min="0" max="9999999.99" step="0.01"></div>' +
          '<div class="col-md-3"><label class="form-label">ตำแหน่งหัวหน้า</label>' +
            '<div class="form-check"><input class="form-check-input" type="checkbox" name="is_head_department" id="pfHd"><label class="form-check-label" for="pfHd">หัวหน้ากลุ่มงาน</label></div>' +
            '<div class="form-check"><input class="form-check-input" type="checkbox" name="is_head_grade" id="pfHg"><label class="form-check-label" for="pfHg">หัวหน้าสายชั้น</label></div></div>' +
        '</div>' +
        '<div class="d-flex gap-2 mt-4"><button class="btn btn-success" type="submit">บันทึกข้อมูลส่วนตัว</button>' +
          '<a class="btn btn-outline-secondary" href="#/dashboard">กลับ</a></div>' +
        '</form></div></div>';

    const f = document.getElementById('profileForm');
    const set = function (n, v) { if (f.elements[n]) f.elements[n].value = v === null || v === undefined ? '' : v; };
    ['prefix', 'first_name', 'last_name', 'personnel_type', 'position', 'academic_standing',
      'subject_group', 'room', 'salary_rank', 'salary_amount'].forEach(function (n) { set(n, u[n]); });
    f.elements['department'].innerHTML = multiOpts(DEPARTMENTS, u.department);
    f.elements['grade_level'].innerHTML = multiOpts(GRADES, u.grade_level);
    f.elements['is_head_department'].checked = !!u.is_head_department;
    f.elements['is_head_grade'].checked = !!u.is_head_grade;

    function applyRules() {
      const pt = f.elements['personnel_type'].value;
      const isDir = DIRECTOR_POSITIONS.indexOf(f.elements['position'].value) !== -1;
      const stand = f.elements['academic_standing'];
      stand.disabled = pt !== 'ข้าราชการ';
      if (stand.disabled) stand.value = 'ไม่มีวิทยฐานะ';
      document.getElementById('pfStandingHint').textContent = pt === 'ข้าราชการ' ? '*' : '(ไม่มีวิทยฐานะ)';
      ['department', 'grade_level'].forEach(function (n) {
        const el = f.elements[n];
        if (isDir) el.setAttribute('multiple', 'multiple');
        else {
          el.removeAttribute('multiple');
          if (el.selectedOptions.length > 1) {
            for (let i = 1; i < el.selectedOptions.length; i++) el.selectedOptions[i].selected = false;
          }
        }
      });
      document.getElementById('pfDeptHint').textContent = isDir ? '(เลือกได้หลาย)' : '(เลือกได้ 1)';
      document.getElementById('pfGradeHint').textContent = isDir ? '(เลือกได้หลาย)' : '(เลือกได้ 1)';
      f.elements['is_head_department'].disabled = isDir;
      f.elements['is_head_grade'].disabled = isDir;
      if (isDir) { f.elements['is_head_department'].checked = false; f.elements['is_head_grade'].checked = false; }
    }
    ['personnel_type', 'position'].forEach(function (n) { f.elements[n].addEventListener('change', applyRules); });
    applyRules();

    f.addEventListener('submit', async function (e) {
      e.preventDefault();
      const btn = f.querySelector('button[type=submit]');
      btn.disabled = true; btn.textContent = 'กำลังบันทึก…';
      try {
        const res = await api('profileSave', {
          prefix: f.elements['prefix'].value,
          first_name: f.elements['first_name'].value.trim(),
          last_name: f.elements['last_name'].value.trim(),
          personnel_type: f.elements['personnel_type'].value,
          position: f.elements['position'].value,
          academic_standing: f.elements['academic_standing'].value,
          department: Array.from(f.elements['department'].selectedOptions).map(function (o) { return o.value; }),
          subject_group: f.elements['subject_group'].value,
          grade_level: Array.from(f.elements['grade_level'].selectedOptions).map(function (o) { return o.value; }),
          room: f.elements['room'].value,
          salary_rank: f.elements['salary_rank'].value,
          salary_amount: f.elements['salary_amount'].value,
          is_head_department: f.elements['is_head_department'].checked,
          is_head_grade: f.elements['is_head_grade'].checked
        });
        user = res.user;
        localStorage.setItem(LS_USER, JSON.stringify(user));
        const navName = document.querySelector('.pa-user-meta strong');
        if (navName) navName.textContent = user.name;
        const navRole = document.querySelector('.pa-user-meta small');
        if (navRole) navRole.textContent = ROLE_TH[user.role] || user.role;
        const navAvatar = document.getElementById('navAvatar');
        if (navAvatar) navAvatar.textContent = String(user.name || '?').trim().charAt(0) || '?';
        msg('บันทึกข้อมูลส่วนตัวเรียบร้อย', 'success');
      } catch (err) { msg(err.message, 'danger'); }
      finally { btn.disabled = false; btn.textContent = 'บันทึกข้อมูลส่วนตัว'; }
    });
  } catch (err) {
    box.innerHTML = '<div class="alert alert-danger">' + esc(err.message) + '</div>';
  }
}

function renderPasswordChange() {
  layout('เปลี่ยนรหัสผ่าน', '' +
    '<div class="glass-card card" style="max-width:560px"><div class="card-body">' +
      '<p class="small text-white-50">รหัสผ่านใหม่ต้องมีความยาว 6–50 ตัวอักษร หลังเปลี่ยน อุปกรณ์อื่นที่ล็อกอยู่จะถูกออกจากระบบ</p>' +
      '<form id="pwChangeForm" autocomplete="off">' +
        '<div class="input-group mb-3"><span class="input-group-text">เดิม</span>' +
          '<input class="form-control" name="oldPassword" type="password" required autocomplete="current-password">' +
          '<button class="btn btn-outline-secondary" type="button" id="pwShow" title="แสดง/ซ่อนรหัสผ่าน">👁</button></div>' +
        '<div class="mb-3"><label class="form-label">รหัสผ่านใหม่</label>' +
          '<input class="form-control" name="newPassword" type="password" minlength="6" maxlength="50" required autocomplete="new-password"></div>' +
        '<div class="mb-4"><label class="form-label">ยืนยันรหัสผ่านใหม่</label>' +
          '<input class="form-control" name="confirmPassword" type="password" minlength="6" maxlength="50" required autocomplete="new-password"></div>' +
        '<div class="d-flex gap-2"><button class="btn btn-success" type="submit">เปลี่ยนรหัสผ่าน</button>' +
          '<a class="btn btn-outline-secondary" href="#/dashboard">กลับ</a></div>' +
      '</form></div></div>');

  const f = document.getElementById('pwChangeForm');
  const inputs = Array.from(f.querySelectorAll('input[type="password"]'));
  document.getElementById('pwShow').addEventListener('click', function () {
    const show = inputs[0].type === 'password';
    inputs.forEach(function (i) { i.type = show ? 'text' : 'password'; });
    this.textContent = show ? '🙈' : '👁';
  });
  f.addEventListener('submit', async function (e) {
    e.preventDefault();
    if (f.elements['newPassword'].value !== f.elements['confirmPassword'].value) {
      msg('รหัสผ่านใหม่กับยืนยันไม่ตรงกัน', 'danger'); return;
    }
    const btn = f.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'กำลังเปลี่ยน…';
    try {
      await api('passwordChange', {
        oldPassword: f.elements['oldPassword'].value,
        newPassword: f.elements['newPassword'].value,
        confirmPassword: f.elements['confirmPassword'].value
      });
      f.reset();
      msg('เปลี่ยนรหัสผ่านเรียบร้อย — อุปกรณ์อื่นถูกออกจากระบบแล้ว', 'success');
    } catch (err) { msg(err.message, 'danger'); }
    finally { btn.disabled = false; btn.textContent = 'เปลี่ยนรหัสผ่าน'; }
  });
}

async function renderAudit() {
  layout('Audit Log', '<div id="auditBox">กำลังโหลด…</div>');
  const box = document.getElementById('auditBox');
  try {
    const r = await api('auditList');
    const rows = r.entries || [];
    if (!rows.length) { box.innerHTML = '<div class="alert alert-info">ยังไม่มีประวัติการเปลี่ยนแปลง</div>'; return; }
    box.innerHTML = '' +
      '<div class="glass-card card"><div class="card-body p-3 table-responsive">' +
        '<table class="table table-striped table-dark table-sm mb-0"><thead><tr>' +
          '<th>เวลา</th><th>ผู้ใช้</th><th>สิทธิ์</th><th>รายการ</th><th>รายละเอียด</th>' +
        '</tr></thead><tbody>' +
        rows.map(function (e) {
          const d = new Date(e.at);
          const at = isNaN(d.getTime()) ? String(e.at || '') : d.toLocaleString('th-TH');
          return '<tr><td class="text-nowrap">' + esc(at) + '</td><td>' + esc(e.username) + '</td><td>' +
            esc(ROLE_TH[e.role] || e.role) + '</td><td>' + esc(e.action) + '</td><td>' + esc(e.detail) + '</td></tr>';
        }).join('') +
        '</tbody></table></div></div>';
  } catch (err) {
    box.innerHTML = '<div class="alert alert-danger">' + esc(err.message) + '</div>';
  }
}

/* ---------- dashboard ---------- */
async function renderDashboard() {
  layout('หน้าหลัก', '<div id="dash">กำลังโหลด…</div>');
  const box = document.getElementById('dash');
  const canManage = ['admin', 'staff'].indexOf(user.role) !== -1;
  const canTrack = ['admin', 'staff'].indexOf(user.role) !== -1;
  const canSubmit = ['teacher', 'deputy'].indexOf(user.role) !== -1;
  const isCommittee = user.role === 'committee';
  try {
    const s = await api('settingsList');
    const st = s.settings || {};
    let counts = '';
    if (canManage) {
      const [u, c] = await Promise.all([api('userList'), api('committeeList')]);
      const cu = (u.users || []).filter(function (x) { return x.status === 'active'; }).length;
      const cc = (c.users || []).filter(function (x) { return x.status === 'active'; }).length;
      counts = '' +
        '<div class="row g-3 mb-4">' +
          '<div class="col-md-4"><div class="glass-card card p-4 h-100">' +
            '<div class="small text-white-50">บุคลากรที่ใช้งาน</div><div class="display-6">' + cu + '</div>' +
            '<a class="btn btn-sm btn-outline-success mt-2" href="#/personnel">จัดการบุคลากร</a></div></div>' +
          '<div class="col-md-4"><div class="glass-card card p-4 h-100">' +
            '<div class="small text-white-50">กรรมการที่ใช้งาน</div><div class="display-6">' + cc + '</div>' +
            '<a class="btn btn-sm btn-outline-info mt-2" href="#/committees">จัดการกรรมการ</a></div></div>' +
          '<div class="col-md-4"><div class="glass-card card p-4 h-100">' +
            '<div class="small text-white-50">สิทธิ์ของคุณ</div><div class="h4 mt-2">' + esc(ROLE_TH[user.role] || user.role) + '</div>' +
            '<div class="small text-white-50 mt-2">เข้าสู่ระบบเมื่อ ' + esc(new Date().toLocaleDateString('th-TH')) + '</div></div></div>' +
        '</div>';
    }

    let paCard = '';
    if (canSubmit) {
      const r = await api('paGet');
      const y = r.year;
      const sub = r.submission || {};
      const done = ['pa_agreement_link', 'report_1_link', 'report_2_link'].filter(function (k) { return !!sub[k]; }).length;
      paCard = '<div class="glass-card card mb-4"><div class="card-body">' +
        '<h5 class="card-title">📤 ข้อตกลง PA และรายงาน</h5>' +
        (y
          ? '<div class="text-white-50 small mb-2">ปีงบ ' + esc(y.year_name) +
            ' · ส่งแล้ว <strong class="text-white">' + done + '/3</strong> ลิงก์</div>' +
            '<div class="d-flex flex-wrap gap-2 mb-3">' +
              '<span class="badge ' + (sub.pa_agreement_link ? 'text-bg-success' : 'text-bg-secondary') + '">ข้อตกลง PA</span>' +
              '<span class="badge ' + (sub.report_1_link ? 'text-bg-success' : 'text-bg-secondary') + '">รายงานรอบ 1</span>' +
              '<span class="badge ' + (sub.report_2_link ? 'text-bg-success' : 'text-bg-secondary') + '">รายงานรอบ 2</span>' +
            '</div>'
          : '<div class="alert alert-warning py-2">ยังไม่มีปีงบ active — ติดต่อ admin ก่อนส่ง PA</div>') +
        '<a class="btn btn-sm btn-success" href="#/pa">เปิดหน้าส่ง PA</a> ' +
        '<a class="btn btn-sm btn-outline-success" href="#/results">📊 ดูผลการประเมิน</a>' +
      '</div></div>';
    }

    let committeeCard = '';
    if (isCommittee) {
      const t = await api('committeeTasks');
      const rows = t.rows || [];
      const ready = rows.filter(function (r) { return !!r.submission_id; }).length;
      const openR1 = rows.filter(function (r) { return r.submission_id && r.round1_open; }).length;
      const openR2 = rows.filter(function (r) { return r.submission_id && r.round2_open; }).length;
      committeeCard = '<div class="glass-card card mb-4"><div class="card-body">' +
        '<h5 class="card-title">⚖️ งานประเมินของฉัน</h5>' +
        '<div class="small text-white-50 mb-2">ได้รับมอบหมาย ' + rows.length + ' คน · มี PA แล้ว ' + ready +
          ' คน · รอบ 1 เปิด ' + openR1 + ' · รอบ 2 เปิด ' + openR2 + '</div>' +
        '<a class="btn btn-sm btn-info" href="#/committee">เปิดรายการประเมิน</a>' +
      '</div></div>';
    }

    let shortcuts = '<div class="d-flex flex-wrap gap-2 mb-4">';
    if (user.role === 'admin') shortcuts += '<a class="btn btn-sm btn-outline-primary" href="#/fiscal">📅 จัดการปีงบ</a>' +
      '<a class="btn btn-sm btn-outline-secondary" href="#/audit">📜 Audit Log</a>';
    if (canTrack) shortcuts += '<a class="btn btn-sm btn-outline-info" href="#/pa-tracking">📊 ติดตามการส่ง PA</a>' +
      '<a class="btn btn-sm btn-outline-warning" href="#/assign">⚖️ แต่งตั้งกรรมการ</a>';
    if (isCommittee) shortcuts += '<a class="btn btn-sm btn-outline-info" href="#/committee">📝 ประเมิน PA</a>';
    if (PROFILE_ROLES.indexOf(user.role) !== -1) shortcuts += '<a class="btn btn-sm btn-outline-success" href="#/profile">👤 ข้อมูลส่วนตัว</a>';
    shortcuts += '<a class="btn btn-sm btn-outline-dark" href="#/password">🔒 เปลี่ยนรหัสผ่าน</a>';
    if (!canManage && !canSubmit && !isCommittee) {
      shortcuts += '<span class="text-white-50 small align-self-center">สวัสดี ' + esc(user.name) + '</span>';
    }
    shortcuts += '</div>';

    box.innerHTML = '' +
      '<div class="glass-card card mb-4"><div class="card-body">' +
        '<h5 class="card-title">' + esc(st.school_name || 'bskpa-system') + '</h5>' +
        '<div class="text-white-50 small">' + esc(st.affiliation || '') + '</div>' +
      '</div></div>' + paCard + committeeCard + shortcuts + counts;
  } catch (err) {
    box.innerHTML = '<div class="alert alert-danger">' + esc(err.message) + '</div>';
  }
}

/* ---------- personnel list ---------- */
function showPersonnelResetCred_(r, name) {
  const box = document.getElementById('resetCred');
  const c = r.credentials;
  if (!box || !c) return;
  box.innerHTML = '<div class="cred-box">' +
    '<div class="fw-bold mb-1">รีเซ็ตรหัสผ่านเรียบร้อย — แสดงครั้งเดียว</div>' +
    '<div class="small mb-2">' + esc(name) + ' · username ' + esc(c.username) +
    ' · ทุกอุปกรณ์ของบัญชีนี้ถูกออกจากระบบแล้ว</div>' +
    '<textarea class="form-control mb-2" id="userCredText" rows="3" readonly>' +
    esc('School PA System — ข้อมูลเข้าระบบ\nชื่อ: ' + name + '\nusername: ' + c.username + '\npassword: ' + c.password) + '</textarea>' +
    '<button class="btn btn-sm btn-outline-light" type="button" id="copyUserCred">คัดลอกข้อมูลเข้าระบบ</button></div>';
  document.getElementById('copyUserCred').addEventListener('click', function () {
    const t = document.getElementById('userCredText');
    t.select();
    if (navigator.clipboard) navigator.clipboard.writeText(t.value);
    else document.execCommand('copy');
    msg('คัดลอกแล้ว');
  });
}

async function renderPersonnel() {
  layout('บุคลากร', '' +
    '<div class="d-flex flex-wrap gap-2 align-items-center mb-3">' +
      '<a class="btn btn-success" href="#/personnel/new">+ เพิ่มบุคลากร</a>' +
      '<input id="q" type="search" class="form-control form-control-sm" style="max-width:340px" placeholder="ค้นหา…">' +
    '</div>' +
    '<div id="resetCred" class="mb-3"></div>' +
    '<div class="glass-card card"><div class="card-body p-3 table-responsive">' +
      '<table class="table table-striped table-hover table-dark mb-0"><thead><tr>' +
        '<th>#</th><th>ชื่อ</th><th>ตำแหน่ง</th><th>ประเภท</th><th>กลุ่มงาน</th><th>สิทธิ์</th><th>สถานะ</th><th style="width:220px">จัดการ</th>' +
      '</tr></thead><tbody id="tbody"><tr><td colspan="8">กำลังโหลด…</td></tr></tbody></table>' +
    '</div></div>');
  try {
    const r = await api('userList');
    const rows = r.users || [];
    const tbody = document.getElementById('tbody');
    function paint() {
      const kw = document.getElementById('q').value.trim().toLowerCase();
      let n = 0;
      tbody.innerHTML = rows.filter(function (u) {
        return JSON.stringify(u).toLowerCase().indexOf(kw) !== -1;
      }).map(function (u) {
        n++;
        return '<tr>' +
          '<td>' + n + '</td>' +
          '<td>' + esc(u.name) + '<div class="small text-white-50">' + esc(u.username) + '</div></td>' +
          '<td>' + esc(u.position || '—') + '</td>' +
          '<td>' + esc(u.personnel_type || '—') + '</td>' +
          '<td>' + esc((u.department || []).join(', ') || '—') + '</td>' +
          '<td>' + esc(ROLE_TH[u.role] || u.role) + '</td>' +
          '<td><span class="badge ' + (u.status === 'active' ? 'text-bg-success' : 'text-bg-secondary') + '">' + esc(u.status) + '</span></td>' +
          '<td><a class="btn btn-sm btn-outline-info" href="#/personnel/' + u.id + '/edit">แก้ไข</a> ' +
            (user.role === 'admin'
              ? '<button class="btn btn-sm btn-outline-warning resetpw" data-id="' + u.id + '">รีเซ็ตรหัสผ่าน</button> '
              : '') +
            '<button class="btn btn-sm btn-outline-danger del" data-id="' + u.id + '">ลบ</button></td>' +
        '</tr>';
      }).join('') || '<tr><td colspan="8">ไม่พบข้อมูล</td></tr>';
      tbody.querySelectorAll('.resetpw').forEach(function (b) {
        b.addEventListener('click', async function () {
          const target = rows.filter(function (x) { return String(x.id) === b.dataset.id; })[0] || {};
          const label = target.name || 'บัญชีนี้';
          const selfReset = String(target.id) === String(user.id);
          const warn = 'รีเซ็ตรหัสผ่านของ ' + label + '?\n' +
            'รหัสใหม่จะแสดงครั้งเดียว (bsk + 4 หลักท้ายเลขบัตร หรือสุ่ม 6 หลักถ้าไม่มีเลขบัตร)\n' +
            'ทุกอุปกรณ์ของบัญชีนี้จะถูกออกจากระบบ' +
            (selfReset ? '\nหมายเหตุ: คุณกำลังรีเซ็ตบัญชีตัวเอง จะถูกออกจากระบบด้วย' : '');
          if (!confirm(warn)) return;
          try {
            const r = await api('userResetPassword', { id: b.dataset.id });
            showPersonnelResetCred_(r, label);
            msg('รีเซ็ตรหัสผ่านเรียบร้อย');
          } catch (err) { msg(err.message, 'danger'); }
        });
      });
      tbody.querySelectorAll('.del').forEach(function (b) {
        b.addEventListener('click', async function () {
          if (!confirm('ลบบุคลากรนี้? ข้อมูลที่เกี่ยวข้องจะถูกลบด้วย')) return;
          try { await api('userDelete', { id: b.dataset.id }); msg('ลบเรียบร้อย'); renderPersonnel(); }
          catch (err) { msg(err.message, 'danger'); }
        });
      });
    }
    document.getElementById('q').addEventListener('input', paint);
    paint();
  } catch (err) { msg(err.message, 'danger'); }
}

/* ---------- personnel form ---------- */
async function renderPersonnelForm(id) {
  const edit = id && id !== 'new';
  layout(edit ? 'แก้ไขบุคลากร' : 'เพิ่มบุคลากร',
    '<div class="glass-card card"><div class="card-body p-4">' +
      '<div id="msgbox"></div><form id="f" novalidate>' +
      '<div class="row g-3">' +
        '<div class="col-md-2"><label class="form-label">คำนำหน้า *</label><select class="form-select" name="prefix" required>' + opts(PREFIXES, '', true) + '</select></div>' +
        '<div class="col-md-5"><label class="form-label">ชื่อ *</label><input class="form-control" name="first_name" maxlength="100" required></div>' +
        '<div class="col-md-5"><label class="form-label">นามสกุล *</label><input class="form-control" name="last_name" maxlength="100" required></div>' +
        '<div class="col-md-4"><label class="form-label">เลขบัตรประชาชน *</label><input class="form-control" name="id_card" inputmode="numeric" maxlength="13" required><div class="invalid-feedback" id="idErr">เลขบัตรไม่ถูกต้อง</div></div>' +
        '<div class="col-md-4"><label class="form-label">ประเภทบุคลากร *</label><select class="form-select" name="personnel_type" required>' + opts(PERSONNEL_TYPES, '', true) + '</select></div>' +
        '<div class="col-md-4"><label class="form-label">ตำแหน่ง *</label><select class="form-select" name="position" required>' + opts(POSITIONS, '', true) + '</select></div>' +
        '<div class="col-md-4"><label class="form-label">วิทยฐานะ <span class="multi-hint" id="standingHint"></span></label><select class="form-select" name="academic_standing">' + opts(STANDINGS, '', true) + '</select></div>' +
        '<div class="col-md-4"><label class="form-label">กลุ่มงาน <span class="multi-hint" id="deptHint"></span></label><select class="form-select" name="department" size="3">' + multiOpts(DEPARTMENTS, []) + '</select></div>' +
        '<div class="col-md-4"><label class="form-label">กลุ่มสาระ</label><select class="form-select" name="subject_group">' + opts(SUBJECTS, '', true) + '</select></div>' +
        '<div class="col-md-4"><label class="form-label">สายชั้น <span class="multi-hint" id="gradeHint"></span></label><select class="form-select" name="grade_level" size="3">' + multiOpts(GRADES, []) + '</select></div>' +
        '<div class="col-md-2"><label class="form-label">ห้อง</label><select class="form-select" name="room">' + opts(['1', '2', '3', '4', '5', '6'], '', true) + '</select></div>' +
        '<div class="col-md-3"><label class="form-label">อันดับเงินเดือน</label><select class="form-select" name="salary_rank">' + opts(RANKS, '', true) + '</select></div>' +
        '<div class="col-md-3"><label class="form-label">อัตราเงินเดือน</label><input class="form-control" name="salary_amount" type="number" min="0" step="0.01"></div>' +
        '<div class="col-md-3" id="headFlagsWrap"><label class="form-label">ตำแหน่งหัวหน้า</label>' +
          '<div class="form-check"><input class="form-check-input" type="checkbox" name="is_head_department" id="hd"><label class="form-check-label" for="hd">หัวหน้ากลุ่มงาน</label></div>' +
          '<div class="form-check"><input class="form-check-input" type="checkbox" name="is_head_grade" id="hg"><label class="form-check-label" for="hg">หัวหน้าสายชั้น</label></div></div>' +
        '<div class="col-md-3"><label class="form-label">สิทธิ์ *</label><select class="form-select" name="role">' + opts(ROLES, 'teacher') + '</select></div>' +
        (edit ? '<div class="col-md-3"><label class="form-label">สถานะ</label><select class="form-select" name="status">' + opts(['active', 'inactive'], 'active') + '</select></div>' : '') +
      '</div>' +
      '<div id="cred"></div>' +
      '<div class="d-flex gap-2 mt-4"><button class="btn btn-success" type="submit">บันทึก</button>' +
        '<a class="btn btn-outline-secondary" href="#/personnel">กลับ</a></div>' +
    '</form></div></div>');

  const f = document.getElementById('f');
  if (edit) {
    try {
      const r = await api('userGet', { id: id });
      const u = r.user;
      const set = function (n, v) { if (f.elements[n]) f.elements[n].value = v === null || v === undefined ? '' : v; };
      ['prefix', 'first_name', 'last_name', 'id_card', 'personnel_type', 'position', 'academic_standing',
        'subject_group', 'room', 'salary_rank', 'salary_amount', 'role', 'status'].forEach(function (n) { set(n, u[n]); });
      f.elements['department'].innerHTML = multiOpts(DEPARTMENTS, u.department);
      f.elements['grade_level'].innerHTML = multiOpts(GRADES, u.grade_level);
      f.elements['is_head_department'].checked = !!u.is_head_department;
      f.elements['is_head_grade'].checked = !!u.is_head_grade;
      f.elements['id_card'].readOnly = true;
    } catch (err) { msg(err.message, 'danger'); }
  }

  function applyRules() {
    const pt = f.elements['personnel_type'].value;
    const pos = f.elements['position'].value;
    const isDir = DIRECTOR_POSITIONS.indexOf(pos) !== -1;
    const stand = f.elements['academic_standing'];
    stand.disabled = pt !== 'ข้าราชการ';
    if (stand.disabled) stand.value = 'ไม่มีวิทยฐานะ';
    document.getElementById('standingHint').textContent = pt === 'ข้าราชการ' ? '*' : '(ไม่มีวิทยฐานะ)';
    ['department', 'grade_level'].forEach(function (n) {
      const el = f.elements[n];
      if (isDir) el.setAttribute('multiple', 'multiple');
      else {
        el.removeAttribute('multiple');
        if (el.selectedOptions.length > 1) {
          for (let i = 1; i < el.selectedOptions.length; i++) el.selectedOptions[i].selected = false;
        }
      }
    });
    document.getElementById('deptHint').textContent = isDir ? '(เลือกได้หลาย)' : '(เลือกได้ 1)';
    document.getElementById('gradeHint').textContent = isDir ? '(เลือกได้หลาย)' : '(เลือกได้ 1)';
    f.elements['is_head_department'].disabled = isDir;
    f.elements['is_head_grade'].disabled = isDir;
    if (isDir) { f.elements['is_head_department'].checked = false; f.elements['is_head_grade'].checked = false; }
    if (!edit && pt === 'ข้าราชการ') {
      // วิทยฐานะจำเป็นสำหรับข้าราชการ
    }
  }
  ['personnel_type', 'position'].forEach(function (n) { f.elements[n].addEventListener('change', applyRules); });
  f.elements['id_card'].addEventListener('input', function () {
    this.value = this.value.replace(/\D/g, '').slice(0, 13);
    this.classList.remove('is-invalid');
  });
  applyRules();

  f.addEventListener('submit', async function (e) {
    e.preventDefault();
    const idEl = f.elements['id_card'];
    if (!edit && !thaiIdValid(idEl.value)) {
      idEl.classList.add('is-invalid'); msg('เลขบัตรประชาชนไม่ถูกต้องตามหลักการตรวจสอบ', 'danger'); return;
    }
    const payload = {
      prefix: f.elements['prefix'].value,
      first_name: f.elements['first_name'].value.trim(),
      last_name: f.elements['last_name'].value.trim(),
      id_card: idEl.value,
      personnel_type: f.elements['personnel_type'].value,
      position: f.elements['position'].value,
      academic_standing: f.elements['academic_standing'].value,
      department: Array.from(f.elements['department'].selectedOptions).map(function (o) { return o.value; }),
      subject_group: f.elements['subject_group'].value,
      grade_level: Array.from(f.elements['grade_level'].selectedOptions).map(function (o) { return o.value; }),
      room: f.elements['room'].value,
      salary_rank: f.elements['salary_rank'].value,
      salary_amount: f.elements['salary_amount'].value,
      is_head_department: f.elements['is_head_department'].checked,
      is_head_grade: f.elements['is_head_grade'].checked,
      role: f.elements['role'].value
    };
    if (edit) { payload.id = id; payload.status = f.elements['status'].value; }
    const btn = f.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      const r = await api('userSave', payload);
      const c = r.credentials;
      document.getElementById('cred').innerHTML = c
        ? '<div class="cred-box"><div class="fw-bold mb-1">บันทึกเรียบร้อย — ข้อมูลเข้าระบบ (แสดงครั้งเดียว)</div>' +
          '<div>username: <code>' + esc(c.username) + '</code> · password: <code>' + esc(c.password) + '</code></div></div>'
        : '<div class="alert alert-success mt-3">บันทึกการแก้ไขเรียบร้อย</div>';
      msg('บันทึกเรียบร้อย');
    } catch (err) { msg(err.message, 'danger'); }
    btn.disabled = false;
  });
}

/* ---------- committee list ---------- */
async function renderCommittees() {
  layout('กรรมการ', '' +
    '<div class="d-flex flex-wrap gap-2 align-items-center mb-3">' +
      '<a class="btn btn-info" href="#/committees/new">+ เพิ่มกรรมการ</a>' +
      '<input id="q" type="search" class="form-control form-control-sm" style="max-width:340px" placeholder="ค้นหา…">' +
    '</div>' +
    '<div class="glass-card card"><div class="card-body p-3 table-responsive">' +
      '<table class="table table-striped table-hover table-dark mb-0"><thead><tr>' +
        '<th>#</th><th>ชื่อ</th><th>username</th><th>ตำแหน่งกรรมการ</th><th>ลายเซ็น</th><th>สถานะ</th><th style="width:150px">จัดการ</th>' +
      '</tr></thead><tbody id="tbody"><tr><td colspan="7">กำลังโหลด…</td></tr></tbody></table>' +
    '</div></div>');
  try {
    const r = await api('committeeList');
    const rows = r.users || [];
    const tbody = document.getElementById('tbody');
    function paint() {
      const kw = document.getElementById('q').value.trim().toLowerCase();
      tbody.innerHTML = rows.filter(function (u) {
        return JSON.stringify(u).toLowerCase().indexOf(kw) !== -1;
      }).map(function (u, i) {
        return '<tr>' +
          '<td>' + (i + 1) + '</td>' +
          '<td>' + esc(u.name) + '</td>' +
          '<td><code>' + esc(u.username) + '</code></td>' +
          '<td>' + esc(u.committee_position || '—') + '</td>' +
          '<td>' + (u.signature_path ? '<img class="sig-thumb" data-sig="' + esc(sigId(u.signature_path)) + '" alt="ลายเซ็น">' : '—') + '</td>' +
          '<td><span class="badge ' + (u.status === 'active' ? 'text-bg-success' : 'text-bg-secondary') + '">' + esc(u.status) + '</span></td>' +
          '<td><a class="btn btn-sm btn-outline-info" href="#/committees/' + u.id + '/edit">แก้ไข</a> ' +
            '<button class="btn btn-sm btn-outline-danger del" data-id="' + u.id + '">ลบ</button></td>' +
        '</tr>';
      }).join('') || '<tr><td colspan="7">ไม่พบข้อมูล</td></tr>';
      hydrateSignatures(tbody);
      tbody.querySelectorAll('.del').forEach(function (b) {
        b.addEventListener('click', async function () {
          if (!confirm('ลบกรรมการนี้? คะแนนที่เคยให้จะไม่ระบุตัวตน')) return;
          try { await api('committeeDelete', { id: b.dataset.id }); msg('ลบเรียบร้อย'); renderCommittees(); }
          catch (err) { msg(err.message, 'danger'); }
        });
      });
    }
    document.getElementById('q').addEventListener('input', paint);
    paint();
  } catch (err) { msg(err.message, 'danger'); }
}

/* ---------- committee form ---------- */
async function renderCommitteeForm(id) {
  const edit = id && id !== 'new';
  layout(edit ? 'แก้ไขกรรมการ' : 'เพิ่มกรรมการ',
    '<div class="glass-card card"><div class="card-body p-4">' +
      '<div id="msgbox"></div>' +
      '<div class="alert alert-info small">ระบบจะสร้าง username (comNNN) และรหัสผ่านแบบสุ่ม 6 ตัวอักษรให้โดยอัตโนมัติ</div>' +
      '<form id="f">' +
        '<div class="row g-3">' +
          '<div class="col-md-2"><label class="form-label">คำนำหน้า</label><select class="form-select" name="prefix">' + opts(PREFIXES, '', true) + '</select></div>' +
          '<div class="col-md-5"><label class="form-label">ชื่อ *</label><input class="form-control" name="first_name" required maxlength="100"></div>' +
          '<div class="col-md-5"><label class="form-label">นามสกุล *</label><input class="form-control" name="last_name" required maxlength="100"></div>' +
          '<div class="col-md-4"><label class="form-label">ตำแหน่งกรรมการ *</label><select class="form-select" name="committee_position" required>' + opts(COM_POSITIONS, '', true) + '</select></div>' +
          '<div class="col-md-4"><label class="form-label">สถานะ</label><select class="form-select" name="status">' + opts(['active', 'inactive'], 'active') + '</select></div>' +
          '<div class="col-md-4"><label class="form-label">ลายเซ็น (JPG/PNG/WebP ≤ 2MB)</label>' +
            '<input class="form-control" type="file" name="signature_file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"></div>' +
          '<div class="col-md-12" id="sigPreview"></div>' +
          (edit ? '<div class="col-md-12"><div class="form-check"><input class="form-check-input" type="checkbox" name="reset_password" id="rp">' +
            '<label class="form-check-label" for="rp">รีเซ็ตรหัสผ่าน (รหัสเก่าจะใช้ไม่ได้)</label></div></div>' : '') +
        '</div>' +
        '<div id="cred"></div>' +
        '<div class="d-flex gap-2 mt-4"><button class="btn btn-info" type="submit">บันทึก</button>' +
          '<a class="btn btn-outline-secondary" href="#/committees">กลับ</a></div>' +
      '</form></div></div>');

  const f = document.getElementById('f');
  let signature = null;
  if (edit) {
    try {
      const r = await api('committeeGet', { id: id });
      const u = r.user;
      f.elements['prefix'].value = u.prefix || '';
      f.elements['first_name'].value = u.first_name || '';
      f.elements['last_name'].value = u.last_name || '';
      f.elements['committee_position'].value = u.committee_position || '';
      f.elements['status'].value = u.status || 'active';
      document.getElementById('sigPreview').innerHTML = u.signature_path
        ? '<div class="small text-white-50 mb-1">ลายเซ็นปัจจุบัน (อัปโหลดใหม่เพื่อแทนที่)</div>' +
          '<img class="sig-thumb" data-sig="' + esc(sigId(u.signature_path)) + '">'
        : '';
      hydrateSignatures(document.getElementById('sigPreview'));
    } catch (err) { msg(err.message, 'danger'); }
  }

  f.elements['signature_file'].addEventListener('change', async function () {
    const file = this.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { msg('ไฟล์ลายเซ็นต้องไม่เกิน 2MB', 'danger'); this.value = ''; return; }
    if (['image/jpeg', 'image/png', 'image/webp'].indexOf(file.type) === -1) {
      msg('รองรับเฉพาะ JPG, PNG, WEBP', 'danger'); this.value = ''; return;
    }
    const b64 = await new Promise(function (resolve, reject) {
      const rd = new FileReader();
      rd.onload = function () { resolve(String(rd.result).split(',')[1]); };
      rd.onerror = reject;
      rd.readAsDataURL(file);
    });
    signature = { name: file.name, mimeType: file.type, dataBase64: b64 };
    document.getElementById('sigPreview').innerHTML = '<img class="sig-thumb" src="' + URL.createObjectURL(file) + '">';
  });

  f.addEventListener('submit', async function (e) {
    e.preventDefault();
    const payload = {
      prefix: f.elements['prefix'].value,
      first_name: f.elements['first_name'].value.trim(),
      last_name: f.elements['last_name'].value.trim(),
      committee_position: f.elements['committee_position'].value,
      status: f.elements['status'].value
    };
    if (edit) {
      payload.id = id;
      payload.reset_password = f.elements['reset_password'].checked;
    }
    if (signature) payload.signature = signature;
    const btn = f.querySelector('button[type=submit]');
    btn.disabled = true;
    try {
      const r = await api('committeeSave', payload);
      const c = r.credentials;
      document.getElementById('cred').innerHTML = c
        ? '<div class="cred-box"><div class="fw-bold mb-1">บันทึกเรียบร้อย — ข้อมูลเข้าระบบ</div>' +
          '<textarea class="form-control mb-2" id="credText" rows="4" readonly>' +
          esc('School PA System — ข้อมูลเข้าระบบกรรมการ\nชื่อ: ' + r.user.name + '\nusername: ' + c.username + '\npassword: ' + c.password) + '</textarea>' +
          '<button class="btn btn-sm btn-outline-light" type="button" id="copyCred">คัดลอกข้อมูลเข้าระบบ</button></div>'
        : '<div class="alert alert-success mt-3">บันทึกการแก้ไขเรียบร้อย</div>';
      const cp = document.getElementById('copyCred');
      if (cp) cp.addEventListener('click', function () {
        const t = document.getElementById('credText');
        t.select();
        if (navigator.clipboard) navigator.clipboard.writeText(t.value);
        else document.execCommand('copy');
        msg('คัดลอกแล้ว');
      });
      msg('บันทึกเรียบร้อย');
    } catch (err) { msg(err.message, 'danger'); }
    btn.disabled = false;
  });
}

/* ---------- Phase 2A: ปีงบ / ส่ง PA / ติดตาม ---------- */
const DIM_COL = { pa: 'pa_agreement_link', r1: 'report_1_link', r2: 'report_2_link' };
const DIM_LABEL = { pa: 'ข้อตกลง PA (ส่งเล่ม)', r1: 'รายงานรอบ 1', r2: 'รายงานรอบ 2' };
const POSITION_ORDER = {
  'ผู้อำนวยการ': 0, 'รองผู้อำนวยการ': 1, 'ครู': 2,
  'ครูผู้ช่วย': 3, 'ครูผู้สอน': 4, 'ครูพี่เลี้ยง': 5
};
let paTrackState = { year: 0, dim: 'pa', st: 'all', expanded: {} };

function onOff(v, onText, offText) {
  return '<span class="badge ' + (v ? 'text-bg-success' : 'text-bg-secondary') + '">' +
    esc(v ? onText : offText) + '</span>';
}

async function renderFiscal() {
  layout('ปีงบประมาณ', '<div id="fyBox">กำลังโหลด…</div>');
  const box = document.getElementById('fyBox');
  try {
    const r = await api('fiscalList');
    const years = r.years || [];
    const addForm = '' +
      '<form class="glass-card card mb-4" id="fyAdd"><div class="card-body p-3">' +
        '<div class="row g-2 align-items-end">' +
          '<div class="col-md-3"><label class="form-label small">ปีงบ (4 หลัก) *</label>' +
            '<input class="form-control" name="year_name" maxlength="4" pattern="\\d{4}" inputmode="numeric" placeholder="2570" required></div>' +
          '<div class="col-md-3"><label class="form-label small">วันเริ่ม</label>' +
            '<input class="form-control" type="date" name="start_date"></div>' +
          '<div class="col-md-3"><label class="form-label small">วันสิ้นสุด</label>' +
            '<input class="form-control" type="date" name="end_date"></div>' +
          '<div class="col-md-3"><button class="btn btn-primary w-100" type="submit">+ เพิ่มปีงบ</button></div>' +
        '</div>' +
      '</div></form>';

    const rows = years.map(function (y) {
      const canDelete = y.subs === 0;
      const toggle = function (field, openText, closeText) {
        return '<button class="btn btn-sm ' + (y[field] ? 'btn-outline-danger' : 'btn-outline-success') +
          '" data-fy-action="toggle" data-id="' + y.id + '" data-field="' + field + '">' +
          (y[field] ? closeText : openText) + '</button>';
      };
      return '<tr' + (y.is_active ? ' class="table-success"' : '') + '>' +
        '<td><strong>' + esc(y.year_name) + '</strong>' + (y.is_active ? ' <span class="badge text-bg-success">active</span>' : '') + '</td>' +
        '<td class="small">' + esc(y.start_date || '-') + ' → ' + esc(y.end_date || '-') + '</td>' +
        '<td>' + y.subs + ' รายการ</td>' +
        '<td>' + onOff(y.round1_open, 'ประเมินเปิด', 'ประเมินปิด') + '<br>' + onOff(y.view1_open, 'เห็นผลเปิด', 'เห็นผลปิด') + '</td>' +
        '<td>' + onOff(y.round2_open, 'ประเมินเปิด', 'ประเมินปิด') + '<br>' + onOff(y.view2_open, 'เห็นผลเปิด', 'เห็นผลปิด') + '</td>' +
        '<td>' +
          (y.is_active ? '' : '<button class="btn btn-sm btn-success" data-fy-action="activate" data-id="' + y.id + '">✓ Active</button> ') +
          toggle('round1_open', 'เปิด R1', 'ปิด R1') + ' ' +
          toggle('view1_open', 'ดูผล R1', 'ปิดดู R1') + ' ' +
          toggle('round2_open', 'เปิด R2', 'ปิด R2') + ' ' +
          toggle('view2_open', 'ดูผล R2', 'ปิดดู R2') + ' ' +
          (canDelete ? '<button class="btn btn-sm btn-outline-danger" data-fy-action="delete" data-id="' + y.id + '">ลบ</button>' : '') +
        '</td>' +
        '<td><form class="fy-date" data-id="' + y.id + '">' +
          '<input class="form-control form-control-sm mb-1" type="date" name="start_date" value="' + esc(y.start_date) + '">' +
          '<input class="form-control form-control-sm mb-1" type="date" name="end_date" value="' + esc(y.end_date) + '">' +
          '<button class="btn btn-sm btn-outline-primary" type="submit">บันทึกวันที่</button>' +
        '</form></td>' +
      '</tr>';
    }).join('') || '<tr><td colspan="7">ยังไม่มีปีงบประมาณ</td></tr>';

    box.innerHTML = addForm +
      '<div class="glass-card card"><div class="card-body p-3 table-responsive">' +
        '<table class="table table-striped table-hover table-dark mb-0"><thead><tr>' +
          '<th>ปีงบ</th><th>ช่วงวันที่</th><th>PA</th><th>รอบ 1</th><th>รอบ 2</th>' +
          '<th style="min-width:360px">สวิตช์</th><th style="width:200px">แก้วันที่</th>' +
        '</tr></thead><tbody>' + rows + '</tbody></table>' +
      '</div></div>' +
      '<p class="small text-white-50">กรรมการให้คะแนนได้เฉพาะรอบที่ “เปิด” ของปี active — ปิดรอบแล้วจะบันทึกคะแนนย้อนหลังไม่ได้ (กฎเดิม)</p>';

    document.getElementById('fyAdd').addEventListener('submit', async function (e) {
      e.preventDefault();
      const f = e.currentTarget;
      try {
        await api('fiscalSave', {
          year_name: f.elements['year_name'].value.trim(),
          start_date: f.elements['start_date'].value,
          end_date: f.elements['end_date'].value
        });
        msg('เพิ่มปีงบเรียบร้อย');
        await renderFiscal();
      } catch (err) { msg(err.message, 'danger'); }
    });
    box.querySelectorAll('[data-fy-action]').forEach(function (btn) {
      btn.addEventListener('click', async function () {
        const op = btn.dataset.fyAction;
        try {
          if (op === 'activate') {
            if (!confirm('ตั้งปีนี้เป็น active? ปีอื่นจะถูกปิดอัตโนมัติ')) return;
            await api('fiscalActivate', { id: btn.dataset.id });
          } else if (op === 'toggle') {
            await api('fiscalToggle', { id: btn.dataset.id, field: btn.dataset.field });
          } else if (op === 'delete') {
            if (!confirm('ลบปีงบนี้?')) return;
            await api('fiscalDelete', { id: btn.dataset.id });
          }
          msg('บันทึกเรียบร้อย');
          await renderFiscal();
        } catch (err) { msg(err.message, 'danger'); }
      });
    });
    box.querySelectorAll('form.fy-date').forEach(function (f) {
      f.addEventListener('submit', async function (e) {
        e.preventDefault();
        try {
          await api('fiscalSave', {
            id: f.dataset.id,
            start_date: f.elements['start_date'].value,
            end_date: f.elements['end_date'].value
          });
          msg('บันทึกวันที่เรียบร้อย');
          await renderFiscal();
        } catch (err) { msg(err.message, 'danger'); }
      });
    });
  } catch (err) {
    box.innerHTML = '<div class="alert alert-danger">' + esc(err.message) + '</div>';
  }
}

async function renderPaForm() {
  layout('ส่งข้อตกลง PA', '<div id="paBox">กำลังโหลด…</div>');
  const box = document.getElementById('paBox');
  try {
    const r = await api('paGet');
    const y = r.year;
    const sub = r.submission || {};
    if (!y) {
      box.innerHTML = '<div class="alert alert-warning">ยังไม่มีปีงบ active — ติดต่อ admin ให้ตั้งปี active ก่อนจึงจะส่ง PA ได้</div>';
      return;
    }
    const fields = [
      ['pa_agreement_link', '1. ลิงก์ข้อตกลง PA (Google Drive)'],
      ['report_1_link', '2. ลิงก์รายงานผล รอบที่ 1'],
      ['report_2_link', '3. ลิงก์รายงานผล รอบที่ 2']
    ];
    const inputs = fields.map(function (f) {
      const k = f[0];
      const done = !!sub[k];
      return '<div class="mb-3">' +
        '<label class="form-label">' + esc(f[1]) + ' ' + onOff(done, 'ส่งแล้ว', 'ยังไม่ส่ง') + '</label>' +
        '<input class="form-control" type="url" name="' + k + '" maxlength="500" ' +
          'placeholder="https://drive.google.com/…" value="' + esc(sub[k] || '') + '">' +
        (done ? '<div class="form-text"><a href="' + esc(sub[k]) + '" target="_blank" rel="noopener">เปิดลิงก์เดิม</a> · เว้นว่างแล้วบันทึก = ลบลิงก์นี้</div>' : '') +
      '</div>';
    }).join('');

    box.innerHTML = '<form class="glass-card card" id="paF"><div class="card-body p-4">' +
      '<h5 class="card-title">ปีงบ ' + esc(y.year_name) + '</h5>' +
      '<div class="small text-white-50 mb-3">' +
        onOff(y.round1_open, 'รอบ 1 เปิดประเมิน', 'รอบ 1 ปิดประเมิน') + ' ' +
        onOff(y.round2_open, 'รอบ 2 เปิดประเมิน', 'รอบ 2 ปิดประเมิน') +
      '</div>' + inputs +
      '<div class="form-text mb-3">แชร์ไฟล์เป็น “ทุกคนที่มีลิงก์” ก่อนวางลิงก์ ไม่เช่นนั้นกรรมการจะเปิดไม่ได้</div>' +
      '<button class="btn btn-success" type="submit">บันทึกลิงก์</button> ' +
      '<a class="btn btn-outline-secondary" href="#/dashboard">กลับ</a>' +
      (sub.updated_at ? '<div class="small text-white-50 mt-3">อัปเดตล่าสุด: ' + esc(sub.updated_at) + '</div>' : '') +
    '</div></form>';

    document.getElementById('paF').addEventListener('submit', async function (e) {
      e.preventDefault();
      const f = e.currentTarget;
      const payload = {};
      Object.keys(DIM_COL).forEach(function (k) { payload[DIM_COL[k]] = f.elements[DIM_COL[k]].value.trim(); });
      try {
        const out = await api('paSave', payload);
        msg('บันทึกเรียบร้อย (ส่งแล้ว ' + out.saved + '/3 ลิงก์)');
        await renderPaForm();
      } catch (err) { msg(err.message, 'danger'); }
    });
  } catch (err) {
    box.innerHTML = '<div class="alert alert-danger">' + esc(err.message) + '</div>';
  }
}

function paGroupRows_(rows, keyFn, keys, col) {
  const out = {};
  keys.concat(['__empty']).forEach(function (k) { out[k] = { total: 0, sent: 0, missing: [] }; });
  rows.forEach(function (r) {
    const ks = keyFn(r);
    ks.forEach(function (k) {
      if (!out[k]) out[k] = { total: 0, sent: 0, missing: [] };
      out[k].total++;
      if (r[col]) out[k].sent++;
      else out[k].missing.push({ id: r.id, name: r.name });
    });
  });
  Object.keys(out).forEach(function (k) {
    out[k].missing.sort(function (a, b) {
      return String(a.name) < String(b.name) ? -1 : (String(a.name) > String(b.name) ? 1 : 0);
    });
  });
  return out;
}

function paGroupTable_(title, data, scope) {
  let html = '<div class="glass-card card mb-3"><div class="card-header"><strong>' + esc(title) + '</strong></div>' +
    '<div class="table-responsive"><table class="table table-sm table-striped table-dark mb-0"><thead><tr>' +
      '<th>กลุ่ม</th><th class="text-end">ทั้งหมด</th><th class="text-end">ส่งแล้ว</th>' +
      '<th class="text-end">ยังไม่ส่ง</th><th style="min-width:150px">% ส่ง</th>' +
    '</tr></thead><tbody>';
  Object.keys(data).forEach(function (k, idx) {
    const v = data[k];
    if (!v.total) return;
    const miss = v.total - v.sent;
    const pct = Math.round(v.sent / v.total * 100);
    const cls = pct === 100 ? 'bg-success' : (pct >= 50 ? 'bg-info' : 'bg-warning');
    const key = scope + '|' + idx;
    const open = !miss ? false : !!paTrackState.expanded[key];
    html += '<tr>' +
      '<td>' + (miss
        ? '<button class="btn btn-sm btn-outline-info no-print pa-g-toggle" type="button" data-g-key="' + esc(key) +
          '" aria-expanded="' + open + '">' + (open ? '▾' : '▸') + '</button> '
        : '') +
      (k === '__empty' ? '<span class="text-white-50">— ไม่ระบุ —</span>' : esc(k)) + '</td>' +
      '<td class="text-end">' + v.total + '</td>' +
      '<td class="text-end text-success">' + v.sent + '</td>' +
      '<td class="text-end ' + (miss ? 'text-danger fw-bold' : '') + '">' +
        (miss ? miss : '<span class="badge text-bg-success">ส่งครบ</span>') + '</td>' +
      '<td><div class="progress" style="height:18px"><div class="progress-bar ' + cls + '" style="width:' + pct + '%">' + pct + '%</div></div></td></tr>';
    if (miss) {
      html += '<tr class="pa-g-detail"' + (open ? '' : ' hidden') + ' data-g-detail="' + esc(key) + '">' +
        '<td colspan="5"><div class="small">' +
          '<span class="text-white-50">ยังไม่ส่ง ' + miss + ' คน:</span> ' +
          v.missing.map(function (p) {
            return '<span class="badge text-bg-secondary me-1 mb-1">' + esc(p.name) + '</span>';
          }).join('') +
        '</div></td></tr>';
    }
  });
  return html + '</tbody></table></div></div>';
}

async function renderPaTracking() {
  layout('ติดตามการส่ง PA', '<div id="trackBox">กำลังโหลด…</div>');
  const box = document.getElementById('trackBox');
  try {
    const [ys, tr] = await Promise.all([
      api('fiscalList'),
      api('paTracking', { year: paTrackState.year })
    ]);
    const years = ys.years || [];
    const y = tr.year;
    if (!y) {
      box.innerHTML = '<div class="alert alert-warning">ยังไม่มีปีงบประมาณในระบบ</div>';
      return;
    }
    paTrackState.year = y.id;
    const rows = tr.rows || [];
    const counts = tr.counts || {};
    const col = DIM_COL[paTrackState.dim];

    const cards = Object.keys(DIM_LABEL).map(function (k) {
      const c = counts[k] || { sent: 0, total: rows.length };
      return '<div class="col-md-4"><div class="glass-card card p-3 text-center h-100">' +
        '<div class="small text-white-50">' + esc(DIM_LABEL[k]) + '</div>' +
        '<div class="h4 mb-0">' + c.sent + ' <small class="text-white-50">/ ' + c.total + '</small></div>' +
      '</div></div>';
    }).join('');

    const yearOpts = years.map(function (v) {
      return '<option value="' + v.id + '"' + (v.id === y.id ? ' selected' : '') + '>' +
        esc(v.year_name) + (v.is_active ? ' (active)' : '') + '</option>';
    }).join('');
    const dimOpts = Object.keys(DIM_LABEL).map(function (k) {
      const c = counts[k] || { sent: 0, missing: 0 };
      return '<option value="' + k + '"' + (paTrackState.dim === k ? ' selected' : '') + '>' +
        esc(DIM_LABEL[k]) + ' (ส่ง ' + c.sent + ' / ไม่ส่ง ' + c.missing + ')</option>';
    }).join('');
    const stOpts = [['all', 'ทั้งหมด (' + rows.length + ')'], ['sent', 'ส่งแล้ว'], ['missing', 'ยังไม่ส่ง']].map(function (o) {
      return '<option value="' + o[0] + '"' + (paTrackState.st === o[0] ? ' selected' : '') + '>' + esc(o[1]) + '</option>';
    }).join('');

    const linkCell = function (v) {
      return v
        ? '<a class="badge text-bg-success text-decoration-none" href="' + esc(v) + '" target="_blank" rel="noopener">✓ ส่งแล้ว</a>'
        : '<span class="badge text-bg-secondary">✗ ยังไม่ส่ง</span>';
    };
    const shown = rows.filter(function (r) {
      if (paTrackState.st === 'sent') return !!r[col];
      if (paTrackState.st === 'missing') return !r[col];
      return true;
    });
    const personRows = shown.map(function (r, i) {
      return '<tr><td class="no-print">' +
          '<input class="form-check-input pa-track-check" type="checkbox" value="' + r.id + '"' +
            (r.n > 0 ? '' : ' disabled title="ยังไม่มีลิงก์ให้ลบ"') + '></td>' +
        '<td>' + (i + 1) + '</td><td>' + esc(r.name) + '</td>' +
        '<td>' + esc(r.position || '-') + '</td>' +
        '<td>' + linkCell(r.pa_agreement_link) + '</td>' +
        '<td>' + linkCell(r.report_1_link) + '</td>' +
        '<td>' + linkCell(r.report_2_link) + '</td>' +
        '<td><strong>' + r.n + '/3</strong></td>' +
        '<td class="small">' + esc(r.updated_at || '-') + '</td></tr>';
    }).join('') || '<tr><td colspan="9" class="text-center text-white-50 py-4">— ไม่มีข้อมูลตามเงื่อนไข —</td></tr>';

    const SUBJECTS = ['ภาษาไทย', 'คณิตศาสตร์', 'วิทยาศาสตร์และเทคโนโลยี', 'สังคมศึกษาฯ',
      'สุขศึกษาและพลศึกษา', 'ศิลปะ', 'การงานอาชีพ', 'ภาษาต่างประเทศ', 'ปฐมวัย', 'ผู้บริหาร'];
    const GRADES = ['อ.1', 'อ.2', 'อ.3', 'ป.1', 'ป.2', 'ป.3', 'ป.4', 'ป.5', 'ป.6'];
    const subject = paGroupRows_(rows, function (r) {
      return SUBJECTS.indexOf(r.subject_group) !== -1 ? [r.subject_group] : ['__empty'];
    }, SUBJECTS, col);
    const grade = paGroupRows_(rows, function (r) {
      const gs = (r.grade_level || []).filter(function (g) { return GRADES.indexOf(g) !== -1; });
      return gs.length ? gs : ['__empty'];
    }, GRADES, col);
    const dimTabs = function (prefix) {
      let nav = '<ul class="nav nav-pills mb-2">';
      let panes = '<div class="tab-content">';
      Object.keys(DIM_LABEL).forEach(function (k, i) {
        const id = prefix + '-' + k;
        nav += '<li class="nav-item"><button class="nav-link btn-sm ' + (i === 0 ? 'active' : '') +
          '" data-bs-toggle="tab" data-bs-target="#' + id + '" type="button">' + esc(DIM_LABEL[k]) + '</button></li>';
        panes += '<div class="tab-pane fade ' + (i === 0 ? 'show active' : '') + '" id="' + id + '">' +
          '<div class="d-flex flex-wrap gap-2 mb-2 no-print">' +
            '<button class="btn btn-sm btn-outline-light" type="button" data-g-all="expand" data-g-scope="' + id + '">ขยายทั้งหมด</button>' +
            '<button class="btn btn-sm btn-outline-light" type="button" data-g-all="collapse" data-g-scope="' + id + '">ย่อทั้งหมด</button>' +
            '<span class="small text-white-50 align-self-center">ขยาย/ย่อทุกกลุ่มในตารางนี้</span>' +
          '</div>' +
          paGroupTable_((prefix === 'sj' ? 'กลุ่มสาระ' : 'สายชั้น') + ' — ' + DIM_LABEL[k], prefix === 'sj' ? subject : grade, id) + '</div>';
      });
      return nav + '</ul>' + panes + '</div>';
    };

    box.innerHTML = '' +
      '<div class="row g-2 mb-3 no-print">' +
        '<div class="col-md-4"><label class="form-label small">ปีงบประมาณ</label>' +
          '<select class="form-select" id="trYear">' + yearOpts + '</select></div>' +
        '<div class="col-md-4"><label class="form-label small">มิติการส่ง</label>' +
          '<select class="form-select" id="trDim">' + dimOpts + '</select></div>' +
        '<div class="col-md-2"><label class="form-label small">สถานะ</label>' +
          '<select class="form-select" id="trSt">' + stOpts + '</select></div>' +
        '<div class="col-md-2 d-grid align-self-end"><button class="btn btn-outline-light" id="trPrint" type="button">🖨️ พิมพ์</button></div>' +
      '</div>' +
      '<p class="text-white-50 small">ปีงบ ' + esc(y.year_name) + ' — แสดง ' + shown.length + ' คน ' +
        '(มิติ ' + esc(DIM_LABEL[paTrackState.dim]) + ': ส่งแล้ว ' + shown.filter(function (r) { return !!r[col]; }).length + ')</p>' +
      '<div class="row g-2 mb-3">' + cards + '</div>' +
      '<ul class="nav nav-tabs no-print" role="tablist">' +
        '<li class="nav-item"><button class="nav-link active" data-bs-toggle="tab" data-bs-target="#m-person" type="button">รายคน</button></li>' +
        '<li class="nav-item"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#m-subject" type="button">กลุ่มสาระ</button></li>' +
        '<li class="nav-item"><button class="nav-link" data-bs-toggle="tab" data-bs-target="#m-grade" type="button">สายชั้น</button></li>' +
      '</ul>' +
      '<div class="tab-content">' +
        '<div class="tab-pane fade show active" id="m-person"><div class="glass-card card"><div class="card-body p-3 table-responsive">' +
          '<div class="d-flex flex-wrap gap-2 align-items-center mb-3 no-print">' +
            '<span class="small text-white-50 me-auto">ติ๊กเลือกคนในตาราง — ลบได้รายคน / หลายคน / ทั้งหมดในปี</span>' +
            '<span class="badge text-bg-info" id="trSelBadge">เลือกแล้ว 0 ราย</span>' +
            '<button class="btn btn-sm btn-outline-danger" id="trDelSel" type="button" disabled>🗑️ ลบที่เลือก</button>' +
            '<button class="btn btn-sm btn-danger" id="trDelAll" type="button"' +
              (rows.some(function (r) { return r.n > 0; }) ? '' : ' disabled') + '>🗑️ ลบทั้งหมดในปีนี้</button>' +
          '</div>' +
          '<table class="table table-sm table-striped table-hover table-dark mb-0"><thead><tr>' +
            '<th class="no-print"><input class="form-check-input" type="checkbox" id="trCheckAll" title="เลือก/ยกเลิกทุกแถวที่แสดง"></th>' +
            '<th>#</th><th>ชื่อ-สกุล</th><th>ตำแหน่ง</th><th>ข้อตกลง PA</th><th>รายงานรอบ 1</th>' +
            '<th>รายงานรอบ 2</th><th>ครบ</th><th>อัปเดตล่าสุด</th>' +
          '</tr></thead><tbody>' + personRows + '</tbody></table>' +
        '</div></div></div>' +
        '<div class="tab-pane fade" id="m-subject">' + dimTabs('sj') + '</div>' +
        '<div class="tab-pane fade" id="m-grade">' + dimTabs('gr') + '</div>' +
      '</div>';

    document.getElementById('trYear').addEventListener('change', function () {
      paTrackState.year = parseInt(this.value, 10); paTrackState.expanded = {}; renderPaTracking();
    });
    document.getElementById('trDim').addEventListener('change', function () {
      paTrackState.dim = this.value; renderPaTracking();
    });
    document.getElementById('trSt').addEventListener('change', function () {
      paTrackState.st = this.value; renderPaTracking();
    });
    document.getElementById('trPrint').addEventListener('click', function () { window.print(); });

    const checkAll = document.getElementById('trCheckAll');
    const delSel = document.getElementById('trDelSel');
    const selBadge = document.getElementById('trSelBadge');
    const checkedIds = function () {
      return Array.from(box.querySelectorAll('.pa-track-check:checked')).map(function (el) {
        return parseInt(el.value, 10);
      });
    };
    const refreshSel = function () {
      const active = Array.from(box.querySelectorAll('.pa-track-check:not(:disabled)'));
      const n = checkedIds().length;
      selBadge.textContent = 'เลือกแล้ว ' + n + ' ราย';
      delSel.disabled = n === 0;
      checkAll.disabled = active.length === 0;
      checkAll.checked = active.length > 0 && active.every(function (el) { return el.checked; });
    };
    checkAll.addEventListener('change', function () {
      box.querySelectorAll('.pa-track-check:not(:disabled)').forEach(function (el) { el.checked = checkAll.checked; });
      refreshSel();
    });
    box.querySelectorAll('.pa-track-check').forEach(function (el) {
      el.addEventListener('change', refreshSel);
    });
    refreshSel();

    delSel.addEventListener('click', async function () {
      const ids = checkedIds();
      if (!ids.length) return;
      if (!confirm('ลบลิงก์ PA ของ ' + ids.length + ' คนในปีงบ ' + y.year_name + '? การนี้ไม่สามารถกู้คืนได้')) return;
      delSel.disabled = true;
      try {
        const r = await api('paLinksDelete', { year: y.id, ids: ids });
        await renderPaTracking();
        msg('ลบลิงก์แล้ว ' + r.deleted + ' ราย');
      } catch (err) { msg(err.message, 'danger'); delSel.disabled = false; }
    });
    document.getElementById('trDelAll').addEventListener('click', async function () {
      if (!confirm('ลบลิงก์ PA ทั้งหมดของปีงบ ' + y.year_name + '? ทุกคนจะกลับไปสถานะยังไม่ส่ง และไม่สามารถกู้คืนได้')) return;
      const btn = this; btn.disabled = true;
      try {
        const r = await api('paLinksDelete', { year: y.id, all: true });
        await renderPaTracking();
        msg('ลบลิงก์ทั้งหมดแล้ว ' + r.deleted + ' ราย');
      } catch (err) { msg(err.message, 'danger'); btn.disabled = false; }
    });

    const groupDetail = function (key) {
      return Array.from(box.querySelectorAll('.pa-g-detail')).find(function (el) { return el.dataset.gDetail === key; });
    };
    const groupToggle = function (key) {
      return Array.from(box.querySelectorAll('.pa-g-toggle')).find(function (el) { return el.dataset.gKey === key; });
    };
    const setGroup = function (key, open) {
      const detail = groupDetail(key);
      if (!detail) return;
      detail.hidden = !open;
      paTrackState.expanded[key] = open;
      const btn = groupToggle(key);
      if (btn) { btn.textContent = open ? '▾' : '▸'; btn.setAttribute('aria-expanded', String(open)); }
    };
    box.querySelectorAll('.pa-g-toggle').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const key = this.dataset.gKey;
        setGroup(key, groupDetail(key).hidden);
      });
    });
    box.querySelectorAll('[data-g-all]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        const scope = this.dataset.gScope;
        const open = this.dataset.gAll === 'expand';
        Array.from(box.querySelectorAll('.pa-g-detail')).forEach(function (el) {
          if (el.dataset.gDetail.indexOf(scope + '|') === 0) setGroup(el.dataset.gDetail, open);
        });
      });
    });
  } catch (err) {
    box.innerHTML = '<div class="alert alert-danger">' + esc(err.message) + '</div>';
  }
}

/* ---------- Phase 2B: แต่งตั้ง / ประเมิน / ดูผล ---------- */
const ASSIGN_ROLE_LABEL = { 1: 'ประธานกรรมการ', 2: 'กรรมการ', 3: 'กรรมการ' };
let assignState = { year: 0, tab: 'p1', userId: 0, committeeId: 0, filter: { subject: '', grade: '', ptype: '', standing: '' } };
let resultState = { year: 0 };

function personKey_(p) {
  return String(p.first_name || '') + '|' + String(p.last_name || '');
}

function evalBadge_(ev) {
  if (!ev || ev.status !== 'evaluated' || ev.score === null) {
    return '<span class="badge text-bg-secondary">รอการประเมิน</span> <span class="small text-white-50">0.00 / 100</span>';
  }
  const ok = ev.workload_pass === 1 && ev.score >= 70;
  return '<span class="badge ' + (ok ? 'text-bg-success' : 'text-bg-danger') + '">' +
    (ok ? 'ผ่าน' : 'ไม่ผ่าน') + '</span> <strong>' + Number(ev.score).toFixed(2) + ' / 100</strong>';
}

function objOptions_(list, selected, labelFn, valueFn, skipFn) {
  return list.map(function (x) {
    if (skipFn && skipFn(x)) return '';
    const v = valueFn(x);
    return '<option value="' + esc(v) + '"' + (Number(v) === Number(selected) ? ' selected' : '') + '>' +
      esc(labelFn(x)) + '</option>';
  }).join('');
}

function filterOptions_(list, cur) {
  let s = '<option value="">ทั้งหมด</option>';
  list.forEach(function (v) {
    s += '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(v) + '</option>';
  });
  return s + '<option value="__empty"' + (cur === '__empty' ? ' selected' : '') + '>— ไม่ระบุ —</option>';
}

async function renderAssignment() {
  layout('แต่งตั้งกรรมการประเมิน', '<div id="assignBox">กำลังโหลด…</div>');
  const box = document.getElementById('assignBox');
  try {
    const r = await api('assignmentData');
    const years = r.years || [];
    const personnel = r.personnel || [];
    const committees = r.committees || [];
    const cmap = r.committee_names || {};
    const active = years.filter(function (y) { return y.is_active; })[0];
    if (!assignState.year || !years.some(function (y) { return y.id === assignState.year; })) {
      assignState.year = active ? active.id : (years[0] ? years[0].id : 0);
    }
    if (!personnel.some(function (p) { return p.id === assignState.userId; })) assignState.userId = 0;
    if (!committees.some(function (c) { return c.id === assignState.committeeId; })) assignState.committeeId = 0;

    const yearOpts = years.map(function (y) {
      return '<option value="' + y.id + '"' + (y.id === assignState.year ? ' selected' : '') + '>' +
        esc(y.year_name) + (y.is_active ? ' (active)' : '') + '</option>';
    }).join('') || '<option value="">— ไม่มีปีงบ —</option>';

    let p1 = '';
    let p2 = '';
    if (assignState.tab === 'p1') {
      const sel = personnel.filter(function (p) { return p.id === assignState.userId; })[0];
      let slotsForm = '<p class="text-white-50 mb-0">เลือกครู/บุคลากรทางด้านซ้ายก่อน ระบบจะโชว์กรรมการ 3 คนที่แต่งตั้งไว้ (คนที่ 1 = ประธาน)</p>';
      if (sel) {
        const slots = sel.slots || {};
        const controls = [1, 2, 3].map(function (seq) {
          const options = '<option value="">-- เลือกกรรมการ --</option>' + objOptions_(
            committees,
            slots[seq] || 0,
            function (c) { return c.name + ' [' + c.username + ']'; },
            function (c) { return c.id; },
            function (c) { return personKey_(c) === personKey_(sel); }
          );
          return '<div class="col-md-4"><label class="form-label small">คนที่ ' + seq + ' — ' +
            ASSIGN_ROLE_LABEL[seq] + ' <span class="text-danger">*</span></label>' +
            '<select class="form-select" name="c' + seq + '" required>' + options + '</select></div>';
        }).join('');
        slotsForm = '<form id="asSlotsF" class="row g-2">' + controls +
          '<div class="col-12 d-flex flex-wrap gap-2 mt-2">' +
            '<button class="btn btn-primary" type="submit">💾 บันทึกการแต่งตั้ง</button>' +
          '</div></form>' +
          '<form id="asClear" class="mt-2"><button class="btn btn-outline-danger" type="submit">🧹 ล้างการแต่งตั้งของคนนี้</button></form>';
      }
      p1 = '<div class="glass-card card mb-3"><div class="card-body p-3">' +
        '<form class="row g-2 align-items-end mb-3" id="asUserPick">' +
          '<div class="col-md-8"><label class="form-label small">ครู / บุคลากรผู้ถูกประเมิน</label>' +
            '<select class="form-select" name="user_id" id="asUser" required>' +
              '<option value="">-- เลือก --</option>' +
              objOptions_(personnel, assignState.userId, function (p) { return p.name + ' (' + p.position + ')'; }, function (p) { return p.id; }) +
            '</select></div>' +
        '</form>' + slotsForm +
      '</div></div>';
    } else {
      const csel = committees.filter(function (c) { return c.id === assignState.committeeId; })[0];
      let p2Body = '<p class="text-white-50 mb-0">เลือกกรรมการทางด้านซ้ายก่อน แล้วติ๊กครูที่ต้องการแล้วกด “ให้ที่เลือกไว้” (แทนที่ slot เดิม) — ไม่ได้ติ๊กไว้ล่วงหน้า ใช้ปุ่ม “เลือกทั้งหมด” ถ้าต้องการ</p>';
      if (csel) {
        const rows = personnel.map(function (p) {
          const slots = p.slots || {};
          const mineSeq = [1, 2, 3].filter(function (s) { return Number(slots[s]) === csel.id; })[0] || 0;
          const same = personKey_(p) === personKey_(csel);
          const slotCells = [1, 2, 3].map(function (s) {
            const cid = Number(slots[s]) || 0;
            return '<td>' + (cid ? esc(cmap[cid] || ('#' + cid)) + (cid === csel.id ? ' ✅' : '') :
              '<span class="text-white-50">—</span>') + '</td>';
          }).join('');
          const seqOpts = '<option value="">-- slot --</option>' + [1, 2, 3].map(function (s) {
            return '<option value="' + s + '"' + (mineSeq === s ? ' selected' : '') + '>' +
              s + ' (' + ASSIGN_ROLE_LABEL[s] + ')</option>';
          }).join('');
          return '<tr data-uid="' + p.id + '" data-subject="' + esc(p.subject_group || '') +
            '" data-ptype="' + esc(p.personnel_type || '') + '" data-standing="' + esc(p.academic_standing || '') +
            '" data-grades="' + esc(JSON.stringify(p.grade_level || [])) + '">' +
            '<td><input class="form-check-input rowcheck" type="checkbox"' + (same ? ' disabled' : '') + '></td>' +
            '<td>' + esc(p.name) + (same ? ' <span class="badge text-bg-danger">ชื่อเดียวกับกรรมการ</span>' : '') + '</td>' +
            '<td>' + esc(p.personnel_type || '—') + '</td>' +
            '<td>' + esc(p.academic_standing || '—') + '</td>' +
            '<td>' + esc(p.subject_group || '—') + '</td>' +
            '<td>' + esc((p.grade_level || []).join(' | ') || '—') + '</td>' +
            slotCells +
            '<td><form class="as-one d-flex gap-1">' +
              '<select name="seq" class="form-select form-select-sm" style="width:130px"' + (same ? ' disabled' : '') + '>' + seqOpts + '</select>' +
              '<button class="btn btn-sm btn-primary" type="submit"' + (same ? ' disabled' : '') + '>บันทึก</button>' +
            '</form></td></tr>';
        }).join('') || '<tr><td colspan="10" class="text-center text-white-50 py-4">— ไม่มีบุคลากร —</td></tr>';

        p2Body = '<div class="row g-2 align-items-end mb-2 p-2 rounded" style="background:rgba(255,255,255,.05)">' +
          '<div class="col-md-2"><label class="form-label small">กลุ่มสาระ</label><select class="form-select form-select-sm" id="fSubject">' + filterOptions_(SUBJECTS, assignState.filter.subject) + '</select></div>' +
          '<div class="col-md-2"><label class="form-label small">สายชั้น</label><select class="form-select form-select-sm" id="fGrade">' + filterOptions_(GRADES, assignState.filter.grade) + '</select></div>' +
          '<div class="col-md-2"><label class="form-label small">ประเภท</label><select class="form-select form-select-sm" id="fPtype">' + filterOptions_(PERSONNEL_TYPES, assignState.filter.ptype) + '</select></div>' +
          '<div class="col-md-2"><label class="form-label small">วิทยฐานะ</label><select class="form-select form-select-sm" id="fStanding">' + filterOptions_(STANDINGS, assignState.filter.standing) + '</select></div>' +
          '<div class="col-md-2"><span class="small text-white-50 d-block" id="fCount"></span>' +
            '<button type="button" class="btn btn-sm btn-outline-secondary" id="fClear">ล้างตัวกรอง</button></div>' +
          '<div class="col-md-2"><form id="asBulkF" class="d-flex gap-1 align-items-end">' +
            '<select name="seq" class="form-select form-select-sm" required><option value="">-- คนที่ --</option>' +
              [1, 2, 3].map(function (s) { return '<option value="' + s + '">' + s + ' (' + ASSIGN_ROLE_LABEL[s] + ')</option>'; }).join('') +
            '</select><button class="btn btn-warning btn-sm" type="submit">⚡ ให้ที่เลือก</button></form></div>' +
          '<div class="col-12 d-flex gap-2"><button type="button" class="btn btn-sm btn-outline-secondary" id="selAll">เลือกทั้งหมด</button>' +
            '<button type="button" class="btn btn-sm btn-outline-secondary" id="selNone">ยกเลิกทั้งหมด</button>' +
            '<input type="checkbox" class="form-check-input" id="checkAll" checked title="เลือก/ยกเลิกทุกแถวที่แสดง"></div>' +
        '</div>' +
        '<div class="table-responsive"><table class="table table-sm table-striped table-dark mb-0 align-middle" id="asTable">' +
          '<thead><tr><th></th><th>ครู / บุคลากร</th><th>ประเภท</th><th>วิทยฐานะ</th><th>กลุ่มสาระ</th><th>สายชั้น</th>' +
          '<th>slot 1</th><th>slot 2</th><th>slot 3</th><th>แต่งตั้งคนนี้เป็น</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
        '<p class="small text-white-50 mt-2">✅ = กรรมการคนที่เลือกอยู่ใน slot นั้นแล้ว · บันทึกทับ slot จะแทนที่คนเดิม</p>';
      }
      p2 = '<div class="glass-card card mb-3"><div class="card-body p-3">' +
        '<form class="row g-2 align-items-end mb-3"><div class="col-md-8">' +
          '<label class="form-label small">กรรมการ</label><select class="form-select" id="asCommittee" required>' +
            '<option value="">-- เลือก --</option>' +
            objOptions_(committees, assignState.committeeId, function (c) { return c.name + ' [' + c.username + ']'; }, function (c) { return c.id; }) +
          '</select></div></form>' + p2Body +
      '</div></div>';
    }

    box.innerHTML = '<div class="glass-card card mb-3"><div class="card-body p-3 row g-2 align-items-end">' +
      '<div class="col-md-4"><label class="form-label small">ปีงบประมาณ</label><select class="form-select" id="asYear">' + yearOpts + '</select></div>' +
    '</div></div>' +
    '<ul class="nav nav-tabs mb-3 no-print">' +
      '<li class="nav-item"><button class="nav-link ' + (assignState.tab === 'p1' ? 'active' : '') + '" data-tab="p1" type="button">วิธีที่ 1: เลือกครู → เลือกกรรมการ</button></li>' +
      '<li class="nav-item"><button class="nav-link ' + (assignState.tab === 'p2' ? 'active' : '') + '" data-tab="p2" type="button">วิธีที่ 2: เลือกกรรมการ → เลือกครู</button></li>' +
    '</ul>' + p1 + p2;

    document.getElementById('asYear').addEventListener('change', function () {
      assignState.year = parseInt(this.value, 10) || 0; renderAssignment();
    });
    box.querySelectorAll('[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () { assignState.tab = b.dataset.tab; renderAssignment(); });
    });

    if (assignState.tab === 'p1') {
      const userSel = document.getElementById('asUser');
      if (userSel) userSel.addEventListener('change', function () {
        assignState.userId = parseInt(this.value, 10) || 0; renderAssignment();
      });
      const slotsF = document.getElementById('asSlotsF');
      if (slotsF) slotsF.addEventListener('submit', async function (e) {
        e.preventDefault();
        try {
          const out = await api('assignmentSaveSlots', {
            fiscal_year_id: assignState.year,
            user_id: assignState.userId,
            c1: slotsF.elements.c1.value,
            c2: slotsF.elements.c2.value,
            c3: slotsF.elements.c3.value
          });
          await renderAssignment();
          msg('บันทึกการแต่งตั้ง ' + out.saved + ' คนเรียบร้อย (คนที่ 1 = ประธาน)');
        } catch (err) { msg(err.message, 'danger'); }
      });
      const clearF = document.getElementById('asClear');
      if (clearF) clearF.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (!confirm('ล้างกรรมการทั้ง 3 คนของคนนี้?')) return;
        try {
          const out = await api('assignmentClear', { fiscal_year_id: assignState.year, user_id: assignState.userId });
          await renderAssignment();
          msg('ล้างการแต่งตั้งเรียบร้อย (' + out.deleted + ' รายการ)');
        } catch (err) { msg(err.message, 'danger'); }
      });
    } else {
      const cSel = document.getElementById('asCommittee');
      if (cSel) cSel.addEventListener('change', function () {
        assignState.committeeId = parseInt(this.value, 10) || 0; renderAssignment();
      });
      let table = document.getElementById('asTable');
      if (table) {
        const match = function (val, sel) {
          if (!sel) return true;
          if (sel === '__empty') return !val;
          return val === sel;
        };
        const apply = function () {
          const f = assignState.filter;
          let n = 0;
          table.querySelectorAll('tbody tr[data-uid]').forEach(function (tr) {
            let grades = [];
            try { grades = JSON.parse(tr.dataset.grades || '[]'); } catch (e) { grades = []; }
            const hit = match(tr.dataset.subject, f.subject) &&
              (!f.grade || (f.grade === '__empty' ? grades.length === 0 : grades.indexOf(f.grade) !== -1)) &&
              match(tr.dataset.ptype, f.ptype) && match(tr.dataset.standing, f.standing);
            tr.style.display = hit ? '' : 'none';
            if (hit) n++;
          });
          document.getElementById('fCount').textContent = 'แสดง ' + n + ' คน';
          syncAll();
        };
        const visible = function () {
          return Array.prototype.slice.call(table.querySelectorAll('tbody tr[data-uid]'))
            .filter(function (tr) { return tr.style.display !== 'none'; });
        };
        const syncAll = function () {
          const rows = visible();
          const all = rows.length > 0 && rows.every(function (tr) {
            const cb = tr.querySelector('.rowcheck');
            return cb && cb.checked;
          });
          document.getElementById('checkAll').checked = all;
        };
        [['fSubject', 'subject'], ['fGrade', 'grade'], ['fPtype', 'ptype'], ['fStanding', 'standing']].forEach(function (pair) {
          const el = document.getElementById(pair[0]);
          if (el) el.addEventListener('change', function () { assignState.filter[pair[1]] = el.value; apply(); });
        });
        document.getElementById('fClear').addEventListener('click', function () {
          assignState.filter = { subject: '', grade: '', ptype: '', standing: '' };
          renderAssignment();
        });
        document.getElementById('checkAll').addEventListener('change', function () {
          const checked = this.checked;
          visible().forEach(function (tr) {
            const cb = tr.querySelector('.rowcheck');
            if (cb && !cb.disabled) cb.checked = checked;
          });
        });
        document.getElementById('selAll').addEventListener('click', function () {
          visible().forEach(function (tr) { const cb = tr.querySelector('.rowcheck'); if (cb && !cb.disabled) cb.checked = true; });
          syncAll();
        });
        document.getElementById('selNone').addEventListener('click', function () {
          visible().forEach(function (tr) { const cb = tr.querySelector('.rowcheck'); if (cb) cb.checked = false; });
          syncAll();
        });
        table.querySelectorAll('tbody tr').forEach(function (tr) {
          const cb = tr.querySelector('.rowcheck');
          if (cb) cb.addEventListener('change', syncAll);
        });
        table.querySelectorAll('form.as-one').forEach(function (f) {
          f.addEventListener('submit', async function (e) {
            e.preventDefault();
            const seq = parseInt(f.elements.seq.value, 10);
            if (!seq) { msg('กรุณาเลือก slot ก่อน', 'danger'); return; }
            try {
              const out = await api('assignmentSaveOne', {
                fiscal_year_id: assignState.year,
                committee_id: assignState.committeeId,
                user_id: f.closest('tr').dataset.uid,
                seq: seq
              });
              await renderAssignment();
              msg('แต่งตั้งเป็น' + ASSIGN_ROLE_LABEL[out.seq] + 'เรียบร้อย');
            } catch (err) { msg(err.message, 'danger'); }
          });
        });
        const bulkF = document.getElementById('asBulkF');
        if (bulkF) bulkF.addEventListener('submit', async function (e) {
          e.preventDefault();
          const seq = parseInt(bulkF.elements.seq.value, 10);
          const ids = visible().filter(function (tr) {
            const cb = tr.querySelector('.rowcheck');
            return cb && !cb.disabled && cb.checked;
          }).map(function (tr) { return tr.dataset.uid; });
          if (!seq) { msg('กรุณาเลือก “ตั้งคนนี้เป็น คนที่…” ก่อน', 'danger'); return; }
          if (!ids.length) { msg('ไม่มีรายชื่อที่ติ๊กเลือก', 'danger'); return; }
          if (!confirm('ตั้งเป็น' + ASSIGN_ROLE_LABEL[seq] + ' ให้ ' + ids.length + ' คนที่เลือกไว้?')) return;
          try {
            const out = await api('assignmentSaveBulk', {
              fiscal_year_id: assignState.year,
              committee_id: assignState.committeeId,
              seq: seq,
              user_ids: ids
            });
            await renderAssignment();
            msg('ตั้งแล้ว ' + out.saved + ' คน · ข้าม ' + out.skipped + ' · ชื่อซ้ำ ' + out.self_skipped);
          } catch (err) { msg(err.message, 'danger'); }
        });
        apply();
      }
    }
  } catch (err) {
    box.innerHTML = '<div class="alert alert-danger">' + esc(err.message) + '</div>';
  }
}

async function renderCommitteeTasks() {
  layout('งานประเมินของฉัน', '<div id="taskBox">กำลังโหลด…</div>');
  const box = document.getElementById('taskBox');
  try {
    const r = await api('committeeTasks');
    const rows = r.rows || [];
    const docLink = function (url, label) {
      return url
        ? '<a class="badge text-bg-primary text-decoration-none" href="' + esc(url) + '" target="_blank" rel="noopener">' + label + ' 🔗</a>'
        : '<span class="badge text-bg-secondary">' + label + ' ✗</span>';
    };
    const trs = rows.map(function (t) {
      const roundBtn = function (round) {
        const open = round === 1 ? t.round1_open : t.round2_open;
        return '<a class="btn btn-sm ' + (open ? 'btn-outline-primary' : 'btn-outline-secondary') + '" ' +
          'href="#/eval/' + t.submission_id + '/' + round + '">รอบ ' + round + (open ? '' : ' 🔒') + '</a>';
      };
      return '<tr' + (t.is_active ? '' : ' class="opacity-75"') + '>' +
        '<td>' + esc(t.name) + '</td>' +
        '<td>' + esc(t.year_name) + (t.is_active ? ' <span class="badge text-bg-success">active</span>' : '') + '</td>' +
        '<td>' + esc(t.position || '-') + '</td>' +
        '<td><span class="badge ' + (t.seq === 1 ? 'text-bg-warning' : 'text-bg-info') + '">' +
          (t.seq === 1 ? 'ประธาน' : 'กรรมการ') + '</span></td>' +
        '<td class="text-nowrap">' + docLink(t.pa_agreement_link, 'PA') + ' ' +
          docLink(t.report_1_link, 'R1') + ' ' + docLink(t.report_2_link, 'R2') + '</td>' +
        '<td>' + (t.submission_id ? evalBadge_(t.ev1) : '<span class="text-white-50">—</span>') +
          (t.round1_open ? '' : ' <span class="badge text-bg-secondary">ปิดรอบ</span>') + '</td>' +
        '<td>' + (t.submission_id ? evalBadge_(t.ev2) : '<span class="text-white-50">—</span>') +
          (t.round2_open ? '' : ' <span class="badge text-bg-secondary">ปิดรอบ</span>') + '</td>' +
        '<td class="text-end text-nowrap">' + (t.submission_id ? roundBtn(1) + ' ' + roundBtn(2) :
          '<span class="badge text-bg-secondary">รอส่ง PA</span>') + '</td></tr>';
    }).join('');
    box.innerHTML = '<p class="small text-white-50">เกณฑ์ผ่าน: ภาระงานเป็นไปตาม ก.ค.ศ. <u>และ</u> คะแนนรวม ≥ 70 (ตัดสินรายกรรมการ)</p>' +
      '<div class="glass-card card"><div class="card-body p-3 table-responsive">' +
        '<table class="table table-sm table-striped table-hover table-dark mb-0 align-middle"><thead><tr>' +
          '<th>ผู้รับการประเมิน</th><th>ปีงบ</th><th>ตำแหน่ง</th><th>บทบาท</th><th>เอกสาร</th>' +
          '<th>รอบ 1</th><th>รอบ 2</th><th class="text-end">ให้คะแนน</th>' +
        '</tr></thead><tbody>' + (trs || '<tr><td colspan="8" class="text-center text-white-50 py-4">ยังไม่มีงานที่ได้รับมอบหมาย — ติดต่อ admin แต่งตั้งกรรมการก่อน</td></tr>') +
        '</tbody></table></div></div>';
  } catch (err) {
    box.innerHTML = '<div class="alert alert-danger">' + esc(err.message) + '</div>';
  }
}

async function renderEvalForm(subId, round) {
  layout('ประเมินรอบที่ ' + round, '<div id="evalBox">กำลังโหลด…</div>');
  const box = document.getElementById('evalBox');
  try {
    const r = await api('evalGet', { submission_id: subId, round: round });
    const ev = r.evaluation || {};
    const levels = r.levels || {};
    const disabled = r.round_open ? '' : ' disabled';
    const sections = r.evaluatee.track === 'executive'
      ? { '1': 'ด้านที่ 1 ด้านการบริหารวิชาการและความเป็นผู้นำทางวิชาการ', '2': 'ด้านที่ 2 ด้านการบริหารจัดการสถานศึกษา',
          '3': 'ด้านที่ 3 ด้านการบริหารการเปลี่ยนแปลงเชิงกลยุทธ์และนวัตกรรม', '4': 'ด้านที่ 4 ด้านการบริหารงานชุมชนและเครือข่าย',
          '5': 'ด้านที่ 5 ด้านการพัฒนาตนเองและวิชาชีพ' }
      : { '1': 'ด้านที่ 1 ด้านการจัดการเรียนรู้', '2': 'ด้านที่ 2 ด้านการส่งเสริมและสนับสนุนการจัดการเรียนรู้',
          '3': 'ด้านที่ 3 ด้านการพัฒนาตนเองและวิชาชีพ' };

    const critCards = function (part) {
      let html = '';
      let lastSec = '';
      r.criteria.filter(function (c) { return c.part === part; }).forEach(function (c) {
        const sec = String(c.code).split('.')[0];
        if (part === 1 && sec !== lastSec) {
          lastSec = sec;
          html += '<h6 class="mt-3 text-info">' + esc(sections[sec] || '') + '</h6>';
        }
        const radios = [1, 2, 3, 4].map(function (lv) {
          const id = 'lv' + c.id + '_' + lv;
          return '<input type="radio" class="btn-check lv-radio" name="lv' + c.id + '" id="' + id + '" ' +
            'data-cid="' + c.id + '" data-part="' + part + '" data-max="' + c.max_points + '" value="' + lv + '"' +
            (Number(levels[String(c.id)]) === lv ? ' checked' : '') + (r.round_open ? ' required' : '') + '>' +
            '<label class="btn btn-outline-' + (part === 1 ? 'primary' : 'success') + ' btn-sm" for="' + id + '">' + lv + '</label>';
        }).join('');
        html += '<div class="border rounded p-2 mb-2"><div class="fw-bold">' + esc(c.code + ' ' + c.title) +
          (part === 2 ? ' <span class="badge text-bg-secondary">เต็ม ' + c.max_points + '</span>' : '') + '</div>' +
          '<div class="btn-group mt-1" role="group">' + radios + '</div></div>';
      });
      return html;
    };

    box.innerHTML = '<div class="glass-card card mb-3"><div class="card-body">' +
      '<h5 class="card-title mb-1">รอบที่ ' + r.round + ' — ' + esc(r.evaluatee.name) + '</h5>' +
      '<div class="small text-white-50 mb-2">ปีงบ ' + esc(r.year_name) + ' · ' + esc(r.track_label) +
        ' · ' + esc(r.evaluatee.position || '-') + ' · ' +
        (r.seq === 1 ? 'ประธานกรรมการ' : 'กรรมการ') + '</div>' +
      (r.round_open ? '' : '<div class="alert alert-warning py-2">🔒 รอบนี้ปิดรับการประเมินแล้ว — ดูคะแนนเดิมได้อย่างเดียว</div>') +
    '</div></div>' +
    '<form id="evalF"><fieldset' + disabled + '>' +
      '<div class="glass-card card mb-3"><div class="card-header"><strong>1) ภาระงาน</strong>' +
        (r.evaluatee.track === 'executive' ? ' <span class="badge text-bg-secondary">ไม่มีคะแนน</span>' : '') + '</div>' +
        '<div class="card-body p-3">' +
          '<div class="form-check"><input class="form-check-input" type="radio" name="workload" id="wl1" value="1"' +
            (Number(ev.workload_pass) === 1 ? ' checked' : '') + (r.round_open ? ' required' : '') + '>' +
            '<label class="form-check-label" for="wl1">เป็นไปตามที่ ก.ค.ศ. กำหนด</label></div>' +
          '<div class="form-check"><input class="form-check-input" type="radio" name="workload" id="wl0" value="0"' +
            (Number(ev.workload_pass) === 0 ? ' checked' : '') + (r.round_open ? ' required' : '') + '>' +
            '<label class="form-check-label" for="wl0">ไม่เป็นไปตามที่ ก.ค.ศ. กำหนด</label></div>' +
          '<div class="form-text">ต้อง “เป็นไปตามที่ ก.ค.ศ. กำหนด” <u>และ</u> คะแนนรวม ≥ 70 จึงจะผ่าน</div>' +
        '</div></div>' +
      '<div class="glass-card card mb-3"><div class="card-header"><strong>ส่วนที่ 1: มาตรฐานตำแหน่ง (60 คะแนน)</strong>' +
        '<br><small>คะแนนข้อ = ระดับ ÷ 4 × คะแนนเต็มข้อ</small></div>' +
        '<div class="card-body p-3">' + critCards(1) + '</div></div>' +
      '<div class="glass-card card mb-3"><div class="card-header"><strong>ส่วนที่ 2: ประเด็นท้าทาย (40 คะแนน)</strong></div>' +
        '<div class="card-body p-3">' + critCards(2) + '</div></div>' +
      '<div class="glass-card card mb-3"><div class="card-header">ข้อสังเกตและข้อเสนอแนะ</div><div class="card-body p-3 row g-3">' +
        '<div class="col-md-4"><label class="form-label small">จุดเด่น</label><textarea class="form-control" name="strengths" rows="3">' + esc(ev.strengths || '') + '</textarea></div>' +
        '<div class="col-md-4"><label class="form-label small">จุดที่ควรพัฒนา</label><textarea class="form-control" name="improvements" rows="3">' + esc(ev.improvements || '') + '</textarea></div>' +
        '<div class="col-md-4"><label class="form-label small">ข้อคิดเห็นอื่น ๆ</label><textarea class="form-control" name="other_comments" rows="3">' + esc(ev.other_comments || '') + '</textarea></div>' +
      '</div></div>' +
      '<div class="glass-card card mb-3 border-info"><div class="card-body p-3 d-flex flex-wrap align-items-center gap-3">' +
        '<div>ส่วนที่ 1: <strong id="tP1">0.00</strong> / 60</div>' +
        '<div>ส่วนที่ 2: <strong id="tP2">0.00</strong> / 40</div>' +
        '<div class="fs-5">รวม: <strong id="tTotal">0.00</strong> / 100</div>' +
        '<div id="tVerdict" class="fw-bold"></div>' +
        '<button class="btn btn-primary ms-auto" type="submit"' + disabled + '>💾 บันทึกผลประเมิน</button>' +
        '<a class="btn btn-outline-secondary" href="#/committee">กลับ</a>' +
      '</div></div>' +
    '</fieldset></form>';

    const form = document.getElementById('evalF');
    const calc = function () {
      let p1 = 0, p2 = 0, done1 = 0, done2 = 0, n1 = 0, n2 = 0;
      form.querySelectorAll('.lv-radio').forEach(function (el) {
        const max = parseFloat(el.dataset.max) || 0;
        if (el.dataset.part === '1') n1++; else n2++;
        if (el.checked) {
          const pts = parseInt(el.value, 10) / 4 * max;
          if (el.dataset.part === '1') { p1 += pts; done1++; } else { p2 += pts; done2++; }
        }
      });
      document.getElementById('tP1').textContent = p1.toFixed(2);
      document.getElementById('tP2').textContent = p2.toFixed(2);
      const total = p1 + p2;
      document.getElementById('tTotal').textContent = total.toFixed(2);
      const wl = form.querySelector('input[name=workload]:checked');
      const v = document.getElementById('tVerdict');
      if (done1 < n1 / 4 || done2 < n2 / 4 || !wl) {
        v.textContent = 'รอการประเมิน (ยังให้คะแนนไม่ครบ)'; v.className = 'fw-bold text-white-50'; return;
      }
      if (wl.value !== '1') { v.textContent = '✗ ไม่ผ่าน (ภาระงานไม่เป็นไปตาม ก.ค.ศ.)'; v.className = 'fw-bold text-danger'; return; }
      if (total >= 70) { v.textContent = '✓ ผ่านเกณฑ์ (≥ 70%)'; v.className = 'fw-bold text-success'; }
      else { v.textContent = '✗ ไม่ผ่าน (ต่ำกว่า 70%)'; v.className = 'fw-bold text-danger'; }
    };
    form.addEventListener('change', calc);
    calc();
    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (!r.round_open) return;
      const levelsOut = {};
      form.querySelectorAll('.lv-radio:checked').forEach(function (el) {
        levelsOut[el.dataset.cid] = parseInt(el.value, 10);
      });
      const wl = form.querySelector('input[name=workload]:checked');
      try {
        const out = await api('evalSave', {
          submission_id: subId,
          round: round,
          workload: wl ? wl.value : '',
          levels: levelsOut,
          strengths: form.elements.strengths.value.trim(),
          improvements: form.elements.improvements.value.trim(),
          other_comments: form.elements.other_comments.value.trim()
        });
        await renderEvalForm(subId, round);
        msg('บันทึกแล้ว — ส่วนที่ 1: ' + out.part1_score.toFixed(2) + '/60 · ส่วนที่ 2: ' +
          out.part2_score.toFixed(2) + '/40 · รวม ' + out.score.toFixed(2) + '/100 ' +
          (out.passed ? '✓ ผ่านเกณฑ์' : '✗ ไม่ผ่านเกณฑ์'));
      } catch (err) { msg(err.message, 'danger'); }
    });
  } catch (err) {
    box.innerHTML = '<div class="alert alert-danger">' + esc(err.message) + '</div>';
  }
}

async function renderResults() {
  layout('ผลการประเมินของฉัน', '<div id="resultBox">กำลังโหลด…</div>');
  const box = document.getElementById('resultBox');
  try {
    const r = await api('resultsGet', { year: resultState.year });
    const years = r.years || [];
    if (!resultState.year || !years.some(function (y) { return y.id === resultState.year; })) {
      resultState.year = r.year ? r.year.id : (years[0] ? years[0].id : 0);
    }
    const yearOpts = years.map(function (y) {
      return '<option value="' + y.id + '"' + (y.id === resultState.year ? ' selected' : '') + '>' +
        esc(y.year_name) + (y.is_active ? ' (active)' : '') + '</option>';
    }).join('') || '<option value="">— ไม่มีปีงบ —</option>';

    const cards = [1, 2].map(function (round) {
      const d = r.rounds[round] || {};
      let body = '';
      if (!d.view_open) {
        body = '<p class="text-white-50 mb-0">🔒 ยังไม่เปิดเผยผลรอบนี้ (admin จะเปิดดูผลเมื่อพร้อม)</p>';
      } else if (!r.has_submission) {
        body = '<p class="text-white-50 mb-0">ยังไม่มีข้อมูล PA ที่ส่งในปีนี้</p>';
      } else if (!d.count) {
        body = '<p class="text-white-50 mb-0">กรรมการยังไม่ให้คะแนนรอบนี้</p>';
      } else {
        const rows = d.rows.map(function (x) {
          return '<tr><td>' + esc(x.committee_name) + '</td>' +
            '<td>' + (x.seq === 1 ? '<span class="badge text-bg-warning">ประธาน</span>' : '<span class="badge text-bg-info">กรรมการ</span>') + '</td>' +
            '<td>' + (x.workload_pass === 1 ? 'ตาม ก.ค.ศ.' : '<span class="text-danger">ไม่ตาม ก.ค.ศ.</span>') + '</td>' +
            '<td>' + Number(x.part1_score || 0).toFixed(2) + '</td>' +
            '<td>' + Number(x.part2_score || 0).toFixed(2) + '</td>' +
            '<td><strong>' + Number(x.score || 0).toFixed(2) + '</strong></td>' +
            '<td><span class="badge ' + (x.passed ? 'text-bg-success' : 'text-bg-danger') + '">' +
              (x.passed ? 'ผ่าน' : 'ไม่ผ่าน') + '</span></td></tr>';
        }).join('');
        const notes = d.rows.filter(function (x) { return x.strengths || x.improvements || x.other_comments; }).map(function (x) {
          return '<div class="border rounded p-2 mb-1 small"><strong>ข้อเสนอแนะจาก ' + esc(x.committee_name) + ':</strong>' +
            (x.strengths ? '<div>จุดเด่น: ' + esc(x.strengths) + '</div>' : '') +
            (x.improvements ? '<div>ควรพัฒนา: ' + esc(x.improvements) + '</div>' : '') +
            (x.other_comments ? '<div>อื่น ๆ: ' + esc(x.other_comments) + '</div>' : '') + '</div>';
        }).join('');
        body = '<div class="table-responsive"><table class="table table-sm table-striped table-dark mb-2 align-middle">' +
          '<thead><tr><th>กรรมการ</th><th>บทบาท</th><th>ภาระงาน</th><th>ส่วนที่ 1/60</th><th>ส่วนที่ 2/40</th><th>รวม/100</th><th>ผล</th></tr></thead>' +
          '<tbody>' + rows + '</tbody></table></div>' +
          '<p class="mb-1">คะแนนเฉลี่ย ' + d.count + ' คน: <strong>' + Number(d.avg).toFixed(2) + ' / 100</strong> ' +
            '<span class="badge ' + (d.all_pass ? 'text-bg-success' : 'text-bg-danger') + '">' +
            (d.all_pass ? 'ผ่านทุกกรรมการ' : 'มีกรรมการให้ไม่ผ่าน') + '</span></p>' + notes;
      }
      return '<div class="glass-card card mb-3"><div class="card-header ' + (round === 1 ? 'bg-primary' : 'bg-success') + ' text-white">' +
        '<strong>รอบที่ ' + round + ' — ปีงบ ' + esc(r.year ? r.year.year_name : '-') + '</strong></div>' +
        '<div class="card-body p-3">' + body + '</div></div>';
    }).join('');

    box.innerHTML = '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 no-print">' +
      '<select class="form-select form-select-sm" id="resYear" style="width:auto">' + yearOpts + '</select>' +
      '<div class="d-flex gap-2"><button class="btn btn-outline-light btn-sm" id="resPrint">🖨️ พิมพ์</button>' +
      '<a class="btn btn-outline-secondary btn-sm" href="#/dashboard">← หน้าหลัก</a></div></div>' +
      cards + c2ResultCard_(r.comp2) + c3ResultCard_(r.comp3);
    document.getElementById('resYear').addEventListener('change', function () {
      resultState.year = parseInt(this.value, 10) || 0; renderResults();
    });
    document.getElementById('resPrint').addEventListener('click', function () { window.print(); });
  } catch (err) {
    box.innerHTML = '<div class="alert alert-danger">' + esc(err.message) + '</div>';
  }
}

/* ---------- Phase 2C: องค์ประกอบที่ 2 ---------- */
const C2_PART_LABEL = { part1: 'ตอนที่ 1 (เต็ม 6)', part2: 'ตอนที่ 2 (เต็ม 4)' };
let c2AssignState = {
  year: 0, tab: 'p1', userId: 0, evaluator: '', part: 'part1',
  filter: { subject: '', grade: '', ptype: '', standing: '' }
};
let c2DeskState = { year: 0, tab: 'part1', search: '' };
let c2OverviewState = { year: 0 };

function c2EvaluatorOptions_(list, selected, part) {
  let out = '<option value="">-- เลือกผู้ประเมิน --</option>';
  list.forEach(function (ev) {
    const cats = ev.cats || [];
    const dual = cats.indexOf('รองสายชั้น') !== -1 && cats.indexOf('รองกลุ่มงาน') !== -1;
    const vals = dual
      ? [
          { value: ev.id + ':grade', label: ev.name + ' [รองสายชั้น: ' + (ev.grade_level || []).join(', ') + ']' },
          { value: ev.id + ':dept', label: ev.name + ' [รองกลุ่มงาน: ' + (ev.department || []).join(', ') + ']' }
        ]
      : [{ value: String(ev.id), label: ev.name + ' [' + (cats.join('/') || ev.role) + ']' }];
    vals.forEach(function (v) {
      const mode = v.value.indexOf(':') !== -1 ? v.value.split(':')[1] : '';
      const bad = (mode === 'grade' && part === 'part1') || (mode === 'dept' && part === 'part2');
      out += '<option value="' + esc(v.value) + '"' + (v.value === selected ? ' selected' : '') +
        (bad ? ' disabled' : '') + '>' + esc(v.label) + '</option>';
    });
  });
  return out;
}

function c2ProgressBadge_(pg, need2) {
  if (!pg) return '<span class="badge text-bg-secondary">ยังไม่แต่งตั้ง</span>';
  if (pg.full) return '<span class="badge text-bg-success">ครบ</span>';
  if (pg.c1 + pg.c2 > 0) {
    return '<span class="badge text-bg-warning">บางส่วน ' + pg.c1 + '+' + pg.c2 + '</span>';
  }
  return '<span class="badge text-bg-secondary">ยังไม่แต่งตั้ง</span>';
}

function c2YearOptions_(years, current) {
  return years.map(function (y) {
    return '<option value="' + y.id + '"' + (y.id === current ? ' selected' : '') + '>' +
      esc(y.year_name) + (y.is_active ? ' (active)' : '') + '</option>';
  }).join('') || '<option value="">— ไม่มีปีงบ —</option>';
}

async function renderComp2Assign() {
  layout('แต่งตั้งผู้ประเมิน องค์ประกอบที่ 2', '<div id="c2AssignBox">กำลังโหลด…</div>');
  const box = document.getElementById('c2AssignBox');
  try {
    const r = await api('comp2Data');
    const years = r.years || [];
    const ee = r.evaluatees || [];
    const evs = r.evaluators || [];
    const cands = r.candidates || {};
    const asgs = r.assignments || [];
    const cmap = {};
    evs.forEach(function (v) { cmap[v.id] = v.name; });
    const active = years.filter(function (y) { return y.is_active; })[0];
    if (!c2AssignState.year || !years.some(function (y) { return y.id === c2AssignState.year; })) {
      c2AssignState.year = active ? active.id : (years[0] ? years[0].id : 0);
    }
    if (!ee.some(function (p) { return p.id === c2AssignState.userId; })) c2AssignState.userId = 0;
    if (!evs.some(function (v) { return String(v.id) === String(c2AssignState.evaluator).split(':')[0]; })) {
      c2AssignState.evaluator = '';
    }
    if (c2AssignState.part !== 'part1' && c2AssignState.part !== 'part2') c2AssignState.part = 'part1';

    let p1 = '';
    let p2 = '';
    if (c2AssignState.tab === 'p1') {
      const sel = ee.filter(function (p) { return p.id === c2AssignState.userId; })[0];
      let blocks = '<p class="small text-white-50 mb-3">เลือกครู/รองผอ. ทางด้านซ้าย แล้วเพิ่ม/ถอดผู้ประเมินรายตอน (ตอน 1 ได้ 1 คน · ตอน 2 ครูได้ 2 คน รองได้ 1 คน)</p>';
      if (sel) {
        const kind = sel.role === 'deputy' ? 'deputy' : 'teacher';
        const need2 = kind === 'teacher' ? 2 : 1;
        const pg = (r.progress || {})[sel.id + '|' + c2AssignState.year];
        blocks += '<div class="mb-3">' + c2ProgressBadge_(pg, need2) +
          ' <span class="small text-white-50">ตอน 2 ต้อง ' + need2 + ' คน</span></div>';
        blocks += ['part1', 'part2'].map(function (part) {
          const list = asgs.filter(function (a) {
            return a.user_id === sel.id && a.fiscal_year_id === c2AssignState.year && a.part === part;
          });
          const current = list.length
            ? list.map(function (a) {
                return '<span class="badge text-bg-info me-1 mb-1">' + esc(cmap[a.evaluator_id] || ('#' + a.evaluator_id)) + '</span>' +
                  '<form class="c2a-del d-inline" data-id="' + a.id + '">' +
                    '<button class="btn btn-sm btn-outline-danger py-0 mb-1" type="submit">ถอด</button></form>';
              }).join('')
            : '<span class="text-white-50 small">ยังไม่มีผู้ประเมินตอนนี้</span>';
          const opts = '<option value="">-- เลือกผู้ประเมิน --</option>' +
            ((cands[String(sel.id)] || {})[part] || []).map(function (o) {
              return '<option value="' + esc(o.value) + '">' + esc(o.label) + ' — ' + esc(o.reason || '') + '</option>';
            }).join('');
          const full = list.length >= (part === 'part1' ? 1 : need2);
          return '<div class="border rounded p-2 mb-2">' +
            '<strong>' + C2_PART_LABEL[part] + '</strong> ' +
            '<small class="text-white-50">(สูงสุด ' + (part === 'part1' ? 1 : need2) + ' คน)</small>' +
            '<div class="mt-1 mb-2">' + current + '</div>' +
            (full
              ? '<p class="small text-white-50 mb-0">ครบจำนวนแล้ว — ถอดคนเดิมก่อนจึงเพิ่มคนใหม่ได้</p>'
              : '<form class="c2a-add d-flex gap-2" data-part="' + part + '">' +
                  '<select class="form-select form-select-sm" name="evaluator_id" required>' + opts + '</select>' +
                  '<button class="btn btn-sm btn-primary" type="submit">+ เพิ่ม</button></form>') +
            '</div>';
        }).join('');
        blocks += '<p class="small text-white-50 mb-0">ผู้ประเมินที่แสดงในตัวเลือก = ผู้ที่มีสิทธิ์ตามกติกา (สังกัดกลุ่มงาน/สายชั้นตรงกัน) และไม่ใช่ตัวเอง</p>';
      }
      p1 = '<div class="glass-card card mb-3"><div class="card-body p-3">' +
        '<form class="row g-2 align-items-end mb-3"><div class="col-md-8">' +
          '<label class="form-label small">ผู้รับการประเมิน</label>' +
          '<select class="form-select" id="c2aUser" required><option value="">-- เลือก --</option>' +
          ee.map(function (p) {
            return '<option value="' + p.id + '"' + (p.id === c2AssignState.userId ? ' selected' : '') + '>' +
              esc(p.name + ' (' + p.position + ')') + '</option>';
          }).join('') + '</select></div></form>' + blocks +
        '</div></div>';
    } else {
      const csel = evs.filter(function (v) { return String(v.id) === String(c2AssignState.evaluator).split(':')[0]; })[0];
      let body = '<p class="small text-white-50 mb-3">เลือกผู้ประเมินทางด้านซ้ายก่อน ระบบจะแสดงเฉพาะครู/รองที่ผู้นั้นมีสิทธิ์ประเมิน ติ๊กแล้วกด “⚡ ให้กับคนที่เลือก” (ไม่ได้ติ๊กไว้ล่วงหน้า)</p>';
      if (csel) {
        const eligible = function (uid, part) {
          const list = (cands[String(uid)] || {})[part] || [];
          return list.some(function (o) { return o.value === c2AssignState.evaluator; });
        };
        const rows = ee.filter(function (p) { return eligible(p.id, c2AssignState.part); }).map(function (p) {
          const assigned = function (part) {
            return asgs.filter(function (a) {
              return a.user_id === p.id && a.fiscal_year_id === c2AssignState.year && a.part === part;
            }).map(function (a) {
              return '<span class="badge ' + (a.evaluator_id === csel.id ? 'text-bg-success' : 'text-bg-secondary') + ' me-1">' +
                esc(cmap[a.evaluator_id] || ('#' + a.evaluator_id)) + '</span>';
            }).join('') || '<span class="text-white-50">—</span>';
          };
          const pg = (r.progress || {})[p.id + '|' + c2AssignState.year];
          return '<tr data-uid="' + p.id + '" data-subject="' + esc(p.subject_group || '') +
            '" data-ptype="' + esc(p.personnel_type || '') + '" data-standing="' + esc(p.academic_standing || '') +
            '" data-grades="' + esc(JSON.stringify(p.grade_level || [])) + '">' +
            '<td><input class="form-check-input c2a-check" type="checkbox"></td>' +
            '<td>' + esc(p.name) + '</td>' +
            '<td>' + c2ProgressBadge_(pg) + '</td>' +
            '<td>' + assigned('part1') + '</td>' +
            '<td>' + assigned('part2') + '</td>' +
            '<td><button type="button" class="btn btn-sm btn-primary c2a-one" data-uid="' + p.id + '">บันทึกตอนนี้</button></td>' +
            '</tr>';
        }).join('');
        body = '<div class="row g-2 align-items-end mb-2 p-2 rounded" style="background:rgba(255,255,255,.05)">' +
          '<div class="col-md-2"><label class="form-label small">กลุ่มสาระ</label><select class="form-select form-select-sm" id="c2aFSubject">' + filterOptions_(SUBJECTS, c2AssignState.filter.subject) + '</select></div>' +
          '<div class="col-md-2"><label class="form-label small">สายชั้น</label><select class="form-select form-select-sm" id="c2aFGrade">' + filterOptions_(GRADES, c2AssignState.filter.grade) + '</select></div>' +
          '<div class="col-md-2"><label class="form-label small">ประเภท</label><select class="form-select form-select-sm" id="c2aFPtype">' + filterOptions_(PERSONNEL_TYPES, c2AssignState.filter.ptype) + '</select></div>' +
          '<div class="col-md-2"><label class="form-label small">วิทยฐานะ</label><select class="form-select form-select-sm" id="c2aFStanding">' + filterOptions_(STANDINGS, c2AssignState.filter.standing) + '</select></div>' +
          '<div class="col-md-2"><label class="form-label small">ตอนที่ให้</label>' +
            '<select class="form-select form-select-sm" id="c2aPart">' +
              '<option value="part1"' + (c2AssignState.part === 'part1' ? ' selected' : '') + '>ตอนที่ 1 (เต็ม 6)</option>' +
              '<option value="part2"' + (c2AssignState.part === 'part2' ? ' selected' : '') + '>ตอนที่ 2 (เต็ม 4)</option>' +
            '</select></div>' +
          '<div class="col-md-2"><span class="small text-white-50 d-block" id="c2aCount"></span>' +
            '<button type="button" class="btn btn-sm btn-warning" id="c2aBulkBtn">⚡ ให้กับคนที่เลือก</button>' +
            '<button type="button" class="btn btn-sm btn-outline-secondary" id="c2aSelAll">เลือกทั้งหมด</button>' +
            '<button type="button" class="btn btn-sm btn-outline-secondary" id="c2aSelNone">ยกเลิก</button></div>' +
        '</div>' +
        '<div class="table-responsive"><table class="table table-sm table-striped table-dark mb-0 align-middle" id="c2aTable">' +
          '<thead><tr><th></th><th>ผู้รับการประเมิน</th><th>สถานะ</th><th>ตอนที่ 1</th><th>ตอนที่ 2</th><th>เพิ่ม</th></tr></thead>' +
          '<tbody>' + (rows || '<tr><td colspan="6" class="text-center text-white-50 py-4">ไม่มีรายชื่อที่ผู้นี้มีสิทธิ์ประเมิน (ตรวจสังกัด/สายชั้นในหน้าบุคลากร)</td></tr>') + '</tbody></table></div>' +
        '<p class="small text-white-50 mt-2">รองผอ. ที่มีทั้งสายชั้นและกลุ่มงานจะแสดงเป็น 2 ตัวตน: รองสายชั้นให้ตอน 2 / รองกลุ่มงานให้ตอน 1</p>';
      }
      p2 = '<div class="glass-card card mb-3"><div class="card-body p-3">' +
        '<label class="form-label small">ผู้ประเมิน</label>' +
        '<select class="form-select mb-3" id="c2aEval">' + c2EvaluatorOptions_(evs, c2AssignState.evaluator, c2AssignState.part) + '</select>' +
        body + '</div></div>';
    }

    box.innerHTML = '<div class="glass-card card mb-3"><div class="card-body p-3 row g-2 align-items-end">' +
      '<div class="col-md-4"><label class="form-label small">ปีงบประมาณ</label>' +
      '<select class="form-select" id="c2aYear">' + c2YearOptions_(years, c2AssignState.year) + '</select></div></div></div>' +
      '<ul class="nav nav-tabs mb-3 no-print">' +
        '<li class="nav-item"><button class="nav-link ' + (c2AssignState.tab === 'p1' ? 'active' : '') + '" data-c2atab="p1" type="button">วิธีที่ 1: เลือกครู → เลือกผู้ประเมิน</button></li>' +
        '<li class="nav-item"><button class="nav-link ' + (c2AssignState.tab === 'p2' ? 'active' : '') + '" data-c2atab="p2" type="button">วิธีที่ 2: เลือกผู้ประเมิน → เลือกครู</button></li>' +
      '</ul>' + p1 + p2;

    document.getElementById('c2aYear').addEventListener('change', function () {
      c2AssignState.year = parseInt(this.value, 10) || 0; renderComp2Assign();
    });
    box.querySelectorAll('[data-c2atab]').forEach(function (b) {
      b.addEventListener('click', function () { c2AssignState.tab = b.dataset.c2atab; renderComp2Assign(); });
    });

    if (c2AssignState.tab === 'p1') {
      const us = document.getElementById('c2aUser');
      if (us) us.addEventListener('change', function () {
        c2AssignState.userId = parseInt(this.value, 10) || 0; renderComp2Assign();
      });
      box.querySelectorAll('form.c2a-add').forEach(function (f) {
        f.addEventListener('submit', async function (e) {
          e.preventDefault();
          try {
            const out = await api('comp2AssignAdd', {
              fiscal_year_id: c2AssignState.year,
              user_id: c2AssignState.userId,
              part: f.dataset.part,
              evaluator_id: f.elements.evaluator_id.value
            });
            await renderComp2Assign();
            msg('แต่งตั้ง' + C2_PART_LABEL[out.part] + 'เรียบร้อย');
          } catch (err) { msg(err.message, 'danger'); }
        });
      });
      box.querySelectorAll('form.c2a-del').forEach(function (f) {
        f.addEventListener('submit', async function (e) {
          e.preventDefault();
          if (!confirm('ถอดผู้ประเมินคนนี้ออก?')) return;
          try {
            await api('comp2AssignDelete', { fiscal_year_id: c2AssignState.year, id: f.dataset.id });
            await renderComp2Assign();
            msg('ถอดผู้ประเมินเรียบร้อย');
          } catch (err) { msg(err.message, 'danger'); }
        });
      });
    } else {
      const es = document.getElementById('c2aEval');
      if (es) es.addEventListener('change', function () {
        c2AssignState.evaluator = this.value; renderComp2Assign();
      });
      const ps = document.getElementById('c2aPart');
      if (ps) ps.addEventListener('change', function () {
        c2AssignState.part = this.value; renderComp2Assign();
      });
      const table = document.getElementById('c2aTable');
      if (table) {
        const visible = function () {
          return Array.prototype.slice.call(table.querySelectorAll('tbody tr[data-uid]'))
            .filter(function (tr) { return tr.style.display !== 'none'; });
        };
        const syncAll = function () {
          const rows = visible();
          const head = document.getElementById('c2aCheckAll');
          if (head) head.checked = rows.length > 0 && rows.every(function (tr) {
            return tr.querySelector('.c2a-check').checked;
          });
        };
        const apply = function () {
          const f = c2AssignState.filter;
          let n = 0;
          visible().forEach(function (tr) { tr.style.display = ''; });
          table.querySelectorAll('tbody tr[data-uid]').forEach(function (tr) {
            let grades = [];
            try { grades = JSON.parse(tr.dataset.grades || '[]'); } catch (e) { grades = []; }
            const hit = (!f.subject || f.subject === '__empty' ? !f.subject || tr.dataset.subject === '' : tr.dataset.subject === f.subject) &&
              (!f.grade || (f.grade === '__empty' ? grades.length === 0 : grades.indexOf(f.grade) !== -1)) &&
              (!f.ptype || (f.ptype === '__empty' ? tr.dataset.ptype === '' : tr.dataset.ptype === f.ptype)) &&
              (!f.standing || (f.standing === '__empty' ? tr.dataset.standing === '' : tr.dataset.standing === f.standing));
            tr.style.display = hit ? '' : 'none';
            if (hit) n++;
          });
          const cnt = document.getElementById('c2aCount');
          if (cnt) cnt.textContent = 'แสดง ' + n + ' คน';
          syncAll();
        };
        [['c2aFSubject', 'subject'], ['c2aFGrade', 'grade'], ['c2aFPtype', 'ptype'], ['c2aFStanding', 'standing']].forEach(function (pair) {
          const el = document.getElementById(pair[0]);
          if (el) el.addEventListener('change', function () { c2AssignState.filter[pair[1]] = this.value; apply(); });
        });
        table.querySelectorAll('.c2a-check').forEach(function (cb) { cb.addEventListener('change', syncAll); });
        document.getElementById('c2aSelAll').addEventListener('click', function () {
          visible().forEach(function (tr) { tr.querySelector('.c2a-check').checked = true; }); syncAll();
        });
        document.getElementById('c2aSelNone').addEventListener('click', function () {
          visible().forEach(function (tr) { tr.querySelector('.c2a-check').checked = false; }); syncAll();
        });
        const saveOne = async function (uid) {
          try {
            const out = await api('comp2AssignAdd', {
              fiscal_year_id: c2AssignState.year,
              user_id: uid,
              part: document.getElementById('c2aPart').value,
              evaluator_id: c2AssignState.evaluator
            });
            await renderComp2Assign();
            msg('แต่งตั้ง' + C2_PART_LABEL[out.part] + 'เรียบร้อย');
          } catch (err) { msg(err.message, 'danger'); }
        };
        table.querySelectorAll('.c2a-one').forEach(function (b) {
          b.addEventListener('click', function () { saveOne(b.dataset.uid); });
        });
        document.getElementById('c2aBulkBtn').addEventListener('click', async function () {
          const ids = visible().filter(function (tr) { return tr.querySelector('.c2a-check').checked; })
            .map(function (tr) { return tr.dataset.uid; });
          if (!ids.length) { msg('ไม่มีรายชื่อที่ติ๊กเลือก', 'danger'); return; }
          if (!confirm('ให้เป็นผู้ประเมิน' + C2_PART_LABEL[document.getElementById('c2aPart').value] + ' ให้ ' + ids.length + ' คนที่เลือก?')) return;
          try {
            const out = await api('comp2AssignBulk', {
              fiscal_year_id: c2AssignState.year,
              part: document.getElementById('c2aPart').value,
              evaluator_id: c2AssignState.evaluator,
              user_ids: ids
            });
            await renderComp2Assign();
            msg('ตั้งแล้ว ' + out.saved + ' คน · ข้าม ' + out.skipped + ' · ชื่อซ้ำ ' + out.self + ' · ครบแล้ว ' + out.full + ' · ไม่มีสิทธิ์ ' + out.not_allowed);
          } catch (err) { msg(err.message, 'danger'); }
        });
        apply();
      }
    }
  } catch (err) {
    box.innerHTML = '<div class="alert alert-danger">' + esc(err.message) + '</div>';
  }
}

function c2CollectScores_(onlyUid) {
  const out = {};
  document.querySelectorAll('#c2dForm input.c2-radio:checked').forEach(function (el) {
    if (onlyUid && el.dataset.uid !== String(onlyUid)) return;
    out[el.dataset.uid] = parseInt(el.dataset.score, 10);
  });
  return out;
}

async function c2SaveScores_(scores, rowOnly) {
  const keys = Object.keys(scores);
  if (!keys.length) { msg('ยังไม่ได้เลือกคะแนน', 'danger'); return; }
  const noteEl = document.getElementById('c2dNote');
  const payload = {
    fiscal_year_id: c2DeskState.year,
    part: c2DeskState.tab,
    scores: scores,
    note: noteEl ? noteEl.value.trim() : ''
  };
  if (rowOnly) payload.row_only = rowOnly;
  try {
    const out = await api('comp2Save', payload);
    await renderComp2Desk();
    msg('บันทึก ' + out.saved + ' คนเรียบร้อย' + (out.skipped ? ' · ข้าม ' + out.skipped + ' (' + out.reasons.join('; ') + ')' : ''));
  } catch (err) { msg(err.message, 'danger'); }
}

async function renderComp2Desk() {
  layout('ให้คะแนน องค์ประกอบที่ 2', '<div id="c2DeskBox">กำลังโหลด…</div>');
  const box = document.getElementById('c2DeskBox');
  try {
    const r = await api('comp2MyTasks', { year: c2DeskState.year });
    const years = r.years || [];
    if (!c2DeskState.year || !years.some(function (y) { return y.id === c2DeskState.year; })) {
      c2DeskState.year = r.year ? r.year.id : (years[0] ? years[0].id : 0);
    }
    const part = c2DeskState.tab;
    const rows = (r.rows || []).filter(function (row) {
      if (c2DeskState.search && row.name.toLowerCase().indexOf(c2DeskState.search.toLowerCase()) === -1) return false;
      return part === 'part1' ? row.allowed1 : row.allowed2;
    });
    const trs = rows.map(function (row) {
      const levels = (r.rubric[row.kind] || {})[part] || [];
      const current = part === 'part1' ? row.my1 : row.my2;
      const radios = levels.map(function (lv) {
        const id = 'c2_' + row.id + '_' + lv.level;
        return '<input type="radio" class="btn-check c2-radio" name="c2_' + row.id + '" id="' + id + '" ' +
          'data-uid="' + row.id + '" data-score="' + lv.level + '" value="' + lv.level + '"' +
          (Number(current) === lv.level ? ' checked' : '') +
          ' title="' + esc(lv.level + ' ' + lv.label + ' — ' + lv.desc) + '">' +
          '<label class="btn btn-outline-' + (part === 'part1' ? 'primary' : 'success') + ' btn-sm" for="' + id + '">' +
          lv.level + '</label>';
      }).join('');
      const sum = row.summary || {};
      return '<tr data-name="' + esc(row.name.toLowerCase()) + '">' +
        '<td><input class="form-check-input c2d-check" type="checkbox"></td>' +
        '<td class="text-nowrap">' + esc(row.name) + '<div class="small text-white-50">' + esc(row.position || '-') + '</div></td>' +
        '<td>' + (row.kind === 'deputy' ? '<span class="badge text-bg-warning">รองผอ.</span>' : '<span class="badge text-bg-info">ครู</span>') + '</td>' +
        '<td><div class="btn-group" role="group">' + radios + '</div></td>' +
        '<td class="text-nowrap">' + (sum.total !== null && sum.total !== undefined ? sum.total + ' → ' + sum.final : '—') + '</td>' +
        '<td><button type="button" class="btn btn-sm btn-outline-primary c2d-row" data-uid="' + row.id + '">บันทึก</button></td>' +
        '</tr>';
    }).join('');

    const levels = (r.rubric.teacher || {})[part] || [];
    const bulkOpts = levels.slice().reverse().map(function (lv) {
      return '<option value="' + lv.level + '">' + lv.level + ' (' + esc(lv.label) + ')</option>';
    }).join('');

    box.innerHTML = '<div class="glass-card card mb-3"><div class="card-body p-3 row g-2 align-items-end">' +
      '<div class="col-md-4"><label class="form-label small">ปีงบประมาณ</label>' +
      '<select class="form-select" id="c2dYear">' + c2YearOptions_(years, c2DeskState.year) + '</select></div>' +
      '<div class="col-md-4"><label class="form-label small">ค้นชื่อ</label>' +
      '<input class="form-control" id="c2dSearch" value="' + esc(c2DeskState.search) + '" placeholder="พิมพ์ชื่อ…"></div>' +
      '</div></div>' +
      '<ul class="nav nav-tabs mb-3 no-print">' +
        '<li class="nav-item"><button class="nav-link ' + (part === 'part1' ? 'active' : '') + '" data-c2dtab="part1" type="button">ตอนที่ 1 — ผลงาน/รางวัล (เต็ม 6)</button></li>' +
        '<li class="nav-item"><button class="nav-link ' + (part === 'part2' ? 'active' : '') + '" data-c2dtab="part2" type="button">ตอนที่ 2 — การมีส่วนร่วม (เต็ม 4)</button></li>' +
      '</ul>' +
      '<div class="glass-card card mb-3"><div class="card-body p-3">' +
        '<p class="small text-white-50">สเกล: ' + levels.map(function (lv) { return lv.level + ' ' + lv.label; }).join(' · ') +
        ' · part2 ของครูเฉลี่ย 2 คน · เทียบช่วง 1–2→2, 3–4→4, 5–6→6, 7–8→8, 9–10→10</p>' +
        '<div class="d-flex flex-wrap gap-2 align-items-end mb-2">' +
          '<div><label class="form-label small mb-0">ใส่คะแนนให้คนที่ติ๊ก</label>' +
          '<select class="form-select form-select-sm" id="c2dBulkScore"><option value="">-- เลือกคะแนน --</option>' + bulkOpts + '</select></div>' +
          '<button type="button" class="btn btn-sm btn-warning" id="c2dBulkSet">⚡ ใส่ให้ที่เลือก</button>' +
          '<button type="button" class="btn btn-sm btn-outline-secondary" id="c2dSelAll">เลือกทั้งหมด</button>' +
          '<button type="button" class="btn btn-sm btn-outline-secondary" id="c2dSelNone">ยกเลิก</button>' +
          '<div><label class="form-label small mb-0">หมายเหตุ (แนบกับแถวที่บันทึก)</label>' +
          '<input class="form-control form-control-sm" id="c2dNote" maxlength="500" style="width:280px"></div>' +
        '</div>' +
        '<form id="c2dForm"><div class="table-responsive"><table class="table table-sm table-striped table-dark mb-0 align-middle">' +
          '<thead><tr><th></th><th>ผู้รับการประเมิน</th><th>ประเภท</th><th>ระดับคะแนน</th><th>สรุปปัจจุบัน</th><th></th></tr></thead>' +
          '<tbody>' + (trs || '<tr><td colspan="6" class="text-center text-white-50 py-4">ไม่มีรายชื่อที่ท่านได้รับแต่งตั้งในตอนนี้ (ติดต่อ admin)</td></tr>') + '</tbody></table></div></form>' +
        '<div class="d-flex flex-wrap gap-2 mt-3">' +
          '<button type="button" class="btn btn-success" id="c2dSaveAll">💾 บันทึกทั้งหมดในตอนนี้</button>' +
          '<a class="btn btn-outline-secondary" href="#/dashboard">← หน้าหลัก</a>' +
        '</div>' +
      '</div></div>';

    document.getElementById('c2dYear').addEventListener('change', function () {
      c2DeskState.year = parseInt(this.value, 10) || 0; renderComp2Desk();
    });
    box.querySelectorAll('[data-c2dtab]').forEach(function (b) {
      b.addEventListener('click', function () { c2DeskState.tab = b.dataset.c2dtab; renderComp2Desk(); });
    });
    document.getElementById('c2dSearch').addEventListener('change', function () {
      c2DeskState.search = this.value.trim(); renderComp2Desk();
    });
    document.getElementById('c2dSelAll').addEventListener('click', function () {
      document.querySelectorAll('#c2dForm .c2d-check').forEach(function (cb) { cb.checked = true; });
    });
    document.getElementById('c2dSelNone').addEventListener('click', function () {
      document.querySelectorAll('#c2dForm .c2d-check').forEach(function (cb) { cb.checked = false; });
    });
    document.getElementById('c2dBulkSet').addEventListener('click', function () {
      const lv = document.getElementById('c2dBulkScore').value;
      if (!lv) { msg('กรุณาเลือกคะแนนก่อน', 'danger'); return; }
      let n = 0;
      document.querySelectorAll('#c2dForm tbody tr').forEach(function (tr) {
        const cb = tr.querySelector('.c2d-check');
        if (cb && cb.checked) {
          const radio = tr.querySelector('input.c2-radio[data-score="' + lv + '"]');
          if (radio) { radio.checked = true; n++; }
        }
      });
      if (!n) msg('ยังไม่ได้ติ๊กเลือกแถว', 'danger');
    });
    document.querySelectorAll('#c2dForm .c2d-row').forEach(function (b) {
      b.addEventListener('click', function () { c2SaveScores_(c2CollectScores_(b.dataset.uid), b.dataset.uid); });
    });
    document.getElementById('c2dSaveAll').addEventListener('click', function () {
      c2SaveScores_(c2CollectScores_(null), null);
    });
  } catch (err) {
    box.innerHTML = '<div class="alert alert-danger">' + esc(err.message) + '</div>';
  }
}

async function renderComp2Overview() {
  layout('ภาพรวม องค์ประกอบที่ 2', '<div id="c2OverviewBox">กำลังโหลด…</div>');
  const box = document.getElementById('c2OverviewBox');
  try {
    const r = await api('comp2Overview', { year: c2OverviewState.year });
    const years = r.years || [];
    if (!c2OverviewState.year || !years.some(function (y) { return y.id === c2OverviewState.year; })) {
      c2OverviewState.year = r.year ? r.year.id : (years[0] ? years[0].id : 0);
    }
    const trs = (r.rows || []).map(function (row) {
      const s = row.summary || {};
      const scores = (row.scores || []).map(function (x) {
        return '<div class="small">' + esc(x.part_label) + ': ' + esc(x.score) +
          ' <span class="text-white-50">(' + esc(x.evaluator_name) + ')</span>' +
          (x.note ? ' <span class="text-warning">📝 ' + esc(x.note) + '</span>' : '') + '</div>';
      }).join('');
      return '<tr><td>' + esc(row.name) + '</td><td>' + esc(row.position || '-') + '</td>' +
        '<td>' + (s.part1 !== null && s.part1 !== undefined ? s.part1 : '—') + '</td>' +
        '<td>' + (s.part2 !== null && s.part2 !== undefined ? s.part2 + ' <small class="text-white-50">(' + s.count2 + ' คน)</small>' : '—') + '</td>' +
        '<td>' + (s.total !== null && s.total !== undefined ? s.total : '—') + '</td>' +
        '<td>' + (s.final !== null && s.final !== undefined ? '<strong>' + s.final + '</strong>' : '—') + '</td>' +
        '<td>' + scores + '</td></tr>';
    }).join('');
    box.innerHTML = '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 no-print">' +
      '<select class="form-select form-select-sm" id="c2oYear" style="width:auto">' + c2YearOptions_(years, c2OverviewState.year) + '</select>' +
      '<div class="d-flex gap-2"><button class="btn btn-sm btn-outline-light" id="c2oPrint">🖨️ พิมพ์</button>' +
      '<a class="btn btn-sm btn-outline-secondary" href="#/dashboard">← หน้าหลัก</a></div></div>' +
      '<div class="glass-card card"><div class="card-body p-3 table-responsive">' +
      '<table class="table table-sm table-striped table-dark mb-0 align-middle"><thead><tr>' +
      '<th>ชื่อ-สกุล</th><th>ตำแหน่ง</th><th>ตอน 1/6</th><th>ตอน 2/4</th><th>รวม</th><th>เทียบได้</th><th>ผู้ให้คะแนน</th>' +
      '</tr></thead><tbody>' + (trs || '<tr><td colspan="7" class="text-center text-white-50 py-4">— ไม่มีข้อมูล —</td></tr>') +
      '</tbody></table></div></div>' +
      '<p class="small text-white-50 mt-2">เทียบช่วง: 1–2→2, 3–4→4, 5–6→6, 7–8→8, 9–10→10 · ตอน 2 ของครู = ค่าเฉลี่ยผู้ประเมิน 2 คน</p>';
    document.getElementById('c2oYear').addEventListener('change', function () {
      c2OverviewState.year = parseInt(this.value, 10) || 0; renderComp2Overview();
    });
    document.getElementById('c2oPrint').addEventListener('click', function () { window.print(); });
  } catch (err) {
    box.innerHTML = '<div class="alert alert-danger">' + esc(err.message) + '</div>';
  }
}

function c2ResultCard_(c2) {
  if (!c2) return '';
  const s = c2.summary || {};
  if (!(s.count1 + s.count2)) return '';
  const rows = (c2.rows || []).map(function (x) {
    return '<tr><td>' + esc(x.part_label) + '</td><td><strong>' + esc(x.score) + '</strong></td>' +
      '<td>' + esc(x.evaluator_name) + '</td>' +
      '<td>' + (x.note ? esc(x.note) : '—') + '</td></tr>';
  }).join('');
  return '<div class="glass-card card mb-3"><div class="card-header bg-warning text-dark">' +
    '<strong>องค์ประกอบที่ 2: มีส่วนร่วมพัฒนาการศึกษา (10)</strong></div><div class="card-body p-3">' +
    '<div class="table-responsive"><table class="table table-sm table-striped table-dark mb-2 align-middle">' +
    '<thead><tr><th>ตอน</th><th>คะแนน</th><th>ผู้ประเมิน</th><th>หมายเหตุ</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<p class="mb-0">ตอนที่ 2 เฉลี่ย: <strong>' + (s.part2 !== null ? s.part2 : '—') + '</strong> · รวม: <strong>' +
    (s.total !== null ? s.total : '—') + '</strong> → เทียบได้ <strong>' + (s.final !== null ? s.final : '—') +
    '</strong> <small class="text-white-50">(1–2→2, 3–4→4, 5–6→6, 7–8→8, 9–10→10)</small></p>' +
    '</div></div>';
}

/* ---------- Phase 2D: องค์ประกอบที่ 3 ---------- */
const C3_GROUP_A = [1, 4, 6, 7, 8, 9, 10]; // สายชั้น
const C3_GROUP_B = [2, 3, 5];              // กลุ่มงาน
let c3AssignState = {
  year: 0, tab: 'p1', userId: 0, evaluator: '', items: [],
  filter: { grade: '', dept: '', ptype: '', standing: '' }
};
let c3DeskState = { year: 0, item: 10, search: '' };
let c3OverviewState = { year: 0 };

function c3EvaluatorOptions_(list, selected) {
  let out = '<option value="">-- เลือกผู้ประเมิน --</option>';
  list.forEach(function (ev) {
    const cats = ev.cats || [];
    const dual = cats.indexOf('รองสายชั้น') !== -1 && cats.indexOf('รองกลุ่มงาน') !== -1;
    const vals = dual
      ? [
          { value: ev.id + ':grade', label: ev.name + ' [รองสายชั้น: ' + (ev.grade_level || []).join(', ') + ']' },
          { value: ev.id + ':dept', label: ev.name + ' [รองกลุ่มงาน: ' + (ev.department || []).join(', ') + ']' }
        ]
      : [{ value: String(ev.id), label: ev.name + ' [' + (cats.join('/') || ev.role) + ']' }];
    vals.forEach(function (v) {
      out += '<option value="' + esc(v.value) + '"' + (v.value === selected ? ' selected' : '') +
        '>' + esc(v.label) + '</option>';
    });
  });
  return out;
}

function c3ProgressBadge_(pg) {
  if (!pg || !pg.items) return '<span class="badge text-bg-secondary">ยังไม่แต่งตั้ง</span>';
  if (pg.full) return '<span class="badge text-bg-success">ครบ 10/10 ข้อ</span>';
  return '<span class="badge text-bg-warning">' + pg.items + '/10 ข้อ</span>';
}

function c3ItemBoxes_(items, current) {
  const arr = current || [];
  return [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(function (n) {
    const checked = arr.indexOf(n) !== -1 ? ' checked' : '';
    return '<label class="form-check form-check-inline mb-0">' +
      '<input class="form-check-input c3a-item" type="checkbox" value="' + n + '"' + checked + '>' +
      '<span class="form-check-label small">ข้อ ' + n + '</span></label>';
  }).join('');
}

async function renderComp3Assign() {
  layout('แต่งตั้งผู้ประเมิน องค์ประกอบที่ 3', '<div id="c3AssignBox">กำลังโหลด…</div>');
  const box = document.getElementById('c3AssignBox');
  try {
    const r = await api('comp3Data');
    const years = r.years || [];
    const ee = r.evaluatees || [];
    const evs = r.evaluators || [];
    const cands = r.candidates || {};
    const asgs = r.assignments || [];
    const itemDefs = r.items || [];
    const cmap = {};
    evs.forEach(function (v) { cmap[v.id] = v.name; });
    const active = years.filter(function (y) { return y.is_active; })[0];
    if (!c3AssignState.year || !years.some(function (y) { return y.id === c3AssignState.year; })) {
      c3AssignState.year = active ? active.id : (years[0] ? years[0].id : 0);
    }
    if (!ee.some(function (p) { return p.id === c3AssignState.userId; })) c3AssignState.userId = 0;
    if (!evs.some(function (v) { return String(v.id) === String(c3AssignState.evaluator).split(':')[0]; })) {
      c3AssignState.evaluator = '';
    }
    c3AssignState.items = (c3AssignState.items || []).filter(function (n) { return n >= 1 && n <= 10; });

    let p1 = '';
    let p2 = '';
    if (c3AssignState.tab === 'p1') {
      const sel = ee.filter(function (p) { return p.id === c3AssignState.userId; })[0];
      let blocks = '<p class="small text-white-50 mb-3">เลือกครู/รองผอ. ทางด้านซ้าย แล้วเพิ่ม/ถอดผู้ประเมินรายข้อ (1–10) — ข้อ 10 และรองผอ. ได้ 1 คน, ข้ออื่นของครูได้ 2 คน</p>';
      if (sel) {
        const pg = (r.progress || {})[sel.id + '|' + c3AssignState.year];
        blocks += '<div class="mb-3">' + c3ProgressBadge_(pg) + '</div>';
        blocks += itemDefs.map(function (def) {
          const item = def.item;
          const list = asgs.filter(function (a) {
            return a.user_id === sel.id && a.fiscal_year_id === c3AssignState.year && a.item === item;
          });
          const limit = sel.role === 'deputy' ? 1 : (item === 10 ? 1 : 2);
          const current = list.length
            ? list.map(function (a) {
                return '<span class="badge text-bg-info me-1 mb-1">' + esc(cmap[a.evaluator_id] || ('#' + a.evaluator_id)) + '</span>' +
                  '<form class="c3a-del d-inline" data-id="' + a.id + '">' +
                    '<button class="btn btn-sm btn-outline-danger py-0 mb-1" type="submit">ถอด</button></form>';
              }).join('')
            : '<span class="text-white-50 small">ยังไม่มีผู้ประเมินข้อนี้</span>';
          const opts = '<option value="">-- เลือกผู้ประเมิน --</option>' +
            (((cands[String(sel.id)] || {})[item]) || []).map(function (o) {
              return '<option value="' + esc(o.value) + '">' + esc(o.label) + ' — ' + esc(o.reason || '') + '</option>';
            }).join('');
          return '<div class="border rounded p-2 mb-2">' +
            '<strong>' + esc(def.label) + '</strong> <small class="text-white-50">[' + esc(def.group_name) + ' · สูงสุด ' + limit + ' คน]</small>' +
            '<div class="mt-1 mb-2">' + current + '</div>' +
            (list.length >= limit
              ? '<p class="small text-white-50 mb-0">ครบจำนวนแล้ว — ถอดคนเดิมก่อนจึงเพิ่มคนใหม่ได้</p>'
              : '<form class="c3a-add d-flex gap-2" data-item="' + item + '">' +
                  '<select class="form-select form-select-sm" name="evaluator_id" required>' + opts + '</select>' +
                  '<button class="btn btn-sm btn-primary" type="submit">+ เพิ่ม</button></form>') +
            '</div>';
        }).join('');
      }
      p1 = '<div class="glass-card card mb-3"><div class="card-body p-3">' +
        '<form class="row g-2 align-items-end mb-3"><div class="col-md-8">' +
          '<label class="form-label small">ผู้รับการประเมิน</label>' +
          '<select class="form-select" id="c3aUser" required><option value="">-- เลือก --</option>' +
          ee.map(function (p) {
            return '<option value="' + p.id + '"' + (p.id === c3AssignState.userId ? ' selected' : '') + '>' +
              esc(p.name + ' (' + p.position + ')') + '</option>';
          }).join('') + '</select></div></form>' + blocks +
        '</div></div>';
    } else {
      const csel = evs.filter(function (v) { return String(v.id) === String(c3AssignState.evaluator).split(':')[0]; })[0];
      const items = c3AssignState.items.length ? c3AssignState.items : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
      const eligible = function (uid, item) {
        return (((cands[String(uid)] || {})[item]) || []).some(function (o) { return o.value === c3AssignState.evaluator; });
      };
      let body = '<p class="small text-white-50 mb-3">เลือกผู้ประเมิน + ติ๊กข้อ (1–10) ด้านล่าง แล้วติ๊กครูในตารางกด “⚡ ให้กับคนที่เลือก” (checkbox ไม่ได้ติ๊กไว้ล่วงหน้า)</p>';
      if (csel) {
        const rows = ee.filter(function (p) {
          return items.some(function (item) { return eligible(p.id, item); });
        }).map(function (p) {
          const assigned = function (item) {
            return asgs.filter(function (a) {
              return a.user_id === p.id && a.fiscal_year_id === c3AssignState.year && a.item === item;
            }).map(function (a) {
              return '<span class="badge ' + (a.evaluator_id === csel.id ? 'text-bg-success' : 'text-bg-secondary') + ' me-1">' +
                esc(cmap[a.evaluator_id] || ('#' + a.evaluator_id)) + '</span>';
            }).join('') || '<span class="text-white-50">—</span>';
          };
          const pg = (r.progress || {})[p.id + '|' + c3AssignState.year];
          return '<tr data-uid="' + p.id + '" data-name="' + esc(p.name.toLowerCase()) +
            '" data-grades="' + esc(JSON.stringify(p.grade_level || [])) +
            '" data-dept="' + esc(JSON.stringify(p.department || [])) +
            '" data-ptype="' + esc(p.personnel_type || '') +
            '" data-standing="' + esc(p.academic_standing || '') + '">' +
            '<td><input class="form-check-input c3a-check" type="checkbox"></td>' +
            '<td class="text-nowrap">' + esc(p.name) + '</td>' +
            '<td>' + c3ProgressBadge_(pg) + '</td>' +
            Array.from({ length: 10 }, function (_, i) { return i + 1; }).map(function (item) {
              return '<td>' + assigned(item) + '</td>';
            }).join('') +
            '<td><button type="button" class="btn btn-sm btn-primary c3a-one" data-uid="' + p.id + '">บันทึกข้อที่ติ๊ก</button></td>' +
            '</tr>';
        }).join('');
        body = '<div class="row g-2 align-items-end mb-2 p-2 rounded" style="background:rgba(255,255,255,.05)">' +
          '<div class="col-md-2"><label class="form-label small">สายชั้น</label><select class="form-select form-select-sm" id="c3aFGrade">' + filterOptions_(GRADES, c3AssignState.filter.grade) + '</select></div>' +
          '<div class="col-md-2"><label class="form-label small">กลุ่มสาระ</label><select class="form-select form-select-sm" id="c3aFDept">' + filterOptions_(SUBJECTS, c3AssignState.filter.dept) + '</select></div>' +
          '<div class="col-md-2"><label class="form-label small">ประเภท</label><select class="form-select form-select-sm" id="c3aFPtype">' + filterOptions_(PERSONNEL_TYPES, c3AssignState.filter.ptype) + '</select></div>' +
          '<div class="col-md-2"><label class="form-label small">วิทยฐานะ</label><select class="form-select form-select-sm" id="c3aFStanding">' + filterOptions_(STANDINGS, c3AssignState.filter.standing) + '</select></div>' +
          '<div class="col-md-4"><label class="form-label small mb-0">ข้อที่จะแต่งตั้ง (ติ๊กอย่างน้อย 1 ข้อ)</label>' +
            '<div>' + c3ItemBoxes_(itemDefs, c3AssignState.items) + '</div></div>' +
          '<div class="col-md-2"><span class="small text-white-50 d-block" id="c3aCount"></span>' +
            '<button type="button" class="btn btn-sm btn-warning" id="c3aBulkBtn">⚡ ให้กับคนที่เลือก</button>' +
            '<button type="button" class="btn btn-sm btn-outline-secondary" id="c3aSelAll">เลือกทั้งหมด</button>' +
            '<button type="button" class="btn btn-sm btn-outline-secondary" id="c3aSelNone">ยกเลิก</button></div>' +
        '</div>' +
        '<div class="table-responsive"><table class="table table-sm table-striped table-dark mb-0 align-middle" id="c3aTable">' +
          '<thead><tr><th></th><th>ผู้รับการประเมิน</th><th>สถานะ</th>' +
          Array.from({ length: 10 }, function (_, i) { return '<th>' + (i + 1) + '</th>'; }).join('') +
          '<th>เพิ่ม</th></tr></thead>' +
          '<tbody>' + (rows || '<tr><td colspan="14" class="text-center text-white-50 py-4">ไม่มีรายชื่อที่ผู้นี้มีสิทธิ์ประเมินข้อที่เลือก (ตรวจสังกัดในหน้าบุคลากร)</td></tr>') + '</tbody></table></div>' +
        '<p class="small text-white-50 mt-2">กลุ่ม A (สายชั้น): 1, 4, 6, 7, 8, 9, 10 · กลุ่ม B (กลุ่มงาน): 2, 3, 5 · ข้อ 10 ครู←รองผอ. (ไม่เช็กสายชั้น/กลุ่มงาน) · รองผอ. ทุกข้อ←ผอ.</p>';
      }
      p2 = '<div class="glass-card card mb-3"><div class="card-body p-3">' +
        '<label class="form-label small">ผู้ประเมิน</label>' +
        '<select class="form-select mb-3" id="c3aEval">' + c3EvaluatorOptions_(evs, c3AssignState.evaluator) + '</select>' +
        body + '</div></div>';
    }

    box.innerHTML = '<div class="glass-card card mb-3"><div class="card-body p-3 row g-2 align-items-end">' +
      '<div class="col-md-4"><label class="form-label small">ปีงบประมาณ</label>' +
      '<select class="form-select" id="c3aYear">' + c2YearOptions_(years, c3AssignState.year) + '</select></div></div></div>' +
      '<ul class="nav nav-tabs mb-3 no-print">' +
        '<li class="nav-item"><button class="nav-link ' + (c3AssignState.tab === 'p1' ? 'active' : '') + '" data-c3atab="p1" type="button">วิธีที่ 1: เลือกครู → เลือกผู้ประเมินรายข้อ</button></li>' +
        '<li class="nav-item"><button class="nav-link ' + (c3AssignState.tab === 'p2' ? 'active' : '') + '" data-c3atab="p2" type="button">วิธีที่ 2: เลือกผู้ประเมิน → เลือกครู/ข้อ</button></li>' +
      '</ul>' + p1 + p2;

    document.getElementById('c3aYear').addEventListener('change', function () {
      c3AssignState.year = parseInt(this.value, 10) || 0; renderComp3Assign();
    });
    box.querySelectorAll('[data-c3atab]').forEach(function (b) {
      b.addEventListener('click', function () { c3AssignState.tab = b.dataset.c3atab; renderComp3Assign(); });
    });
    if (c3AssignState.tab === 'p1') {
      const us = document.getElementById('c3aUser');
      if (us) us.addEventListener('change', function () {
        c3AssignState.userId = parseInt(this.value, 10) || 0; renderComp3Assign();
      });
      box.querySelectorAll('form.c3a-add').forEach(function (f) {
        f.addEventListener('submit', async function (e) {
          e.preventDefault();
          try {
            const out = await api('comp3AssignAdd', {
              fiscal_year_id: c3AssignState.year,
              user_id: c3AssignState.userId,
              item: f.dataset.item,
              evaluator_id: f.elements.evaluator_id.value
            });
            await renderComp3Assign();
            msg('แต่งตั้งข้อ ' + out.item + ' เรียบร้อย');
          } catch (err) { msg(err.message, 'danger'); }
        });
      });
      box.querySelectorAll('form.c3a-del').forEach(function (f) {
        f.addEventListener('submit', async function (e) {
          e.preventDefault();
          if (!confirm('ถอดผู้ประเมินคนนี้ออก?')) return;
          try {
            await api('comp3AssignDelete', { fiscal_year_id: c3AssignState.year, id: f.dataset.id });
            await renderComp3Assign();
            msg('ถอดผู้ประเมินเรียบร้อย');
          } catch (err) { msg(err.message, 'danger'); }
        });
      });
    } else {
      const es = document.getElementById('c3aEval');
      if (es) es.addEventListener('change', function () {
        c3AssignState.evaluator = this.value; renderComp3Assign();
      });
      box.querySelectorAll('.c3a-item').forEach(function (cb) {
        cb.addEventListener('change', function () {
          c3AssignState.items = Array.prototype.slice.call(document.querySelectorAll('.c3a-item:checked'))
            .map(function (x) { return parseInt(x.value, 10); });
          renderComp3Assign();
        });
      });
      const table = document.getElementById('c3aTable');
      if (table) {
        const visible = function () {
          return Array.prototype.slice.call(table.querySelectorAll('tbody tr[data-uid]'))
            .filter(function (tr) { return tr.style.display !== 'none'; });
        };
        const syncAll = function () {
          const rows = visible();
          let all = rows.length > 0;
          rows.forEach(function (tr) { if (!tr.querySelector('.c3a-check').checked) all = false; });
          const head = document.getElementById('c3aCheckAll');
          if (head) head.checked = all;
        };
        const apply = function () {
          const f = c3AssignState.filter;
          let n = 0;
          visible().forEach(function (tr) { tr.style.display = ''; });
          table.querySelectorAll('tbody tr[data-uid]').forEach(function (tr) {
            let grades = [], depts = [];
            try { grades = JSON.parse(tr.dataset.grades || '[]'); depts = JSON.parse(tr.dataset.dept || '[]'); } catch (e) {}
            const hit = (!f.grade || (f.grade === '__empty' ? grades.length === 0 : grades.indexOf(f.grade) !== -1)) &&
              (!f.dept || (f.dept === '__empty' ? depts.length === 0 : depts.indexOf(f.dept) !== -1)) &&
              (!f.ptype || (f.ptype === '__empty' ? tr.dataset.ptype === '' : tr.dataset.ptype === f.ptype)) &&
              (!f.standing || (f.standing === '__empty' ? tr.dataset.standing === '' : tr.dataset.standing === f.standing));
            tr.style.display = hit ? '' : 'none';
            if (hit) n++;
          });
          const cnt = document.getElementById('c3aCount');
          if (cnt) cnt.textContent = 'แสดง ' + n + ' คน';
          syncAll();
        };
        [['c3aFGrade', 'grade'], ['c3aFDept', 'dept'], ['c3aFPtype', 'ptype'], ['c3aFStanding', 'standing']].forEach(function (pair) {
          const el = document.getElementById(pair[0]);
          if (el) el.addEventListener('change', function () { c3AssignState.filter[pair[1]] = this.value; apply(); });
        });
        table.querySelectorAll('.c3a-check').forEach(function (cb) { cb.addEventListener('change', syncAll); });
        document.getElementById('c3aSelAll').addEventListener('click', function () {
          visible().forEach(function (tr) { tr.querySelector('.c3a-check').checked = true; }); syncAll();
        });
        document.getElementById('c3aSelNone').addEventListener('click', function () {
          visible().forEach(function (tr) { tr.querySelector('.c3a-check').checked = false; }); syncAll();
        });
        table.querySelectorAll('.c3a-one').forEach(function (b) {
          b.addEventListener('click', async function () {
            if (!c3AssignState.items.length) { msg('ติ๊กข้อที่ต้องการแต่งตั้งก่อน', 'danger'); return; }
            try {
              const out = await api('comp3AssignBulk', {
                fiscal_year_id: c3AssignState.year,
                evaluator_id: c3AssignState.evaluator,
                items: c3AssignState.items,
                user_ids: [b.dataset.uid]
              });
              await renderComp3Assign();
              msg('ตั้งแล้ว ' + out.saved + ' รายการ · ครบแล้ว ' + out.full + ' · ไม่มีสิทธิ์ ' + out.not_allowed);
            } catch (err) { msg(err.message, 'danger'); }
          });
        });
        document.getElementById('c3aBulkBtn').addEventListener('click', async function () {
          if (!c3AssignState.items.length) { msg('ติ๊กข้อที่ต้องการแต่งตั้งก่อน', 'danger'); return; }
          const ids = visible().filter(function (tr) { return tr.querySelector('.c3a-check').checked; })
            .map(function (tr) { return tr.dataset.uid; });
          if (!ids.length) { msg('ไม่มีรายชื่อที่ติ๊กเลือก', 'danger'); return; }
          if (!confirm('ให้เป็นผู้ประเมิน ' + c3AssignState.items.length + ' ข้อ ให้ ' + ids.length + ' คนที่เลือก?')) return;
          try {
            const out = await api('comp3AssignBulk', {
              fiscal_year_id: c3AssignState.year,
              evaluator_id: c3AssignState.evaluator,
              items: c3AssignState.items,
              user_ids: ids
            });
            await renderComp3Assign();
            msg('ตั้งแล้ว ' + out.saved + ' รายการ · ข้าม ' + out.skipped + ' · ชื่อซ้ำ ' + out.self +
              ' · ครบแล้ว ' + out.full + ' · ไม่มีสิทธิ์ ' + out.not_allowed);
          } catch (err) { msg(err.message, 'danger'); }
        });
        apply();
      }
    }
  } catch (err) {
    box.innerHTML = '<div class="alert alert-danger">' + esc(err.message) + '</div>';
  }
}

function c3CollectScores_(onlyUid) {
  const out = {};
  document.querySelectorAll('#c3dForm input.c3-radio:checked').forEach(function (el) {
    if (onlyUid && el.dataset.uid !== String(onlyUid)) return;
    if (!out[el.dataset.uid]) out[el.dataset.uid] = {};
    out[el.dataset.uid][el.dataset.item] = parseInt(el.dataset.score, 10);
  });
  return out;
}

async function c3SaveScores_(scores, rowOnly) {
  const keys = Object.keys(scores);
  if (!keys.length) { msg('ยังไม่ได้เลือกคะแนน', 'danger'); return; }
  const payload = { fiscal_year_id: c3DeskState.year, scores: scores };
  if (rowOnly) payload.row_only = rowOnly;
  try {
    const out = await api('comp3Save', payload);
    await renderComp3Desk();
    msg('บันทึก ' + out.saved + ' รายการเรียบร้อย' + (out.skipped ? ' · ข้าม ' + out.skipped + ' (' + out.reasons.join('; ') + ')' : ''));
  } catch (err) { msg(err.message, 'danger'); }
}

async function renderComp3Desk() {
  layout('ให้คะแนน องค์ประกอบที่ 3', '<div id="c3DeskBox">กำลังโหลด…</div>');
  const box = document.getElementById('c3DeskBox');
  try {
    const r = await api('comp3MyTasks', { year: c3DeskState.year });
    const years = r.years || [];
    if (!c3DeskState.year || !years.some(function (y) { return y.id === c3DeskState.year; })) {
      c3DeskState.year = r.year ? r.year.id : (years[0] ? years[0].id : 0);
    }
    const rubric = (r.rubric || []).slice().reverse(); // 4 → 1
    const rows = (r.rows || []).filter(function (row) {
      return !c3DeskState.search || row.name.toLowerCase().indexOf(c3DeskState.search.toLowerCase()) !== -1;
    });
    const trs = rows.map(function (row) {
      const radios = function (item) {
        if (!row.allowed[item]) {
          return '<span class="text-white-50 small" title="' + esc(row.reason[item] || '') + '">—</span>';
        }
        const current = row.my[item];
        return rubric.map(function (lv) {
          const id = 'c3_' + row.id + '_' + item + '_' + lv.level;
          return '<input type="radio" class="btn-check c3-radio" name="c3_' + row.id + '_' + item + '" id="' + id + '" ' +
            'data-uid="' + row.id + '" data-item="' + item + '" data-score="' + lv.level + '" value="' + lv.level + '"' +
            (Number(current) === lv.level ? ' checked' : '') +
            ' title="' + esc(lv.level + ' ' + lv.label) + '">' +
            '<label class="btn btn-outline-info btn-sm px-1 py-0" for="' + id + '">' + lv.level + '</label>';
        }).join('');
      };
      const sum = row.summary || {};
      return '<tr data-name="' + esc(row.name.toLowerCase()) + '">' +
        '<td><input class="form-check-input c3d-check" type="checkbox"></td>' +
        '<td class="text-nowrap">' + esc(row.name) + '<div class="small text-white-50">' + esc(row.position || '-') + '</div></td>' +
        '<td>' + (row.kind === 'deputy' ? '<span class="badge text-bg-warning">รองผอ.</span>' : '<span class="badge text-bg-info">ครู</span>') + '</td>' +
        Array.from({ length: 10 }, function (_, i) { return i + 1; }).map(function (item) {
          return '<td class="text-center"><div class="btn-group" role="group">' + radios(item) + '</div></td>';
        }).join('') +
        '<td class="text-nowrap">' + (sum.score10 !== null && sum.score10 !== undefined
          ? sum.items_done + '/10ข้อ → <strong>' + sum.score10 + '</strong>' : '—') + '</td>' +
        '<td><button type="button" class="btn btn-sm btn-outline-primary c3d-row" data-uid="' + row.id + '">บันทึก</button></td>' +
        '</tr>';
    }).join('');

    box.innerHTML = '<div class="glass-card card mb-3"><div class="card-body p-3 row g-2 align-items-end">' +
      '<div class="col-md-4"><label class="form-label small">ปีงบประมาณ</label>' +
      '<select class="form-select" id="c3dYear">' + c2YearOptions_(years, c3DeskState.year) + '</select></div>' +
      '<div class="col-md-4"><label class="form-label small">ค้นชื่อ</label>' +
      '<input class="form-control" id="c3dSearch" value="' + esc(c3DeskState.search) + '" placeholder="พิมพ์ชื่อ…"></div>' +
      '</div></div>' +
      '<div class="glass-card card mb-3"><div class="card-body p-3">' +
        '<p class="small text-white-50">สเกล 1–4: ' + rubric.map(function (lv) { return lv.level + ' ' + lv.label; }).join(' · ') +
        ' · ไม่มีช่องหมายเหตุ · สรุป = รวม ÷ (4 × จำนวนคะแนน) × 10</p>' +
        '<div class="d-flex flex-wrap gap-2 align-items-end mb-2">' +
          '<div><label class="form-label small mb-0">ข้อ</label>' +
          '<select class="form-select form-select-sm" id="c3dBulkItem">' +
            (r.items || []).map(function (d) { return '<option value="' + d.item + '"' + (d.item === c3DeskState.item ? ' selected' : '') + '>' + esc(d.label) + '</option>'; }).join('') +
          '</select></div>' +
          '<div><label class="form-label small mb-0">คะแนนที่ใส่ให้ที่ติ๊ก</label>' +
          '<select class="form-select form-select-sm" id="c3dBulkScore"><option value="">-- เลือกคะแนน --</option>' +
            rubric.map(function (lv) { return '<option value="' + lv.level + '">' + lv.level + ' (' + esc(lv.label) + ')</option>'; }).join('') +
          '</select></div>' +
          '<button type="button" class="btn btn-sm btn-warning" id="c3dBulkSet">⚡ ใส่ให้ที่เลือก</button>' +
          '<button type="button" class="btn btn-sm btn-outline-secondary" id="c3dSelAll">เลือกทั้งหมด</button>' +
          '<button type="button" class="btn btn-sm btn-outline-secondary" id="c3dSelNone">ยกเลิก</button>' +
        '</div>' +
        '<form id="c3dForm"><div class="table-responsive"><table class="table table-sm table-striped table-dark mb-0 align-middle">' +
          '<thead><tr><th></th><th>ผู้รับการประเมิน</th><th>ประเภท</th>' +
          Array.from({ length: 10 }, function (_, i) { return '<th>' + (i + 1) + '</th>'; }).join('') +
          '<th>สรุป /10</th><th></th></tr></thead>' +
          '<tbody>' + (trs || '<tr><td colspan="14" class="text-center text-white-50 py-4">ไม่มีรายชื่อที่ท่านได้รับแต่งตั้ง (ติดต่อ admin)</td></tr>') + '</tbody></table></div></form>' +
        '<div class="d-flex flex-wrap gap-2 mt-3">' +
          '<button type="button" class="btn btn-success" id="c3dSaveAll">💾 บันทึกทุกข้อที่เลือกคะแนน</button>' +
          '<a class="btn btn-outline-secondary" href="#/dashboard">← หน้าหลัก</a>' +
        '</div>' +
      '</div></div>';

    document.getElementById('c3dYear').addEventListener('change', function () {
      c3DeskState.year = parseInt(this.value, 10) || 0; renderComp3Desk();
    });
    document.getElementById('c3dSearch').addEventListener('change', function () {
      c3DeskState.search = this.value.trim(); renderComp3Desk();
    });
    const itemSel = document.getElementById('c3dBulkItem');
    if (itemSel) itemSel.addEventListener('change', function () {
      c3DeskState.item = parseInt(this.value, 10) || 10;
    });
    document.getElementById('c3dSelAll').addEventListener('click', function () {
      document.querySelectorAll('#c3dForm .c3d-check').forEach(function (cb) { cb.checked = true; });
    });
    document.getElementById('c3dSelNone').addEventListener('click', function () {
      document.querySelectorAll('#c3dForm .c3d-check').forEach(function (cb) { cb.checked = false; });
    });
    document.getElementById('c3dBulkSet').addEventListener('click', function () {
      const lv = document.getElementById('c3dBulkScore').value;
      const item = document.getElementById('c3dBulkItem').value;
      if (!lv) { msg('กรุณาเลือกคะแนนก่อน', 'danger'); return; }
      let n = 0;
      document.querySelectorAll('#c3dForm tbody tr').forEach(function (tr) {
        const cb = tr.querySelector('.c3d-check');
        if (cb && cb.checked) {
          const radio = tr.querySelector('input.c3-radio[data-item="' + item + '"][data-score="' + lv + '"]');
          if (radio) { radio.checked = true; n++; }
        }
      });
      if (!n) msg('ยังไม่ได้ติ๊กแถวที่อนุญาตให้ให้คะแนนข้อนี้', 'danger');
    });
    document.querySelectorAll('#c3dForm .c3d-row').forEach(function (b) {
      b.addEventListener('click', function () { c3SaveScores_(c3CollectScores_(b.dataset.uid), b.dataset.uid); });
    });
    document.getElementById('c3dSaveAll').addEventListener('click', function () {
      c3SaveScores_(c3CollectScores_(null), null);
    });
  } catch (err) {
    box.innerHTML = '<div class="alert alert-danger">' + esc(err.message) + '</div>';
  }
}

async function renderComp3Overview() {
  layout('ภาพรวม องค์ประกอบที่ 3', '<div id="c3OverviewBox">กำลังโหลด…</div>');
  const box = document.getElementById('c3OverviewBox');
  try {
    const r = await api('comp3Overview', { year: c3OverviewState.year });
    const years = r.years || [];
    if (!c3OverviewState.year || !years.some(function (y) { return y.id === c3OverviewState.year; })) {
      c3OverviewState.year = r.year ? r.year.id : (years[0] ? years[0].id : 0);
    }
    const trs = (r.rows || []).map(function (row) {
      const s = row.summary || {};
      const scores = (row.scores || []).map(function (x) {
        return '<div class="small">' + esc(x.item_label) + ': <strong>' + esc(x.score) + '</strong>' +
          ' <span class="text-white-50">(' + esc(x.evaluator_name) + ')</span></div>';
      }).join('');
      return '<tr><td>' + esc(row.name) + '</td><td>' + esc(row.position || '-') + '</td>' +
        '<td>' + (s.items_done !== undefined ? s.items_done + '/10' : '—') + '</td>' +
        '<td>' + (s.score10 !== null && s.score10 !== undefined ? '<strong>' + s.score10 + '</strong>' : '—') + '</td>' +
        '<td>' + scores + '</td></tr>';
    }).join('');
    box.innerHTML = '<div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3 no-print">' +
      '<select class="form-select form-select-sm" id="c3oYear" style="width:auto">' + c2YearOptions_(years, c3OverviewState.year) + '</select>' +
      '<div class="d-flex gap-2"><button class="btn btn-sm btn-outline-light" id="c3oPrint">🖨️ พิมพ์</button>' +
      '<a class="btn btn-sm btn-outline-secondary" href="#/dashboard">← หน้าหลัก</a></div></div>' +
      '<div class="glass-card card"><div class="card-body p-3 table-responsive">' +
      '<table class="table table-sm table-striped table-dark mb-0 align-middle"><thead><tr>' +
      '<th>ชื่อ-สกุล</th><th>ตำแหน่ง</th><th>ข้อที่ให้แล้ว</th><th>คะแนน /10</th><th>ผู้ให้คะแนน</th>' +
      '</tr></thead><tbody>' + (trs || '<tr><td colspan="5" class="text-center text-white-50 py-4">— ไม่มีข้อมูล —</td></tr>') +
      '</tbody></table></div></div>' +
      '<p class="small text-white-50 mt-2">คะแนน /10 = รวมคะแนน ÷ (4 × จำนวนคะแนนที่ให้) × 10 (ทศนิยม 2 ตำแหน่ง) · คำนวณแม้ยังไม่ครบ 10 ข้อ</p>';
    document.getElementById('c3oYear').addEventListener('change', function () {
      c3OverviewState.year = parseInt(this.value, 10) || 0; renderComp3Overview();
    });
    document.getElementById('c3oPrint').addEventListener('click', function () { window.print(); });
  } catch (err) {
    box.innerHTML = '<div class="alert alert-danger">' + esc(err.message) + '</div>';
  }
}

function c3ResultCard_(c3) {
  if (!c3) return '';
  const s = c3.summary || {};
  if (!s.count) return '';
  const rows = (c3.rows || []).map(function (x) {
    return '<tr><td>' + esc(x.item_label) + '</td><td><strong>' + esc(x.score) + '</strong></td>' +
      '<td>' + esc(x.evaluator_name) + '</td></tr>';
  }).join('');
  return '<div class="glass-card card mb-3"><div class="card-header bg-info text-dark">' +
    '<strong>องค์ประกอบที่ 3: จรรยาบรรณและวินัย (10)</strong></div><div class="card-body p-3">' +
    '<div class="table-responsive"><table class="table table-sm table-striped table-dark mb-2 align-middle">' +
    '<thead><tr><th>ข้อ</th><th>คะแนน</th><th>ผู้ประเมิน</th></tr></thead><tbody>' + rows + '</tbody></table></div>' +
    '<p class="mb-0">ให้แล้ว <strong>' + s.items_done + '/10</strong> ข้อ · รวม <strong>' + s.total + '</strong> ' +
    'จาก ' + s.count + ' คะแนน → <strong>' + s.score10 + ' / 10</strong></p>' +
    '</div></div>';
}

/* ---------- Phase 2E: รายงาน (read-only) ---------- */
const RP_PEOPLE_ROLES = ['teacher', 'deputy', 'director'];
const RP_THAI_MONTHS = ['', 'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม'];
const RP_THAI_DIGITS = ['๐', '๑', '๒', '๓', '๔', '๕', '๖', '๗', '๘', '๙'];
const RP_SEC = ['', '๑. ด้านการจัดการเรียนรู้', '๒. ด้านการส่งเสริมและสนับสนุนการจัดการเรียนรู้',
  '๓. ด้านการพัฒนาตนเองและพัฒนาวิชาชีพ'];
let rpState = { year: 0, round: 1, uid: 0, all: false, sig: true, tabs: {} };
let rpCache = null;
let rpLastPage = '';

function rpThNum(v) {
  return String(v === null || v === undefined ? '' : v).replace(/[0-9]/g, function (d) {
    return RP_THAI_DIGITS[Number(d)];
  });
}

function rpFmt(v, thai) {
  if (v === null || v === undefined || v === '') return '';
  let s = Number(v).toFixed(2).replace(/\.?0+$/, '');
  if (s === '' || s === '-') s = '0';
  return thai ? rpThNum(s) : s;
}

function rpDate(v, thai) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ''));
  if (!m) return null;
  const day = thai ? rpThNum(Number(m[3])) : String(Number(m[3]));
  const year = thai ? rpThNum(Number(m[1]) + 543) : String(Number(m[1]) + 543);
  return [day, RP_THAI_MONTHS[Number(m[2])] || '', year];
}

function rpDateFromDate(dt, thai) {
  const pad = function (n) { return String(n).padStart(2, '0'); };
  return rpDate(dt.getFullYear() + '-' + pad(dt.getMonth() + 1) + '-' + pad(dt.getDate()), thai);
}

function rpFill(v, min) {
  return '<span class="doc-inline-fill"' + (min ? ' style="min-width:' + min + 'px"' : '') + '>' +
    esc(v === null || v === undefined ? '' : v) + '</span>';
}

function rpLine(parts) {
  return '<div class="doc-line">' + parts.map(function (p) {
    return '<span>' + p[0] + '</span>' + p[1];
  }).join('') + '</div>';
}

function rpBox(on) { return '<span class="doc-cbx">' + (on ? '✓' : '') + '</span>'; }

function rpPeople(roles) {
  const list = (rpCache && rpCache.people) || [];
  return !roles ? list : list.filter(function (p) { return roles.indexOf(p.role) !== -1; });
}

/** รายงานสถานะแต่งตั้ง: ไม่นับ ผู้อำนวยการ และตำแหน่งที่ไม่ระบุ */
function rpAssignPeople_() {
  return rpPeople().filter(function (p) {
    const position = String(p.position || '').trim();
    return position && position !== 'ผู้อำนวยการ';
  });
}

function rpPageSize(kind) {
  let el = document.getElementById('report-page-size');
  if (!el) {
    el = document.createElement('style');
    el.id = 'report-page-size';
    document.head.appendChild(el);
  }
  el.textContent = kind === 'portrait'
    ? '@page { size: A4 portrait; margin: 15mm 16mm; }'
    : '@page { size: A4 landscape; margin: 10mm; }';
}

async function rpLoad() {
  if (rpCache) return rpCache;
  const payload = { round: rpState.round };
  if (rpState.year) payload.year = rpState.year;
  const r = await api('reportData', payload);
  rpCache = r;
  if (!rpState.year && r.year) rpState.year = r.year.id;
  return r;
}

function rpToolbar(opts) {
  opts = opts || {};
  const data = rpCache || {};
  const years = (data.years || []).map(function (y) {
    return '<option value="' + y.id + '"' + (rpState.year === y.id ? ' selected' : '') + '>' +
      esc(y.year_name) + (y.is_active ? ' (active)' : '') + '</option>';
  }).join('');
  let h = '<div class="glass-card card mb-3 no-print"><div class="card-body p-3">' +
    '<div class="row g-2 align-items-end">' +
      '<div class="col-md-2"><label class="form-label small mb-0">ปีงบประมาณ</label>' +
        '<select class="form-select form-select-sm" data-rp-year>' + years + '</select></div>';
  if (opts.round) {
    h += '<div class="col-md-2"><label class="form-label small mb-0">รอบ</label>' +
      '<select class="form-select form-select-sm" data-rp-round>' +
      '<option value="1"' + (rpState.round === 1 ? ' selected' : '') + '>รอบที่ 1</option>' +
      '<option value="2"' + (rpState.round === 2 ? ' selected' : '') + '>รอบที่ 2</option>' +
      '</select></div>';
  }
  if (opts.person) {
    const list = rpPeople(opts.roles || RP_PEOPLE_ROLES).map(function (p) {
      return '<option value="' + p.id + '"' + (rpState.uid === p.id ? ' selected' : '') + '>' +
        esc(p.name + ' (' + (p.position || '-') + ')') + '</option>';
    }).join('');
    h += '<div class="col-md-4"><label class="form-label small mb-0">ผู้รับการประเมิน</label>' +
      '<select class="form-select form-select-sm" data-rp-user><option value="">— เลือก —</option>' +
      list + '</select></div>';
  }
  h += '<div class="col d-flex flex-wrap gap-2 align-items-end">';
  if (opts.sig) {
    h += '<label class="form-check-label small mb-2"><input type="checkbox" class="form-check-input" data-rp-sig' +
      (rpState.sig ? ' checked' : '') + '> ' + esc(opts.sig) + '</label>';
  }
  if (opts.all) h += '<button class="btn btn-sm btn-warning" data-rp-all>พิมพ์ทั้งหมด</button>';
  if (rpState.all || rpState.uid) {
    h += '<button class="btn btn-sm btn-secondary" data-rp-back>← กลับภาพรวม</button>';
  }
  h += '<button class="btn btn-sm btn-outline-light" data-rp-print>🖨️ พิมพ์หน้านี้</button>';
  h += '</div></div></div></div>';
  return h;
}

function rpBindToolbar(rerender) {
  const year = document.querySelector('[data-rp-year]');
  if (year) year.addEventListener('change', function (e) {
    rpState.year = parseInt(e.target.value, 10) || 0;
    rpState.uid = 0; rpState.all = false; rpCache = null; rerender();
  });
  const round = document.querySelector('[data-rp-round]');
  if (round) round.addEventListener('change', function (e) {
    rpState.round = parseInt(e.target.value, 10) === 2 ? 2 : 1; rerender();
  });
  const person = document.querySelector('[data-rp-user]');
  if (person) person.addEventListener('change', function (e) {
    rpState.uid = parseInt(e.target.value, 10) || 0;
    rpState.all = false; rerender();
  });
  const sig = document.querySelector('[data-rp-sig]');
  if (sig) sig.addEventListener('change', function (e) { rpState.sig = !!e.target.checked; rerender(); });
  const all = document.querySelector('[data-rp-all]');
  if (all) all.addEventListener('click', function () { rpState.all = true; rpState.uid = 0; rerender(); });
  const back = document.querySelector('[data-rp-back]');
  if (back) back.addEventListener('click', function () { rpState.all = false; rpState.uid = 0; rerender(); });
  const print = document.querySelector('[data-rp-print]');
  if (print) print.addEventListener('click', function () { window.print(); });
}

function rpTabs(items, active) {
  let h = '<ul class="nav nav-tabs no-print mb-3">';
  items.forEach(function (it, i) {
    h += '<li class="nav-item"><button class="nav-link ' + (i === active ? 'active' : '') +
      '" data-rptab="' + i + '" type="button">' + esc(it.label) + '</button></li>';
  });
  return h + '</ul>';
}

function rpBindTabs(key) {
  document.querySelectorAll('[data-rptab]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      const i = parseInt(btn.dataset.rptab, 10) || 0;
      rpState.tabs[key] = i;
      document.querySelectorAll('[data-rptab]').forEach(function (b) {
        b.classList.toggle('active', b === btn);
      });
      document.querySelectorAll('[data-rppanel]').forEach(function (p) {
        p.classList.toggle('active', parseInt(p.dataset.rppanel, 10) === i);
      });
    });
  });
}

function rpStatCard(label, value, cls) {
  return '<div class="col-md-3"><div class="glass-card card shadow-sm ' + (cls || '') + '">' +
    '<div class="card-body text-center py-2"><small class="text-muted">' + esc(label) + '</small>' +
    '<div class="fs-5 fw-bold">' + esc(value) + '</div></div></div></div>';
}

function rpBar(a, b) {
  const pct = b ? Math.round(a / b * 100) : 0;
  const cls = pct === 100 ? 'bg-success' : (pct >= 50 ? 'bg-info' : 'bg-warning');
  return '<div class="progress" style="height:18px;min-width:120px"><div class="progress-bar ' + cls +
    '" style="width:' + pct + '%">' + pct + '%</div></div>';
}

/* ---- PA 3 ---- */
function rpPa3Sig(e, label, center) {
  const d = e ? rpDate(e.evaluated_at, false) : null;
  const name = e ? e.committee_name : '';
  const img = rpState.sig && e && e.signature_path
    ? '<img class="doc-sig" data-sig="' + esc(sigId(e.signature_path)) + '" alt="">'
    : '<div class="doc-space"></div>';
  return '<div' + (center ? ' class="doc-center"' : '') + '>' + img +
    '<div>(ลงชื่อ)' + '......................................' + esc(label) + '</div>' +
    '<div>(' + esc(name || '........................................') + ')</div>' +
    '<div>วันที่ ' + esc(d ? d[0] : '..') + ' เดือน ' + esc(d ? d[1] : '..........') +
      ' พ.ศ. ' + esc(d ? d[2] : '......') + '</div></div>';
}

function rpPa3Sheet(p, data, brk) {
  const isExec = ['ผู้อำนวยการ', 'รองผู้อำนวยการ'].indexOf(p.position) !== -1;
  const code = isExec ? 'PA 3/บส' : 'PA 3/ส';
  const evs = (p.evals || []).slice(0, 3);
  const wlFail = evs.length > 0 && evs.some(function (e) { return e.workload_pass !== 1; });
  const wlPass = evs.length > 0 && !wlFail;
  const allPass = evs.length > 0 && evs.every(function (e) {
    return e.workload_pass === 1 && e.score !== null && e.score >= 70;
  });
  const ds = rpDate(data.year.start_date, false) || ['', '', ''];
  const de = rpDate(data.year.end_date, false) || ['', '', ''];
  const school = data.settings.school_name || '';
  const aff = data.settings.affiliation || '';
  const c1 = function (i) { return evs[i] ? rpFmt(evs[i].part1_score) : ''; };
  const c2 = function (i) { return evs[i] ? rpFmt(evs[i].part2_score) : ''; };
  const ct = function (i) { return evs[i] ? rpFmt(evs[i].score) : ''; };
  const salary = p.salary_amount === null ? '' : rpFmt(p.salary_amount);
  const rank = p.salary_rank === 'ครูผู้ช่วย' ? p.salary_rank : String(p.salary_rank || '').replace(/^คศ\./, '');
  let h = '<div class="doc-sheet' + (brk ? ' doc-break' : '') + '">' +
    '<div class="doc-right">' + code + '</div>' +
    '<div class="doc-right"><span class="doc-box">สำหรับกรรมการประเมิน PA</span></div>' +
    '<p class="doc-center doc-b mb-0">แบบสรุปผลการประเมินการพัฒนางานตามข้อตกลง (PA)</p>';
  h += isExec
    ? '<p class="doc-center doc-b mb-0">สำหรับข้าราชการครูและบุคลากรทางการศึกษา</p>' +
      '<p class="doc-center doc-b mb-0">ตำแหน่งผู้บริหารสถานศึกษา (ทุกสังกัด)</p>'
    : '<p class="doc-center doc-b mb-0">สำหรับข้าราชการครูและบุคลากรทางการศึกษา ตำแหน่งครู</p>' +
      '<p class="doc-center doc-b mb-0">(ทุกสังกัด)</p>';
  h += '<p class="doc-center">ประจำปีงบประมาณ พ.ศ. ' + rpFill(data.year.year_name, 120) + '</p>' +
    '<p class="doc-center">(ระหว่างวันที่ ' + rpFill(ds[0], 32) + 'เดือน ' + rpFill(ds[1], 90) +
      'พ.ศ. ' + rpFill(ds[2], 48) + 'ถึงวันที่ ' + rpFill(de[0], 32) + 'เดือน ' + rpFill(de[1], 90) +
      'พ.ศ. ' + rpFill(de[2], 48) + ')</p>' +
    '<p class="doc-b mb-1">ข้อมูลผู้รับการประเมิน</p>';
  h += isExec
    ? rpLine([['ชื่อ', rpFill(p.first_name)], ['นามสกุล', rpFill(p.last_name)], ['ตำแหน่ง', rpFill(p.position)]]) +
      rpLine([['วิทยฐานะ', rpFill(p.academic_standing)], ['สถานศึกษา', rpFill(school)], ['สังกัด', rpFill(aff)]])
    : rpLine([['ชื่อ', rpFill(p.first_name)], ['นามสกุล', rpFill(p.last_name)],
        ['ตำแหน่งครู วิทยฐานะ', rpFill(p.academic_standing)]]) +
      rpLine([['สถานศึกษา', rpFill(school)], ['สังกัด', rpFill(aff)]]);
  h += rpLine([['รับเงินเดือนในอันดับ' + (p.salary_rank === 'ครูผู้ช่วย' ? '' : ' คศ.'), rpFill(rank)],
    ['อัตราเงินเดือน', rpFill(salary)], ['บาท', '']]) +
    '<p><span class="doc-b">ภาระงาน</span>' + rpBox(wlPass) + ' เป็นไปตามที่ ก.ค.ศ. กำหนด' +
      rpBox(wlFail) + ' ไม่เป็นไปตามที่ ก.ค.ศ. กำหนด</p>' +
    '<p class="doc-b mb-1">ผลการประเมิน</p>' +
    '<table class="doc-table"><tr><th style="width:34%">การประเมินข้อตกลง<br>ในการพัฒนางาน</th>' +
      '<th style="width:12%">คะแนนเต็ม</th><th style="width:11%">คนที่ 1</th>' +
      '<th style="width:11%">คนที่ 2</th><th style="width:11%">คนที่ 3</th><th>หมายเหตุ</th></tr>' +
      '<tr><td class="doc-left">ส่วนที่ 1 ข้อตกลงในการพัฒนางาน<br>ตามมาตรฐานตำแหน่ง</td><td>60</td>' +
      '<td>' + c1(0) + '</td><td>' + c1(1) + '</td><td>' + c1(2) + '</td>' +
      '<td rowspan="3" class="doc-f14">เกณฑ์ผ่านต้องได้คะแนน<br>จากกรรมการแต่ละคน<br>ไม่ต่ำกว่าร้อยละ 70</td></tr>' +
      '<tr><td class="doc-left">ส่วนที่ 2 ข้อตกลงในการพัฒนางาน<br>ที่เสนอเป็นประเด็นท้าทายในการพัฒนา<br>' +
      (isExec ? 'คุณภาพผู้เรียน ครู และสถานศึกษา' : 'ผลลัพธ์การเรียนรู้ของผู้เรียน') +
      '</td><td>40</td><td>' + c2(0) + '</td><td>' + c2(1) + '</td><td>' + c2(2) + '</td></tr>' +
      '<tr><td class="doc-b">รวม</td><td></td><td class="doc-b">' + ct(0) + '</td>' +
      '<td class="doc-b">' + ct(1) + '</td><td class="doc-b">' + ct(2) + '</td></tr></table>' +
    '<p><span class="doc-b">สรุปผลการประเมินทั้ง 2 ส่วน จากกรรมการ 3 คน</span>' +
      rpBox(evs.length > 0 && allPass) + ' ผ่านเกณฑ์' +
      rpBox(evs.length > 0 && !allPass) + ' ไม่ผ่านเกณฑ์</p>' +
    '<div class="doc-center mt-3">' + rpPa3Sig(evs[0], 'ประธานกรรมการผู้ประเมิน', true) + '</div>' +
    '<div class="row mt-3"><div class="col-6">' + rpPa3Sig(evs[1], 'กรรมการผู้ประเมิน', false) + '</div>' +
    '<div class="col-6">' + rpPa3Sig(evs[2], 'กรรมการผู้ประเมิน', false) + '</div></div></div>';
  return h;
}

async function renderPa3Report() {
  const data = await rpLoad();
  rpPageSize('portrait');
  const people = rpPeople(RP_PEOPLE_ROLES);
  let h = rpToolbar({ round: true, all: true, sig: 'พิมพ์ลายเซ็นกรรมการ' });
  if (rpState.uid || rpState.all) {
    const targets = people.filter(function (p) {
      return rpState.uid ? p.id === rpState.uid : p.evd >= 3;
    });
    if (!targets.length) {
      h += '<div class="alert alert-info">ไม่มีผู้ที่ประเมินครบ 3 คนตามเงื่อนไขนี้</div>';
    } else {
      targets.forEach(function (p, i) { h += rpPa3Sheet(p, data, i < targets.length - 1); });
    }
  } else {
    let stat = { total: people.length, full: 0, partial: 0, none: 0, tFull: 0, tPart: 0, eFull: 0, ePart: 0 };
    people.forEach(function (p) {
      const exec = ['ผู้อำนวยการ', 'รองผู้อำนวยการ'].indexOf(p.position) !== -1;
      if (p.evd >= 3) { stat.full++; stat[exec ? 'eFull' : 'tFull']++; }
      else if (p.evd > 0) { stat.partial++; stat[exec ? 'ePart' : 'tPart']++; }
      else stat.none++;
    });
    h += '<div class="row g-2 mb-3">' +
      rpStatCard('บุคลากรทั้งหมด (รอบ ' + rpState.round + ')', stat.total) +
      rpStatCard('ประเมินครบ 3 คน', stat.full, 'border-success') +
      rpStatCard('ประเมินบางส่วน (1–2)', stat.partial, 'border-warning') +
      rpStatCard('ยังไม่ประเมิน', stat.none, 'border-danger') + '</div>' +
      '<div class="row g-2 mb-3"><div class="col-md-6"><div class="glass-card card">' +
      '<div class="card-body text-center py-2"><small class="text-muted">สายครู (PA 3/ส): ครบ ' +
      stat.tFull + ' · บางส่วน ' + stat.tPart + '</small></div></div></div>' +
      '<div class="col-md-6"><div class="glass-card card"><div class="card-body text-center py-2">' +
      '<small class="text-muted">สายผู้บริหาร (PA 3/บส): ครบ ' + stat.eFull + ' · บางส่วน ' +
      stat.ePart + '</small></div></div></div></div>';
    const map = {};
    people.forEach(function (p) {
      const k = p.subject_group || '__empty';
      if (!map[k]) map[k] = [];
      map[k].push(p);
    });
    const order = (data.subjects || []).concat(['__empty']);
    Object.keys(map).forEach(function (k) { if (order.indexOf(k) === -1) order.push(k); });
    const groups = order.filter(function (k) { return map[k] && map[k].length; }).map(function (k) {
      return { key: k, label: k === '__empty' ? 'ไม่ระบุกลุ่ม' : k, people: map[k] };
    });
    groups.unshift({ key: 'all', label: 'ภาพรวม', people: people });
    h += rpTabs(groups, rpState.tabs.pa3 || 0);
    groups.forEach(function (g, gi) {
      let rows;
      if (gi === 0) {
        rows = '<p class="text-muted">ปีงบ ' + esc(data.year.year_name) + ' · รอบที่ ' + rpState.round +
          ' — เลือก tab กลุ่มสาระเพื่อดูรายคน หรือกดปุ่มพรีวิวเมื่อประเมินครบ 3 คนแล้ว</p>';
      } else {
        rows = '<div class="table-responsive"><table class="table table-sm table-striped table-dark mb-0 align-middle">' +
          '<thead><tr><th>ที่</th><th>ชื่อ-สกุล</th><th>ตำแหน่ง</th><th>แต่งตั้ง</th><th>ประเมินแล้ว</th>' +
          '<th>สถานะ</th><th class="no-print text-end">เอกสาร</th></tr></thead><tbody>';
        g.people.forEach(function (p, i) {
          const badge = p.evd >= 3 ? '<span class="badge bg-success">ครบ 3 คน</span>'
            : (p.evd > 0 ? '<span class="badge bg-warning text-dark">บางส่วน</span>'
              : '<span class="badge bg-secondary">ยังไม่ประเมิน</span>');
          const btn = p.evd >= 3
            ? '<button class="btn btn-sm btn-primary" data-rp-open="' + p.id + '">ดูตัวอย่าง PA 3</button>'
            : '<button class="btn btn-sm btn-outline-secondary" disabled title="' +
              esc(p.submission ? 'ประเมินแล้ว ' + p.evd + '/3 คน' : 'ยังไม่ส่ง PA') +
              '">ดูตัวอย่าง PA 3</button>';
          rows += '<tr><td>' + (i + 1) + '</td><td>' + esc(p.name) + '</td><td>' + esc(p.position || '-') +
            '</td><td>' + p.asg + '/3</td><td>' + p.evd + '/3</td><td>' + badge +
            '</td><td class="no-print text-end">' + btn + '</td></tr>';
        });
        rows += '</tbody></table></div>';
      }
      h += '<div class="report-tab-panel' + (gi === (rpState.tabs.pa3 || 0) ? ' active' : '') +
        '" data-rppanel="' + gi + '"><div class="glass-card card mb-3"><div class="card-body">' +
        rows + '</div></div></div>';
    });
  }
  layout('แบบสรุป PA 3/ส – PA 3/บส', h);
  rpBindToolbar(renderPa3Report);
  rpBindTabs('pa3');
  document.querySelectorAll('[data-rp-open]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      rpState.uid = parseInt(btn.dataset.rpOpen, 10) || 0;
      rpState.all = false; renderPa3Report();
    });
  });
  if (rpState.sig) await hydrateSignatures(app);
}

/* ---- SUM3 ---- */
function rpSum3Sheet(p, data, brk) {
  const s = p.sum3 || {};
  const lv = s.level || '';
  const name = data.director ? data.director.name : '';
  let h = '<div class="doc-sheet' + (brk ? ' doc-break' : '') + '">' +
    '<p class="doc-center doc-b mb-0">แบบประเมินผลการปฏิบัติงานของข้าราชการครูและบุคลากรทางการศึกษา</p>' +
    '<p class="doc-center doc-b mb-0">ตำแหน่ง..........วิทยฐานะ.....................</p>' +
    '<p class="doc-center doc-b doc-f18 mb-0">(ทุกสังกัด)</p>' +
    '<p class="doc-b mb-1">ส่วนที่ ๑ : ข้อมูลของผู้ขอรับการประเมิน</p>' +
    '<p class="mb-1">รอบการประเมิน</p>' +
    '<p class="mb-1">&nbsp;&nbsp;' + rpBox(rpState.round === 1) + ' ครั้งที่ ๑ ( ๑ ตุลาคม ......... - ๓๑ มีนาคม ......... )</p>' +
    '<p class="mb-1">&nbsp;&nbsp;' + rpBox(rpState.round === 2) + ' ครั้งที่ ๒ ( ๑ เมษายน ......... - ๓๐ กันยายน ......... )</p>' +
    rpLine([['ชื่อผู้รับการประเมิน', rpFill(p.name)]]) +
    rpLine([['ตำแหน่ง', rpFill('')], ['เงินเดือน', rpFill('')]]) +
    rpLine([['สถานศึกษา', rpFill('')], ['สังกัด', rpFill('')]]) +
    rpLine([['สอนระดับชั้น', rpFill('')], ['วิชา', rpFill('')]]) +
    rpLine([['ชั่วโมงการสอน', rpFill('', 80)], ['ชั่วโมง/สัปดาห์', '']]) +
    '<p class="mb-1">จำนวนวันลาในรอบการประเมิน ' + rpFill('', 80) + 'วัน ประกอบด้วย</p>' +
    '<p class="mb-1">๑) ลาป่วย จำนวน ..... ครั้ง ..... วัน&nbsp;&nbsp;&nbsp;&nbsp;๒) ลากิจ จำนวน ..... ครั้ง ..... วัน</p>' +
    '<p class="mb-1">๓) ลาอื่น ๆ (โปรดระบุ) .................... จำนวน ..... ครั้ง ..... วัน</p>' +
    rpLine([['ชื่อผู้ประเมิน', rpFill('')], ['ตำแหน่ง', rpFill('')]]) +
    '<p class="doc-b mb-1">คำชี้แจง</p>' +
    '<p class="doc-justify mb-1">แบบสรุปการประเมินผลการปฏิบัติงานงานนี้มี ๓ หน้า ประกอบด้วย</p>' +
    '<p class="doc-justify mb-0">&nbsp;ส่วนที่ ๑ : ข้อมูลของผู้รับการประเมิน เพื่อระบุรายละเอียดต่าง ๆ ที่เกี่ยวข้องกับตัวผู้รับการประเมิน</p>' +
    '<p class="doc-justify mb-0">&nbsp;ส่วนที่ ๒ : สรุปผลการประเมิน ใช้เพื่อกรอกค่าคะแนนการประเมินในองค์ประกอบที่ ๑ การประเมินประสิทธิภาพและประสิทธิผล การปฏิบัติงานตามมาตรฐานตำแหน่ง องค์ประกอบที่ ๒ การประเมินการมีส่วนร่วมในการพัฒนาการศึกษา และองค์ประกอบที่ ๓ การประเมิน การปฏิบัติตนในการรักษาวินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพ</p>' +
    '<p class="doc-justify mb-0">&nbsp;&nbsp;- สำหรับคะแนนองค์ประกอบที่ ๑ ให้นำมาจากแบบประเมินองค์ประกอบที่ ๑ โดยนำคะแนนจากระดับความสำเร็จในการพัฒนางาน ตามมาตรฐานตำแหน่ง และให้แนบท้ายแบบสรุปฉบับนี้</p>' +
    '<p class="doc-justify mb-0">&nbsp;&nbsp;- สำหรับคะแนนองค์ประกอบที่ ๒ ให้นำมาจากแบบประเมินองค์ประกอบที่ ๒ โดยนำคะแนนจากระดับความสำเร็จการมีส่วนร่วม ในการพัฒนาการศึกษา และให้แนบท้ายแบบสรุปฉบับนี้</p>' +
    '<p class="doc-justify mb-1">&nbsp;&nbsp;- สำหรับคะแนนองค์ประกอบที่ ๓ ให้นำมาจากแบบประเมินองค์ประกอบที่ ๓ โดยนำคะแนนจากการประเมินการปฏิบัติตน ในการรักษาวินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพ และให้แนบท้ายแบบสรุปฉบับนี้</p>' +
    '<p class="doc-justify mb-0">&nbsp;ส่วนที่๓ : ผลการประเมิน ผู้รับการประเมินลงนามรับรองการประเมินตนเอง และผู้บังคับบัญชาประเมินและลงความเห็นของการประเมิน</p>' +
    '<p class="doc-justify mb-1">&nbsp;ส่วนที่ ๔ : การรับทราบผลการประเมิน ผู้บังคับบัญชาแจ้งผลการประเมินและผู้รับการประเมินลงนามรับทราบผลการประเมิน</p>' +
    '<p class="doc-b mb-1">ส่วนที่ ๒ : สรุปผลการประเมิน</p>' +
    '<table class="doc-table"><tr><th>องค์ประกอบการประเมิน</th><th>คะแนนเต็ม</th>' +
      '<th>คะแนนประเมินตนเอง</th><th>คแนนประเมินของผู้บังคับบัญชา</th></tr>' +
      '<tr><td class="doc-left">องค์ประกอบที่ ๑ การประเมินประสิทธิภาพและประสิทธิผล</td><td>80</td><td></td>' +
      '<td>' + rpFmt(s.c1_80) + '</td></tr>' +
      '<tr><td class="doc-left">องค์ประกอบที่ ๒ การประเมินการมีส่วนร่วมในการพัฒนาการศึกษา</td><td>10</td><td></td>' +
      '<td>' + rpFmt(s.c2) + '</td></tr>' +
      '<tr><td class="doc-left">องค์ประกอบที่ ๓ การประเมินการปฏิบัติตนในการรักษาวินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพ</td>' +
      '<td>10</td><td></td><td>' + rpFmt(s.c3) + '</td></tr>' +
      '<tr><td class="doc-b">คะแนนรวม</td><td class="doc-b">100</td><td></td>' +
      '<td class="doc-b">' + rpFmt(s.total) + '</td></tr></table>' +
    '<p class="doc-b mb-1">ส่วนที่ ๓ : ผลการประเมิน</p>' +
    '<p class="doc-b mb-0">๓.๑ ผลการประเมินตนเอง</p>' +
    '<p class="mb-1">ข้าพเจ้าขอรับรองว่าได้ประเมินตนเองตรงตามความเป็นจริง</p>' +
    '<p class="mb-0">(ลงชื่อ)......................................... ผู้รับการประเมิน</p>' +
    '<p class="mb-0">&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;( ........................................ )</p>' +
    '<p class="mb-0">ตำแหน่ง....................................</p>' +
    '<p class="mb-1">วันที่ .....................................</p>' +
    '<p class="doc-b mb-0">๓.๒ ผลการประเมิน และความเห็นของผู้บังคับบัญชา</p>' +
    '<p class="doc-b mb-0">๓.๒.๑ ผลการประเมิน มี ๕ ระดับ ดังนี้</p>' +
    '<p class="mb-0">&nbsp;&nbsp;' + rpBox(lv === 'ดีเด่น') + ' ดีเด่น (ร้อยละ ๙๐.00 ขึ้นไป)</p>' +
    '<p class="mb-0">&nbsp;&nbsp;' + rpBox(lv === 'ดีมาก') + ' ดีมาก (ร้อยละ ๘๐.๐๐ - ๘9.99)</p>' +
    '<p class="mb-0">&nbsp;&nbsp;' + rpBox(lv === 'ดี') + ' ดี (ร้อยละ ๗๐.00 – ๗๙.๙๙)</p>' +
    '<p class="mb-0">&nbsp;&nbsp;' + rpBox(lv === 'พอใช้') + ' พอใช้ (ร้อยละ 50.00 – ๖๙.๙๙)</p>' +
    '<p class="mb-0">&nbsp;&nbsp;' + rpBox(lv === 'ปรับปรุง') + ' ปรับปรุง (ร้อยละ ๕๙.๙๙ ลงมา)</p>' +
    '<p class="doc-b mb-0">๓.๒.๒ ความเห็นของผู้บังคับบัญชา</p>' +
    '<p class="mb-0">……………………………………………………………………………………………………….</p>' +
    '<p class="mb-1">……………………………………………………………………………………………………….</p>' +
    '<p class="mb-0">(ลงชื่อ)................................ ผู้บังคับบัญชา</p>' +
    '<p class="mb-0">&nbsp;&nbsp;(' + esc(name || '......................................') + ')</p>';
  if (rpState.sig && data.director && data.director.signature_path) {
    h += '<p class="mb-0"><img class="doc-sig" data-sig="' + esc(sigId(data.director.signature_path)) + '" alt=""></p>';
  }
  h += '<p class="mb-0">ตำแหน่ง.........................................</p>' +
    '<p class="mb-1">วันที่...............................................</p>' +
    '<p class="doc-b mb-1">ส่วนที่ ๔ : การรับทราบผลการประเมิน</p>' +
    '<table class="doc-table"><tr><td>' +
      '<p class="mb-0">ผู้รับการประเมิน ☐ ได้รับทราบผลการประเมินและความเห็นของผู้บังคับบัญชาแล้ว</p>' +
      '<p class="mb-0">………………………………………</p>' +
      '<p class="mb-0">(...........................................)</p>' +
      '<p class="mb-0">ตำแหน่ง .............................................</p>' +
      '<p class="mb-0">วันที่ ....................................................</p>' +
    '</td></tr><tr><td>' +
      '<p class="mb-0">ผู้รับการประเมิน ได้แจ้งผลการประเมินและผู้รับการประเมินได้ลงนามรับทราบแล้ว</p>' +
      '<p class="mb-0">ผู้รับการประเมิน ได้แจ้งผลการประเมินเมื่อวันที่...........................................................แล้ว</p>' +
      '<p class="mb-0">แต่ผู้รับการประเมินไม่ลงนามรับทราบ</p>' +
      '<p class="mb-0">ลงชื่อ …………………………………………….</p>' +
      '<p class="mb-0">(...........................................)</p>' +
      '<p class="mb-0">ตำแหน่ง .............................................</p>' +
      '<p class="mb-0">วันที่ ....................................................</p>' +
      '<p class="mb-0">ลงชื่อ ……………………………………………. พยาน</p>' +
      '<p class="mb-0">(...........................................)</p>' +
      '<p class="mb-0">ตำแหน่ง .............................................</p>' +
      '<p class="mb-0">วันที่ ....................................................</p>' +
    '</td></tr></table></div>';
  return h;
}

async function renderSum3Report() {
  const data = await rpLoad();
  rpPageSize('portrait');
  const people = rpPeople(RP_PEOPLE_ROLES);
  let h = rpToolbar({ round: true, person: true, all: true, sig: 'พิมพ์ลายเซ็น ผอ.' });
  let targets = [];
  if (rpState.uid) targets = people.filter(function (p) { return p.id === rpState.uid; });
  else if (rpState.all) targets = people;
  else if (people.length) targets = [people[0]]; // พฤติกรรมเดิม: ไม่เลือก → พิมพ์คนแรก
  if (!targets.length) h += '<div class="alert alert-info">ยังไม่มีผู้รับการประเมินในปีงบนี้</div>';
  targets.forEach(function (p, i) { h += rpSum3Sheet(p, data, i < targets.length - 1); });
  layout('แบบประเมินผลการปฏิบัติงาน (SUM3)', h);
  rpBindToolbar(renderSum3Report);
  if (rpState.sig) await hydrateSignatures(app);
}

/* ---- สรุป 3 องค์ประกอบ (F3: จริง ๆ เป็น 4 หน้า) ---- */
function rpCriteriaRows(list, levels, thai) {
  let h = '', lastSec = '';
  list.forEach(function (c) {
    const sec = String(c.code || '').split('.')[0];
    if (sec !== lastSec) {
      lastSec = sec;
      h += '<tr><td colspan="12" class="doc-b">' + esc(RP_SEC[Number(sec)] || '') + '</td></tr>';
    }
    const lv = levels[c.code] === undefined ? null : Number(levels[c.code]);
    const pts = lv === null ? '' : rpFmt(lv / 4 * Number(c.max_points), thai);
    h += '<tr><td class="doc-left">' + esc(c.code + ' ' + c.title) + '</td>' +
      '<td class="doc-left doc-f14">' + esc((rpCache.criteria_details || {})[c.code] || '') + '</td>' +
      '<td></td><td></td><td></td><td></td><td></td>';
    for (let l = 1; l <= 4; l++) h += '<td>' + (lv === l ? '√' : '') + '</td>';
    h += '<td>' + pts + '</td><td></td></tr>';
  });
  return h;
}

function rpF3Sheets(p, data, brk) {
  const f3 = p.f3 || {};
  const track = f3.is_exec ? 'executive' : 'teacher';
  const crit1 = (data.criteria || []).filter(function (c) { return c.track === track && c.part === 1; });
  const crit2 = (data.criteria || []).filter(function (c) { return c.track === track && c.part === 2; });
  const stand = p.academic_standing || '';
  const posLine = f3.is_exec ? 'ตำแหน่งผู้บริหารสถานศึกษา' : 'ตำแหน่งครู';
  const school = data.settings.school_name || '';
  const aff = data.settings.affiliation || '';
  const rd = rpDate(data.year.start_date, true);
  const start = rd ? new Date(Number(data.year.start_date.slice(0, 4)),
    Number(data.year.start_date.slice(5, 7)) - 1, Number(data.year.start_date.slice(8, 10))) : null;
  let rs = null, re = null;
  if (start) {
    if (rpState.round === 1) {
      rs = rpDateFromDate(start, true);
      re = rpDateFromDate(new Date(start.getFullYear(), start.getMonth() + 6, start.getDate() - 1), true);
    } else {
      rs = rpDateFromDate(new Date(start.getFullYear(), start.getMonth() + 6, start.getDate()), true);
      re = rpDateFromDate(new Date(data.year.end_date.slice(0, 4),
        Number(data.year.end_date.slice(5, 7)) - 1, Number(data.year.end_date.slice(8, 10))), true);
    }
  }
  const dateText = rs ? ' ( ' + rs.join(' ') + ' - ' + re.join(' ') + ' )' : ' (..... - .....)';
  const rdText = 'รอบการประเมิน ครั้งที่ ' + rpThNum(rpState.round) + dateText;
  const head = '<p class="doc-center doc-b mb-0">' + esc(posLine) +
    (f3.is_exec ? '' : ' วิทยฐานะ' + (stand ? esc(stand) : '........................')) + '</p>' +
    '<p class="doc-center doc-b doc-f18 mb-0">(ทุกสังกัด)</p>' +
    rpLine([['ชื่อผู้รับการประเมิน', rpFill(p.first_name)], ['ตำแหน่ง', rpFill(p.position)], ['สังกัด', rpFill(aff)]]) +
    rpLine([['ชื่อผู้ประเมิน', rpFill(f3.chair_name || '')], ['ตำแหน่ง', rpFill('ประธานกรรมการ')], ['สังกัด', rpFill(aff)]]) +
    '<p class="mb-1">' + rdText + '</p>';
  const tail = '<p class="doc-center">*****************************************</p>';
  const sheets = [];

  // หน้า 1 — องค์ประกอบที่ 1
  let s1 = '<div class="doc-sheet' + (brk ? ' doc-break' : '') + '">' +
    '<p class="doc-center doc-b mb-0">แบบประเมินองค์ประกอบที่ ๑</p>' +
    '<p class="doc-center doc-b mb-0">การประเมินประสิทธิภาพและประสิทธิผลการปฏิบัติงานตามมาตรฐานตำแหน่ง</p>' +
    head +
    '<p class="doc-b mb-1">ตอนที่ ๑ : ระดับความสำเร็จในการพัฒนางานตามมาตรฐานตำแหน่ง (๖๐ คะแนน)</p>' +
    '<p class="doc-justify doc-f14 mb-1"><span class="doc-b">คำชี้แจง</span> การประเมินองค์ประกอบที่ ๑ ตอนที่ ๑ คะแนนรวม ๖๐ คะแนน มีด้วยกัน ๓ ด้าน ๑๕ ตัวชี้วัด ได้แก่ ด้านที่ ๑ ด้านการจัดการเรียนรู้ ๘ ตัวชี้วัด ด้านที่ ๒ ด้านการส่งเสริมและสนับสนุนการจัดการเรียนรู้ ๔ ตัวชี้วัด และด้านที่ ๓ ด้านการพัฒนาตนเองและพัฒนาวิชาชีพ ๓ ตัวชี้วัด โดยมีระดับการประเมินและเกณฑ์การให้คะแนน ดังนี้</p>' +
    '<p class="doc-b doc-f14 mb-0">เกณฑ์การให้คะแนน</p>' +
    '<p class="doc-f14 mb-1">ให้ผู้รับการประเมินประเมินตนเอง และให้ผู้บังคับบัญชาประเมิน โดยใช้เครื่องหมาย √ ในช่องระดับ และให้ใส่คะแนนในช่องคะแนน โดยกำหนดเกณฑ์การให้คะแนน ดังนี้</p>' +
    '<p class="doc-f14 mb-0">๑) ระดับ ๑ หมายถึง ปฏิบัติได้ต่ำกว่าระดับการปฏิบัติที่คาดหวังมาก คิดเป็น ๑ คะแนน</p>' +
    '<p class="doc-f14 mb-0">๒) ระดับ ๒ หมายถึง ปฏิบัติได้ต่ำกว่าระดับการปฏิบัติที่คาดหวัง คิดเป็น ๒ คะแนน</p>' +
    '<p class="doc-f14 mb-0">๓) ระดับ ๓ หมายถึง ปฏิบัติได้ตามระดับการปฏิบัติที่คาดหวัง คิดเป็น ๓ คะแนน</p>' +
    '<p class="doc-f14 mb-1">๔) ระดับ ๔ หมายถึง ปฏิบัติได้สูงกว่าระดับการปฏิบัติที่คาดหวัง คิดเป็น ๔ คะแนน</p>' +
    '<p class="doc-f14 mb-1">โดยให้นำคะแนนรวมมาเป็นคะแนนระดับความสำเร็จในการพัฒนางานตามมาตรฐานตำแหน่งที่มีฐานเป็นคะแนนเต็ม ๖๐ คะแนน</p>' +
    '<table class="doc-table"><tr><th rowspan="3" style="width:5%">การปฏิบัติงาน</th>' +
      '<th rowspan="3" style="width:26%">รายละเอียด</th><th colspan="5">ผลการประเมินตนเอง</th>' +
      '<th colspan="5">ผลการประเมินของผู้บังคับบัญชา</th><th rowspan="3" style="width:12%">ระดับคุณภาพ/เหตุผล</th></tr>' +
      '<tr><th colspan="4">ระดับ</th><th rowspan="2">คะแนน</th><th colspan="4">ระดับ</th><th rowspan="2">คะแนน</th></tr>' +
      '<tr><th>๑</th><th>๒</th><th>๓</th><th>๔</th><th>๑</th><th>๒</th><th>๓</th><th>๔</th></tr>' +
      rpCriteriaRows(crit1, f3.levels || {}, true) +
      '<tr><td colspan="2" class="doc-b">คะแนนรวม</td><td colspan="5"></td><td>' +
      rpFmt(f3.part1, true) + '</td><td colspan="4"></td><td></td></tr></table>' +
    '<p class="doc-b mb-1">ตอนที่ ๒ : ระดับความสำเร็จในการพัฒนางานที่เสนอเป็นประเด็นท้าทายในการพัฒนาผลลัพธ์การเรียนรู้ของผู้เรียน (๒๐ คะแนน)</p>' +
    '<p class="doc-justify doc-f14 mb-1"><span class="doc-b">คำชี้แจง</span> การประเมินองค์ประกอบที่ ๑ ตอนที่ ๒ คะแนนรวม ๒๐ คะแนน ซึ่งมีรายการประเมิน ๒ รายการ รายการละ ๑๐ คะแนน โดยมีระดับการประเมินและเกณฑ์การให้คะแนน ดังนี้</p>' +
    '<p class="doc-b doc-f14 mb-0">ระดับการประเมิน</p>' +
    '<p class="mb-1">ให้ผู้รับการประเมินประเมินตนเอง และให้ผู้บังคับบัญชาประเมิน โดยใช้เครื่องหมาย √ ในช่องคะแนน</p>' +
    '<p class="mb-0">๑) ระดับ ๑ หมายถึง ปฏิบัติได้ต่ำกว่าระดับการปฏิบัติที่คาดหวังมาก</p>' +
    '<p class="mb-0">๒) ระดับ ๒ หมายถึง ปฏิบัติได้ต่ำกว่าระดับการปฏิบัติที่คาดหวัง</p>' +
    '<p class="mb-0">๓) ระดับ ๓ หมายถึง ปฏิบัติได้ตามระดับการปฏิบัติที่คาดหวัง</p>' +
    '<p class="mb-1">๔) ระดับ ๔ หมายถึง ปฏิบัติได้สูงกว่าระดับการปฏิบัติที่คาดหวัง</p>' +
    '<p class="doc-b doc-f14 mb-0">เกณฑ์การให้คะแนน</p>' +
    '<p class="doc-f14 mb-1">๑) การประเมินตอนที่ ๒ กำหนดให้มีเกณฑ์การให้คะแนนระดับคุณภาพ ๔ ระดับ คือ ระดับ ๔ ระดับ ๓ ระดับ ๒ และระดับ ๑ ในแต่ละระดับคุณภาพกำหนดค่าคะแนน ดังนี้</p>' +
    '<table class="doc-table" style="width:70%"><tr><th>ระดับ</th><th>คะแนนเต็ม ๑๐</th><th>คะแนนเต็ม ๒๐</th></tr>' +
    '<tr><td>๔</td><td>๑๐.๐๐</td><td>๒๐.๐๐</td></tr><tr><td>๓</td><td>๗.๕๐</td><td>๑๕.๐๐</td></tr>' +
    '<tr><td>๒</td><td>๕.๐๐</td><td>๑๐.๐๐</td></tr><tr><td>๑</td><td>๒.๕๐</td><td>๕.๐๐</td></tr></table>' +
    '<p class="doc-f14 mb-1">๒) ให้นำคะแนนรวมแปลงเป็นคะแนนระดับความสำเร็จในการพัฒนางานที่เสนอเป็นประเด็นท้าทายในการพัฒนาผลลัพธ์การเรียนรู้ของผู้เรียนที่มีฐานเป็นคะแนนเต็ม ๒๐ คะแนน ดังนี้</p>' +
    '<table class="doc-table"><tr><th>รายการประเมิน</th><th colspan="5">ผลการประเมินตนเอง</th>' +
      '<th colspan="5">ผลการประเมินของผู้บังคับบัญชา</th><th>ระดับคุณภาพ/เหตุผล</th></tr>' +
      '<tr><th></th><th colspan="4">ระดับ</th><th>คะแนน</th><th colspan="4">ระดับ</th><th>คะแนน</th><th></th></tr>' +
      '<tr><th></th><th>๑</th><th>๒</th><th>๓</th><th>๔</th><th></th><th>๑</th><th>๒</th><th>๓</th><th>๔</th><th></th><th></th></tr>';
  crit2.forEach(function (c) {
    const lv = (f3.levels || {})[c.code] === undefined ? null : Number((f3.levels || {})[c.code]);
    const pts = lv === null ? '' : rpFmt(lv / 4 * Number(c.max_points), true);
    s1 += '<tr><td class="doc-left">' + esc(c.code + ' ' + c.title) + '</td>' +
      '<td></td><td></td><td></td><td></td><td></td>';
    for (let l = 1; l <= 4; l++) s1 += '<td>' + (lv === l ? '√' : '') + '</td>';
    s1 += '<td>' + pts + '</td><td></td></tr>';
  });
  s1 += '<tr><td class="doc-b">คะแนนรวม (ฐาน ๔๐)</td><td colspan="5"></td>' +
    '<td class="doc-b" colspan="5">' + rpFmt(f3.part2, true) + '</td><td></td></tr>' +
    '<tr><td class="doc-b">แปลงเป็นฐาน ๒๐</td><td colspan="5"></td>' +
    '<td class="doc-b" colspan="5">' + rpFmt(f3.part2 === null ? null : Number(f3.part2) / 2, true) + '</td><td></td></tr></table>' +
    '<p class="doc-b mb-1">สรุปคะแนนรวมแบบประเมินองค์ประกอบที่ ๑</p>' +
    '<p class="doc-b mb-1">การประเมินประสิทธิภาพและประสิทธิผลการปฏิบัติงานตามมาตรฐานตำแหน่ง</p>' +
    '<table class="doc-table"><tr><th>รายการประเมิน</th><th>คะแนนเต็ม</th>' +
      '<th>คะแนนประเมินตนเอง</th><th>คะแนนประเมินของผู้บังคับบัญชา</th></tr>' +
      '<tr><td class="doc-left">ตอนที่ ๑ ระดับความสำเร็จในการพัฒนางานตามมาตรฐานตำแหน่ง</td><td>๖๐</td><td></td>' +
      '<td>' + rpFmt(f3.part1, true) + '</td></tr>' +
      '<tr><td class="doc-left">ตอนที่ ๒ ระดับความสำเร็จในการพัฒนางานที่เสนอเป็นประเด็นท้าทายฯ</td><td>๒๐</td><td></td>' +
      '<td>' + rpFmt(f3.part2 === null ? null : Number(f3.part2) / 2, true) + '</td></tr>' +
      '<tr><td class="doc-b">คะแนนรวม</td><td class="doc-b">๘๐</td><td></td><td class="doc-b">' +
      rpFmt(f3.c1_80, true) + '</td></tr></table>' + tail + '</div>';
  sheets.push(s1);

  // หน้า 2 — องค์ประกอบที่ 2
  const c2 = p.c2 || {};
  sheets.push('<div class="doc-sheet doc-break">' +
    '<p class="doc-center doc-b mb-0">แบบประเมินองค์ประกอบที่ ๒</p>' +
    '<p class="doc-center doc-b mb-0">การประเมินการมีส่วนร่วมในการพัฒนาการศึกษา</p>' + head +
    '<p class="doc-b mb-1">ระดับความสำเร็จการมีส่วนร่วมในการพัฒนาการศึกษา (๑๐ คะแนน)</p>' +
    '<p class="doc-justify doc-f14 mb-1"><span class="doc-b">คำชี้แจง</span> การประเมินระดับความสำเร็จการมีส่วนร่วมในการพัฒนาการศึกษา คะแนนรวม ๑๐ คะแนน โดยพิจารณาจากปริมาณงานที่ได้รับมอบหมายจากผู้บังคับบัญชาแล้วเสร็จ โดยมีระดับการประเมินและเกณฑ์การให้คะแนน ดังนี้</p>' +
    '<p class="doc-b doc-f14 mb-0">ระดับการประเมิน</p>' +
    '<p class="doc-f14 mb-0">ระดับ ๑ หมายถึง ปฏิบัติงานที่ผู้บังคับบัญชามอบหมายแล้วเสร็จ ร้อยละ ๑๙.๙๙ ลงมา</p>' +
    '<p class="doc-f14 mb-0">ระดับ ๒ หมายถึง ปฏิบัติงานที่ผู้บังคับบัญชามอบหมายแล้วเสร็จ ร้อยละ ๒๐.๐๐ - ๓๙.๙๙</p>' +
    '<p class="doc-f14 mb-0">ระดับ ๓ หมายถึง ปฏิบัติงานที่ผู้บังคับบัญชามอบหมายแล้วเสร็จ ร้อยละ ๔๐.๐๐ - ๕๙.๙๙</p>' +
    '<p class="doc-f14 mb-0">ระดับ ๔ หมายถึง ปฏิบัติงานที่ผู้บังคับบัญชามอบหมายแล้วเสร็จ ร้อยละ ๖๐.๐๐ - ๗๙.๙๙</p>' +
    '<p class="doc-f14 mb-1">ระดับ ๕ หมายถึง ปฏิบัติงานที่ผู้บังคับบัญชามอบหมายแล้วเสร็จ ร้อยละ ๘๐.๐๐ ขึ้นไป</p>' +
    '<p class="doc-b doc-f14 mb-0">เกณฑ์การให้คะแนน</p>' +
    '<p class="doc-f14 mb-1">ให้นำคะแนนรวมแปลงเป็นคะแนนประเมินการมีส่วนร่วมในการพัฒนาการศึกษาที่มีฐานเป็นคะแนนเต็ม ๑๐ คะแนน โดยกำหนดเกณฑ์การให้คะแนน ดังนี้</p>' +
    '<table class="doc-table"><tr><th>รายการประเมิน</th><th>ผลการประเมินตนเอง</th>' +
      '<th>ผลการประเมินของผู้บังคับบัญชา</th></tr>' +
      '<tr><td class="doc-left">ตอนที่ ๑ (เต็ม ๖)</td><td></td><td>' + rpFmt(c2.part1, true) + '</td></tr>' +
      '<tr><td class="doc-left">ตอนที่ ๒ (เต็ม ๔)</td><td></td><td>' + rpFmt(c2.part2, true) + '</td></tr>' +
      '<tr><td class="doc-b">คะแนนรวม (เต็ม ๑๐)</td><td></td><td class="doc-b">' +
      rpFmt(c2.final, true) + '</td></tr></table>' + tail + '</div>');

  // หน้า 3 — องค์ประกอบที่ 3
  const c3 = p.c3 || {};
  let s3 = '<div class="doc-sheet doc-break">' +
    '<p class="doc-center doc-b mb-0">แบบประเมินองค์ประกอบที่ ๓</p>' +
    '<p class="doc-center doc-b doc-f12">การประเมินการปฏิบัติตนในการรักษาวินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพ</p>' +
    '<p class="doc-center doc-b mb-0">' + esc(posLine) + ' วิทยฐานะ' +
      (stand ? esc(stand) : '........................') + '</p>' + head +
    '<p class="doc-b mb-1">การประเมินการปฏิบัติตนในการรักษาวินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพ (๑๐ คะแนน)</p>' +
    '<p class="doc-justify doc-f14 mb-1"><span class="doc-b">คำชี้แจง</span> การประเมินการปฏิบัติตนในการรักษาวินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพ มีรายการประเมิน ๑๐ รายการ โดยพิจารณาจากพฤติกรรมในการปฏิบัติตนในการรักษาวินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพ โดยมีเกณฑ์การให้คะแนน ดังนี้</p>' +
    '<p class="doc-f14 mb-0">๑) คะแนน ๑ หมายถึง ปฏิบัติได้ต่ำกว่าระดับที่คาดหวังมาก</p>' +
    '<p class="doc-f14 mb-0">๒) คะแนน ๒ หมายถึง ปฏิบัติได้ต่ำกว่าระดับที่คาดหวัง</p>' +
    '<p class="doc-f14 mb-0">๓) คะแนน ๓ หมายถึง ปฏิบัติได้ตามระดับที่คาดหวัง</p>' +
    '<p class="doc-f14 mb-1">๔) คะแนน ๔ หมายถึง ปฏิบัติได้สูงกว่าระดับที่คาดหวัง</p>' +
    '<p class="doc-f14 mb-1">โดยให้นำคะแนนรวมแปลงเป็นคะแนนประเมินการปฏิบัติตนในการรักษาวินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพที่มีฐานเป็นคะแนนเต็ม ๑๐ คะแนน โดยกำหนดเกณฑ์การให้คะแนน ดังนี้</p>' +
    '<table class="doc-table"><tr><th style="width:5%">ที่</th><th>รายการประเมิน</th>' +
      '<th>ผลการประเมินตนเอง<br>(คะแนน)</th><th>ผลการประเมินของผู้บังคับบัญชา<br>(คะแนน)</th></tr>';
  const ticks = c3.first_by_item || {};
  for (let it = 1; it <= 10; it++) {
    s3 += '<tr><td>' + rpThNum(it) + '</td>' +
      '<td class="doc-left doc-f14">' + esc((data.c3_items || [])[it - 1] || '') + '</td><td></td>' +
      '<td class="doc-b">' + rpFmt(ticks[it], true) + '</td></tr>';
  }
  s3 += '<tr><td colspan="2" class="doc-b">คะแนนรวม (ฐานเต็มตามจำนวนที่ให้)</td><td></td>' +
    '<td class="doc-b">' + rpFmt(c3.total, true) + '</td></tr>' +
    '<tr><td colspan="2" class="doc-b">แปลงเป็นฐาน ๑๐</td><td></td><td class="doc-b">' +
    rpFmt(c3.score10, true) + '</td></tr></table>' + tail + '</div>';
  sheets.push(s3);

  // หน้า 4 — สรุปรวม
  sheets.push('<div class="doc-sheet' + (brk ? ' doc-break' : '') + '">' +
    '<p class="doc-center doc-b mb-0">สรุปคะแนนรวมแบบประเมินทั้ง ๓ องค์ประกอบ</p>' +
    '<p class="doc-center doc-b mb-0">' + esc(posLine) + ' วิทยฐานะ' +
      (stand ? esc(stand) : '........................') + '</p>' +
    '<p class="doc-center doc-b doc-f18 mb-0">(ทุกสังกัด)</p>' +
    rpLine([['ชื่อผู้รับการประเมิน', rpFill(p.first_name)], ['ตำแหน่ง', rpFill(p.position)], ['สังกัด', rpFill(aff)]]) +
    '<p class="mb-1">ประจำปีงบประมาณ พ.ศ. ' + rpFill(data.year.year_name, 120) +
      ' รอบการประเมิน ครั้งที่ ' + rpThNum(rpState.round) + '</p>' +
    '<table class="doc-table"><tr><th>รายการประเมิน</th><th>คะแนนเต็ม</th>' +
      '<th>คะแนนที่ได้ (ร้อยละ)</th><th>ระดับ</th></tr>' +
      '<tr><td class="doc-left">องค์ประกอบที่ ๑ (เทียบ ๑๐๐ → ๘๐)</td><td>๘๐</td><td>' +
      rpFmt(f3.c1_80, true) + '</td><td></td></tr>' +
      '<tr><td class="doc-left">องค์ประกอบที่ ๒</td><td>๑๐</td><td>' + rpFmt(f3.c2, true) + '</td><td></td></tr>' +
      '<tr><td class="doc-left">องค์ประกอบที่ ๓</td><td>๑๐</td><td>' + rpFmt(f3.c3, true) + '</td><td></td></tr>' +
      '<tr><td class="doc-b">รวมทั้ง ๓ องค์ประกอบ</td><td class="doc-b">๑๐๐</td><td class="doc-b">' +
      rpFmt(f3.total, true) + '</td><td class="doc-b">' + esc(f3.level || '') + '</td></tr></table>' +
    '<p class="mb-1">ระดับผลการประเมิน ๕ ระดับ : ดีเด่น (ร้อยละ ๙๐ ขึ้นไป) · ดีมาก (ร้อยละ ๘๐ – ๘๙.๙๙) · ' +
      'ดี (ร้อยละ ๗๐ – ๗๙.๙๙) · พอใช้ (ร้อยละ ๕๐ – ๖๙.๙๙) · ปรับปรุง (ต่ำกว่าร้อยละ ๕๐)</p>' + tail + '</div>');
  return sheets.join('');
}

async function renderSummary3Report() {
  const data = await rpLoad();
  rpPageSize('portrait');
  const people = rpPeople(RP_PEOPLE_ROLES);
  let h = rpToolbar({ round: true, person: true, all: true });
  let targets = [];
  if (rpState.uid) targets = people.filter(function (p) { return p.id === rpState.uid; });
  else if (rpState.all) targets = people;
  if (!targets.length) {
    h += '<div class="alert alert-info">กรุณาเลือกผู้รับการประเมิน หรือกด “พิมพ์ทั้งหมด”</div>';
  } else {
    targets.forEach(function (p, pi) { h += rpF3Sheets(p, data, pi < targets.length - 1); });
  }
  layout('สรุปคะแนน 3 องค์ประกอบ', h);
  rpBindToolbar(renderSummary3Report);
}

/* ---- เลื่อนขั้น / เลื่อนเงินเดือน ---- */
async function renderPromotionReport() {
  const data = await rpLoad();
  rpPageSize('landscape');
  let rows = rpPeople(RP_PEOPLE_ROLES).map(function (p) {
    return { p: p, v: p.promotion || {} };
  });
  const rank = { 'ดีเด่น': 0, 'ดีมาก': 1, 'ดี': 2, 'พอใช้': 3, 'ปรับปรุง': 4, 'ยังไม่ครบ': 99 };
  rows.sort(function (a, b) {
    const oa = rank[a.v.level] === undefined ? 99 : rank[a.v.level];
    const ob = rank[b.v.level] === undefined ? 99 : rank[b.v.level];
    if (oa !== ob) return oa - ob;
    return (b.v.total === null || b.v.total === undefined ? -1 : b.v.total) -
      (a.v.total === null || a.v.total === undefined ? -1 : a.v.total);
  });
  let h = rpToolbar({}) +
    '<p class="small text-muted">สูตรราชการ: รวม 100 = องค์ 1 (PA เฉลี่ยรอบ 1–2 เทียบ 100→<strong>80</strong>) + องค์ 2 (<strong>10</strong>) + องค์ 3 (<strong>10</strong>) · ' +
    'ระดับ: ดีเด่น ≥90 · ดีมาก 80–89.99 · ดี 70–79.99 · พอใช้ 50–69.99 · ต่ำกว่า = ปรับปรุง (ต้องครบ 3 องค์ประกอบจึงตัดสิน)</p>' +
    '<div class="glass-card card screen-only-print-hide mb-3"><div class="table-responsive">' +
    '<table class="table table-sm table-striped table-dark mb-0 align-middle"><thead><tr>' +
    '<th>ที่</th><th>ชื่อ-สกุล</th><th>ตำแหน่ง</th><th>PA R1</th><th>PA R2</th><th>PA เฉลี่ย/100</th>' +
    '<th>องค์ 1/80</th><th>องค์ 2/10</th><th>องค์ 3/10</th><th>รวม/100</th><th>ระดับ</th></tr></thead><tbody>';
  rows.forEach(function (r, i) {
    const v = r.v;
    const badge = { 'ดีเด่น': 'bg-success', 'ดีมาก': 'bg-primary', 'ดี': 'bg-info text-dark',
      'พอใช้': 'bg-warning text-dark', 'ปรับปรุง': 'bg-danger' }[v.level] || 'bg-secondary';
    h += '<tr><td>' + (i + 1) + '</td><td>' + esc(r.p.name) + '</td><td>' + esc(r.p.position || '-') + '</td>' +
      '<td>' + rpFmt(v.r1) + '</td><td>' + rpFmt(v.r2) + '</td><td>' + rpFmt(v.c1) + '</td>' +
      '<td><strong>' + rpFmt(v.c1_80) + '</strong></td><td>' + rpFmt(v.c2) + '</td><td>' + rpFmt(v.c3) + '</td>' +
      '<td><strong>' + rpFmt(v.total) + '</strong></td><td><span class="badge ' + badge + '">' +
      esc(v.level) + '</span></td></tr>';
  });
  h += '</tbody></table></div></div>' +
    '<div class="print-only"><h5 class="doc-center">สรุปผลการประเมินเพื่อเลื่อนเงินเดือน ปีงบ ' +
    esc(data.year.year_name) + '</h5>' +
    '<table class="table table-sm table-bordered"><thead><tr><th>ที่</th><th>ชื่อ-สกุล</th><th>ตำแหน่ง</th>' +
    '<th>องค์ 1/80</th><th>องค์ 2/10</th><th>องค์ 3/10</th><th>รวม/100</th><th>ระดับ</th>' +
    '<th>ลงชื่อรับทราบ</th></tr></thead><tbody>';
  rows.forEach(function (r, i) {
    const v = r.v;
    h += '<tr><td>' + (i + 1) + '</td><td>' + esc(r.p.name) + '</td><td>' + esc(r.p.position || '-') + '</td>' +
      '<td>' + rpFmt(v.c1_80) + '</td><td>' + rpFmt(v.c2) + '</td><td>' + rpFmt(v.c3) + '</td>' +
      '<td>' + rpFmt(v.total) + '</td><td>' + esc(v.level) + '</td><td></td></tr>';
  });
  h += '</tbody></table></div>';
  layout('สรุปผลการประเมินเพื่อเลื่อนเงินเดือน', h);
  rpBindToolbar(renderPromotionReport);
}

/* ---- สถานะการแต่งตั้งกรรมการ ---- */
function rpAssignSection(title, keys, list, keyOf) {
  const data = {};
  keys.forEach(function (k) { data[k] = { total: 0, full: 0, missing: [] }; });
  list.forEach(function (p) {
    let ks = keyOf(p);
    if (!Array.isArray(ks)) ks = [ks];
    if (!ks.length) ks = ['__empty'];
    const uniq = ks.filter(function (k, i) { return ks.indexOf(k) === i; });
    uniq.forEach(function (k) {
      if (!data[k]) return;
      data[k].total++;
      if (p.asg >= 3) data[k].full++;
      else data[k].missing.push(p.name + ' (' + p.asg + '/3)');
    });
  });
  let h = '<div class="glass-card card mb-3"><div class="card-header"><strong>' + esc(title) + '</strong></div>' +
    '<div class="table-responsive"><table class="table table-sm table-striped table-dark mb-0 align-middle">' +
    '<thead><tr><th>กลุ่ม</th><th class="text-end">ทั้งหมด</th><th class="text-end">ครบ 3 คน</th>' +
    '<th class="text-end">ยังไม่ครบ</th><th style="min-width:160px">% ครบ</th></tr></thead><tbody>';
  keys.forEach(function (k) {
    const v = data[k];
    if (!v.total) return;
    const miss = v.total - v.full;
    h += '<tr><td>' + (k === '__empty' ? '<span class="text-muted">— ไม่ระบุ —</span>' : esc(k)) +
      '</td><td class="text-end">' + v.total + '</td><td class="text-end text-success">' + v.full + '</td>' +
      '<td class="text-end' + (miss ? ' text-danger fw-bold' : '') + '">' + miss + '</td>' +
      '<td>' + rpBar(v.full, v.total) + '</td></tr>';
    if (miss && v.missing.length) {
      h += '<tr><td></td><td colspan="4" class="small text-muted">ค้าง: ' +
        esc(v.missing.join(' · ')) + '</td></tr>';
    }
  });
  return h + '</tbody></table></div></div>';
}

async function renderAssignReport() {
  const data = await rpLoad();
  rpPageSize('landscape');
  const people = rpAssignPeople_();
  let stat = { total: people.length, full: 0, partial: 0, none: 0 };
  const missing = [];
  people.forEach(function (p) {
    if (p.asg >= 3) stat.full++;
    else if (p.asg > 0) stat.partial++;
    else stat.none++;
    if (p.asg < 3) missing.push(p);
  });
  const keysFor = function (arr, fallback) {
    return function (p) {
      const v = fallback(p);
      if (Array.isArray(v)) return v.length ? v : ['__empty'];
      return [v || '__empty'];
    };
  };
  const subKeys = (data.subjects || []).concat(['__empty']);
  const gradeKeys = (data.grades || []).concat(['__empty']);
  const standKeys = (data.standings || []).concat(['__empty']);
  const tabs = [
    { label: 'กลุ่มสาระ', html: rpAssignSection('แยกตามกลุ่มสาระ', subKeys, people,
      keysFor(subKeys, function (p) {
        const v = p.subject_group || '__empty';
        return subKeys.indexOf(v) === -1 ? '__empty' : v;
      })) },
    { label: 'สายชั้น', html: rpAssignSection('แยกตามสายชั้น (1 คนนับทุกสายชั้นที่เป็น)', gradeKeys, people,
      keysFor(gradeKeys, function (p) {
        return (p.grade_level || []).filter(function (g) { return gradeKeys.indexOf(g) !== -1; });
      })) },
    { label: 'วิทยฐานะ', html: rpAssignSection('แยกตามวิทยฐานะ', standKeys, people,
      keysFor(standKeys, function (p) {
        const v = p.academic_standing || '__empty';
        return standKeys.indexOf(v) === -1 ? '__empty' : v;
      })) }
  ];
  let h = rpToolbar({}) + '<div class="row g-2 mb-3">' +
    rpStatCard('บุคลากรทั้งหมด', stat.total) +
    rpStatCard('ครบ 3 คน', stat.full, 'border-success') +
    rpStatCard('มีบางส่วน (1–2)', stat.partial, 'border-warning') +
    rpStatCard('ยังไม่แต่งตั้งเลย', stat.none, 'border-danger') + '</div>' +
    rpTabs(tabs, rpState.tabs.assign || 0);
  tabs.forEach(function (t, i) {
    h += '<div class="report-tab-panel' + (i === (rpState.tabs.assign || 0) ? ' active' : '') +
      '" data-rppanel="' + i + '">' + t.html + '</div>';
  });
  h += '<div class="glass-card card"><div class="card-header bg-danger text-white"><strong>รายชื่อที่ยังแต่งตั้งไม่ครบ (' +
    missing.length + ' คน)</strong></div><div class="table-responsive">' +
    '<table class="table table-sm table-striped table-dark mb-0"><thead><tr><th>ที่</th><th>ชื่อ-สกุล</th>' +
    '<th>มีแล้ว</th><th class="no-print"></th></tr></thead><tbody>';
  if (!missing.length) {
    h += '<tr><td colspan="4" class="text-center text-success py-3">✔ แต่งตั้งครบทุกคนแล้ว</td></tr>';
  }
  missing.forEach(function (p, i) {
    h += '<tr><td>' + (i + 1) + '</td><td>' + esc(p.name) + '</td><td>' + p.asg + '/3</td>' +
      '<td class="no-print"><button class="btn btn-sm btn-outline-primary" data-rp-goto="' + p.id +
      '">ไปแต่งตั้ง</button></td></tr>';
  });
  h += '</tbody></table></div></div>';
  layout('รายงานสถานะแต่งตั้งกรรมการประเมิน', h);
  rpBindToolbar(renderAssignReport);
  rpBindTabs('assign');
  document.querySelectorAll('[data-rp-goto]').forEach(function (btn) {
    btn.addEventListener('click', function () { location.hash = '#/assign'; });
  });
}

/* ---- ติดตามความคืบหน้า 3 องค์ประกอบ (staff) ---- */
async function renderProgressReport() {
  const data = await rpLoad();
  rpPageSize('landscape');
  const all = rpPeople();
  const c1rows = all.filter(function (p) { return !!p.submission; });
  const c2rows = all.filter(function (p) { return p.role === 'teacher' || p.role === 'deputy'; });
  const c3rows = c2rows;
  const c1r1 = c1rows.filter(function (p) { return p.r1.count >= 3; }).length;
  const c1r2 = c1rows.filter(function (p) { return p.r2.count >= 3; }).length;
  const c2done = c2rows.filter(function (p) { return p.c2 && p.c2.final !== null; }).length;
  const c3done = c3rows.filter(function (p) { return p.c3 && p.c3.items_done >= 10; }).length;
  let h = rpToolbar({}) + '<div class="row g-2 mb-3 no-print">' +
    '<div class="col-md-4"><div class="glass-card card"><div class="card-body text-center py-2">' +
    '<small class="text-muted">องค์ประกอบที่ 1 (ครบ 3 คน/รอบ)</small><div>R1 <strong>' + c1r1 + '/' + c1rows.length +
    '</strong> · R2 <strong>' + c1r2 + '/' + c1rows.length + '</strong></div></div></div></div>' +
    '<div class="col-md-4"><div class="glass-card card"><div class="card-body text-center py-2">' +
    '<small class="text-muted">องค์ประกอบที่ 2 (เทียบคะแนนได้)</small><div class="fs-5 fw-bold">' + c2done +
    ' <small class="text-muted">/ ' + c2rows.length + '</small></div></div></div></div>' +
    '<div class="col-md-4"><div class="glass-card card"><div class="card-body text-center py-2">' +
    '<small class="text-muted">องค์ประกอบที่ 3 (ครบ 10 ข้อ)</small><div class="fs-5 fw-bold">' + c3done +
    ' <small class="text-muted">/ ' + c3rows.length + '</small></div></div></div></div></div>';
  const tabs = [
    { label: 'องค์ประกอบที่ 1 (' + c1rows.length + ')', html: rpProgressC1(c1rows) },
    { label: 'องค์ประกอบที่ 2 (' + c2rows.length + ')', html: rpProgressC2(c2rows) },
    { label: 'องค์ประกอบที่ 3 (' + c3rows.length + ')', html: rpProgressC3(c3rows) }
  ];
  h += rpTabs(tabs, rpState.tabs.progress || 0) + '<div class="screen-only-print-hide">';
  tabs.forEach(function (t, i) {
    h += '<div class="report-tab-panel' + (i === (rpState.tabs.progress || 0) ? ' active' : '') +
      '" data-rppanel="' + i + '">' + t.html + '</div>';
  });
  h += '</div><div class="print-only"><h5 class="doc-center">ติดตามการประเมินทั้ง 3 องค์ประกอบ ปีงบ ' +
    esc(data.year.year_name) + '</h5>' +
    '<h6 class="mt-3">องค์ประกอบที่ 1 (' + (c1r1 + c1r2) + ' รอบที่ครบ / ' + (c1rows.length * 2) + ' รอบทั้งหมด)</h6>' +
    rpProgressPrint(c1rows, function (p) {
      return '<td>' + p.r1.count + '/3</td><td>' + p.r2.count + '/3</td>';
    }, ['รอบ 1', 'รอบ 2']) +
    '<h6 class="mt-3">องค์ประกอบที่ 2 (เทียบได้ ' + c2done + '/' + c2rows.length + ' คน)</h6>' +
    rpProgressPrint(c2rows, function (p) {
      const c = p.c2 || {};
      return '<td>' + rpFmt(c.part1) + '</td><td>' + rpFmt(c.part2) + '</td><td>' + rpFmt(c.final) + '</td>';
    }, ['ตอนที่ 1', 'ตอนที่ 2', 'เทียบได้']) +
    '<h6 class="mt-3">องค์ประกอบที่ 3 (ครบ 10 ข้อ ' + c3done + '/' + c3rows.length + ' คน)</h6>' +
    rpProgressPrint(c3rows, function (p) {
      const c = p.c3 || {};
      return '<td>' + (c.items_done || 0) + '/10</td><td>' + rpFmt(c.score10) + '</td>';
    }, ['ข้อที่มีคะแนน', 'ฐาน 10']) + '</div>';
  layout('ติดตามการประเมินทั้ง 3 องค์ประกอบ', h);
  rpBindToolbar(renderProgressReport);
  rpBindTabs('progress');
}

function rpProgressC1(rows) {
  let h = '<div class="glass-card card"><div class="table-responsive"><table class="table table-sm table-striped table-dark mb-0 align-middle">' +
    '<thead><tr><th>ที่</th><th>ชื่อ-สกุล</th><th>ตำแหน่ง</th><th>รอบ 1 (3 คน)</th><th>รอบ 2 (3 คน)</th></tr></thead><tbody>';
  rows.forEach(function (p, i) {
    const b = function (n) {
      return n >= 3 ? '<span class="badge bg-success">ครบ 3</span>'
        : '<span class="badge bg-warning text-dark">' + n + '/3</span>';
    };
    h += '<tr><td>' + (i + 1) + '</td><td>' + esc(p.name) + '</td><td>' + esc(p.position || '-') + '</td>' +
      '<td>' + b(p.r1.count) + '</td><td>' + b(p.r2.count) + '</td></tr>';
  });
  return h + '</tbody></table></div></div>';
}

function rpProgressC2(rows) {
  let h = '<div class="glass-card card"><div class="table-responsive"><table class="table table-sm table-striped table-dark mb-0 align-middle">' +
    '<thead><tr><th>ที่</th><th>ชื่อ-สกุล</th><th>ตำแหน่ง</th><th>ตอนที่ 1</th><th>ตอนที่ 2</th><th>เทียบได้</th></tr></thead><tbody>';
  rows.forEach(function (p, i) {
    const c = p.c2 || {};
    h += '<tr><td>' + (i + 1) + '</td><td>' + esc(p.name) + '</td><td>' + esc(p.position || '-') + '</td>' +
      '<td>' + rpFmt(c.part1) + '</td><td>' + rpFmt(c.part2) + '</td><td><strong>' +
      rpFmt(c.final) + '</strong></td></tr>';
  });
  return h + '</tbody></table></div></div>';
}

function rpProgressC3(rows) {
  let h = '<div class="glass-card card"><div class="table-responsive"><table class="table table-sm table-striped table-dark mb-0 align-middle">' +
    '<thead><tr><th>ที่</th><th>ชื่อ-สกุล</th><th>ตำแหน่ง</th><th>ข้อที่มีคะแนน</th><th>ฐาน 10</th>' +
    '<th>ความคืบหน้า</th></tr></thead><tbody>';
  rows.forEach(function (p, i) {
    const c = p.c3 || {};
    h += '<tr><td>' + (i + 1) + '</td><td>' + esc(p.name) + '</td><td>' + esc(p.position || '-') + '</td>' +
      '<td>' + (c.items_done || 0) + '/10</td><td><strong>' + rpFmt(c.score10) + '</strong></td><td>' +
      rpBar(c.items_done || 0, 10) + '</td></tr>';
  });
  return h + '</tbody></table></div></div>';
}

function rpProgressPrint(rows, cells, heads) {
  let h = '<table class="table table-sm table-bordered mb-1"><thead><tr><th>ที่</th><th>ชื่อ-สกุล</th>';
  heads.forEach(function (x) { h += '<th>' + esc(x) + '</th>'; });
  h += '</tr></thead><tbody>';
  rows.forEach(function (p, i) {
    h += '<tr><td>' + (i + 1) + '</td><td>' + esc(p.name) + '</td>' + cells(p) + '</tr>';
  });
  return h + '</tbody></table>';
}

/* ---------- router ---------- */
async function route() {
  const parts = (location.hash || '#/login').replace(/^#\/?/, '').split('/');
  const page = parts[0] || 'login';

  // เปลี่ยนหน้ารายงาน → รีเซ็ตตัวกรอง/พรีวิว (คนละหน้ากันเหมือน PHP เดิม)
  const rpPages = ['pa3-report', 'sum3-report', 'summary-3comp',
    'promotion-report', 'assign-report', 'progress'];
  if (rpLastPage !== page) {
    rpState.uid = 0;
    rpState.all = false;
    rpState.sig = true;
    rpLastPage = rpPages.indexOf(page) !== -1 ? page : '';
  }

  if (!token || !user) {
    if (page !== 'login') { location.hash = '#/login'; return; }
    renderLogin();
    return;
  }
  if (page === 'login') { location.hash = '#/dashboard'; return; }

  await refreshNavFlags_();

  try {
    if (page === 'dashboard') return await renderDashboard();
    if (page === 'profile') {
      if (PROFILE_ROLES.indexOf(user.role) === -1) {
        layout('ไม่มีสิทธิ์', '<div class="alert alert-danger">เฉพาะครู / รองผอ. / ผอ. / เจ้าหน้าที่ที่แก้ข้อมูลส่วนตัวได้</div>');
        return;
      }
      return await renderProfile();
    }
    if (page === 'password') return renderPasswordChange();
    if (page === 'audit') {
      if (user.role !== 'admin') {
        layout('ไม่มีสิทธิ์', '<div class="alert alert-danger">เฉพาะ admin ที่ดู Audit Log ได้</div>');
        return;
      }
      return await renderAudit();
    }
    if (page === 'personnel' || page === 'committees') {
      if (['admin', 'staff'].indexOf(user.role) === -1) {
        layout('ไม่มีสิทธิ์', '<div class="alert alert-danger">เฉพาะ admin / เจ้าหน้าที่ที่จัดการข้อมูลบุคลากรและกรรมการได้</div>');
        return;
      }
      if (parts[1] === 'new') {
        return await (page === 'personnel' ? renderPersonnelForm('new') : renderCommitteeForm('new'));
      }
      if (page === 'personnel') {
        if (!parts[1]) return await renderPersonnel();
        if (parts[2] === 'edit') return await renderPersonnelForm(parts[1]);
      } else {
        if (!parts[1]) return await renderCommittees();
        if (parts[2] === 'edit') return await renderCommitteeForm(parts[1]);
      }
    }
    if (page === 'fiscal') {
      if (user.role !== 'admin') {
        layout('ไม่มีสิทธิ์', '<div class="alert alert-danger">เฉพาะ admin ที่จัดการปีงบได้</div>');
        return;
      }
      return await renderFiscal();
    }
    if (page === 'pa') {
      if (['teacher', 'deputy'].indexOf(user.role) === -1) {
        layout('ไม่มีสิทธิ์', '<div class="alert alert-danger">เฉพาะครู/รองผู้อำนวยการที่ส่ง PA ได้</div>');
        return;
      }
      return await renderPaForm();
    }
    if (page === 'pa-tracking') {
      if (['admin', 'staff'].indexOf(user.role) === -1) {
        layout('ไม่มีสิทธิ์', '<div class="alert alert-danger">เฉพาะ admin/เจ้าหน้าที่ที่ติดตาม PA ได้</div>');
        return;
      }
      return await renderPaTracking();
    }
    if (page === 'assign') {
      if (['admin', 'staff'].indexOf(user.role) === -1) {
        layout('ไม่มีสิทธิ์', '<div class="alert alert-danger">เฉพาะ admin/เจ้าหน้าที่ที่แต่งตั้งกรรมการได้</div>');
        return;
      }
      return await renderAssignment();
    }
    if (page === 'comp2-assign' || page === 'comp2-overview') {
      if (['admin', 'staff'].indexOf(user.role) === -1) {
        layout('ไม่มีสิทธิ์', '<div class="alert alert-danger">เฉพาะ admin/เจ้าหน้าที่ที่จัดการองค์ประกอบที่ 2 ได้</div>');
        return;
      }
      return await (page === 'comp2-assign' ? renderComp2Assign() : renderComp2Overview());
    }
    if (page === 'comp2') {
      if (['teacher', 'deputy', 'director', 'admin'].indexOf(user.role) === -1) {
        layout('ไม่มีสิทธิ์', '<div class="alert alert-danger">เฉพาะครู/รองผอ./ผอ. (หรือ admin) ที่ให้คะแนนองค์ประกอบที่ 2 ได้</div>');
        return;
      }
      return await renderComp2Desk();
    }
    if (page === 'comp3-assign' || page === 'comp3-overview') {
      if (['admin', 'staff'].indexOf(user.role) === -1) {
        layout('ไม่มีสิทธิ์', '<div class="alert alert-danger">เฉพาะ admin/เจ้าหน้าที่ที่จัดการองค์ประกอบที่ 3 ได้</div>');
        return;
      }
      return await (page === 'comp3-assign' ? renderComp3Assign() : renderComp3Overview());
    }
    if (page === 'comp3') {
      if (['teacher', 'deputy', 'director', 'admin'].indexOf(user.role) === -1) {
        layout('ไม่มีสิทธิ์', '<div class="alert alert-danger">เฉพาะครู/รองผอ./ผอ. (หรือ admin) ที่ให้คะแนนองค์ประกอบที่ 3 ได้</div>');
        return;
      }
      return await renderComp3Desk();
    }
    if (page === 'comp3-results') {
      if (['teacher', 'deputy'].indexOf(user.role) === -1) {
        layout('ไม่มีสิทธิ์', '<div class="alert alert-danger">เฉพาะครู/รองผู้อำนวยการที่ดูผลได้</div>');
        return;
      }
      return await renderResults();
    }
    if (page === 'comp2-results') {
      if (['teacher', 'deputy'].indexOf(user.role) === -1) {
        layout('ไม่มีสิทธิ์', '<div class="alert alert-danger">เฉพาะครู/รองผู้อำนวยการที่ดูผลได้</div>');
        return;
      }
      return await renderResults();
    }
    if (['pa3-report', 'sum3-report', 'summary-3comp', 'promotion-report', 'assign-report'].indexOf(page) !== -1) {
      if (['admin', 'staff'].indexOf(user.role) === -1) {
        layout('ไม่มีสิทธิ์', '<div class="alert alert-danger">เฉพาะ admin/เจ้าหน้าที่ที่ดูรายงานได้</div>');
        return;
      }
      return await ({
        'pa3-report': renderPa3Report, 'sum3-report': renderSum3Report,
        'summary-3comp': renderSummary3Report, 'promotion-report': renderPromotionReport,
        'assign-report': renderAssignReport
      })[page]();
    }
    if (page === 'progress') {
      if (user.role !== 'staff') {
        layout('ไม่มีสิทธิ์', '<div class="alert alert-danger">เฉพาะเจ้าหน้าที่ที่ติดตามความคืบหน้าได้</div>');
        return;
      }
      return await renderProgressReport();
    }
    if (page === 'committee') {
      if (user.role !== 'committee') {
        layout('ไม่มีสิทธิ์', '<div class="alert alert-danger">เฉพาะกรรมการที่ประเมินได้</div>');
        return;
      }
      return await renderCommitteeTasks();
    }
    if (page === 'eval') {
      if (user.role !== 'committee') {
        layout('ไม่มีสิทธิ์', '<div class="alert alert-danger">เฉพาะกรรมการที่ประเมินได้</div>');
        return;
      }
      const subId = parseInt(parts[1], 10) || 0;
      const round = parseInt(parts[2], 10) || 0;
      if (!subId || (round !== 1 && round !== 2)) { location.hash = '#/committee'; return; }
      return await renderEvalForm(subId, round);
    }
    if (page === 'results') {
      if (['teacher', 'deputy'].indexOf(user.role) === -1) {
        layout('ไม่มีสิทธิ์', '<div class="alert alert-danger">เฉพาะครู/รองผู้อำนวยการที่ดูผลได้</div>');
        return;
      }
      return await renderResults();
    }
    location.hash = '#/dashboard';
  } catch (err) {
    layout('เกิดข้อผิดพลาด', '<div class="alert alert-danger">' + esc(err.message) + '</div>');
  }
}

(async function init() {
  if (token) {
    try {
      const r = await api('me');
      user = r.user;
      localStorage.setItem(LS_USER, JSON.stringify(user));
    } catch (e) { clearSession(); }
  }
  window.addEventListener('hashchange', route);
  route();
})();
