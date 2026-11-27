# Test3 — GitHub Pages + Google Apps Script

โครงสร้างโปรเจกต์สำหรับ deploy frontend บน **GitHub Pages** และใช้ **Google Apps Script** เป็น backend เชื่อม **Google Sheets + Google Drive**

```
.
├── web/                     # frontend → GitHub Pages
│   ├── index.html
│   ├── styles.css
│   └── app.js               # ใส่ Web App URL ที่นี่
├── appsscript/              # backend → clasp push ขึ้น Apps Script
│   ├── appsscript.json
│   └── Code.gs              # ใส่ Spreadsheet ID / Drive Folder ID ที่นี่
├── .clasp.json              # scriptId + rootDir
├── .github/workflows/
│   └── deploy-pages.yml     # deploy web/ ขึ้น Pages อัตโนมัติ
└── package.json             # คำสั่งย่อ gas:* / gh:*
```

## เครื่องมือที่ติดตั้งแล้ว

| เครื่องมือ | Version | สถานะ |
| --- | --- | --- |
| Git | 2.55.0 | พร้อม (ตั้งค่า user.name / user.email แล้ว) |
| GitHub CLI (`gh`) | 2.106.0 | ติดตั้งแล้ว **ยังไม่ได้ login** |
| Google Apps Script CLI (`clasp`) | 3.4.1 | ติดตั้งและ login แล้ว |

## 1) ตั้งค่า GitHub (ยังไม่มี repo)

เปิด PowerShell ที่โฟลเดอร์นี้ แล้วรัน:

```powershell
gh auth login          # เลือก GitHub.com → HTTPS → Login with web browser
gh repo create test3 --public --source=. --remote=origin --push
```

หรือถ้าสร้าง repo ที่เว็บไว้แล้ว:

```powershell
git remote add origin https://github.com/<YOUR_USER>/<REPO>.git
git branch -M main
git push -u origin main
```

จากนั้นไปที่ **Settings → Pages → Build and deployment → Source: GitHub Actions** (workflow `deploy-pages.yml` จะ deploy โฟลเดอร์ `web/` ให้ทุกครั้งที่ push `main`)

## 2) ตั้งค่า Apps Script

เลือกอย่างใดอย่างหนึ่ง:

**A. สร้างโปรเจกต์ใหม่**

```powershell
clasp create --title "test3-api" --type webapp --rootDir appsscript
```

**B. ใช้โปรเจกต์ที่มีอยู่**

แก้ `scriptId` ใน `.clasp.json` ด้วย Script ID ของคุณ (ดูได้จาก Apps Script Editor → Project Settings → Script ID) จากนั้น:

```powershell
npm run gas:status
npm run gas:push
```

## 3) ตั้งค่า Google Sheet / Drive

1. สร้าง Google Sheet → copy **Spreadsheet ID** จาก URL ไปใส่ `CONFIG.SPREADSHEET_ID` ใน `appsscript/Code.gs`
2. (ไม่บังคับ) สร้างโฟลเดอร์ใน Drive → copy **Folder ID** ไปใส่ `CONFIG.DRIVE_FOLDER_ID`
3. แชร์ไฟล์/โฟลเดอร์กับบัญชีที่ deploy Web App (Execute as: Me)
4. `npm run gas:push`
5. Apps Script Editor → **Deploy → New deployment → Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
6. copy Web App URL ไปใส่ `API_URL` ใน `web/app.js`

> ถ้า `fetch` จาก GitHub Pages ถูก CORS ปิดกั้น ให้ใช้ JSONP (`?callback=...`) หรือย้ายไปเรียกผ่าน proxy

## 4) ทุกครั้งที่แก้โค้ด

```powershell
# push ทั้งสองทางในคำสั่งเดียว
powershell -ExecutionPolicy Bypass -File .\push.ps1 -Message "update"

# หรือแยกคำสั่ง
npm run gas:push                 # backend -> Apps Script
git add .; git commit -m "update"; git push   # frontend -> GitHub Pages
```

คำสั่งอื่น ๆ: `npm run gas:status`, `npm run gas:pull`, `npm run gas:open`, `npm run gas:deploy`, `npm run pages:serve` (ทดสอบเว็บที่เครื่องก่อน push)
