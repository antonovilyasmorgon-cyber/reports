/* Математика для электроники, вторая часть (модуль 17). v: scale - логарифмическая шкала (17.6), joy - джойстик и atan2, tilt - наклон платы (17.10),
   speed - скорость по шумному датчику (17.13), heater - среднее и действующее (17.14), fit - прямая по всем точкам (17.16). Числа те же, что в уроках. */
LIVE.def('math2', function (m) {
  'use strict';
  var L = LIVE, h = L.h, ru = L.ru, tx = L.tx, ln = L.ln, pa = L.pa, r1 = L.r1, PI = Math.PI, DEG = 180 / PI;
  return { scale: scale, joy: joy, tilt: tilt, speed: speed, heater: heater, fit: fit }[m.v]();

  /* оси, как в math.js. o: l, r, t, b - края рисунка; x, y - [от, до]; xt, yt - деления [[число, подпись, класс линии]]; f - размер подписей */
  function axes(g, o) {
    var X = function (v) { return o.l + (v - o.x[0]) / (o.x[1] - o.x[0]) * (o.r - o.l); }, Y = function (v) { return o.b - (v - o.y[0]) / (o.y[1] - o.y[0]) * (o.b - o.t); };
    (o.yt || []).forEach(function (q) { L.add(g, [ln(o.l, Y(q[0]), o.r, Y(q[0]), q[2] || 'ax'), q[1] != null && tx(o.l - 8, Y(q[0]) + 5, q[1], 'e', 'mu')]); });
    (o.xt || []).forEach(function (q) { var x = X(q[0]), a = x > o.r - 12 ? 'e' : x < o.l + 12 ? 0 : 'm'; L.add(g, [ln(x, o.b, x, o.b + 5, 'ax2'), q[1] != null && tx(x, o.b + 8 + o.f, q[1], a, 'mu')]); });
    g.appendChild(ln(o.l, o.b, o.r, o.b, 'ax2')); return { X: X, Y: Y };
  }
  function note(lines) { return h('p', { class: 'lm-ms', style: 'min-height:' + (lines || 3.1) + 'em' }); }
  function raz(v, d) { var t = ru(v, d), n = +t.replace(',', '.').replace(/\s/g, ''), k = n % 100; return t + (n % 1 || (n % 10 > 1 && n % 10 < 5 && (k < 12 || k > 14)) ? ' раза' : ' раз'); }
  function dot(x, y, r, c) { return h('circle', { cx: r1(x), cy: r1(y), r: r, class: c }); }
  function arrow(x1, y1, x2, y2, c) {
    var a = Math.atan2(y2 - y1, x2 - x1), n = Math.hypot(x2 - x1, y2 - y1), k = Math.min(10, n); if (n < 2) return null;
    var p = function (d) { return r1(x2 - k * Math.cos(a + d)) + ' ' + r1(y2 - k * Math.sin(a + d)); };
    return pa('M' + r1(x1) + ' ' + r1(y1) + 'L' + r1(x2) + ' ' + r1(y2) + 'M' + p(.45) + 'L' + r1(x2) + ' ' + r1(y2) + 'L' + p(-.45), c);
  }
  // рисунок не выходит за рамку графика
  function clip(g, o, dy) { var id = 'lmk' + m.el.id + Math.round(o.r); L.add(g, h('defs', {}, h('clipPath', { id: id }, h('rect', { x: o.l, y: o.t - (dy || 0), width: o.r - o.l, height: o.b - o.t + (dy || 0) })))); return g.appendChild(h('g', { 'clip-path': 'url(#' + id + ')' })); }

  /* ---------- 17.6: поставить отметку на логарифмической шкале ---------- */
  function scale() {
    var s, set0 = function () { s = { v: Math.sqrt(1e5), open: false }; }; set0();
    var part = function () { var a = Math.log10(s.v); return a - Math.floor(a + 1e-9); };
    var st = m.stage({
      label: 'Логарифмическая шкала от 1 до 1000 и отметка на ней',
      h: function (w, f) { return 154 + (f - 15) * 4; },
      draw: function (g, w, H, f) {
        var l = 28, r = w - 34, y = 92 + (f - 15) * 2, X = function (v) { return l + Math.log10(v) / 3 * (r - l); }, d, k;
        g.appendChild(ln(l, y, r, y, 'ax2'));
        for (d = 0; d < 3; d++) for (k = 2; k < 10; k++) { var x = X(k * Math.pow(10, d)); g.appendChild(ln(x, y, x, y + (k === 5 ? 13 : 9), 'ax2')); }
        for (d = 0; d < 4; d++) { var v = Math.pow(10, d); L.add(g, [ln(X(v), y - 4, X(v), y + 18, 'li w1'), tx(X(v), y + 24 + f, v, 'm', 'bo')]); }
        var p = X(s.v); L.add(g, [pa('M' + r1(p) + ' ' + (y - 1) + 'l-9 -17h18z', 'f2'), ln(p, y - 18, p, y - 30, 'l2 w3')]);
        L.add(g, tx(L.clamp(p, 40, w - 40), y - 40, s.open ? L.sig(s.v, 2) : '?', 'm', 'lg halo'));
      }
    });
    var ms = note(3.1);
    function show() {
      st.draw(); ms.innerHTML = s.open ? 'Здесь <b>' + L.sig(s.v, 2) + '</b>. ' + (part() < .005 || part() > .995 ? 'Это подписанная линия.' : 'Это ' + ru(part() * 100) + ' % пути от ' + Math.pow(10, Math.floor(Math.log10(s.v))) + ' до ' + Math.pow(10, Math.floor(Math.log10(s.v)) + 1) + '.') : 'Поставьте отметку и проверьте себя.';
      if (s.open) m.say('Здесь ' + L.sig(s.v, 2));
    }
    var v = m.slider({ label: 'Отметка', min: 1, max: 1000, log: true, v: s.v, nofield: true, fmt: function () { return s.open ? L.sig(s.v, 2) : ''; }, set: function (x) { s.v = x; s.open = false; v.set(x); show(); } });
    var bt = L.btn('Проверить', function () { s.open = true; v.set(s.v); show(); m.changed(); }, 'lm-main');
    m.put(st.el, h('div', { class: 'lm-hide' }, ms), m.row('lm-1', v), m.row('lm-1', h('div', { class: 'lm-bs' }, bt))); show();
    [20, 700, 3].forEach(function (x) { m.task('n' + x, function () { return s.open && L.near(s.v, x, .07); }); });
    return { reset: function () { set0(); v.set(s.v); show(); }, wake: function () { s.open = true; v.set(s.v); show(); } };
  }

  /* ---------- 17.10: джойстик, arctg и atan2 ---------- */
  function joy() {
    var s, cx = 0, cy = 0, R = 108, hold = false, set0 = function () { s = { x: -.6, y: -.8 }; }; set0();
    var good = function () { return Math.atan2(s.y, s.x) * DEG; }, calc = function () { return s.x === 0 ? null : Math.atan(s.y / s.x) * DEG; }, len = function () { return Math.hypot(s.x, s.y); };
    var knob = h('div', { class: 'lm-hide', style: 'position:absolute;width:52px;height:52px;border-radius:50%;cursor:grab;touch-action:none' });
    var st = m.stage({
      label: 'Ручка джойстика и два ответа про её угол',
      h: function (w, f) { return (w > 600 ? 276 : 364) + (f - 15) * 5; },
      draw: function (g, w, H, f) {
        var wide = w > 600, a = good() / DEG, b = m.wait ? null : calc(), n = len(), X = function (v) { return cx + v * R; }, Y = function (v) { return cy - v * R; }; cx = wide ? 196 : w / 2; cy = 138;
        L.add(g, [h('circle', { cx: cx, cy: cy, r: R, class: 'fc' }), h('circle', { cx: cx, cy: cy, r: R, class: 'ax2' }), ln(cx - R - 12, cy, cx + R + 12, cy, 'ax2'), ln(cx, cy - R - 12, cx, cy + R + 12, 'ax2'), tx(cx + R + 18, cy + 5, 'x', 0, 'mu'), tx(cx + 9, cy - R - 6, 'y', 0, 'mu')]);
        L.add(g, [ln(X(s.x), cy, X(s.x), Y(s.y), 'lu da'), ln(cx, Y(s.y), X(s.x), Y(s.y), 'lu da')]);
        if (n > .02 && !m.wait) { var e = [cx + 30 * Math.cos(a), cy - 30 * Math.sin(a)]; if (Math.abs(a) > .05) g.appendChild(pa('M' + (cx + 30) + ' ' + cy + 'A30 30 0 ' + (Math.abs(a) > PI ? 1 : 0) + ' ' + (a > 0 ? 0 : 1) + ' ' + r1(e[0]) + ' ' + r1(e[1]), 'l3 w3')); }
        if (n > .02 && b !== null && Math.abs(b - good()) > .5) g.appendChild(arrow(cx, cy, cx + n * R * Math.cos(b / DEG), cy - n * R * Math.sin(b / DEG), 'lr w3 da'));
        L.add(g, [arrow(cx, cy, X(s.x), Y(s.y), 'l1 w3'), dot(X(s.x), Y(s.y), 14, 'f1'), dot(X(s.x), Y(s.y), 5, 'fc')]);
        var x = wide ? 372 : 24, y = wide ? 116 : 294; [['l1 w3', 'ручка'], ['l3 w3', 'угол, который даёт atan2'], ['lr w3 da', 'неверный ответ калькулятора']].slice(0, m.wait ? 1 : 3).forEach(function (q, i) { var v = y + i * (f + 11); L.add(g, [ln(x, v - 5, x + 26, v - 5, q[0]), tx(x + 34, v, q[1], 0, 'bo')]); });
        knob.style.left = r1(X(s.x) - 26) + 'px'; knob.style.top = r1(Y(s.y) - 26) + 'px';
      }
    });
    st.el.appendChild(knob);
    function show() {
      st.draw(); var b = calc(), g = good(), n = len();
      out.set('a', n < .02 ? '–' : b === null ? 'ошибка' : ru(b, 1) + '°'); out.set('b', n < .02 ? '–' : ru(g, 1) + '°'); out.set('l', ru(n, 2)); out.bad('a', n >= .02 && (b === null || Math.abs(b - g) > .5));
      m.say(n < .02 ? 'Ручка в центре' : 'atan2 даёт ' + ru(g, 1) + ' градуса');
    }
    var step = function (v) { return +(Math.round(v / .05) * .05).toFixed(2); };
    knob.addEventListener('pointerdown', function (e) { if (m.wait) return; e.preventDefault(); hold = true; knob.setPointerCapture(e.pointerId); knob.style.cursor = 'grabbing'; });
    knob.addEventListener('pointermove', function (e) {
      if (!hold) return; var q = st.svg.getBoundingClientRect(), x = (e.clientX - q.left - cx) / R, y = (cy - e.clientY + q.top) / R, n = Math.max(1, Math.hypot(x, y));
      s.x = step(x / n); s.y = step(y / n); X.set(s.x); Y.set(s.y); show(); m.changed();
    });
    ['pointerup', 'pointercancel'].forEach(function (k) { knob.addEventListener(k, function () { hold = false; knob.style.cursor = 'grab'; }); });
    var X = m.slider({ label: 'x, вправо', min: -1, max: 1, step: .05, dec: 2, v: s.x, set: function (v) { s.x = v; show(); } }), Y = m.slider({ label: 'y, вверх', min: -1, max: 1, step: .05, dec: 2, v: s.y, set: function (v) { s.y = v; show(); } });
    var out = L.facts([['a', 'arctg(y / x)'], ['b', 'atan2(y, x)'], ['l', 'Отклонение']]);
    m.put(st.el, m.row('lm-2', X, Y), out.el); show();
    m.task('up', function () { return s.x === 0 && s.y > 0; });
    m.task('left', function () { return s.y === 0 && s.x < 0; });
    m.task('half', function () { return Math.abs(len() - .5) < .03 && Math.abs(good() - 45) < 2; });
    return { reset: function () { set0(); X.set(s.x); Y.set(s.y); show(); }, wake: show };
  }

  /* ---------- 17.10: наклон платы ---------- */
  function tilt() {
    var PUSH = .4, s, set0 = function () { s = { a: 30, p: false }; }; set0();
    var ay = function () { var a = s.a / DEG; return Math.sin(a) + (s.p ? PUSH * Math.cos(a) : 0); }, az = function () { var a = s.a / DEG; return Math.cos(a) - (s.p ? PUSH * Math.sin(a) : 0); }, len = function () { return Math.hypot(ay(), az()); }, ans = function () { return Math.atan2(ay(), az()) * DEG; };
    var st = m.stage({
      label: 'Плата под наклоном и сила опоры, разложенная на оси Y и Z',
      h: function (w, f) { return 286 + (f - 15) * 4; },
      draw: function (g, w, H, f) {
        var cx = w / 2, cy = 148 + (f - 15) * 2, U = 96, a = s.a / DEG, P = function (y, z) { return [cx + U * (y * Math.cos(a) - z * Math.sin(a)), cy - U * (y * Math.sin(a) + z * Math.cos(a))]; }, y = P(ay(), 0), z = P(0, az()), t = P(ay(), az());
        L.add(g, h('g', { transform: 'rotate(' + -s.a + ' ' + r1(cx) + ' ' + r1(cy) + ')' }, h('rect', { x: r1(cx - 118), y: cy + 10, width: 236, height: 14, rx: 3, class: 'f3' }), h('rect', { x: r1(cx - 20), y: cy, width: 40, height: 10, class: 'fi' })));
        L.add(g, [ln(y[0], y[1], t[0], t[1], 'lu da'), ln(z[0], z[1], t[0], t[1], 'lu da'), arrow(cx, cy, t[0], t[1], 'li w3'), arrow(cx, cy, y[0], y[1], 'l1 w3'), arrow(cx, cy, z[0], z[1], 'l2 w3'), dot(cx, cy, 4, 'fi')]);
        // подписи отодвинуты от концов стрелок
        var lab = function (q, k, n) { var x = q[0] - cx, v = q[1] - cy, r = Math.hypot(x, v); if (r < 16) return null; return tx(q[0] + x / r * 15, q[1] + v / r * 15 + f * .35, n, 'm', 'bo halo'); };
        L.add(g, [lab(y, 0, 'Y'), lab(z, 0, 'Z')]);
        var up = Math.abs(t[0] - z[0]) + Math.abs(t[1] - z[1]) > 34 && Math.abs(t[0] - y[0]) + Math.abs(t[1] - y[1]) > 34; if (up) g.appendChild(tx(t[0], t[1] - 11, ru(len(), 2) + ' g', 'm', 'bo halo'));
      }
    });
    function show() {
      st.draw(); var e = Math.abs(ans() - s.a); if (e > 180) e = 360 - e;
      out.set('y', ru(ay(), 2) + ' g'); out.set('z', ru(az(), 2) + ' g'); out.set('l', ru(len(), 2) + ' g'); out.set('a', ru(ans(), e < .05 ? 0 : 1) + '°'); out.bad('a', e > 1); out.bad('l', Math.abs(len() - 1) > .03);
      m.say('Программа видит угол ' + ru(ans()) + ' градусов');
    }
    var a = m.slider({ label: 'Наклон платы', unit: '°', min: -180, max: 180, step: 1, v: s.a, set: function (v) { s.a = v; show(); } });
    var p = m.flip({ label: 'Плату толкнули вбок', v: s.p, set: function (v) { s.p = v; show(); } });
    var out = L.facts([['y', 'Ось Y'], ['z', 'Ось Z'], ['l', 'Длина'], ['a', 'atan2(Y, Z)']]);
    m.put(st.el, m.row('lm-2', a, p), out.el); show();
    m.task('equal', function () { return Math.abs(ay() - az()) < .01; });
    m.task('flip', function () { return !s.p && az() < -.999; });
    m.task('push', function () { return s.p && s.a === 0; });
    return { reset: function () { set0(); a.set(s.a); p.set(s.p); show(); } };
  }

  /* ---------- 17.13: скорость по двум точкам с шумом ---------- */
  function speed() {
    var DT = .1, OFF = 14, END = 24, V = .3, z = 77, rnd = [], s, i, set0 = function () { s = { d: .4, n: .1 }; }; set0();
    for (i = 0; i <= END / DT + 70; i++) { z = (z * 1103515245 + 12345) % 2147483648; rnd.push(z / 1073741824 - 1); }
    var real = function (t) { return V * Math.min(t, OFF); }, x = function (k) { return real(k * DT) + s.n * rnd[k + 70]; }, spread = function () { return 2 * s.n / s.d; }, late = function () { return s.d / 2; };
    var st = m.stage({
      label: 'Настоящая скорость нагрева и скорость, которую посчитала программа',
      h: function (w, f) { return (w < 440 ? 340 : 318) + (f - 15) * 5; },
      draw: function (g, w, H, f) {
        var nar = w < 440, o = { l: 58, r: w - 18, t: nar ? 66 : 50, b: H - 38 - (f - 15) * 2, x: [0, END], y: [-.7, 1.3], f: f, xt: [[0, '0'], [6, '6'], [12, '12'], [18, '18'], [24, '24 с']], yt: [[-.5, '−0,5'], [0, '0', 'ax2'], [.5, '0,5'], [1, '1']] }, a = axes(g, o), c = [], k, n = Math.round(s.d / DT), G = clip(g, o);
        for (k = n; k <= END / DT; k++) c.push([a.X(k * DT), a.Y((x(k) - x(k - n)) / s.d)]);
        L.add(G, [pa(L.poly(c), 'l1'), pa(L.poly([[a.X(0), a.Y(V)], [a.X(OFF), a.Y(V)], [a.X(OFF), a.Y(0)], [a.X(END), a.Y(0)]]), 'li da')]);
        var x0 = nar ? 16 : 28 + f * 8.6, y0 = nar ? 51 : 27, x1 = x0 + 48 + f * 5.6; L.add(g, [tx(16, 27, 'Скорость, °C/с', 0, 'hd'), ln(x0, y0 - 5, x0 + 24, y0 - 5, 'l1 w3'), tx(x0 + 31, y0, 'программа', 0, 'bo'), ln(x1, y0 - 5, x1 + 24, y0 - 5, 'li da'), tx(x1 + 31, y0, 'на самом деле', 0, 'bo')]);
        if (late() >= .3) { var y = a.Y(-.55); L.add(g, [ln(a.X(OFF), a.Y(0), a.X(OFF), y + 6, 'lu da'), ln(a.X(OFF + late()), a.Y(V / 2), a.X(OFF + late()), y + 6, 'lu da')]); L.dim(g, a.X(OFF), a.X(OFF + late()), y, 'опоздание', f); }
      }
    });
    function show() {
      st.draw(); out.set('s', '±' + ru(spread(), spread() < .03 ? 3 : 2) + ' °C/с'); out.set('l', ru(late(), 2) + ' с'); out.bad('s', spread() > V);
      m.say('Разброс ' + ru(spread(), spread() < .03 ? 3 : 2) + ', опоздание ' + ru(late(), 2) + ' секунды');
    }
    var d = m.slider({ label: 'Между точками', unit: 'с', min: .1, max: 6, step: .1, dec: 1, v: s.d, set: function (v) { s.d = v; show(); } });
    var n = m.pick({ label: 'Шум датчика, °C', cls: 'lm-all', list: [[.1, '±0,1'], [.01, '±0,01']], v: s.n, set: function (v) { s.n = v; show(); } });
    var out = L.facts([['s', 'Разброс скорости'], ['l', 'Опоздание']]);
    m.put(st.el, m.row('lm-2', d, n), out.el); show();
    m.task('tenth', function () { return s.n === .1 && s.d > 1.99 && s.d < 2.21; });
    m.task('fast', function () { return s.n === .1 && s.d < .21; });
    m.task('both', function () { return spread() < .1001 && late() < .1001; });
    return { reset: function () { set0(); d.set(s.d); n.set(s.n); show(); }, wake: function () { s.d = .8; d.set(s.d); show(); } };
  }

  /* ---------- 17.14: ШИМ на нагревателе ---------- */
  function heater() {
    var U = 12, R = 6, FULL = U * U / R, s, set0 = function () { s = { d: 50 }; }; set0();
    var avg = function () { return U * s.d / 100; }, rms = function () { return U * Math.sqrt(s.d / 100); }, pw = function () { return FULL * s.d / 100; }, bad = function () { return avg() * avg() / R; };
    var st = m.stage({
      label: 'Напряжение на нагревателе и мощность, посчитанная двумя способами',
      h: function (w, f) { return 336 + (f - 15) * 10; },
      draw: function (g, w, H, f) {
        var o = { l: 58, r: w - 18, t: 34, b: 162, x: [0, 3], y: [0, 13.2], f: f, yt: [[0, '0'], [6, '6'], [12, '12 В']] }, a = axes(g, o), d = s.d / 100, p = [[a.X(0), a.Y(0)]], i;
        for (i = 0; i < 3; i++) if (d > 0) p.push([a.X(i), a.Y(U)], [a.X(i + d), a.Y(U)]), d < 1 && p.push([a.X(i + d), a.Y(0)], [a.X(i + 1), a.Y(0)]);
        L.add(g, [pa(L.poly(p) + 'L' + r1(a.X(3)) + ' ' + r1(a.Y(0)), 'li'), !m.wait && ln(o.l, a.Y(rms()), o.r, a.Y(rms()), 'l3 w3'), !m.wait && ln(o.l, a.Y(avg()), o.r, a.Y(avg()), 'l2 w3 da')]);
        var x = 16, y = 194 + (f - 15); if (!m.wait) L.add(g, [ln(x, y - 5, x + 24, y - 5, 'l3 w3'), tx(x + 31, y, 'действующее', 0, 'bo'), ln(x + 31 + f * 7.6, y - 5, x + 55 + f * 7.6, y - 5, 'l2 w3 da'), tx(x + 62 + f * 7.6, y, 'среднее', 0, 'bo')]);
        // две полоски мощности: верная и по среднему
        var l = 16, wd = w - 32 - f * 5, bar = function (yy, v, t, c) { L.add(g, [tx(l, yy, t, 0, 'mu'), h('rect', { x: l, y: yy + 7, width: wd, height: 16, rx: 4, class: 'ax2' }), !m.wait && h('rect', { x: l, y: yy + 7, width: r1(Math.max(1, wd * v / FULL)), height: 16, rx: 4, class: c }), tx(l + wd + 10, yy + 20, m.wait ? '?' : L.sig(v, 3) + ' Вт', 0, 'bo')]); };
        bar(y + 36 + (f - 15), pw(), 'Нагреватель получает на самом деле', 'f3'); if (!m.wait) bar(y + 86 + (f - 15) * 3, bad(), 'Вышло бы по среднему напряжению', 'f2');
      }
    });
    function show() {
      st.draw(); out.set('a', ru(avg(), 1) + ' В'); out.set('r', ru(rms(), 1) + ' В'); out.set('d', s.d === 0 ? '–' : s.d === 100 ? 'не занизит' : 'в ' + raz(100 / s.d, 1)); out.bad('d', s.d > 0 && s.d < 100);
      m.say('Мощность ' + ru(pw(), 1) + ' ватта');
    }
    var d = m.slider({ label: 'Заполнение', unit: '%', min: 0, max: 100, step: 1, v: s.d, set: function (v) { s.d = v; show(); } });
    var out = L.facts([['r', 'Действующее'], ['a', 'Среднее'], ['d', 'Среднее занизит мощность']]);
    m.put(st.el, m.row('lm-1', d), out.el); show();
    m.task('w18', function () { return s.d === 75; });
    m.task('ten', function () { return s.d === 10; });
    m.task('same', function () { return s.d === 100; });
    return { reset: function () { set0(); d.set(s.d); show(); }, wake: show };
  }

  /* ---------- 17.16: прямая, у которой сумма квадратов меньше ---------- */
  function fit() {
    var Q = [[1, 2.5], [2, 2.3], [3, 4.4], [4, 4.7], [5, 5.7], [6, 7.4]], s, set0 = function () { s = { k: .98, b: 1.52 }; }; set0();
    var res = function (p) { return p[1] - s.k * p[0] - s.b; }, sq = function () { return Q.reduce(function (a, p) { return a + res(p) * res(p); }, 0); }, sum = function () { return Q.reduce(function (a, p) { return a + res(p); }, 0); };
    var st = m.stage({
      label: 'Шесть точек, прямая и квадраты, построенные на промахах',
      h: function (w, f) { return 330 + (f - 15) * 3; },
      draw: function (g, w, H, f) {
        var o = { l: 40, r: w - 18, t: 20, b: H - 36 - (f - 15) * 2, x: [0, 7], y: [0, 9], f: f, xt: [1, 2, 3, 4, 5, 6].map(function (v) { return [v, v]; }), yt: [0, 3, 6, 9].map(function (v) { return [v, v]; }) }, a = axes(g, o), G = clip(g, o);
        Q.forEach(function (p) { var x = a.X(p[0]), y1 = a.Y(p[1]), y2 = a.Y(p[1] - res(p)), e = Math.abs(y2 - y1); L.add(G, [h('rect', { x: r1(x), y: r1(Math.min(y1, y2)), width: r1(e), height: r1(e), class: 'ar' }), h('rect', { x: r1(x), y: r1(Math.min(y1, y2)), width: r1(e), height: r1(e), class: 'lr w1' })]); });
        G.appendChild(ln(a.X(0), a.Y(s.b), a.X(7), a.Y(7 * s.k + s.b), 'l1 w3'));
        Q.forEach(function (p) { g.appendChild(dot(a.X(p[0]), a.Y(p[1]), 6, 'fi')); });
      }
    });
    function show() {
      st.draw(); var z = Math.abs(sum()) < .005 ? 0 : sum(); out.set('q', ru(sq(), 2)); out.set('s', (z > 0 ? '+' : '') + ru(z, 2)); out.bad('q', sq() > 2); m.say('Сумма квадратов ' + ru(sq(), 2));
    }
    var k = m.slider({ label: 'Наклон k', html: 'k <small>наклон</small>', min: 0, max: 2, step: .02, dec: 2, v: s.k, set: function (v) { s.k = v; show(); } });
    var b = m.slider({ label: 'Смещение b', html: 'b <small>смещение</small>', min: -1, max: 5, step: .02, dec: 2, v: s.b, set: function (v) { s.b = v; show(); } });
    var out = L.facts([['q', 'Сумма квадратов'], ['s', 'Сумма остатков']]);
    m.put(st.el, m.row('lm-2', k, b), out.el); show();
    m.task('best', function () { return sq() < 1.3; });
    m.task('zero', function () { return Math.abs(sum()) < .05 && sq() > 3; });
    return { reset: function () { set0(); k.set(s.k); b.set(s.b); show(); } };
  }
});
