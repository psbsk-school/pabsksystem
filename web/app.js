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
const COM_POSITIONS = ['ผู้อำนวยการ', 'รองผู้อำนวยการ', 'ครู', 'ศึกษานิเทศก์', 'ผู้ทรงคุณวุฒิ', 'ผู้ช่วยศาสตราจารย์', 'รองศาสตราจารย์', 'ศาสตราจารย์'];
const ROLES = ['admin', 'staff', 'teacher', 'director', 'deputy'];
const ROLE_TH = { admin: 'ผู้ดูแลระบบ', staff: 'เจ้าหน้าที่', teacher: 'ครู', director: 'ผู้อำนวยการ', deputy: 'รองผู้อำนวยการ', committee: 'กรรมการ' };

let token = localStorage.getItem(LS_TOKEN) || '';
let user = null;
try { user = JSON.parse(localStorage.getItem(LS_USER) || 'null'); } catch (e) { user = null; }

/* ---------- helpers ---------- */
function esc(v) {
  return String(v === null || v === undefined ? '' : v)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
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
  token = ''; user = null;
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
    if (data.code === 401 || data.code === 403) {
      clearSession();
      if (location.hash !== '#/login') location.hash = '#/login';
    }
    const err = new Error(data.error || 'เกิดข้อผิดพลาด');
    err.code = data.code;
    throw err;
  }
  return data;
}

function accent(role) {
  return ({ admin: 'bg-dark', staff: 'bg-primary', teacher: 'bg-success',
    director: 'bg-info', deputy: 'bg-warning', committee: 'bg-secondary' })[role] || 'bg-dark';
}

function navbar() {
  const canManage = user && ['admin', 'staff'].indexOf(user.role) !== -1;
  const isAdmin = user && user.role === 'admin';
  const canTrack = user && ['admin', 'staff'].indexOf(user.role) !== -1;
  const canSubmit = user && ['teacher', 'deputy'].indexOf(user.role) !== -1;
  return '' +
    '<nav class="navbar navbar-expand-lg navbar-dark ' + accent(user.role) + '">' +
      '<div class="container-fluid">' +
        '<a class="navbar-brand" href="#/dashboard">bskpa-system</a>' +
        '<button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#nav">' +
          '<span class="navbar-toggler-icon"></span></button>' +
        '<div class="collapse navbar-collapse" id="nav">' +
          '<ul class="navbar-nav me-auto">' +
            '<li class="nav-item"><a class="nav-link" href="#/dashboard">หน้าหลัก</a></li>' +
            (canManage ? '<li class="nav-item"><a class="nav-link" href="#/personnel">บุคลากร</a></li>' +
              '<li class="nav-item"><a class="nav-link" href="#/committees">กรรมการ</a></li>' : '') +
            (isAdmin ? '<li class="nav-item"><a class="nav-link" href="#/fiscal">ปีงบ</a></li>' : '') +
            (canTrack ? '<li class="nav-item"><a class="nav-link" href="#/pa-tracking">ติดตาม PA</a></li>' : '') +
            (canSubmit ? '<li class="nav-item"><a class="nav-link" href="#/pa">ส่ง PA</a></li>' : '') +
          '</ul>' +
          '<div class="d-flex align-items-center gap-2">' +
            '<span class="navbar-text small text-white-50">' + esc(user.name) + ' · ' + esc(ROLE_TH[user.role] || user.role) + '</span>' +
            '<button class="btn btn-outline-light btn-sm" id="logoutBtn">ออกจากระบบ</button>' +
          '</div>' +
        '</div>' +
      '</div>' +
    '</nav>';
}

function layout(title, body) {
  app.innerHTML = navbar() +
    '<main class="container-fluid px-4 py-4">' +
      '<h2 class="mb-3">' + esc(title) + '</h2>' +
      '<div id="msgbox"></div>' + body +
    '</main>';
  document.getElementById('logoutBtn').addEventListener('click', async function () {
    try { await api('logout'); } catch (e) {}
    clearSession();
    location.hash = '#/login';
  });
}

