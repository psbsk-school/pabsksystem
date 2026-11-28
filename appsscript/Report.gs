/**
 * bskpa-system — Phase 2E: รายงาน PA3 / SUM3 / สรุป 3 องค์ / เลื่อนขั้น
 * อ่านอย่างเดียว (read-only) — ไม่เพิ่ม/ลบตาราง ไม่ย้ายข้อมูล
 * กติกาดึงมาจาก admin/pa3_report.php, sum3_report.php, summary_3comp.php,
 * promotion_report.php, assign_report.php และ staff/progress.php เดิม
 */

var REPORT_PEOPLE_ROLES = ['teacher', 'deputy', 'director'];
var REPORT_ASSIGN_ROLES = ['teacher', 'deputy', 'director', 'staff'];
var REPORT_SUBJECTS = [
  'ภาษาไทย', 'คณิตศาสตร์', 'วิทยาศาสตร์และเทคโนโลยี', 'สังคมศึกษาฯ',
  'สุขศึกษาและพลศึกษา', 'ศิลปะ', 'การงานอาชีพ', 'ภาษาต่างประเทศ', 'ปฐมวัย', 'ผู้บริหาร'
];
var REPORT_GRADES = ['อ.1', 'อ.2', 'อ.3', 'ป.1', 'ป.2', 'ป.3', 'ป.4', 'ป.5', 'ป.6'];
var REPORT_LEVEL_TEXT = [
  'ดีเด่น', 'ดีมาก', 'ดี', 'พอใช้', 'ปรับปรุง'
];

