/* Делитель и RC-цепи. v: div - делитель с нагрузкой (уроки 9.2, 12.1), charge - заряд и разряд конденсатора (13.13),
   pwm - ШИМ и прямоугольники через RC (9.2, 13.13), freq - частотная характеристика (9.2, 13.16). Числа считаются по формулам урока, без шагов по времени. */
LIVE.def('rc', function (m) {
  'use strict';
  var L = LIVE, h = L.h, ru = L.ru, si = L.si, tx = L.tx, ln = L.ln, pa = L.pa, add = L.add, P = m.p;
  function rect(x, y, w, ht, c, r) { return h('rect', { x: L.r1(x), y: L.r1(y), width: L.r1(Math.max(0, w)), height: L.r1(Math.max(0, ht)), rx: r || null, class: c }); }
  // ряды номиналов: у резисторов E24, у конденсаторов E6
  function row(E) {
    function snap(v) { var k = Math.pow(10, Math.floor(Math.log10(v) + 1e-9)), d = 9, b = v; E.concat(E[0] * 10).forEach(function (e) { var q = Math.abs(Math.log(v / (e * k))); if (q < d) { d = q; b = e * k; } }); return +b.toPrecision(3); }
    return { snap: snap, next: function (v, s) { for (var i = 1; i < 99; i++) { var x = snap(v * Math.pow(1.02, s * i)); if (s > 0 ? x > v * 1.001 : x < v * .999) return x; } return v; } };
  }
  var E24 = row([1, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2, 2.2, 2.4, 2.7, 3, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1]), E6 = row([1, 1.5, 2.2, 3.3, 4.7, 6.8]);
  function times(x) { var s = L.sig(x, x < 10 || x >= 100 ? 3 : 2); return 'в ' + s + ' раз' + (/,/.test(s) || /(^|[^1])[234]$/.test(s) ? 'а' : ''); }
  function short(v) { return si(v, '').trim(); }
  function knob(label, unit, a, b, v, E, set, html) { return m.slider({ label: label, html: html, unit: unit, min: a, max: b, log: true, v: v, text: true, exact: true, big: unit === 'Ом' || unit === 'Гц', fmt: short, snap: E ? E.snap : function (x) { return +x.toPrecision(2); }, next: E ? E.next : function (x, s) { var k = Math.pow(10, Math.floor(Math.log10(x) + 1e-9) - 1); return +(x + s * k).toPrecision(3); }, set: set }); }
  // подписи столбиком не ближе gap друг к другу: первая и последняя стоят на месте
  function apart(y, gap) { var i, n = y.length; for (i = 1; i < n - 1; i++) y[i] = Math.max(y[i], y[i - 1] + gap); for (i = n - 2; i > 0; i--) y[i] = Math.min(y[i], y[i + 1] - gap); return y; }
  return { div: div, charge: charge, pwm: pwm, freq: freq }[m.v]();

  /* ---------------------------------------------------------------- делитель с нагрузкой */
  function div() {
    var D = { U: P.u || 5, R1: P.r1 || 1000, R2: P.r2 || 1000, RL: P.rl || 500 }, s, on, c, tw = P.tw;
    function init() { s = { U: D.U, R1: D.R1, R2: D.R2, RL: D.RL }; on = false; }
    function calc() {
      var p = on ? s.R2 * s.RL / (s.R2 + s.RL) : s.R2; c = { p: p, u0: s.U * s.R2 / (s.R1 + s.R2), u: s.U * p / (s.R1 + p), ro: s.R1 * s.R2 / (s.R1 + s.R2), i: s.U / (s.R1 + p) }; c.e = c.u / c.u0 - 1;
    }
    init(); calc();
    var st = m.stage({ label: 'Делитель напряжения и нагрузка', h: 240, draw: draw });
    function draw(g, w, H, f) {
      var nar = w < 560, yT = 28, yB = H - 30, K = yB - yT, ym = (yT + yB) / 2, x0 = 14, bw = 24, Y = function (u) { return yB - K * u / s.U; }, xr = nar ? 162 : Math.round(w * .47), xl = nar ? w - 82 : Math.round(w * .8);
      // напряжение как высота лестницы
      add(g, [rect(x0, Y(s.U), bw, Y(c.u) - Y(s.U), 'a2'), rect(x0, Y(c.u), bw, yB - Y(c.u), 'a1'), h('rect', { x: x0, y: yT, width: bw, height: K, class: 'ax2' }), ln(x0, Y(c.u), x0 + bw, Y(c.u), 'l1 w3')]);
      var was = on && Math.abs(c.e) > .004, y = apart([yT, was ? Y(c.u0) : yT, Y(c.u), yB], f + 6), X = x0 + bw + 14;
      if (was) add(g, [ln(x0, Y(c.u0), x0 + bw, Y(c.u0), 'lu da'), pa('M' + (x0 + bw) + ' ' + L.r1(Y(c.u0)) + 'l9 ' + L.r1(y[1] - Y(c.u0)), 'lu w1'), tx(X, y[1] + f * .35, 'было ' + V(c.u0), 0, 'mu')]);
      add(g, [tx(X, yT + f * .35 - (c.u / s.U > .9 ? 4 : 0), nar ? 'вход ' + V(s.U) : V(s.U) + ' на входе', 0, 'mu'), tx(X, yB + f * .35, '0 В', 0, 'mu'), pa('M' + (x0 + bw) + ' ' + L.r1(Y(c.u)) + 'l9 ' + L.r1(y[2] - Y(c.u)), 'l1 w1'), tx(X, y[2] + f * .4, V(c.u), 0, 'lg')]);
      // схема
      function res(x, a, b, c1, name, val) { var q = (a + b) / 2; add(g, [ln(x, a, x, q - 23, 'li'), ln(x, q + 23, x, b, 'li'), rect(x - 9, q - 23, 18, 46, 'fc'), h('rect', { x: x - 9, y: q - 23, width: 18, height: 46, class: c1 }), tx(x + 16, q - 3, name, 0, 'hd'), tx(x + 16, q + f, val, 0, 'mu')]); }
      add(g, [ln(xr - (nar ? 16 : 34), yT, xr, yT, 'li'), h('circle', { cx: xr - (nar ? 20 : 38), cy: yT, r: 4, class: 'fc li' }), nar ? null : tx(xr - 48, yT + f * .35, 'вход', 'e', 'mu'), ln(xr, yB, xl, yB, 'li'), pa('M' + (xr - 13) + ' ' + yB + 'h26M' + (xr - 8) + ' ' + (yB + 6) + 'h16M' + (xr - 3) + ' ' + (yB + 12) + 'h6', 'li')]);
      res(xr, yT, ym, 'l2', 'R1', si(s.R1, 'Ом')); res(xr, ym, yB, 'l1', 'R2', si(s.R2, 'Ом'));
      var yl = (ym + yB) / 2; add(g, [ln(xr, ym, on ? xl : xl - 30, ym, 'li'), h('circle', { cx: xr, cy: ym, r: 4, class: 'fi' })]);
      if (!on) add(g, [ln(xl - 30, ym, xl - 6, ym - 15, 'li'), h('circle', { cx: xl - 30, cy: ym, r: 3.5, class: 'fc li' }), h('circle', { cx: xl, cy: ym, r: 3.5, class: 'fc li' })]);
      res(xl, ym + (on ? 0 : 3.5), yB, on ? 'l4' : 'lu', nar ? 'Rн' : 'Нагрузка', si(s.RL, 'Ом'));
      if (!nar) {
        add(g, [tx((xr + xl) / 2 - (on ? 0 : 14), ym - 12, 'Uвых = ' + V(c.u), 'm', 'hd halo')]);
        var A = function (x, y, i, k) { add(g, [pa('M' + (x - 22) + ' ' + (y - 13) + 'v26m-5 -7l5 7l5 -7', k), tx(x - 34, y + f * .35, si(i, 'А'), 'e', 'mu halo')]); };
        A(xr, (yT + ym) / 2, c.i, 'l2 w1'); A(xr, yl, c.u / s.R2, 'l1 w1'); if (on) A(xl, yl, c.u / s.RL, 'l4 w1');
      }
    }
    function V(u) { return ru(u, u < .1 ? 3 : 2) + '\u00a0В'; }
    var ku = m.slider({ label: 'Напряжение на входе', unit: 'В', min: 1, max: 24, step: .1, exact: true, v: s.U, dec: 2, set: function (v) { s.U = v; up(); } });
    var k1 = knob('R1, верхний', 'Ом', 100, 1e6, s.R1, E24, function (v) { s.R1 = v; up(); }), k2 = knob('R2, нижний', 'Ом', 100, 1e6, s.R2, E24, function (v) { s.R2 = v; up(); }), kl = knob('Сопротивление нагрузки', 'Ом', 100, 1e8, s.RL, E24, function (v) { s.RL = v; up(); });
    var fl = m.flip({ label: 'Нагрузка подключена', v: on, set: function (v) { on = v; up(); } });
    var fc = L.facts([['u0', 'Без нагрузки'], ['u', 'С нагрузкой'], ['e', 'Просадка'], ['p', 'R2 вместе с нагрузкой'], ['ro', tw ? 'Внутреннее сопротивление' : 'Выходное сопротивление'], ['i', 'Ток из источника'], ['f', tw ? 'Одним действием' : 'По формуле урока', 'lm-all lm-cd']], 'lm-n3');
    m.put(st.el, m.row('lm-2', k1, k2, fl, kl), m.row('lm-2', ku), fc.el);
    function up() {
      calc(); kl.show(on);
      fc.set('u0', V(c.u0)); fc.set('u', on ? V(c.u) : '–'); fc.set('e', on ? (Math.abs(c.e) < 5e-5 ? '0' : ru(c.e * 100, Math.abs(c.e) < .02 ? 2 : 0)) + '\u00a0%' : '–'); fc.bad('e', on && c.e < -.01);
      fc.set('p', on ? si(c.p, 'Ом') : si(s.R2, 'Ом')); fc.set('ro', si(c.ro, 'Ом')); fc.set('i', si(c.i, 'А'));
      var k = Math.max(s.R1, c.p) >= 1e6 ? 1e6 : Math.max(s.R1, c.p) >= 1000 ? 1000 : 1, q = function (r) { return L.sig(r / k, 3); };
      if (tw) { k = Math.max(c.ro, on ? s.RL : 0) >= 1000 ? 1000 : 1; fc.set('f', on ? 'U = ' + ru(c.u0, 2) + ' × ' + q(s.RL) + ' / (' + q(s.RL) + ' + ' + q(c.ro) + ') = ' + V(c.u) : 'подключите нагрузку'); }
      else fc.set('f', 'Uвых = ' + ru(s.U, 2) + ' × ' + q(c.p) + ' / (' + q(s.R1) + ' + ' + q(c.p) + ') = ' + V(c.u));
      st.draw();
    }
    m.task('bat', function () { return Math.abs(s.U - 12.6) < .01 && !on && c.u0 >= 2.5 && c.u0 <= 2.6 && c.i < 3e-4; });
    m.task('pct', function () { return on && s.R1 === 1e4 && s.R2 === 1e4 && c.e >= -.0101 && c.e < -.0085; });
    m.task('volt', function () { return on && s.R1 === 1e6 && s.R2 === 1e6 && L.near(s.RL, 1e7, .02); });
    m.task('half', function () { return on && Math.abs(c.e + .5) < .012; });
    m.task('ten', function () { return on && L.near(s.RL / c.ro, 10, .05); });
    up();
    return { reset: function () { init(); ku.set(s.U); k1.set(s.R1); k2.set(s.R2); kl.set(s.RL); fl.set(on); up(); }, wake: function (first) { if (first) { on = true; fl.set(true); } up(); } };
  }

  /* ---------------------------------------------------------------- заряд и разряд */
  function charge() {
    var E = P.u || 5, R0 = P.r || 1e4, C0 = P.c || 1e-5, R, C, up_, u0, t, T, old, TW, run = false;
    // длина оси: шесть тау, округлённые так, чтобы сетка легла на круглые числа
    var AX = [[1, 5], [1.5, 3], [2, 4], [3, 6], [4, 4], [5, 5], [6, 6], [8, 4], [10, 5]], parts;
    function axis(q) { var k = Math.pow(10, Math.floor(Math.log10(q) + 1e-9)), i = 0; while (q / k > AX[i][0] * 1.0001) i++; T = AX[i][0] * k; parts = AX[i][1]; }
    function init() { R = R0; C = C0; up_ = true; u0 = 0; axis(R * C * 6); t = 0; old = null; }
    init();
    function u(x) { var e = Math.exp(-x / (R * C)); return up_ ? E - (E - u0) * e : u0 * e; }
    var st = m.stage({ label: 'Напряжение на конденсаторе после переключения ключа', h: function (w) { return w < 560 ? 270 : 290; }, draw: draw });
    function draw(g, w, H, f) {
      var xa = 48, xb = w - 16, yt = f + 24, yb = H - f - 26, X = function (x) { return xa + (xb - xa) * x / T; }, Y = function (v) { return yb - (yb - yt) * v / E; }, tau = R * C, i, n = parts, un = T >= 1 ? [1, 'с'] : T >= 1e-3 ? [1e3, 'мс'] : [1e6, 'мкс'], last = ru(T * un[0], 1) + ' ' + un[1];
      add(g, [ln(xa, yb, xb, yb, 'ax2'), ln(xa, yt, xa, yb, 'ax2'), ln(xa, yt, xb, yt, 'ax'), tx(xa - 8, yt + f * .35, ru(E, 1) + ' В', 'e', 'mu'), tx(xa - 8, yb + f * .35, '0', 'e', 'mu')]);
      for (i = 1; i <= n; i++) { var xi = X(T * i / n); add(g, [ln(xi, yt, xi, yb, 'ax'), i === n || xb - xi > (last.length + 3) * f * .6 ? tx(xi, yb + f + 6, i === n ? last : ru(T * i / n * un[0], 2), i === n ? 'e' : 'm', 'mu') : null]); }
      function curve(f0, to) { var d = [], k, N = 140; for (k = 0; k <= N; k++) d.push([X(to * k / N), Y(f0(to * k / N))]); return L.poly(d); }
      if (old) g.appendChild(pa(curve(old.f, Math.min(T, old.t)), 'lu da w1'));
      var full = m.wait ? tau : t;
      if (full > 0) g.appendChild(pa(curve(u, full), 'l1'));
      var u1 = u(tau), way = up_ ? E - u0 : u0;      // way: сколько вольт предстоит пройти
      if (tau < T * .97 && way > .03 * E) {
        var ys = Y(u1), right = X(tau) + 150 < xb;
        add(g, [ln(X(tau), yb, X(tau), ys, 'l2 da w1'), ln(xa, ys, X(tau), ys, 'l2 da w1'), h('circle', { cx: L.r1(X(tau)), cy: L.r1(ys), r: 5, class: 'f2' })]);
        if (right) add(g, [tx(X(tau) + 11, up_ ? ys + f * 1.1 : ys - f * 1.65, 'τ = ' + si(tau, 'с') + ', ' + ru(u1, 2) + ' В', 0, 'hd halo'), tx(X(tau) + 11, up_ ? ys + f * 2.35 : ys - f * .4, 'пройдено 63 % пути', 0, 'mu halo')]);
        if (way > E * (up_ ? .5 : .75)) for (i = 2; i < 6; i++) if (tau * i < T * .985 && X(tau) - xa > 26 && !m.wait) add(g, [h('circle', { cx: L.r1(X(tau * i)), cy: L.r1(Y(u(tau * i))), r: 3.5, class: 'f2' }), tx(X(tau * i) + (up_ ? 4 : 0), Y(u(tau * i)) + (up_ ? f + 7 : -11), i + 'τ', 'm', 'mu halo')]);
      }
      if (!m.wait) {
        add(g, [h('circle', { cx: L.r1(X(t)), cy: L.r1(Y(u(t))), r: 7, class: 'f1' })]);
        if (u0 > .02 && t > 0) g.appendChild(h('circle', { cx: xa, cy: L.r1(Y(u0)), r: 5, class: 'f1' }));
      }
      g.appendChild(tx(xa, f + 5, up_ ? 'Заряд: ключ на источнике' : 'Разряд: ключ на земле', 0, 'hd'));
    }
    var lp = m.loop(function (dt) { t += dt * T / 3.2; if (t >= T) { t = T; run = false; lp.play(false); } up(); });
    function go() { t = 0; if (m.calm) { t = T; up(); } else { run = true; lp.play(true); } }
    var key = L.btn('', function () { var v = u(t); old = { f: (function (a, b, k, z) { return function (x) { var e = Math.exp(-x / z); return a ? E - (E - b) * e : b * e; }; })(up_, u0, 0, R * C), t: t }; mid = t > R * C * .15 && t < R * C * 3.5; u0 = v; up_ = !up_; go(); up(); m.changed(); }, 'lm-main'), mid = false;
    var again = L.btn('Повторить с нуля', function () { u0 = up_ ? 0 : E; old = null; go(); up(); });
    function resc() { var q = R * C; if (5 * q > 1.7 * T || 5 * q < T / 21) axis(q * 6); t = Math.min(t, T); old = null; }
    var ts = m.slider({ label: 'Время после щелчка', min: 0, max: 1, step: .001, exact: true, v: 0, text: true, fmt: function (v) { return si(v * T, 'с'); }, parse: function (x) { return L.read(x, 'с') / T; }, set: function (v) { run = false; lp.play(false); t = v * T; up(); } });
    var kr = knob('Резистор R', 'Ом', 100, 1e6, R, E24, function (v) { R = v; resc(); up(); }), kc = knob('Конденсатор C', 'Ф', 1e-9, 1e-3, C, E6, function (v) { C = v; resc(); up(); });
    var fc = L.facts([['tau', 'τ = R × C'], ['u', 'Напряжение сейчас'], ['i', 'Ток сейчас'], ['p', 'Пройдено пути'], ['f', 'По формуле урока', 'lm-all lm-cd']]);
    m.put(st.el, m.row('lm-1', h('div', { class: 'lm-bs' }, key, again)), m.row('lm-1', ts), m.row('lm-2', kr, kc), fc.el);
    function up() {
      var q = R * C, v = u(t), e = ru(t / q, 2); key.textContent = up_ ? 'Ключ на землю: разряд' : 'Ключ на источник: заряд'; ts.set(t / T);
      fc.set('tau', si(q, 'с')); fc.set('u', ru(v, 2) + ' В'); fc.set('i', (up_ ? '' : v > .005 ? '−' : '') + si(Math.abs(up_ ? E - v : v) / R, 'А', 2)); fc.set('p', ru((1 - Math.exp(-t / q)) * 100, t / q > 3 ? 1 : 0) + ' %');
      fc.set('f', up_ ? u0 < .005 ? 'u = ' + ru(E, 2) + ' × (1 − e^(−' + e + ')) = ' + ru(v, 2) + ' В' : 'u = ' + ru(E, 2) + ' − (' + ru(E, 2) + ' − ' + ru(u0, 2) + ') × e^(−' + e + ') = ' + ru(v, 2) + ' В' : 'u = ' + ru(u0, 2) + ' × e^(−' + e + ') = ' + ru(v, 2) + ' В');
      st.draw(); if (!run) m.changed();
    }
    m.task('jump', function () { return mid; });
    m.task('p95', function () { return !run && up_ && u0 < .01 && Math.abs(u(t) / E - .95) < .004; });
    m.task('ten', function () { return L.near(R * C, .01, .02); });
    // свои задания урока: p.at = {"имя": [1, вольты]} - остановиться на нужном напряжении. 1 - заряд с нуля, 0 - разряд с полного
    Object.keys(P.at || {}).forEach(function (k) { var q = P.at[k]; m.task(k, function () { return !run && up_ === !!q[0] && Math.abs(u0 - (up_ ? 0 : E)) < .01 * E && Math.abs(u(t) - q[1]) < .004 * E; }); });
    up();
    return { reset: function () { lp.play(false); run = false; init(); mid = false; kr.set(R); kc.set(C); up(); }, wake: function (first) { if (first) go(); else if (!t) { t = T; } up(); } };
  }

  /* ---------------------------------------------------------------- ШИМ через RC */
  function pwm() {
    var U = P.u || 3.3, D = { f: P.f || 1e4, d: P.d || .4, R: P.r || 1000, C: P.c || 1e-6 }, s, c, TA;
    function init() { s = { f: D.f, d: D.d, R: D.R, C: D.C }; TA = 0; }
    // установившийся режим: в конце импульса b, в конце паузы a
    function calc() {
      var T = 1 / s.f, q = s.R * s.C, e1 = Math.exp(-s.d * T / q), e2 = Math.exp(-(1 - s.d) * T / q), b = s.d <= 0 ? 0 : s.d >= 1 ? U : U * (1 - e1) / (1 - e1 * e2);
      c = { T: T, q: q, a: s.d >= 1 ? U : b * e2, b: b, av: U * s.d, fc: 1 / (2 * Math.PI * q) }; c.r = c.b - c.a;
      var want = L.nice(Math.max(6 * q, 4 * T)); if (!TA || want > TA * 1.01 || want < TA / 5.1) TA = want;
    }
    init(); calc();
    // напряжение на выходе через время t после включения ШИМ, с нуля
    function out(t) {
      var T = c.T, n = Math.floor(t / T + 1e-9), x = t - n * T, on = s.d * T, st = c.a * (1 - Math.exp(-n * T / c.q));     // начало периода n
      if (x <= on) return U - (U - st) * Math.exp(-x / c.q); var v = U - (U - st) * Math.exp(-on / c.q); return v * Math.exp(-(x - on) / c.q);
    }
    var st = m.stage({ label: 'Напряжение после фильтра: сразу после включения и крупно, когда всё установилось', h: function (w) { return w < 700 ? 430 : 262; }, draw: draw });
    function draw(g, w, H, f) {
      var nar = w < 700, A = nar ? [44, w - 12, f + 26, 176] : [44, Math.round(w * .5) - 16, f + 26, H - f - 22], B = nar ? [44, w - 12, 176 + 2 * f + 42, H - f - 20] : [Math.round(w * .5) + 38, w - 14, f + 26, H - f - 22], i, x;
      function axes(b, t1, t2, tt) { add(g, [ln(b[0], b[3], b[1], b[3], 'ax2'), ln(b[0], b[2], b[0], b[3], 'ax2'), tx(b[0], b[2] - f * .85, tt, 0, 'hd'), tx(b[1], b[3] + f + 5, t2, 'e', 'mu'), t1 ? tx(b[0], b[3] + f + 5, t1, 0, 'mu') : null]); }
      // первые миллисекунды
      var X = function (t) { return A[0] + (A[1] - A[0]) * t / TA; }, Y = function (v) { return A[3] - (A[3] - A[2]) * v / U; };
      axes(A, '0', si(TA, 'с'), P.sq ? 'Подали импульсы' : 'Включили ШИМ'); add(g, [ln(A[0], Y(U), A[1], Y(U), 'ax'), tx(A[0] - 7, Y(U) + f * .35, ru(U, 1), 'e', 'mu'), tx(A[0] - 7, A[3] + f * .1, '0 В', 'e', 'mu')]);
      var px = (A[1] - A[0]) * c.T / TA, d = [], lo = [], N = Math.round(A[1] - A[0]);
      if (px > 5) {
        for (i = 0; i * c.T < TA; i++) g.appendChild(rect(X(i * c.T), A[2], Math.min(A[1], X((i + s.d) * c.T)) - X(i * c.T), A[3] - A[2], 'a1'));
        if (!m.wait) { for (i = 0; i <= N * 2; i++) d.push([A[0] + i / 2, Y(out(TA * i / N / 2))]); g.appendChild(pa(L.poly(d), 'l2')); }
      } else if (!m.wait) {      // периодов больше, чем точек: показываем полосу от нижнего края ряби до верхнего
        for (i = 0; i <= N; i++) { var n = Math.floor(TA * i / N / c.T), k = 1 - Math.exp(-n * c.T / c.q), s0 = c.a * k, s1 = U - (U - s0) * Math.exp(-s.d * c.T / c.q); d.push([A[0] + i, Y(s1)]); lo.unshift([A[0] + i, Y(s0)]); }
        add(g, [h('path', { d: L.poly(d.concat(lo)) + 'Z', class: 'f2 l2' })]);
      }
      if (!m.wait) add(g, [ln(A[0], Y(c.av), A[1], Y(c.av), 'li da w1')]);
      if (!m.wait) {
        var yl = Y(c.av) + (s.d > .45 ? f * 1.6 : -f * .7), free = true;
        if (5 * c.q < TA * .93) { x = X(5 * c.q); i = x > A[1] - 90; free = x + (i ? 0 : 88) < A[1] - f * 4.4; add(g, [ln(x, A[2] + 4, x, A[3], 'lu da w1'), tx(x + (i ? -6 : 6), yl, '5τ = ' + si(5 * c.q, 'с'), i ? 'e' : 0, 'halo')]); }
        if (free && s.d > .02 && s.d < .98) g.appendChild(tx(A[1], yl, 'среднее', 'e', 'halo'));
      }
      // три периода крупно
      var big = c.r > U * .22, mid = big ? U / 2 : (c.a + c.b) / 2, hf = big ? U / 2 : c.r > U * 1e-5 ? L.nice(c.r * .62) : U * .01, X2 = function (t) { return B[0] + (B[1] - B[0]) * t / (3 * c.T); }, Y2 = function (v) { return (B[2] + B[3]) / 2 - (B[3] - B[2]) / 2 * (v - mid) / hf; };
      axes(B, '0', si(3 * c.T, 'с'), big || m.wait ? 'Всё установилось' : 'Крупнее ' + times(U / 2 / hf));
      for (i = 0; i < 3; i++) g.appendChild(rect(X2(i * c.T), B[2], (B[1] - B[0]) / 3 * s.d, B[3] - B[2], 'a1'));
      if (m.wait) { add(g, tx((B[0] + B[1]) / 2, (B[2] + B[3]) / 2, 'закрашено: на выводе ' + ru(U, 1) + ' В', 'm', 'halo mu')); return; }
      d = []; for (i = 0; i <= 300; i++) { var t = i / 100, z = t % 1, v = z < s.d ? U - (U - c.a) * Math.exp(-z * c.T / c.q) : c.b * Math.exp(-(z - s.d) * c.T / c.q); if (i === 300) v = c.a; d.push([X2(t * c.T), Y2(v)]); }
      add(g, [pa(L.poly(d), 'l2')]);
      if (big) add(g, [tx(B[0] - 7, Y2(U) + f * .35, ru(U, 1), 'e', 'mu'), tx(B[0] - 7, B[3] + f * .1, '0 В', 'e', 'mu')]);
      if (c.r > U * 1e-5) { x = B[1] - 8; add(g, [ln(X2((2 + s.d) * c.T), Y2(c.b), x + 5, Y2(c.b), 'lu w1'), ln(X2(0), Y2(c.a), x + 5, Y2(c.a), 'lu w1'), pa('M' + x + ' ' + L.r1(Y2(c.b)) + 'V' + L.r1(Y2(c.a)), 'li'), tx(B[1], B[2] - f * .85, (P.sq ? 'размах ' : 'рябь ') + si(c.r, 'В', 2), 'e', 'hd')]); }
    }
    var kf = knob(P.sq ? 'Частота импульсов' : 'Частота ШИМ', 'Гц', 10, 1e6, s.f, null, function (v) { s.f = v; up(); }), kd = m.slider({ label: 'Заполнение', unit: '%', min: 0, max: 100, step: 1, exact: true, dec: 1, v: s.d * 100, set: function (v) { s.d = v / 100; up(); } });
    var kr = knob('Резистор R', 'Ом', 100, 1e6, s.R, E24, function (v) { s.R = v; up(); }), kc = knob('Конденсатор C', 'Ф', 1e-10, 1e-3, s.C, E6, function (v) { s.C = v; up(); });
    var fc = L.facts([['av', 'В среднем'], ['r', P.sq ? 'Размах' : 'Рябь, размах'], ['t', 'Установка, 5τ'], ['q', 'τ = R × C'], P.sq ? ['T', 'Период'] : ['fc', 'Срез фильтра']]);
    m.put(st.el, m.row('lm-2', kf, kd, kr, kc), fc.el);
    function up() {
      calc(); fc.set('av', ru(c.av, 2) + ' В'); fc.set('r', c.r < 1e-6 ? '0' : si(c.r, 'В', 2)); fc.set('t', si(5 * c.q, 'с')); fc.set('q', si(c.q, 'с')); if (P.sq) fc.set('T', si(c.T, 'с')); else fc.set('fc', si(c.fc, 'Гц'));
      st.draw();
    }
    m.task('quiet', function () { return c.r < .01 && s.d > .02 && s.d < .98 && L.near(s.f, D.f, .01); });
    m.task('both', function () { return c.r < .01 && 5 * c.q <= .01 && s.d > .02 && s.d < .98; });
    m.task('one', function () { return Math.abs(c.av - 1) < .015; });
    m.task('flat', function () { return s.d === .5 && c.r < .05; });
    m.task('saw', function () { return s.d === .5 && c.q * s.f > .15 && c.q * s.f < 3 && !L.near(c.q, D.R * D.C, .01); });
    m.task('same', function () { return s.d === .5 && c.q * s.f < .031; });
    up();
    return { reset: function () { init(); kf.set(s.f); kd.set(s.d * 100); kr.set(s.R); kc.set(s.C); up(); }, wake: up };
  }

  /* ---------------------------------------------------------------- частота и фильтр */
  function freq() {
    var D = { f: P.f || 100, R: P.r || 1000, C: P.c || 1e-6 }, s, c, hpf = 0, db = P.db;
    function init() { s = { f: D.f, R: D.R, C: D.C }; hpf = 0; }
    function H_(x) { return (hpf ? x : 1) / Math.sqrt(1 + x * x); }           // x = f / fc
    function calc() { var fc = 1 / (2 * Math.PI * s.R * s.C), x = s.f / fc; c = { fc: fc, k: H_(x), ph: hpf ? 90 - Math.atan(x) * 180 / Math.PI : -Math.atan(x) * 180 / Math.PI }; c.db = 20 * Math.log10(c.k); }
    init(); calc();
    var F0 = 0, F1 = 6, LOW = -80;
    var st = m.stage({ label: 'Синус на входе и на выходе фильтра и график: сколько остаётся на каждой частоте', h: function (w) { return (w < 560 ? 420 : 384) + (db ? 84 : 0); }, draw: draw });
    function draw(g, w, H, f) {
      var nar = w < 560, xa = db ? 50 : 64, xb = w - 16, y0 = f + 22, h0 = db ? 78 : 94, i, d = [], e = [], N = 200, X = function (t) { return xa + (xb - xa) * t; };
      // два синуса: вход и выход
      var my = y0 + h0 / 2, am = h0 / 2 - 3; add(g, [ln(xa, my, xb, my, 'ax2')]);
      for (i = 0; i <= N; i++) { var t = i / N * 2.5 * 2 * Math.PI; d.push([X(i / N), my - am * Math.sin(t)]); e.push([X(i / N), my - am * c.k * Math.sin(t + c.ph * Math.PI / 180)]); }
      g.appendChild(pa(L.poly(d), 'l1')); if (!m.wait) g.appendChild(pa(L.poly(e), 'l2'));
      var lx = xa; [['вход', 'l1'], ['выход', 'l2']].forEach(function (q, j) { if (j && m.wait) return; add(g, [ln(lx, f * .72 + 4, lx + 22, f * .72 + 4, q[1]), tx(lx + 28, f + 4, q[0], 0, 'hd')]); lx += 28 + q[0].length * f * .62 + 18; });
      g.appendChild(tx(xb, f + 4, w < 420 ? si(2.5 / s.f, 'с') : 'на экране ' + si(2.5 / s.f, 'с'), 'e', 'mu'));
      // график: сколько осталось, а в уроке про Боде под ним ещё и сдвиг
      var ya = y0 + h0 + f + 32, yz = H - f - 22, yb = db ? yz - 84 - f - 22 : yz, FX = function (v) { return xa + (xb - xa) * (Math.log10(v) - F0) / (F1 - F0); }, FY = function (b) { return ya + (yb - ya) * b / LOW; }, PY = function (p) { return yz - 84 + 84 * (hpf ? 90 - p : -p) / 90; };
      add(g, [tx(xa, ya - f * .8, db ? 'Усиление, дБ' : 'Сколько осталось от сигнала', 0, 'hd'), db ? tx(xa, yz - 84 - f * .7, 'Сдвиг фазы', 0, 'hd') : null]);
      ['100 %', '10 %', '1 %', '0,1 %', '0,01 %'].forEach(function (q, j) { add(g, [ln(xa, FY(-20 * j), xb, FY(-20 * j), j === 4 ? 'ax2' : 'ax'), tx(xa - 7, FY(-20 * j) + f * .35, db ? j ? '−' + 20 * j : '0' : q, 'e', 'mu')]); });
      if (db) [0, 45, 90].forEach(function (q, j) { var y = yz - 84 + q * 84 / 90; add(g, [ln(xa, y, xb, y, j === 2 ? 'ax2' : 'ax'), tx(xa - 7, y + f * .35, (hpf ? 90 - q : q ? '−' + q : '0') + '°', 'e', 'mu')]); });
      ['1 Гц', '10', '100', '1 к', '10 к', '100 к', '1 МГц'].forEach(function (q, j) { var x = FX(Math.pow(10, j)); add(g, [ln(x, ya, x, yb, 'ax'), db ? ln(x, yz - 84, x, yz, 'ax') : null, nar && j % 2 ? null : tx(x, yz + f + 6, q, j ? j === 6 ? 'e' : 'm' : 0, 'mu')]); });
      if (m.wait) return;
      d = []; e = []; for (i = 0; i <= N; i++) { var v = Math.pow(10, F0 + (F1 - F0) * i / N), b = 20 * Math.log10(H_(v / c.fc)); if (b >= LOW) d.push([FX(v), FY(b)]); e.push([FX(v), PY((hpf ? 90 : 0) - Math.atan(v / c.fc) * 180 / Math.PI)]); }
      g.appendChild(pa(L.poly(d), 'l2')); if (db) g.appendChild(pa(L.poly(e), 'l2'));
      if (c.fc > 1 && c.fc < 1e6) { var xf = FX(c.fc), rt = xf < xa + (xb - xa) * .6, ct = 'срез ' + si(c.fc, 'Гц'), cw = ct.length * f * .6; add(g, [ln(xf, ya, xf, yb, 'li da w1'), db ? ln(xf, yz - 84, xf, yz, 'li da w1') : null, h('circle', { cx: L.r1(xf), cy: L.r1(FY(-3)), r: 4, class: 'fi' })]); }
      // подпись точки: под плоской частью кривой, на склоне - с пустой стороны
      function mark(x, y, top, bot, up, t) {
        var yc = y, tw = t.length * f * .64 + 18, hi = y - top < f * 1.7, lf = hi ? up ? x + tw > xb : x - tw > xa : x + tw > xb, dy = hi ? f * 1.7 : top > ya && bot - y < f * 1.7 ? -f * .7 : up ? lf ? -f * .5 : f * 1.2 : lf ? f * 1.3 : -f * .4;
        y = Math.min(y + dy, bot - 5); add(g, [h('circle', { cx: L.r1(x), cy: L.r1(yc), r: 7, class: 'f2' }), tx(x + (lf ? -12 : 12), y, t, lf ? 'e' : 0, 'lg halo')]);
        return [lf ? x - tw : x, y - f * 1.2, lf ? x : x + tw, y + f * .3];      // место, занятое подписью
      }
      var busy = c.db >= LOW ? mark(FX(s.f), FY(c.db), ya, yb, hpf, db ? dbs() : part()) : [0, 0, 0, 0];
      if (ct) { var cx = rt ? xf + 8 : xf - 8 - cw, cy = [yb - 10, yb - 10 - f * 1.6, yb - 10 - f * 3.2, ya + f * 1.2].filter(function (y) { return cx > busy[2] || cx + cw < busy[0] || y - f > busy[3] || y + f * .3 < busy[1]; })[0]; g.appendChild(tx(rt ? cx : xf - 8, cy, ct, rt ? 0 : 'e', 'hd halo')); }
      if (db) mark(FX(s.f), PY(c.ph), yz - 84, yz, 0, ru(c.ph, Math.abs(c.ph) > 89 ? 1 : 0) + '°');
    }
    function dbs() { return ru(c.db, 1) + ' дБ'; }
    function part() { return ru(c.k * 100, c.k < .1 ? 2 : c.k > .995 ? 1 : 0) + ' %'; }
    var kf = knob('Частота сигнала', 'Гц', 1, 1e6, s.f, null, function (v) { s.f = v; up(); }), kr = knob('Резистор R', 'Ом', 100, 1e6, s.R, E24, function (v) { s.R = v; up(); }), kc = knob('Конденсатор C', 'Ф', 1e-11, 1e-4, s.C, E6, function (v) { s.C = v; up(); });
    var sw = P.hp && m.pick({ label: 'С чего снимаем напряжение', v: hpf, list: [[0, ['с конденсатора', h('small', {}, 'нижние частоты')]], [1, ['с резистора', h('small', {}, 'верхние частоты')]]], set: function (v) { hpf = v; up(); } });
    var fc = L.facts([['fc', 'Частота среза'], ['u', 'Вход и выход'], ['k', 'Осталось'], ['x', 'Ослабление'], ['d', 'В децибелах'], ['p', 'Сдвиг фазы']], 'lm-n3');
    m.put(st.el, m.row('lm-1', kf), m.row('lm-2', kr, kc, sw), fc.el);
    function up() {
      calc(); fc.set('fc', si(c.fc, 'Гц')); fc.set('u', P.mv ? '1000 мВ<small>' + L.sig(c.k * 1000, 3) + ' мВ на выходе</small>' : '1 В<small>' + si(c.k, 'В') + ' на выходе</small>'); fc.set('k', part()); fc.set('x', c.k > .995 ? 'почти нет' : times(1 / c.k)); fc.set('d', dbs()); fc.set('p', ru(c.ph, 1) + '°');
      st.draw();
    }
    var base = function () { return L.near(s.R, D.R, .001) && L.near(s.C, D.C, .001); };
    m.task('cut', function () { return !hpf && c.k > .7 && c.k < .714; });
    m.task('noise', function () { return base() && L.near(s.f, 5000, .01); });
    m.task('fit', function () { return !hpf && 1 / Math.sqrt(1 + Math.pow(10 / c.fc, 2)) >= .95 && 1 / Math.sqrt(1 + Math.pow(1000 / c.fc, 2)) <= .05; });
    m.task('dec', function () { return !hpf && Math.abs(c.db + 40) < .5; });
    m.task('high', function () { return hpf && Math.abs(c.db + 20) < .5; });
    up();
    return { reset: function () { init(); kf.set(s.f); kr.set(s.R); kc.set(s.C); if (sw) sw.set(hpf); up(); }, wake: up };
  }
});
