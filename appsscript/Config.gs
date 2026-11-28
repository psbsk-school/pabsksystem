/**
 * bskpa-system — Config
 * เก็บค่าคงที่และ whitelist ทั้งหมดที่ดึงมาจาก PHP เดิม
 */

var CFG = {
  SHEET_ID: '1RWwH1HCpLb_b_nV3uRCK2EvtRPHwuFYAIF0d668lvHg',
  DRIVE_FOLDER_ID: '1brllvZdBXq_5O2ELHm7_hpIf_ztuXRlf',
  PASSWORD_SALT: 'bskpa::school::2026',
  SESSION_HOURS: 8,
  IMPORT_SECRET: '', // ปิดไว้หลังย้ายข้อมูลจริง — เปิดชั่วคราวเฉพาะตอนย้ายใหม่

  USER_HEADERS: [
    'id', 'username', 'password', 'prefix', 'first_name', 'last_name',
    'id_card', 'personnel_type', 'position', 'academic_standing',
    'department', 'subject_group', 'grade_level', 'room',
    'salary_rank', 'salary_amount', 'is_head_department', 'is_head_grade',
    'committee_position', 'signature_path', 'role', 'status', 'created_at'
  ],
  SETTINGS_HEADERS: ['k', 'v', 'updated_at'],
  SESSION_HEADERS: ['token', 'user_id', 'role', 'name', 'expires_at', 'created_at'],
  // Phase 2H: admin กำหนดรายชื่อที่ staff แต่ละคนจัดการได้ (allowlist ต่อบัญชี)
  STAFF_GRANT_HEADERS: ['id', 'staff_id', 'target_id', 'scope', 'note', 'created_at', 'created_by'],

  // เตรียมไว้สำหรับเฟสถัดไป
  FISCAL_HEADERS: ['id', 'year_name', 'start_date', 'end_date', 'is_active', 'round1_open', 'round2_open', 'view1_open', 'view2_open'],
  SUBMISSION_HEADERS: ['id', 'user_id', 'fiscal_year_id', 'pa_agreement_link', 'report_1_link', 'report_2_link', 'updated_at'],
  EVAL_HEADERS: ['id', 'pa_submission_id', 'committee_id', 'round', 'score', 'workload_pass', 'part1_score', 'part2_score', 'comment', 'strengths', 'improvements', 'other_comments', 'status', 'evaluated_at'],
  CRITERIA_HEADERS: ['id', 'track', 'part', 'code', 'title', 'max_points', 'sort_order'],
  EVAL_SCORE_HEADERS: ['id', 'evaluation_id', 'criterion_id', 'level', 'points'],
  ASSIGN_HEADERS: ['id', 'user_id', 'fiscal_year_id', 'committee_id', 'seq'],
  COMP2_SCORE_HEADERS: ['id', 'user_id', 'fiscal_year_id', 'part', 'evaluator_id', 'score', 'note'],
  COMP2_ASSIGN_HEADERS: ['id', 'user_id', 'fiscal_year_id', 'part', 'evaluator_id'],
  COMP3_SCORE_HEADERS: ['id', 'user_id', 'fiscal_year_id', 'item', 'evaluator_id', 'score'],
  COMP3_ASSIGN_HEADERS: ['id', 'user_id', 'fiscal_year_id', 'item', 'evaluator_id'],
  AUDIT_HEADERS: ['id', 'at', 'user_id', 'username', 'role', 'action', 'detail'],
  // Phase 2G — ฟีเจอร์ใหม่: ต้นฉบับ PHP ไม่มีตารางเก็บ self-evaluation
  SELF_HEADERS: ['id', 'user_id', 'fiscal_year_id', 'criterion_id', 'level', 'points', 'updated_at'],

  PREFIXES: ['นาย', 'นาง', 'นางสาว', 'เด็กชาย', 'เด็กหญิง', 'ว่าที่ร้อยตรี', 'ว่าที่ร้อยโท', 'ดร.'],
  PERSONNEL_TYPES: ['ข้าราชการ', 'พนักงานราชการ', 'ลูกจ้าง'],
  POSITIONS: ['ผู้อำนวยการ', 'รองผู้อำนวยการ', 'ครู', 'ครูผู้ช่วย', 'ครูผู้สอน', 'ครูพี่เลี้ยง'],
  DIRECTOR_POSITIONS: ['ผู้อำนวยการ', 'รองผู้อำนวยการ'],
  STANDINGS: ['เชี่ยวชาญพิเศษ', 'เชี่ยวชาญ', 'ชำนาญการพิเศษ', 'ชำนาญการ', 'ไม่มีวิทยฐานะ'],
  DEPARTMENTS: ['วิชาการ', 'งบประมาณ', 'งานบุคคล', 'บริหารทั่วไป', 'กิจการนักเรียน'],
  SUBJECT_GROUPS: ['ภาษาไทย', 'คณิตศาสตร์', 'วิทยาศาสตร์และเทคโนโลยี', 'สังคมศึกษาฯ', 'สุขศึกษาและพลศึกษา', 'ศิลปะ', 'การงานอาชีพ', 'ภาษาต่างประเทศ', 'ปฐมวัย', 'ผู้บริหาร'],
  GRADES: ['อ.1', 'อ.2', 'อ.3', 'ป.1', 'ป.2', 'ป.3', 'ป.4', 'ป.5', 'ป.6'],
  SALARY_RANKS: ['ครูผู้ช่วย', 'คศ.1', 'คศ.2', 'คศ.3', 'คศ.4', 'คศ.5'],
  COMMITTEE_POSITIONS: ['ผู้อำนวยการ', 'รองผู้อำนวยการ', 'ครู', 'ศึกษานิเทศก์', 'ผู้ทรงคุณวุฒิ', 'ผู้ช่วยศาสตราจารย์', 'รองศาสตราจารย์', 'ศาสตราจารย์'],
  ROLES: ['admin', 'staff', 'teacher', 'director', 'deputy', 'committee'],
  PROFILE_EDIT_ROLES: ['teacher', 'deputy', 'director', 'staff'],
  DASHBOARD: {
    admin: '#/dashboard', staff: '#/dashboard', teacher: '#/dashboard',
    deputy: '#/dashboard', director: '#/dashboard', committee: '#/dashboard'
  }
};
