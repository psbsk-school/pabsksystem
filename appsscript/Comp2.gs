/**
 * bskpa-system — Phase 2C
 * องค์ประกอบที่ 2: แต่งตั้งผู้ประเมินรายตอน + matrix ให้คะแนน + ภาพรวม/ผลของฉัน
 * กติกาดึงมาจาก comp2_lib.php, comp2.php, admin/assign_comp2.php,
 * admin/comp2.php, teacher/results.php เดิม
 */

var C2_EVALUATE_ROLES = ['teacher', 'deputy', 'director', 'admin'];
var C2_EE_ROLES = ['teacher', 'deputy'];
var C2_DIRECTOR_POSITION = 'ผู้อำนวยการ';

function c2Round1_(n) {
  return Math.round((Number(n) || 0) * 10) / 10;
}

function c2Int_(v) {
  var n = parseInt(v, 10);
  return isNaN(n) ? 0 : n;
}

function c2NumOrNull_(v) {
  if (v === '' || v === null || v === undefined) return null;
  var n = Number(v);
  return isNaN(n) ? null : n;
}

function c2Kind_(u) {
  if (!u) return '';
  var role = clean_(u.role);
  return role === 'deputy' || role === 'teacher' ? role : '';
}

function c2NormGrades_(v) {
  var arr = Array.isArray(v) ? v : parseJsonArray_(v);
  var out = [];
  arr.forEach(function (x) {
    var s = clean_(x);
    if (s === 'อ.1' || s === 'อ.2' || s === 'อ.3') s = 'อนุบาล';
    if (s && out.indexOf(s) === -1) out.push(s);
  });
  return out;
}

function c2GradesOverlap_(a, b) {
  var ga = c2NormGrades_(a);
  var gb = c2NormGrades_(b);
  for (var i = 0; i < ga.length; i++) {
    if (gb.indexOf(ga[i]) !== -1) return true;
  }
  return false;
}

function c2SameId_(a, b) {
  return !!a && !!b && c2Int_(a.id) === c2Int_(b.id) && c2Int_(a.id) > 0;
}

function c2IsDirector_(u) {
  return !!u && clean_(u.role) === 'director' && clean_(u.position) === C2_DIRECTOR_POSITION;
}

function c2Limits_(kind, part) {
  if (part === 'part1') return 1;
  return kind === 'teacher' ? 2 : 1;
}

/** [ok, reason] — ตรวจสิทธิ์ตามบทบาทอย่างเดียว (ยังไม่เช็กการแต่งตั้ง) */
function c2Eligible_(ev, ee, part) {
  if (c2SameId_(ev, ee)) return [false, 'ประเมินตัวเองไม่ได้'];
  if (!ev) return [false, 'ไม่พบข้อมูลผู้ประเมิน'];
  if (clean_(ev.role) === 'admin') return [true, 'ผู้ดูแลระบบ'];
  var kind = c2Kind_(ee);
  if (!kind) return [false, 'คนนี้ไม่อยู่ในกลุ่มประเมินองค์ประกอบที่ 2'];
  if (c2IsDirector_(ev)) return [true, 'ผู้อำนวยการโรงเรียน'];

  if (kind === 'deputy') {
    return c2IsDirector_(ev)
      ? [true, 'ผู้อำนวยการโรงเรียน']
      : [false, 'รองผู้อำนวยการต้องให้ผู้อำนวยการประเมิน'];
  }

  if (part === 'part1') {
    if (Number(ev.is_head_department) === 1) {
      var ed = parseJsonArray_(ev.department);
      var td = parseJsonArray_(ee.department);
      var hitDept = false;
      ed.forEach(function (x) { if (td.indexOf(x) !== -1) hitDept = true; });
      if (ed.length && td.length && !hitDept) return [false, 'หัวหน้าคนละกลุ่มงานกับครูคนนี้'];
      return [true, 'หัวหน้ากลุ่มงาน'];
    }
    if (clean_(ev.role) === 'deputy') {
      var dd = parseJsonArray_(ev.department);
      var cd = parseJsonArray_(ee.department);
      var depHit = false;
      dd.forEach(function (x) { if (cd.indexOf(x) !== -1) depHit = true; });
      if (dd.length && cd.length && depHit) return [true, 'รองกลุ่มงาน'];
      return [false, 'ตอนที่ 1 ของครูต้องให้หัวหน้ากลุ่มงานหรือรองกลุ่มงานที่สังกัดตรงกันประเมิน'];
    }
    return [false, 'ตอนที่ 1 ของครูต้องให้หัวหน้ากลุ่มงานประเมิน'];
  }

  if (clean_(ev.role) === 'deputy') {
    var eg = parseJsonArray_(ev.grade_level);
    var tg = parseJsonArray_(ee.grade_level);
    if (!eg.length) return [false, 'รองผู้อำนวยการท่านนี้ยังไม่ระบุสายชั้นที่รับผิดชอบ'];
    if (!tg.length || !c2GradesOverlap_(eg, tg)) {
      return [false, 'รองสายชั้นรับผิดชอบคนละสายชั้นกับครูคนนี้'];
    }
    return [true, 'รองสายชั้น'];
  }
  if (Number(ev.is_head_grade) === 1) {
    var hg = parseJsonArray_(ev.grade_level);
    var kg = parseJsonArray_(ee.grade_level);
    if (hg.length && kg.length && !c2GradesOverlap_(hg, kg)) {
      return [false, 'หัวหน้าคนละสายชั้นกับครูคนนี้'];
    }
    return [true, 'หัวหน้าสายชั้น'];
  }
  return [false, 'ตอนที่ 2 ของครูต้องให้รองผู้อำนวยการหรือหัวหน้าสายชั้นประเมิน'];
}

