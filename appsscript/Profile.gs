/**
 * bskpa-system — Phase 2F
 * ข้อมูลส่วนตัว (ตาม profile.php / save_profile.php เดิมทุกกติกา)
 * เปลี่ยนรหัสผ่านเอง + audit log (ฟีเจอร์ใหม่ที่ PROJECT_STATUS ข้อ 8 แนะนำไว้)
 */

function apiProfileGet_(actor) {
  return ok_({
    user: actor,
    canEdit: CFG.PROFILE_EDIT_ROLES.indexOf(actor.role) !== -1
  });
}

function validateProfile_(b, actor) {
  var row = getRec_('users', CFG.USER_HEADERS, 'id', actor.id);
  if (!row) throw new ApiError_('ไม่พบบัญชีของคุณ');

  var v = {};
  v.prefix = clean_(b.prefix);
  if (!v.prefix || CFG.PREFIXES.indexOf(v.prefix) === -1) {
    throw new ApiError_('กรุณาเลือกคำนำหน้าให้ถูกต้อง');
  }
  v.first_name = clean_(b.first_name);
  v.last_name = clean_(b.last_name);
  if (!v.first_name || !v.last_name) throw new ApiError_('กรุณากรอกชื่อและนามสกุล');
  if (v.first_name.length > 100 || v.last_name.length > 100) {
    throw new ApiError_('ชื่อหรือนามสกุลยาวเกิน 100 ตัวอักษร');
  }

  v.personnel_type = clean_(b.personnel_type);
  if (CFG.PERSONNEL_TYPES.indexOf(v.personnel_type) === -1) {
    throw new ApiError_('ประเภทบุคลากรไม่ถูกต้อง');
  }
  v.position = clean_(b.position);
  if (CFG.POSITIONS.indexOf(v.position) === -1) throw new ApiError_('ตำแหน่งไม่ถูกต้อง');

  if (v.personnel_type !== 'ข้าราชการ') {
    v.academic_standing = 'ไม่มีวิทยฐานะ';
  } else {
    v.academic_standing = clean_(b.academic_standing);
    if (CFG.STANDINGS.indexOf(v.academic_standing) === -1) {
      throw new ApiError_('กรุณาเลือกวิทยฐานะให้ถูกต้อง');
    }
  }

  var isDirector = CFG.DIRECTOR_POSITIONS.indexOf(v.position) !== -1;
  var dept = parseMulti_(b.department).filter(function (x) {
    return CFG.DEPARTMENTS.indexOf(x) !== -1;
  });
  v.department = (isDirector ? dept : dept.slice(0, 1)).length
    ? JSON.stringify(isDirector ? dept : dept.slice(0, 1)) : '';

  v.subject_group = clean_(b.subject_group);
  if (v.subject_group && CFG.SUBJECT_GROUPS.indexOf(v.subject_group) === -1) {
    throw new ApiError_('กลุ่มสาระไม่ถูกต้อง');
  }

  var grades = parseMulti_(b.grade_level).filter(function (x) {
    return CFG.GRADES.indexOf(x) !== -1;
  });
  var chosenGrades = isDirector ? grades : grades.slice(0, 1);
  v.grade_level = chosenGrades.length ? JSON.stringify(chosenGrades) : '';

  var room = clean_(b.room);
  if (room) {
    var rn = parseInt(room, 10);
    if (!/^\d+$/.test(room) || rn < 1 || rn > 6) {
      throw new ApiError_('ห้องต้องเป็นตัวเลข 1–6');
    }
    v.room = rn;
  } else {
    v.room = '';
  }

  v.salary_rank = clean_(b.salary_rank);
  if (v.salary_rank && CFG.SALARY_RANKS.indexOf(v.salary_rank) === -1) {
    throw new ApiError_('อันดับเงินเดือนไม่ถูกต้อง');
  }

  var sal = clean_(b.salary_amount);
  if (sal) {
    var sn = Number(sal.replace(/,/g, ''));
    if (isNaN(sn) || sn < 0 || sn > 9999999.99) {
      throw new ApiError_('อัตราเงินเดือนต้องเป็นตัวเลข 0 – 9,999,999.99');
    }
    v.salary_amount = Math.round(sn * 100) / 100;
  } else {
    v.salary_amount = '';
  }

  v.is_head_department = b.is_head_department ? 1 : 0;
  v.is_head_grade = b.is_head_grade ? 1 : 0;
  if (isDirector) {
    v.is_head_department = 0;
    v.is_head_grade = 0;
  }

  // ล็อกเด็ดขาด: username / id_card / password / role / status / created_at
  return { row: row, patch: v };
}

