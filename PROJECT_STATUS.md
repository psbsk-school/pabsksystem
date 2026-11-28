# PROJECT STATUS — bskpa-system (School PA Management System)
> สำรวจจริงจากโค้ด + DB วันที่ 2026-09-26 — เอกสารสำหรับเริ่ม Session ใหม่ ห้ามตัดทอน

## 1. Architecture
- **Stack**: PHP 8 (XAMPP, `C:\xampp\php\php.exe`) + MariaDB (`bskpa_system`, root/empty) + Bootstrap 5.3 CDN + jQuery + Select2. ไม่มี framework/router/composer.
- **Pattern**: ไฟล์ PHP แยกตาม role เป็นโฟลเดอร์ (`admin/`, `teacher/`, `staff/`, `director/`, `committee/`) + ไฟล์ root ใช้ร่วม (`index.php`, `db.php`, `directory.php`, `profile.php`, `save_profile.php`, `settings.php`, `comp2.php`, `comp3.php`, `comp2_lib.php`, `comp3_lib.php`). ฟอร์มกับตัวประมวลผลแยกไฟล์ (`add_X.php` + `save_X.php`).
- **Theme**: `assets/css/dark-glass.css` (dark glassmorphism, ทุกหน้ามี `data-bs-theme="dark"`) + `assets/js/fontsize.js` (วิดเจ็ต A−/A/A+ ลอย, จำค่า localStorage `siteFontScale`). ฟอนต์ Prompt + Sarabun.
- **DB access**: `$pdo` จาก `db.php` (PDO, ERRMODE_EXCEPTION, FETCH_ASSOC, EMULATE_PREPARES=false). **กฎเหล็ก: ห้าม reuse named placeholder (`:u` ซ้ำใน statement เดียว → HY093) เพราะปิด emulate prepares.**
- **Auth**: session `user_id/username/role/name`; `password_hash/password_verify`. Guard ทุกไฟล์ต้นไฟล์. Map: admin→admin/dashboard, staff→staff/dashboard, teacher/deputy→teacher/dashboard, director→director/dashboard, committee→committee/dashboard.
- **ภาษาไทยใน DB**: ตารางใช้ utf8mb4. **ห้ามรัน .sql ผ่าน mysql.exe โดยไม่ใส่ `--default-character-set=utf8mb4`** (เคยพังเป็น mojibake ทั้งก้อนมาแล้ว — ดูหัวข้อปัญหา).