/** [ok, reason] — บทบาท + ได้รับแต่งตั้ง (admin ข้ามการแต่งตั้ง) */
function c2Can_(ev, ee, part, assigned) {
  var e = c2Eligible_(ev, ee, part);
  if (!e[0]) return e;
  if (clean_(ev.role) !== 'admin' && !assigned) {
    return [false, 'ยังไม่ได้รับแต่งตั้งให้ประเมินตอนนี้ (ติดต่อ admin)'];
  }
  return [true, e[1]];
}

/** คำอธิบายระดับคะแนน (ข้อความต้นฉบับจาก comp2_lib.php) */
function c2Levels_(part, kind) {
  if (part === 'part1' && kind === 'teacher') {
    return [
      { level: 6, label: 'ดีเด่น', desc: 'มีผลงานโดดเด่นระดับภาค/ประเทศ และหรือมีหลายรางวัล หรือรางวัลอื่น ๆ ที่สร้างชื่อเสียงให้โรงเรียนอย่างโดดเด่นเชิงประจักษ์ (เช่น ผลสอบระดับชาติที่ได้รับการยอมรับ) และหรือเป็นผู้ขับเคลื่อนงานให้เกิดผลงานต่อสถานศึกษาอย่างชัดเจนเป็นรูปธรรม' },
      { level: 5, label: 'ดีมาก', desc: 'มีผลงานระดับเขต (ชนะเลิศเหรียญทอง/รางวัลชนะเลิศ) และหรือส่งผลงานอย่างต่อเนื่องหลายรายการ และหรือเป็นผู้ขับเคลื่อนงานทำให้เกิดผลงานในสายชั้นอย่างชัดเจน และหรือมีผลงานหรือรางวัลอื่น ๆ ที่สร้างชื่อเสียงให้สถานศึกษา' },
      { level: 4, label: 'ดี', desc: 'ผลงานระดับเขต (รองชนะเลิศ/เหรียญทองแดง) ผลงานเข้าร่วมจะไม่นับ และหรือผลงานการจัดการเรียนการสอนได้รับการยอมรับจากผู้ปกครองอย่างชัดเจน' },
      { level: 3, label: 'พอใช้', desc: 'มีผลงานระดับเครือข่ายสถานศึกษา' },
      { level: 2, label: 'ค่อนข้างพอใช้', desc: 'มีผลงานน้อย หรือไม่มีผลงานชัดเจน (ไม่ส่งผลงานเข้าร่วมการแข่งขัน)' },
      { level: 1, label: 'ค่อนข้างพอใช้', desc: 'มีผลงานน้อย หรือไม่มีผลงานชัดเจน (ไม่ส่งผลงานเข้าร่วมการแข่งขัน)' }
    ];
  }
  if (part === 'part1') {
    return [
      { level: 6, label: 'ดีเด่น', desc: 'เป็นผู้นำหลัก/ผู้ขับเคลื่อนสำคัญ ทำให้เกิดผลงานระดับประเทศ/ภาค หรือยกระดับโรงเรียนอย่างชัดเจน' },
      { level: 5, label: 'ดีมาก', desc: 'มีบทบาทสำคัญในการสนับสนุนจนเกิดผลงานระดับเขต/จังหวัด หรือมีผลลัพธ์เด่น' },
      { level: 4, label: 'ดี', desc: 'มีบทบาทร่วมในการดำเนินงาน สนับสนุนอย่างต่อเนื่อง ทำให้เกิดผลงานของโรงเรียน' },
      { level: 3, label: 'ค่อนข้างดี', desc: 'มีส่วนร่วมในงาน สนับสนุนตามบทบาท แต่ยังไม่เห็นผลลัพธ์ชัดเจน' },
      { level: 2, label: 'ค่อนข้างพอใช้', desc: 'มีส่วนร่วมบ้างเป็นครั้งคราว หรือเฉพาะงานที่ได้รับมอบหมาย' },
      { level: 1, label: 'ค่อนข้างพอใช้', desc: 'มีส่วนร่วมบ้างเป็นครั้งคราว หรือเฉพาะงานที่ได้รับมอบหมาย' }
    ];
  }
  return [
    { level: 4, label: 'ดีเด่น', desc: 'อุทิศเวลาอย่างต่อเนื่อง มีส่วนร่วมทั้งในและนอกเวลาราชการ เป็นกลไกสำคัญที่ขับเคลื่อนกิจกรรมของสถานศึกษาให้สำเร็จลุล่วง' },
    { level: 3, label: 'ดีมาก', desc: 'ทุ่มเทเวลาในการปฏิบัติงานเพื่อส่วนร่วม นอกเหนือจากภารกิจหลัก เข้าร่วมกิจกรรมส่วนใหญ่ มีความรับผิดชอบสูง' },
    { level: 2, label: 'ดี', desc: 'ปฏิบัติหน้าที่เข้าร่วมกิจกรรมตามที่ได้รับมอบหมาย' },
    { level: 1, label: 'พอใช้', desc: 'เข้าร่วมบ้าง ไม่สม่ำเสมอ หรือหลีกเลี่ยงบางภารกิจ' }
  ];
}

