/* Живые модели в уроках: общая основа. Без чужих библиотек, работает и с диска, и в интернете.
   Разметку (заголовок, вопрос, задания) делает live.py. Здесь: вопрос перед моделью, проверка заданий,
   ползунки, переключатели, рисунок под ширину экрана, анимация только на виду.
   Модель описывает себя так: LIVE.def('имя', function (m) { ... return { reset: f } }). */
(function () {
  'use strict';
  var D = document, R = D.documentElement, calm = matchMedia('(prefers-reduced-motion: reduce)'), defs = {}, n = 0;
  var SVG = / (svg|g|path|line|rect|circle|ellipse|text|tspan|polyline|polygon|defs|clipPath|linearGradient|radialGradient|stop) /;
  var mem; try { mem = JSON.parse(localStorage.getItem('kurs:lm')) || {}; } catch (e) { mem = {}; }
  function keep() { try { localStorage.setItem('kurs:lm', JSON.stringify(mem)); } catch (e) { } }

  /* h('div', {class: 'a', on: {click: f}}, 'текст', узел, [узлы]) */
  function h(t, a) {
    var e = SVG.test(' ' + t + ' ') ? D.createElementNS('http://www.w3.org/2000/svg', t) : D.createElement(t), k;
    for (k in a || {}) {
      if (k === 'on') for (var v in a.on) e.addEventListener(v, a.on[v]);
      else if (k === 'text') e.textContent = a[k];
      else if (a[k] === true) e.setAttribute(k, '');
      else if (a[k] !== false && a[k] != null) e.setAttribute(k, a[k]);
    }
    for (var i = 2; i < arguments.length; i++) add(e, arguments[i]);
    if (t === 'button' && !e.hasAttribute('type')) e.type = 'button';
    return e;
  }
  function add(e, c) { if (c == null || c === false) return; if (Array.isArray(c)) c.forEach(function (x) { add(e, x); }); else e.appendChild(c.nodeType ? c : D.createTextNode(c)); }

  // числа по-русски: запятая, пробелы в длинных числах, лишние нули отброшены
  function ru(x, d) {
    x = +x; var s = (x + (x < 0 ? -1 : 1) * Math.abs(x) * 1e-12).toFixed(d || 0); if (d) s = s.replace(/\.?0+$/, '');
    if (+s === 0) s = '0';
    var p = s.replace('-', '').split('.'); if (p[0].length > 4) p[0] = p[0].replace(/\B(?=(\d{3})+$)/g, '\u00a0');
    return (s[0] === '-' ? '−' : '') + p.join(',');
  }
  // число с приставкой: si(0.00025, 'с') = '250 мкс'. d: сколько значащих цифр
  var PRE = [[1e9, 'Г'], [1e6, 'М'], [1e3, 'к'], [1, ''], [1e-3, 'м'], [1e-6, 'мк'], [1e-9, 'н'], [1e-12, 'п']];
  function sig(x, d) { var a = Math.abs(x); return ru(x, a ? Math.min(9, Math.max(0, (d || 3) - 1 - Math.floor(Math.log10(a) + 1e-9))) : 0); }
  function si(x, u, d, max) {
    if (!x) return '0\u00a0' + u;
    var a = Math.abs(x), i = 0, r = Math.pow(10, (d || 3) - 1);
    while (i < PRE.length - 1 && (a < PRE[i][0] * (1 - .5 / r / 10) || max && PRE[i][0] > max)) i++;
    return sig(x / PRE[i][0], d) + '\u00a0' + PRE[i][1] + u;
  }
  // «4,7к», «10 кОм», «0.1u» -> число
  var MUL = { 'г': 1e9, g: 1e9, 'м+': 1e6, meg: 1e6, 'к': 1e3, k: 1e3, 'м': 1e-3, m: 1e-3, 'мк': 1e-6, u: 1e-6, 'н': 1e-9, n: 1e-9, 'п': 1e-12, p: 1e-12 };
  function read(s, unit, big) {
    var m = /^([+\-−]?[\d\s\u00a0]*[.,]?\d+)\s*(.*)$/.exec(String(s).trim()); if (!m) return NaN;
    var v = +m[1].replace(/[\s\u00a0]/g, '').replace(',', '.').replace('−', '-'), t = m[2].replace(/\s/g, '').replace(/[µμ]/g, 'u'), low = t.toLowerCase(), u = (unit || '').toLowerCase();
    if (/^M(?!к)|^М(?!к)/.test(t) && big) return v * 1e6;
    if (u && low.slice(-u.length) === u) low = low.slice(0, -u.length);
    low = low.replace(/(ohm|ом|hz|гц|f|ф|v|в|s|с)$/, '');
    return low === '' ? v : low === 'мег' ? v * 1e6 : MUL[low] ? v * MUL[low] : NaN;
  }
  var near = function (a, b, tol) { return Math.abs(a - b) <= Math.abs(b) * (tol || .001) + 1e-12; };
  var clamp = function (x, a, b) { return x < a ? a : x > b ? b : x; };

  /* ---------- детали управления: все не ниже 44 px, все с клавиатуры ---------- */
  // o: label, unit, min, max, step, v, log (показательная шкала), off (сдвиг для log от нуля), fmt, parse, snap, next (соседнее значение для стрелок), set
  function slider(m, o) {
    var id = 'lm' + (++n), N = o.log ? 1000 : Math.round((o.max - o.min) / o.step), off = o.off || 0, a = o.min + off, b = o.max + off, api = {}, cur = o.v;
    var fmt = o.fmt || function (v) { return ru(v, o.dec || 0); };
    var toP = function (v) { return Math.round(o.log ? Math.log((v + off) / a) / Math.log(b / a) * N : (v - o.min) / o.step); };
    var fix = function (v) { v = clamp(v, o.min, o.max); return o.snap ? o.snap(v) : o.step ? +(Math.round(v / o.step) * o.step).toFixed(9) : v; };
    var toV = function (p) { return fix(o.log ? a * Math.pow(b / a, p / N) - off : o.min + p * o.step); };
    var rg = h('input', { type: 'range', id: id, min: 0, max: N, step: 1 }), tx = h('input', { type: 'text', class: 'lm-n', inputmode: o.text ? 'text' : 'decimal', 'aria-label': o.label + ', точное значение', autocomplete: 'off', spellcheck: 'false' });
    var out = o.nofield ? h('output', { for: id, class: 'lm-n' }) : tx;
    var el = h('div', { class: 'lm-s' }, h('label', { for: id }, o.html ? null : o.label), h('span', { class: 'lm-v' }, out, o.unit ? h('i', {}, o.unit) : null), rg);
    if (o.html) $('label', el).innerHTML = o.html;
    function show() { var p = toP(cur); rg.value = p; rg.style.setProperty('--p', p / N); rg.setAttribute('aria-valuetext', fmt(cur) + (o.unit ? ' ' + o.unit : '')); if (o.nofield) out.textContent = fmt(cur); else tx.value = fmt(cur); }
    function user(v) { cur = v; show(); o.set(v); m.changed(); }
    rg.addEventListener('input', function () { var p = +rg.value, v = toV(p), d = p - toP(cur);
      // стрелка на показательной шкале с округлением: идём дальше, пока число не сменится
      if (v === cur && d) { d = d > 0 ? 1 : -1; if (o.next) v = clamp(o.next(cur, d), o.min, o.max); else for (; v === cur && p > 0 && p < N;) v = toV(p += d); }
      user(v); });
    tx.addEventListener('change', function () { var v = o.parse ? o.parse(tx.value) : read(tx.value, o.unit, o.big); if (isNaN(v)) { tx.value = fmt(cur); return; } user(o.exact ? clamp(v, o.min, o.max) : fix(v)); });
    tx.addEventListener('focus', function () { tx.select(); });
    tx.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); tx.blur(); } });
    api.el = el; api.set = function (v) { cur = v; show(); }; api.max = function (v) { o.max = v; b = v + off; if (!o.log) { N = Math.round((v - o.min) / o.step); rg.max = N; } if (cur > v) cur = v; show(); };
    api.show = function (on) { el.hidden = !on; };
    show(); return api;
  }
  // o: label, list: [[значение, текст], ...], v, set
  function pick(m, o) {
    var name = 'lm' + (++n), f = h('fieldset', { class: 'lm-p' + (o.cls ? ' ' + o.cls : '') }, h('legend', {}, o.label)), row = f.appendChild(h('div')), all = o.list.map(function (x) {
      var i = h('input', { type: 'radio', name: name, 'aria-label': x[2] || null }); i.checked = x[0] === o.v;
      i.addEventListener('change', function () { if (i.checked) { o.set(x[0]); m.changed(); } });
      row.appendChild(h('label', {}, i, h('span', {}, x[1]))); return [x[0], i];
    });
    return { el: f, set: function (v) { all.forEach(function (x) { x[1].checked = x[0] === v; }); } };
  }
  // поле для текста. o: label, v, max, set
  function field(m, o) {
    var id = 'lm' + (++n), i = h('input', { type: 'text', id: id, class: 'lm-n lm-tf', maxlength: o.max || null, autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false' });
    i.value = o.v; i.addEventListener('input', function () { o.set(i.value); m.changed(); });
    return { el: h('div', { class: 'lm-s' }, h('label', { for: id }, o.label), i), set: function (v) { i.value = v; } };
  }
  function flip(m, o) {
    var i = h('input', { type: 'checkbox' }); i.checked = !!o.v;
    i.addEventListener('change', function () { o.set(i.checked); m.changed(); });
    return { el: h('label', { class: 'lm-f1' }, i, h('span', {}, o.label)), set: function (v) { i.checked = !!v; } };
  }
  function btn(t, f, c) { return h('button', { class: 'lm-bt' + (c ? ' ' + c : ''), on: { click: f } }, t); }
  // показания: facts([['f', 'Частота'], ...]).set('f', '1 кГц')
  function facts(list, c) {
    var d = {}, el = h('dl', { class: 'lm-f' + (c ? ' ' + c : '') }, list.map(function (x) { d[x[0]] = h('dd'); return h('div', { class: x[2] || null }, h('dt', {}, x[1]), d[x[0]]); }));
    return { el: el, set: function (k, v) { var e = d[k]; if (e.lm !== v) { e.lm = v; v = String(v).replace(/\([^()<>]*\)/g, function (x) { return x.replace(/ /g, '\u00a0'); }); if (/</.test(v)) e.innerHTML = v; else e.textContent = v; } }, bad: function (k, on) { d[k].parentNode.classList.toggle('lm-bad', !!on); } };
  }

  /* рисунок под ширину блока: 1 единица = 1 пиксель, поэтому подписи на телефоне не мельчают.
     o: h(w) высота, draw(svg, w, h, f), f - размер подписей */
  function stage(m, o) {
    var s = h('svg', { role: 'img', 'aria-label': o.label || 'Рисунок модели' }), el = h('div', { class: 'lm-st' + (o.cls ? ' ' + o.cls : '') }, s), w = 0, H = 0, api = { el: el, svg: s, w: 0, h: 0 };
    function draw() {
      if (!w) return; var f = 15 * parseFloat(getComputedStyle(R).fontSize) / 16; H = Math.round(typeof o.h === 'function' ? o.h(w, f) : o.h);
      s.setAttribute('width', w); s.setAttribute('height', H); s.setAttribute('viewBox', '0 0 ' + w + ' ' + H); s.textContent = ''; api.w = w; api.h = H; o.draw(s, w, H, f);
    }
    function size() { var x = Math.floor(el.clientWidth); if (x && x !== w) { w = x; draw(); } }
    api.draw = draw; api.size = size; m.stages.push(api);
    // перерисовка меняет высоту, поэтому она ждёт следующего кадра: иначе Safari пишет об ошибке размера
    if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(size); }).observe(el); else addEventListener('resize', size);
    api.say = function (t) { s.setAttribute('aria-label', t); };
    return api;
  }
  // подпись на рисунке. a: s, m, e - выравнивание; c: класс
  function tx(x, y, t, a, c) { return h('text', { x: r1(x), y: r1(y), 'text-anchor': a === 'm' ? 'middle' : a === 'e' ? 'end' : null, class: c || null }, t); }
  // ближайшее сверху круглое число: 1, 2, 5, 10, 20, 50 ...
  function nice(x) { var k = Math.pow(10, Math.floor(Math.log10(x) + 1e-9)), a = x / k; return (a <= 1.0001 ? 1 : a <= 2.0001 ? 2 : a <= 5.0001 ? 5 : 10) * k; }
  // светодиод: v от 0 до 1 - сколько света он даёт. Возвращает функцию, которая меняет яркость
  function led(g, x, y, r, v, c) {
    var id = 'lmg' + (++n), glow = h('circle', { cx: x, cy: y, r: r * 2.3, fill: 'url(#' + id + ')' }), on = h('circle', { cx: x, cy: y, r: r, class: c || 'fg' });
    add(g, h('radialGradient', { id: id }, h('stop', { offset: '.3', 'stop-color': 'var(' + (c === 'fr' ? '--red' : '--led') + ')', 'stop-opacity': '.55' }), h('stop', { offset: '1', 'stop-color': 'var(' + (c === 'fr' ? '--red' : '--led') + ')', 'stop-opacity': '0' })));
    add(g, [glow, h('circle', { cx: x, cy: y, r: r, class: 'fo' }), on, h('circle', { cx: x, cy: y, r: r, class: 'ax2' }), h('path', { d: 'M' + (x - r * .55) + ' ' + (y - r * .2) + 'a' + r * .6 + ' ' + r * .6 + ' 0 0 1 ' + r * .45 + ' ' + -r * .42, stroke: '#fff', 'stroke-opacity': '.75' })]);
    function set(v) { var a = Math.pow(Math.max(0, Math.min(1, v)), 1 / 2.2); on.style.opacity = a; glow.style.opacity = a; }
    set(v); return set;
  }
  function r1(x) { return Math.round(x * 10) / 10; }
  function ln(x1, y1, x2, y2, c) { return h('line', { x1: r1(x1), y1: r1(y1), x2: r1(x2), y2: r1(y2), class: c || null }); }
  function pa(d, c) { return h('path', { d: d, class: c || null }); }
  // ломаная из точек [[x, y], ...]
  function poly(p) { return 'M' + p.map(function (q) { return r1(q[0]) + ' ' + r1(q[1]); }).join('L'); }
  // размер: стрелка от x1 до x2 на высоте y и подпись справа от неё
  function dim(g, x1, x2, y, t, f, c) {
    var a = r1(x1), b = r1(x2), k = x2 - x1 > 13 ? 5 : 0;
    g.appendChild(pa('M' + a + ' ' + (y - 6) + 'v12M' + b + ' ' + (y - 6) + 'v12M' + a + ' ' + y + 'H' + b + (k ? 'm-5 -4l5 4l-5 4M' + r1(x1 + k) + ' ' + (y - 4) + 'l-5 4l5 4' : ''), 'dm'));
    g.appendChild(tx(x2 + 9, y + f * .35, t, 0, c || 'halo'));
  }

  /* ---------- запуск ---------- */
  function start(el) {
    var f = defs[el.dataset.m]; if (!f || el.lmOn) return; el.lmOn = true;
    var key = (D.body.dataset.root != null ? location.pathname.replace(/^.*\/(m\d\d\/)/, '$1') : '') + '#' + el.id, st = mem[key] || (mem[key] = {}), box = $('.lm-b', el), q = $('.lm-q', el), checks = {}, live = false, said, vis = false;
    var m = {
      el: el, box: box, v: el.dataset.v || '', p: el.dataset.p ? JSON.parse(el.dataset.p) : {}, stages: [], calm: calm.matches, wait: true,
      slider: function (o) { return slider(m, o); }, pick: function (o) { return pick(m, o); }, flip: function (o) { return flip(m, o); }, field: function (o) { return field(m, o); }, stage: function (o) { return stage(m, o); },
      put: function () { for (var i = 0; i < arguments.length; i++) add(box, arguments[i]); },
      row: function (c) { var d = h('div', { class: 'lm-c' + (typeof c === 'string' ? ' ' + c : '') }); for (var i = typeof c === 'string' ? 1 : 0; i < arguments.length; i++) add(d, arguments[i] && arguments[i].el || arguments[i]); return d; },
      task: function (id, f) { checks[id] = f; },
      draw: function () { m.stages.forEach(function (s) { s.draw(); }); },
      changed: function () { if (!live) return; for (var k in checks) if (!(st.t || {})[k] && checks[k]()) win(k); },
      win: win, say: function (t) { clearTimeout(said); said = setTimeout(function () { voice.textContent = t; }, 700); },
      loop: loop, clock: clock
    }, loops = [], clocks = [], voice = h('p', { class: 'lm-vh', role: 'status' });
    function win(k) {
      if ((st.t || {})[k]) return; st.t = st.t || {}; st.t[k] = 1; keep(); mark(k, true);
    }
    function mark(k, fresh) {
      var li = $('[data-t="' + k + '"]', el); if (!li) return;
      li.classList.add('ok'); var y = $('.lm-y', li), hint = $('details', li); if (y) y.hidden = false; if (hint) hint.hidden = true;
      if (fresh) { li.classList.add('new'); m.say('Получилось. ' + (y ? y.textContent : '')); }
    }
    // ход времени с кнопкой: f(dt) зовётся на каждый кадр, g(идёт ли) - после «Пуск» и «Пауза». Где в системе анимация выключена, сам не идёт
    function clock(st, f, g) {
      var c = { on: !calm.matches }, l = loop(function (dt) { f(dt); }), b = h('button', { class: 'lm-pp' });
      function set(v) { c.on = v; b.textContent = v ? 'Пауза' : 'Пуск'; b.classList.toggle('lm-go', !v); l.play(v && !m.wait); if (g) g(v); }
      b.addEventListener('click', function () { set(!c.on); }); st.el.appendChild(b); st.el.classList.add('has-pp'); c.set = set; set(c.on); clocks.push(c); return c;
    }
    // анимация: идёт, только когда блок на экране и вкладка открыта
    function loop(fn) {
      var on = false, id = 0, last = 0, api = { on: false };
      function tick(t) { if (!on) return; var dt = Math.min(.05, (t - last) / 1000 || 0); last = t; fn(dt); id = requestAnimationFrame(tick); }
      function sync() { var go = api.on && vis && !D.hidden; if (go && !on) { on = true; last = performance.now(); id = requestAnimationFrame(tick); } else if (!go && on) { on = false; cancelAnimationFrame(id); } }
      api.play = function (v) { api.on = v; sync(); }; loops.push(sync); return api;
    }
    if (window.IntersectionObserver) new IntersectionObserver(function (e) { vis = e[e.length - 1].isIntersecting; loops.forEach(function (s) { s(); }); }, { rootMargin: '60px' }).observe(box); else vis = true;
    D.addEventListener('visibilitychange', function () { loops.forEach(function (s) { s(); }); });

    box.textContent = ''; el.classList.add('on');
    var model = f(m) || {}; box.appendChild(voice);
    function wake(first) { live = true; m.wait = false; el.classList.remove('wait'); m.stages.forEach(function (s) { s.size(); }); m.draw(); clocks.forEach(function (c) { c.set(c.on); }); if (model.wake) model.wake(first); m.changed(); }
    // вопрос до показа: предсказать, потом увидеть
    if (q) {
      var os = $$('.lm-o button', q), w = $('.lm-w', q), skip = $('.lm-skip', q), right = +q.dataset.r;
      var paint = function (k) {
        q.classList.add('lm-dn'); os.forEach(function (b, i) { b.className = i === right ? 'ok' : i === k ? 'no' : 'off'; b.setAttribute('aria-disabled', true); b.setAttribute('aria-pressed', i === k); });
        w.hidden = false; $('b', w).textContent = k === right ? 'Верно.' : k < 0 ? 'Ответ.' : 'Не совсем.'; if (skip) skip.hidden = true;
      };
      os.forEach(function (b, i) { b.addEventListener('click', function () { if (st.q != null) return; st.q = i; keep(); paint(i); wake(true); }); });
      if (skip) skip.addEventListener('click', function () { st.q = -1; keep(); paint(-1); wake(true); });
      if (st.q != null) { paint(st.q); wake(); } else el.classList.add('wait');
    } else wake();
    for (var k in st.t || {}) mark(k);
    var again = $('.lm-re', el);
    if (again) again.hidden = false, again.addEventListener('click', function () {
      delete mem[key]; keep(); st = mem[key] = {}; live = false; m.wait = !!q;
      $$('.lm-try li', el).forEach(function (li) { li.classList.remove('ok', 'new'); var y = $('.lm-y', li), d = $('details', li); if (y) y.hidden = true; if (d) { d.hidden = false; d.open = false; } });
      if (q) { q.classList.remove('lm-dn'); os.forEach(function (b) { b.className = ''; b.removeAttribute('aria-disabled'); b.removeAttribute('aria-pressed'); }); w.hidden = true; if (skip) skip.hidden = false; el.classList.add('wait'); }
      if (model.reset) model.reset(); m.draw(); clocks.forEach(function (c) { c.set(!calm.matches); }); if (!q) wake(true);
      el.scrollIntoView({ block: 'nearest', behavior: calm.matches ? 'auto' : 'smooth' });
    });
  }
  function $(s, e) { return (e || D).querySelector(s); }
  function $$(s, e) { return [].slice.call((e || D).querySelectorAll(s)); }

  window.LIVE = {
    def: function (name, f) { defs[name] = f; $$('.lm[data-m="' + name + '"]').forEach(function (e) { try { start(e); } catch (x) { e.classList.add('err'); e.classList.remove('on', 'wait'); if (window.console) console.error(name, x); } }); },
    start: start, defs: defs, h: h, add: add, ru: ru, sig: sig, si: si, read: read, near: near, clamp: clamp, tx: tx, ln: ln, pa: pa, poly: poly, dim: dim, r1: r1, nice: nice, led: led, btn: btn, facts: facts, $: $, $$: $$
  };
})();
