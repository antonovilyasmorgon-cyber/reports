/* Отметки читателя: запасная копия в файле и перенос на телефон. Работает на странице «Повторение», разметка в data-keep.
   В файл идут все ключи kurs:*, кроме вида страницы. Код на экране несёт пройденные уроки и сроки повторения в самом адресе после #m=,
   поэтому на сервер они не уходят. При загрузке отметки только добавляются: то, что уже есть в этом браузере, остаётся как было. */
(function () {
  'use strict';
  var d = document, box = d.querySelector('[data-keep]'), K = window.KURS, el = K && K.el;
  if (!box || !K) return;
  var DAY = 864e5, now = new Date(), today = Math.floor((now - now.getTimezoneOffset() * 6e4) / DAY), LES = /^m\d\d\/[\w-]+\.html$/, ASK = /^\d+\.[\wа-яё]+-[a-z]$/i;
  function get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function plural(n, a, b, c) { var m = n % 100; if (m > 10 && m < 20) return n + ' ' + c; m %= 10; return n + ' ' + (m === 1 ? a : m > 1 && m < 5 ? b : c); }
  var les = function (n) { return plural(n, 'урок', 'урока', 'уроков'); };
  function count(done) { return Object.keys(done || {}).reduce(function (a, k) { return a + (+done[k] || 1); }, 0); }      // этапы проекта считаем так же, как главная
  function all() {
    var r = {}; try { Object.keys(localStorage).forEach(function (k) { if (/^kurs:[\w:]+$/.test(k) && k !== 'kurs:view' && k !== 'kurs:kept') r[k] = get(k); }); } catch (e) { }
    return r;
  }

  // ---------------------------------------------------------------- сложить две копии
  function isObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function join(a, b) {      // a важнее; из b берём только то, чего в a нет
    if (a === null || a === undefined) return b;
    if (isObj(a) && isObj(b)) Object.keys(b).forEach(function (k) { if (k !== '__proto__') a[k] = join(a[k], b[k]); });
    else if (Array.isArray(a) && Array.isArray(b)) b.forEach(function (x, i) { if (a[i] === null || a[i] === undefined) a[i] = x; });
    return a;
  }
  var CLEAN = {
    'kurs:done': function (o) { var r = {}; Object.keys(isObj(o) ? o : {}).forEach(function (k) { if (LES.test(k)) r[k] = Math.min(20, Math.max(1, Math.round(+o[k]) || 1)); }); return r; },
    'kurs:rep': function (o) { var r = {}; Object.keys(isObj(o) ? o : {}).forEach(function (k) { var v = o[k]; if (ASK.test(k) && Array.isArray(v) && v[0] >= 0 && v[0] < 5 && v[1] > 0 && v[1] < today + 90) r[k] = [v[0] | 0, v[1] | 0]; }); return r; }
  };
  function add(keys) {
    var was = count(get('kurs:done')), ok = true;
    Object.keys(keys).forEach(function (k) {
      if (!/^kurs:[\w:]+$/.test(k) || k === 'kurs:view') return;
      var v = CLEAN[k] ? CLEAN[k](keys[k]) : keys[k], c = get(k);
      if (v === null || v === undefined) return;
      if (k === 'kurs:rep' && isObj(c)) Object.keys(v).forEach(function (id) { var a = c[id], b = v[id]; if (!a || b[0] > a[0] || b[0] === a[0] && b[1] > a[1]) c[id] = b; });      // дальше выученное важнее
      else if (k === 'kurs:q' && isObj(c)) Object.keys(isObj(v) ? v : {}).forEach(function (id) { if (!c[id] || c[id].v === v[id].v) c[id] = join(c[id], v[id]); });      // ответы только к тем же вопросам
      else c = join(c, v);
      try { localStorage.setItem(k, JSON.stringify(c)); } catch (e) { ok = false; }
    });
    var n = count(get('kurs:done'));
    return !ok ? 'Браузер не дал сохранить отметки. Так бывает в приватном окне: откройте курс в обычном.' : n > was ? 'Готово, добавилось: ' + les(n - was) + '. Всего отмечено: ' + n + '.' : 'Готово. Новых уроков там не было, всего отмечено: ' + n + '.';
  }
  function say(t) { note.textContent = t; }
  function again(t) { try { sessionStorage.setItem('kurs-msg', t); } catch (e) { } location.reload(); }      // страница пересчитает вопросы и галочки сама

  // ---------------------------------------------------------------- файл
  function save() {
    var a = el('a'), t = new Date((today) * DAY).toISOString().slice(0, 10), u = URL.createObjectURL(new Blob([JSON.stringify({ kurs: 1, day: today, keys: all() })], { type: 'application/json' }));
    a.href = u; a.download = 'kurs-otmetki-' + t + '.json'; d.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 6e4);
    try { localStorage.setItem('kurs:kept', today); } catch (e) { }
    say('Файл ' + a.download + ' сохранён в загрузки. В нём ' + les(count(get('kurs:done'))) + ', ответы и сроки повторения.');
  }
  function load(f) {
    if (!f) return;
    (f.size > 8e6 ? Promise.reject() : f.text()).then(function (t) {
      var o = JSON.parse(t); if (!o || o.kurs !== 1 || !isObj(o.keys)) throw 0;
      again(add(o.keys));
    }).catch(function () { say('Это не файл с отметками. Его имя начинается с kurs-otmetki, а в конце стоит .json.'); });
  }

  // ---------------------------------------------------------------- код для телефона
  var B = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', asks = {}, tpl = d.querySelector('.rpt template');
  if (tpl) [].forEach.call(tpl.content.querySelectorAll('section'), function (s) {      // у проекта из нескольких этапов несколько разделов с одним адресом
    asks[s.dataset.l] = (asks[s.dataset.l] || []).concat([].map.call(s.querySelectorAll('.q'), function (q) { return q.dataset.id; }));
  });
  // «01:1-3,5~AAABAC_05:climate-1»: модуль, уроки, после ~ по два знака на вопрос: ступень и через сколько дней спросить
  function pack(dates) {
    var done = get('kurs:done') || {}, rep = get('kurs:rep') || {}, by = {};
    Object.keys(done).filter(function (k) { return LES.test(k); }).forEach(function (k) { (by[k.slice(1, 3)] = by[k.slice(1, 3)] || []).push(k.slice(4, -5)); });
    return '1.' + today.toString(36) + '.' + Object.keys(by).sort().map(function (m) {
      var out = [], run = null;
      by[m].sort(function (a, b) { return a - b || (a < b ? -1 : 1); }).forEach(function (n) {
        var ids = asks['m' + m + '/' + n + '.html'] || [], t = '';
        if (dates && ids.some(function (id) { return rep[id]; })) t = '~' + ids.map(function (id) {
          var r = rep[id]; if (!r) return '__'; var v = r[0] * 64 + Math.min(63, Math.max(0, r[1] - today + 2)); return B[v >> 6] + B[v & 63];
        }).join('');
        if (!t && run && /^\d+$/.test(n) && +n === run[1] + 1) { run[1]++; out[out.length - 1] = run.join('-'); return; }
        out.push(n + t); run = !t && /^\d+$/.test(n) ? [+n, +n] : null;
      });
      return m + ':' + out.join(',');
    }).join('_');
  }
  function unpack(s) {
    var m = /^1\.([0-9a-z]+)\.([\w:,~-]*)$/.exec(s), done = {}, rep = {}, day; if (!m) return null;
    day = parseInt(m[1], 36); if (!(day > today - 400 && day < today + 3)) return null;
    // «_» разделяет модули и встречается в сроках, поэтому делим там, где дальше две цифры и двоеточие
    m[2].split(/_(?=\d\d:)/).filter(Boolean).forEach(function (g) {
      var p = /^(\d\d):(.*)$/.exec(g); if (!p) return;
      p[2].split(',').forEach(function (x) {
        var y = x.split('~'), r = /^(\d+)-(\d+)$/.exec(y[0]), l = [];
        if (r) for (var i = +r[1]; i <= +r[2] && l.length < 99; i++) l.push(i); else l.push(y[0]);
        l.forEach(function (n) {
          var k = 'm' + p[1] + '/' + n + '.html', c = d.querySelector('[data-pick="' + k + '"]'), ids = asks[k] || []; if (!LES.test(k)) return;
          done[k] = c && +c.dataset.w || 1;
          if (y[1] && y[1].length === ids.length * 2) ids.forEach(function (id, i) {
            var a = B.indexOf(y[1][i * 2]), b = B.indexOf(y[1][i * 2 + 1]); if (a >= 0 && a < 5) rep[id] = [a, day + b - 2];
          });
        });
      });
    });
    return { 'kurs:done': done, 'kurs:rep': rep };
  }
  function phone() {
    if (!count(get('kurs:done'))) return say('Пока переносить нечего. Отметьте пройденные уроки, и здесь появится код.');
    var base = box.dataset.keep, full = base + '#m=' + pack(true), url = full.length > 900 ? base + '#m=' + pack(false) : full, q = qr(url), n = q.length, p = '';
    q.forEach(function (r, y) { for (var x = 0, w; x < n; x += w || 1) { for (w = 0; x + w < n && r[x + w]; w++); if (w) p += 'M' + (x + 4) + ' ' + (y + 4) + 'h' + w + 'v1h-' + w + 'z'; } });
    code.innerHTML = '<svg viewBox="0 0 ' + (n + 8) + ' ' + (n + 8) + '" role="img" aria-label="Код для камеры телефона" shape-rendering="crispEdges"><path style="fill:#fff;stroke:none" d="M0 0h' + (n + 8) + 'v' + (n + 8) + 'H0z"/><path style="fill:#000;stroke:none" d="' + p + '"/></svg>';
    code.firstChild.style.width = Math.min(560, (n + 8) * 5) + 'px'; code.hidden = false; code.dataset.url = url;
    say('Наведите на код камеру телефона и откройте ссылку. На телефоне прибавится ' + les(count(get('kurs:done'))) + (url === full ? ' и сроки повторения.' : '. Сроки повторения начнутся там заново: чтобы перенести и их, возьмите файл.'));
    code.scrollIntoView({ block: 'nearest' });
  }

  // QR-код: байты, коррекция L, версии 1–25 (до 1273 байт). Возвращает строки из 0 и 1
  function qr(text) {
    var EC = [7, 10, 15, 20, 26, 18, 20, 24, 30, 18, 20, 24, 26, 30, 22, 24, 28, 30, 28, 28, 28, 28, 30, 30, 26], BL = [1, 1, 1, 1, 1, 2, 2, 2, 2, 4, 4, 4, 4, 4, 6, 6, 6, 6, 7, 8, 8, 9, 9, 10, 12];
    var by = [].slice.call(new TextEncoder().encode(text)), v = 0, raw, cap, i, j, k, bits = [];
    do {
      v++; if (v > 25) throw new Error('QR');
      raw = (16 * v + 128) * v + 64; if (v > 1) { k = (v / 7 | 0) + 2; raw -= (25 * k - 10) * k - 55; if (v > 6) raw -= 36; }
      raw = raw >> 3; cap = raw - EC[v - 1] * BL[v - 1];
    } while (by.length + (v < 10 ? 2 : 3) > cap);
    var put = function (x, n) { while (n--) bits.push(x >> n & 1); };
    put(4, 4); put(by.length, v < 10 ? 8 : 16); by.forEach(function (b) { put(b, 8); }); put(0, Math.min(4, cap * 8 - bits.length)); while (bits.length % 8) bits.push(0);
    for (i = 0xEC; bits.length < cap * 8; i ^= 0xEC ^ 0x11) put(i, 8);
    var data = []; for (i = 0; i < bits.length; i += 8) data.push(parseInt(bits.slice(i, i + 8).join(''), 2));
    // коррекция Рида — Соломона по блокам
    var ex = [], lg = []; for (i = 0, j = 1; i < 255; i++) { ex[i] = ex[i + 255] = j; lg[j] = i; j <<= 1; if (j > 255) j ^= 0x11D; }
    var mul = function (a, b) { return a && b ? ex[lg[a] + lg[b]] : 0; }, ne = EC[v - 1], nb = BL[v - 1], g = [1];
    for (i = 0; i < ne; i++) { g.push(0); for (j = g.length - 1; j > 0; j--) g[j] = g[j] ^ mul(g[j - 1], ex[i]); }
    var small = nb - raw % nb, len = (raw / nb | 0) - ne, blocks = [], out = [], at = 0;
    for (i = 0; i < nb; i++) {
      var part = data.slice(at, at += len + (i < small ? 0 : 1)), r = part.concat(g.slice(1).map(function () { return 0; }));
      for (j = 0; j < part.length; j++) if (k = r[j]) for (var z = 0; z <= ne; z++) r[j + z] ^= mul(g[z], k);
      blocks.push([part, r.slice(part.length)]);
    }
    for (i = 0; i <= len; i++) blocks.forEach(function (b) { if (i < b[0].length) out.push(b[0][i]); });
    for (i = 0; i < ne; i++) blocks.forEach(function (b) { out.push(b[1][i]); });
    // рисунок: углы, полосы, метки, место для служебных битов
    var n = v * 4 + 17, m = [], f = [], set = function (x, y, b) { if (x >= 0 && y >= 0 && x < n && y < n) { m[y][x] = b ? 1 : 0; f[y][x] = 1; } };
    for (i = 0; i < n; i++) { m.push(new Array(n).fill(0)); f.push(new Array(n).fill(0)); }
    for (i = 0; i < n; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    [[3, 3], [n - 4, 3], [3, n - 4]].forEach(function (c) { for (var y = -4; y < 5; y++) for (var x = -4; x < 5; x++) { var r = Math.max(Math.abs(x), Math.abs(y)); set(c[0] + x, c[1] + y, r !== 2 && r !== 4); } });
    var pos = []; if (v > 1) { k = (v / 7 | 0) + 2; var st = Math.ceil((v * 4 + 4) / (k * 2 - 2)) * 2; for (i = 0; i < k - 1; i++) pos.unshift(n - 7 - i * st); pos.unshift(6); }
    pos.forEach(function (a, i) { pos.forEach(function (b, j) { var e = pos.length - 1; if (!i && !j || !i && j === e || i === e && !j) return; for (var y = -2; y < 3; y++) for (var x = -2; x < 3; x++) set(a + x, b + y, Math.max(Math.abs(x), Math.abs(y)) !== 1); }); });
    var bch = function (x, p, n) { var r = x; for (var i = 0; i < n; i++) r = r << 1 ^ (r >> n - 1) * p; return x << n | r; };
    function info(mask) {
      var b = bch(8 | mask, 0x537, 10) ^ 0x5412, t = function (i) { return b >> i & 1; }, i;
      for (i = 0; i < 6; i++) set(8, i, t(i)); set(8, 7, t(6)); set(8, 8, t(7)); set(7, 8, t(8)); for (i = 9; i < 15; i++) set(14 - i, 8, t(i));
      for (i = 0; i < 8; i++) set(n - 1 - i, 8, t(i)); for (i = 8; i < 15; i++) set(8, n - 15 + i, t(i)); set(8, n - 8, 1);
    }
    info(0);
    if (v > 6) { k = bch(v, 0x1F25, 12); for (i = 0; i < 18; i++) { var a = n - 11 + i % 3, b = i / 3 | 0; set(a, b, k >> i & 1); set(b, a, k >> i & 1); } }
    // данные змейкой справа налево
    for (i = 0, k = n - 1; k > 0; k -= 2) { if (k === 6) k = 5; for (j = 0; j < n; j++) for (z = 0; z < 2; z++) { var X = k - z, Y = (k + 1 & 2) === 0 ? n - 1 - j : j; if (!f[Y][X]) { m[Y][X] = i < out.length * 8 ? out[i >> 3] >> 7 - (i & 7) & 1 : 0; i++; } } }
    // из восьми масок берём ту, которую камере легче прочитать
    var MASK = [function (x, y) { return (x + y) % 2; }, function (x, y) { return y % 2; }, function (x) { return x % 3; }, function (x, y) { return (x + y) % 3; }, function (x, y) { return ((x / 3 | 0) + (y / 2 | 0)) % 2; }, function (x, y) { return x * y % 2 + x * y % 3; }, function (x, y) { return (x * y % 2 + x * y % 3) % 2; }, function (x, y) { return ((x + y) % 2 + x * y % 3) % 2; }];
    var flip = function (q) { for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (!f[y][x] && !MASK[q](x, y)) m[y][x] ^= 1; };
    function cost() {
      var s = 0, dark = 0, line = function (get) {
        for (var i = 0, run = 0, str = ''; i < n; i++) { var c = get(i); str += c; run = i && c === get(i - 1) ? run + 1 : 1; if (run === 5) s += 3; else if (run > 5) s++; }
        s += 40 * ((str.match(/(?=10111010000)/g) || []).length + (str.match(/(?=00001011101)/g) || []).length);
      };
      for (var y = 0; y < n; y++) { line(function (i) { return m[y][i]; }); line(function (i) { return m[i][y]; }); for (var x = 0; x < n; x++) { dark += m[y][x]; if (x && y && m[y][x] === m[y][x - 1] && m[y][x] === m[y - 1][x] && m[y][x] === m[y - 1][x - 1]) s += 3; } }
      return s + 10 * Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n));
    }
    var best = 0, low = 1e9; for (i = 0; i < 8; i++) { info(i); flip(i); var c = cost(); if (c < low) { low = c; best = i; } flip(i); }
    info(best); flip(best);
    return m;
  }

  // ---------------------------------------------------------------- кнопки
  var note = box.querySelector('[role=status]'), code = box.querySelector('.kp-c'), file = box.querySelector('input[type=file]'), coarse = matchMedia('(pointer:coarse)').matches && innerWidth < 900;
  box.querySelector('[data-k=save]').addEventListener('click', save);
  box.querySelector('[data-k=load]').addEventListener('click', function () { file.value = ''; file.click(); });
  file.addEventListener('change', function () { load(file.files[0]); });
  var pb = box.querySelector('[data-k=phone]'); pb.hidden = coarse; pb.addEventListener('click', phone);
  [].forEach.call(box.querySelectorAll('[data-if]'), function (e) { e.hidden = (e.dataset.if === 'phone') !== coarse; });
  box.hidden = false;
  var msg; try { msg = sessionStorage.getItem('kurs-msg'); sessionStorage.removeItem('kurs-msg'); } catch (e) { }
  // пришли по коду с другого устройства: спрашиваем, прежде чем добавлять
  function come() {
    var h = /^#m=(.+)$/.exec(location.hash); if (!h) return;
    var o = unpack(decodeURIComponent(h[1])), n = o && count(o['kurs:done']), w = el('div', 'kp-i'), p = w.appendChild(el('p')), b = w.appendChild(el('p', 'rpt-b kp-b')), old = d.querySelector('.kp-i');
    var bye = function () { history.replaceState(null, '', location.pathname + location.search); w.remove(); };
    p.textContent = n ? 'С другого устройства пришли отметки: ' + les(n) + '. Добавить их сюда? То, что уже отмечено здесь, останется.' : 'Код прочитан не полностью. Попробуйте навести камеру ещё раз или перенесите отметки файлом: кнопки внизу этой страницы.';
    if (n) b.appendChild(el('button', 'bt', 'Добавить')).addEventListener('click', function () { var t = add(o); bye(); again(t); });
    b.appendChild(el('button', 'bt alt', n ? 'Не надо' : 'Понятно')).addEventListener('click', bye);
    if (old) old.remove(); w.setAttribute('role', 'status'); d.querySelector('.rpt .lead').after(w);
  }
  // много отметок, а копии нет или ей больше полутора месяцев: одна строка сверху, пока не сохранят
  function remind() {
    var n = count(get('kurs:done')), was = get('kurs:kept'); if (n < 10 || was && today - was < 45 || location.hash.indexOf('#m=') === 0) return;
    var p = el('p', 'kp-r', 'Отмечено: ' + les(n) + (was ? ', последняя копия сделана ' + new Date(was * DAY).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' }) + '. ' : ', запасной копии ещё нет. '));
    p.appendChild(el('button', '', 'Сохранить в файл')).addEventListener('click', function () { save(); p.textContent = note.textContent; }); p.setAttribute('role', 'status');
    d.querySelector('.rpt .lead').after(p);
  }
  come(); addEventListener('hashchange', come); if (!msg) remind();
  if (msg) { var top = el('p', 'kp-i', msg); top.setAttribute('role', 'status'); d.querySelector('.rpt .lead').after(top); }
  window.KURS_KEEP = { pack: pack, unpack: unpack, qr: qr, add: add };      // для проверки
})();