function c2Final_(p1, p2) {
  if (p1 === null || p2 === null) return { total: null, final: null };
  var total = c2Round1_(Number(p1) + Number(p2));
  return { total: total, final: Math.min(10, Math.ceil(total / 2) * 2) };
}

/** part1 = ค่าเดียว, part2 = ค่าเฉลี่ย (ตาม comp2_summary เดิม) */
function c2SummaryRows_(rows) {
  var p1 = [], p2 = [];
  rows.forEach(function (r) {
    var v = c2NumOrNull_(r.score);
    if (v === null) return;
    if (clean_(r.part) === 'part1') p1.push(v);
    else if (clean_(r.part) === 'part2') p2.push(v);
  });
  var v1 = p1.length ? p1[0] : null;
  var v2 = p2.length ? c2Round1_(p2.reduce(function (a, b) { return a + b; }, 0) / p2.length) : null;
  var fin = c2Final_(v1, v2);
  return {
    part1: v1, part2: v2, count1: p1.length, count2: p2.length,
    total: fin.total, final: fin.final
  };
}

function c2PublicAssignment_(r) {
  if (!r) return null;
  return {
    id: c2Int_(r.id),
    user_id: c2Int_(r.user_id),
    fiscal_year_id: c2Int_(r.fiscal_year_id),
    part: clean_(r.part),
    evaluator_id: c2Int_(r.evaluator_id)
  };
}

function c2PublicScore_(r) {
  if (!r) return null;
  return {
    id: c2Int_(r.id),
    user_id: c2Int_(r.user_id),
    fiscal_year_id: c2Int_(r.fiscal_year_id),
    part: clean_(r.part),
    evaluator_id: c2Int_(r.evaluator_id),
    score: c2NumOrNull_(r.score),
    note: clean_(r.note)
  };
}

function c2ResolveYear_(v, allowActive) {
  var id = c2Int_(v);
  var years = table_('fiscal_years', CFG.FISCAL_HEADERS);
  for (var i = 0; i < years.length; i++) {
    if ((id && c2Int_(years[i].id) === id) || (!id && allowActive && Number(years[i].is_active) === 1)) {
      return years[i];
    }
  }
  if (!id && allowActive && years.length) return years[0];
  throw new ApiError_('ไม่พบปีงบประมาณที่ระบุ');
}

