/**
 * bskpa-system — Phase 2A
 * ปีงบประมาณ (CRUD/สวิตช์) + ส่ง PA (teacher/deputy) + ติดตาม (admin/staff)
 * กติกาดึงมาจาก admin/fiscal_years.php, teacher/save_pa.php, staff/tracking.php เดิม
 */

function activeFiscal_() {
  var rows = table_('fiscal_years', CFG.FISCAL_HEADERS);
  for (var i = 0; i < rows.length; i++) {
    if (Number(rows[i].is_active) === 1) return rows[i];
  }
  return null;
}

function dateText_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, 'Asia/Bangkok', 'yyyy-MM-dd');
  var s = clean_(v);
  var m = s.match(/^(\d{4}-\d{2}-\d{2})/);
  return m ? m[1] : s;
}

function publicFiscal_(r) {
  if (!r) return null;
  return {
    id: parseInt(r.id, 10) || 0,
    year_name: clean_(r.year_name),
    start_date: dateText_(r.start_date),
    end_date: dateText_(r.end_date),
    is_active: Number(r.is_active) === 1,
    round1_open: Number(r.round1_open) === 1,
    round2_open: Number(r.round2_open) === 1,
    view1_open: Number(r.view1_open) === 1,
    view2_open: Number(r.view2_open) === 1,
    subs: r.subs === undefined ? null : parseInt(r.subs, 10) || 0
  };
}

function publicSubmission_(r) {
  if (!r) return null;
  return {
    id: parseInt(r.id, 10) || 0,
    user_id: parseInt(r.user_id, 10) || 0,
    fiscal_year_id: parseInt(r.fiscal_year_id, 10) || 0,
    pa_agreement_link: clean_(r.pa_agreement_link),
    report_1_link: clean_(r.report_1_link),
    report_2_link: clean_(r.report_2_link),
    updated_at: clean_(r.updated_at)
  };
}

function validDate_(s) {
  return s === '' || /^\d{4}-\d{2}-\d{2}$/.test(s);
}

function apiFiscalSave_(b) {
  var id = parseInt(b.id, 10) || 0;
  var existing = id ? getRec_('fiscal_years', CFG.FISCAL_HEADERS, 'id', id) : null;
  var sd = clean_(b.start_date);
  var ed = clean_(b.end_date);
  if (!validDate_(sd) || !validDate_(ed)) throw new ApiError_('รูปแบบวันที่ไม่ถูกต้อง (ปปปป-ดด-วว)');
  if (sd && ed && sd > ed) throw new ApiError_('วันเริ่มต้องไม่เกินวันสิ้นสุด');

  if (existing) {
    updateRec_('fiscal_years', CFG.FISCAL_HEADERS, 'id', id, { start_date: sd, end_date: ed });
    return ok_({ year: publicFiscal_(getRec_('fiscal_years', CFG.FISCAL_HEADERS, 'id', id)) });
  }

  var year = clean_(b.year_name);
  if (!/^\d{4}$/.test(year)) throw new ApiError_('ชื่อปีงบต้องเป็นตัวเลข 4 หลัก (เช่น 2570)');
  var dup = table_('fiscal_years', CFG.FISCAL_HEADERS).some(function (r) { return clean_(r.year_name) === year; });
  if (dup) throw new ApiError_('ชื่อปีงบนี้มีอยู่ในระบบแล้ว');

  var rec = {
    id: nextId_('fiscal_years', CFG.FISCAL_HEADERS),
    year_name: year, start_date: sd, end_date: ed,
    is_active: 0, round1_open: 0, round2_open: 0, view1_open: 0, view2_open: 0
  };
  appendRec_('fiscal_years', CFG.FISCAL_HEADERS, rec);
  return ok_({ year: publicFiscal_(rec) });
}

function apiFiscalActivate_(b) {
  var id = parseInt(b.id, 10) || 0;
  var target = getRec_('fiscal_years', CFG.FISCAL_HEADERS, 'id', id);
  if (!target) throw new ApiError_('ไม่พบปีงบที่ระบุ');
  var rows = table_('fiscal_years', CFG.FISCAL_HEADERS);
  rows.forEach(function (r) {
    var v = parseInt(r.id, 10) === id ? 1 : 0;
    if (Number(r.is_active) !== v) {
      updateRec_('fiscal_years', CFG.FISCAL_HEADERS, 'id', r.id, { is_active: v });
    }
  });
  return ok_({ year: publicFiscal_(getRec_('fiscal_years', CFG.FISCAL_HEADERS, 'id', id)) });
}

