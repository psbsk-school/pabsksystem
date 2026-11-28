/**
 * bskpa-system — บุคลากร (Personnel CRUD)
 * กติกาดึงมาจาก admin/save_user.php, add_user.php, import_users.php เดิมทุกประการ
 */

function apiUserList_(b) {
  var rows = table_('users', CFG.USER_HEADERS).map(publicUser_);
  var out = rows.filter(function (u) { return u.role !== 'committee'; });
  return ok_({ users: out });
}

function apiUserGet_(b) {
  var u = getRec_('users', CFG.USER_HEADERS, 'id', b.id);
  if (!u || clean_(u.role) === 'committee') throw new ApiError_('ไม่พบบุคลากรที่ระบุ');
  return ok_({ user: publicUser_(u) });
}

function validatePersonnel_(b, existing) {
  var isEdit = !!existing;
  var v = {};
  var old = existing || {};

  v.prefix = clean_(b.prefix);
  if (!v.prefix || CFG.PREFIXES.indexOf(v.prefix) === -1) throw new ApiError_('กรุณาเลือกคำนำหน้าให้ถูกต้อง');

  v.first_name = clean_(b.first_name);
  v.last_name = clean_(b.last_name);
  if (!v.first_name || !v.last_name) throw new ApiError_('กรุณากรอกชื่อและนามสกุล');
  if (v.first_name.length > 100 || v.last_name.length > 100) throw new ApiError_('ชื่อหรือนามสกุลยาวเกิน 100 ตัวอักษร');

  if (isEdit) {
    v.id_card = clean_(old.id_card);
    v.username = clean_(old.username);
  } else {
    v.id_card = String(b.id_card || '').replace(/\D/g, '');
    if (!validThaiId_(v.id_card)) throw new ApiError_('เลขบัตรประชาชนไม่ถูกต้องตามหลักการตรวจสอบ');
    if (v.id_card.length !== 13) throw new ApiError_('เลขบัตรประชาชนต้องมี 13 หลัก');
    v.username = v.id_card.substring(v.id_card.length - 6);
  }

  v.personnel_type = clean_(b.personnel_type);
  if (CFG.PERSONNEL_TYPES.indexOf(v.personnel_type) === -1) throw new ApiError_('กรุณาเลือกประเภทบุคลากรให้ถูกต้อง');

  v.position = clean_(b.position);
  if (CFG.POSITIONS.indexOf(v.position) === -1) throw new ApiError_('กรุณาเลือกตำแหน่งให้ถูกต้อง');

  if (v.personnel_type === 'ข้าราชการ') {
    v.academic_standing = clean_(b.academic_standing);
    if (CFG.STANDINGS.indexOf(v.academic_standing) === -1) throw new ApiError_('กรุณาเลือกวิทยฐานะให้ถูกต้อง');
  } else {
    v.academic_standing = 'ไม่มีวิทยฐานะ';
  }

  var isDirector = CFG.DIRECTOR_POSITIONS.indexOf(v.position) !== -1;
  var dept = parseMulti_(b.department).filter(function (x) { return CFG.DEPARTMENTS.indexOf(x) !== -1; });
  v.department = isDirector ? dept : dept.slice(0, 1);

  v.subject_group = clean_(b.subject_group);
  if (v.subject_group && CFG.SUBJECT_GROUPS.indexOf(v.subject_group) === -1) throw new ApiError_('กลุ่มสาระการเรียนรู้ไม่ถูกต้อง');

  var grades = parseMulti_(b.grade_level).filter(function (x) { return CFG.GRADES.indexOf(x) !== -1; });
  v.grade_level = isDirector ? grades : grades.slice(0, 1);

  var room = clean_(b.room);
  if (room) {
    var r = parseInt(room, 10);
    if (!/^\d+$/.test(room) || r < 1 || r > 6) throw new ApiError_('ห้องต้องเป็นตัวเลข 1–6');
    v.room = r;
  } else {
    v.room = '';
  }

  v.salary_rank = clean_(b.salary_rank);
  if (v.salary_rank && CFG.SALARY_RANKS.indexOf(v.salary_rank) === -1) {
    throw new ApiError_('อันดับเงินเดือนไม่ถูกต้อง');
  }

  var sal = clean_(b.salary_amount);
  if (sal) {
    var n = Number(sal.replace(/,/g, ''));
    if (isNaN(n) || n < 0 || n > 9999999.99) throw new ApiError_('อัตราเงินเดือนไม่ถูกต้อง');
    v.salary_amount = Math.round(n * 100) / 100;
  } else {
    v.salary_amount = '';
  }

  v.is_head_department = b.is_head_department ? 1 : 0;
  v.is_head_grade = b.is_head_grade ? 1 : 0;
  if (isDirector) { v.is_head_department = 0; v.is_head_grade = 0; }

  if (isEdit) {
    v.role = clean_(b.role) || clean_(old.role);
    if (CFG.ROLES.indexOf(v.role) === -1 || v.role === 'committee') throw new ApiError_('สิทธิ์ผู้ใช้ไม่ถูกต้อง');
    v.status = clean_(b.status) || clean_(old.status);
    if (['active', 'inactive'].indexOf(v.status) === -1) v.status = 'active';
    v.password = clean_(old.password);
    v.created_at = clean_(old.created_at);
    v.id = parseInt(old.id, 10);
  } else {
    v.role = clean_(b.role);
    if (!v.role) {
      v.role = v.position === 'ผู้อำนวยการ' ? 'director'
        : v.position === 'รองผู้อำนวยการ' ? 'deputy' : 'teacher';
    }
    if (CFG.ROLES.indexOf(v.role) === -1 || v.role === 'committee') throw new ApiError_('สิทธิ์ผู้ใช้ไม่ถูกต้อง');
    v.status = 'active';
    v.plainPassword = 'bsk' + v.id_card.substring(v.id_card.length - 4);
    v.password = hashPw_(v.plainPassword, v.username);
    v.created_at = new Date().toISOString();
    v.id = nextId_('users', CFG.USER_HEADERS);

    var dup = table_('users', CFG.USER_HEADERS).some(function (u) {
      return clean_(u.id_card) === v.id_card || clean_(u.username) === v.username;
    });
    if (dup) throw new ApiError_('มีบุคลากรที่มีเลขบัตรหรือชื่อผู้ใช้นี้อยู่แล้ว');
  }

  v.committee_position = '';
  v.signature_path = '';
  return v;
}

