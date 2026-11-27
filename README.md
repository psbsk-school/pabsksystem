# bskpa-system — ระบบบริหารงานบุคคลและกรรมการ (ฉบับ GitHub Pages + Google Apps Script)

ย้ายระบบเดิมจาก `C:\xampp\htdocs\bskpa-system` (PHP 8 + MariaDB) มาทำงานบน:

- **Frontend**: GitHub Pages → https://psbsk-school.github.io/pabsksystem/
- **Backend**: Google Apps Script Web App (Execute as Me, Anyone)
- **Database**: Google Sheets (`users`, `sessions`, `settings`, `fiscal_years`, …)
- **ไฟล์ลายเซ็น**: Google Drive (โฟลเดอร์ที่กำหนด)

## สถานะปัจจุบัน (Phase 1 ✅)

| ฟีเจอร์ | สถานะ |
| --- | --- |
| Login / Logout / ตรวจสิทธิ์ (token ใน Sheet) | ✅ |
| จัดการบุคลากร (เพิ่ม/แก้ไข/ลบ/ค้นหา) | ✅ |
| จัดการกรรมการ (เพิ่ม/แก้ไข/ลบ/ค้นหา/อัปโหลดลายเซ็น/รีเซ็ตรหัสผ่าน) | ✅ |
| ย้ายข้อมูลจริง 148 คน + ตั้งค่าโรงเรียน + ปีการศึกษา | ✅ |
| แสดงลายเซ็นผ่าน Apps Script proxy (Drive ปิด cross-site hotlink) | ✅ |
| หน้าตา dark-glass + วิดเจ็ตปรับขนาดตัวอักษร | ✅ |

เฟสถัดไป: sending PA, ประเมินรอบ 1/2, แต่งตั้งกรรมการ, รายงาน PA3/SUM3/เลื่อนขั้น

## โครงสร้างไฟล์

```
web/                       frontend (deploy ขึ้น Pages อัตโนมัติ)
  index.html
  app.js                   API_URL + ตรรกะทั้งหมด
  styles.css
  assets/dark-glass.css     copied จากระบบ PHP เดิม
  assets/fontsize.js       วิดเจ็ต A−/A/A+
appsscript/                backend (clasp push)
  Config.gs                Sheet ID, whitelist ทั้งหมด
  Util.gs                  helper, แฮชรหัส, ตรวจบัตร
  Auth.gs                  login/token/session
  Users.gs                 บุคลากร
  Committee.gs             กรรมการ + ลายเซ็น
  Import.gs                นำเข้าข้อมูลครั้งแรก + settings
  Code.gs                  router doGet/doPost
scripts/
  export-users.ps1         ดึง users จาก MariaDB → JSON
  migrate-to-sheets.ps1    ส่ง JSON เข้า Sheet ผ่าน Web App
  deploy.ps1               clasp push + version + update deployment + health
```

## ข้อมูลเข้าสู่ระบบที่ใช้ได้ตอนนี้

| บัญชี | รหัสผ่าน | หมายเหตุ |
| --- | --- | --- |
| `admin` | `a632y5` | ผู้ดูแลระบบ (สุ่มตอนย้ายข้อมูล เพราะบัญชีต้นทางไม่มีเลขบัตร) |
| บุคลากรทั่วไป | `bsk` + 4 หลักสุดท้ายของเลขบัตร | ตามกติกาเดิมใน `save_user.php` |
| กรรมการ `comNNN` | 6 ตัวอักษร (ตัวเลข 4 + a–z 2) | ดูจากสลิปที่ระบบแสดงตอนเพิ่ม/พิมพ์ |

> ถ้าลืมรหัสของบัญชีที่ไม่มีเลขบัตร ให้ใช้หน้า **แก้ไข → รีเซ็ตรหัสผ่าน** (เฉพาะกรรมการ) หรือรัน `export-users.ps1` อีกครั้งเพื่อดู `password_plain`

## การพัฒนา / อัปเดต

### แก้ frontend

```powershell
git add -A
git commit -m "update web"
git push                      # Pages deploy เอง (GitHub Actions)
```

### แก้ backend

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\deploy.ps1 -Description "รายละเอียดการแก้"
```

สคริปต์จะ `clasp push --force` → สร้าง version ใหม่ → อัปเดต deployment (URL เดิมยังใช้ได้) → ทดสอบ `health`

> ถ้า health ขึ้น 403 ให้เปิด Apps Script → Deploy → Manage deployments → ✏️ → Deploy/Allow แล้วรันสคริปต์อีกครั้ง

### ย้ายข้อมูลใหม่จาก MariaDB (ระวัง: จะแทนที่ข้อมูลใน Sheet ทั้งหมด)

```powershell
# 1) start DB ถ้ายังไม่รัน
Start-Process 'C:\xampp\mysql\bin\mysqld.exe' -ArgumentList '--defaults-file=C:\xampp\mysql\bin\my.ini','--standalone'

# 2) ส่งออก + นำเข้า
powershell -ExecutionPolicy Bypass -File .\scripts\export-users.ps1
powershell -ExecutionPolicy Bypass -File .\scripts\migrate-to-sheets.ps1
```

`migrate-to-sheets.ps1` ส่งเป็น UTF-8 bytes (PS 5.1 ถ้าส่ง string จะแปลงเป็น ASCII ทำให้ภาษาไทยกลายเป็น `?`)

> **ตอนนี้ปิด `adminImport` แล้ว** (ค่า `IMPORT_SECRET` ใน `Config.gs` เป็นค่าว่าง) เพื่อป้องกันคนอื่นล้างข้อมูลใน Sheet
> ถ้าต้องย้ายใหม่จริง ๆ: ตั้งค่า secret ชั่วคราวใน `Config.gs` → รัน `scripts\deploy.ps1` → ย้ายข้อมูล → ตั้งค่าเป็น `''` และ deploy อีกครั้ง

## การเชื่อมต่อ

- Spreadsheet ID: `1RWwH1HCpLb_b_nV3uRCK2EvtRPHwuFYAIF0d668lvHg`
- Drive folder ID: `1brllvZdBXq_5O2ELHm7_hpIf_ztuXRlf`
- Script ID: `1LDFZtsz-ccxRYzW9rZJa5focxK24JcptAqgSzbACVYac_2i_ML2dM_hu`
- Web App URL: `https://script.google.com/macros/s/AKfycbwAY2s0jvLP6sIQFEohu09ZuZaU5fn7u9cTxpkAVxgWDtXNPlQI73vSZpo_9Tl56JzF/exec`
- Repo: `https://github.com/psbsk-school/pabsksystem.git`

## กฎสำคัญที่คงจากระบบเดิม

- **ห้าม reuse named placeholder** ใน SQL เดิม (PDO emulate prepares = false) — ฝั่งใหม่ใช้ Sheet แทน แต่ยังคงกติกาข้อมูลเหมือนเดิม
- รหัสผ่านบุคลากร = `bsk` + 4 หลักท้ายบัตร; กรรมการ = สุ่ม 4 ตัวเลข + 2 ตัวอักษรสลับ
- ผอ./รองผอ. เลือกกลุ่มงาน/สายชั้นได้หลายค่า และบังคับวิทยฐานะตามประเภทข้าราชการ
- ลบตัวเอง / admin / กรรมการผ่านหน้าบุคลากรไม่ได้ ต้องใช้หน้ากรรมการ
- ลายเซ็น ≤ 2MB, เฉพาะ JPG/PNG/WebP
- ใช้ `--default-character-set=utf8mb4` ทุกครั้งที่ query MariaDB
