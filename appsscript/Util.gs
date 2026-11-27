/**
 * bskpa-system — Utils
 * ฟังก์ชันกลาง: ตอบผลลัพธ์, เขียน/อ่าน Sheet, แฮชรหัส, ตรวจบัตรประชาชน
 */

function ok_(extra) {
  var o = { ok: true };
  if (extra) Object.keys(extra).forEach(function (k) { o[k] = extra[k]; });
  return respond_(o);
}

function fail_(msg, code) {
  return respond_({ ok: false, error: msg, code: code || 400 });
}

function ApiError_(message, code) {
  this.message = message;
  this.code = code || 400;
  this.name = 'ApiError';
}

function respond_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function clean_(v) {
  return v === null || v === undefined ? '' : String(v).trim();
}

function ss_() {
  return SpreadsheetApp.openById(CFG.SHEET_ID);
}

function sheet_(name, headers) {
  var ss = ss_();
  var sh = ss.getSheetByName(name);
  if (!sh) sh = ss.insertSheet(name);
  if (headers && sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  } else if (headers) {
    // เติมหัวคอลัมน์ใหม่ (เช่น updated_at) โดยไม่แตะข้อมูลเดิม
    var cols = Math.max(headers.length, sh.getLastColumn());
    var row = sh.getRange(1, 1, 1, cols).getValues()[0];
    var diff = false;
    for (var i = 0; i < headers.length; i++) {
      if (clean_(row[i]) !== headers[i]) { diff = true; break; }
    }
    if (diff) sh.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  return sh;
}

function clearData_(name, headers) {
  var sh = sheet_(name, headers);
  if (sh.getLastRow() > 1) sh.deleteRows(2, sh.getLastRow() - 1);
}

function cell_(v) {
  if (v === null || v === undefined) return '';
  if (Array.isArray(v)) return v.join('|');
  if (typeof v === 'object') return JSON.stringify(v);
  return v;
}

function table_(name, headers) {
  var sh = sheet_(name, headers);
  var last = sh.getLastRow();
  if (last < 2) return [];
  var vals = sh.getRange(2, 1, last - 1, headers.length).getValues();
  return vals.map(function (row) {
    var o = {};
    headers.forEach(function (h, i) { o[h] = row[i]; });
    return o;
  });
}

function appendRec_(name, headers, rec) {
  var sh = sheet_(name, headers);
  // username อาจมี 0 นำหน้า — บังคับเป็นข้อความก่อนเขียนเสมอ
  var ui = headers.indexOf('username');
  if (ui !== -1 && rec.username !== undefined) {
    sh.getRange(sh.getLastRow() + 1, ui + 1).setNumberFormat('@');
  }
  sh.appendRow(headers.map(function (h) { return cell_(rec[h]); }));
}

function updateRec_(name, headers, key, keyVal, patch) {
  var sh = sheet_(name, headers);
  var vals = sh.getDataRange().getValues();
  var ki = headers.indexOf(key);
  for (var i = 1; i < vals.length; i++) {
    if (String(vals[i][ki]) === String(keyVal)) {
      var ui = headers.indexOf('username');
      if (ui !== -1 && Object.prototype.hasOwnProperty.call(patch, 'username')) {
        sh.getRange(i + 1, ui + 1).setNumberFormat('@');
      }
      headers.forEach(function (h, j) {
        if (Object.prototype.hasOwnProperty.call(patch, h) && patch[h] !== undefined) {
          vals[i][j] = cell_(patch[h]);
        }
      });
      sh.getRange(i + 1, 1, 1, headers.length).setValues([vals[i].slice(0, headers.length)]);
      return true;
    }
  }
  return false;
}

function deleteRec_(name, headers, key, keyVal) {
  var sh = sheet_(name, headers);
  var vals = sh.getDataRange().getValues();
  var ki = headers.indexOf(key);
  for (var i = vals.length - 1; i >= 1; i--) {
    if (String(vals[i][ki]) === String(keyVal)) { sh.deleteRow(i + 1); return true; }
  }
  return false;
}

function getRec_(name, headers, key, keyVal) {
  var rows = table_(name, headers);
  for (var i = 0; i < rows.length; i++) {
    if (String(rows[i][key]) === String(keyVal)) return rows[i];
  }
  return null;
}

function nextId_(name, headers) {
  var rows = table_(name, headers);
  var max = 0;
  rows.forEach(function (r) { max = Math.max(max, parseInt(r.id, 10) || 0); });
  return max + 1;
}

function hashPw_(password, username) {
  var raw = CFG.PASSWORD_SALT + '|' + clean_(username) + '|' + String(password || '');
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, raw, Utilities.Charset.UTF_8);
  return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}