/* ---------- login ---------- */
function renderLogin() {
  app.innerHTML = '' +
  '<div class="aurora"><span></span><span></span><span></span></div>' +
  '<div class="container login-shell py-5"><div class="row g-4 justify-content-center">' +
    '<div class="col-lg-5 d-none d-lg-block hero-side">' +
      '<div class="logo-mark mb-4">PA</div>' +
      '<h1 class="display-6 fw-bold">ระบบบริหารงานบุคคล<br>และกรรมการ</h1>' +
      '<p class="text-white-50">โรงเรียนบ้านสุไหงโก-ลก · สพป.นราธิวาส เขต 2</p>' +
      '<div class="hero-stat glass-card p-3">ข้อมูลเก็บใน Google Sheets</div>' +
      '<div class="hero-stat glass-card p-3">เข้าสู่ระบบด้วยบัญชีที่ได้รับ</div>' +
      '<div class="hero-stat glass-card p-3">รองรับทุกอุปกรณ์</div>' +
    '</div>' +
    '<div class="col-lg-5 col-md-8">' +
      '<div class="glass-card login-card p-4 p-lg-5">' +
        '<h3 class="mb-1">เข้าสู่ระบบ</h3>' +
        '<p class="text-white-50 small mb-4">กรอกชื่อผู้ใช้และรหัสผ่านของคุณ</p>' +
        '<div id="msgbox"></div>' +
        '<form id="loginForm" autocomplete="off">' +
          '<div class="input-group mb-3"><span class="input-group-text">@</span>' +
            '<input class="form-control" name="username" required maxlength="50" autofocus placeholder="เช่น teacher01" autocomplete="username"></div>' +
          '<div class="input-group mb-3"><span class="input-group-text">•••</span>' +
            '<input class="form-control" name="password" type="password" required autocomplete="current-password">' +
            '<button class="btn btn-outline-secondary pw-toggle" type="button" id="pwToggle" title="แสดงรหัสผ่าน"><span id="eyeIcon">👁</span></button></div>' +
          '<button class="btn btn-success w-100" type="submit">เข้าสู่ระบบ</button>' +
        '</form>' +
        '<div class="role-chips mt-4 small text-white-50">' +
          '<span class="badge text-bg-dark border">ADMIN</span>' +
          '<span class="badge text-bg-dark border">STAFF</span>' +
          '<span class="badge text-bg-dark border">TEACHER</span>' +
          '<span class="badge text-bg-dark border">DIRECTOR</span>' +
          '<span class="badge text-bg-dark border">COMMITTEE</span>' +
        '</div>' +
      '</div>' +
    '</div>' +
  '</div></div>';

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
      location.hash = '#/dashboard';
    } catch (err) {
      msg(err.message, 'danger');
      btn.disabled = false; btn.textContent = 'เข้าสู่ระบบ';
    }
  });
}

/* ---------- dashboard ---------- */
async function renderDashboard() {
  layout('หน้าหลัก', '<div id="dash">กำลังโหลด…</div>');
  const box = document.getElementById('dash');
  const canManage = ['admin', 'staff', 'director', 'deputy'].indexOf(user.role) !== -1;
  const canTrack = ['admin', 'staff'].indexOf(user.role) !== -1;
  const canSubmit = ['teacher', 'deputy'].indexOf(user.role) !== -1;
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
        '<a class="btn btn-sm btn-success" href="#/pa">เปิดหน้าส่ง PA</a>' +
      '</div></div>';
    }

    let shortcuts = '<div class="d-flex flex-wrap gap-2 mb-4">';
    if (user.role === 'admin') shortcuts += '<a class="btn btn-sm btn-outline-primary" href="#/fiscal">📅 จัดการปีงบ</a>';
    if (canTrack) shortcuts += '<a class="btn btn-sm btn-outline-info" href="#/pa-tracking">📊 ติดตามการส่ง PA</a>';
    if (!canManage && !canSubmit) {
      shortcuts += '<span class="text-white-50 small align-self-center">สวัสดี ' + esc(user.name) +
        ' — โมดูลประเมินจะเปิดให้ใช้งานในเฟสถัดไปครับ</span>';
    }
    shortcuts += '</div>';

    box.innerHTML = '' +
      '<div class="glass-card card mb-4"><div class="card-body">' +
        '<h5 class="card-title">' + esc(st.school_name || 'bskpa-system') + '</h5>' +
        '<div class="text-white-50 small">' + esc(st.affiliation || '') + '</div>' +
      '</div></div>' + paCard + shortcuts + counts;
  } catch (err) {
    box.innerHTML = '<div class="alert alert-danger">' + esc(err.message) + '</div>';
  }
}

/* ---------- personnel list ---------- */
async function renderPersonnel() {
  layout('บุคลากร', '' +
    '<div class="d-flex flex-wrap gap-2 align-items-center mb-3">' +
      '<a class="btn btn-success" href="#/personnel/new">+ เพิ่มบุคลากร</a>' +
      '<input id="q" type="search" class="form-control form-control-sm" style="max-width:340px" placeholder="ค้นหา…">' +
    '</div>' +
    '<div class="glass-card card"><div class="card-body p-3 table-responsive">' +
      '<table class="table table-striped table-hover table-dark mb-0"><thead><tr>' +
        '<th>#</th><th>ชื่อ</th><th>ตำแหน่ง</th><th>ประเภท</th><th>กลุ่มงาน</th><th>สิทธิ์</th><th>สถานะ</th><th style="width:150px">จัดการ</th>' +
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
            '<button class="btn btn-sm btn-outline-danger del" data-id="' + u.id + '">ลบ</button></td>' +
        '</tr>';
      }).join('') || '<tr><td colspan="8">ไม่พบข้อมูล</td></tr>';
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
let paTrackState = { year: 0, dim: 'pa', st: 'all' };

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
  keys.concat(['__empty']).forEach(function (k) { out[k] = { total: 0, sent: 0 }; });
  rows.forEach(function (r) {
    const ks = keyFn(r);
    ks.forEach(function (k) {
      if (!out[k]) out[k] = { total: 0, sent: 0 };
      out[k].total++;
      if (r[col]) out[k].sent++;
    });
  });
  return out;
}