function c2Evaluatee_(v) {
  var id = c2Int_(v);
  var u = getRec_('users', CFG.USER_HEADERS, 'id', id);
  if (!u || clean_(u.status) !== 'active' || C2_EE_ROLES.indexOf(clean_(u.role)) === -1) {
    throw new ApiError_('คนนี้ไม่อยู่ในกลุ่มประเมินองค์ประกอบที่ 2 (ต้องเป็นครู/รองผอ. ที่ใช้งานอยู่)');
  }
  return publicUser_(u);
}

function c2Evaluator_(v) {
  var id = c2Int_(v);
  var u = getRec_('users', CFG.USER_HEADERS, 'id', id);
  if (!u || clean_(u.status) !== 'active') throw new ApiError_('ไม่พบผู้ประเมินที่ระบุ (ต้องใช้งานอยู่)');
  var role = clean_(u.role);
  var pub = publicUser_(u);
  var ok = (role === 'director' && clean_(pub.position) === C2_DIRECTOR_POSITION) ||
    role === 'deputy' || Number(pub.is_head_department) === 1 || Number(pub.is_head_grade) === 1;
  if (!ok) throw new ApiError_('ผู้ประเมินต้องเป็น ผอ. / รองผอ. / หัวหน้ากลุ่มงาน / หัวหน้าสายชั้น');
  return pub;
}

function c2ParseEvaluator_(raw) {
  var s = clean_(raw);
  var m = s.match(/^(\d+)(?::(grade|dept))?$/);
  if (!m) throw new ApiError_('ผู้ประเมินไม่ถูกต้อง');
  return { id: parseInt(m[1], 10), mode: m[2] || '' };
}

function c2CheckMode_(ev, mode, part) {
  if (mode && clean_(ev.role) !== 'deputy') throw new ApiError_('โหมดรองฯ ใช้กับรองผู้อำนวยการเท่านั้น');
  if (mode === 'grade') {
    if (!parseJsonArray_(ev.grade_level).length) throw new ApiError_('รองคนนี้ไม่มีสายชั้นที่รับผิดชอบ');
    if (part !== 'part2') throw new ApiError_('รองสายชั้นประเมินได้เฉพาะตอนที่ 2');
  }
  if (mode === 'dept') {
    if (!parseJsonArray_(ev.department).length) throw new ApiError_('รองคนนี้ไม่มีกลุ่มงานที่รับผิดชอบ');
    if (part !== 'part1') throw new ApiError_('รองกลุ่มงานประเมินได้เฉพาะตอนที่ 1');
  }
}

function c2EvaluatorCats_(ev) {
  var cats = [];
  if (clean_(ev.role) === 'director' && clean_(ev.position) === C2_DIRECTOR_POSITION) cats.push('ผอ.');
  if (clean_(ev.role) === 'deputy') {
    var g = parseJsonArray_(ev.grade_level);
    var d = parseJsonArray_(ev.department);
    if (g.length) cats.push('รองสายชั้น');
    if (d.length) cats.push('รองกลุ่มงาน');
    if (!cats.length) cats.push('รองฯ');
  }
  if (Number(ev.is_head_department) === 1) cats.push('หน.กลุ่ม');
  if (Number(ev.is_head_grade) === 1) cats.push('หน.สายชั้น');
  return cats;
}

function c2EvaluatorOptions_(ev) {
  var id = c2Int_(ev.id);
  var cats = c2EvaluatorCats_(ev);
  var out = [];
  if (clean_(ev.role) === 'deputy' && cats.indexOf('รองสายชั้น') !== -1 && cats.indexOf('รองกลุ่มงาน') !== -1) {
    out.push({
      value: id + ':grade', evaluator_id: id, mode: 'grade',
      label: fullName_(ev) + ' [รองสายชั้น: ' + parseJsonArray_(ev.grade_level).join(', ') + ']'
    });
    out.push({
      value: id + ':dept', evaluator_id: id, mode: 'dept',
      label: fullName_(ev) + ' [รองกลุ่มงาน: ' + parseJsonArray_(ev.department).join(', ') + ']'
    });
    return out;
  }
  out.push({ value: String(id), evaluator_id: id, mode: '', label: fullName_(ev) + ' [' + cats.join('/') + ']' });
  return out;
}

function c2FindAssignment_(uid, yid, part, eid) {
  var rows = table_('comp2_assignments', CFG.COMP2_ASSIGN_HEADERS);
  for (var i = 0; i < rows.length; i++) {
    if (c2Int_(rows[i].user_id) === uid && c2Int_(rows[i].fiscal_year_id) === yid &&
        clean_(rows[i].part) === part && c2Int_(rows[i].evaluator_id) === eid) return rows[i];
  }
  return null;
}

