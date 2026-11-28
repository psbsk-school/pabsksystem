/**
 * bskpa-system — Phase 2H: สิทธิ์จัดการของ staff (allowlist ที่ admin กำหนด)
 *
 * หลักการ:
 * - admin จัดการได้ทุกอย่าง (เหมือนเดิม)
 * - staff จัดการได้เฉพาะ id ที่มีแถวใน Sheet `staff_grants` ตรงกับ staff_id ของตน
 * - staff แก้ได้เท่านั้น (เพิ่ม/ลบ/เปลี่ยน role-status/รีเซ็ตรหัส/อัปโหลดลายเซ็น ไม่ได้)
 * - เป้าหมายฝ่ายบุคลากรต้องเป็น role=teacher เท่านั้น; ฝ่ายกรรมการต้องเป็น role=committee
 */

function staffGrantRows_() {
  return table_('staff_grants', CFG.STAFF_GRANT_HEADERS);
}

function hasStaffGrant_(actor, targetId, scope) {
  if (!actor) return false;
  var role = clean_(actor.role);
  if (role === 'admin') return true;
  if (role !== 'staff') return false;
  var tid = parseInt(targetId, 10);
  if (!tid) return false;
  var rows = staffGrantRows_();
  for (var i = 0; i < rows.length; i++) {
    if (parseInt(rows[i].staff_id, 10) === parseInt(actor.id, 10) &&
        parseInt(rows[i].target_id, 10) === tid &&
        clean_(rows[i].scope) === scope) {
      return true;
    }
  }
  return false;
}

function staffGrantIds_(actor, scope) {
  var rows = staffGrantRows_();
  var out = [];
  for (var i = 0; i < rows.length; i++) {
    if (parseInt(rows[i].staff_id, 10) === parseInt(actor.id, 10) &&
        clean_(rows[i].scope) === scope) {
      out.push(parseInt(rows[i].target_id, 10));
    }
  }
  return out;
}

function hasAnyStaffGrant_(staffId) {
  var rows = staffGrantRows_();
  for (var i = 0; i < rows.length; i++) {
    if (parseInt(rows[i].staff_id, 10) === parseInt(staffId, 10)) return true;
  }
  return false;
}

/** แนบแฟล็ก can_manage ให้เฉพาะ response login/me (ไม่แตะ publicUser_ ทั่วไป) */
function withManagerFlag_(u) {
  var o = publicUser_(u);
  if (!o) return null;
  var role = clean_(u.role);
  o.can_manage = role === 'admin' || (role === 'staff' && hasAnyStaffGrant_(o.id));
  return o;
}

function apiGrantList_(b, actor) {
  var rows = staffGrantRows_();
  rows.forEach(function (r) {
    r.id = parseInt(r.id, 10) || 0;
    r.staff_id = parseInt(r.staff_id, 10) || 0;
    r.target_id = parseInt(r.target_id, 10) || 0;
    r.note = clean_(r.note);
  });
  return ok_({ grants: rows });
}

function apiGrantAdd_(b, actor) {
  var staffId = parseInt(b.staff_id, 10);
  var targetId = parseInt(b.target_id, 10);
  var scope = clean_(b.scope);

  if (!staffId || !targetId) throw new ApiError_('กรุณาเลือก staff และเป้าหมายให้ครบ');
  if (['personnel', 'committee'].indexOf(scope) === -1) throw new ApiError_('ประเภทสิทธิ์ไม่ถูกต้อง');

  var staff = getRec_('users', CFG.USER_HEADERS, 'id', staffId);
  if (!staff || clean_(staff.role) !== 'staff' || clean_(staff.status) !== 'active') {
    throw new ApiError_('ต้องเลือกบัญชี staff ที่ใช้งานอยู่เท่านั้น');
  }
  var target = getRec_('users', CFG.USER_HEADERS, 'id', targetId);
  if (!target) throw new ApiError_('ไม่พบเป้าหมายที่ระบุ');

  if (scope === 'personnel') {
    if (clean_(target.role) !== 'teacher') {
      throw new ApiError_('เป้าหมายฝ่ายบุคลากรต้องเป็นครู (role=teacher) เท่านั้น');
    }
    if (staffId === targetId) throw new ApiError_('staff ไม่สามารถกำหนดสิทธิ์ให้ตัวเองได้');
  } else {
    if (clean_(target.role) !== 'committee') {
      throw new ApiError_('เป้าหมายฝ่ายกรรมการต้องเป็นกรรมการ (role=committee) เท่านั้น');
    }
  }

  var dup = staffGrantRows_().some(function (r) {
    return parseInt(r.staff_id, 10) === staffId &&
      parseInt(r.target_id, 10) === targetId &&
      clean_(r.scope) === scope;
  });
  if (dup) throw new ApiError_('มีสิทธิ์นี้อยู่แล้ว');

  var rec = {
    id: nextId_('staff_grants', CFG.STAFF_GRANT_HEADERS),
    staff_id: staffId,
    target_id: targetId,
    scope: scope,
    note: clean_(b.note).substring(0, 200),
    created_at: new Date().toISOString(),
    created_by: actor.id
  };
  appendRec_('staff_grants', CFG.STAFF_GRANT_HEADERS, rec);
  return ok_({ grant: rec });
}

function apiGrantRemove_(b) {
  var id = parseInt(b.id, 10);
  if (!id) throw new ApiError_('ไม่ระบุสิทธิ์ที่ต้องการลบ');
  if (!deleteRec_('staff_grants', CFG.STAFF_GRANT_HEADERS, 'id', id)) {
    throw new ApiError_('ไม่พบสิทธิ์ที่ระบุ');
  }
  return ok_({});
}