function paGroupTable_(title, data) {
  let html = '<div class="glass-card card mb-3"><div class="card-header"><strong>' + esc(title) + '</strong></div>' +
    '<div class="table-responsive"><table class="table table-sm table-striped table-dark mb-0"><thead><tr>' +
      '<th>กลุ่ม</th><th class="text-end">ทั้งหมด</th><th class="text-end">ส่งแล้ว</th>' +
      '<th class="text-end">ยังไม่ส่ง</th><th style="min-width:150px">% ส่ง</th>' +
    '</tr></thead><tbody>';
  Object.keys(data).forEach(function (k) {
    const v = data[k];
    if (!v.total) return;
    const miss = v.total - v.sent;
    const pct = Math.round(v.sent / v.total * 100);
    const cls = pct === 100 ? 'bg-success' : (pct >= 50 ? 'bg-info' : 'bg-warning');
    html += '<tr><td>' + (k === '__empty' ? '<span class="text-white-50">— ไม่ระบุ —</span>' : esc(k)) + '</td>' +
      '<td class="text-end">' + v.total + '</td>' +
      '<td class="text-end text-success">' + v.sent + '</td>' +
      '<td class="text-end ' + (miss ? 'text-danger fw-bold' : '') + '">' + miss + '</td>' +
      '<td><div class="progress" style="height:18px"><div class="progress-bar ' + cls + '" style="width:' + pct + '%">' + pct + '%</div></div></td></tr>';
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
      return '<tr><td>' + (i + 1) + '</td><td>' + esc(r.name) + '</td>' +
        '<td>' + esc(r.position || '-') + '</td>' +
        '<td>' + linkCell(r.pa_agreement_link) + '</td>' +
        '<td>' + linkCell(r.report_1_link) + '</td>' +
        '<td>' + linkCell(r.report_2_link) + '</td>' +
        '<td><strong>' + r.n + '/3</strong></td>' +
        '<td class="small">' + esc(r.updated_at || '-') + '</td></tr>';
    }).join('') || '<tr><td colspan="8" class="text-center text-white-50 py-4">— ไม่มีข้อมูลตามเงื่อนไข —</td></tr>';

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
          paGroupTable_((prefix === 'sj' ? 'กลุ่มสาระ' : 'สายชั้น') + ' — ' + DIM_LABEL[k], prefix === 'sj' ? subject : grade) + '</div>';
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
          '<table class="table table-sm table-striped table-hover table-dark mb-0"><thead><tr>' +
            '<th>#</th><th>ชื่อ-สกุล</th><th>ตำแหน่ง</th><th>ข้อตกลง PA</th><th>รายงานรอบ 1</th>' +
            '<th>รายงานรอบ 2</th><th>ครบ</th><th>อัปเดตล่าสุด</th>' +
          '</tr></thead><tbody>' + personRows + '</tbody></table>' +
        '</div></div></div>' +
        '<div class="tab-pane fade" id="m-subject">' + dimTabs('sj') + '</div>' +
        '<div class="tab-pane fade" id="m-grade">' + dimTabs('gr') + '</div>' +
      '</div>';

    document.getElementById('trYear').addEventListener('change', function () {
      paTrackState.year = parseInt(this.value, 10); renderPaTracking();
    });
    document.getElementById('trDim').addEventListener('change', function () {
      paTrackState.dim = this.value; renderPaTracking();
    });
    document.getElementById('trSt').addEventListener('change', function () {
      paTrackState.st = this.value; renderPaTracking();
    });
    document.getElementById('trPrint').addEventListener('click', function () { window.print(); });
  } catch (err) {
    box.innerHTML = '<div class="alert alert-danger">' + esc(err.message) + '</div>';
  }
}

/* ---------- router ---------- */
async function route() {
  const parts = (location.hash || '#/login').replace(/^#\/?/, '').split('/');
  const page = parts[0] || 'login';

  if (!token || !user) {
    if (page !== 'login') { location.hash = '#/login'; return; }
    renderLogin();
    return;
  }
  if (page === 'login') { location.hash = '#/dashboard'; return; }

  try {
    if (page === 'dashboard') return await renderDashboard();
    if (page === 'personnel') {
      if (!parts[1]) return await renderPersonnel();
      if (parts[2] === 'edit') return await renderPersonnelForm(parts[1]);
    }
    if (page === 'committees') {
      if (!parts[1]) return await renderCommittees();
      if (parts[2] === 'edit') return await renderCommitteeForm(parts[1]);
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