function c2CountAssignments_(uid, yid, part) {
  return table_('comp2_assignments', CFG.COMP2_ASSIGN_HEADERS).filter(function (a) {
    return c2Int_(a.user_id) === uid && c2Int_(a.fiscal_year_id) === yid && clean_(a.part) === part;
  }).length;
}

function c2AppendAssignment_(uid, yid, part, eid) {
  appendRec_('comp2_assignments', CFG.COMP2_ASSIGN_HEADERS, {
    id: nextId_('comp2_assignments', CFG.COMP2_ASSIGN_HEADERS),
    user_id: uid, fiscal_year_id: yid, part: part, evaluator_id: eid
  });
}

function c2ScoresFor_(uid, yid) {
  return table_('comp2_scores', CFG.COMP2_SCORE_HEADERS).filter(function (s) {
    return c2Int_(s.user_id) === uid && c2Int_(s.fiscal_year_id) === yid;
  });
}

function c2FindScore_(uid, yid, part, eid) {
  var rows = c2ScoresFor_(uid, yid);
  for (var i = 0; i < rows.length; i++) {
    if (clean_(rows[i].part) === part && c2Int_(rows[i].evaluator_id) === eid) return rows[i];
  }
  return null;
}

function c2ProgressData_() {
  var assignments = table_('comp2_assignments', CFG.COMP2_ASSIGN_HEADERS);
  var years = table_('fiscal_years', CFG.FISCAL_HEADERS);
  var users = table_('users', CFG.USER_HEADERS).filter(function (u) {
    return clean_(u.status) === 'active' && C2_EE_ROLES.indexOf(clean_(u.role)) !== -1;
  });
  var progress = {};
  var counts = {};
  years.forEach(function (fy) {
    var yid = c2Int_(fy.id);
    var st = { total: 0, full: 0, p1done: 0, p2done: 0, none: 0, partial: 0 };
    users.forEach(function (u) {
      var uid = c2Int_(u.id);
      var part1 = 0, part2 = 0;
      assignments.forEach(function (a) {
        if (c2Int_(a.user_id) !== uid || c2Int_(a.fiscal_year_id) !== yid) return;
        if (clean_(a.part) === 'part1') part1++;
        else if (clean_(a.part) === 'part2') part2++;
      });
      var need2 = c2Limits_(c2Kind_(publicUser_(u)), 'part2');
      var p1ok = part1 >= 1, p2ok = part2 >= need2;
      st.total++;
      if (p1ok) st.p1done++;
      if (p2ok) st.p2done++;
      if (p1ok && p2ok) st.full++;
      else if (part1 + part2 > 0) st.partial++;
      else st.none++;
      progress[uid + '|' + yid] = { c1: part1, c2: part2, need2: need2, full: p1ok && p2ok };
    });
    counts[String(yid)] = st;
  });
  return { progress: progress, counts: counts };
}

function c2MyResultData_(uid, yid) {
  var rows = c2ScoresFor_(uid, yid).map(c2PublicScore_);
  var users = table_('users', CFG.USER_HEADERS);
  var uname = {};
  users.forEach(function (u) { uname[c2Int_(u.id)] = fullName_(u); });
  rows.forEach(function (r) {
    r.part_label = r.part === 'part1' ? 'ตอนที่ 1 (เต็ม 6)' : 'ตอนที่ 2 (เต็ม 4)';
    r.evaluator_name = uname[r.evaluator_id] || ('#' + r.evaluator_id);
  });
  rows.sort(function (a, b) {
    if (a.part !== b.part) return a.part < b.part ? -1 : 1;
    return a.evaluator_name < b.evaluator_name ? -1 : (a.evaluator_name > b.evaluator_name ? 1 : 0);
  });
  return { rows: rows, summary: c2SummaryRows_(rows) };
}

