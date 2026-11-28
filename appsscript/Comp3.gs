/**
 * bskpa-system — Phase 2D
 * องค์ประกอบที่ 3: แต่งตั้งผู้ประเมินรายข้อ (1-10) + matrix ให้คะแนน + ภาพรวม/ผลของฉัน
 * กติกาดึงมาจาก comp3_lib.php, comp3.php, admin/assign_comp3.php,
 * admin/comp3.php, staff/progress.php เดิม
 */

var C3_EVALUATE_ROLES = ['teacher', 'deputy', 'director', 'admin'];
var C3_EE_ROLES = ['teacher', 'deputy'];
var C3_DIRECTOR_POSITION = 'ผู้อำนวยการ';
var C3_GROUP_A = [1, 4, 6, 7, 8, 9, 10]; // สายชั้น
var C3_GROUP_B = [2, 3, 5];              // กลุ่มงาน

/** ข้อความต้นฉบับจาก comp3_items() ใน comp3_lib.php */
var C3_ITEMS = [
  'ยึดมั่นในสถาบันหลักของประเทศ อันได้แก่ ชาติ ศาสนา พระมหากษัตริย์ และการปกครองระบอบประชาธิปไตยอันมีพระมหากษัตริย์ทรงเป็นประมุข',
  'มีความซื่อสัตย์ สุจริต มีจิตสำนึกที่ดี มีความรับผิดชอบต่อหน้าที่และต่อผู้เกี่ยวข้อง ในฐานะข้าราชการครูและบุคลากรทางการศึกษา',
  'มีความกล้าคิด กล้าตัดสินใจ กล้าแสดงออก และกระทำในสิ่งที่ถูกต้อง ชอบธรรม',
  'มีจิตอาสา จิตสาธารณะ มุ่งประโยชน์ส่วนรวม โดยไม่คำนึงถึงประโยชน์ส่วนตน หรือพวกพ้อง',
  'มุ่งผลสัมฤทธิ์ของงาน มุ่งมั่นในการปฏิบัติงานอย่างเต็มกำลังความสามารถ โดยคำนึงถึงคุณภาพการศึกษาเป็นสำคัญ',
  'ปฏิบัติหน้าที่อย่างเป็นธรรมและไม่เลือกปฏิบัติ',
  'ดำรงตนเป็นแบบอย่างที่ดีและรักษาภาพลักษณ์ของข้าราชการครูและบุคลากรทางการศึกษา',
  'เคารพศักดิ์ศรีความเป็นมนุษย์ คำนึงถึงสิทธิเด็ก และยอมรับความแตกต่างของบุคคล',
  'ยึดถือและปฏิบัติตามจรรยาบรรณของวิชาชีพ',
  'มีวินัยและการรักษาวินัย'
];

var C3_LEVELS = [
  { level: 4, label: 'สูงกว่าที่คาดหวัง' },
  { level: 3, label: 'ตามที่คาดหวัง' },
  { level: 2, label: 'ต่ำกว่าที่คาดหวัง' },
  { level: 1, label: 'ต่ำกว่าที่คาดหวังมาก' }
];

function c3ItemsPayload_() {
  return C3_ITEMS.map(function (title, i) {
    var item = i + 1;
    return {
      item: item,
      title: title,
      label: item + '. ' + title,
      group: C3_GROUP_A.indexOf(item) !== -1 ? 'A' : 'B',
      group_name: C3_GROUP_A.indexOf(item) !== -1 ? 'สายชั้น' : 'กลุ่มงาน'
    };
  });
}

function c3Item_(v) {
  var n = parseInt(v, 10);
  if (isNaN(n) || n < 1 || n > 10) throw new ApiError_('ข้อประเมินไม่ถูกต้อง (ต้องเป็น 1–10)');
  return n;
}

function c3Group_(item) {
  return C3_GROUP_A.indexOf(item) !== -1 ? 'A' : 'B';
}

function c3Round2_(n) {
  return Math.round((Number(n) || 0) * 100) / 100;
}

