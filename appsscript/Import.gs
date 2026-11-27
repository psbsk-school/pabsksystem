/**
 * bskpa-system — นำเข้าข้อมูลจริงจาก MariaDB ครั้งแรก
 * เรียกใช้ครั้งเดียวผ่าน Web App action=adminImport พร้อม secret
 */

function apiSettingsList_() {
  var rows = table_('settings', CFG.SETTINGS_HEADERS);
  var out = {};
  rows.forEach(function (r) { out[clean_(r.k)] = clean_(r.v); });
  return ok_({ settings: out });
}

function apiSettingSave_(b) {
  var k = clean_(b.k);
  if (!k) throw new ApiError_('ไม่ระบุรายการตั้งค่า');
  updateRec_('settings', CFG.SETTINGS_HEADERS, 'k', k, {
    k: k, v: clean_(b.v), updated_at: new Date().toISOString()
  });
  var rows = table_('settings', CFG.SETTINGS_HEADERS);
  var exists = rows.some(function (r) { return clean_(r.k) === k; });
  if (!exists) appendRec_('settings', CFG.SETTINGS_HEADERS, {
    k: k, v: clean_(b.v), updated_at: new Date().toISOString()
  });
  return ok_({});
}

function apiFiscalList_() {
  var subs = table_('pa_submissions', CFG.SUBMISSION_HEADERS);
  var years = table_('fiscal_years', CFG.FISCAL_HEADERS).map(function (r) {
    var id = parseInt(r.id, 10);
    r.subs = subs.filter(function (s) { return parseInt(s.fiscal_year_id, 10) === id; }).length;
    return publicFiscal_(r);
  });
  return ok_({ years: years });
}

function apiAdminImport_(b) {
  if (!CFG.IMPORT_SECRET || clean_(b.secret) !== CFG.IMPORT_SECRET) {
    throw new ApiError_('ปิดการนำเข้าข้อมูลแล้ว', 403);
  }

  if (b.replace) {
    clearData_('users', CFG.USER_HEADERS);
    clearData_('sessions', CFG.SESSION_HEADERS);
    clearData_('settings', CFG.SETTINGS_HEADERS);
    clearData_('fiscal_years', CFG.FISCAL_HEADERS);
  }

  var users = b.users || [];
  users.forEach(function (u) {
    var rec = {};
    CFG.USER_HEADERS.forEach(function (h) {
      rec[h] = u[h] === undefined || u[h] === null ? '' : u[h];
    });
    rec.password = hashPw_(u.password_plain, rec.username);
    if (u.signature_upload) rec.signature_path = saveSignature_(u.signature_upload, '');
    if (!rec.created_at) rec.created_at = new Date().toISOString();
    appendRec_('users', CFG.USER_HEADERS, rec);
  });

  (b.settings || []).forEach(function (s) {
    appendRec_('settings', CFG.SETTINGS_HEADERS, {
      k: s.k, v: s.v, updated_at: s.updated_at || new Date().toISOString()
    });
  });

  (b.fiscal_years || []).forEach(function (y) {
    var rec = {};
    CFG.FISCAL_HEADERS.forEach(function (h) {
      rec[h] = y[h] === undefined || y[h] === null ? '' : y[h];
    });
    appendRec_('fiscal_years', CFG.FISCAL_HEADERS, rec);
  });

  return ok_({
    users: users.length,
    settings: (b.settings || []).length,
    years: (b.fiscal_years || []).length,
    totalInSheet: table_('users', CFG.USER_HEADERS).length
  });
}