/** คำอธิบายตัวชี้วัด 15 รายการจาก comp_form_texts.php (คง typo 'เป้น' ไว้ตามต้นฉบับ) */
var REPORT_CRITERIA_DETAILS = {
  '1.1': 'ริเริ่ม พัฒนารายวิชาและหน่วยการเรียนรู้ ให้สอดคล้องกับมาตรฐานการเรียนรู้ และตัวชี้วัด หรือผลการเรียนรู้ ตามหลักสูตร บริบทของสถานศึกษา ผู้เรียน และท้องถิ่น สามารถแก้ไขปัญหาในการจัดการเรียนรู้ เพื่อให้ผู้เรียนได้พัฒนาสมรรถนะ และการเรียนรู้เต็มตามศักยภาพ ส่งผลให้คุณภาพการจัดการเรียนรู้สูงขึ้น และเป็นแบบอย่างที่ดีในการสร้างและหรือพัฒนาหลักสูตร',
  '1.2': 'ริเริ่ม คิดค้น การออกแบบการจัดการเรียนรู้ โดยเน้นผู้เรียนเป็นสำคัญ สามารถแก้ไขปัญหาและพัฒนาคุณภาพการจัดการเรียนรู้ให้สูงขึ้น เพื่อให้ผู้เรียนมีความรู้ ทักษะ คุณลักษณะประจำวิชา คุณลักษณะอันพึงประสงค์ และสมรรถนะที่สำคัญ ตามหลักสูตร มีกระบวนการคิดและค้นพบองค์ความรู้ด้วยตนเอง และสร้างแรงบันดาลใจ และเป้นแบบอย่างที่ดีในการออกแบบการจัดการเรียนรู้',
  '1.3': 'มีการริเริ่ม คิดค้น และพัฒนานวัตกรรม การจัดกิจกรรมการเรียนรู้ ที่สามารถแก้ไขปัญหาในการจัดการเรียนรู้ ทำให้ผู้เรียนได้พัฒนาเต็มตามศักยภาพ เรียนรู้และทำงาน ร่วมกัน มีกระบวนการคิดและค้นพบองค์ความรู้ด้วยตนเองและสร้างแรงบันดาลใจ และเป็นแบบอย่างที่ดีในการจัดกิจกรรมการเรียนรู้',
  '1.4': 'มีการริเริ่ม คิดค้น และพัฒนาสื่อ นวัตกรรม เทคโนโลยี และแหล่งเรียนรู้สอดคล้องกับกิจกรรมการเรียนรู้ สามารถแก้ไขปัญหาในการเรียนรู้ของผู้เรียน และทำให้ผู้เรียนมีทักษะการคิดและสามารถสร้างนวัตกรรมได้ และเป็นแบบอย่างที่ดีในการสร้างและหรือพัฒนาสื่อ นวัตกรรม เทคโนโลยี และแหล่งเรียนรู้',
  '1.5': 'มีการริเริ่ม คิดค้น และพัฒนารูปแบบการวัดและประเมินผลการเรียนรู้ตามสภาพจริง ด้วยวิธีการที่หลากหลายเหมาะสม และสอดคล้องกับมาตรฐานการเรียนรู้ และนำผลการวัดและประเมินผลการเรียนรู้ เพื่อให้ผู้เรียนพัฒนาการเรียนรู้อย่างต่อเนื่อง และเป็นแบบอย่างที่ดีในการศึกษา วิเคราะห์ และสังเคราะห์ เพื่อแก้ไขปัญหาหรือพัฒนาการเรียนรู้',
  '1.6': 'มีการริเริ่ม คิดค้น วิเคราะห์ และสังเคราะห์ เพื่อแก้ไขปัญหาหรือพัฒนาการเรียนรู้ที่ส่งผลต่อคุณภาพผู้เรียน และนำผลการศึกษา วิเคราะห์ และสังเคราะห์ มาใช้แก้ไขปัญหาหรือพัฒนาการจัดการเรียนรู้ให้สูงขึ้น และเป็นแบบอย่างที่ดี ในการศึกษา วิเคราะห์ และสังเคราะห์ เพื่อแก้ไขปัญหาหรือพัฒนาการเรียนรู้',
  '1.7': 'มีการริเริ่ม คิดค้น และพัฒนาการจัดบรรยากาศที่เหมาะสม สอดคล้องกับความแตกต่างผู้เรียนเป็นรายบุคคล สามารถแก้ไขปัญหาการเรียนรู้ และสร้างแรงบันดาลใจ ส่งเสริมและพัฒนาผู้เรียน ให้เกิดกระบวนการคิด ทักษะชีวิต ทักษะการทำงาน ทักษะการเรียนรู้และนวัตกรรม ทักษะด้านสารสนเทศ สื่อ และเทคโนโลยี และเป็นแบบอย่างที่ดีในการอบรมและพัฒนาคุณลักษณะที่ดีของผู้เรียน',
  '1.8': 'มีการอบรมบ่มนิสัยให้ผู้เรียนมีคุณธรรม จริยธรรม คุณลักษณะอันพึงประสงค์ และค่านิยมความเป็นไทยที่ดีงาม โดยคำนึงถึงความแตกต่างของผู้เรียนเป็นรายบุคคล และสามารถแก้ไขปัญหาและพัฒนาผู้เรียนได้ และเป็นแบบอย่างที่ดีในการอบรมและพัฒนาคุณลักษณะที่ดีของผู้เรียน',
  '2.1': 'มีการริเริ่ม คิดค้น และพัฒนารูปแบบการจัดทำข้อมูลสารสนเทศของผู้เรียนและรายวิชา โดยมีข้อมูลเป็นปัจจุบัน เพื่อใช้ในการส่งเสริมสนับสนุนการเรียนรู้ แก้ไขปัญหาและพัฒนาคุณภาพผู้เรียน และเป็นแบบอย่างที่ดี',
  '2.2': 'มีการใช้ข้อมูลสารสนเทศเกี่ยวกับผู้เรียนรายบุคคล และประสานความร่วมมือกับผู้มีส่วนเกี่ยวข้อง เพื่อพัฒนาและแก้ไขปัญหาผู้เรียน และริเริ่มโครงการหรือจัดกิจกรรมเชิงสร้างสรรค์ด้วยวิธีการที่หลากหลายในการดูแลช่วยเหลือผู้เรียน และเป็นแบบอย่างที่ดี',
  '2.3': 'ร่วมปฏิบัติงานทางวิชาการ และงานอื่น ๆ ของสถานศึกษา เพื่อยกระดับคุณภาพการจัดการศึกษาของสถานศึกษา โดยมีการพัฒนารูปแบบหรือแนวทางการดำเนินงานให้มีประสิทธิภาพสูงขึ้น และเป็นแบบอย่างที่ดี',
  '2.4': 'ประสานความร่วมมือกับผู้ปกครอง ภาคีเครือข่าย และหรือสถานประกอบการ เพื่อร่วมกันแก้ไขปัญหาและพัฒนาผู้เรียน เป็นแบบอย่างที่ดี',
  '3.1': 'มีการพัฒนาตนเองอย่างเป็นระบบและต่อเนื่อง เพื่อให้มีความรู้ ความสามารถ ทักษะ โดยเฉพาะอย่างยิ่ง การใช้ภาษาไทยและภาษาอังกฤษเพื่อการสื่อสาร และการใช้เทคโนโลยีดิจิทัล เพื่อการศึกษา สมรรถนะทางวิชาชีพครูและความรอบรู้ในเนื้อหาวิชา และวิธีการสอน และเป็นแบบอย่างที่ดี',
  '3.2': 'มีส่วนร่วม และเป็นผู้นำในการแลกเปลี่ยนเรียนรู้ทางวิชาชีพ เพื่อแก้ไขปัญหาและสร้างนวัตกรรม เพื่อพัฒนาการจัดการเรียนรู้ และเป็นแบบอย่างที่ดี',
  '3.3': 'นำความรู้ ความสามารถ ทักษะ ที่ได้จากการพัฒนาตนเองและวิชาชีพมาใช้ในการพัฒนาการจัดการเรียนรู้ การพัฒนาคุณภาพผู้เรียน รวมถึงการพัฒนานวัตกรรมการจัดการเรียนรู้ที่มีผลต่อคุณภาพผู้เรียน และเป็นแบบอย่างที่ดี'
};