function apiFiscalToggle_(b) {
  var id = parseInt(b.id, 10) || 0;
  var field = clean_(b.field);
  var allowed = ['round1_open', 'round2_open', 'view1_open', 'view2_open'];
  if (allowed.indexOf(field) === -1) throw new ApiError_('สวิตช์ไม่ถูกต้อง');
  var r = getRec_('fiscal_years', CFG.FISCAL_HEADERS, 'id', id);
  if (!r) throw new ApiError_('ไม่พบปีงบที่ระบุ');
  var patch = {};
  patch[field] = Number(r[field]) === 1 ? 0 : 1;
  updateRec_('fiscal_years', CFG.FISCAL_HEADERS, 'id', id, patch);
  return ok_({ year: publicFiscal_(getRec_('fiscal_years', CFG.FISCAL_HEADERS, 'id', id)) });
}

function apiFiscalDelete_(b) {
  var id = parseInt(b.id, 10) || 0;
  if (!getRec_('fiscal_years', CFG.FISCAL_HEADERS, 'id', id)) throw new ApiError_('ไม่พบปีงบที่ระบุ');
  var used = table_('pa_submissions', CFG.SUBMISSION_HEADERS).some(function (s) {
    return parseInt(s.fiscal_year_id, 10) === id;
  });
  if (used) throw new ApiError_('ลบไม่ได้: ปีนี้มีข้อมูล PA ผูกอยู่แล้ว');
  deleteRec_('fiscal_years', CFG.FISCAL_HEADERS, 'id', id);
  return ok_({});
}

