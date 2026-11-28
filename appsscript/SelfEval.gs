/**
 * bskpa-system — Phase 2G: ประเมินตนเอง (ข้อตกลง PA 18 ข้อ)
 *
 * ต้นฉบับ PHP มีช่อง "ผลการประเมินตนเอง" ในฟอร์มราชการทุกฉบับ แต่ไม่มีตารางเก็บข้อมูล
 * (PROJECT_STATUS.md ข้อ 8) — ฟีเจอร์นี้จึงเป็นของใหม่ ไม่ได้ย้ายกติกาเดิม และไม่แตะ
 * รายงานเดิมเลย (SUM3 ยังเว้นช่อง self ว่างตาม PDF ต้นฉบับ)
 *
 * กติกาที่ใช้ร่วมกับเดิมเป๊ะ:
 *  - track จากตำแหน่ง (ผอ./รองผอ. = executive, นอกนั้น teacher) ผ่าน CFG.DIRECTOR_POSITIONS
 *  - criteriaFor_() จาก Eval.gs (เรียง part → sort_order → id)
 *  - points = level / 4 * max_points , part1 เต็ม 60 , part2 เต็ม 40 , รวม /100
 *  - round2_() จาก Eval.gs (ทศนิยม 2 ตำแหน่ง)
 * ไม่มีเกต round1_open/round2_open — self-assessment เป็นข้อมูลของผู้รับการประเมินเอง
 */

var SELF_ROLES = ['teacher', 'deputy', 'director'];

function selfYear_(b) {
  var years = fiscalYearsDesc_();
  var yid = parseInt(b && b.year, 10) || 0;
  if (yid) {
    var fy = getRec_('fiscal_years', CFG.FISCAL_HEADERS, 'id', yid);
    if (!fy) throw new ApiError_('ไม่พบปีงบประมาณที่ระบุ');
    return parseInt(fy.id, 10);
  }
  var active = years.filter(function (y) { return y.is_active; })[0];
  if (!active) throw new ApiError_('ยังไม่มีปีงบประมาณที่เปิดใช้งาน — ติดต่อ admin');
  return parseInt(active.id, 10);
}

function selfTrack_(u) {
  return CFG.DIRECTOR_POSITIONS.indexOf(clean_(u.position)) !== -1 ? 'executive' : 'teacher';
}

function selfRows_(uid, yid) {
  return table_('self_evaluations', CFG.SELF_HEADERS).filter(function (r) {
    return parseInt(r.user_id, 10) === parseInt(uid, 10) &&
      parseInt(r.fiscal_year_id, 10) === parseInt(yid, 10);
  });
}

/** คะแนนจากระดับที่กรอก — ใช้สูตรเดียวกับ evalSave (level/4*max_points) */
function selfTotals_(criteria, levels) {
  var part1 = 0, part2 = 0, done = 0;
  criteria.forEach(function (c) {
    var cid = String(parseInt(c.id, 10) || 0);
    var lv = parseInt(levels[cid], 10) || 0;
    if (lv < 1 || lv > 4) return;
    var pts = round2_(lv / 4 * (Number(c.max_points) || 0));
    if (parseInt(c.part, 10) === 1) part1 += pts; else part2 += pts;
    done++;
  });
  return {
    done: done,
    part1_score: round2_(part1),
    part2_score: round2_(part2),
    total: round2_(part1 + part2)
  };
}

function apiSelfGet_(b, actor) {
  var yid = selfYear_(b);
  var fy = getRec_('fiscal_years', CFG.FISCAL_HEADERS, 'id', yid);
  var u = getRec_('users', CFG.USER_HEADERS, 'id', actor.id);
  if (!u) throw new ApiError_('ไม่พบบัญชีของคุณ');
  if (clean_(u.status) !== 'active') throw new ApiError_('บัญชีของคุณไม่ได้สถานะ active', 403);

  var track = selfTrack_(u);
  var crit = criteriaFor_(track);
  var levels = {};
  var updatedAt = '';
  selfRows_(actor.id, yid).forEach(function (r) {
    var cid = String(parseInt(r.criterion_id, 10) || 0);
    levels[cid] = parseInt(r.level, 10) || 0;
    var at = clean_(r.updated_at);
    if (at > updatedAt) updatedAt = at;
  });
  var totals = selfTotals_(crit, levels);

  return ok_({
    year: publicFiscal_(fy),
    years: fiscalYearsDesc_().filter(function (y) { return !y.is_active; }),
    track: track,
    track_label: track === 'executive' ? 'สายผู้บริหารสถานศึกษา (ผอ./รอง ผอ.)' : 'สายครู',
    criteria: crit.map(publicCriterion_),
    levels: levels,
    done: totals.done,
    total_criteria: crit.length,
    part1_score: totals.part1_score,
    part2_score: totals.part2_score,
    total: totals.total,
    completed: totals.done === crit.length,
    updated_at: updatedAt
  });
}

function apiSelfSave_(b, actor) {
  if (SELF_ROLES.indexOf(actor.role) === -1) {
    throw new ApiError_('บทบาทนี้ไม่สามารถประเมินตนเองได้', 403);
  }
  var yid = selfYear_(b);
  var fy = getRec_('fiscal_years', CFG.FISCAL_HEADERS, 'id', yid);
  var u = getRec_('users', CFG.USER_HEADERS, 'id', actor.id);
  if (!u || !fy) throw new ApiError_('ไม่พบบัญชีหรือปีงบประมาณที่ระบุ');
  if (clean_(u.status) !== 'active') throw new ApiError_('บัญชีของคุณไม่ได้สถานะ active', 403);

  var track = selfTrack_(u);
  var crit = criteriaFor_(track);
  var levels = b && b.levels && typeof b.levels === 'object' ? b.levels : {};
  var given = Object.keys(levels).length;
  if (given !== crit.length) {
    throw new ApiError_('ประเมินตนเองยังไม่ครบทุกข้อ (' + given + '/' + crit.length + ')');
  }

  var at = new Date().toISOString();
  var rows = [];
  crit.forEach(function (c) {
    var cid = parseInt(c.id, 10) || 0;
    var lv = parseInt(levels[String(cid)], 10) || 0;
    if (lv < 1 || lv > 4) {
      throw new ApiError_('มีข้อที่ยังไม่ได้ให้ระดับหรือ level ไม่ถูกต้อง (ข้อ ' + clean_(c.code) + ')');
    }
    rows.push({
      criterion_id: cid,
      level: lv,
      points: round2_(lv / 4 * (Number(c.max_points) || 0))
    });
  });

  // แทนที่ทั้งชุดของ (คน, ปี) — ใช้ snapshot ก่อนลบ เหมือน evalSave เดิม
  selfRows_(actor.id, yid).forEach(function (r) {
    deleteRec_('self_evaluations', CFG.SELF_HEADERS, 'id', r.id);
  });
  rows.forEach(function (r) {
    appendRec_('self_evaluations', CFG.SELF_HEADERS, {
      id: nextId_('self_evaluations', CFG.SELF_HEADERS),
      user_id: parseInt(actor.id, 10),
      fiscal_year_id: yid,
      criterion_id: r.criterion_id,
      level: r.level,
      points: r.points,
      updated_at: at
    });
  });

  audit_('selfSave', actor, 'บันทึกประเมินตนเอง ปีงบ ' + clean_(fy.year_name));
  var totals = selfTotals_(crit, levels);
  return ok_({
    year: publicFiscal_(fy),
    criteria_saved: rows.length,
    part1_score: totals.part1_score,
    part2_score: totals.part2_score,
    total: totals.total,
    updated_at: at
  });
}