/** [ok, reason] — ตรวจสิทธิ์ตามบทบาทอย่างเดียว (ยังไม่เช็กการแต่งตั้ง) */
function c3Eligible_(ev, ee, item) {
  if (c2SameId_(ev, ee)) return [false, 'ประเมินตัวเองไม่ได้'];
  if (!ev) return [false, 'ไม่พบข้อมูลผู้ประเมิน'];
  if (clean_(ev.role) === 'admin') return [true, 'ผู้ดูแลระบบ'];
  var kind = c2Kind_(ee);
  if (!kind) return [false, 'คนนี้ไม่อยู่ในกลุ่มประเมิน'];
  var dir = c2IsDirector_(ev);

  // ข้อ 10: รองผอ.←ผอ., ครู←รองผอ. (ไม่เช็กสายชั้น/กลุ่มงาน)
  if (item === 10) {
    if (kind === 'deputy') {
      return dir ? [true, 'ผู้อำนวยการ'] : [false, 'รองผู้อำนวยการต้องให้ผู้อำนวยการประเมิน'];
    }
    if (clean_(ev.role) === 'deputy') return [true, 'รองผู้อำนวยการ'];
    return [false, 'ข้อ 10 ต้องให้รองผู้อำนวยการประเมิน'];
  }

  // รองผอ. ทุกข้อ (ยกเว้นข้อ 10 ที่จัดการไปแล้ว) ← ผอ. คนเดียว
  if (kind === 'deputy') {
    return dir ? [true, 'ผู้อำนวยการ'] : [false, 'รองผู้อำนวยการต้องให้ผู้อำนวยการประเมิน'];
  }

  if (c3Group_(item) === 'A') {
    var eeHead = Number(ee.is_head_grade) === 1;
    if (eeHead && dir) return [true, 'ผู้อำนวยการ'];
    if (clean_(ev.role) === 'deputy') {
      var eg = parseJsonArray_(ev.grade_level);
      if (!eg.length) return [false, 'รองผู้อำนวยการท่านี้ยังไม่ระบุสายชั้นที่รับผิดชอบ'];
      if (!c2GradesOverlap_(eg, parseJsonArray_(ee.grade_level))) {
        return [false, 'รองสายชั้นรับผิดชอบคนละสายชั้นกับครูคนนี้'];
      }
      return [true, 'รองสายชั้น'];
    }
    if (Number(ev.is_head_grade) === 1) {
      if (eeHead) return [false, 'หัวหน้าสายชั้นต้องให้ ผอ./รองสายชั้นประเมิน'];
      var hg = parseJsonArray_(ev.grade_level);
      var kg = parseJsonArray_(ee.grade_level);
      if (hg.length && kg.length && !c2GradesOverlap_(hg, kg)) return [false, 'หัวหน้าคนละสายชั้น'];
      return [true, 'หัวหน้าสายชั้น'];
    }
    return [false, 'ข้อนี้ต้องให้รองสายชั้น/หัวหน้าสายชั้น (หรือ ผอ. กรณีหัวหน้าสายชั้น) ประเมิน'];
  }

  // กลุ่ม B (ข้อ 2, 3, 5) — ใช้กลุ่มงาน
  var eeDHead = Number(ee.is_head_department) === 1;
  if (eeDHead && dir) return [true, 'ผู้อำนวยการ'];
  if (clean_(ev.role) === 'deputy') {
    var ed = parseJsonArray_(ev.department);
    if (!ed.length) return [false, 'รองผู้อำนวยการท่านี้ยังไม่ระบุกลุ่มงานที่รับผิดชอบ'];
    var td = parseJsonArray_(ee.department);
    var depHit = false;
    ed.forEach(function (x) { if (td.indexOf(x) !== -1) depHit = true; });
    if (!depHit) return [false, 'รองกลุ่มงานรับผิดชอบคนละกลุ่มงาน'];
    return [true, 'รองกลุ่มงาน'];
  }
  if (Number(ev.is_head_department) === 1) {
    if (eeDHead) return [false, 'หัวหน้ากลุ่มงานต้องให้ ผอ./รองกลุ่มงานประเมิน'];
    var hd = parseJsonArray_(ev.department);
    var kd = parseJsonArray_(ee.department);
    if (hd.length && kd.length) {
      var headHit = false;
      hd.forEach(function (x) { if (kd.indexOf(x) !== -1) headHit = true; });
      if (!headHit) return [false, 'หัวหน้าคนละกลุ่มงาน'];
    }
    return [true, 'หัวหน้ากลุ่มงาน'];
  }
  return [false, 'ข้อนี้ต้องให้รองกลุ่มงาน/หัวหน้ากลุ่มงาน (หรือ ผอ. กรณีหัวหน้ากลุ่มงาน) ประเมิน'];
}

