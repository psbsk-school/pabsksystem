/**
 * bskpa-system — Phase 2B
 * แต่งตั้งกรรมการ (eval_assignments) + ประเมินรอบ 1/2 (evaluations, eval_scores)
 * + ดูผลของครูตามสวิตช์ view1_open/view2_open
 * กติกาดึงมาจาก admin/assign_committees.php, committee/evaluate.php,
 * committee/save_evaluation.php, committee/dashboard.php, teacher/results.php เดิม
 */

var EVAL_ALLOWED_PERSONNEL = ['teacher', 'deputy', 'staff'];
var EVAL_EXEMPT_POSITION = 'ผู้อำนวยการ';
var EVAL_POSITION_ORDER = {
  'ผู้อำนวยการ': 0, 'รองผู้อำนวยการ': 1, 'ครู': 2,
  'ครูผู้ช่วย': 3, 'ครูผู้สอน': 4, 'ครูพี่เลี้ยง': 5
};

function round2_(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

function numOrNull_(v) {
  if (v === '' || v === null || v === undefined) return null;
  var n = Number(v);
  return isNaN(n) ? null : n;
}

function nameKey_(u) {
  return clean_(u.first_name) + '|' + clean_(u.last_name);
}

function publicAssignment_(r) {
  if (!r) return null;
  return {
    id: parseInt(r.id, 10) || 0,
    user_id: parseInt(r.user_id, 10) || 0,
    fiscal_year_id: parseInt(r.fiscal_year_id, 10) || 0,
    committee_id: parseInt(r.committee_id, 10) || 0,
    seq: parseInt(r.seq, 10) || 0
  };
}

function publicCriterion_(r) {
  if (!r) return null;
  return {
    id: parseInt(r.id, 10) || 0,
    track: clean_(r.track),
    part: parseInt(r.part, 10) || 0,
    code: clean_(r.code),
    title: clean_(r.title),
    max_points: Number(r.max_points) || 0,
    sort_order: parseInt(r.sort_order, 10) || 0
  };
}

function publicEvaluation_(r) {
  if (!r) return null;
  return {
    id: parseInt(r.id, 10) || 0,
    pa_submission_id: parseInt(r.pa_submission_id, 10) || 0,
    committee_id: parseInt(r.committee_id, 10) || 0,
    round: parseInt(r.round, 10) || 0,
    score: numOrNull_(r.score),
    workload_pass: numOrNull_(r.workload_pass),
    part1_score: numOrNull_(r.part1_score),
    part2_score: numOrNull_(r.part2_score),
    comment: clean_(r.comment),
    strengths: clean_(r.strengths),
    improvements: clean_(r.improvements),
    other_comments: clean_(r.other_comments),
    status: clean_(r.status),
    evaluated_at: clean_(r.evaluated_at)
  };
}

function adminCounts_() {
  var map = {
    users: CFG.USER_HEADERS,
    sessions: CFG.SESSION_HEADERS,
    settings: CFG.SETTINGS_HEADERS,
    fiscal_years: CFG.FISCAL_HEADERS,
    pa_submissions: CFG.SUBMISSION_HEADERS,
    eval_criteria: CFG.CRITERIA_HEADERS,
    evaluations: CFG.EVAL_HEADERS,
    eval_scores: CFG.EVAL_SCORE_HEADERS,
    eval_assignments: CFG.ASSIGN_HEADERS,
    comp2_scores: CFG.COMP2_SCORE_HEADERS,
    comp2_assignments: CFG.COMP2_ASSIGN_HEADERS,
    comp3_scores: CFG.COMP3_SCORE_HEADERS,
    comp3_assignments: CFG.COMP3_ASSIGN_HEADERS
  };
  var out = {};
  Object.keys(map).forEach(function (k) { out[k] = table_(k, map[k]).length; });
  return out;
}

function fiscalYearsDesc_() {
  return table_('fiscal_years', CFG.FISCAL_HEADERS).map(function (r) {
    var id = parseInt(r.id, 10) || 0;
    r.subs = table_('pa_submissions', CFG.SUBMISSION_HEADERS).filter(function (s) {
      return parseInt(s.fiscal_year_id, 10) === id;
    }).length;
    return publicFiscal_(r);
  }).sort(function (a, b) {
    return clean_(b.year_name).localeCompare(clean_(a.year_name));
  });
}

function validPersonnel_(u) {
  return !!u && clean_(u.status) === 'active' &&
    EVAL_ALLOWED_PERSONNEL.indexOf(clean_(u.role)) !== -1 &&
    clean_(u.position) !== EVAL_EXEMPT_POSITION;
}

function validCommittee_(u) {
  return !!u && clean_(u.status) === 'active' && clean_(u.role) === 'committee';
}

function deleteAssignments_(userId, yearId, seq) {
  var wantSeq = parseInt(seq, 10) || 0;
  table_('eval_assignments', CFG.ASSIGN_HEADERS).forEach(function (a) {
    if (parseInt(a.user_id, 10) === userId && parseInt(a.fiscal_year_id, 10) === yearId &&
        (!wantSeq || parseInt(a.seq, 10) === wantSeq)) {
      deleteRec_('eval_assignments', CFG.ASSIGN_HEADERS, 'id', a.id);
    }
  });
}

function appendAssignment_(userId, yearId, committeeId, seq) {
  appendRec_('eval_assignments', CFG.ASSIGN_HEADERS, {
    id: nextId_('eval_assignments', CFG.ASSIGN_HEADERS),
    user_id: userId,
    fiscal_year_id: yearId,
    committee_id: committeeId,
    seq: seq
  });
}

function findAssignment_(userId, yearId, committeeId) {
  var rows = table_('eval_assignments', CFG.ASSIGN_HEADERS);
  for (var i = 0; i < rows.length; i++) {
    if (parseInt(rows[i].user_id, 10) === userId &&
        parseInt(rows[i].fiscal_year_id, 10) === yearId &&
        parseInt(rows[i].committee_id, 10) === committeeId) return rows[i];
  }
  return null;
}

function findSubmission_(userId, yearId) {
  var rows = table_('pa_submissions', CFG.SUBMISSION_HEADERS);
  for (var i = 0; i < rows.length; i++) {
    if (parseInt(rows[i].user_id, 10) === userId &&
        parseInt(rows[i].fiscal_year_id, 10) === yearId) return rows[i];
  }
  return null;
}

function findEvaluation_(submissionId, committeeId, round) {
  var rows = table_('evaluations', CFG.EVAL_HEADERS);
  for (var i = 0; i < rows.length; i++) {
    if (parseInt(rows[i].pa_submission_id, 10) === submissionId &&
        parseInt(rows[i].committee_id, 10) === committeeId &&
        parseInt(rows[i].round, 10) === round) return rows[i];
  }
  return null;
}

function criteriaFor_(track) {
  return table_('eval_criteria', CFG.CRITERIA_HEADERS)
    .filter(function (c) { return clean_(c.track) === track; })
    .sort(function (a, b) {
      var pa = parseInt(a.part, 10) || 0, pb = parseInt(b.part, 10) || 0;
      if (pa !== pb) return pa - pb;
      var sa = parseInt(a.sort_order, 10) || 0, sb = parseInt(b.sort_order, 10) || 0;
      if (sa !== sb) return sa - sb;
      return (parseInt(a.id, 10) || 0) - (parseInt(b.id, 10) || 0);
    });
}

function roundOpen_(fy, round) {
  if (!fy) return false;
  return round === 1 ? Number(fy.round1_open) === 1 : Number(fy.round2_open) === 1;
}

/* ---------- staff/admin: ข้อมูลแต่งตั้ง ---------- */
function apiAssignmentData_() {
  var assignments = table_('eval_assignments', CFG.ASSIGN_HEADERS).map(publicAssignment_);
  var byUser = {};
  assignments.forEach(function (a) {
    if (!byUser[a.user_id]) byUser[a.user_id] = {};
    byUser[a.user_id][a.seq] = a.committee_id;
  });

  var personnel = table_('users', CFG.USER_HEADERS)
    .filter(validPersonnel_)
    .map(function (u) {
      var pub = publicUser_(u);
      pub.slots = byUser[pub.id] || {};
      return pub;
    })
    .sort(function (a, b) { return a.name.localeCompare(b.name, 'th'); });

  var committees = table_('users', CFG.USER_HEADERS)
    .filter(validCommittee_)
    .map(publicUser_)
    .sort(function (a, b) { return a.username.localeCompare(b.username); });

  var cmap = {};
  committees.forEach(function (c) { cmap[c.id] = c.name; });

  return ok_({
    years: fiscalYearsDesc_(),
    personnel: personnel,
    committees: committees,
    committee_names: cmap,
    assignments: assignments
  });
}

function assignmentYear_(v) {
  var id = parseInt(v, 10) || 0;
  var fy = id ? getRec_('fiscal_years', CFG.FISCAL_HEADERS, 'id', id) : null;
  if (!fy) throw new ApiError_('ไม่พบปีงบประมาณที่ระบุ');
  return parseInt(fy.id, 10);
}

function assignmentPersonnel_(v) {
  var id = parseInt(v, 10) || 0;
  var u = getRec_('users', CFG.USER_HEADERS, 'id', id);
  if (!validPersonnel_(u)) throw new ApiError_('ไม่พบครู/บุคลากรที่ระบุ (ต้อง active และไม่ใช่ตำแหน่งผู้อำนวยการ)');
  return u;
}

function assignmentCommittee_(v) {
  var id = parseInt(v, 10) || 0;
  var u = getRec_('users', CFG.USER_HEADERS, 'id', id);
  if (!validCommittee_(u)) throw new ApiError_('ไม่พบกรรมการที่ระบุ (ต้อง active)');
  return u;
}

function apiAssignmentSaveSlots_(b) {
  var yid = assignmentYear_(b.fiscal_year_id);
  var u = assignmentPersonnel_(b.user_id);
  var slots = [];
  for (var seq = 1; seq <= 3; seq++) {
    var cid = parseInt(b['c' + seq], 10) || 0;
    if (!cid) throw new ApiError_('กรุณาเลือกกรรมการให้ครบ 3 คน (ขาด slot ' + seq + ')');
    var c = assignmentCommittee_(cid);
    if (nameKey_(c) === nameKey_(u)) {
      throw new ApiError_('กรรมการคนที่ ' + seq + ' ชื่อซ้ำกับผู้รับการประเมิน — ประเมินตัวเองไม่ได้');
    }
    slots.push(cid);
  }
  var uniq = {};
  slots.forEach(function (cid) { uniq[cid] = 1; });
  if (Object.keys(uniq).length !== 3) throw new ApiError_('กรรมการทั้ง 3 คนต้องไม่ซ้ำกัน');

  deleteAssignments_(parseInt(u.id, 10), yid, 0);
  slots.forEach(function (cid, i) { appendAssignment_(parseInt(u.id, 10), yid, cid, i + 1); });
  return ok_({ user_id: parseInt(u.id, 10), fiscal_year_id: yid, saved: 3 });
}

function apiAssignmentClear_(b) {
  var yid = assignmentYear_(b.fiscal_year_id);
  var uid = parseInt(b.user_id, 10) || 0;
  var before = table_('eval_assignments', CFG.ASSIGN_HEADERS).filter(function (a) {
    return parseInt(a.user_id, 10) === uid && parseInt(a.fiscal_year_id, 10) === yid;
  }).length;
  deleteAssignments_(uid, yid, 0);
  return ok_({ user_id: uid, fiscal_year_id: yid, deleted: before });
}

function apiAssignmentSaveOne_(b) {
  var yid = assignmentYear_(b.fiscal_year_id);
  var uid = parseInt(b.user_id, 10) || 0;
  var u = assignmentPersonnel_(uid);
  var cid = parseInt(b.committee_id, 10) || 0;
  var c = assignmentCommittee_(cid);
  var seq = parseInt(b.seq, 10) || 0;
  if (seq < 1 || seq > 3) throw new ApiError_('slot ต้องเป็น 1 (ประธาน), 2 หรือ 3 (กรรมการ)');
  if (nameKey_(c) === nameKey_(u)) throw new ApiError_('ชื่อกรรมการซ้ำกับผู้รับการประเมิน — ประเมินตัวเองไม่ได้');

  var dup = findAssignment_(uid, yid, cid);
  if (dup && parseInt(dup.seq, 10) !== seq) {
    throw new ApiError_('กรรมการคนนี้เป็น slot ' + parseInt(dup.seq, 10) + ' ของคนนี้อยู่แล้ว (1 คนเป็นได้ slot เดียว)');
  }
  deleteAssignments_(uid, yid, seq);
  appendAssignment_(uid, yid, cid, seq);
  return ok_({ user_id: uid, fiscal_year_id: yid, committee_id: cid, seq: seq });
}

function apiAssignmentSaveBulk_(b) {
  var yid = assignmentYear_(b.fiscal_year_id);
  var cid = parseInt(b.committee_id, 10) || 0;
  var c = assignmentCommittee_(cid);
  var seq = parseInt(b.seq, 10) || 0;
  if (seq < 1 || seq > 3) throw new ApiError_('slot ต้องเป็น 1 (ประธาน), 2 หรือ 3 (กรรมการ)');
  var ids = Array.isArray(b.user_ids) ? b.user_ids : [];
  var uids = [];
  ids.forEach(function (v) {
    var id = parseInt(v, 10) || 0;
    if (id && uids.indexOf(id) === -1) uids.push(id);
  });
  if (!uids.length) throw new ApiError_('ไม่มีรายชื่อที่เลือก (อย่างน้อย 1 คน)');

  var okCount = 0, skip = 0, self = 0;
  uids.forEach(function (uid) {
    var u = getRec_('users', CFG.USER_HEADERS, 'id', uid);
    if (!validPersonnel_(u)) { skip++; return; }
    if (nameKey_(u) === nameKey_(c)) { self++; return; }
    var dup = findAssignment_(uid, yid, cid);
    if (dup && parseInt(dup.seq, 10) !== seq) { skip++; return; }
    if (dup) return;
    deleteAssignments_(uid, yid, seq);
    appendAssignment_(uid, yid, cid, seq);
    okCount++;
  });
  return ok_({
    fiscal_year_id: yid, committee_id: cid, seq: seq,
    saved: okCount, skipped: skip, self_skipped: self
  });
}

/* ---------- committee: งานของฉัน ---------- */
function apiCommitteeTasks_(b, me) {
  var cid = me.id;
  var assigns = table_('eval_assignments', CFG.ASSIGN_HEADERS).filter(function (a) {
    return parseInt(a.committee_id, 10) === cid;
  });
  var userMap = {}, fyMap = {}, subMap = {}, evMap = {};
  table_('users', CFG.USER_HEADERS).forEach(function (u) {
    userMap[parseInt(u.id, 10) || 0] = u;
  });
  table_('fiscal_years', CFG.FISCAL_HEADERS).forEach(function (fy) {
    fyMap[parseInt(fy.id, 10) || 0] = fy;
  });
  table_('pa_submissions', CFG.SUBMISSION_HEADERS).forEach(function (s) {
    subMap[(parseInt(s.user_id, 10) || 0) + '|' + (parseInt(s.fiscal_year_id, 10) || 0)] = s;
  });
  table_('evaluations', CFG.EVAL_HEADERS).forEach(function (e) {
    evMap[(parseInt(e.pa_submission_id, 10) || 0) + '|' +
      (parseInt(e.committee_id, 10) || 0) + '|' + (parseInt(e.round, 10) || 0)] = e;
  });

  var rows = [];
  assigns.forEach(function (a) {
    var uid = parseInt(a.user_id, 10) || 0;
    var yid = parseInt(a.fiscal_year_id, 10) || 0;
    var u = userMap[uid];
    var fy = fyMap[yid];
    if (!u || !fy) return;
    var sub = subMap[uid + '|' + yid] || null;
    var sid = sub ? parseInt(sub.id, 10) : 0;
    var ev1 = sid ? (evMap[sid + '|' + cid + '|1'] || null) : null;
    var ev2 = sid ? (evMap[sid + '|' + cid + '|2'] || null) : null;
    var pub = publicUser_(u);
    rows.push({
      seq: parseInt(a.seq, 10) || 0,
      submission_id: sid,
      user_id: uid,
      fiscal_year_id: yid,
      year_name: clean_(fy.year_name),
      is_active: Number(fy.is_active) === 1,
      round1_open: Number(fy.round1_open) === 1,
      round2_open: Number(fy.round2_open) === 1,
      name: pub.name,
      position: pub.position,
      academic_standing: pub.academic_standing,
      grade_level: pub.grade_level,
      pa_agreement_link: sub ? clean_(sub.pa_agreement_link) : '',
      report_1_link: sub ? clean_(sub.report_1_link) : '',
      report_2_link: sub ? clean_(sub.report_2_link) : '',
      ev1: ev1 ? publicEvaluation_(ev1) : null,
      ev2: ev2 ? publicEvaluation_(ev2) : null
    });
  });

  rows.sort(function (a, b) {
    if (a.is_active !== b.is_active) return a.is_active ? -1 : 1;
    if (a.year_name !== b.year_name) return a.year_name < b.year_name ? 1 : -1;
    var oa = EVAL_POSITION_ORDER[a.position] === undefined ? 99 : EVAL_POSITION_ORDER[a.position];
    var ob = EVAL_POSITION_ORDER[b.position] === undefined ? 99 : EVAL_POSITION_ORDER[b.position];
    if (oa !== ob) return oa - ob;
    if (a.academic_standing !== b.academic_standing) return a.academic_standing < b.academic_standing ? 1 : -1;
    var ga = a.grade_level.join('|').toLowerCase();
    var gb = b.grade_level.join('|').toLowerCase();
    if (ga !== gb) return ga < gb ? -1 : 1;
    return a.name < b.name ? -1 : (a.name > b.name ? 1 : 0);
  });
  return ok_({ rows: rows });
}

/* ---------- committee: ฟอร์มประเมิน ---------- */
function apiEvalGet_(b, me) {
  var subId = parseInt(b.submission_id, 10) || 0;
  var round = parseInt(b.round, 10) || 0;
  if (!subId || (round !== 1 && round !== 2)) throw new ApiError_('ข้อมูลรายการประเมินไม่ถูกต้อง');

  var sub = getRec_('pa_submissions', CFG.SUBMISSION_HEADERS, 'id', subId);
  if (!sub) throw new ApiError_('ไม่พบข้อมูล PA ที่ระบุ');
  var uid = parseInt(sub.user_id, 10) || 0;
  var yid = parseInt(sub.fiscal_year_id, 10) || 0;
  var asg = findAssignment_(uid, yid, me.id);
  if (!asg) throw new ApiError_('ท่านไม่ได้รับมอบหมายให้ประเมินคนนี้', 403);

  var u = getRec_('users', CFG.USER_HEADERS, 'id', uid);
  var fy = getRec_('fiscal_years', CFG.FISCAL_HEADERS, 'id', yid);
  if (!u || !fy) throw new ApiError_('ไม่พบข้อมูลผู้รับการประเมินหรือปีงบ');

  var track = CFG.DIRECTOR_POSITIONS.indexOf(clean_(u.position)) !== -1 ? 'executive' : 'teacher';
  var criteria = criteriaFor_(track).map(publicCriterion_);
  var ev = findEvaluation_(subId, me.id, round);
  var levels = {};
  if (ev) {
    table_('eval_scores', CFG.EVAL_SCORE_HEADERS).forEach(function (s) {
      if (parseInt(s.evaluation_id, 10) === parseInt(ev.id, 10)) {
        levels[String(parseInt(s.criterion_id, 10))] = parseInt(s.level, 10) || 0;
      }
    });
  }
  var pub = publicUser_(u);
  return ok_({
    submission_id: subId,
    round: round,
    round_open: roundOpen_(fy, round),
    year_name: clean_(fy.year_name),
    seq: parseInt(asg.seq, 10) || 0,
    evaluatee: { id: pub.id, name: pub.name, position: pub.position, track: track },
    track_label: track === 'executive' ? 'สายผู้บริหารสถานศึกษา (ผอ./รอง ผอ.)' : 'สายครู',
    criteria: criteria,
    levels: levels,
    evaluation: ev ? publicEvaluation_(ev) : null
  });
}

function apiEvalSave_(b, me) {
  var subId = parseInt(b.submission_id, 10) || 0;
  var round = parseInt(b.round, 10) || 0;
  if (!subId || (round !== 1 && round !== 2)) throw new ApiError_('ข้อมูลรายการประเมินไม่ถูกต้อง');

  var sub = getRec_('pa_submissions', CFG.SUBMISSION_HEADERS, 'id', subId);
  if (!sub) throw new ApiError_('ไม่พบข้อมูล PA ที่ระบุ');
  var uid = parseInt(sub.user_id, 10) || 0;
  var yid = parseInt(sub.fiscal_year_id, 10) || 0;
  if (!findAssignment_(uid, yid, me.id)) throw new ApiError_('ท่านไม่ได้รับมอบหมายให้ประเมินคนนี้', 403);
  var u = getRec_('users', CFG.USER_HEADERS, 'id', uid);
  var fy = getRec_('fiscal_years', CFG.FISCAL_HEADERS, 'id', yid);
  if (!fy) throw new ApiError_('ไม่พบปีงบประมาณ');
  if (!roundOpen_(fy, round)) {
    throw new ApiError_('รอบ ' + round + ' ของปีงบ ' + clean_(fy.year_name) + ' ปิดรับการประเมินแล้ว (ติดต่อ admin)');
  }

  var workload = parseInt(b.workload, 10);
  if (workload !== 0 && workload !== 1) {
    throw new ApiError_('กรุณาเลือกภาระงาน (เป็นไปตาม / ไม่เป็นไปตาม ก.ค.ศ.)');
  }
  var track = CFG.DIRECTOR_POSITIONS.indexOf(clean_(u.position)) !== -1 ? 'executive' : 'teacher';
  var crit = criteriaFor_(track);
  var levels = b.levels && typeof b.levels === 'object' ? b.levels : {};
  if (Object.keys(levels).length !== crit.length) {
    throw new ApiError_('ให้คะแนนยังไม่ครบทุกข้อ (' + Object.keys(levels).length + '/' + crit.length + ')');
  }

  var part1 = 0, part2 = 0, rows = [];
  crit.forEach(function (c) {
    var cid = parseInt(c.id, 10) || 0;
    var lv = parseInt(levels[String(cid)], 10) || 0;
    if (lv < 1 || lv > 4) throw new ApiError_('มีข้อที่ยังไม่ได้ให้คะแนนหรือไม่ถูกต้อง (ข้อ ' + clean_(c.code) + ')');
    var pts = round2_(lv / 4 * (Number(c.max_points) || 0));
    rows.push({ criterion_id: cid, level: lv, points: pts });
    if (parseInt(c.part, 10) === 1) part1 += pts; else part2 += pts;
  });
  part1 = round2_(part1);
  part2 = round2_(part2);
  var total = round2_(part1 + part2);
  var passed = workload === 1 && total >= 70;

  var existing = findEvaluation_(subId, me.id, round);
  var eid = existing ? parseInt(existing.id, 10) : (nextId_('evaluations', CFG.EVAL_HEADERS) || 1);
  var header = {
    pa_submission_id: subId,
    committee_id: me.id,
    round: round,
    score: total,
    workload_pass: workload,
    part1_score: part1,
    part2_score: part2,
    comment: clean_(b.comment),
    strengths: clean_(b.strengths),
    improvements: clean_(b.improvements),
    other_comments: clean_(b.other_comments),
    status: 'evaluated',
    evaluated_at: new Date().toISOString()
  };
  if (existing) {
    updateRec_('evaluations', CFG.EVAL_HEADERS, 'id', eid, header);
  } else {
    header.id = eid;
    appendRec_('evaluations', CFG.EVAL_HEADERS, header);
  }

  table_('eval_scores', CFG.EVAL_SCORE_HEADERS).forEach(function (s) {
    if (parseInt(s.evaluation_id, 10) === eid) deleteRec_('eval_scores', CFG.EVAL_SCORE_HEADERS, 'id', s.id);
  });
  rows.forEach(function (r) {
    appendRec_('eval_scores', CFG.EVAL_SCORE_HEADERS, {
      id: nextId_('eval_scores', CFG.EVAL_SCORE_HEADERS),
      evaluation_id: eid,
      criterion_id: r.criterion_id,
      level: r.level,
      points: r.points
    });
  });

  return ok_({
    score: total,
    part1_score: part1,
    part2_score: part2,
    passed: passed,
    criteria_saved: rows.length,
    evaluation: publicEvaluation_(getRec_('evaluations', CFG.EVAL_HEADERS, 'id', eid))
  });
}

/* ---------- teacher/deputy: ผลของฉัน ---------- */
function apiResultsGet_(b, me) {
  var years = fiscalYearsDesc_();
  var yid = parseInt(b.year, 10) || 0;
  var fy = null;
  for (var i = 0; i < years.length; i++) {
    if ((yid && years[i].id === yid) || (!yid && years[i].is_active)) { fy = years[i]; break; }
  }
  if (!fy && years.length) fy = years[0];
  if (!fy) return ok_({ year: null, years: years, has_submission: false, rounds: {} });

  var sub = findSubmission_(me.id, fy.id);
  var rows = [];
  if (sub) {
    var sid = parseInt(sub.id, 10);
    var assigns = table_('eval_assignments', CFG.ASSIGN_HEADERS).filter(function (a) {
      return parseInt(a.user_id, 10) === me.id && parseInt(a.fiscal_year_id, 10) === fy.id;
    });
    var seqOf = {};
    assigns.forEach(function (a) { seqOf[parseInt(a.committee_id, 10)] = parseInt(a.seq, 10) || 0; });

    table_('evaluations', CFG.EVAL_HEADERS).forEach(function (e) {
      if (parseInt(e.pa_submission_id, 10) !== sid || clean_(e.status) !== 'evaluated') return;
      var cid = parseInt(e.committee_id, 10) || 0;
      var c = getRec_('users', CFG.USER_HEADERS, 'id', cid);
      var pub = c ? publicUser_(c) : null;
      var ev = publicEvaluation_(e);
      ev.committee_name = pub ? pub.name : ('#' + cid);
      ev.seq = seqOf[cid] || 0;
      ev.passed = ev.workload_pass === 1 && ev.score !== null && ev.score >= 70;
      rows.push(ev);
    });
  }
  rows.sort(function (a, b) {
    if (a.round !== b.round) return a.round - b.round;
    if (a.seq !== b.seq) return a.seq - b.seq;
    return a.committee_name < b.committee_name ? -1 : 1;
  });

  var rounds = {};
  [1, 2].forEach(function (r) {
    var list = rows.filter(function (x) { return x.round === r; });
    var sum = 0;
    list.forEach(function (x) { sum += x.score || 0; });
    rounds[r] = {
      view_open: r === 1 ? !!fy.view1_open : !!fy.view2_open,
      rows: list,
      avg: list.length ? round2_(sum / list.length) : null,
      all_pass: list.length > 0 && list.every(function (x) { return x.passed; }),
      count: list.length
    };
  });
  var fresh = getRec_('fiscal_years', CFG.FISCAL_HEADERS, 'id', fy.id);
  return ok_({
    year: publicFiscal_(fresh),
    years: years,
    has_submission: !!sub,
    rounds: rounds,
    comp2: c2MyResultData_(me.id, parseInt(fy.id, 10)),
    comp3: c3MyResultData_(me.id, parseInt(fy.id, 10))
  });
}
