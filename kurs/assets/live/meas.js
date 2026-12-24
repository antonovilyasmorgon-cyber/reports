/* Измерительные приборы, модуль 11. v: psu - лабораторный блок питания, режимы CV и CC (урок 11.2),
   dmm - мультиметр и цепь из резистора и светодиода (11.1), scope - осциллограф: клетки, развёртка, синхронизация (11.5).
   Числа те же, что в уроках. Напряжения в цепи считаются по закону Ома, светодиод - по его кривой, прибор включён в расчёт как деталь. */
LIVE.def('meas', function (m) {
  'use strict';
  var L = LIVE, h = L.h, ru = L.ru, si = L.si, tx = L.tx, ln = L.ln, pa = L.pa, add = L.add, P = m.p, NB = '\u00a0';
  function rect(x, y, w, ht, c, r) { return h('rect', { x: L.r1(x), y: L.r1(y), width: L.r1(Math.max(0, w)), height: L.r1(Math.max(0, ht)), rx: r || null, class: c }); }
  function dot(x, y, r, c) { return h('circle', { cx: L.r1(x), cy: L.r1(y), r: r, class: c }); }
  // цифры на экране прибора: крупные, как на самом приборе, с точкой
  function digits(x, y, t, px, a) { return h('text', { x: L.r1(x), y: L.r1(y), 'text-anchor': a || 'end', class: 'mo', style: 'font-size:' + px / 16 + 'rem;font-weight:700' }, t); }
  return { psu: psu, dmm: dmm, scope: scope }[m.v]();

  /* ---------------------------------------------------------------- лабораторный блок питания */
  function psu() {
    var D = { U: P.u || 5, I: P.i || .1, R: P.r || 10 }, s, c, AU, AI, lo, hi;
    var E24 = [1, 1.1, 1.2, 1.3, 1.5, 1.6, 1.8, 2, 2.2, 2.4, 2.7, 3, 3.3, 3.6, 3.9, 4.3, 4.7, 5.1, 5.6, 6.2, 6.8, 7.5, 8.2, 9.1];
    function snap(v) { var k = Math.pow(10, Math.floor(Math.log10(v) + 1e-9)), d = 9, b = v; E24.concat(10).forEach(function (e) { var q = Math.abs(Math.log(v / (e * k))); if (q < d) { d = q; b = e * k; } }); return +b.toPrecision(3); }
    function next(v, d) { for (var i = 1; i < 99; i++) { var x = snap(v * Math.pow(1.02, d * i)); if (d > 0 ? x > v * 1.001 : x < v * .999) return x; } return v; }
    function init() { s = { U: D.U, I: D.I, R: D.R, load: 'r' }; AU = AI = 0; lo = 99; hi = 0; }
    // ось: заданное число стоит между третью и пятью шестыми её длины, поэтому линии видно, куда двигаются
    function axis(old, v) {
      if (old && v <= old * .84 && v >= old * .3) return old;
      var a = v / .84, k = Math.pow(10, Math.floor(Math.log10(a) + 1e-9)), all = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10], i = 0; while (all[i] * k < a * .9999) i++; return all[i] * k;
    }
    function calc() {
      var r = s.load === 'r' ? s.R : s.load === 'short' ? 0 : Infinity, want = r ? s.U / r : Infinity, cc = want > s.I * 1.000001;
      c = { r: r, want: want, cc: cc, i: cc ? s.I : want, u: cc ? s.I * r : s.U }; c.p = c.u * c.i; AU = axis(AU, s.U); AI = axis(AI, s.I);
    }
    init(); calc();
    function A(i) { return si(i, 'А'); }
    function V(u) { return ru(u, u < .1 ? 3 : 2) + NB + 'В'; }
    var st = m.stage({ label: 'Блок питания, нагрузка и график: напряжение и ток', h: function (w) { return w < 540 ? 452 : 288; }, draw: draw });
    function draw(g, w, H, f) {
      var nar = w < 540, pw = nar ? w - 28 : Math.min(262, w * .43), x = 14, y = 14, dx = x + 12, dw = pw - 92, lx = dx + dw + 20, lamp = function (yy, on, t, k) { add(g, [on ? dot(lx, yy, 11, 'a' + k) : null, dot(lx, yy, 6.5, on ? 'f' + k : 'fo'), dot(lx, yy, 6.5, 'ax2'), tx(lx + 16, yy + f * .35, t, 0, on ? 'hd' : 'mu')]); };
      // передняя панель: экран, лампы, клеммы
      add(g, [rect(x, y, pw, 116, 'fc', 10), rect(x, y, pw, 116, 'ax2', 10), rect(dx, y + 12, dw, 76, 'a3', 5), rect(dx, y + 12, dw, 76, 'ax2', 5)]);
      add(g, [digits(dx + dw - 28, y + 44, c.u.toFixed(2), 27), tx(dx + dw - 20, y + 44, 'V', 0, 'hd'), digits(dx + dw - 28, y + 78, c.i.toFixed(3), 27), tx(dx + dw - 20, y + 78, 'A', 0, 'hd')]);
      lamp(y + 34, !c.cc, 'C.V', 1); lamp(y + 66, c.cc, 'C.C', 2);
      var xp = x + pw * .24, xm = x + pw * .76, yt = y + 116, yl = yt + 62, xc = (xp + xm) / 2;
      // нагрузка: резистор, замыкание или ничего
      if (s.load === 'r') {
        add(g, [pa('M' + L.r1(xp) + ' ' + yt + 'V' + yl + 'H' + L.r1(xc - 38), 'lr'), pa('M' + L.r1(xm) + ' ' + yt + 'V' + yl + 'H' + L.r1(xc + 38), 'li'), rect(xc - 38, yl - 13, 76, 26, c.p > 1 ? 'ar' : 'fc', 3), rect(xc - 38, yl - 13, 76, 26, 'li', 3)]);
        add(g, [tx(xc, yl + f * .35, si(s.R, 'Ω'), 'm', 'hd'), tx(xc, yl + 13 + f + 5, 'тепло ' + si(c.p, 'Вт'), 'm', c.p > 1 ? 'er' : 'mu')]);
      } else if (s.load === 'short') add(g, [pa('M' + L.r1(xp) + ' ' + yt + 'V' + yl + 'H' + L.r1(xm) + 'V' + yt, 'lr w3'), tx(xc, yl + f + 9, 'провода замкнуты', 'm', 'hd')]);
      else add(g, [pa('M' + L.r1(xp) + ' ' + yt + 'V' + (yl - 8), 'lr'), pa('M' + L.r1(xm) + ' ' + yt + 'V' + (yl - 8), 'li'), dot(xp, yl - 4, 4, 'fc'), dot(xp, yl - 4, 4, 'lr'), dot(xm, yl - 4, 4, 'fc'), dot(xm, yl - 4, 4, 'li'), tx(xc, yl + f + 9, 'ничего не подключено', 'm', 'mu')]);
      [[xp, '+', 'lr', -1], [xm, '−', 'li', 1]].forEach(function (q) { add(g, [dot(q[0], yt - 10, 7, 'fo'), dot(q[0], yt - 10, 7, q[2]), tx(q[0] + q[3] * 18, yt - 10 + f * .35, q[1], 'm', 'hd')]); });
      // график: что блок может и где он сейчас
      var x0 = nar ? 52 : x + pw + 58, x1 = w - 14, y0 = nar ? 236 : 16, y1 = H - f - 16, X = function (i) { return x0 + (x1 - x0) * i / AI; }, Y = function (u) { return y1 - (y1 - y0) * u / AU; }, d, q, big = AI >= 1, t;
      d = L.nice(AU / 5.01); for (q = 0; q <= AU * 1.001; q += d) add(g, [ln(x0, Y(q), x1, Y(q), q ? 'ax' : 'ax2'), q ? tx(x0 - 8, Y(q) + f * .35, ru(q, 1) + NB + 'В', 'e', 'mu') : null]);
      d = L.nice(AI / (nar ? 3.01 : 4.01)); for (q = 0; q <= AI * 1.001; q += d) { t = q ? ru(big ? q : q * 1000, big ? 1 : 0) + NB + (big ? 'А' : 'мА') : '0'; add(g, [ln(X(q), y0, X(q), y1, q ? 'ax' : 'ax2'), X(q) + t.length * f * .3 < w - 2 ? tx(X(q), y1 + f + 5, t, 'm', 'mu') : null]); }
      var xi = X(s.I), yu = Y(s.U), px = X(c.i), py = Y(c.u), k = !c.cc ? c.i : c.r ? Math.min(AI, AU / c.r) : AI;
      if (c.r !== Infinity) g.appendChild(ln(x0, y1, X(k), Y(k * c.r), 'lu da'));
      add(g, [ln(x0, yu, xi, yu, 'l1 w3'), ln(xi, yu, xi, y1, 'l2 w3'), tx(x0 + 8, yu - 9, nar ? 'CV: держит напряжение' : 'CV: блок держит напряжение', 0, 'hd halo')]);
      var ye = c.cc ? Y(k * c.r) : -99, yc = yu + (y1 - yu) * .36; if (Math.abs(yc - ye) < f * 1.4) yc = yu + (y1 - yu) * .66;
      add(g, tx(Math.min(xi + 9, w - 28), yc + f * .35, 'CC', 0, 'hd halo'));
      add(g, [dot(px, py, 8, c.cc ? 'f2' : 'f1')]);
      // подпись точки: внутри прямоугольника, с той стороны, где есть место
      t = V(c.u) + ', ' + A(c.i); var tw = t.length * f * .56, top = py - yu < f * 2.2, ty = top ? py + f + 12 : py - 13;
      if (c.cc) add(g, tx(Math.max(xi - 13, x0 + 6 + tw), ty, t, 'e', 'hd halo')); else if (px + 12 + tw < xi - 6) add(g, tx(px + 12, ty, t, 0, 'hd halo')); else add(g, tx(Math.max(px - 12, x0 + 6 + tw), ty, t, 'e', 'hd halo'));
    }
    function lim(v) { return +(v < .1 ? v.toFixed(3) : v.toPrecision(3)); }
    var ku = m.slider({ label: 'Напряжение', unit: 'В', min: 1, max: 30, step: .1, dec: 1, v: s.U, set: function (v) { s.U = v; look(); up(); } });
    var ki = m.slider({ label: 'Предел тока', min: .01, max: 5, log: true, text: true, exact: true, v: s.I, fmt: function (v) { return si(v, 'А'); }, parse: function (x) { return L.read(x, 'А'); }, snap: function (x) { return +x.toPrecision(2); },
      next: function (x, d) { var k = Math.pow(10, Math.floor(Math.log10(x) + 1e-9) - 1); return +(x + d * k).toPrecision(3); }, set: function (v) { s.I = lim(v); lo = 99; hi = 0; look(); up(); } });
    var kl = m.pick({ label: 'Что подключено', v: s.load, list: [['r', 'Резистор'], ['short', 'Замыкание'], ['open', 'Ничего']], set: function (v) { s.load = v; lo = 99; hi = 0; look(); up(); } });
    var kr = m.slider({ label: 'Сопротивление', unit: 'Ω', min: 1, max: 1e4, log: true, text: true, exact: true, big: true, v: s.R, fmt: function (v) { return si(v, '').trim(); }, snap: snap, next: next, set: function (v) { s.R = v; up(); } });
    var fc = L.facts([['w', 'Нагрузка просит'], ['i', 'Блок даёт'], ['u', 'На нагрузке'], ['p', 'Тепло на нагрузке']]);
    m.put(st.el, m.row('lm-2', ku, ki, kl, kr), fc.el);
    // какие напряжения перебрали при замкнутом выходе
    function look() { if (s.load === 'short') { lo = Math.min(lo, s.U); hi = Math.max(hi, s.U); } }
    function up() {
      calc(); kr.show(s.load === 'r'); var sm = function (t) { return '<small>' + t + '</small>'; }, R = si(s.R, 'Ω'), n = s.load === 'open';
      fc.set('w', n ? 'ничего' + sm('цепь разомкнута') : c.r ? A(c.want) + sm(ru(s.U, 1) + ' В / ' + R) : 'всё, что есть' + sm('сопротивление почти ноль'));
      fc.set('i', n ? '0 А' + sm('горит C.V') : A(c.i) + sm(c.cc ? 'это предел, горит C.C' : 'меньше предела, горит C.V')); fc.bad('i', c.cc);
      fc.set('u', V(c.u) + sm(c.cc ? A(c.i) + ' × ' + (c.r ? R : '0 Ω') : 'сколько задано')); fc.set('p', n ? '0 Вт' : si(c.p, 'Вт') + sm(c.p > 1 ? 'резистору на 1 Вт это много' : V(c.u) + ' × ' + A(c.i))); fc.bad('p', c.p > 1);
      st.draw(); st.say('Блок питания: задано ' + ru(s.U, 1) + ' В, предел ' + A(s.I) + '. На экране ' + V(c.u) + ' и ' + A(c.i) + ', горит ' + (c.cc ? 'C.C' : 'C.V'));
    }
    m.task('full', function () { return s.load === 'r' && s.R === 10 && Math.abs(s.U - 5) < .01 && !c.cc; });
    m.task('edge', function () { return s.load === 'r' && Math.abs(s.U - 5) < .01 && L.near(s.I, .1) && s.R === 51; });
    m.task('short', function () { return s.load === 'short' && L.near(s.I, .05) && hi - lo >= 5; });
    up();
    return { reset: function () { init(); ku.set(s.U); ki.set(s.I); kl.set(s.load); kr.set(s.R); up(); }, wake: up };
  }

  /* ---------------------------------------------------------------- мультиметр */
  function dmm() {
    // резистор с надписью 1 кΩ на деле 970 Ω, как на фото в уроке. Кривая светодиода проходит через 2,66 В при токе этой цепи
    var E = P.u || 5.03, RR = P.r || 970, ULED = P.led || 2.66, VT = .055, IS = (E - ULED) / RR / (Math.exp(ULED / VT) - 1), IMAX = 2, s, c;
    var DIAL = [['v20', '20 В'], ['v2', '2 В'], ['r', '20 кΩ'], ['b', 'Звук'], ['ma', '200 мА'], ['a', '10 А']], PT = ['A', 'B', 'C', 'D'];
    function init() { s = { dial: 'v20', jack: 'v', red: 0, blk: 3, on: true, jump: true, fuse: true, hit: false }; }
    /* Напряжения в точках A, B, C относительно D. rm - сопротивление прибора между щупами (0 - не проводит), em - напряжение его батарейки, cur - источник упёрся в свой предел.
       Светодиод стоит между C и D, поэтому напряжение в C находим делением пополам, а A и B при нём считаются из двух линейных уравнений. */
    function solve(rm, em, cur) {
      var el = [[1, 2, 1 / RR, 0]], V, im = 0;
      if (s.on && !cur) el.push([0, 3, 20, E]); if (s.jump) el.push([0, 1, 1e3, 0]); if (rm && s.red !== s.blk) el.push([s.red, s.blk, 1 / rm, em || 0]);
      function at(vc) {
        var a = 1e-10, b = 0, d = 1e-10, p = cur ? IMAX : 0, q = 0, x = [0, 0, vc, 0], z = 0;
        el.forEach(function (e) {
          var i = e[0], j = e[1], y = e[2], u = e[3];
          [[i, j, u], [j, i, -u]].forEach(function (t) { if (t[0] > 1) return; if (t[0]) d += y; else a += y; if (t[1] < 2) b -= y / 2; else if (t[0]) q += y * x[t[1]]; else p += y * x[t[1]]; if (t[0]) q += y * t[2]; else p += y * t[2]; });
        });
        var D = a * d - b * b; x[0] = (p * d - b * q) / D; x[1] = (a * q - b * p) / D;
        el.forEach(function (e) { var i = (x[e[0]] - x[e[1]] - e[3]) * e[2]; if (e[0] === 2) z -= i; if (e[1] === 2) z += i; });
        V = x; return z - (vc > 0 ? IS * (Math.exp(vc / VT) - 1) : 0) - 1e-10 * vc;
      }
      for (var l = -7, r = 7, k = 0; k < 80; k++) { var y = (l + r) / 2; if (at(y) > 0) l = y; else r = y; }
      if (rm && s.red !== s.blk) im = (V[s.red] - V[s.blk] - (em || 0)) / rm;
      return { V: V, i: im, led: V[2] > 0 ? IS * (Math.exp(V[2] / VT) - 1) : 0, over: !!cur };
    }
    function run(rm, em) { var x = solve(rm, em); return s.on && (E - x.V[0]) * 20 > IMAX ? solve(rm, em, true) : x; }
    function fix(v, d) { var t = v.toFixed(d); return +t ? t : t.replace('-', ''); }
    function calc() {
      var v = s.jack === 'v', d = s.dial, volt = d === 'v20' || d === 'v2', ohm = d === 'r' || d === 'b', x, u, r;
      function meter() { return !v ? .05 : volt ? 1e6 : d === 'ma' && s.fuse ? 2 : ohm ? 1e4 : 0; }      // гнездо 10 А соединено с COM почти проводом при любом положении переключателя
      x = run(meter(), v && ohm ? .4 : 0);
      if (d === 'ma' && v && s.fuse && Math.abs(x.i) > .2) { s.fuse = false; s.hit = true; x = run(0); }
      u = x.V[s.red] - x.V[s.blk]; c = { x: x, u: u, t: '', big: false, ext: false, beep: false };
      if (volt) { u = v ? u : 0; r = d === 'v20' ? 20 : 2; c.big = Math.abs(u) >= r; c.t = c.big ? u < 0 ? '-1' : '1' : fix(u, d === 'v20' ? 2 : 3); }
      else if (ohm) {
        var free = run(0).V; c.ext = v && s.on && Math.abs(free[s.red] - free[s.blk]) > .02;
        r = c.ext || !v ? Infinity : s.red === s.blk ? 0 : -x.i > 1e-9 ? Math.max(0, u / -x.i) : Infinity; c.r = r; c.big = r >= (d === 'r' ? 19995 : 1999.5);
        c.beep = d === 'b' && r < 70; c.t = c.big ? '1' : d === 'r' ? fix(r / 1000, 2) : ('00' + Math.round(r)).slice(-Math.max(3, String(Math.round(r)).length));
      } else { c.i = v === (d === 'ma') ? x.i : 0; c.t = d === 'ma' ? fix(c.i * 1000, 1) : fix(c.i, 2); }
    }
    init(); calc();
    var KEY = function () { var a = Math.min(s.red, s.blk), b = Math.max(s.red, s.blk); return a === b ? '=' : PT[a] + PT[b]; };
    function note() {
      var k = KEY(), v = s.jack === 'v', d = s.dial, volt = d === 'v20' || d === 'v2';
      if (!v && c.x.over) return [k === 'BC' || k === 'AC' ? 'Щупы обошли резистор, и весь ток источника пошёл через светодиод. На столе он сразу сгорит.' : 'Замыкание: гнездо 10A внутри почти провод в любом режиме. На столе здесь искры и горячие щупы.', 1];
      if (!v && d !== 'a') return ['Красный щуп стоит в гнезде 10A, а этот режим работает от гнезда mAVΩ. Прибор ничего не видит.', 1];
      if (v && d === 'a') return ['Для предела 10 А красный щуп переставляют в гнездо 10A.', 1];
      if (d === 'ma' && !s.fuse) return [s.hit ? 'Щёлк! Через прибор пошло больше 200 мА, и предохранитель сгорел. Теперь в режиме тока всегда ноль.' : 'Предохранитель сгорел: в режиме тока всегда ноль. Напряжение прибор меряет как раньше.', 1];
      if (k === '=') return ['Оба щупа на одной точке, разницы между ними нет.'];
      if (volt) {
        if (!s.on) return ['Питание выключено, напряжений в цепи нет.'];
        if (c.big) return ['Одинокая 1 значит «не помещается», а не «один вольт». Нужен предел 20 В.'];
        if (c.u < -.005) return ['Минус: красный щуп стоит там, где напряжение ниже, чем у чёрного. Прибору это не вредит.'];
        if (!s.jump) return [k === 'AB' || k === 'AC' ? 'Перемычки нет, светодиод погас. Через прибор идёт ток почти в тысячу раз меньше прежнего.' : k === 'AD' ? 'Напряжение источника на месте, но перемычка снята, и в цепь оно не попадает.' : 'Перемычка снята, цепь разорвана: здесь напряжения нет.'];
        return [{ AB: 'Точки A и B соединены перемычкой, разницы между ними нет.', AD: 'Всё напряжение источника.', BD: 'Всё напряжение источника: дальше его делят резистор и светодиод.', CD: 'Напряжение на светодиоде. Цепь не тронута, светодиод горит как горел.' }[k] || 'Напряжение на резисторе. Поделите его на сопротивление и узнаете ток, не разрывая цепь.'];
      }
      if (c.ext) return ['Питание включено, и чужое напряжение сбивает прибор. Число ничего не значит: снимите питание.', 1];
      if (d === 'r') return [c.r < 5 ? 'Почти ноль: точки соединены.' : !c.big ? '0.97 на пределе 20 кΩ это 0,97 кΩ, то есть 970 Ω. Допуск 5 % разрешает от 950 до 1050 Ω.' : /D/.test(k) ? 'Одинокая 1: слабый ток прибора не открывает светодиод. Для светодиодов есть режим со значком диода.' : 'Одинокая 1: сопротивление не помещается. Перемычка снята, цепь разорвана.'];
      if (d === 'b') return [c.beep ? 'Пищит: между точками почти ноль.' : 'Молчит: сопротивление больше 70 Ω' + (k === 'BC' || k === 'AC' && s.jump ? ', хотя резистор исправен.' : '.')];
      if (!s.on) return ['Питание выключено, тока нет.'];
      if (d === 'a') return ['На пределе 10 А миллиамперы почти не видны. Нужны предел 200 мА и гнездо mAVΩ.'];
      return [k === 'AB' ? s.jump ? 'Перемычка стоит, и почти весь ток идёт через неё, мимо прибора. Снимите её.' : 'Цепь разомкнута в одном месте, и весь её ток идёт через прибор.' : k === 'CD' && s.jump ? 'Прибор встал рядом со светодиодом и замкнул его: тот погас, ток вырос. Амперметр ставят в разрыв.' : 'Перемычка снята, цепь разорвана, тока нет.'];
    }
    var st = m.stage({ label: 'Мультиметр и цепь', h: function (w) { return w < 540 ? 408 : 300; }, draw: draw });
    function draw(g, w, H, f) {
      var nar = w < 540, x = 14, y = 14, mw = nar ? w - 28 : 190, mh = nar ? 126 : H - 46, dw = nar ? 142 : mw - 24, dh = nar ? 54 : 64, i, name = DIAL.filter(function (q) { return q[0] === s.dial; })[0][1];
      // прибор: экран, переключатель, гнёзда
      add(g, [rect(x, y, mw, mh, 'fc', 12), rect(x, y, mw, mh, 'ax2', 12), rect(x + 12, y + 12, dw, dh, 'a3', 5), rect(x + 12, y + 12, dw, dh, 'ax2', 5), digits(x + dw, y + 12 + dh * (nar ? .72 : .74), c.t, nar ? 34 : 42)]);
      if (c.beep) [7, 13, 19].forEach(function (r) { g.appendChild(pa('M' + L.r1(x + 24 + r * .5) + ' ' + L.r1(y + 12 + dh / 2 - r * .85) + 'a' + r + ' ' + r + ' 0 0 1 0 ' + L.r1(r * 1.7), 'l3')); });
      var kx = nar ? x + dw + 44 : x + 50, ky = nar ? y + 39 : y + 128, a0 = DIAL.map(function (q) { return q[0]; }).indexOf(s.dial), an = function (n) { return (-150 + n * 60 / 1.25) * Math.PI / 180; };
      for (i = 0; i < 6; i++) g.appendChild(dot(kx + 30 * Math.cos(an(i)), ky + 30 * Math.sin(an(i)), i === a0 ? 4 : 2.5, i === a0 ? 'fi' : 'fu'));
      add(g, [dot(kx, ky, 21, 'fo'), dot(kx, ky, 21, 'ax2'), ln(kx, ky, kx + 19 * Math.cos(an(a0)), ky + 19 * Math.sin(an(a0)), 'li w3')]);
      if (nar) add(g, tx(kx + 40, ky + f * .4, name, 0, 'hd')); else add(g, [tx(kx + 46, ky - 4, 'Режим', 0, 'mu'), tx(kx + 46, ky + f + 4, name, 0, 'lg')]);
      var yj = y + mh - 20, xj = nar ? [x + mw * .17, x + mw * .5, x + mw * .83] : [x + 32, x + 92, x + 152];
      ['10A', 'COM', 'mAVΩ'].forEach(function (t, n) { add(g, [tx(xj[n], yj - 16, t, 'm', n === 1 || (n === 2) === (s.jack === 'v') ? 'hd' : 'mu'), dot(xj[n], yj, 8, 'fo'), dot(xj[n], yj, 8, 'ax2')]); });
      // цепь
      var X0 = nar ? 50 : x + mw + 66, X1 = w - (nar ? 102 : 110), Y0 = nar ? 206 : 48, Y1 = nar ? H - 34 : H - 62, Ym = (Y0 + Y1) / 2, xa = X0 + (nar ? 38 : 54), xb = xa + (nar ? 58 : 78), xd = nar ? xb + 30 : xa + 26, K = s.on ? 'li' : 'lu';
      var pts = [[xa, Y0], [xb, Y0], [X1, Ym], [xd, Y1]], rt = Y0 + (Ym - Y0) / 2 + 1, lt = Ym + (Y1 - Ym) / 2 + 2;
      add(g, [pa('M' + L.r1(X0) + ' ' + L.r1(Ym - 24) + 'V' + Y0 + 'H' + L.r1(xa) + 'M' + L.r1(xb) + ' ' + Y0 + 'H' + L.r1(X1) + 'V' + L.r1(Y1) + 'H' + L.r1(X0) + 'V' + L.r1(Ym + 24), K)]);
      if (s.jump) g.appendChild(ln(xa, Y0, xb, Y0, 'l3 w3'));
      add(g, tx((xa + xb) / 2, nar ? Y0 + f + 17 : Y0 - 21, s.jump ? 'перемычка' : 'разрыв', 'm', 'mu'));
      add(g, [rect(X0 - 33, Ym - 24, 66, 48, 'fc', 6), rect(X0 - 33, Ym - 24, 66, 48, K, 6), tx(X0, Ym - 4, 'питание', 'm', 'mu'), tx(X0, Ym + f + 1, s.on ? ru(E, 2) + ' В' : 'снято', 'm', 'hd'), tx(X0 + 9, Ym - 31, '+', 0, 'hd'), tx(X0 + 9, Ym + 24 + f, '−', 0, 'hd')]);
      add(g, [rect(X1 - 10, rt - 22, 20, 44, 'fc', 2), rect(X1 - 10, rt - 22, 20, 44, K, 2), tx(X1 + 20, rt - 2, 'резистор', 0, 'mu'), tx(X1 + 20, rt + f + 1, '1 кΩ', 0, 'hd')]);
      add(g, dot(X1, lt, 13, 'fc')); L.led(g, X1, lt, 12, L.clamp(c.x.led / .0026, 0, 1), 'fg'); add(g, tx(X1 + 20, lt + f * .35, 'светодиод', 0, 'mu'));
      // провода щупов: у каждого своя дорожка, чтобы не сливались. Под ними полоса цвета фона
      function wire(jx, p, o, lane, k) {
        var q = pts[p], tx0 = p === 2 ? X1 - (nar ? 24 : 38) + o : q[0] + o, end = p === 2 ? 'V' + L.r1(q[1] + o) + 'H' + L.r1(q[0] - 14) : 'V' + L.r1(q[1] + (nar ? -1 : 1) * 14), d = 'M' + L.r1(jx) + ' ' + L.r1(yj) + 'V' + L.r1(lane) + 'H' + L.r1(tx0) + end;
        add(g, [h('path', { d: d, class: 'halo', style: 'stroke-width:9px' }), pa(d, k + ' w3')]);
      }
      var base = nar ? y + mh + 14 : H - 10, same = s.red === s.blk;
      wire(xj[1], s.blk, 6, base, 'li'); wire(xj[s.jack === 'v' ? 2 : 0], s.red, -6, base + (nar ? 13 : -13), 'lr');
      add(g, [dot(xj[1], yj, 4, 'fi'), dot(xj[s.jack === 'v' ? 2 : 0], yj, 4, 'fr')]);
      pts.forEach(function (q, n) { var r = n === s.red, b = n === s.blk; add(g, [same && r ? dot(q[0], q[1], 17, 'fc') : null, same && r ? dot(q[0], q[1], 17, 'lr w3') : null, dot(q[0], q[1], 13, 'fc'), dot(q[0], q[1], 13, b ? 'li w3' : r ? 'lr w3' : 'ax2'), tx(q[0], q[1] + f * .36, PT[n], 'm', 'hd')]); });
    }
    var kd = m.pick({ label: 'Переключатель', v: s.dial, list: DIAL, cls: 'lm-all', set: function (v) { s.dial = v; up(); } });
    var kj = m.pick({ label: 'Гнездо красного щупа', v: s.jack, list: [['v', 'mAVΩ'], ['a', '10A']], set: function (v) { s.jack = v; up(); } });
    var pl = PT.map(function (t, i) { return [i, t]; }), kr = m.pick({ label: 'Красный щуп', v: s.red, list: pl, set: function (v) { s.red = v; up(); } }), kb = m.pick({ label: 'Чёрный щуп', v: s.blk, list: pl, set: function (v) { s.blk = v; up(); } });
    var fo = m.flip({ label: 'Питание включено', v: s.on, set: function (v) { s.on = v; up(); } }), fj = m.flip({ label: 'Перемычка между A и B', v: s.jump, set: function (v) { s.jump = v; up(); } });
    var nf = L.btn('Поставить новый предохранитель', function () { s.fuse = true; s.dial = 'v20'; kd.set('v20'); up(); m.changed(); }, 'lm-main'), nr = m.row('lm-1', h('div', { class: 'lm-bs' }, nf));
    var ms = h('p', { class: 'lm-ms lm-m3' }), fc = L.facts([['v', 'Что это значит'], ['l', 'Светодиод'], ['f', 'Предохранитель']]);
    m.put(st.el, ms, nr, m.row('lm-1', kd), m.row('lm-3', kr, kb, kj), m.row('lm-2', fo, fj), fc.el);
    function mean() {
      var d = s.dial, v = s.jack === 'v';
      if (v !== (d !== 'a')) return 'ничего'; if (c.ext) return 'ничего';
      if (d === 'b') return c.beep ? 'пищит' : 'молчит'; if (c.big) return 'не помещается';
      if (d === 'r') return c.r < 5 ? '0' + NB + 'Ω' : si(Math.round(c.r), 'Ω'); if (d === 'ma') return s.fuse ? ru(c.i * 1000, 1) + NB + 'мА' : 'ничего'; if (d === 'a') return ru(c.i, 2) + NB + 'А';
      return ru(c.u, 2) + NB + 'В';
    }
    function up() {
      calc(); var n = note(), i = c.x.led; s.hit = false; nr.hidden = s.fuse; ms.textContent = n[0].replace(/(\d) (?=[а-яА-ЯΩ%])/g, '$1' + NB); ms.classList.toggle('lm-bad', !!n[1]);
      fc.set('v', mean()); fc.bad('v', !!n[1]); fc.set('l', i > .05 ? 'сгорел бы' : i > 5e-4 ? 'горит' : 'не горит'); fc.set('f', s.fuse ? 'цел' : 'сгорел'); fc.bad('f', !s.fuse);
      st.draw(); st.say('Мультиметр: режим ' + DIAL.filter(function (q) { return q[0] === s.dial; })[0][1] + ', красный щуп в точке ' + PT[s.red] + ', чёрный в точке ' + PT[s.blk] + '. На экране ' + c.t);
    }
    var ok = function () { return s.jack === 'v' && s.fuse; };
    m.task('led', function () { return ok() && s.dial === 'v20' && s.on && s.jump && KEY() === 'CD'; });
    m.task('ma', function () { return ok() && s.dial === 'ma' && s.on && !s.jump && KEY() === 'AB'; });
    m.task('res', function () { return s.jack === 'v' && s.dial === 'r' && !s.on && !c.big && c.r > 500; });
    m.task('fuse', function () { return !s.fuse; });
    up();
    return { reset: function () { init(); kd.set(s.dial); kj.set(s.jack); kr.set(s.red); kb.set(s.blk); fo.set(s.on); fj.set(s.jump); up(); }, wake: up };
  }

  /* ---------------------------------------------------------------- осциллограф */
  function scope() {
    var VD = [.1, .2, .5, 1, 2, 5, 10], TD = [1e-6, 2e-6, 5e-6, 1e-5, 2e-5, 5e-5, 1e-4, 2e-4, 5e-4, 1e-3, 2e-3, 5e-3, 1e-2];
    var SIG = { a: { f: 1000, d: .5, u: 3.3 }, b: { f: 1e5, d: .5, u: 3.3 }, x: { f: P.x || 12500, d: .4, u: 5 } }, s, path, ghost, geo, run = true, ck;
    function init() { s = { v: 3, t: 7, lev: 4.5, up: true, auto: true, sig: 'a', ph: .15, ans: 0 }; }
    init();
    function sig() { return SIG[s.sig]; }
    function lock() { return s.lev > .02 && s.lev < sig().u - .02; }
    function td() { return si(TD[s.t], 'с'); }
    function vd() { return VD[s.v] < 1 ? ru(VD[s.v] * 1000) + NB + 'мВ' : ru(VD[s.v]) + NB + 'В'; }
    // «5 клеток», «2,5 клетки», «1 клетка»
    function cells(n) {
      if (n < .05) return 'меньше 0,1 клетки'; if (n > 200) return 'больше 200 клеток';
      var t = ru(n, n < 20 ? 1 : 0), k = +t.replace(',', '.'); return t + NB + (k % 1 ? 'клетки' : k % 100 > 10 && k % 100 < 15 ? 'клеток' : k % 10 === 1 ? 'клетка' : k % 10 > 1 && k % 10 < 5 ? 'клетки' : 'клеток');
    }
    // ломаная одного кадра: ph - с какого места периода начат рисунок в середине экрана
    function wave(ph) {
      var q = sig(), T = 1 / q.f, W = 10 * TD[s.t], X = function (t) { return geo.x0 + (geo.x1 - geo.x0) * (t / W + .5); }, k = Math.ceil((-W / 2) / T + ph) - 1, p = [], y1 = geo.Y(0), y2 = geo.Y(q.u), end = W / 2, t, on;
      if ((geo.x1 - geo.x0) * T / W < 4) return 'M' + geo.x0 + ' ' + L.r1(y1) + 'H' + geo.x1 + 'V' + L.r1(y2) + 'H' + geo.x0 + 'Z';      // периодов больше, чем точек: сплошная полоса
      t = (k - ph) * T; on = false; p.push('M' + L.r1(X(t)) + ' ' + L.r1(y1));
      for (; t < end + T; k++) { t = (k - ph) * T; p.push('H' + L.r1(X(t)) + 'V' + L.r1(y2) + 'H' + L.r1(X(t + q.d * T)) + 'V' + L.r1(y1)); }
      return p.join('');
    }
    var st = m.stage({ label: 'Экран осциллографа', h: function (w, f) { return Math.round(58 + 8 * (w < 560 ? 27 : 35) + f + 16); }, draw: draw });
    function draw(g, w, H, f) {
      var x0 = 24, x1 = w - 24, rh = w < 560 ? 27 : 35, y0 = 58, y1 = y0 + 8 * rh, yz = y0 + 6 * rh, i, id = m.el.id + 'cp', Y = function (u) { return yz - u / VD[s.v] * rh; }, q = sig(), ok = lock();
      geo = { x0: x0, x1: x1, Y: Y }; path = ghost = null;
      add(g, [h('defs', {}, h('clipPath', { id: id }, h('rect', { x: x0, y: y0, width: x1 - x0, height: y1 - y0 })))]);
      for (i = 1; i < 10; i++) g.appendChild(ln(x0 + (x1 - x0) * i / 10, y0, x0 + (x1 - x0) * i / 10, y1, i === 5 ? 'ax2' : 'ax'));
      for (i = 1; i < 8; i++) g.appendChild(ln(x0, y0 + rh * i, x1, y0 + rh * i, i === 6 ? 'ax2' : 'ax'));
      g.appendChild(rect(x0, y0, x1 - x0, y1 - y0, 'ax2'));
      var sc = h('g', { 'clip-path': 'url(#' + id + ')' }), band = (x1 - x0) / (10 * TD[s.t] * q.f) < 4; g.appendChild(sc);
      if (m.wait) add(sc, [ln(x0, Y(0), x1, Y(0), 'l1 da'), ln(x0, Y(q.u), x1, Y(q.u), 'l1 da')]), add(g, tx((x0 + x1) / 2, Y(q.u / 2) + f * .35, w < 420 ? 'сигнал ходит между линиями' : 'сигнал ходит от 0 до 3,3 В между этими линиями', 'm', 'halo'));
      else if (ok || s.auto) {
        if (!ok && !band) { ghost = [.23, .5, .74].map(function (o) { return h('path', { class: 'l1 w1', style: 'opacity:.45', d: wave(s.ph + o) }); }); add(sc, ghost); }
        path = pa(wave(ok ? s.up ? 0 : q.d : s.ph), band ? 'l1 a1' : 'l1'); sc.appendChild(path);
      } else add(g, [tx((x0 + x1) / 2, y0 + rh * 3 + f * .35, 'Кадра нет', 'm', 'lg halo'), tx((x0 + x1) / 2, y0 + rh * 4 + f * .35, w < 420 ? 'сигнал не доходит до уровня' : 'прибор ждёт, а сигнал до уровня не доходит', 'm', 'mu halo')]);
      // уровень синхронизации и ноль
      var yl = L.clamp(Y(s.lev), y0 + 2, y1 - 2); add(g, [ln(x0, yl, x1, yl, 'l2 da'), pa('M' + (x1 + 3) + ' ' + L.r1(yl) + 'l13 -7v14z', 'f2'), pa('M' + (x0 - 3) + ' ' + yz + 'l-13 -7v14z', 'f1')]);
      if (ok && !m.wait) add(g, [dot((x0 + x1) / 2, yl, 7, 'l2'), pa('M' + ((x0 + x1) / 2 - 7) + ' ' + (y0 - 10) + 'h14l-7 9z', 'f2')]);
      add(g, [tx(x0, f + 5, m.wait ? 'Режим Auto' : ok ? 'Trig\'d' : s.auto ? 'Auto' : 'Ready', 0, 'lg'), tx(x0, 2 * f + 13, m.wait ? 'уровень 4,5 В' : ok ? band ? 'стоит, но периоды слились' : 'картинка стоит' : s.auto ? 'картинка бежит' : 'ждёт события', 0, 'mu')]);
      add(g, [tx(x0, y1 + f + 7, vd() + ' на клетку', 0, 'hd'), tx(x1, y1 + f + 7, td() + ' на клетку', 'e', 'hd')]);
    }
    var kg = m.pick({ label: 'Что на щупе', v: s.sig, list: [['a', '1 кГц'], ['b', '100 кГц'], ['x', 'Неизвестный']], cls: 'lm-all', set: function (v) { s.sig = v; up(); } });
    var kv = m.slider({ label: 'Вертикаль, V/div', min: 0, max: 6, step: 1, v: s.v, nofield: true, fmt: function (i) { return VD[i] < 1 ? ru(VD[i] * 1000) + NB + 'мВ' : ru(VD[i]) + NB + 'В'; }, set: function (v) { s.v = v; up(); } });
    var kt = m.slider({ label: 'Развёртка, s/div', min: 0, max: 12, step: 1, v: s.t, nofield: true, fmt: function (i) { return si(TD[i], 'с'); }, set: function (v) { s.t = v; up(); } });
    var kl = m.slider({ label: 'Уровень, LEVEL', unit: 'В', min: -1, max: 6, step: .1, dec: 1, v: s.lev, set: function (v) { s.lev = v; up(); } });
    var km = m.pick({ label: 'Режим', v: true, list: [[true, 'Auto'], [false, 'Normal']], set: function (v) { s.auto = v; up(); } }), ke = m.pick({ label: 'Фронт', v: true, list: [[true, '↑', 'нарастающий'], [false, '↓', 'спадающий']], set: function (v) { s.up = v; up(); } });
    var ka = m.field({ label: 'Какая у него частота?', v: '', max: 12, set: function (v) { var x = L.read(v, 'Гц', true); s.ans = x > 0 ? x : 0; up(); } }), ar = m.row('lm-1', ka), ms = h('p', { class: 'lm-ms' });
    ar.appendChild(ms); ms.style.setProperty('margin', '0', 'important');
    var fc = L.facts([['w', 'Весь экран в ширину'], ['h', 'Весь экран в высоту'], ['l', 'Уровень и сигнал']], 'lm-n3');
    m.put(st.el, m.row('lm-1', kg), ar, m.row('lm-2', kv, kt, kl, h('div', { style: 'display:flex;flex-wrap:wrap;gap:12px 26px' }, km.el, ke.el)), fc.el);
    ck = m.clock(st, function (dt) {
      if (!path || lock()) return; var k = dt * 1.1 * TD[s.t] * sig().f; s.ph = (s.ph - k % 1 + 1) % 1;
      path.setAttribute('d', wave(s.ph)); (ghost || []).forEach(function (p, i) { p.setAttribute('d', wave(s.ph * (i + 2) + [.23, .5, .74][i])); });
    }, function (v) { run = v; });
    function up() {
      var q = sig(), sm = function (t) { return '<small>' + t + '</small>'; }; ar.hidden = s.sig !== 'x';
      fc.set('w', si(10 * TD[s.t], 'с') + sm('10 клеток × ' + td())); fc.set('h', ru(8 * VD[s.v], 1) + NB + 'В' + sm('8 клеток × ' + vd())); fc.set('l', lock() ? 'внутри сигнала' + sm('событие есть в каждом периоде') : (s.lev > 1 ? 'выше сигнала' : 'ниже сигнала') + sm('событий нет')); fc.bad('l', !lock());
      if (s.sig === 'x') { var n = s.ans ? 1 / s.ans / TD[s.t] : 0; ms.textContent = !s.ans ? 'Посчитайте клетки в одном периоде и умножьте на развёртку. Частота это 1 / период.' : 'При частоте ' + si(s.ans, 'Гц') + ' период ' + si(1 / s.ans, 'с') + ', на экране это ' + cells(n) + '. ' + (L.near(s.ans, q.f, .03) ? 'Так и есть.' : 'Сравните с экраном.'); }
      st.draw(); st.say('Осциллограф: ' + vd() + ' и ' + td() + ' на клетку, уровень ' + ru(s.lev, 1) + ' В, ' + (lock() ? 'картинка стоит' : s.auto ? 'картинка бежит' : 'кадра нет'));
    }
    m.task('stop', function () { return s.sig === 'a' && lock(); });
    m.task('fast', function () { var n = 10 * TD[s.t] * sig().f; return s.sig === 'b' && lock() && n > 1.9 && n < 3.1; });
    m.task('find', function () { return s.sig === 'x' && L.near(s.ans, sig().f, .03); });
    up();
    return { reset: function () { init(); kg.set(s.sig); kv.set(s.v); kt.set(s.t); kl.set(s.lev); km.set(true); ke.set(true); ka.set(''); up(); }, wake: up };
  }
});