/** [ok, reason] — บทบาท + ได้รับแต่งตั้ง (admin ข้ามการแต่งตั้ง) */
function c3Can_(ev, ee, item, assigned) {
  var e = c3Eligible_(ev, ee, item);
  if (!e[0]) return e;
  if (clean_(ev.role) !== 'admin' && !assigned) {
    return [false, 'ยังไม่ได้รับแต่งตั้งให้ประเมินข้อนี้ (ติดต่อ admin)'];
  }
  return [true, e[1]];
}

/** รองผอ. = 1 ทุกข้อ · ครู = ข้อ 10 แค่ 1 คน, ข้ออื่น 2 คน */
function c3SlotLimit_(ee, item) {
  if (clean_(ee.role) === 'deputy') return 1;
  return item === 10 ? 1 : 2;
}

/** ตาม comp3_summary(): รวม ÷ (4 × จำนวนคะแนนที่ให้) × 10 */
function c3SummaryRows_(rows) {
  var total = 0, count = 0, byItem = {};
  (rows || []).forEach(function (r) {
    var v = c2NumOrNull_(r.score);
    if (v === null) return;
    total += v;
    count++;
    var item = c2Int_(r.item);
    if (!byItem[item]) byItem[item] = {};
    byItem[item][c2Int_(r.evaluator_id)] = v;
  });
  var itemsDone = Object.keys(byItem).length;
  return {
    total: total,
    count: count,
    items_done: itemsDone,
    score10: count ? c3Round2_(total / (4 * count) * 10) : null,
    by_item: byItem
  };
}

function c3PublicAssignment_(r) {
  if (!r) return null;
  return {
    id: c2Int_(r.id),
    user_id: c2Int_(r.user_id),
    fiscal_year_id: c2Int_(r.fiscal_year_id),
    item: c2Int_(r.item),
    evaluator_id: c2Int_(r.evaluator_id)
  };
}

function c3PublicScore_(r) {
  if (!r) return null;
  return {
    id: c2Int_(r.id),
    user_id: c2Int_(r.user_id),
    fiscal_year_id: c2Int_(r.fiscal_year_id),
    item: c2Int_(r.item),
    evaluator_id: c2Int_(r.evaluator_id),
    score: c2NumOrNull_(r.score)
  };
}

function c3Evaluatee_(v) {
  var id = c2Int_(v);
  var u = getRec_('users', CFG.USER_HEADERS, 'id', id);
  if (!u || clean_(u.status) !== 'active' || C3_EE_ROLES.indexOf(clean_(u.role)) === -1) {
    throw new ApiError_('คนนี้ไม่อยู่ในกลุ่มประเมินองค์ประกอบที่ 3 (ต้องเป็นครู/รองผอ. ที่ใช้งานอยู่)');
  }
  return publicUser_(u);
}

function c3Evaluator_(v) {
  var id = c2Int_(v);
  var u = getRec_('users', CFG.USER_HEADERS, 'id', id);
  if (!u || clean_(u.status) !== 'active') throw new ApiError_('ไม่พบผู้ประเมินที่ระบุ (ต้องใช้งานอยู่)');
  var pub = publicUser_(u);
  var role = clean_(u.role);
  var ok = (role === 'director' && clean_(pub.position) === C3_DIRECTOR_POSITION) ||
    role === 'deputy' || Number(pub.is_head_department) === 1 || Number(pub.is_head_grade) === 1;
  if (!ok) throw new ApiError_('ผู้ประเมินต้องเป็น ผอ. / รองผอ. / หัวหน้ากลุ่มงาน / หัวหน้าสายชั้น');
  return pub;
}