function randomHex_(len) {
  return (Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '')).substring(0, len);
}

function randomToken_() {
  return randomHex_(48);
}

function randomCommitteePassword_() {
  var chars = [];
  for (var i = 0; i < 4; i++) chars.push(String(Math.floor(Math.random() * 10)));
  for (var j = 0; j < 2; j++) chars.push(String.fromCharCode(97 + Math.floor(Math.random() * 26)));
  for (var k = chars.length - 1; k > 0; k--) {
    var r = Math.floor(Math.random() * (k + 1));
    var tmp = chars[k]; chars[k] = chars[r]; chars[r] = tmp;
  }
  return chars.join('');
}

function validThaiId_(v) {
  var s = String(v || '').replace(/\D/g, '');
  if (!/^\d{13}$/.test(s)) return false;
  var sum = 0;
  for (var i = 0; i < 12; i++) sum += parseInt(s.charAt(i), 10) * (13 - i);
  return ((11 - (sum % 11)) % 10) === parseInt(s.charAt(12), 10);
}

function parseMulti_(v) {
  if (Array.isArray(v)) return v.map(clean_).filter(Boolean);
  if (v === null || v === undefined || v === '') return [];
  return String(v).split(/[|;、,]/).map(clean_).filter(Boolean);
}

function parseJsonArray_(v) {
  if (Array.isArray(v)) return v;
  if (!v) return [];
  try {
    var x = JSON.parse(v);
    return Array.isArray(x) ? x : [];
  } catch (e) {
    return parseMulti_(v);
  }
}

function oneOf_(v, list, allowEmpty) {
  var s = clean_(v);
  if (!s) return !!allowEmpty;
  return list.indexOf(s) !== -1;
}

function fullName_(u) {
  return clean_([u.prefix, u.first_name].filter(Boolean).join('') + ' ' + clean_(u.last_name));
}

function publicUser_(u) {
  if (!u) return null;
  var o = {
    id: parseInt(u.id, 10) || 0,
    username: clean_(u.username),
    prefix: clean_(u.prefix),
    first_name: clean_(u.first_name),
    last_name: clean_(u.last_name),
    id_card: clean_(u.id_card),
    personnel_type: clean_(u.personnel_type),
    position: clean_(u.position),
    academic_standing: clean_(u.academic_standing),
    department: parseJsonArray_(u.department),
    subject_group: clean_(u.subject_group),
    grade_level: parseJsonArray_(u.grade_level),
    room: u.room === '' || u.room === null || u.room === undefined ? null : parseInt(u.room, 10),
    salary_rank: clean_(u.salary_rank),
    salary_amount: u.salary_amount === '' || u.salary_amount === null ? null : Number(u.salary_amount),
    is_head_department: Number(u.is_head_department) === 1,
    is_head_grade: Number(u.is_head_grade) === 1,
    committee_position: clean_(u.committee_position),
    signature_path: clean_(u.signature_path),
    role: clean_(u.role),
    status: clean_(u.status),
    created_at: clean_(u.created_at),
    name: fullName_(u)
  };
  return o;
}

function listDriveFiles_() {
  if (!CFG.DRIVE_FOLDER_ID) return [];
  var files = DriveApp.getFolderById(CFG.DRIVE_FOLDER_ID).getFiles();
  var out = [];
  while (files.hasNext()) {
    var f = files.next();
    out.push({ id: f.getId(), name: f.getName(), url: f.getUrl() });
  }
  return out;
}