/* ---------- admin/staff: ข้อมูลแต่งตั้ง ---------- */
function apiComp2Data_() {
  var years = fiscalYearsDesc_();
  var users = table_('users', CFG.USER_HEADERS).filter(function (u) {
    return clean_(u.status) === 'active';
  }).map(publicUser_);
  var ee = users.filter(function (u) { return C2_EE_ROLES.indexOf(u.role) !== -1; })
    .sort(function (a, b) { return a.name.localeCompare(b.name, 'th'); });
  var ev = users.filter(function (u) {
    return (u.role === 'director' && u.position === C2_DIRECTOR_POSITION) ||
      u.role === 'deputy' || Number(u.is_head_department) === 1 || Number(u.is_head_grade) === 1;
  }).sort(function (a, b) { return a.name.localeCompare(b.name, 'th'); }).map(function (u) {
    u.cats = c2EvaluatorCats_(u);
    return u;
  });

  var candidates = {};
  ee.forEach(function (eeRow) {
    var key = String(eeRow.id);
    candidates[key] = { part1: [], part2: [] };
    ev.forEach(function (evRow) {
      c2EvaluatorOptions_(evRow).forEach(function (opt) {
        ['part1', 'part2'].forEach(function (part) {
          if (opt.mode === 'grade' && part !== 'part2') return;
          if (opt.mode === 'dept' && part !== 'part1') return;
          var chk = c2Eligible_(evRow, eeRow, part);
          // c2Eligible_ / c2Can_ return [ok, reason] — ต้องอ่าน chk[0], ไม่ใช่ chk.ok
          if (chk[0]) candidates[key][part].push({
            value: opt.value, evaluator_id: opt.evaluator_id, mode: opt.mode,
            label: opt.label, reason: chk[1]
          });
        });
      });
    });
  });

  var pg = c2ProgressData_();
  return ok_({
    years: years,
    evaluatees: ee,
    evaluators: ev,
    assignments: table_('comp2_assignments', CFG.COMP2_ASSIGN_HEADERS).map(c2PublicAssignment_),
    candidates: candidates,
    progress: pg.progress,
    progress_counts: pg.counts,
    limits: { part1: 1, teacher_part2: 2, deputy_part2: 1 }
  });
}

function c2Part_(v) {
  var p = clean_(v);
  if (p !== 'part1' && p !== 'part2') throw new ApiError_('ตอนไม่ถูกต้อง');
  return p;
}

function apiComp2AssignAdd_(b) {
  var fy = c2ResolveYear_(b.fiscal_year_id, false);
  var uid = c2Int_(b.user_id);
  var ee = c2Evaluatee_(uid);
  var part = c2Part_(b.part);
  var sel = c2ParseEvaluator_(b.evaluator_id);
  var ev = c2Evaluator_(sel.id);
  c2CheckMode_(ev, sel.mode, part);
  if (c2SameId_(ev, ee)) throw new ApiError_('ประเมินตัวเองไม่ได้');
  var chk = c2Eligible_(ev, ee, part);
  if (!chk[0]) throw new ApiError_('ใช้คนนี้ไม่ได้: ' + chk[1]);
  var yid = c2Int_(fy.id);
  var limit = c2Limits_(c2Kind_(ee), part);
  if (c2CountAssignments_(uid, yid, part) >= limit) {
    throw new ApiError_('ตอนนี้ครบจำนวนแล้ว (สูงสุด ' + limit + ' คน) — ถอดคนเดิมก่อน');
  }
  if (c2FindAssignment_(uid, yid, part, c2Int_(ev.id))) throw new ApiError_('รายการนี้มีอยู่แล้ว');
  c2AppendAssignment_(uid, yid, part, c2Int_(ev.id));
  return ok_({ saved: 1, user_id: uid, fiscal_year_id: yid, part: part, evaluator_id: c2Int_(ev.id) });
}

function apiComp2AssignDelete_(b) {
  var fy = c2ResolveYear_(b.fiscal_year_id, false);
  var aid = c2Int_(b.id);
  var rows = table_('comp2_assignments', CFG.COMP2_ASSIGN_HEADERS);
  var found = null;
  rows.forEach(function (a) {
    if (c2Int_(a.id) === aid && c2Int_(a.fiscal_year_id) === c2Int_(fy.id)) found = a;
  });
  if (!found) throw new ApiError_('ไม่พบรายการที่ระบุ');
  deleteRec_('comp2_assignments', CFG.COMP2_ASSIGN_HEADERS, 'id', aid);
  return ok_({ deleted: 1, id: aid });
}

