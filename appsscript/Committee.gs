/**
 * bskpa-system — กรรมการ (Committee CRUD)
 * กติกาดึงมาจาก admin/save_committee.php, committee_helper.php, committees.php เดิม
 */

function apiCommitteeList_(b, actor) {
  var allowed = actor && clean_(actor.role) === 'staff'
    ? staffGrantIds_(actor, 'committee') : null;
  var out = table_('users', CFG.USER_HEADERS)
    .filter(function (u) { return clean_(u.role) === 'committee'; })
    .map(publicUser_)
    .filter(function (u) { return !allowed || allowed.indexOf(u.id) !== -1; });
  return ok_({ users: out });
}

function apiCommitteeGet_(b, actor) {
  var u = getRec_('users', CFG.USER_HEADERS, 'id', b.id);
  if (!u || clean_(u.role) !== 'committee') throw new ApiError_('ไม่พบกรรมการที่ระบุ');
  if (actor && clean_(actor.role) === 'staff' && !hasStaffGrant_(actor, b.id, 'committee')) {
    throw new ApiError_('คุณไม่มีสิทธิ์แก้ไขกรรมการนี้ (admin ต้องกำหนดสิทธิ์ให้ก่อน)', 403);
  }
  return ok_({ user: publicUser_(u) });
}

function nextCommitteeUsername_() {
  var max = 0;
  table_('users', CFG.USER_HEADERS).forEach(function (u) {
    var m = /^com(\d+)$/.exec(clean_(u.username));
    if (m) max = Math.max(max, parseInt(m[1], 10) || 0);
  });
  for (var n = max + 1; n < max + 30; n++) {
    var name = 'com' + String(n).padStart(3, '0');
    var dup = table_('users', CFG.USER_HEADERS).some(function (u) { return clean_(u.username) === name; });
    if (!dup) return name;
  }
  throw new ApiError_('ไม่สามารถสร้างชื่อผู้ใช้กรรมการได้');
}

function saveSignature_(sig, oldPath) {
  if (!sig || !sig.dataBase64) return clean_(oldPath);
  var bytes;
  try {
    bytes = Utilities.base64Decode(String(sig.dataBase64).replace(/^data:[^;]+;base64,/, ''));
  } catch (e) {
    throw new ApiError_('ไฟล์ลายเซ็นไม่ถูกต้อง');
  }
  if (bytes.length > 2 * 1024 * 1024) throw new ApiError_('ไฟล์ลายเซ็นต้องไม่เกิน 2MB');
  var mime = clean_(sig.mimeType).toLowerCase();
  var ext = mime === 'image/jpeg' ? 'jpg' : mime === 'image/png' ? 'png' : mime === 'image/webp' ? 'webp' : '';
  if (!ext) throw new ApiError_('รองรับเฉพาะไฟล์ JPG, PNG, WEBP');
  var fname = 'sig_' + Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyyMMddHHmmss') + '_' + randomHex_(12) + '.' + ext;
  var blob = Utilities.newBlob(bytes, mime, fname);
  var file = DriveApp.getFolderById(CFG.DRIVE_FOLDER_ID).createFile(blob);
  try { file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}
  deleteSignature_(oldPath);
  return 'https://drive.google.com/uc?export=view&id=' + file.getId();
}

/**
 * Drive ไม่อนุญาตให้ฝังภาพข้ามโดเมน (cross-site) โดยตรง
 * จึงส่งเป็น base64 ผ่าน Web App ให้ frontend แปลงเป็น data URL
 */
function base64FromBytes_(bytes) {
  var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  var out = '';
  var buf = [];
  for (var i = 0; i < bytes.length; i += 3) {
    var b0 = bytes[i] & 0xff;
    var b1 = i + 1 < bytes.length ? bytes[i + 1] & 0xff : 0;
    var b2 = i + 2 < bytes.length ? bytes[i + 2] & 0xff : 0;
    var n = (b0 << 16) | (b1 << 8) | b2;
    buf.push(chars.charAt((n >> 18) & 63), chars.charAt((n >> 12) & 63),
      (i + 1 < bytes.length ? chars.charAt((n >> 6) & 63) : '='),
      (i + 2 < bytes.length ? chars.charAt(n & 63) : '='));
    if (buf.length >= 4000) { out += buf.join(''); buf = []; }
  }
  return out + buf.join('');
}

function apiSignature_(b) {
  var raw = clean_(b.id || b.path);
  var m = /[?&]id=([^&]+)/.exec(raw);
  var id = m ? decodeURIComponent(m[1]) : raw;
  if (!id) throw new ApiError_('ไม่ระบุลายเซ็น');
  var file = DriveApp.getFileById(id);
  var blob = file.getBlob();
  return ok_({
    mime: blob.getContentType(),
    data: base64FromBytes_(blob.getBytes())
  });
}

function deleteSignature_(path) {
  var m = /[?&]id=([^&]+)/.exec(clean_(path));
  if (!m) return;
  try { DriveApp.getFileById(decodeURIComponent(m[1])).setTrashed(true); } catch (e) {}
}

