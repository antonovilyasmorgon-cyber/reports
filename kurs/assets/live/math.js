/* Математика для электроники (модуль 17). v: line - калибровка по двум точкам (17.5), ring - разность по кругу (17.8), real - шаг числа float (17.9),
   wave - сумма двух волн, beat - биения со звуком (17.11), wild - среднее и медиана (17.15), euler - шаг расчёта (17.17), alias - ложная частота (17.19),
   leak - утечка и окно (17.20), calm - сглаживание (17.21), queue - очередь и Пуассон (17.22). Числа те же, что в уроках. */
LIVE.def('math', function (m) {
  'use strict';
  var L = LIVE, h = L.h, ru = L.ru, si = L.si, tx = L.tx, ln = L.ln, pa = L.pa, r1 = L.r1, PI = Math.PI;
  return { line: line, ring: ring, real: real, wave: wave, beat: beat, wild: wild, euler: euler, alias: alias, leak: leak, calm: calm, queue: queue }[m.v]();

  /* оси. o: l, r, t, b - края рисунка; x, y - [от, до]; xt, yt - деления [[число, подпись, класс линии]]; f - размер подписей.
     Возвращает функции: число -> место на рисунке */
  function axes(g, o) {
    var X = function (v) { return o.l + (v - o.x[0]) / (o.x[1] - o.x[0]) * (o.r - o.l); }, Y = function (v) { return o.b - (v - o.y[0]) / (o.y[1] - o.y[0]) * (o.b - o.t); };
    (o.yt || []).forEach(function (q) { L.add(g, [ln(o.l, Y(q[0]), o.r, Y(q[0]), q[2] || 'ax'), q[1] != null && tx(o.l - 8, Y(q[0]) + 5, q[1], 'e', 'mu')]); });
    (o.xt || []).forEach(function (q) { var x = X(q[0]), a = x > o.r - 12 ? 'e' : x < o.l + 12 ? 0 : 'm'; L.add(g, [ln(x, o.b, x, o.b + 5, 'ax2'), q[1] != null && tx(x, o.b + 8 + o.f, q[1], a, 'mu')]); });
    g.appendChild(ln(o.l, o.b, o.r, o.b, 'ax2')); return { X: X, Y: Y };
  }
  // «3,4 раза», «5 раз»
  function raz(v, d) { var t = ru(v, d), n = +t.replace(',', '.').replace(/\s/g, ''), k = n % 100; return t + (n % 1 || (n % 10 > 1 && n % 10 < 5 && (k < 12 || k > 14)) ? ' раза' : ' раз'); }
  function note(lines) { return h('p', { class: 'lm-ms', style: 'min-height:' + (lines || 3.1) + 'em' }); }
  function dot(x, y, r, c) { return h('circle', { cx: r1(x), cy: r1(y), r: r, class: c }); }
  function arrow(x1, y1, x2, y2, c) {
    var a = Math.atan2(y2 - y1, x2 - x1), n = Math.hypot(x2 - x1, y2 - y1), k = Math.min(10, n); if (n < 2) return null;
    var p = function (d) { return r1(x2 - k * Math.cos(a + d)) + ' ' + r1(y2 - k * Math.sin(a + d)); };
    return pa('M' + r1(x1) + ' ' + r1(y1) + 'L' + r1(x2) + ' ' + r1(y2) + 'M' + p(.45) + 'L' + r1(x2) + ' ' + r1(y2) + 'L' + p(-.45), c);
  }

  /* ---------- 17.5: наклон и смещение убирают ошибку датчика ---------- */
  function line() {
    var RAW = [1.8, 98.5], s, set0 = function () { s = { k: 1, b: 0 }; }; set0();
    var raw = function (t) { return RAW[0] + (RAW[1] - RAW[0]) * t / 100; }, fix = function (x) { return s.k * x + s.b; }, err = function (t) { return fix(raw(t)) - t; };
    var deg = function (v) { var t = ru(v, 1); return t + (t.indexOf(',') < 0 ? ',0' : '') + ' °C'; }, sgn = function (v) { return Math.abs(v) < .05 ? '0' : (v > 0 ? '+' : '') + ru(v, 1); };
    var st = m.stage({
      label: 'Ошибка градусника при температуре от 0 до 100 градусов',
      h: function (w, f) { return 292 + (f - 15) * 5; },
      draw: function (g, w, H, f) {
        var a = axes(g, { l: 52, r: w - 18, t: 46, b: H - 38 - (f - 15) * 2, x: [0, 100], y: [-6, 6], f: f, xt: [[0, '0 °C, лёд'], [50, '50'], [100, w > 420 ? '100 °C, кипяток' : '100 °C']], yt: [[-6, '−6'], [-3, '−3'], [0, '0', 'l3 da'], [3, '+3'], [6, '+6']] });
        var e0 = L.clamp(err(0), -6, 6), e1 = L.clamp(err(100), -6, 6), good = function (e) { return Math.abs(e) <= .1; };
        L.add(g, [tx(16, 25, 'На сколько ошибается, °C', 0, 'hd'), pa(L.poly([[a.X(0), a.Y(e0)], [a.X(100), a.Y(e1)]]), 'l1 w3')]);
        [[0, e0, err(0)], [100, e1, err(100)]].forEach(function (q) {
          var x = a.X(q[0]), y = a.Y(q[1]), up = q[1] >= 0 ? y - 10 - f > a.Y(6) : y + f + 10 > a.Y(-6);
          L.add(g, [ln(x, a.Y(0), x, y, 'lr w1'), dot(x, y, 7, good(q[2]) ? 'f3' : 'fr'), tx(q[0] ? x - 12 : x + 12, y + (up ? -10 : f + 8), sgn(q[2]), q[0] ? 'e' : 0, 'bo halo')]);
        });
      }
    });
    var ms = note(3.1);
    function show() {
      st.draw(); var a = err(0), b = err(100), ok = Math.abs(a) <= .1 && Math.abs(b) <= .1;
      out.set('ice', deg(fix(RAW[0]))); out.set('hot', deg(fix(RAW[1]))); out.set('body', deg(fix(37))); out.bad('ice', Math.abs(a) > .1); out.bad('hot', Math.abs(b) > .1);
      out.set('fm', 'верная = ' + ru(s.k, 3) + ' × показание ' + (s.b < 0 ? '− ' : '+ ') + ru(Math.abs(s.b), 2));
      ms.innerHTML = ok ? '<b>Готово.</b> Ошибки нет ни на краях, ни между ними: датчик врал по прямой.' : Math.abs(a - b) < .15 ? '<b>Линия лежит ровно.</b> Ошибка везде одна и та же, осталось её вычесть.' : Math.abs(a) <= .1 ? '<b>Во льду верно, в кипятке нет.</b> Чем горячее, тем больше ошибка. Это ошибка наклона.' : 'Смещение двигает линию вверх и вниз, наклон поворачивает.';
      m.say('Ошибка во льду ' + sgn(a) + ', в кипятке ' + sgn(b));
    }
    var k = m.slider({ label: 'Наклон k', html: 'k <small>наклон</small>', min: .95, max: 1.1, step: .001, dec: 3, v: s.k, set: function (v) { s.k = v; show(); } });
    var b = m.slider({ label: 'Смещение b', html: 'b <small>смещение</small>', unit: '°C', min: -5, max: 5, step: .05, exact: true, dec: 2, v: s.b, set: function (v) { s.b = v; show(); } });
    var out = L.facts([['ice', 'Во льду, нужно\u00a00'], ['hot', 'В кипятке, нужно\u00a0100'], ['body', 'Вместо\u00a037,0 покажет'], ['fm', 'Формула в программе', 'lm-all lm-cd']]);
    m.put(st.el, h('div', { class: 'lm-hide' }, ms), m.row('lm-2', k, b), out.el); show();
    m.task('ice', function () { return s.k === 1 && Math.abs(err(0)) <= .051; });
    m.task('flat', function () { return Math.abs(err(0) - err(100)) < .15; });
    m.task('both', function () { return Math.abs(err(0)) <= .1 && Math.abs(err(100)) <= .1; });
    return { reset: function () { set0(); k.set(s.k); b.set(s.b); show(); } };
  }

  /* ---------- 17.11: две волны одной частоты и их сумма ---------- */
  function wave() {
    var s, th = 0, live = null, set0 = function () { s = { a: 1, p: 60 }; }; set0();
    var sum = function () { return Math.sqrt(Math.max(0, 1 + s.a * s.a + 2 * s.a * Math.cos(s.p * PI / 180))); };
    var st = m.stage({
      label: 'Две стрелки, две волны и их сумма',
      h: function (w, f) { return (w > 600 ? 320 : 540) + (f - 15) * 6; },
      draw: function (g, w, H, f) {
        var wide = w > 600, u = wide ? 46 : 44, cx = wide ? 140 : w / 2, cy = wide ? 176 : 168, l = wide ? 316 : 40, r = w - 18, t = wide ? 58 : 330, b = t + 2.5 * 2 * (wide ? 46 : 32), p = s.p * PI / 180, i, c1 = [], c2 = [], c3 = [];
        var a = axes(g, { l: l, r: r, t: t, b: b, x: [0, 720], y: [-2.5, 2.5], f: f, xt: [[0, '0°'], [360, '360°'], [720, '720°']], yt: [[-2, '−2'], [-1, '−1'], [0, '0', 'ax2'], [1, '1'], [2, '2']] });
        for (i = 0; i <= 180; i++) { var d = i * 4, q = d * PI / 180, y1 = Math.sin(q), y2 = s.a * Math.sin(q - p); c1.push([a.X(d), a.Y(y1)]); c2.push([a.X(d), a.Y(y2)]); c3.push([a.X(d), a.Y(y1 + y2)]); }
        L.add(g, [pa(L.poly(c1), 'l1'), pa(L.poly(c2), 'l2'), pa(L.poly(c3), 'li w3')]);
        L.add(g, [tx(l, t - 16, 'первая', 0, 'bo'), tx(l + f * 5.2, t - 16, 'вторая', 0, 'bo'), tx(l + f * 10.4, t - 16, 'сумма', 0, 'bo'), ln(l, t - 10, l + f * 3.6, t - 10, 'l1 w3'), ln(l + f * 5.2, t - 10, l + f * 8.6, t - 10, 'l2 w3'), ln(l + f * 10.4, t - 10, l + f * 13.6, t - 10, 'li w3')]);
        // круг со стрелками: вторая стоит на конце первой
        [1, 2].forEach(function (k) { g.appendChild(h('circle', { cx: cx, cy: cy, r: k * u, class: 'ax' })); });
        L.add(g, [ln(cx - 2.5 * u, cy, cx + 2.5 * u, cy, 'ax'), ln(cx, cy - 2.5 * u, cx, cy + 2.5 * u, 'ax')]);
        var mv = g.appendChild(h('g'));
        live = function () {
          mv.textContent = ''; var A = [cx + u * Math.cos(th), cy - u * Math.sin(th)], B = [A[0] + s.a * u * Math.cos(th - p), A[1] - s.a * u * Math.sin(th - p)], D = th * 180 / PI, x = a.X(D), y = Math.sin(th), z = s.a * Math.sin(th - p);
          L.add(mv, [ln(x, t, x, b, 'lu w1'), arrow(cx, cy, B[0], B[1], 'li w3'), arrow(cx, cy, A[0], A[1], 'l1 w3'), arrow(A[0], A[1], B[0], B[1], 'l2 w3'), dot(cx, cy, 4, 'fi'), dot(x, a.Y(y), 5, 'f1'), dot(x, a.Y(z), 5, 'f2'), dot(x, a.Y(y + z), 6, 'fi')]);
          if (sum() < .03) L.add(mv, dot(cx, cy, 7, 'fi'));
        };
        live();
      }
    });
    function move(dt) { th = (th + dt * PI / 2) % (4 * PI); if (live) live(); }
    function show() {
      st.draw(); var q = sum(); out.set('h', ru(q, 2)); out.set('t', ru(s.p / 360 * 20, 1) + ' мс'); out.set('part', s.p ? ru(s.p / 360, 2) + ' периода' : 'нет');
      m.say('Высота суммы ' + ru(q, 2));
    }
    var p = m.slider({ label: 'Вторая отстаёт на', unit: '°', min: 0, max: 360, step: 5, v: s.p, set: function (v) { s.p = v; show(); } });
    var a = m.slider({ label: 'Высота второй', min: 0, max: 1.5, step: .05, dec: 2, v: s.a, set: function (v) { s.a = v; show(); } });
    a.el.classList.add('lm-k2');
    var out = L.facts([['h', 'Высота суммы'], ['part', 'Сдвиг'], ['t', 'Для сети 50 Гц это']]);
    m.put(st.el, m.row('lm-2', p, a), out.el); m.clock(st, move); show();
    m.task('zero', function () { return s.a === 1 && s.p === 180; });
    m.task('one', function () { return s.a === 1 && (s.p === 120 || s.p === 240); });
    m.task('half', function () { return s.a === .5 && s.p === 180; });
    return { reset: function () { set0(); th = 0; p.set(s.p); a.set(s.a); show(); } };
  }

  /* ---------- 17.11: биения, можно послушать ---------- */
  function beat() {
    var W = 2, F1 = 440, s, t = 0, psi = 0, live = null, au = null, set0 = function () { s = { f: 444 }; }; set0();
    var df = function () { return s.f - F1; }, amp = function (x) { return Math.abs(Math.cos(psi / 2 + PI * df() * x)); };
    var st = m.stage({
      label: 'Как меняется громкость двух звуков вместе',
      h: function (w, f) { return 236 + (f - 15) * 5; },
      draw: function (g, w, H, f) {
        var l = 18, r = w - 18, a = axes(g, { l: l, r: r, t: 60, b: H - 38 - (f - 15) * 2, x: [0, W], y: [-1.1, 1.1], f: f, xt: [[0, '0'], [.5, '0,5'], [1, '1'], [1.5, '1,5'], [2, '2 с']], yt: [[0, null, 'ax2']] }), n = 720, up = [], dn = [], i;
        for (i = 0; i <= n; i++) { var x = i / n * W, v = amp(x); up.push([a.X(x), a.Y(v)]); dn.unshift([a.X(x), a.Y(-v)]); }
        L.add(g, [tx(16, 27, 'Громкость, когда звучат оба', 0, 'hd'), pa(L.poly(up.concat(dn)) + 'z', 'a1'), pa(L.poly(up), 'l1'), pa(L.poly(dn), 'l1')]);
        var c = g.appendChild(ln(0, 48, 0, H - 38 - (f - 15) * 2, 'li w1')), d1 = g.appendChild(dot(0, 0, 6, 'f2')), d2 = g.appendChild(dot(0, 0, 6, 'f2'));
        live = function () { var x = r1(a.X(t)), v = amp(t); c.setAttribute('x1', x); c.setAttribute('x2', x); d1.setAttribute('cx', x); d2.setAttribute('cx', x); d1.setAttribute('cy', r1(a.Y(v))); d2.setAttribute('cy', r1(a.Y(-v))); };
        live();
      }
    });
    function move(dt) { t += dt; if (t >= W) { psi += 2 * PI * df() * W; psi %= 4 * PI; t -= W; st.draw(); } else if (live) live(); }
    function sound(on) {
      if (!on && au) { try { au.o.forEach(function (o) { o.stop(); }); au.c.close(); } catch (e) { } au = null; }
      if (on && !au) {
        var AC = window.AudioContext || window.webkitAudioContext; if (!AC) { bt.disabled = true; return; }
        var c = new AC(), g = c.createGain(); g.gain.setValueAtTime(0, c.currentTime); g.gain.linearRampToValueAtTime(.12, c.currentTime + .05); g.connect(c.destination);
        au = { c: c, o: [F1, s.f].map(function (v) { var o = c.createOscillator(); o.frequency.value = v; o.connect(g); o.start(); return o; }) };
        psi = -2 * PI * df() * t; st.draw(); if (c.resume) c.resume();
      }
      bt.textContent = au ? 'Выключить звук' : 'Послушать'; bt.setAttribute('aria-pressed', !!au);
    }
    document.addEventListener('visibilitychange', function () { if (document.hidden) sound(false); });
    function show() {
      st.draw(); var d = Math.abs(df()); out.set('n', d ? ru(d, 1) + ' в секунду' : 'нет'); out.set('t', d ? si(1 / d, 'с', 2) : '–'); out.set('c', d ? (df() > 0 ? 'выше на ' : 'ниже на ') + ru(d, 1) + ' Гц' : 'точно');
      m.say(d ? 'Биений в секунду ' + ru(d, 1) : 'Биений нет, струна настроена');
    }
    var fq = m.slider({ label: 'Струна', unit: 'Гц', min: 434, max: 446, step: .1, dec: 1, v: s.f, set: function (v) { psi += 2 * PI * (df() - (v - F1)) * t; s.f = v; if (au) au.o[1].frequency.value = v; show(); } });
    var bt = L.btn('Послушать', function () { sound(!au); }, 'lm-main');
    var out = L.facts([['n', 'Биений'], ['t', 'Одно длится'], ['c', 'Струна звучит']]);
    m.put(st.el, m.row('lm-2', fq, h('div', { class: 'lm-bs' }, bt)), out.el); m.clock(st, move); show();
    m.task('low', function () { return Math.abs(df() + 1) < .001; });
    m.task('tune', function () { return Math.abs(df()) < .001; });
    return { reset: function () { sound(false); set0(); t = 0; psi = 0; fq.set(s.f); show(); } };
  }

  /* ---------- 17.17: шаг расчёта ---------- */
  function euler() {
    var P = 40, C = 100, R = 2, T0 = 25, TAU = R * C, END = 1200, s, set0 = function () { s = { d: 50 }; }; set0();
    var real = function (t) { return T0 + P * R * (1 - Math.exp(-t / TAU)); };
    function run() { var a = [[0, T0]], T = T0, t = 0; while (t < END - 1e-9) { T += (P - (T - T0) / R) / C * s.d; t += s.d; a.push([t, T]); if (Math.abs(T) > 1e4) break; } return a; }
    var st = m.stage({
      label: 'Температура печки: точный ответ и расчёт по шагам',
      h: function (w, f) { return 330 + (f - 15) * 5; },
      draw: function (g, w, H, f) {
        var o = { l: 64, r: w - 18, t: 52, b: H - 38 - (f - 15) * 2, x: [0, END], y: [0, 200], f: f, xt: [[0, '0'], [300, '300'], [600, '600'], [900, '900'], [1200, '1200 с']], yt: [[0, '0'], [50, '50'], [100, '100'], [150, '150'], [200, '200 °C']] }, a = axes(g, o), c = [], q = run(), i, id = 'lmc' + Math.round(w) + m.el.id;
        for (i = 0; i <= 160; i++) c.push([a.X(END * i / 160), a.Y(real(END * i / 160))]);
        L.add(g, [h('defs', {}, h('clipPath', { id: id }, h('rect', { x: o.l, y: o.t - 8, width: o.r - o.l, height: o.b - o.t + 8 }))), pa(L.poly(c), 'l1 w3')]);
        var k = g.appendChild(h('g', { 'clip-path': 'url(#' + id + ')' })); k.appendChild(pa(L.poly(q.map(function (p) { return [a.X(p[0]), a.Y(L.clamp(p[1], -500, 900))]; })), 'l2'));
        if (s.d >= 20) q.forEach(function (p) { if (p[0] <= END && p[1] < 206 && p[1] > -1) k.appendChild(dot(a.X(p[0]), a.Y(p[1]), s.d < 40 ? 3.5 : 5, 'f2')); });
        L.add(g, [ln(16, 22, 40, 22, 'l1 w3'), tx(47, 27, 'точный ответ', 0, 'bo'), ln(47 + f * 7.4, 22, 71 + f * 7.4, 22, 'l2 w3'), tx(78 + f * 7.4, 27, 'расчёт по шагам', 0, 'bo')]);
      }
    });
    var ms = note(3.1);
    function show() {
      st.draw(); var q = run(), e = 0, x = s.d / TAU; q.forEach(function (p) { e = Math.max(e, Math.abs(p[1] - real(p[0]))); });
      out.set('n', ru(Math.ceil(1000 / s.d - 1e-9))); out.set('x', x < 1 ? '1/' + ru(1 / x, 1) + ' τ' : ru(x, 2) + ' τ'); out.set('e', ru(e, e < 10 ? 1 : 0) + ' °C'); out.bad('e', e > 5);
      ms.innerHTML = x > 2 ? '<b>Расчёт улетел.</b> Каждый прыжок длиннее прошлого. Печка так не умеет, это ошибка счёта.' : x === 2 ? '<b>Ровно две τ.</b> Прыжки не растут и не гаснут.' : x > 1 ? '<b>Перелёт.</b> Шаг длиннее τ: расчёт проскакивает цель, потом возвращается.' : x > .1 ? 'Расчёт идёт выше кривой: скорость держим весь шаг, а она за это время падает.' : '<b>Хороший шаг.</b> Он не больше десятой доли τ, линии почти слились.';
      m.say(ms.textContent);
    }
    var d = m.slider({ label: 'Шаг расчёта', unit: 'с', min: 5, max: 500, step: 5, v: s.d, set: function (v) { s.d = v; show(); } });
    var out = L.facts([['x', 'Шаг в долях τ'], ['n', 'Шагов на 1000 с'], ['e', 'Самая большая ошибка']]);
    m.put(st.el, h('div', { class: 'lm-hide' }, ms), m.row('lm-1', d), out.el); show();
    m.task('ten', function () { return s.d === 20; });
    m.task('over', function () { return s.d > TAU && s.d < 2 * TAU; });
    m.task('boom', function () { return s.d > 2 * TAU; });
    return { reset: function () { set0(); d.set(s.d); show(); } };
  }

  /* ---------- 17.19: ложная частота ---------- */
  function alias() {
    var W = .01, FI = .55, s, set0 = function () { s = { f: 900, fs: 1000 }; }; set0();
    var near = function () { return Math.round(s.f / s.fs); }, fa = function () { return s.f - near() * s.fs; }, seen = function () { return Math.abs(fa()); }, ok = function () { return s.f < s.fs / 2; };
    var at = function (f, t) { return Math.sin(2 * PI * f * t + FI); };
    var st = m.stage({
      label: 'Волна на входе, измерения и волна, которую видит программа',
      h: function (w, f) { return 398 + (f - 15) * 9; },
      draw: function (g, w, H, f) {
        var l = 18, r = w - 18, t = 46 + (f - 15), a = axes(g, { l: l, r: r, t: t, b: t + 148, x: [0, W], y: [-1.15, 1.15], f: f, xt: [[0, '0'], [.005, '5'], [.01, '10 мс']], yt: [[0, null]] }), n = Math.max(300, Math.round(s.f * W * 24)), c = [], i;
        for (i = 0; i <= n; i++) c.push([a.X(W * i / n), a.Y(at(s.f, W * i / n))]); g.appendChild(pa(L.poly(c), 'l1' + (ok() ? '' : ' w1')));
        if (!ok()) { c = []; for (i = 0; i <= 300; i++) c.push([a.X(W * i / 300), a.Y(at(fa(), W * i / 300))]); g.appendChild(pa(L.poly(c), 'l2 w3')); }
        for (i = 0; i <= W * s.fs + 1e-9; i++) g.appendChild(dot(a.X(i / s.fs), a.Y(at(s.f, i / s.fs)), s.fs > 2000 ? 3.5 : 5.5, 'fi'));
        var y = t - 18; L.add(g, [ln(16, y - 5, 36, y - 5, 'l1 w3'), tx(43, y, 'на входе', 0, 'bo'), dot(43 + f * 5.6, y - 5, 5, 'fi'), tx(52 + f * 5.6, y, 'измерения', 0, 'bo'), ok() ? null : ln(54 + f * 11.8, y - 5, 74 + f * 11.8, y - 5, 'l2 w3'), ok() ? null : tx(81 + f * 11.8, y, w > 420 ? 'видит программа' : 'видит', 0, 'bo')]);
        // гармошка: что на входе и что видно
        var t2 = t + 222 + (f - 15) * 3, b2 = H - 38 - (f - 15) * 2, q = axes(g, { l: 64, r: r, t: t2, b: b2, x: [0, 3000], y: [0, s.fs / 2], f: f, xt: [[0, '0'], [1000, '1000'], [2000, '2000'], [3000, w > 420 ? '3000 Гц на входе' : '3000 Гц']], yt: [[s.fs / 2, ru(s.fs / 2)], [0, '0']] }), z = [[0, 0]], v, up = true;
        for (v = s.fs / 2; v < 3000 + s.fs / 2; v += s.fs / 2) { z.push(v > 3000 ? [3000, up ? 3000 - (v - s.fs / 2) : v - 3000] : [v, up ? s.fs / 2 : 0]); up = !up; }
        L.add(g, [tx(16, t2 - 14, 'Видимая частота, Гц', 0, 'hd'), m.wait ? null : pa(L.poly(z.map(function (p) { return [q.X(p[0]), q.Y(p[1])]; })), 'lu'), ln(q.X(s.f), b2, q.X(s.f), q.Y(seen()), 'l1 da'), ln(64, q.Y(seen()), q.X(s.f), q.Y(seen()), 'l2 da'), dot(q.X(s.f), q.Y(seen()), 7, ok() ? 'f3' : 'f2')]);
      }
    });
    var ms = note(3.1);
    function show() {
      st.draw(); var k = near(), v = seen();
      out.set('seen', ru(v) + ' Гц'); out.bad('seen', v !== s.f); out.set('in', ru(s.f) + ' Гц'); out.set('per', ru(s.fs / s.f, 1)); out.set('fm', '|' + ru(s.f) + ' − ' + k + ' × ' + ru(s.fs) + '| = ' + ru(v) + ' Гц');
      ms.innerHTML = ok() ? '<b>Честно.</b> Частота на входе ниже половины опроса, это ' + ru(s.fs / 2) + ' Гц.' : v === 0 ? '<b>Программа видит одно и то же число.</b> За время между измерениями волна делает ровно ' + (k === 1 ? 'один оборот.' : k + ' оборота.') : s.f === s.fs / 2 ? '<b>Ровно половина.</b> Частота ещё верная, а высота волны уже нет: точки попадают не на вершины.' : '<b>Ложная частота.</b> Через точки проходят обе волны. Программа выберет медленную.';
      m.say('Программа видит ' + ru(v) + ' герц');
    }
    var fq = m.slider({ label: 'Частота на входе', unit: 'Гц', min: 50, max: 3000, step: 50, exact: true, v: s.f, set: function (v) { s.f = Math.round(v); show(); } }); fq.el.classList.add('lm-k1');
    var fs = m.pick({ label: 'Измерений в секунду', cls: 'lm-all', list: [[1000, '1000'], [2000, '2000'], [5000, '5000']], v: s.fs, set: function (v) { s.fs = v; show(); } });
    var out = L.facts([['in', 'На входе'], ['seen', 'Программа видит'], ['per', 'Измерений на период'], ['fm', 'По формуле урока', 'lm-all lm-cd']]);
    m.put(st.el, h('div', { class: 'lm-hide' }, ms), m.row('lm-2', fq, fs), out.el); show();
    m.task('twin', function () { return s.fs === 1000 && s.f !== 900 && s.f > 500 && seen() === 100; });
    m.task('fair', function () { return s.f === 900 && ok(); });
    m.task('half', function () { return s.fs === 1000 && s.f === 500; });
    return { reset: function () { set0(); fq.set(s.f); fs.set(s.fs); show(); } };
  }

  /* ---------- 17.8: промежуток по счётчику, который ходит по кругу ---------- */
  function ring() {
    var PER = 100, s, set0 = function () { s = { a: 40, d: 30 }; }; set0();
    var now = function () { return (s.a + s.d) % 256; }, got = function () { return s.d % 256; }, end = function () { return (s.a + PER) % 256; }, early = function () { return now() >= end() && s.d < PER; };
    var st = m.stage({
      label: 'Счётчик от 0 до 255 в виде круга со стрелками start и now',
      h: function (w, f) { return (w > 600 ? 316 : 452) + (f - 15) * 6; },
      draw: function (g, w, H, f) {
        var wide = w > 600, R = 98, cx = wide ? 190 : w / 2, cy = 158 + (f - 15), i, A = function (v) { return v / 128 * PI - PI / 2; }, P = function (v, r) { return [cx + r * Math.cos(A(v)), cy + r * Math.sin(A(v))]; };
        var part = function (from, n, r, c) { if (n <= 0) return null; if (n >= 256) return h('circle', { cx: cx, cy: cy, r: r, class: c }); var a = P(from, r), b = P(from + n, r); return pa('M' + cx + ' ' + cy + 'L' + r1(a[0]) + ' ' + r1(a[1]) + 'A' + r + ' ' + r + ' 0 ' + (n > 128 ? 1 : 0) + ' 1 ' + r1(b[0]) + ' ' + r1(b[1]) + 'z', c); };
        if (s.d >= 256) L.add(g, part(0, 256, R, 'a4'));
        L.add(g, [part(s.a, got(), R, 'a2'), h('circle', { cx: cx, cy: cy, r: R, class: 'ax2' })]);
        for (i = 0; i < 256; i += 16) { var q = P(i, R), k = P(i, i % 64 ? R + 6 : R + 10); g.appendChild(ln(q[0], q[1], k[0], k[1], 'ax2')); }
        L.add(g, [tx(cx, cy - R - 16, '0', 'm', 'mu'), tx(cx + R + 16, cy + 5, '64', 0, 'mu'), tx(cx, cy + R + 16 + f * .7, '128', 'm', 'mu'), tx(cx - R - 16, cy + 5, '192', 'e', 'mu')]);
        var a = P(s.a, R - 5), b = P(now(), R - 5); L.add(g, [arrow(cx, cy, a[0], a[1], 'l1 w3'), arrow(cx, cy, b[0], b[1], 'l2 w3'), dot(cx, cy, 5, 'fi')]);
        // счёт рядом с кругом
        var x = wide ? 366 : 24, y = wide ? 62 : 306 + (f - 15) * 2, d = now() - s.a, two = wide ? 0 : w / 2 + 6;
        L.add(g, [ln(x, y - 5, x + 22, y - 5, 'l1 w3'), tx(x + 30, y, 'start = ' + s.a, 0, 'bo'), ln(two || x, (two ? y : y + f + 10) - 5, (two || x) + 22, (two ? y : y + f + 10) - 5, 'l2 w3'), tx((two || x) + 30, two ? y : y + f + 10, 'now = ' + now(), 0, 'bo')]);
        y += wide ? 2 * f + 46 : f + 24;
        L.add(g, [tx(x, y, 'На бумаге', 0, 'mu'), tx(x, y + f + 8, now() + ' − ' + s.a + ' = ' + ru(d), 0, 'mo'), tx(x, y + 2 * f + 32, 'В программе, тип uint8_t', 0, 'mu'), tx(x, y + 3 * f + 40, ru(got()), 0, 'lg' + (s.d < 256 ? '' : ' er')), d < 0 ? tx(x + (got() + '').length * f * .72 + 16, y + 3 * f + 40, '= ' + ru(d) + ' + 256', 0, 'mo') : null]);
      }
    });
    var ms = note(3.1);
    function show() {
      st.draw(); var t = function (v) { return v ? 'да' : 'нет'; }, a = got() >= PER, b = now() >= end();
      out.set('ok', got() + ' >= 100  →  ' + t(a)); out.set('no', now() + ' >= ' + end() + '  →  ' + t(b)); out.bad('ok', a !== (s.d >= PER)); out.bad('no', b !== (s.d >= PER));
      ms.innerHTML = s.d >= 256 ? '<b>Ошибка.</b> Прошло ' + s.d + ', программа видит ' + got() + '. Целый круг потерян.' : now() < s.a ? '<b>Счётчик прошёл через ноль.</b> На бумаге вышел минус, а программа всё равно насчитала верно: ' + got() + '.' : early() ? '<b>Вторая проверка сработала раньше времени.</b> Сумма start + 100 не поместилась и стала ' + end() + '.' : 'Обычный случай: now больше start, и ответ виден сразу.';
      m.say('Программа насчитала ' + got());
    }
    var a = m.slider({ label: 'start', html: 'start <small>запомнили в начале</small>', min: 0, max: 255, step: 1, v: s.a, set: function (v) { s.a = v; show(); } });
    var d = m.slider({ label: 'Прошло на самом деле', html: 'Прошло <small>на самом деле</small>', min: 0, max: 400, step: 1, v: s.d, set: function (v) { s.d = v; show(); } });
    var out = L.facts([['ok', 'Верная проверка: now - start >= 100', 'lm-all lm-cd'], ['no', 'Неверная проверка: now >= start + 100', 'lm-all lm-cd']]);
    m.put(st.el, h('div', { class: 'lm-hide' }, ms), m.row('lm-2', a, d), out.el); show();
    m.task('wrap', function () { return now() < s.a && s.d < 256; });
    m.task('early', early);
    m.task('zero', function () { return s.d === 256; });
    return { reset: function () { set0(); a.set(s.a); d.set(s.d); show(); } };
  }

  /* ---------- 17.9: часы в переменной float ---------- */
  function real() {
    var s, F = Math.fround, set0 = function () { s = { x: 1000, a: .001 }; }; set0();
    var step = function (x) { return Math.pow(2, Math.floor(Math.log2(x) + 1e-12) - 23); }, sum = function () { return F(F(s.x) + F(s.a)); }, rate = function () { return (sum() - F(s.x)) / s.a; };
    var big = function (v, q) { return ru(v, L.clamp(Math.ceil(-Math.log10(q)) + 2, 0, 9)); };
    var st = m.stage({
      label: 'Сетка чисел float рядом с показаниями часов',
      h: function (w, f) { return 214 + (f - 15) * 8; },
      draw: function (g, w, H, f) {
        var x = F(s.x), q = step(x), u = Math.max(q, s.a), l = 18, r = w - 18, y = 122 + (f - 15) * 4, X = function (d) { return l + (d / u + .3) / 1.75 * (r - l); }, gap = X(q) - X(0), i, d = sum() - x;
        L.add(g, tx(16, 27, 'Числа, которые помещаются во float', 0, 'hd'));
        if (gap < 3) L.add(g, h('rect', { x: l, y: y - 13, width: r - l, height: 26, class: 'a1' }));
        else for (i = Math.ceil((l - X(0)) / gap); X(i * q) <= r + .5; i++) g.appendChild(ln(X(i * q), y - 13, X(i * q), y + 13, gap < 9 ? 'ax2' : 'li w1'));
        L.add(g, [ln(l, y, r, y, 'ax2')]);
        // сколько хотели прибавить
        var x0 = X(0), x1 = X(s.a), x2 = X(d), t = y - 34, room = r - x1;
        L.add(g, [ln(x0, t, x0, y, 'lu da'), ln(x1, t, x1, y, 'lu da'), x1 - x0 > 5 ? arrow(x0, t, x1, t, 'l1 w3') : ln(x0, t, x1, t, 'l1 w3'), tx(room < f * 8 ? x1 : x0 + (x1 - x0) / 2, t - 10, 'прибавляем ' + ru(s.a, 3), room < f * 8 ? 'e' : x1 - x0 < f * 8 ? 0 : 'm', 'bo halo')]);
        L.add(g, [dot(x0, y, 7, 'f1'), Math.abs(x2 - x0) > 1 ? dot(x2, y, 7, 'f2') : h('circle', { cx: r1(x0), cy: y, r: 11, class: 'l2' })]);
        var yb = y + 24 + f, same = Math.abs(x2 - x0) < f * 6;
        L.add(g, [tx(x0, yb, same ? 'было и стало' : 'было', x0 < l + f * 3 ? 0 : 'm', 'bo'), same ? null : tx(x2, yb, 'стало', x2 > r - f * 3 ? 'e' : 'm', 'bo')]);
        L.add(g, tx(16, H - 14, gap < 3 ? 'Сетка такая частая, что линии сливаются' : 'Расстояние между линиями ' + big(q, q) + ' с', 0, 'mu'));
      }
    });
    var ms = note(3.1);
    function show() {
      st.draw(); var x = F(s.x), q = step(x), k = rate(), e = Math.abs(k - 1);
      out.set('need', big(s.x + s.a, Math.min(q, s.a))); out.set('got', big(sum(), Math.min(q, s.a))); out.set('q', L.sig(q, 3) + ' с'); out.bad('got', e > .02);
      out.set('k', k === 0 ? 'стоят' : e < .0005 ? 'верно' : k > 1.5 ? 'быстрее в ' + raz(k, 2) : (k > 1 ? 'спешат на ' : 'отстают на ') + ru(e * 100, 1) + ' %'); out.bad('k', e > .02);
      ms.innerHTML = k === 0 ? '<b>Часы стоят.</b> Прибавка меньше половины шага, и сумма округлилась назад.' : e > .02 && s.a < q ? '<b>Сумма перепрыгнула.</b> Хотели прибавить ' + ru(s.a, 3) + ', а ближайшая линия дальше.' : e > .02 ? (s.a < 1.5 * q ? '<b>Прибавка почти равна шагу.</b> Записался ровно один шаг, ' + big(q, q) + '.' : 'Прибавка всего в ' + raz(s.a / q) + ' больше шага, поэтому округление заметно.') : 'Прибавка намного больше шага, и округление почти не мешает.';
      m.say(ms.textContent);
    }
    var x = m.slider({ label: 'Часы показывают', unit: 'с', min: 1, max: 100000, log: true, step: 1, exact: true, v: s.x, snap: function (v) { var k = Math.pow(10, Math.max(0, Math.floor(Math.log10(v)) - 1)); return Math.round(v / k) * k; }, set: function (v) { s.x = v; show(); } });
    var a = m.pick({ label: 'Прибавляем, с', cls: 'lm-all', list: [[.001, '0,001'], [.01, '0,01'], [.1, '0,1'], [1, '1']], v: s.a, set: function (v) { s.a = v; show(); } });
    var out = L.facts([['need', 'Должно стать'], ['got', 'Стало'], ['q', 'Шаг сетки'], ['k', 'Часы идут']]);
    m.put(st.el, h('div', { class: 'lm-hide' }, ms), m.row('lm-2', x, a), out.el); show();
    m.task('twice', function () { return rate() > 1.9 && s.a === .001; });
    m.task('go', function () { return s.x >= 32768 && Math.abs(rate() - 1) < .0005; });
    return { reset: function () { set0(); x.set(s.x); a.set(s.a); show(); } };
  }

  /* ---------- 17.15: выброс, среднее и медиана ---------- */
  function wild() {
    var MAX = 8000, G = [510, 505, null, 508, 512], s, set0 = function () { s = { x: 4000, n: 1 }; }; set0();
    var data = function () { return G.map(function (v, i) { return i === 2 || s.n > 1 && i === 4 || s.n > 2 && i === 0 ? s.x : v; }); }, sorted = function () { return data().sort(function (a, b) { return a - b; }); };
    var mean = function () { return data().reduce(function (a, b) { return a + b; }) / 5; }, med = function () { return sorted()[2]; }, far = function () { return Math.abs(s.x - 509) > 100; };
    var st = m.stage({
      label: 'Пять измерений на шкале и они же по порядку',
      h: function (w, f) { return 322 + (f - 15) * 9; },
      draw: function (g, w, H, f) {
        var l = 26, r = w - 26, y = 128 + (f - 15) * 3, X = function (v) { return l + v / MAX * (r - l); }, d = data(), seen = {}, i;
        L.add(g, [tx(16, 27, 'Пять измерений на шкале, мм', 0, 'hd'), ln(l, y, r, y, 'ax2')]);
        [0, 2000, 4000, 6000, 8000].forEach(function (v) { g.appendChild(ln(X(v), y, X(v), y + 6, 'ax2')); });
        d.forEach(function (v) { var k = Math.round(X(v) / 9), n = seen[k] = (seen[k] || 0) + 1; g.appendChild(dot(X(v), y - 9 - (n - 1) * 13, 5.5, v === s.x ? 'fr' : 'f1')); });
        // отметки среднего и медианы под шкалой
        var a = X(mean()), b = X(med()), yy = y + 36 + f, mark = function (x, t, c, k) { var e = x > r - f * 5, z = yy + k * (f + 9); L.add(g, [pa('M' + r1(x) + ' ' + (y + 1) + 'l-7 13h14z', c), ln(x, y + 14, x, z - f + 2, c === 'f2' ? 'l2 w1' : 'l3 w1'), tx(x + (e ? 4 : -4), z + 4, t, e ? 'e' : 0, 'bo halo')]); };
        mark(b, 'медиана ' + ru(med()), 'f3', b <= a ? 1 : 0); mark(a, 'среднее ' + ru(mean()), 'f2', b <= a ? 0 : 1);
        [0, 2000, 4000, 6000, 8000].forEach(function (v) { g.appendChild(tx(X(v), y + 15 + f, v, 'm', 'mu halo')); });
        // по порядку
        var q = sorted(), y2 = H - 58 - (f - 15) * 3, k = (w - 32 - 4 * 6) / 5; L.add(g, tx(16, y2 - 12, 'Те же числа по порядку', 0, 'hd'));
        for (i = 0; i < 5; i++) L.add(g, [h('rect', { x: r1(16 + i * (k + 6)), y: y2, width: r1(k), height: 40 + (f - 15) * 2, rx: 6, class: i === 2 ? 'a3' : 'fc' }), h('rect', { x: r1(16 + i * (k + 6)), y: y2, width: r1(k), height: 40 + (f - 15) * 2, rx: 6, class: i === 2 ? 'l3 w3' : 'ax2' }), tx(16 + i * (k + 6) + k / 2, y2 + 26 + (f - 15), q[i], 'm', q[i] === s.x ? 'bo er' : 'bo')]);
      }
    });
    var ms = note(3.1);
    function show() {
      st.draw(); var a = mean(), b = med(), off = far();
      out.set('a', ru(a) + ' мм'); out.set('b', ru(b) + ' мм'); out.set('d', ru(Math.abs(a - b)) + ' мм'); out.bad('a', Math.abs(a - 509) > 20); out.bad('b', Math.abs(b - 509) > 20);
      ms.innerHTML = s.n > 2 && off ? '<b>Медиана тоже ошиблась.</b> Диких чисел большинство, одно из них стоит в середине.' : !off ? 'Диких чисел нет, среднее и медиана почти совпали.' : s.n > 1 ? '<b>Два из пяти медиана ещё держит:</b> в середине хорошее число.' : '<b>Среднее уехало.</b> Дикое число ушло на край ряда, а середина на месте.';
      m.say('Среднее ' + ru(a) + ', медиана ' + ru(b));
    }
    var x = m.slider({ label: 'Дикое число', unit: 'мм', min: 0, max: MAX, step: 5, v: s.x, set: function (v) { s.x = v; show(); } });
    var n = m.pick({ label: 'Сколько их из пяти', cls: 'lm-all', list: [[1, '1'], [2, '2'], [3, '3']], v: s.n, set: function (v) { s.n = v; show(); } });
    var out = L.facts([['a', 'Среднее'], ['b', 'Медиана'], ['d', 'Разница между ними']]);
    m.put(st.el, h('div', { class: 'lm-hide' }, ms), m.row('lm-2', x, n), out.el); show();
    m.task('zero', function () { return s.x === 0 && s.n === 1; });
    m.task('many', function () { return s.n === 3 && far(); });
    m.task('same', function () { return Math.abs(mean() - med()) <= 1; });
    return { reset: function () { set0(); x.set(s.x); n.set(s.n); show(); } };
  }

  /* ---------- 17.20: утечка и окно ---------- */
  function leak() {
    var FS = 1000, WEAK = 100, AW = .01, TOP = 150, s, amp, set0 = function () { s = { f: 50, T: .2, w: false }; }; set0();
    function calc() {
      var N = Math.round(FS * s.T), x = [], i, k, sum = 0; amp = [];
      for (i = 0; i < N; i++) { var q = s.w ? .5 - .5 * Math.cos(2 * PI * i / N) : 1; sum += q; x.push(q * (Math.sin(2 * PI * s.f * i / FS) + AW * Math.sin(2 * PI * WEAK * i / FS + 1))); }
      for (k = 1; k * FS / N <= TOP + 1e-9; k++) { var a = 0, b = 0, c = 2 * Math.cos(2 * PI * k / N), y; for (i = 0; i < N; i++) { y = x[i] + c * a - b; b = a; a = y; } amp.push([k * FS / N, 2 * Math.sqrt(Math.max(0, a * a + b * b - c * a * b)) / sum]); }
    }
    var at = function (f) { var r = 0; amp.forEach(function (p) { if (Math.abs(p[0] - f) < 1e-6) r = p[1]; }); return r; };
    var whole = function () { var n = s.f * s.T; return Math.abs(n - Math.round(n)) < 1e-6; }, near = function () { var d = 1 / s.T; return Math.max(at(WEAK - 2 * d), at(WEAK + 2 * d)); }, clear = function () { return at(WEAK) > 2.5 * near(); }, faint = function () { return at(WEAK) > 1.3 * near(); };
    var st = m.stage({
      label: 'Спектр: сильная частота, хвост от неё и слабая частота 100 герц',
      h: function (w, f) { return 296 + (f - 15) * 6; },
      draw: function (g, w, H, f) {
        var o = { l: 64, r: w - 18, t: 48, b: H - 38 - (f - 15) * 2, x: [0, TOP + 3], y: [-3.5, 0], f: f, xt: [[0, '0'], [50, '50'], [100, '100'], [150, '150 Гц']], yt: [[0, '1'], [-1, '0,1'], [-2, '0,01'], [-3, '0,001']] }, a = axes(g, o), bw = Math.max(1.6, Math.min(12, (a.X(1 / s.T) - a.X(0)) * .62));
        L.add(g, tx(16, 27, 'Спектр: высота каждой клетки', 0, 'hd'));
        amp.forEach(function (p) { var y = Math.log10(Math.max(1e-9, p[1])), wk = Math.abs(p[0] - WEAK) < 1e-6; if (y > -3.5) g.appendChild(h('rect', { x: r1(a.X(p[0]) - bw / 2), y: r1(a.Y(Math.min(0, y))), width: r1(bw), height: r1(o.b - a.Y(Math.min(0, y))), rx: bw > 5 ? 2 : 0, class: wk && clear() ? 'f3' : 'f1' })); });
        var x = a.X(WEAK), y2 = o.b; amp.forEach(function (p) { var z = a.X(p[0]) - x; if (z > -f * 2.6 && z < f * 5) y2 = Math.min(y2, a.Y(Math.log10(Math.max(1e-9, p[1])))); }); L.add(g, tx(x + 18, y2 - 9, clear() ? 'слабая видна' : faint() ? 'слабая еле видна' : 'слабой не видно', 'm', 'bo halo'));
        L.add(g, [ln(a.X(s.f), o.t - 6, a.X(s.f), o.b, 'l2 da')]);
      }
    });
    function show() {
      calc(); st.draw(); var n = s.f * s.T;
      out.set('n', ru(n, 2)); out.set('d', ru(1 / s.T) + ' Гц'); out.set('t', whole() ? 'нет' : s.w ? 'убрало окно' : 'есть'); out.bad('t', !whole() && !s.w);
      m.say(clear() ? 'Слабая частота видна' : 'Слабая частота утонула');
    }
    var fq = m.slider({ label: 'Сильная частота', unit: 'Гц', min: 40, max: 70, step: .5, dec: 1, v: s.f, set: function (v) { s.f = v; show(); } }); fq.el.classList.add('lm-k2');
    var T = m.pick({ label: 'Запись, с', cls: 'lm-all', list: [[.2, '0,2'], [.5, '0,5'], [1, '1']], v: s.T, set: function (v) { s.T = v; show(); } });
    var win = m.flip({ label: 'Окно Ханна', v: s.w, set: function (v) { s.w = v; show(); } });
    var out = L.facts([['d', 'Клетки через'], ['n', 'Периодов в записи'], ['t', 'Хвост']]);
    m.put(st.el, m.row('lm-2', fq, T), m.row('lm-1', win), out.el); show();
    m.task('clean', function () { return !s.w && whole() && s.f !== 50; });
    m.task('weak', function () { return s.f === 52.5 && s.w && clear(); });
    m.task('long', function () { return s.f === 52 && whole(); });
    return { reset: function () { set0(); fq.set(s.f); T.set(s.T); win.set(s.w); show(); } };
  }

  /* ---------- 17.21: сглаживание, шум против опоздания ---------- */
  function calm() {
    var A = 20, B = 60, T0 = 2, END = 14, SG = 2.5, s, noise = {}, set0 = function () { s = { tau: .5, n: 10 }; }; set0();
    // шум одинаковый при каждом показе
    function rnd(n) { if (noise[n]) return noise[n]; var z = 12345 + n, a = [], u = function () { z = (z * 1103515245 + 12345) % 2147483648; return z / 2147483648; }, i; for (i = 0; i <= END * n; i++) a.push(SG * Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * PI * u())); return noise[n] = a; }
    var less = function () { return Math.sqrt(2 * s.tau * s.n); };
    var st = m.stage({
      label: 'Показания датчика и ответ фильтра',
      h: function (w, f) { return 330 + (f - 15) * 5; },
      draw: function (g, w, H, f) {
        var o = { l: 44, r: w - 18, t: 50, b: H - 38 - (f - 15) * 2, x: [0, END], y: [10, 70], f: f, xt: [[0, '0'], [2, '2'], [4, '4'], [6, '6'], [8, '8'], [10, '10'], [12, '12 с']], yt: [[20, '20'], [40, '40'], [60, '60 °C']] }; o.l = 58; var a = axes(g, o), z = rnd(s.n), k = 1 - Math.exp(-1 / s.n / s.tau), y = A + z[0], c = [], q = [], i;
        for (i = 0; i <= END * s.n; i++) { var t = i / s.n, x = (t < T0 ? A : B) + z[i]; if (i) y += k * (x - y); q.push([a.X(t), a.Y(x)]); c.push([a.X(t), a.Y(y)]); }
        L.add(g, [pa(L.poly(q), 'l4 w1'), pa(L.poly(c), 'l1 w3')]);
        L.add(g, [ln(16, 22, 40, 22, 'l4 w1'), tx(47, 27, 'датчик', 0, 'bo'), ln(47 + f * 4.4, 22, 71 + f * 4.4, 22, 'l1 w3'), tx(78 + f * 4.4, 27, 'после фильтра', 0, 'bo')]);
        var e = Math.min(END, T0 + 3 * s.tau), yy = a.Y(14); L.add(g, [ln(a.X(T0), a.Y(A), a.X(T0), yy + 6, 'lu da'), T0 + 3 * s.tau <= END ? ln(a.X(e), a.Y(B), a.X(e), yy + 6, 'lu da') : null]);
        if (e - T0 < 6) L.dim(g, a.X(T0), a.X(e), yy, '3τ = ' + ru(3 * s.tau, 1) + ' с', f); else L.add(g, [ln(a.X(T0), yy, a.X(e), yy, 'dm'), tx(a.X((T0 + e) / 2), yy - 7, '3τ = ' + ru(3 * s.tau, 1) + ' с', 'm', 'halo')]);
      }
    });
    function show() {
      st.draw(); out.set('l', 'в ' + raz(less(), 1)); out.set('t', ru(3 * s.tau, 1) + ' с'); out.set('a', ru(1 - Math.exp(-1 / s.n / s.tau), 3)); m.say('Шум меньше в ' + raz(less(), 1) + ', ответ через ' + ru(3 * s.tau, 1) + ' секунды');
    }
    var tau = m.slider({ label: 'τ', html: 'τ <small>время фильтра</small>', unit: 'с', min: .1, max: 5, log: true, dec: 2, snap: function (v) { return v < 1 ? Math.round(v * 20) / 20 : Math.round(v * 10) / 10; }, step: .05, v: s.tau, set: function (v) { s.tau = v; show(); } });
    var n = m.pick({ label: 'Измерений в секунду', cls: 'lm-all', list: [[10, '10'], [100, '100']], v: s.n, set: function (v) { s.n = v; show(); } });
    var out = L.facts([['l', 'Шум меньше'], ['t', 'Новое значение через'], ['a', 'Доля α']]);
    m.put(st.el, m.row('lm-2', tau, n), out.el); show();
    m.task('two', function () { return s.n === 10 && less() >= 3.999 && 3 * s.tau <= 3.001; });
    m.task('fast', function () { return less() >= 9.999 && 3 * s.tau <= 2.001; });
    return { reset: function () { set0(); tau.set(s.tau); n.set(s.n); show(); } };
  }

  /* ---------- 17.22: длина очереди ---------- */
  function queue() {
    var RATE = 300, MAX = 20, s, set0 = function () { s = { m: 3, ms: 10 }; }; set0();
    var lam = function () { return RATE * s.ms / 1000; }, P = function (k) { var p = Math.exp(-lam()), i; for (i = 1; i <= k; i++) p *= lam() / i; return p; };
    var over = function () { var a = 0, i; for (i = s.m + 1; i < s.m + 60; i++) a += P(i); return a; }, every = function () { return s.ms / 1000 / over(); };
    function span(t) { return t < 1 ? raz(1 / t, 1 / t < 10 ? 1 : 0) + ' в секунду' : t < 90 ? 'раз в ' + ru(t) + ' с' : t < 5400 ? 'раз в ' + ru(t / 60) + ' мин' : t < 172800 ? 'раз в ' + ru(t / 3600) + ' ч' : t < 86400 * 730 ? 'раз в ' + ru(t / 86400) + ' сут' : t < 86400 * 365 * 1e4 ? 'раз в ' + ru(t / 31557600) + ' лет' : 'реже раза в 10\u00a0000\u00a0лет'; }
    var st = m.stage({
      label: 'Вероятность того, что за один раз придёт столько сообщений',
      h: function (w, f) { return 300 + (f - 15) * 5; },
      draw: function (g, w, H, f) {
        var top = Math.max(.25, Math.ceil(Math.max(P(Math.floor(lam())), P(0)) * 10) / 10), o = { l: 58, r: w - 18, t: 76 + (f - 15) * 2, b: H - 38 - (f - 15) * 2, x: [-.6, MAX + .6], y: [0, top], f: f, xt: [0, 5, 10, 15, 20].map(function (v) { return [v, v]; }), yt: [[0, '0'], [top / 2, ru(top * 50, 1) + ' %'], [top, ru(top * 100, 1) + ' %']] }, a = axes(g, o), bw = Math.min(22, (a.X(1) - a.X(0)) * .72), k;
        L.add(g, tx(16, 27, 'Сколько сообщений приходит за ' + s.ms + ' мс', 0, 'hd'));
        for (k = 0; k <= MAX; k++) { var y = a.Y(P(k)), t = Math.max(k > s.m ? 1.5 : 0, o.b - y); g.appendChild(h('rect', { x: r1(a.X(k) - bw / 2), y: r1(o.b - t), width: r1(bw), height: r1(t), class: k > s.m ? 'fr' : 'f1' })); }
        var x = a.X(s.m + .5), right = x < (o.l + o.r) / 2; L.add(g, [ln(x, o.t - 22, x, o.b, 'li da'), tx(x + (right ? 8 : -8), o.t - 9, right ? 'не поместится' : 'поместится', right ? 0 : 'e', 'bo halo')]);
      }
    });
    function show() {
      st.draw(); var p = over(); out.set('n', ru(lam(), 1)); out.set('p', p > .0001 ? 'в ' + ru(p * 100, p > .1 ? 0 : 2) + ' % случаев' : 'реже 0,01 %'); out.set('t', span(every())); out.bad('t', every() < 86400); m.say('Очередь переполнится ' + span(every()));
    }
    var q = m.slider({ label: 'Мест в очереди', min: 1, max: MAX, step: 1, v: s.m, set: function (v) { s.m = v; show(); } });
    var i = m.pick({ label: 'Забираем раз в', cls: 'lm-all', list: [[10, '10 мс'], [5, '5 мс'], [2, '2 мс']], v: s.ms, set: function (v) { s.ms = v; show(); } });
    var out = L.facts([['n', 'Приходит в среднем'], ['p', 'Места не хватит'], ['t', 'Переполнится']]);
    m.put(st.el, m.row('lm-2', q, i), out.el); show();
    m.task('day', function () { return s.ms === 10 && every() >= 86400; });
    m.task('six', function () { return s.m <= 8 && every() >= 86400; });
    return { reset: function () { set0(); q.set(s.m); i.set(s.ms); show(); } };
  }
});