function apiComp2AssignBulk_(b) {
  var fy = c2ResolveYear_(b.fiscal_year_id, false);
  var part = c2Part_(b.part);
  var sel = c2ParseEvaluator_(b.evaluator_id);
  var ev = c2Evaluator_(sel.id);
  c2CheckMode_(ev, sel.mode, part);
  var ids = Array.isArray(b.user_ids) ? b.user_ids : [];
  var uids = [];
  ids.forEach(function (v) {
    var id = c2Int_(v);
    if (id && uids.indexOf(id) === -1) uids.push(id);
  });
  if (!uids.length) throw new ApiError_('ยังไม่ได้ติ๊กเลือกผู้รับการประเมิน');
  var yid = c2Int_(fy.id);
  var saved = 0, skipped = 0, self = 0, full = 0, notAllowed = 0;
  uids.forEach(function (uid) {
    var u = getRec_('users', CFG.USER_HEADERS, 'id', uid);
    var pub = u && clean_(u.status) === 'active' ? publicUser_(u) : null;
    if (!pub || !c2Kind_(pub)) { skipped++; return; }
    if (c2SameId_(ev, pub)) { self++; return; }
    if (!c2Eligible_(ev, pub, part)[0]) { notAllowed++; return; }
    if (c2CountAssignments_(uid, yid, part) >= c2Limits_(c2Kind_(pub), part)) { full++; return; }
    if (c2FindAssignment_(uid, yid, part, c2Int_(ev.id))) return;
    c2AppendAssignment_(uid, yid, part, c2Int_(ev.id));
    saved++;
  });
  return ok_({
    fiscal_year_id: yid, part: part, evaluator_id: c2Int_(ev.id),
    saved: saved, skipped: skipped, self: self, full: full, not_allowed: notAllowed
  });
}

/* ---------- ผู้ให้คะแนน: matrix ---------- */
function apiComp2MyTasks_(b, me) {
  var fy = c2ResolveYear_(b.year, true);
  var yid = c2Int_(fy.id);
  var ev = me;
  var users = table_('users', CFG.USER_HEADERS).filter(function (u) {
    return clean_(u.status) === 'active' && C2_EE_ROLES.indexOf(clean_(u.role)) !== -1;
  }).map(publicUser_);
  var assigns = table_('comp2_assignments', CFG.COMP2_ASSIGN_HEADERS).filter(function (a) {
    return c2Int_(a.fiscal_year_id) === yid && c2Int_(a.evaluator_id) === me.id;
  });
  var assignMap = {};
  assigns.forEach(function (a) { assignMap[c2Int_(a.user_id) + '|' + clean_(a.part)] = a; });

  var scores = table_('comp2_scores', CFG.COMP2_SCORE_HEADERS).filter(function (s) {
    return c2Int_(s.fiscal_year_id) === yid;
  });
  var myScore = {}, allScore = {};
  scores.forEach(function (s) {
    var uid = c2Int_(s.user_id);
    if (!allScore[uid]) allScore[uid] = [];
    allScore[uid].push(s);
    if (c2Int_(s.evaluator_id) === me.id) myScore[uid + '|' + clean_(s.part)] = s;
  });

  var rows = [];
  users.forEach(function (ee) {
    var uid = c2Int_(ee.id);
    var a1 = assignMap[uid + '|part1'] || null;
    var a2 = assignMap[uid + '|part2'] || null;
    var ck1 = c2Can_(ev, ee, 'part1', !!a1);
    var ck2 = c2Can_(ev, ee, 'part2', !!a2);
    if (me.role !== 'admin' && !ck1[0] && !ck2[0]) return;
    var s1 = myScore[uid + '|part1'] || null;
    var s2 = myScore[uid + '|part2'] || null;
    var sum = c2SummaryRows_(allScore[uid] || []);
    rows.push({
      id: uid,
      name: ee.name,
      position: ee.position,
      kind: c2Kind_(ee),
      department: ee.department,
      grade_level: ee.grade_level,
      allowed1: ck1[0], reason1: ck1[1], assigned1: !!a1,
      allowed2: ck2[0], reason2: ck2[1], assigned2: !!a2,
      my1: s1 ? c2NumOrNull_(s1.score) : null,
      my2: s2 ? c2NumOrNull_(s2.score) : null,
      summary: sum
    });
  });
  rows.sort(function (a, b) { return a.name.localeCompare(b.name, 'th'); });

  return ok_({
    year: publicFiscal_(fy),
    years: fiscalYearsDesc_(),
    rows: rows,
    rubric: {
      teacher: { part1: c2Levels_('part1', 'teacher'), part2: c2Levels_('part2', 'teacher') },
      deputy: { part1: c2Levels_('part1', 'deputy'), part2: c2Levels_('part2', 'deputy') }
    }
  });
}

