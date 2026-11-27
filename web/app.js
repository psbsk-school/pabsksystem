// ใส่ Web App URL จาก Apps Script Editor > Deploy > New deployment > Web app
const API_URL = 'https://script.google.com/macros/s/AKfycbyNzCIm1waMzGu1p1XsYjz6dcqTqB2QiiP2EkwTOZQRUHLVowhNG-aQCjGhO0BTPQNq/exec';

const $ = (id) => document.getElementById(id);

async function apiGet(action) {
  const res = await fetch(`${API_URL}?action=${encodeURIComponent(action)}`);
  return res.json();
}

async function apiPost(action, payload) {
  const res = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, ...payload })
  });
  return res.json();
}

async function refresh() {
  try {
    const health = await apiGet('health');
    $('status').textContent = JSON.stringify(health, null, 2);

    const list = await apiGet('list');
    $('rows').textContent = list.ok
      ? JSON.stringify(list.rows, null, 2)
      : JSON.stringify(list, null, 2);
  } catch (err) {
    $('status').textContent = 'Cannot reach Apps Script. Set API_URL in app.js. ' + err;
  }
}

$('add').addEventListener('click', async () => {
  const value = $('value').value.trim();
  if (!value) return;
  try {
    const res = await apiPost('append', { values: [value] });
    $('result').textContent = JSON.stringify(res, null, 2);
    $('value').value = '';
    await refresh();
  } catch (err) {
    $('result').textContent = String(err);
  }
});

if (API_URL.indexOf('PASTE_') === 0) {
  $('status').textContent = 'ยังไม่ได้ตั้งค่า API_URL — ใส่ Web App URL ใน app.js ก่อน';
} else {
  refresh();
}