function c3CheckMode_(ev, mode, item) {
  if (mode && clean_(ev.role) !== 'deputy') throw new ApiError_('โหมดรองฯ ใช้กับรองผู้อำนวยการเท่านั้น');
  if (mode === 'grade') {
    if (!parseJsonArray_(ev.grade_level).length) throw new ApiError_('รองคนนี้ไม่มีสายชั้นที่รับผิดชอบ');
    if (C3_GROUP_A.indexOf(item) === -1) throw new ApiError_('รองสายชั้นประเมินได้เฉพาะข้อกลุ่มสายชั้น');
  }
  if (mode === 'dept') {
    if (!parseJsonArray_(ev.department).length) throw new ApiError_('รองคนนี้ไม่มีกลุ่มงานที่รับผิดชอบ');
    if (C3_GROUP_B.indexOf(item) === -1) throw new ApiError_('รองกลุ่มงานประเมินได้เฉพาะข้อ 2, 3, 5');
  }
}

function c3FindAssignment_(uid, yid, item, eid) {
  var rows = table_('comp3_assignments', CFG.COMP3_ASSIGN_HEADERS);
  for (var i = 0; i < rows.length; i++) {
    if (c2Int_(rows[i].user_id) === uid && c2Int_(rows[i].fiscal_year_id) === yid &&
        c2Int_(rows[i].item) === item && c2Int_(rows[i].evaluator_id) === eid) return rows[i];
  }
  return null;
}

function c3CountAssignments_(uid, yid, item) {
  return table_('comp3_assignments', CFG.COMP3_ASSIGN_HEADERS).filter(function (a) {
    return c2Int_(a.user_id) === uid && c2Int_(a.fiscal_year_id) === yid && c2Int_(a.item) === item;
  }).length;
}

function c3AppendAssignment_(uid, yid, item, eid) {
  appendRec_('comp3_assignments', CFG.COMP3_ASSIGN_HEADERS, {
    id: nextId_('comp3_assignments', CFG.COMP3_ASSIGN_HEADERS),
    user_id: uid, fiscal_year_id: yid, item: item, evaluator_id: eid
  });
}

function c3ScoresFor_(uid, yid) {
  return table_('comp3_scores', CFG.COMP3_SCORE_HEADERS).filter(function (s) {
    return c2Int_(s.user_id) === uid && c2Int_(s.fiscal_year_id) === yid;
  });
}

function c3FindScore_(uid, yid, item, eid) {
  var rows = c3ScoresFor_(uid, yid);
  for (var i = 0; i < rows.length; i++) {
    if (c2Int_(rows[i].item) === item && c2Int_(rows[i].evaluator_id) === eid) return rows[i];
  }
  return null;
}

function c3ProgressData_() {
  var assignments = table_('comp3_assignments', CFG.COMP3_ASSIGN_HEADERS);
  var years = table_('fiscal_years', CFG.FISCAL_HEADERS);
  var users = table_('users', CFG.USER_HEADERS).filter(function (u) {
    return clean_(u.status) === 'active' && C3_EE_ROLES.indexOf(clean_(u.role)) !== -1;
  });
  var progress = {};
  var counts = {};
  years.forEach(function (fy) {
    var yid = c2Int_(fy.id);
    var st = { total: 0, full: 0, none: 0, partial: 0 };
    users.forEach(function (u) {
      var uid = c2Int_(u.id);
      var items = {};
      assignments.forEach(function (a) {
        if (c2Int_(a.user_id) === uid && c2Int_(a.fiscal_year_id) === yid) items[c2Int_(a.item)] = 1;
      });
      var done = Object.keys(items).length;
      var full = done >= 10;
      st.total++;
      if (full) st.full++;
      else if (done > 0) st.partial++;
      else st.none++;
      progress[uid + '|' + yid] = { items: done, full: full };
    });
    counts[String(yid)] = st;
  });
  return { progress: progress, counts: counts };
}

function c3MyResultData_(uid, yid) {
  var rows = c3ScoresFor_(uid, yid).map(c3PublicScore_);
  var users = table_('users', CFG.USER_HEADERS);
  var uname = {};
  users.forEach(function (u) { uname[c2Int_(u.id)] = fullName_(u); });
  rows.forEach(function (r) {
    r.item_label = r.item + '. ' + (C3_ITEMS[r.item - 1] || '');
    r.evaluator_name = uname[r.evaluator_id] || ('#' + r.evaluator_id);
  });
  rows.sort(function (a, b) {
    if (a.item !== b.item) return a.item - b.item;
    return a.evaluator_name < b.evaluator_name ? -1 : (a.evaluator_name > b.evaluator_name ? 1 : 0);
  });
  return { rows: rows, summary: c3SummaryRows_(rows) };
}