## 2. Database (12 ตาราง, MariaDB)
- **users (148)**: id, username(UNI), password(hash), prefix, first_name, last_name, id_card(13,UNI,NULLได้หลายแถว), personnel_type ENUM(ข้าราชการ,พนักงานราชการ,ลูกจ้าง), position ENUM(ผู้อำนวยการ,รองผู้อำนวยการ,ครู,ครูผู้ช่วย,ครูผู้สอน,ครูพี่เลี้ยง), academic_standing VARCHAR, **department/grade_level = JSON array เก็บใน LONGTEXT** (MariaDB alias), subject_group, room TINYINT 1-6, **salary_rank VARCHAR(20), salary_amount DECIMAL(10,2)** (เงินเดือนเดือน ต.ค.), is_head_department/is_head_grade TINYINT(1), committee_position (เฉพาะกรรมการ), signature_path (`uploads/signatures/sig_*.jpg|png|webp`), role ENUM(admin,staff,teacher,director,deputy,committee), status, created_at. **ห้าม SELECT `password` มาแสดง.**
- **fiscal_years (3)**: id, year_name(UNI), start_date, end_date, is_active(มีได้ปีเดียว), round1_open, round2_open (สวิตช์ให้คะแนน), view1_open, view2_open (สวิตช์ครูดูผล). ปี active ปัจจุบัน: **2570 (id=5, R1 เปิดประเมิน+เปิดดูผล, R2 ปิด)**.
- **pa_submissions (3)**: id, user_id, fiscal_year_id (UNIQUE คู่), pa_agreement_link, report_1_link, report_2_link (VARCHAR 500, NULL).
- **evaluations (7)**: id, pa_submission_id, committee_id (FK→users, **SET NULL**), round(1/2), score DECIMAL(5,2), workload_pass, part1_score, part2_score, comment/strengths/improvements/other_comments, status, evaluated_at. UNIQUE(submission,committee,round).
- **eval_criteria (36)**: track ENUM(teacher,executive), part, code, title, max_points, sort_order. สายครู: 15 ข้อ×4.00 (1.1-1.8/2.1-2.4/3.1-3.3) + P2 (20/10/10). สายผู้บริหาร: 15 ข้อ (1.1-1.6/2.1-2.3/3.1-3.2/4.1-4.2/5.1-5.2) + P2 (20/10/10).
- **eval_scores (126)**: evaluation_id, criterion_id, level(1-4), points (=level/4×max_points). FK CASCADE ทั้งคู่ (criterion RESTRICT).
- **eval_assignments (310)**: user_id, fiscal_year_id, committee_id, seq(1=ประธาน,2-3=กรรมการ). UNIQUE(user,year,seq) + UNIQUE(user,year,committee). FK: user/committee CASCADE, year RESTRICT.
- **comp2_scores (266)**: user_id, fiscal_year_id, part ENUM(part1,part2), evaluator_id, score, note. UNIQUE(user,year,part,evaluator). **part2 ของครูมีได้ 2 คน (รองสายชั้น+หัวหน้าสายชั้น) เอาค่าเฉลี่ย.**
- **comp2_assignments (306)**: user_id, fiscal_year_id, part, evaluator_id. UNIQUE 4 คอลัมน์.
- **comp3_scores (54)**: user_id, fiscal_year_id, item(1-10), evaluator_id, score(1-4). UNIQUE 4 คอลัมน์. CHECK score 1-4/item 1-10.
- **comp3_assignments (1988)**: user_id, fiscal_year_id, item, evaluator_id. UNIQUE 4 คอลัมน์.
- **settings (2 keys)**: `school_name`=โรงเรียนบ้านสุไหงโก-ลก, `affiliation`=สพป.นราธิวาส เขต 2 (ใช้ในฟอร์ม PA3).
- **ไฟล์ SQL**: database.sql (ฐาน) + database_{users,committee,assign,fiscal,view,role,salary,settings,comp2,comp2_assign,comp2_v2,comp3,comp3_assign}.sql (รันแล้วทุกไฟล์).
- **ข้อมูล**: roles = admin1/staff1/teacher102/director1/deputy3/committee40. ลายเซ็นจริง 3 ไฟล์ใน uploads/signatures/.

## 3. สูตรคำนวณ (ห้ามเปลี่ยนโดยไม่ถาม)
- **PA (องค์ประกอบที่ 1)**: points = level/4 × max_points; ส่วนที่ 1 รวม 60, ส่วนที่ 2 รวม 40 (P2-1=20,P2-2=10,P2-3=10); รวม /100. **ผ่าน = ภาระงานตาม ก.ค.ศ. และกรรมการแต่ละคน ≥70** (ตัดสินรายกรรมการ).
- **Track**: ตำแหน่ง ผอ./รองผอ. → executive, นอกนั้น teacher.
- **องค์ประกอบที่ 2**: ตอนที่ 1 (เต็ม 6: ครู←หัวหน้ากลุ่ม/รองกลุ่มงานที่สังกัดตรง, รอง←ผอ.) + ตอนที่ 2 (เต็ม 4: ครู←รองสายชั้นตามเกรดที่รับผิดชอบ+หัวหน้าสายชั้น เฉลี่ย 2 คน, รอง←ผอ.). **อ.1-อ.3 นับรวมเป็นสายชั้นอนุบาลเดียวกัน** (`norm_grades`/`grades_overlap` ใน comp2_lib). เทียบช่วง: 1–2→2, 3–4→4, 5–6→6, 7–8→8, 9–10→10 (`comp2_final`, `comp2_summary`). จำนวน: ตอนที่ 1 = 1 คน; ตอนที่ 2 ครู = 2 คน, รอง = 1 คน (`comp2_limits`).
- **องค์ประกอบที่ 3**: 10 ข้อ × 1–4 (เกณฑ์ใน `comp3_items()` ใน comp3_lib). ผู้ประเมิน: ข้อ 1,4,6,7,8,9,10 = รองสายชั้น/หัวหน้าสายชั้น (ครูที่เป็นหัวหน้าสายชั้น ← ผอ.+รองสายชั้น); ข้อ 2,3,5 = รองกลุ่มงาน/หัวหน้ากลุ่มงาน (ครูที่เป็นหัวหน้ากลุ่ม ← ผอ.+รองกลุ่มงาน); **ข้อ 10 มีผู้ประเมินได้ 1 คนเท่านั้น**; รองผอ. ทุกข้อ ← ผอ. คนเดียว; ห้ามประเมินตัวเอง (`comp3_eligible`). แปลงฐาน 10 = รวม ÷ (4 × จำนวนคะแนนที่ให้) × 10 (`comp3_summary`).
- **เลื่อนเงินเดือน** (`admin/promotion_report.php`): รวม 100 = **องค์ 1 (PA เฉลี่ยรอบ เทียบ 100→80)** + องค์ 2 (เต็ม 10) + องค์ 3 (เต็ม 10). ระดับ: ดีเด่น ≥90, ดีมาก 80–89.99, ดี 70–79.99, **พอใช้ 50–69.99**, ต่ำกว่า = ปรับปรุง. ต้องครบ 3 องค์ประกอบจึงตัดสิน.

