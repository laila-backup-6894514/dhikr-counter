(function () {
  var TZ = 'Africa/Cairo', KEY = 'tasbeeh.v1';
  var $ = function (id) { return document.getElementById(id); };
  var mem = null;

  function load() {
    try { var raw = localStorage.getItem(KEY); if (raw) { var d = JSON.parse(raw); if (d && d.days) return d; } } catch (e) {}
    return mem || { days: {}, goal: 100 };
  }
  function save() {
    mem = data;
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { $('backupmsg').textContent = 'مقدرتش أحفظ على التليفون. خد نسخة احتياطية دلوقتي.'; }
  }
  var data = load();
  if (!data.goal) data.goal = 100;

  function dayKey(d) { return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d); }
  function lab(k) { return new Intl.DateTimeFormat('ar-EG', { timeZone: 'UTC', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(k + 'T12:00:00Z')); }
  function mlab(m) { return new Intl.DateTimeFormat('ar-EG', { timeZone: 'UTC', month: 'long', year: 'numeric' }).format(new Date(m + '-15T12:00:00Z')); }
  function prev(k) { var d = new Date(k + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - 1); return d.toISOString().slice(0, 10); }

  var today = dayKey(new Date());
  function cur() { return data.days[today] || { count: 0, note: '', adds: [] }; }
  function setDay(fn) { var c = cur(); var n = fn({ count: c.count, note: c.note, adds: (c.adds || []).slice() }); data.days[today] = n; save(); render(); }

  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function renderHadith() {
    var h = window.HADITH; if (!h) { $('hadith').hidden = true; return; }
    $('htext').textContent = h.text; $('hsrc').textContent = h.source || '';
  }
  function renderQuote() {
    var q = window.QUOTES || [];
    if (!q.length) { $('quote').hidden = true; return; }
    var n = Math.floor(Date.parse(today + 'T00:00:00Z') / 86400000);
    var item = q[n % q.length];
    $('qtext').textContent = item.text; $('qsrc').textContent = item.source || '';
    $('quote').hidden = false;
  }


  var openMonths = {};
  function renderHistory() {
    var h = $('history'); h.textContent = '';
    var keys = Object.keys(data.days).sort().reverse(), ym = today.slice(0, 7);
    if (!keys.length) { h.appendChild(el('p', '', 'لسه مفيش أيام متسجلة.')); return; }
    var groups = {}, order = [];
    keys.forEach(function (d) { var m = d.slice(0, 7); if (!groups[m]) { groups[m] = []; order.push(m); } groups[m].push(d); });
    order.forEach(function (m) {
      var tot = 0; groups[m].forEach(function (d) { tot += data.days[d].count; });
      var det = el('details', 'month'); if (m === ym || openMonths[m]) det.open = true;
      det.ontoggle = function () { openMonths[m] = det.open; };
      var sum = el('summary', 'monthsum'); sum.appendChild(el('span', '', mlab(m))); sum.appendChild(el('span', 'daycount', tot));
      det.appendChild(sum);
      groups[m].forEach(function (d) {
        var b = el('button', 'dayrow'); b.type = 'button';
        b.appendChild(el('span', 'dayname', lab(d))); b.appendChild(el('span', 'daycount', data.days[d].count));
        b.onclick = function () { location.hash = 'day=' + d; };
        det.appendChild(b);
      });
      h.appendChild(det);
    });
  }
  function renderDay(d) {
    var v = data.days[d];
    if (!v) { location.hash = 'history'; return; }
    $('dvdate').textContent = lab(d); $('dvcount').textContent = v.count;
    var ad = v.adds || [];
    $('dvadds').textContent = ad.length ? 'منها إضافات يدوية: ' + ad.join(' + ') : ''; $('dvadds').hidden = !ad.length;
    var n = v.note; $('dvnote').textContent = n || 'من غير ملاحظة'; $('dvnote').className = n ? 'daynote' : 'daynote none';
  }
  function route() {
    var hs = location.hash.replace(/^#/, ''), m = /^day=(\d{4}-\d{2}-\d{2})$/.exec(hs);
    var view = m ? 'day' : (hs === 'history' ? 'hist' : 'main');
    $('mainview').hidden = view !== 'main'; $('histview').hidden = view !== 'hist'; $('dayview').hidden = view !== 'day';
    if (view === 'hist') renderHistory();
    if (view === 'day') renderDay(m[1]);
    window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', route);
  $('openhist').onclick = function () { location.hash = 'history'; };
  $('histback').onclick = function () { location.hash = ''; };
  $('dayback').onclick = function () { location.hash = 'history'; };

  var noteDirty = false;
  function render() {
    var c = cur();
    $('date').textContent = lab(today);
    $('count').textContent = c.count;
    var pct = Math.min(100, Math.round(c.count / data.goal * 100));
    $('barfill').style.width = pct + '%'; $('pct').textContent = pct; $('goaltxt').textContent = data.goal;
    var s = 0, k = (data.days[today] && data.days[today].count > 0) ? today : prev(today);
    while (data.days[k] && data.days[k].count > 0) { s++; k = prev(k); }
    $('streak').textContent = s;
    var ym = today.slice(0, 7), total = 0;
    Object.keys(data.days).forEach(function (d) { if (d.slice(0, 7) === ym) total += data.days[d].count; });
    $('monthtotal').textContent = total;
    var g = $('goals'); g.textContent = '';
    [100, 300, 500, 1000].forEach(function (n) {
      var b = el('button', 'btn' + (n === data.goal ? ' sel' : ''), n); b.type = 'button';
      b.onclick = function () { data.goal = n; save(); render(); }; g.appendChild(b);
    });
    $('undoadd').hidden = !(c.adds && c.adds.length);
    var sn = $('savenote'); sn.disabled = !noteDirty; sn.textContent = noteDirty ? 'احفظ الملاحظة' : 'الملاحظة محفوظة';
  }

  $('tap').onclick = function () { try { if (navigator.vibrate) navigator.vibrate(15); } catch (e) {} setDay(function (c) { c.count++; return c; }); };
  $('undo').onclick = function () { setDay(function (c) { c.count = Math.max(0, c.count - 1); return c; }); };
  $('addbtn').onclick = function () {
    var v = $('addnum').value.trim();
    if (!/^\d+$/.test(v) || +v < 1 || +v > 100000) { $('addmsg').textContent = 'اكتب رقم صحيح من 1 لـ 100000.'; return; }
    var n = +v; $('addnum').value = '';
    setDay(function (c) { c.count += n; c.adds.push(n); return c; });
    $('addmsg').textContent = 'اتضاف ' + n + ' على عدد النهاردة.';
  };
  $('undoadd').onclick = function () {
    var last = 0;
    setDay(function (c) { last = c.adds.pop() || 0; c.count = Math.max(0, c.count - last); return c; });
    $('addmsg').textContent = last ? 'اتشال ' + last + ' من عدد النهاردة.' : '';
  };
  $('note').value = cur().note;
  $('note').oninput = function () { noteDirty = $('note').value.trim() !== cur().note; render(); };
  function saveNote() { var t = $('note').value.trim(); noteDirty = false; setDay(function (c) { c.note = t; return c; }); }
  $('savenote').onclick = saveNote;
  $('note').onblur = function () { if (noteDirty) saveNote(); };

  var lock = null;
  $('awake').onclick = function () {
    if (lock) { lock.release(); lock = null; $('awakemsg').textContent = ''; $('awake').textContent = 'خلّي الشاشة صاحية'; return; }
    if (!navigator.wakeLock) { $('awakemsg').textContent = 'المتصفح ده مابيدعمش إبقاء الشاشة صاحية.'; return; }
    navigator.wakeLock.request('screen').then(function (l) {
      lock = l; $('awake').textContent = 'سيب الشاشة تقفل'; $('awakemsg').textContent = 'الشاشة هتفضل صاحية وإنت فاتح التطبيق.';
      l.addEventListener('release', function () { lock = null; $('awake').textContent = 'خلّي الشاشة صاحية'; });
    }).catch(function () { $('awakemsg').textContent = 'مقدرتش أخلي الشاشة صاحية.'; });
  };
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { var t = dayKey(new Date()); if (t !== today) { today = t; $('note').value = cur().note; noteDirty = false; renderQuote(); render(); } } });
  setInterval(function () { var t = dayKey(new Date()); if (t !== today) { today = t; $('note').value = cur().note; noteDirty = false; renderQuote(); render(); } }, 15000);

  $('copy').onclick = function () {
    var text = JSON.stringify({ app: 'tasbeeh', v: 1, goal: data.goal, days: data.days });
    function fallback() { var ta = $('import'); ta.value = text; ta.focus(); ta.select(); $('backupmsg').textContent = 'النص ظهر في الخانة تحت. انسخه بإيدك (اضغط مطوّلًا ثم نسخ).'; }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(function () { $('backupmsg').textContent = 'اتنسخت. الصقها في مكان آمن.'; }, fallback); else fallback();
  };
  $('restore').onclick = function () {
    try {
      var d = JSON.parse($('import').value.trim());
      if (!d || d.app !== 'tasbeeh' || typeof d.days !== 'object') throw 0;
      var added = 0;
      Object.keys(d.days).forEach(function (k) {
        var v = d.days[k]; if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !v || typeof v.count !== 'number') return;
        var inc = { count: Math.max(0, Math.floor(v.count)), note: String(v.note || '') }, o = data.days[k];
        data.days[k] = !o ? inc : { count: Math.max(o.count, inc.count), note: (o.note && inc.note && o.note !== inc.note) ? o.note + '\n' + inc.note : (o.note || inc.note) };
        added++;
      });
      save(); $('import').value = ''; $('note').value = cur().note; noteDirty = false; render();
      $('backupmsg').textContent = 'تم دمج ' + added + ' يوم.';
    } catch (e) { $('backupmsg').textContent = 'النص ده مش نسخة احتياطية صحيحة. انسخها كاملة.'; }
  };

  renderHadith(); renderQuote(); render(); route();
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {}
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(function () {});
})();