function reportRound2_(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

/** เฉลี่ยแบบไม่ถ่วงน้ำหนัก — ใช้ได้ทั้ง SUM3 และ Promotion */
function reportAvg_(values) {
  var nums = (values || []).filter(function (v) { return v !== null && v !== undefined && !isNaN(Number(v)); })
    .map(function (v) { return Number(v); });
  if (!nums.length) return null;
  var sum = 0;
  nums.forEach(function (v) { sum += v; });
  return reportRound2_(sum / nums.length);
}

function reportSum_(values) {
  var sum = 0;
  (values || []).forEach(function (v) { if (v !== null && v !== undefined) sum += Number(v) || 0; });
  return sum;
}

/** รวมได้เฉพาะเมื่อครบทั้ง 3 องค์ประกอบ */
function reportTotal_(parts) {
  var present = (parts || []).filter(function (v) { return v !== null && v !== undefined; });
  if (present.length !== 3) return null;
  return reportRound2_(reportSum_(present));
}

function reportLevel_(total) {
  if (total === null || total === undefined) return 'ยังไม่ครบ';
  var n = Number(total);
  if (n >= 90) return 'ดีเด่น';
  if (n >= 80) return 'ดีมาก';
  if (n >= 70) return 'ดี';
  if (n >= 50) return 'พอใช้';
  return 'ปรับปรุง';
}

function reportSettings_() {
  var out = {};
  table_('settings', CFG.SETTINGS_HEADERS).forEach(function (r) {
    out[clean_(r.k)] = clean_(r.v);
  });
  return out;
}

function reportRoundStat_(list, round) {
  var rows = (list || []).filter(function (e) { return e.round === round; });
  var scores = rows.map(function (e) { return e.score; })
    .filter(function (v) { return v !== null && v !== undefined; });
  return {
    count: rows.length,
    avg: reportAvg_(scores),
    all_pass: rows.length > 0 && rows.every(function (e) { return !!e.passed; })
  };
}

/** eval scores แยกตาม evaluation_id → criterion_id */
function reportEvalScores_() {
  var out = {};
  table_('eval_scores', CFG.EVAL_SCORE_HEADERS).forEach(function (s) {
    var eid = c2Int_(s.evaluation_id);
    if (!out[eid]) out[eid] = {};
    out[eid][c2Int_(s.criterion_id)] = {
      level: c2Int_(s.level),
      points: c2NumOrNull_(s.points)
    };
  });
  return out;
}

function reportC2Rows_(raw, nameById) {
  return (raw || []).map(c2PublicScore_).map(function (r) {
    r.part_label = r.part === 'part1' ? 'ตอนที่ 1 (เต็ม 6)' : 'ตอนที่ 2 (เต็ม 4)';
    var u = nameById[r.evaluator_id];
    r.evaluator_name = u ? u.name : ('#' + r.evaluator_id);
    return r;
  }).sort(function (a, b) {
    if (a.part !== b.part) return a.part < b.part ? -1 : 1;
    if (a.evaluator_name !== b.evaluator_name) return a.evaluator_name < b.evaluator_name ? -1 : 1;
    return a.id - b.id;
  });
}

/**
 * ข้อมูลรายงานทั้ง 6 หน้า ส่งครั้งเดียวให้ frontend ไปแตกอีกที
 * params: year|fiscal_year_id, round (1/2)
 */
function apiReportData_(b) {
  var years = fiscalYearsDesc_();
  var wanted = c2Int_(b.year || b.fiscal_year_id);
  var fy = null;
  for (var i = 0; i < years.length; i++) {
    if ((wanted && years[i].id === wanted) || (!wanted && years[i].is_active)) { fy = years[i]; break; }
  }
  if (!fy && years.length) fy = years[0];

  var round = c2Int_(b.round) === 2 ? 2 : 1;
  var payload = {
    years: years,
    year: fy,
    round: round,
    settings: reportSettings_(),
    people: [],
    director: null,
    criteria: [],
    criteria_details: REPORT_CRITERIA_DETAILS,
    c3_items: c3ItemsPayload_(),
    subjects: REPORT_SUBJECTS.slice(),
    grades: REPORT_GRADES.slice(),
    standings: CFG.STANDINGS.slice(),
    levels: REPORT_LEVEL_TEXT.slice()
  };
  if (!fy) return ok_(payload);

  var yid = c2Int_(fy.id);

  var allUsers = table_('users', CFG.USER_HEADERS).map(publicUser_);
  var byId = {};
  byId[0] = null;
  allUsers.forEach(function (u) { byId[u.id] = u; });

  var director = null;
  allUsers.forEach(function (u) {
    if (u.role !== 'director' || u.position !== 'ผู้อำนวยการ' || u.status !== 'active') return;
    if (!director || u.id < director.id) director = u;
  });
  payload.director = director;

  payload.criteria = table_('eval_criteria', CFG.CRITERIA_HEADERS)
    .map(publicCriterion_)
    .sort(function (a, b) {
      if (a.track !== b.track) return a.track < b.track ? -1 : 1;
      if (a.part !== b.part) return a.part - b.part;
      if (a.sort_order !== b.sort_order) return a.sort_order - b.sort_order;
      return a.id - b.id;
    });

  var subs = table_('pa_submissions', CFG.SUBMISSION_HEADERS)
    .filter(function (s) { return c2Int_(s.fiscal_year_id) === yid; })
    .map(publicSubmission_);
  var subById = {};
  var subByUser = {};
  subs.forEach(function (s) { subById[s.id] = s; subByUser[s.user_id] = s; });

  var assignCounts = {};
  var seqByUserCommittee = {};
  table_('eval_assignments', CFG.ASSIGN_HEADERS).forEach(function (a) {
    if (c2Int_(a.fiscal_year_id) !== yid) return;
    var uid = c2Int_(a.user_id);
    var cid = c2Int_(a.committee_id);
    assignCounts[uid] = (assignCounts[uid] || 0) + 1;
    seqByUserCommittee[uid + '|' + cid] = c2Int_(a.seq) || 9;
  });

  var scoreMap = reportEvalScores_();
  var evalAll = [];
  table_('evaluations', CFG.EVAL_HEADERS).forEach(function (raw) {
    if (clean_(raw.status) !== 'evaluated') return;
    var sub = subById[c2Int_(raw.pa_submission_id)];
    if (!sub) return;
    var cid = c2Int_(raw.committee_id);
    var c = byId[cid];
    if (!c) return; // PHP เดิม JOIN users → ตัดกรรมการที่ไม่มีในตารางออก

    var ev = publicEvaluation_(raw);
    var uid = sub.user_id;
    ev.user_id = uid;
    ev.committee_name = c.name;
    ev.committee_position = c.committee_position || c.position || c.role;
    ev.signature_path = c.signature_path;
    ev.seq = seqByUserCommittee[uid + '|' + cid] || 9;
    ev.passed = ev.workload_pass === 1 && ev.score !== null && ev.score >= 70;
    ev.levels = {};
    ev.points = {};
    var sm = scoreMap[ev.id] || {};
    Object.keys(sm).forEach(function (k) {
      ev.levels[k] = sm[k].level;
      ev.points[k] = sm[k].points;
    });
    evalAll.push(ev);
  });
  evalAll.sort(function (a, b) {
    if (a.seq !== b.seq) return a.seq - b.seq;
    if (a.committee_name !== b.committee_name) return a.committee_name < b.committee_name ? -1 : 1;
    return a.id - b.id;
  });

  var evalsByUser = {};
  evalAll.forEach(function (e) {
    if (!evalsByUser[e.user_id]) evalsByUser[e.user_id] = [];
    evalsByUser[e.user_id].push(e);
  });

  var c2ByUser = {};
  table_('comp2_scores', CFG.COMP2_SCORE_HEADERS).forEach(function (r) {
    if (c2Int_(r.fiscal_year_id) !== yid) return;
    var uid = c2Int_(r.user_id);
    if (!c2ByUser[uid]) c2ByUser[uid] = [];
    c2ByUser[uid].push(r);
  });

  var c3ByUser = {};
  table_('comp3_scores', CFG.COMP3_SCORE_HEADERS).forEach(function (r) {
    if (c2Int_(r.fiscal_year_id) !== yid) return;
    var uid = c2Int_(r.user_id);
    if (!c3ByUser[uid]) c3ByUser[uid] = [];
    c3ByUser[uid].push(r);
  });

  var people = allUsers.filter(function (u) {
    return u.status === 'active' && REPORT_ASSIGN_ROLES.indexOf(u.role) !== -1;
  }).map(function (u) {
    var uid = u.id;
    var sub = subByUser[uid] || null;
    var evs = evalsByUser[uid] || [];
    var roundEvs = evs.filter(function (e) { return e.round === round; });
    var st1 = reportRoundStat_(evs, 1);
    var st2 = reportRoundStat_(evs, 2);
    var roundAvgs = [];
    if (st1.avg !== null) roundAvgs.push(st1.avg);
    if (st2.avg !== null) roundAvgs.push(st2.avg);
    var sum3c1 = reportAvg_(roundAvgs);
    var promoC1 = reportAvg_(roundAvgs); // สูตรเดียวกับ SUM3 ในกรณีมีไม่เกิน 2 รอบ
    var sum3c180 = sum3c1 === null ? null : reportRound2_(sum3c1 / 100 * 80);
    var promoC180 = promoC1 === null ? null : reportRound2_(promoC1 / 100 * 80);

    // หน้า F3 ใช้ประธาน seq=1 เท่านั้น (SQL เดิม JOIN a.seq = 1) ไม่ใช่ seq ต่ำสุด
    var chair = null;
    roundEvs.forEach(function (e) {
      if (e.seq === 1 && !chair) chair = e;
    });
    var f3p1 = chair ? chair.part1_score : null;
    var f3p2 = chair ? chair.part2_score : null;
    var f3c180 = (chair && (f3p1 !== null || f3p2 !== null))
      ? reportRound2_(Number(f3p1 || 0) + Number(f3p2 || 0) / 2)
      : null;
    var f3track = ['ผู้อำนวยการ', 'รองผู้อำนวยการ'].indexOf(u.position) !== -1 ? 'executive' : 'teacher';
    var f3levels = {};
    if (chair) {
      Object.keys(chair.levels).forEach(function (cid) {
        var crit = payload.criteria.filter(function (c) { return c.id === parseInt(cid, 10); })[0];
        if (crit && crit.track === f3track) f3levels[crit.code] = chair.levels[cid];
      });
    }

    var c2rows = reportC2Rows_(c2ByUser[uid] || [], byId);
    var c2sum = c2SummaryRows_(c2rows);
    var c2final = c2sum.final === null ? null : Number(c2sum.final);

    var c3rows = (c3ByUser[uid] || []).map(c3PublicScore_).map(function (r) {
      r.item_label = r.item + '. ' + (C3_ITEMS[r.item - 1] || '');
      var person = byId[r.evaluator_id];
      r.evaluator_name = person ? person.name : ('#' + r.evaluator_id);
      r.evaluator_role = person ? person.role : '';
      return r;
    }).sort(function (a, b) {
      if (a.item !== b.item) return a.item - b.item;
      if (a.evaluator_id !== b.evaluator_id) return a.evaluator_id - b.evaluator_id;
      return a.id - b.id;
    });
    var c3sum = c3SummaryRows_(c3rows);
    // ฟอร์ม F3 หน้า 3: ติ๊กผู้ประเมินคนแรกตาม item/evaluator_id แต่ถ้าเป็น ผอ. ให้ใช้ ผอ. แทน
    var firstByItem = {};
    var firstTotal = 0;
    c3rows.forEach(function (r) {
      if (firstByItem[r.item] === undefined && r.score !== null) {
        firstByItem[r.item] = r.score;
        firstTotal += Number(r.score);
      }
      if (r.evaluator_role === 'director' && r.score !== null) firstByItem[r.item] = r.score;
    });
    firstTotal = 0;
    Object.keys(firstByItem).forEach(function (k) { firstTotal += Number(firstByItem[k]); });

    var totalSum3 = reportTotal_([sum3c180, c2final, c3sum.score10]);
    var totalPromo = reportTotal_([promoC180, c2final, c3sum.score10]);
    var totalF3 = reportTotal_([f3c180, c2final, c3sum.score10]);

    return {
      id: uid,
      username: u.username,
      name: u.name,
      prefix: u.prefix,
      first_name: u.first_name,
      last_name: u.last_name,
      role: u.role,
      position: u.position,
      personnel_type: u.personnel_type,
      academic_standing: u.academic_standing,
      subject_group: u.subject_group,
      grade_level: u.grade_level,
      salary_rank: u.salary_rank,
      salary_amount: u.salary_amount,
      signature_path: u.signature_path,
      submission: sub,
      asg: assignCounts[uid] || 0,
      evals: evs,
      evd: roundEvs.length,
      r1: st1,
      r2: st2,
      pa3_pass: roundEvs.length >= 3 && roundEvs.every(function (e) { return !!e.passed; }),
      sum3: {
        c1: sum3c1, c1_80: sum3c180, c2: c2final, c3: c3sum.score10,
        total: totalSum3, level: reportLevel_(totalSum3)
      },
      promotion: {
        r1: st1.avg, r2: st2.avg, c1: promoC1, c1_80: promoC180,
        c2: c2final, c3: c3sum.score10,
        total: totalPromo, level: reportLevel_(totalPromo), complete: totalPromo !== null
      },
      f3: {
        chair: chair,
        chair_name: chair ? chair.committee_name : '',
        is_exec: f3track === 'executive',
        levels: f3levels,
        part1: f3p1,
        part2: f3p2,
        c1_80: f3c180,
        c2: c2final,
        c3: c3sum.score10,
        total: totalF3,
        level: reportLevel_(totalF3)
      },
      c2: {
        rows: c2rows,
        part1: c2sum.part1, part2: c2sum.part2,
        count1: c2sum.count1, count2: c2sum.count2,
        total: c2sum.total, final: c2final
      },
      c3: {
        rows: c3rows,
        total: c3sum.total, count: c3sum.count,
        items_done: c3sum.items_done, score10: c3sum.score10,
        first_by_item: firstByItem, first_total: firstTotal
      }
    };
  }).sort(function (a, b) {
    var x = clean_(a.first_name) + '|' + clean_(a.last_name);
    var y = clean_(b.first_name) + '|' + clean_(b.last_name);
    return x.localeCompare(y, 'th');
  });

  payload.people = people;
  return ok_(payload);
}