## 4. รหัสผ่าน/username
- บุคลากร: username = เลขท้าย 6 หลักบัตร, password = `bsk` + 4 หลักท้าย (hash). id_card validate checksum ไทยทั้ง JS+PHP. แก้ไขล็อก id_card/username/password.
- กรรมการ: username = `comNNN` running, password = **สุ่ม 6 หลัก (เลข 4 + a–z 2, shuffle)** via `random_committee_password()` ใน `admin/committee_helper.php` (ใช้ทั้ง save/import/reset/print). แสดง plain ครั้งเดียว + ปุ่มคัดลอก (`committee_cred_text`). ดูรหัสเก่าไม่ได้ (hash) → ใช้ reset + พิมพ์สลิป (`print_committees.php` มีโหมด roster กับ reset+slips).

## 5. ไฟล์/ฟังก์ชันหลัก (44 ไฟล์ PHP)
- **Auth**: index.php (login dark-glass), login_action.php, logout.php, db.php.
- **บุคลากร (admin)**: personnel.php (CRUD list + ลบ, เรียงประเภท>ตำแหน่ง), add_user.php (ฟอร์ม + edit ?id=, JS ล็อกวิทยฐานะ/ผู้บริหาร multi-Select2/ตัวอย่าง user-pass), save_user.php (insert/update + validate), import_users.php (CSV + alias ไทย/อังกฤษ + sample), delete_user.php (POST, ห้ามลบตัวเอง/admin/กรรมการ, แจ้ง CASCADE).
- **กรรมการ**: committees.php (list+ลบ+ค้นหา, เรียงตำแหน่ง), add_committee.php (add/edit + อัปโหลดลายเซ็น JPG/PNG/WebP ≤2MB), save_committee.php, import_committees.php (CSV + running com), print_committees.php (รายชื่อ / reset+สลิป).
- **แต่งตั้ง**: assign_committees.php (PA: 1 คน=3 กรรมการ seq1=ประธาน, 2 วิธี, bulk+checkbox, ห้ามชื่อซ้ำผู้ถูกประเมิน), assign_comp2.php (รายตอน + bulk + progress cards + รายชื่อย่อขยาย), assign_comp3.php (รายข้อ 1-10 + group รอง/หน.สายชั้น/หน.กลุ่ม/ครูแยกสายชั้น + checkbox รายกลุ่ม), assign_report.php (รายงานสถานะแยกกลุ่มสาระ/สายชั้น/วิทยฐานะแบบ tab).
- **ประเมิน**: committee/dashboard.php (เฉพาะงานที่ได้รับมอบหมาย + badge ประธาน/กรรมการ + ปุ่มรอบ/ล็อก), committee/evaluate.php + save_evaluation.php (ฟอร์ม rubric + เกตว่างรอบปิด + กันข้ามสิทธิ์), comp2.php (matrix 2 tabs + bulk ใส่คะแนน + เรียงหัวตาราง), comp3.php (matrix 10 ข้อ + optgroup สายชั้น/รอง).
- **ส่ง PA (teacher)**: submit_pa.php/save_pa.php (upsert 3 ลิงก์, validate URL, ปี active), results.php (ผลรายรอบตามสวิตช์ view + comp2/comp3 ของตัวเอง), teacher/dashboard.php (สถานะส่ง + ปุ่ม comp2/comp3 โผล่เฉพาะผู้ได้รับแต่งตั้ง).
- **staff**: dashboard.php (สรุป comp2 + ตารางรายคน + พิมพ์ A4 แยกสายชั้น/กลุ่มรอง), tracking.php (ติดตามส่ง PA: tabs รายคน/กลุ่มสาระ/สายชั้น + sub-tabs เล่ม/R1/R2 + ตัวกรองมิติ), progress.php (ติดตาม 3 องค์ประกอบ + พิมพ์).
- **director/dashboard.php**: starter + ปุ่ม profile/comp2/comp3.
- **profile.php + save_profile.php** (root, teacher/deputy/director/staff แก้ข้อมูลตัวเอง; id อ้างจาก session เท่านั้น, ล็อก id_card/username/role/status), **settings.php** (root, admin+staff: school_name/affiliation), **directory.php** (root, admin+staff: tabs บุคลากร/กรรมการ + ค้นหา/เรียงหัวตาราง/A-/A/A+).
- **รายงาน**: pa3_report.php (PA 3/ส–บส ตรงฟอร์มราชการ TH Sarabun 16pt + ลายเซ็นจริง + พิมพ์มี/ไม่มีเซ็น), sum3_report.php (ตาม SUM3.docx/SUM3.pdf: ส่วน 1-4, self ว่าง, ลายเซ็น ผอ.+ชื่อในวงเล็บ), summary_3comp.php (ตาม ฟอร์มสรุป 3 องค์.docx หน้า 1-3: ฟอนต์ TH SarabunIT๙ 16/18/14/12pt + ติ๊กประธาน + สรุปรวม % 5 ระดับ), promotion_report.php.
- **ปีงบ (admin/fiscal_years.php)**: CRUD + active ปีเดียว (transaction) + สวิตช์ เปิดประเมิน R1/R2 และ เปิดดูผล R1/R2 (view1_open/view2_open). ** evaluations ถูกบล็อกเมื่อรอบปิด (save_evaluation + evaluate fieldset disabled).**