/* ---------- admin/staff: ข้อมูลแต่งตั้ง ---------- */
function apiComp3Data_() {
  var years = fiscalYearsDesc_();
  var users = table_('users', CFG.USER_HEADERS).filter(function (u) {
    return clean_(u.status) === 'active';
  }).map(publicUser_);
  var ee = users.filter(function (u) { return C3_EE_ROLES.indexOf(u.role) !== -1; })
    .sort(function (a, b) { return a.name.localeCompare(b.name, 'th'); });
  var ev = users.filter(function (u) {
    return (u.role === 'director' && u.position === C3_DIRECTOR_POSITION) ||
      u.role === 'deputy' || Number(u.is_head_department) === 1 || Number(u.is_head_grade) === 1;
  }).sort(function (a, b) { return a.name.localeCompare(b.name, 'th'); }).map(function (u) {
    u.cats = c2EvaluatorCats_(u);
    return u;
  });

  var candidates = {};
  ee.forEach(function (eeRow) {
    var key = String(eeRow.id);
    candidates[key] = {};
    for (var item = 1; item <= 10; item++) candidates[key][item] = [];
    ev.forEach(function (evRow) {
      c2EvaluatorOptions_(evRow).forEach(function (opt) {
        for (var item = 1; item <= 10; item++) {
          if (opt.mode === 'grade' && C3_GROUP_A.indexOf(item) === -1) continue;
          if (opt.mode === 'dept' && C3_GROUP_B.indexOf(item) === -1) continue;
          var chk = c3Eligible_(evRow, eeRow, item);
          // c3Eligible_ / c3Can_ คืน [ok, reason] — ต้องอ่าน chk[0]
          if (chk[0]) candidates[key][item].push({
            value: opt.value, evaluator_id: opt.evaluator_id, mode: opt.mode,
            label: opt.label, reason: chk[1]
          });
        }
      });
    });
  });

  var pg = c3ProgressData_();
  return ok_({
    years: years,
    evaluatees: ee,
    evaluators: ev,
    assignments: table_('comp3_assignments', CFG.COMP3_ASSIGN_HEADERS).map(c3PublicAssignment_),
    items: c3ItemsPayload_(),
    candidates: candidates,
    progress: pg.progress,
    progress_counts: pg.counts,
    limits: { teacher: 2, deputy: 1, item10: 1 }
  });
}

function apiComp3AssignAdd_(b) {
  var fy = c2ResolveYear_(b.fiscal_year_id, false);
  var uid = c2Int_(b.user_id);
  var ee = c3Evaluatee_(uid);
  var item = c3Item_(b.item);
  var sel = c2ParseEvaluator_(b.evaluator_id);
  var ev = c3Evaluator_(sel.id);
  c3CheckMode_(ev, sel.mode, item);
  if (c2SameId_(ev, ee)) throw new ApiError_('ประเมินตัวเองไม่ได้');
  var chk = c3Eligible_(ev, ee, item);
  if (!chk[0]) throw new ApiError_('ใช้คนนี้ไม่ได้: ' + chk[1]);
  var yid = c2Int_(fy.id);
  var limit = c3SlotLimit_(ee, item);
  if (c3CountAssignments_(uid, yid, item) >= limit) {
    throw new ApiError_('ข้อนี้ครบจำนวนแล้ว (สูงสุด ' + limit + ' คน) — ถอดคนเดิมก่อน');
  }
  if (c3FindAssignment_(uid, yid, item, c2Int_(ev.id))) throw new ApiError_('รายการนี้มีอยู่แล้ว');
  c3AppendAssignment_(uid, yid, item, c2Int_(ev.id));
  return ok_({ saved: 1, user_id: uid, fiscal_year_id: yid, item: item, evaluator_id: c2Int_(ev.id) });
}