function apiComp2Save_(b, me) {
  var fy = c2ResolveYear_(b.fiscal_year_id || b.year, false);
  var yid = c2Int_(fy.id);
  var part = c2Part_(b.part);
  var max = part === 'part1' ? 6 : 4;
  var scores = b.scores && typeof b.scores === 'object' ? b.scores : {};
  var rowOnly = c2Int_(b.row_only);
  var note = clean_(b.note).substring(0, 500);
  var saved = 0, skipped = 0;
  var reasons = [];

  Object.keys(scores).forEach(function (key) {
    var uid = c2Int_(key);
    if (!uid || (rowOnly && uid !== rowOnly)) return;
    var score = c2Int_(scores[key]);
    if (score < 1 || score > max) { skipped++; reasons.push(uid + ':คะแนนไม่ถูกต้อง'); return; }
    var u = getRec_('users', CFG.USER_HEADERS, 'id', uid);
    var ee = u && clean_(u.status) === 'active' ? publicUser_(u) : null;
    if (!ee || !c2Kind_(ee)) { skipped++; reasons.push(uid + ':ไม่อยู่ในกลุ่ม อป.2'); return; }
    var asg = c2FindAssignment_(uid, yid, part, me.id);
    var chk = c2Can_(me, ee, part, !!asg);
    if (!chk[0]) { skipped++; reasons.push(uid + ':' + chk[1]); return; }
    var old = c2FindScore_(uid, yid, part, me.id);
    if (old) {
      var patch = { score: score };
      if (note) patch.note = note;
      updateRec_('comp2_scores', CFG.COMP2_SCORE_HEADERS, 'id', old.id, patch);
    } else {
      appendRec_('comp2_scores', CFG.COMP2_SCORE_HEADERS, {
        id: nextId_('comp2_scores', CFG.COMP2_SCORE_HEADERS),
        user_id: uid, fiscal_year_id: yid, part: part,
        evaluator_id: me.id, score: score, note: note
      });
    }
    saved++;
  });
  if (!saved && !skipped) throw new ApiError_('ไม่มีข้อมูลให้บันทึก');
  return ok_({
    fiscal_year_id: yid, part: part, saved: saved, skipped: skipped,
    reasons: reasons.slice(0, 10)
  });
}

/* ---------- admin/staff: ภาพรวม ---------- */
function apiComp2Overview_(b) {
  var fy = c2ResolveYear_(b && b.year ? b.year : 0, true);
  var yid = c2Int_(fy.id);
  var users = table_('users', CFG.USER_HEADERS).filter(function (u) {
    return clean_(u.status) === 'active' && C2_EE_ROLES.indexOf(clean_(u.role)) !== -1;
  }).map(publicUser_).sort(function (a, b) { return a.name.localeCompare(b.name, 'th'); });
  var scores = table_('comp2_scores', CFG.COMP2_SCORE_HEADERS).filter(function (s) {
    return c2Int_(s.fiscal_year_id) === yid;
  });
  var byUser = {}, uname = {};
  table_('users', CFG.USER_HEADERS).forEach(function (u) { uname[c2Int_(u.id)] = fullName_(u); });
  scores.forEach(function (s) {
    var uid = c2Int_(s.user_id);
    if (!byUser[uid]) byUser[uid] = [];
    byUser[uid].push(s);
  });
  var rows = users.map(function (u) {
    var list = c2SummaryRows_(byUser[c2Int_(u.id)] || []);
    var detail = (byUser[c2Int_(u.id)] || []).map(c2PublicScore_);
    detail.forEach(function (d) {
      d.part_label = d.part === 'part1' ? 'ตอนที่ 1 (เต็ม 6)' : 'ตอนที่ 2 (เต็ม 4)';
      d.evaluator_name = uname[d.evaluator_id] || ('#' + d.evaluator_id);
    });
    return {
      id: u.id, name: u.name, position: u.position, kind: c2Kind_(u),
      summary: list, scores: detail
    };
  });
  return ok_({ year: publicFiscal_(fy), years: fiscalYearsDesc_(), rows: rows });
}

function apiComp2MyResult_(b, me) {
  var fy = c2ResolveYear_(b.year, true);
  return ok_({
    year: publicFiscal_(fy),
    years: fiscalYearsDesc_(),
    comp2: c2MyResultData_(me.id, c2Int_(fy.id))
  });
}