## 6. เมทริกซ์สิทธิ์ (สรุป)
- admin: ทุกอย่าง · **`userResetPassword` (เฉพาะ admin)**: ตั้งรหัสบุคลากรใหม่ = `bsk`+4 หลักท้ายบัตร (หรือสุ่ม 6 หลักถ้าไม่มีบัตร), แสดง plain ครั้งเดียว, ลบ session ทุกเครื่องของเป้าหมาย, บันทึก audit `userPasswordReset`.
- staff: directory, tracking, progress, settings, pa3/sum3/summary/promotion reports, comp2/comp3 overviews (อ่าน), **แต่งตั้งทั้ง 4 หน้า (assign_committees, assign_comp2, assign_comp3)** + assign_report. **ปรับสิทธิ์ใน Apps Script (ไม่ใช่กติกา PHP เดิม): staff ได้ CRUD บุคลากร/กรรมการเท่า admin** (ทุก action ถูก audit). ทำไม่ได้: ปีงบ, fiscal, import, reset รหัส, ให้คะแนน (comp2.php/comp3.php/evaluate.php บล็อก).
- teacher/deputy: ส่ง PA, ดูผล (ตามสวิตช์), profile, comp2/comp3 desk (เฉพาะที่ได้รับแต่งตั้ง + ตรงกติกา).
- director: profile, comp2/comp3 desk (ตามสิทธิ์), dashboard. **ตำแหน่งผู้อำนวยการไม่ต้องส่งข้อตกลง PA/รายงาน PA, ไม่ปรากฏในหน้าติดตาม PA, ไม่ได้รับการแต่งตั้งกรรมการ (eval_assignments) และไม่แสดงใน “รายงานสถานะแต่งตั้งกรรมการประเมิน” (พร้อมตำแหน่งที่ไม่ระบุ)** (ปรับเฉพาะหน้าส่ง/ติดตาม PA, การแต่งตั้ง อป.1 และรายชื่อในหน้ารายงานสถานะแต่งตั้ง — ตัวเลข/สูตรในแบบพิมพ์, กติกาการประเมิน อป.2/อป.3 และรายงานอื่นยังคงตามฟอร์มราชการเดิม รวมถึง ผอ. เป็นผู้ประเมินรองผอ. และเซ็นรายงาน).
- committee: dashboard งานที่ได้รับมอบหมาย + evaluate (ต้องถูกแต่งตั้ง + รอบเปิด).
- **PA tracking (admin + staff เท่านั้น)**: หน้าติดตามการส่ง PA มีช่องติ๊กเลือก — ลบลิงก์ได้รายคน / หลายคน / ทั้งปีที่กำลังดู (`paLinksDelete`, ลบแถว submission ทั้งแถวของปีนั้น + บันทึก audit; ไม่มีในบทบาทอื่น).