function apiComp3AssignDelete_(b) {
  var fy = c2ResolveYear_(b.fiscal_year_id, false);
  var aid = c2Int_(b.id);
  var rows = table_('comp3_assignments', CFG.COMP3_ASSIGN_HEADERS);
  var found = null;
  rows.forEach(function (a) {
    if (c2Int_(a.id) === aid && c2Int_(a.fiscal_year_id) === c2Int_(fy.id)) found = a;
  });
  if (!found) throw new ApiError_('ไม่พบรายการที่ระบุ');
  deleteRec_('comp3_assignments', CFG.COMP3_ASSIGN_HEADERS, 'id', aid);
  return ok_({ deleted: 1, id: aid });
}

function apiComp3AssignBulk_(b) {
  var fy = c2ResolveYear_(b.fiscal_year_id, false);
  var sel = c2ParseEvaluator_(b.evaluator_id);
  var ev = c3Evaluator_(sel.id);
  var items = [];
  (Array.isArray(b.items) ? b.items : []).forEach(function (v) {
    var it = c2Int_(v);
    if (it && items.indexOf(it) === -1) items.push(it);
  });
  if (!items.length) throw new ApiError_('ยังไม่ได้ติ๊กเลือกข้อประเมิน');
  items.forEach(function (it) { c3Item_(it); c3CheckMode_(ev, sel.mode, it); });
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
    items.forEach(function (item) {
      if (!c3Eligible_(ev, pub, item)[0]) { notAllowed++; return; }
      if (c3CountAssignments_(uid, yid, item) >= c3SlotLimit_(pub, item)) { full++; return; }
      if (c3FindAssignment_(uid, yid, item, c2Int_(ev.id))) return;
      c3AppendAssignment_(uid, yid, item, c2Int_(ev.id));
      saved++;
    });
  });
  return ok_({
    fiscal_year_id: yid, evaluator_id: c2Int_(ev.id), items: items,
    saved: saved, skipped: skipped, self: self, full: full, not_allowed: notAllowed
  });
}

/* ---------- ผู้ให้คะแนน: matrix ---------- */
function apiComp3MyTasks_(b, me) {
  var fy = c2ResolveYear_(b.year, true);
  var yid = c2Int_(fy.id);
  var ev = me;
  var users = table_('users', CFG.USER_HEADERS).filter(function (u) {
    return clean_(u.status) === 'active' && C3_EE_ROLES.indexOf(clean_(u.role)) !== -1;
  }).map(publicUser_);
  var assigns = table_('comp3_assignments', CFG.COMP3_ASSIGN_HEADERS).filter(function (a) {
    return c2Int_(a.fiscal_year_id) === yid && c2Int_(a.evaluator_id) === me.id;
  });
  var assignMap = {};
  assigns.forEach(function (a) { assignMap[c2Int_(a.user_id) + '|' + c2Int_(a.item)] = a; });

  var scores = table_('comp3_scores', CFG.COMP3_SCORE_HEADERS).filter(function (s) {
    return c2Int_(s.fiscal_year_id) === yid;
  });
  var myScore = {}, allScore = {};
  scores.forEach(function (s) {
    var uid = c2Int_(s.user_id);
    if (!allScore[uid]) allScore[uid] = [];
    allScore[uid].push(s);
    if (c2Int_(s.evaluator_id) === me.id) myScore[uid + '|' + c2Int_(s.item)] = s;
  });

  var rows = [];
  users.forEach(function (ee) {
    var uid = c2Int_(ee.id);
    var allowed = {}, reason = {}, assigned = {}, mine = {};
    var any = false;
    for (var item = 1; item <= 10; item++) {
      var asg = assignMap[uid + '|' + item] || null;
      var ck = c3Can_(ev, ee, item, !!asg);
      allowed[item] = ck[0];
      reason[item] = ck[1];
      assigned[item] = !!asg;
      var sc = myScore[uid + '|' + item] || null;
      mine[item] = sc ? c2NumOrNull_(sc.score) : null;
      if (ck[0]) any = true;
    }
    if (me.role !== 'admin' && !any) return;
    rows.push({
      id: uid,
      name: ee.name,
      position: ee.position,
      kind: c2Kind_(ee),
      department: ee.department,
      grade_level: ee.grade_level,
      allowed: allowed,
      reason: reason,
      assigned: assigned,
      my: mine,
      summary: c3SummaryRows_(allScore[uid] || [])
    });
  });
  rows.sort(function (a, b) { return a.name.localeCompare(b.name, 'th'); });

  return ok_({
    year: publicFiscal_(fy),
    years: fiscalYearsDesc_(),
    rows: rows,
    items: c3ItemsPayload_(),
    rubric: C3_LEVELS
  });
}