function apiProfileSave_(b, actor) {
  if (CFG.PROFILE_EDIT_ROLES.indexOf(actor.role) === -1) {
    throw new ApiError_('บทบาทนี้ไม่สามารถแก้ข้อมูลส่วนตัวได้', 403);
  }
  var chk = validateProfile_(b, actor);
  var rec = {};
  CFG.USER_HEADERS.forEach(function (h) { rec[h] = chk.row[h]; });
  Object.keys(chk.patch).forEach(function (k) { rec[k] = chk.patch[k]; });

  updateRec_('users', CFG.USER_HEADERS, 'id', actor.id, chk.patch);

  // ซิงก์ชื่อใน session ทุกอันของคนนี้ให้ตรงทันที (เหมือน $_SESSION['name'] เดิม)
  var newName = fullName_(rec);
  table_('sessions', CFG.SESSION_HEADERS).forEach(function (s) {
    if (String(s.user_id) === String(actor.id)) {
      updateRec_('sessions', CFG.SESSION_HEADERS, 'token', s.token, { name: newName });
    }
  });

  audit_('profileSave', actor, 'อัปเดตข้อมูลส่วนตัว');
  return ok_({ user: publicUser_(rec) });
}

function apiPasswordChange_(b, actor) {
  var row = getRec_('users', CFG.USER_HEADERS, 'id', actor.id);
  if (!row) throw new ApiError_('ไม่พบบัญชีของคุณ');

  var oldPw = String(b.oldPassword === undefined || b.oldPassword === null ? '' : b.oldPassword);
  var newPw = String(b.newPassword === undefined || b.newPassword === null ? '' : b.newPassword);
  var confirmPw = String(b.confirmPassword === undefined || b.confirmPassword === null ? '' : b.confirmPassword);

  if (clean_(row.password) !== hashPw_(oldPw, clean_(row.username))) {
    throw new ApiError_('รหัสผ่านเดิมไม่ถูกต้อง');
  }
  if (newPw.length < 6 || newPw.length > 50) {
    throw new ApiError_('รหัสผ่านใหม่ต้องมีความยาว 6–50 ตัวอักษร');
  }
  if (newPw !== confirmPw) throw new ApiError_('รหัสผ่านใหม่กับยืนยันไม่ตรงกัน');
  if (newPw === oldPw) throw new ApiError_('รหัสผ่านใหม่ต้องไม่ตรงกับรหัสเดิม');

  updateRec_('users', CFG.USER_HEADERS, 'id', actor.id, {
    password: hashPw_(newPw, clean_(row.username))
  });

  // กัน session อื่น (อุปกรณ์อื่น) ที่ใช้รหัสเก่าค้างอยู่ — คง session ปัจจุบันไว้
  var token = clean_(b.token);
  table_('sessions', CFG.SESSION_HEADERS).forEach(function (s) {
    if (String(s.user_id) === String(actor.id) && clean_(s.token) !== token) {
      deleteRec_('sessions', CFG.SESSION_HEADERS, 'token', s.token);
    }
  });

  audit_('passwordChange', actor, 'เปลี่ยนรหัสผ่าน (session อื่นถูกออกจากระบบ)');
  return ok_({});
}

function audit_(action, actor, detail) {
  if (!actor) return;
  try {
    appendRec_('audit_log', CFG.AUDIT_HEADERS, {
      id: nextId_('audit_log', CFG.AUDIT_HEADERS),
      at: new Date().toISOString(),
      user_id: actor.id,
      username: actor.username,
      role: actor.role,
      action: clean_(action),
      detail: clean_(detail)
    });
  } catch (e) {
    // audit ไม่ควรทำให้การบันทึกหลักล้มเหลว
  }
}

function apiAuditList_() {
  var rows = table_('audit_log', CFG.AUDIT_HEADERS).slice().reverse().slice(0, 300);
  return ok_({ entries: rows });
}