## 7. ปัญหาที่พบ + วิธีแก้
1. **Thai ENUM mojibake ทั้งก้อน** (position/personnel_type + eval_criteria titles): สาเหตุรัน .sql ผ่าน mysql.exe บน Windows ไม่ใส่ charset → ถูกอ่านเป็น TIS-620. แก้: ALTER/seed ใหม่ผ่าน PHP PDO (utf8mb4) + ตรวจด้วย codepoint/bin2hex (ห้ามเชื่อตาเปล่า: terminal โชว์ mojibake ได้). **ป้องกัน: รัน SQL CLI ต้อง `--default-character-set=utf8mb4` เสมอ** (เขียนเตือนไว้หัวไฟล์ .sql แล้ว). ผลข้างเคียง: แถวเก่า 104 แถวถูก coerce เป็น '' → ตั้ง NULL ให้แล้ว ต้องกรอกใหม่.
2. **ไฟล์ไทยที่ model พิมพ์อาจเพี้ยนระดับ codepoint** (เช่น 0E32 เกิน/ขาดใน escape `\u{...}`): verifica ด้วย PHP (strpos/bin2hex/mb_ord) อย่าเชื่อสายตา; เคยเจอ ref ผิดเพราะพิมพ์ ว/า สลับ.
3. **PowerShell 5.1**: ใช้ `&&` ไม่ได้ (ใช้ `; if ($?) {...}`), ห้าม `php -r` มี quote ซับซ้อน (เขียนไฟล์ temp ใน `C:\Users\ACER\AppData\Local\Temp\opencode\` แล้วรันแทน), เรียก exe มีช่องว่างต้อง `& "..."`.
4. **Edit tool**: oldString ต้องตรง byte เป๊ะ (เจอ whitespace หลุด → แพตช์ตามเลขบรรทัดด้วย PHP script แทนได้). ห้าม heredoc ในสคริปต์แพตช์ถ้า newline หาย (ใช้ array + implode("\n")).
5. **MySQL**: ADD UNIQUE ก่อน DROP เก่าเสมอ (FK ต้องการ index), `DROP KEY IF EXISTS` ใช้ได้บน MariaDB.
6. **ความไม่ตรงกันที่รู้แล้ว**: (a) part2 ของ PA ในระบบเต็ม 40 แต่ฟอร์มราชการตอนที่ 2 เต็ม 20 → summary_3comp แปลง /2 ตามโน้ตในฟอร์ม; (b) comp2 ใน docx ใช้สเกล level×weight ไม่ตรงระบบ (parts/bands) → หน้า 2 ของ summary แสดงสรุปของระบบ; (c) SUM3.docx ใช้สระอะแยก (U+0E4D+U+0E32) แต่ render เหมือนกัน; (d) ฟอร์มมี typo ("คแนน", "ส่วนร่าม") คงไว้ตามต้นฉบับ; (e) item 10 ของ comp3_assignments เคยมีคนละ 2 คน (bulk เก่า) → ล้างเหลือ 1 แล้ว (เก็บ 104 ลบ 93) โค้ดล็อกแล้ว.
7. **เทส CLI**: `session_start()` ใน include จะล้าง `$_SESSION` ที่เซ็ตไว้ → ในสคริปต์เทสต้อง `session_id(); session_start();` ก่อน แล้วค่อยเซ็ต `$_SESSION` หลัง require? (แพตเทิร์นที่ใช้: session_id+start ต้นไฟล์ แล้วเซ็ต $_SESSION ก่อน include — เนื่องจาก include เรียก session_start ซ้ำจะ warning แต่ค่า $_SESSION ที่เซ็ตไว้หลัง start ครั้งแรกยังคงอยู่). ใช้ transaction + ROLLBACK ทุกเทส DB, ลบไฟล์ temp ทุกครั้ง.

## 8. งานที่กำลังทำ / ถัดไป
- ไม่มีงานค้าง (เฟส SUM3 PDF-matching เสร็จล่าสุด).
- ผู้ใช้สั่งงานแบบ incremental ทีละเฟส — ถัดไปที่เป็นไปได้: (1) เปลี่ยนรหัสเอง + audit log (ยังไม่มี), (2) สถานะรอบ/ปีถัดไป, (3) ลบข้อมูลทดสอบ (evaluations 7 แถวเป็นของจริงแล้ว ระวัง), (4) สำรอง DB ก่อนแก้ schema ใหญ่. **หมายเหตุ: ระบบประเมินตนเองออนไลน์ถูกลบตามความเป็นจริงของโรงเรียน (แบบพิมพ์ยังมีช่องตามฟอร์มราชการเดิม)**
