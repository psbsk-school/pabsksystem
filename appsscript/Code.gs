/**
 * Apps Script backend สำหรับเว็บที่ deploy บน GitHub Pages
 * 1) แก้ CONFIG ด้านล่างด้วย Spreadsheet ID / Drive Folder ID
 * 2) clasp push
 * 3) ใน Apps Script Editor: Deploy > New deployment > Web app
 *    - Execute as: Me
 *    - Who has access: Anyone
 * 4) เอา Web app URL ไปใส่ใน web/app.js (API_URL)
 */

const CONFIG = {
  SPREADSHEET_ID: '1RWwH1HCpLb_b_nV3uRCK2EvtRPHwuFYAIF0d668lvHg',
  DRIVE_FOLDER_ID: '1brllvZdBXq_5O2ELHm7_hpIf_ztuXRlf',
  SHEET_NAME: 'data'
};

function doGet(e) {
  const action = (e && e.parameter && e.parameter.action) || 'health';
  try {
    switch (action) {
      case 'health':
        return respond_({ ok: true, service: 'test3-api', at: new Date().toISOString() });
      case 'list':
        return respond_({ ok: true, rows: readRows_() });
      case 'files':
        return respond_({ ok: true, files: listDriveFiles_() });
      default:
        return respond_({ ok: false, error: 'Unknown action: ' + action });
    }
  } catch (err) {
    return respond_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    const body = e && e.postData ? JSON.parse(e.postData.contents) : {};
    if (!body.action) return respond_({ ok: false, error: 'Missing action' });

    switch (body.action) {
      case 'append':
        return respond_({ ok: true, row: appendRow_(body.values || []) });
      default:
        return respond_({ ok: false, error: 'Unknown action: ' + body.action });
    }
  } catch (err) {
    return respond_({ ok: false, error: String(err) });
  }
}

function respond_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function getSheet_() {
  if (!CONFIG.SPREADSHEET_ID || CONFIG.SPREADSHEET_ID.indexOf('PASTE_') === 0) {
    throw new Error('Please set CONFIG.SPREADSHEET_ID in Code.gs');
  }
  const ss = SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  let sheet = ss.getSheetByName(CONFIG.SHEET_NAME);
  if (!sheet) sheet = ss.insertSheet(CONFIG.SHEET_NAME);
  if (sheet.getLastRow() === 0) sheet.appendRow(['created_at', 'value']);
  return sheet;
}

function readRows_() {
  const sheet = getSheet_();
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();
  if (lastRow < 2) return [];
  return sheet.getRange(2, 1, lastRow - 1, lastCol).getValues();
}

function appendRow_(values) {
  const row = [new Date().toISOString()].concat(values);
  getSheet_().appendRow(row);
  return row;
}

function listDriveFiles_() {
  if (!CONFIG.DRIVE_FOLDER_ID || CONFIG.DRIVE_FOLDER_ID.indexOf('PASTE_') === 0) return [];
  const files = DriveApp.getFolderById(CONFIG.DRIVE_FOLDER_ID).getFiles();
  const out = [];
  while (files.hasNext()) {
    const file = files.next();
    out.push({ id: file.getId(), name: file.getName(), url: file.getUrl() });
  }
  return out;
}