function validateCommittee_(b, existing) {
  var isEdit = !!existing;
  var old = existing || {};
  var v = {};

  v.prefix = clean_(b.prefix);
  if (v.prefix && CFG.PREFIXES.indexOf(v.prefix) === -1) throw new ApiError_('คำนำหน้าไม่ถูกต้อง');
  v.first_name = clean_(b.first_name);
  v.last_name = clean_(b.last_name);
  if (!v.first_name || !v.last_name) throw new ApiError_('กรุณากรอกชื่อและนามสกุล');

  v.committee_position = clean_(b.committee_position);
  if (CFG.COMMITTEE_POSITIONS.indexOf(v.committee_position) === -1) throw new ApiError_('กรุณาเลือกตำแหน่งกรรมการให้ถูกต้อง');

  v.status = clean_(b.status) || 'active';
  if (['active', 'inactive'].indexOf(v.status) === -1) v.status = 'active';

  if (isEdit) {
    v.id = parseInt(old.id, 10);
    v.username = clean_(old.username);
    v.password = clean_(old.password);
    v.created_at = clean_(old.created_at);
    v.id_card = clean_(old.id_card);
    v.personnel_type = clean_(old.personnel_type);
    v.position = clean_(old.position);
    v.academic_standing = clean_(old.academic_standing);
    v.department = clean_(old.department);
    v.subject_group = clean_(old.subject_group);
    v.grade_level = clean_(old.grade_level);
    v.room = clean_(old.room);
    v.salary_rank = clean_(old.salary_rank);
    v.salary_amount = clean_(old.salary_amount);
    v.is_head_department = old.is_head_department;
    v.is_head_grade = old.is_head_grade;
    v.role = 'committee';
    v.signature_path = clean_(old.signature_path);
    if (b.reset_password) {
      v.plainPassword = randomCommitteePassword_();
      v.password = hashPw_(v.plainPassword, v.username);
    }
  } else {
    v.id = nextId_('users', CFG.USER_HEADERS);
    v.username = nextCommitteeUsername_();
    v.plainPassword = randomCommitteePassword_();
    v.password = hashPw_(v.plainPassword, v.username);
    v.created_at = new Date().toISOString();
    v.id_card = ''; v.personnel_type = ''; v.position = ''; v.academic_standing = '';
    v.department = ''; v.subject_group = ''; v.grade_level = ''; v.room = '';
    v.salary_rank = ''; v.salary_amount = '';
    v.is_head_department = 0; v.is_head_grade = 0;
    v.role = 'committee';
    v.signature_path = '';
  }

  v.signature_path = saveSignature_(b.signature, v.signature_path);
  return v;
}

function apiCommitteeSave_(b, actor) {
  var existing = null;
  if (b.id) {
    existing = getRec_('users', CFG.USER_HEADERS, 'id', b.id);
    if (!existing || clean_(existing.role) !== 'committee') throw new ApiError_('ไม่พบกรรมการที่ระบุ');
  }

  // staff: แก้ชื่อ/ตำแหน่งกรรมการได้เท่านั้น — ห้ามเปลี่ยนสถานะ/รหัส/ลายเซ็น/เพิ่มรายใหม่
  if (actor && clean_(actor.role) === 'staff') {
    if (!existing) throw new ApiError_('staff ไม่สามารถเพิ่มกรรมการใหม่ได้', 403);
    if (!hasStaffGrant_(actor, b.id, 'committee')) {
      throw new ApiError_('คุณไม่มีสิทธิ์แก้ไขกรรมการนี้ (admin ต้องกำหนดสิทธิ์ให้ก่อน)', 403);
    }
    b = Object.assign({}, b);
    b.status = clean_(existing.status) || 'active';
    b.reset_password = false;
    b.signature = null;
  }

  var v = validateCommittee_(b, existing);

  var rec = {
    id: v.id, username: v.username, password: v.password, prefix: v.prefix,
    first_name: v.first_name, last_name: v.last_name, id_card: v.id_card,
    personnel_type: v.personnel_type, position: v.position,
    academic_standing: v.academic_standing, department: v.department,
    subject_group: v.subject_group, grade_level: v.grade_level, room: v.room,
    salary_rank: v.salary_rank, salary_amount: v.salary_amount,
    is_head_department: v.is_head_department, is_head_grade: v.is_head_grade,
    committee_position: v.committee_position, signature_path: v.signature_path,
    role: 'committee', status: v.status, created_at: v.created_at
  };

  if (existing) updateRec_('users', CFG.USER_HEADERS, 'id', v.id, rec);
  else appendRec_('users', CFG.USER_HEADERS, rec);

  var out = { user: publicUser_(rec) };
  if (v.plainPassword) out.credentials = { username: v.username, password: v.plainPassword };
  return ok_(out);
}

function apiCommitteeDelete_(b, actor) {
  if (!actor || clean_(actor.role) !== 'admin') {
    throw new ApiError_('เฉพาะผู้ดูแลระบบที่ลบกรรมการได้', 403);
  }
  var u = getRec_('users', CFG.USER_HEADERS, 'id', b.id);
  if (!u || clean_(u.role) !== 'committee') throw new ApiError_('ไม่พบกรรมการที่ระบุ');
  deleteSignature_(u.signature_path);
  deleteRec_('users', CFG.USER_HEADERS, 'id', b.id);
  return ok_({});
}