function apiUserSave_(b) {
  var existing = null;
  if (b.id) {
    existing = getRec_('users', CFG.USER_HEADERS, 'id', b.id);
    if (!existing || clean_(existing.role) === 'committee') throw new ApiError_('ไม่พบบุคลากรที่ระบุ');
  }
  var v = validatePersonnel_(b, existing);

  var rec = {
    id: v.id, username: v.username, password: v.password, prefix: v.prefix,
    first_name: v.first_name, last_name: v.last_name, id_card: v.id_card,
    personnel_type: v.personnel_type, position: v.position,
    academic_standing: v.academic_standing, department: v.department,
    subject_group: v.subject_group, grade_level: v.grade_level, room: v.room,
    salary_rank: v.salary_rank, salary_amount: v.salary_amount,
    is_head_department: v.is_head_department, is_head_grade: v.is_head_grade,
    committee_position: '', signature_path: '', role: v.role,
    status: v.status, created_at: v.created_at
  };

  if (existing) {
    updateRec_('users', CFG.USER_HEADERS, 'id', v.id, rec);
  } else {
    appendRec_('users', CFG.USER_HEADERS, rec);
  }
  var out = { user: publicUser_(rec) };
  if (v.plainPassword) out.credentials = { username: v.username, password: v.plainPassword };
  return ok_(out);
}

function apiUserDelete_(b, actor) {
  var u = getRec_('users', CFG.USER_HEADERS, 'id', b.id);
  if (!u) throw new ApiError_('ไม่พบบุคลากรที่ระบุ');
  var role = clean_(u.role);
  if (parseInt(u.id, 10) === actor.id) throw new ApiError_('ไม่สามารถลบบัญชีตัวเองได้');
  if (role === 'admin') throw new ApiError_('ไม่สามารถลบบัญชีผู้ดูแลระบบได้');
  if (role === 'committee') throw new ApiError_('กรุณาใช้หน้ากรรมการในการลบ');
  deleteRec_('users', CFG.USER_HEADERS, 'id', b.id);
  return ok_({});
}

/** admin-only: ตั้งรหัสผ่านบุคลากรใหม่ (รหัสเก่าใช้ไม่ได้ + session ทุกเครื่องถูกออกจากระบบ) */
function apiUserResetPassword_(b, actor) {
  var id = parseInt(b.id, 10) || 0;
  var u = getRec_('users', CFG.USER_HEADERS, 'id', id);
  if (!u) throw new ApiError_('ไม่พบบุคลากรที่ระบุ');
  if (clean_(u.role) === 'committee') throw new ApiError_('กรุณาใช้หน้ากรรมการในการรีเซ็ตรหัสผ่าน');

  var digits = String(clean_(u.id_card) || '').replace(/\D/g, '');
  var plain = digits.length >= 4 ? 'bsk' + digits.substring(digits.length - 4) : randomCommitteePassword_();
  updateRec_('users', CFG.USER_HEADERS, 'id', id, {
    password: hashPw_(plain, clean_(u.username))
  });

  // รีเซ็ตจริงต้องกระทบทุกอุปกรณ์ (รวมเครื่องที่กำลังกดถ้าเป็นตัวเอง)
  table_('sessions', CFG.SESSION_HEADERS).forEach(function (s) {
    if (String(s.user_id) === String(id)) {
      deleteRec_('sessions', CFG.SESSION_HEADERS, 'token', s.token);
    }
  });

  return ok_({
    user: publicUser_(u),
    credentials: { username: clean_(u.username), password: plain }
  });
}