function apiComp3Save_(b, me) {
  var fy = c2ResolveYear_(b.fiscal_year_id || b.year, false);
  var yid = c2Int_(fy.id);
  var scores = b.scores && typeof b.scores === 'object' ? b.scores : {};
  var rowOnly = c2Int_(b.row_only);
  var saved = 0, skipped = 0;
  var reasons = [];

  Object.keys(scores).forEach(function (key) {
    var uid = c2Int_(key);
    if (!uid || (rowOnly && uid !== rowOnly)) return;
    var inner = scores[key] && typeof scores[key] === 'object' ? scores[key] : {};
    Object.keys(inner).forEach(function (itemKey) {
      var item = c2Int_(itemKey);
      if (item < 1 || item > 10) { skipped++; reasons.push(uid + ':ข้อไม่ถูกต้อง'); return; }
      var score = c2Int_(inner[itemKey]);
      if (score < 1 || score > 4) { skipped++; reasons.push(uid + '/' + item + ':คะแนนไม่ถูกต้อง'); return; }
      var u = getRec_('users', CFG.USER_HEADERS, 'id', uid);
      var ee = u && clean_(u.status) === 'active' ? publicUser_(u) : null;
      if (!ee || !c2Kind_(ee)) { skipped++; reasons.push(uid + ':ไม่อยู่ในกลุ่ม อป.3'); return; }
      var asg = c3FindAssignment_(uid, yid, item, me.id);
      var chk = c3Can_(me, ee, item, !!asg);
      if (!chk[0]) { skipped++; reasons.push(uid + '/' + item + ':' + chk[1]); return; }
      var old = c3FindScore_(uid, yid, item, me.id);
      if (old) {
        updateRec_('comp3_scores', CFG.COMP3_SCORE_HEADERS, 'id', old.id, { score: score });
      } else {
        appendRec_('comp3_scores', CFG.COMP3_SCORE_HEADERS, {
          id: nextId_('comp3_scores', CFG.COMP3_SCORE_HEADERS),
          user_id: uid, fiscal_year_id: yid, item: item,
          evaluator_id: me.id, score: score
        });
      }
      saved++;
    });
  });
  if (!saved && !skipped) throw new ApiError_('ไม่มีข้อมูลให้บันทึก');
  return ok_({ fiscal_year_id: yid, saved: saved, skipped: skipped, reasons: reasons.slice(0, 10) });
}

/* ---------- admin/staff: ภาพรวม ---------- */
function apiComp3Overview_(b) {
  var fy = c2ResolveYear_(b && b.year ? b.year : 0, true);
  var yid = c2Int_(fy.id);
  var users = table_('users', CFG.USER_HEADERS).filter(function (u) {
    return clean_(u.status) === 'active' && C3_EE_ROLES.indexOf(clean_(u.role)) !== -1;
  }).map(publicUser_).sort(function (a, b) { return a.name.localeCompare(b.name, 'th'); });
  var scores = table_('comp3_scores', CFG.COMP3_SCORE_HEADERS).filter(function (s) {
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
    var list = c3SummaryRows_(byUser[c2Int_(u.id)] || []);
    var detail = (byUser[c2Int_(u.id)] || []).map(c3PublicScore_);
    detail.forEach(function (d) {
      d.item_label = d.item + '. ' + (C3_ITEMS[d.item - 1] || '');
      d.evaluator_name = uname[d.evaluator_id] || ('#' + d.evaluator_id);
    });
    return {
      id: u.id, name: u.name, position: u.position, kind: c2Kind_(u),
      summary: list, scores: detail
    };
  });
  return ok_({ year: publicFiscal_(fy), years: fiscalYearsDesc_(), rows: rows });
}

function apiComp3MyResult_(b, me) {
  var fy = c2ResolveYear_(b.year, true);
  return ok_({
    year: publicFiscal_(fy),
    years: fiscalYearsDesc_(),
    comp3: c3MyResultData_(me.id, c2Int_(fy.id))
  });
}
