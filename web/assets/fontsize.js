/* Site-wide font-size control (A- / A / A+).
   Collapsed floating button (bottom-right) that expands on demand,
   so it never permanently covers page content. Persists in localStorage. */
(function () {
  'use strict';
  var KEY = 'siteFontScale', DEF = 100, MIN = 85, MAX = 115, STEP = 5;
  var scale = parseInt(localStorage.getItem(KEY), 10);
  if (isNaN(scale)) scale = DEF;

  function apply() {
    scale = Math.min(MAX, Math.max(MIN, scale));
    document.documentElement.style.fontSize = (16 * scale / 100) + 'px';
    try { localStorage.setItem(KEY, String(scale)); } catch (e) {}
    var label = document.getElementById('fsVal');
    if (label) label.textContent = scale + '%';
  }

  function setOpen(w, open) {
    var fab = w.querySelector('.fs-fab');
    var panel = w.querySelector('.fs-panel');
    panel.hidden = !open;
    fab.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) {
      var first = panel.querySelector('button');
      if (first) first.focus();
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    var w = document.createElement('div');
    w.className = 'fs-widget no-print';

    var fab = document.createElement('button');
    fab.type = 'button';
    fab.className = 'fs-fab';
    fab.textContent = 'A';
    fab.title = 'ปรับขนาดตัวอักษร';
    fab.setAttribute('aria-label', 'ปรับขนาดตัวอักษร');
    fab.setAttribute('aria-expanded', 'false');

    var panel = document.createElement('div');
    panel.className = 'fs-panel';
    panel.hidden = true;
    panel.setAttribute('role', 'group');
    panel.setAttribute('aria-label', 'ขนาดตัวอักษร');

    function mk(txt, title, fn) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'fs-btn';
      b.textContent = txt;
      b.title = title;
      b.setAttribute('aria-label', title);
      b.addEventListener('click', function () { fn(); apply(); });
      return b;
    }
    var val = document.createElement('span');
    val.id = 'fsVal';
    val.className = 'fs-val';
    panel.appendChild(mk('A−', 'ตัวเล็กลง', function () { scale -= STEP; }));
    panel.appendChild(val);
    panel.appendChild(mk('A', 'ขนาดปกติ (100%)', function () { scale = DEF; }));
    panel.appendChild(mk('A+', 'ตัวใหญ่ขึ้น', function () { scale += STEP; }));

    fab.addEventListener('click', function () { setOpen(w, panel.hidden); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !panel.hidden) { setOpen(w, false); fab.focus(); }
    });
    document.addEventListener('click', function (e) {
      if (!panel.hidden && !w.contains(e.target)) setOpen(w, false);
    });

    w.appendChild(panel);
    w.appendChild(fab);
    document.body.appendChild(w);
    apply();
  });
})();