function cleanLink_(v) {
  var s = clean_(v);
  if (!s) return '';
  if (s.length > 500) throw new ApiError_('ลิงก์ยาวเกิน 500 ตัวอักษร');
  if (!/^https?:\/\//i.test(s)) s = 'https://' + s;
  if (!/^https?:\/\/[^\s/?#]+(?:[/?#][^\s]*)?$/i.test(s)) throw new ApiError_('ลิงก์ไม่ถูกต้อง (ต้องเป็น URL)');
  return s;
}

function apiPaGet_(b, me) {
  var fy = activeFiscal_();
  if (!fy) return ok_({ year: null, submission: null });
  var found = null;
  var rows = table_('pa_submissions', CFG.SUBMISSION_HEADERS);
  for (var i = 0; i < rows.length; i++) {
    if (parseInt(rows[i].user_id, 10) === me.id && parseInt(rows[i].fiscal_year_id, 10) === parseInt(fy.id, 10)) {
      found = rows[i];
      break;
    }
  }
  return ok_({ year: publicFiscal_(fy), submission: publicSubmission_(found) });
}

function apiPaSave_(b, me) {
  var fy = activeFiscal_();
  if (!fy) throw new ApiError_('ยังไม่มีปีงบ active — ติดต่อ admin ให้ตั้งปี active ก่อน');

  var vals = {
    pa_agreement_link: cleanLink_(b.pa_agreement_link),
    report_1_link: cleanLink_(b.report_1_link),
    report_2_link: cleanLink_(b.report_2_link)
  };
  var yid = parseInt(fy.id, 10);
  var rows = table_('pa_submissions', CFG.SUBMISSION_HEADERS);
  var found = null;
  for (var i = 0; i < rows.length; i++) {
    if (parseInt(rows[i].user_id, 10) === me.id && parseInt(rows[i].fiscal_year_id, 10) === yid) {
      found = rows[i];
      break;
    }
  }
  var stamp = new Date().toISOString();
  if (found) {
    vals.updated_at = stamp;
    updateRec_('pa_submissions', CFG.SUBMISSION_HEADERS, 'id', found.id, vals);
    found = getRec_('pa_submissions', CFG.SUBMISSION_HEADERS, 'id', found.id);
  } else {
    var rec = {
      id: nextId_('pa_submissions', CFG.SUBMISSION_HEADERS),
      user_id: me.id, fiscal_year_id: yid,
      pa_agreement_link: vals.pa_agreement_link,
      report_1_link: vals.report_1_link,
      report_2_link: vals.report_2_link,
      updated_at: stamp
    };
    appendRec_('pa_submissions', CFG.SUBMISSION_HEADERS, rec);
    found = rec;
  }
  var n = [vals.pa_agreement_link, vals.report_1_link, vals.report_2_link].filter(Boolean).length;
  return ok_({ saved: n, submission: publicSubmission_(found) });
}

function apiPaTracking_(b) {
  var years = table_('fiscal_years', CFG.FISCAL_HEADERS);
  var yid = parseInt(b.year, 10) || 0;
  var fy = null;
  for (var i = 0; i < years.length; i++) {
    if ((yid && parseInt(years[i].id, 10) === yid) || (!yid && Number(years[i].is_active) === 1)) {
      fy = years[i];
      break;
    }
  }
  if (!fy && years.length) fy = years[0];
  if (!fy) return ok_({ year: null, rows: [], counts: {} });

  var subs = table_('pa_submissions', CFG.SUBMISSION_HEADERS).filter(function (s) {
    return parseInt(s.fiscal_year_id, 10) === parseInt(fy.id, 10);
  });
  var byUser = {};
  subs.forEach(function (s) { byUser[String(s.user_id)] = s; });

  // ผู้อำนวยการไม่ต้องส่งข้อตกลง PA / รายงาน PA — ไม่แสดงในหน้าติดตาม (กติกาการประเมินอื่นไม่เปลี่ยน)
  var allowed = ['teacher', 'deputy', 'staff'];
  var exemptPosition = 'ผู้อำนวยการ';
  var order = { 'รองผู้อำนวยการ': 1, 'ครู': 2, 'ครูผู้ช่วย': 3, 'ครูผู้สอน': 4, 'ครูพี่เลี้ยง': 5 };
  var rows = table_('users', CFG.USER_HEADERS)
    .filter(function (u) {
      return allowed.indexOf(clean_(u.role)) !== -1 && clean_(u.status) === 'active' &&
        clean_(u.position) !== exemptPosition;
    })
    .map(function (u) {
      var s = byUser[String(parseInt(u.id, 10))] || {};
      var pub = publicUser_(u);
      return {
        id: pub.id,
        name: pub.name,
        position: pub.position,
        academic_standing: pub.academic_standing,
        subject_group: pub.subject_group,
        grade_level: pub.grade_level,
        pa_agreement_link: clean_(s.pa_agreement_link),
        report_1_link: clean_(s.report_1_link),
        report_2_link: clean_(s.report_2_link),
        updated_at: clean_(s.updated_at),
        n: [s.pa_agreement_link, s.report_1_link, s.report_2_link].filter(function (v) { return clean_(v); }).length
      };
    });
  rows.sort(function (a, b) {
    var oa = order[a.position] === undefined ? 99 : order[a.position];
    var ob = order[b.position] === undefined ? 99 : order[b.position];
    if (oa !== ob) return oa - ob;
    if (a.academic_standing !== b.academic_standing) return a.academic_standing < b.academic_standing ? 1 : -1;
    var ga = a.grade_level.join('|').toLowerCase();
    var gb = b.grade_level.join('|').toLowerCase();
    if (ga !== gb) return ga < gb ? -1 : 1;
    return a.name < b.name ? -1 : (a.name > b.name ? 1 : 0);
  });

  var dims = { pa: 'pa_agreement_link', r1: 'report_1_link', r2: 'report_2_link' };
  var counts = {};
  Object.keys(dims).forEach(function (k) {
    var sent = rows.filter(function (r) { return !!r[dims[k]]; }).length;
    counts[k] = { sent: sent, missing: rows.length - sent, total: rows.length };
  });
  return ok_({ year: publicFiscal_(fy), rows: rows, counts: counts });
}

/** admin/staff ลบลิงก์ PA ของปีที่เลือก — เลือกรายคนหรือลบทั้งปี */
function apiPaLinksDelete_(b, actor) {
  var years = table_('fiscal_years', CFG.FISCAL_HEADERS);
  var yid = parseInt(b.year, 10) || 0;
  var fy = null;
  for (var i = 0; i < years.length; i++) {
    if (parseInt(years[i].id, 10) === yid) { fy = years[i]; break; }
  }
  if (!fy) throw new ApiError_('ไม่พบปีงบประมาณที่ระบุ');

  var rows = table_('pa_submissions', CFG.SUBMISSION_HEADERS).filter(function (s) {
    return parseInt(s.fiscal_year_id, 10) === parseInt(fy.id, 10);
  });
  var ids = [];
  if (b.all === true) {
    ids = rows.map(function (s) { return parseInt(s.user_id, 10); });
  } else {
    if (!Array.isArray(b.ids) || !b.ids.length) throw new ApiError_('กรุณาติ๊กเลือกคนที่ต้องการลบลิงก์ก่อน');
    ids = b.ids.map(function (x) { return parseInt(x, 10); }).filter(function (x) { return x > 0; });
    if (!ids.length) throw new ApiError_('กรุณาติ๊กเลือกคนที่ต้องการลบลิงก์ก่อน');
  }
  var hit = rows.filter(function (s) { return ids.indexOf(parseInt(s.user_id, 10)) !== -1; });
  hit.forEach(function (s) {
    deleteRec_('pa_submissions', CFG.SUBMISSION_HEADERS, 'id', s.id);
  });
  audit_('paLinksDelete', actor,
    'ลบลิงก์ PA ปีงบ ' + clean_(fy.year_name) + ' จำนวน ' + hit.length + ' ราย');
  return ok_({ deleted: hit.length, year: publicFiscal_(fy) });
}

/** นำเข้าข้อมูลจริงแบบเติมเพิ่ม เฉพาะ admin (ใช้แทน secret แบบเดียวของ Phase 1) */
function apiAdminUpsert_(b) {
  var allowed = {};
  allowed.users = CFG.USER_HEADERS;
  allowed.fiscal_years = CFG.FISCAL_HEADERS;
  allowed.pa_submissions = CFG.SUBMISSION_HEADERS;
  allowed.eval_criteria = CFG.CRITERIA_HEADERS;
  allowed.evaluations = CFG.EVAL_HEADERS;
  allowed.eval_scores = CFG.EVAL_SCORE_HEADERS;
  allowed.eval_assignments = CFG.ASSIGN_HEADERS;
  allowed.comp2_scores = CFG.COMP2_SCORE_HEADERS;
  allowed.comp2_assignments = CFG.COMP2_ASSIGN_HEADERS;
  allowed.comp3_scores = CFG.COMP3_SCORE_HEADERS;
  allowed.comp3_assignments = CFG.COMP3_ASSIGN_HEADERS;
  var name = clean_(b.table);
  var headers = allowed[name];
  if (!headers) throw new ApiError_('ตารางที่อนุญาตนำเข้าไม่ถูกต้อง', 403);
  var rows = b.rows;
  if (!Array.isArray(rows)) throw new ApiError_('rows ต้องเป็น array');

  // เก็บ map ของ id → row index ไว้ใช้ทั้งคำขอ (เลี่ยง getRec_/updateRec_ อ่าน Sheet ซ้ำทุกแถว)
  var sh = sheet_(name, headers);
  var vals = sh.getDataRange().getValues();
  var idIndex = {};
  for (var s = 1; s < vals.length; s++) idIndex[String(vals[s][0])] = s;
  var next = 0;
  Object.keys(idIndex).forEach(function (k) { next = Math.max(next, parseInt(k, 10) || 0); });

  var added = 0;
  var updated = 0;
  rows.forEach(function (r) {
    var id = parseInt(r.id, 10) || 0;
    var idx = id ? idIndex[String(id)] : undefined;
    if (idx !== undefined) {
      var patch = {};
      headers.forEach(function (h, j) {
        if (h !== 'id' && Object.prototype.hasOwnProperty.call(r, h)) patch[h] = r[h];
      });
      headers.forEach(function (h, j) {
        if (Object.prototype.hasOwnProperty.call(patch, h) && patch[h] !== undefined) {
          vals[idx][j] = cell_(patch[h]);
        }
      });
      updated++;
    } else {
      if (!id) id = ++next;
      var rec = headers.map(function (h) {
        var v = Object.prototype.hasOwnProperty.call(r, h) ? r[h] : '';
        return cell_(v === undefined || v === null ? '' : v);
      });
      rec[0] = id;
      vals.push(rec);
      idIndex[String(id)] = vals.length - 1;
      next = Math.max(next, id);
      added++;
    }
  });
  if (added || updated) {
    var ui = headers.indexOf('username');
    if (ui !== -1) {
      sh.getRange(2, ui + 1, Math.max(1, vals.length - 1), 1).setNumberFormat('@');
    }
    sh.getRange(1, 1, vals.length, headers.length).setValues(vals);
  }
  return ok_({ table: name, added: added, updated: updated });
}
