/* Таймер и ШИМ. v: timer - период по PSC и ARR (урок 3.4), led - ШИМ и яркость, servo - сервопривод (урок 3.5).
   Формулы: период = (PSC + 1) × (ARR + 1) / F, заполнение = CCR / (ARR + 1), вывод равен 1, пока CNT < CCR (PWM mode 1). */
LIVE.def('pwm', function (m) {
  'use strict';
  var L = LIVE, h = L.h, ru = L.ru, si = L.si, tx = L.tx, ln = L.ln, pa = L.pa;
  if (m.v === 'servo') return servo();
  var PWM = m.v === 'led', D0 = PWM ? { F: 84e6, psc: 83, arr: 999, ccr: 250 } : { F: 84e6, psc: 8399, arr: 4999, ccr: 0 }, s = Object.assign({}, D0, m.p);
  var BOARD = [[84e6, ['F446RE', h('small', {}, '84 МГц')]], [64e6, ['G071RB', h('small', {}, '64 МГц')]], [200e6, ['H743ZI2', h('small', {}, '200 МГц')]]];
  var c = {}, ct = 0, live = null, big = 0;

  function calc() {
    c.tick = (s.psc + 1) / s.F; c.T = c.tick * (s.arr + 1); c.f = 1 / c.T; c.duty = Math.min(1, s.ccr / (s.arr + 1));
    c.W = L.nice(c.T * 2.2);                                        // окно на экране: от 2,2 до 5,5 периода
    var r = c.W / 5, k = L.nice(r / 1.6); c.k = c.W >= 1.5 && c.W <= 12 ? 1 : k;     // во сколько раз модель медленнее жизни
  }
  function pace(nar) { var n = c.k < 1 ? 1 / c.k : c.k; return (nar ? 'Здесь ' : 'На экране ') + si(c.W, 'с') + (c.k === 1 ? ', в реальном времени' : (c.k < 1 ? ', замедлено в ' : ', ускорено в ') + (n >= 1e6 ? ru(n / 1e6, 1) + ' млн' : ru(n)) + ' раз'); }
  // пила счётчика: мало шагов - видна лесенка
  function saw(x, y, T, W) {
    var d = '', n = s.arr + 1, st = n <= 24;
    for (var t = 0; t < W; t += T) {
      if (st) for (var i = 0; i < n; i++) d += (d ? 'V' : 'M' + L.r1(x(t)) + ' ') + L.r1(y(i)) + 'H' + L.r1(Math.min(x(t + (i + 1) * T / n), x(W)));
      else { var e = Math.min(1, (W - t) / T); d += (d ? 'V' + L.r1(y(0)) : 'M' + L.r1(x(t)) + ' ' + L.r1(y(0))) + 'L' + L.r1(x(t + T * e)) + ' ' + L.r1(y(s.arr * e)); }
    }
    return d;
  }
  var stage = m.stage({
    label: PWM ? 'Счётчик таймера, порог CCR и напряжение на выводе' : 'Счётчик таймера и события обновления',
    h: function (w, f) { return (PWM ? (w > 600 ? 364 : 440) : 326) + (f - 15) * 9; },
    draw: function (g, w, H, f) {
      var wide = PWM && w > 600, x0 = PWM ? 50 : 16, x1 = w - (wide ? 190 : 14), pw = x1 - x0, y1 = (wide ? 64 : 82) + (f - 15) * 1.6, y0 = y1 + 96, W = c.W, T = c.T;
      var x = function (t) { return x0 + t / W * pw; }, y = function (n) { return y0 - n / s.arr * (y0 - y1); };
      if (!s.arr) y = function () { return y0; };
      g.lmW = x1;
      var head = tx(16, 28 + (f - 15) * .5, '', 0, 'mo'); g.appendChild(head);
      // счётчик
      L.add(g, [ln(x0, y1, x1, y1, 'ax'), ln(x0, y0, x1, y0, 'ax2')]);
      g.appendChild(pa(saw(x, y, T, W), 'l1'));
      var above = y1 - 6;
      g.appendChild(tx(x1, above, 'ARR = ' + s.arr, 'e', 'halo mo'));
      var cur, dot, dot2, set, on = false, n, yp1, yp0;
      if (PWM) {
        var yc = s.ccr > s.arr ? y1 - Math.min(24, 96 / Math.max(1, s.arr)) : y(s.ccr), low = yc - y1 < f * 1.5, yl = yc < y1 ? y1 - yc > 19 ? yc - 7 : y1 + f + 3 : low ? yc + f + 3 : yc - 7;      // порог выше счётчика рисуем чуть выше его верха
        L.add(g, [ln(x0, yc, x1, yc, 'l2 da')]);
        g.appendChild(tx(x1, yl, 'CCR = ' + s.ccr, 'e', 'halo mo'));
        // вывод
        yp1 = y0 + 40; yp0 = yp1 + 56; var d = '', a = '', on1 = c.duty * T;
        for (n = 0; n * T < W; n++) {
          var t0 = n * T, t1 = Math.min(W, t0 + on1), t2 = Math.min(W, t0 + T), up = on1 > 0;
          if (up) a += 'M' + L.r1(x(t0)) + ' ' + yp0 + 'V' + yp1 + 'H' + L.r1(x(t1)) + 'V' + yp0 + 'z';
          d += (d ? '' : 'M' + x0 + ' ' + (up ? yp1 : yp0)) + 'V' + (up ? yp1 : yp0) + 'H' + L.r1(x(t1)) + (c.duty < 1 ? 'V' + yp0 : '') + 'H' + L.r1(x(t2));
        }
        L.add(g, [ln(x0, yp0, x1, yp0, 'ax'), pa(a, 'a3'), pa(d, 'l3')]);
        L.add(g, [tx(x0 - 7, yp1 + 5, '3,3 В', 'e', 'mu'), tx(x0 - 7, yp0 + 5, '0 В', 'e', 'mu')]);
        if (c.duty > 0 && c.duty < 1) { var ya = yp0 - c.duty * (yp0 - yp1); L.add(g, [ln(x0, ya, x1, ya, 'l4 dt'), tx(x1, c.duty < .55 ? ya - 7 : ya + f + 2, 'в среднем ' + ru(3.3 * c.duty, 2) + ' В', 'e', 'halo')]); }
        // размеры
        var yd = yp0 + 32;
        if (on1 > 0) L.dim(g, x(0), x(Math.min(on1, W)), yd, 'импульс ' + si(on1, 'с'), f); else L.dim(g, x0, x0, yd, 'импульсов нет', f);
        L.dim(g, x(0), x(T), yd + 31, 'период ' + si(T, 'с'), f);
        // светодиод
        var lx = wide ? w - 88 : 46, ly = wide ? 128 : H - 58, eye = Math.sqrt(c.duty), slow = c.f < 100 && c.duty > 0 && c.duty < 1;
        set = L.led(g, lx, ly, wide ? 21 : 18, c.duty);
        var msg = !c.duty ? ['не горит'] : slow ? ['мигает ' + ru(c.f, c.f < 10 ? 1 : 0) + ' раз', 'в секунду:', 'глаз это видит'] : c.duty === 1 ? ['горит всё время'] : ['ровный свет:', 'для глаза ' + ru(eye * 100, eye < .1 ? 1 : 0) + ' %', 'яркости'];
        if (wide) msg.forEach(function (t, i) { g.appendChild(tx(lx, ly + 62 + i * (f + 6), t, 'm', i ? '' : 'bo')); });
        else { g.appendChild(tx(92, ly - 4 + (msg.length < 2 ? 9 : 0), msg[0], 0, 'bo')); if (msg[1]) g.appendChild(tx(92, ly + f + 3, msg.slice(1).join(' '))); }
        big = slow && c.f <= 3 ? 1 : 0;
      } else {
        // события и светодиод, который они переключают
        yp1 = y0 + 46; yp0 = yp1 + 22;
        for (n = 0; n * T < W; n++) {
          if (n) L.add(g, [ln(x(n * T), y1, x(n * T), yp0, 'l2 da w1'), pa('M' + L.r1(x(n * T)) + ' ' + (y0 + 5) + 'l-6 11h12z', 'f2')]);
          var p0 = x(n * T), p1 = x(Math.min(W, (n + 1) * T));
          g.appendChild(h('rect', { x: p0, y: yp1, width: Math.max(0, p1 - p0), height: 22, class: n % 2 ? 'fo' : 'fgl' }));
        }
        g.appendChild(h('rect', { x: x0, y: yp1, width: pw, height: 22, class: 'ax2' }));
        var word = pw / (W / T) > f * 4.2;
        for (n = 0; word && (n + 1) * T <= W; n++) g.appendChild(h('text', { x: (x(n * T) + x((n + 1) * T)) / 2, y: yp1 + 16, 'text-anchor': 'middle', style: n % 2 ? null : 'fill:#04120b' }, n % 2 ? 'погас' : 'горит'));
        g.appendChild(tx(x(T) + 10, y0 + 20, 'событие', 0, 'halo'));
        L.dim(g, x(0), x(T), yp0 + 34, 'период ' + si(T, 'с', 4), f);
      }
      g.appendChild(tx(wide ? x0 : 16, H - 12, pace(w < 345), 0, 'mu'));
      // бегущая метка
      cur = ln(0, y1 - 4, 0, yp0, 'li w1'); dot = h('circle', { r: 5, class: 'f1' }); dot2 = PWM ? h('circle', { r: 5, class: 'f3' }) : null; L.add(g, [cur, dot, dot2]);
      live = function (t) {
        var i = Math.floor(t / T), q = t - i * T, cnt = Math.min(s.arr, Math.floor(q / c.tick)), X = L.r1(x(t)); on = PWM ? cnt < s.ccr : i % 2 === 0;
        cur.setAttribute('x1', X); cur.setAttribute('x2', X); dot.setAttribute('cx', X); dot.setAttribute('cy', L.r1(s.arr < 24 ? y(cnt) : y(q / T * s.arr)));
        if (dot2) { dot2.setAttribute('cx', X); dot2.setAttribute('cy', on ? yp1 : yp0); }
        head.textContent = PWM ? 'CNT = ' + cnt + (on ? ' < CCR: ' : ' ≥ CCR: ') + (w > 420 ? 'на выводе ' : '') + (on ? '1' : '0') : 'CNT = ' + cnt;
        if (set && big) set(on ? 1 : 0);
      };
      live(ct % W);
    }
  });
  function move(dt) { ct += dt * c.k; if (ct >= c.W) ct = 0; if (live) live(ct); }

  // значения при перетаскивании: PSC + 1 и ARR + 1 до двух значащих цифр, поэтому получаются 83, 999, 8399
  function two(v) { v += 1; var k = Math.pow(10, Math.max(0, Math.floor(Math.log10(v) + 1e-9) - 1)); return Math.min(65535, Math.round(v / k) * k - 1); }
  function show() {
    calc(); stage.draw();
    out.set('tick', si(c.tick, 'с') + (c.tick > 9.9e-5 && c.tick < 1e-3 ? '<small>' + ru(c.tick * 1000, 3) + ' мс</small>' : '')); out.set(PWM ? 'f' : 'T', PWM ? si(c.f, 'Гц', 4) : si(c.T, 'с', 4));
    if (PWM) {
      out.set('duty', ru(c.duty * 100, c.duty < .1 || c.duty > .99 && c.duty < 1 ? 2 : 1) + ' %'); out.set('v', ru(3.3 * c.duty, 2) + ' В'); out.set('n', ru(s.arr + 1));
      out.set('fm', 'частота = ' + ru(s.F) + ' / (' + ru(s.psc + 1) + ' × ' + ru(s.arr + 1) + ') = ' + si(c.f, 'Гц', 4) + '\nзаполнение = ' + s.ccr + ' / ' + ru(s.arr + 1) + ' = ' + ru(Math.min(100, s.ccr / (s.arr + 1) * 100), 2) + ' %' + (s.ccr > s.arr + 1 ? ', больше не бывает' : ''));
      out.set('mx', 'Prescaler ' + s.psc + ', Counter Period ' + s.arr + ', Pulse ' + s.ccr);
    } else {
      out.set('f', si(c.f, 'Гц', 4)); out.set('fs', si(1 / c.tick, 'Гц', 4));
      out.set('fm', 'период = (' + s.psc + ' + 1) × (' + s.arr + ' + 1) / ' + ru(s.F) + ' = ' + si(c.T, 'с', 4));
      out.set('mx', 'Prescaler ' + s.psc + ', Counter Period ' + s.arr);
    }
    m.say(PWM ? 'Частота ' + si(c.f, 'Гц', 4) + ', заполнение ' + ru(c.duty * 100, 1) + ' процентов' : 'Период ' + si(c.T, 'с', 4));
  }
  var b = m.pick({ label: 'Плата и частота таймера', list: BOARD, v: s.F, set: function (v) { s.F = v; show(); } });
  var psc = m.slider({ label: 'PSC, делитель', html: 'PSC <small>делитель</small>', min: 0, max: 65535, off: 1, log: true, v: s.psc, step: 1, snap: two, exact: true, fmt: String, set: function (v) { s.psc = Math.round(v); show(); } });
  var arr = m.slider({ label: 'ARR, предел счёта', html: 'ARR <small>предел счёта</small>', min: 0, max: 65535, off: 1, log: true, v: s.arr, step: 1, snap: two, exact: true, fmt: String, set: function (v) { s.arr = Math.round(v); if (ccr) ccr.max(Math.max(s.arr + 1, s.ccr)); show(); } });
  var ccr = PWM && m.slider({ label: 'CCR, порог', html: 'CCR <small>порог</small>', min: 0, max: 1000, v: s.ccr, step: 1, fmt: String, set: function (v) { s.ccr = v; show(); } });
  if (ccr) { ccr.el.classList.add('k2'); }
  var out = L.facts(PWM ? [['tick', 'Шаг счётчика'], ['f', 'Частота'], ['duty', 'Заполнение'], ['v', 'В среднем'], ['n', 'Ступеней'], ['fm', 'По формулам урока', 'lm-all lm-cd'], ['mx', 'Эти же числа в CubeMX', 'lm-all lm-cd']]
    : [['fs', 'Частота счёта'], ['tick', 'Шаг счётчика'], ['T', 'Период'], ['f', 'Частота событий'], ['fm', 'По формуле урока', 'lm-all lm-cd'], ['mx', 'Эти же числа в CubeMX', 'lm-all lm-cd']]);
  m.put(stage.el, m.row(psc, arr, ccr || null), m.row('lm-1', b), out.el);
  m.clock(stage, move); show();

  if (PWM) {
    m.task('full', function () { return s.ccr >= s.arr + 1 && s.arr > 0; });
    m.task('fan', function () { return Math.abs(c.f - 25000) < 1 && s.psc === 0; });
    m.task('flick', function () { return c.f < 100 && c.duty > 0 && c.duty < 1; });
  } else {
    m.task('ms1', function () { return L.near(c.T, .001, 1e-6); });
    m.task('s3', function () { return L.near(c.T, 3, 1e-6); });
    m.task('nopsc', function () { return s.psc === 0 && s.arr === 65535; });
  }
  return { reset: function () { Object.assign(s, D0, m.p); b.set(s.F); psc.set(s.psc); arr.set(s.arr); if (ccr) { ccr.max(Math.max(s.arr + 1, s.ccr)); ccr.set(s.ccr); } ct = 0; show(); } };

  /* ---------- сервопривод: угол задаёт длина импульса, период ни при чём ---------- */
  function servo() {
    var KIND = { sg: ['SG90', 500, 2400, 180], fs: ['FS90', 900, 2100, 120] }, z = { k: 'sg', us: 1500, T: 20 }, pos = null, seen = {}, now;
    var want = function () { var k = KIND[z.k]; return (L.clamp(z.us, k[1], k[2]) - k[1]) / (k[2] - k[1]) * k[3]; }, over = function () { var k = KIND[z.k]; return z.us < k[1] || z.us > k[2]; };
    var st = m.stage({
      label: 'Импульс на сигнальном проводе и положение качалки сервопривода',
      h: function (w, f) { return (w > 600 ? 300 : 486) + (f - 15) * 6; },
      draw: function (g, w, H, f) {
        var wide = w > 600, x0 = 50, x1 = wide ? w * .56 : w - 16, y1 = 52, y0 = 118, pw = x1 - x0, W = 45, x = function (t) { return x0 + t / W * pw; }, us = z.us / 1000, d = '', a = '', n;
        for (n = 0; n * z.T < W; n++) { var p = n * z.T; a += 'M' + L.r1(x(p)) + ' ' + y0 + 'V' + y1 + 'H' + L.r1(x(p + us)) + 'V' + y0 + 'z'; d += (d ? '' : 'M' + x0 + ' ' + y0) + 'V' + y1 + 'H' + L.r1(x(p + us)) + 'V' + y0 + 'H' + L.r1(x(Math.min(W, p + z.T))); }
        g.lmW = x1; L.add(g, [tx(16, 28, 'Сигнальный провод', 0, 'hd'), ln(x0, y0, x1, y0, 'ax'), pa(a, 'a3'), pa(d, 'l3'), tx(x0 - 7, y1 + 5, '3,3 В', 'e', 'mu'), tx(x0 - 7, y0 + 5, '0 В', 'e', 'mu')]);
                // тот же импульс крупно: 0...3 мс
        var Y1 = y0 + 66, Y0 = Y1 + 44, X = function (t) { return x0 + t / 3 * pw; };
        L.add(g, [pa('M' + x(0) + ' ' + (y0 + 3) + 'L' + x0 + ' ' + (Y1 - 12) + 'M' + L.r1(x(3)) + ' ' + (y0 + 3) + 'L' + x1 + ' ' + (Y1 - 12), 'lu w1 dt')]); L.dim(g, x(0), x(z.T), y0 + 30, 'период ' + z.T + ' мс', f); L.add(g, [pa('M' + x0 + ' ' + Y0 + 'V' + Y1 + 'H' + L.r1(X(us)) + 'V' + Y0 + 'z', 'a3'), pa('M' + x0 + ' ' + Y0 + 'V' + Y1 + 'H' + L.r1(X(us)) + 'V' + Y0 + 'H' + x1, 'l3')]);
        for (n = 0; n <= 3; n++) L.add(g, [ln(X(n), Y0, X(n), Y0 + 6, 'ax2'), tx(X(n), Y0 + 8 + f, n + (n === 3 ? ' мс' : ''), n === 3 ? 'e' : n ? 'm' : 0, 'mu')]);
        g.appendChild(tx(x0 + 8, Y1 + 28, ru(z.us) + ' мкс', 0, 'bo'));
        // привод: вид сверху
        var cx = wide ? w * .785 : w / 2, cy = wide ? 206 : H - 76, R = wide ? Math.min(112, w * .215 - 60) : 100, k = KIND[z.k], half = k[3] / 2, P = function (ang, r) { var t = (ang - 90) * Math.PI / 180; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; };
        var A = P(-half, R), B = P(half, R);
        L.add(g, [h('rect', { x: cx - 32, y: cy - 34, width: 64, height: 96, rx: 7, class: 'a1' }), h('rect', { x: cx - 32, y: cy - 34, width: 64, height: 96, rx: 7, class: 'l1' }), tx(cx, cy + 52, k[0], 'm', 'hd')]);
        L.add(g, [pa('M' + L.r1(A[0]) + ' ' + L.r1(A[1]) + 'A' + R + ' ' + R + ' 0 0 1 ' + L.r1(B[0]) + ' ' + L.r1(B[1]), 'ax2')]);
        [0, .5, 1].forEach(function (q) { var e = P(-half + q * k[3], R - 5), e2 = P(-half + q * k[3], R + 5), e3 = P(-half + q * k[3], R + 19); L.add(g, [ln(e[0], e[1], e2[0], e2[1], 'ax2'), tx(e3[0], e3[1] + (q === .5 ? 0 : 6), Math.round(q * k[3]) + '°', q === .5 ? 'm' : q ? 0 : 'e', 'mu')]); });
        [-half, half].forEach(function (q) { var a1 = P(q + (q < 0 ? -7 : 7), 30), a2 = P(q + (q < 0 ? -7 : 7), 46); g.appendChild(ln(a1[0], a1[1], a2[0], a2[1], 'lr w3')); });
        var arm = h('g', {}, h('path', { d: 'M' + (cx - 9) + ' ' + cy + 'L' + (cx - 5) + ' ' + (cy - R + 14) + 'a5 5 0 0 1 10 0L' + (cx + 9) + ' ' + cy + 'z', class: 'fi' }), h('circle', { cx: cx, cy: cy, r: 15, class: 'fi' }), h('circle', { cx: cx, cy: cy, r: 4.5, class: 'fc' })), txt = tx(cx, wide ? 40 : cy - R - 34, '', 'm', 'lg'); g.appendChild(arm); g.appendChild(txt);
        now = function (q) { arm.setAttribute('transform', 'rotate(' + L.r1(q - half) + ' ' + cx + ' ' + cy + ')'); txt.textContent = over() ? 'Упор: мотор гудит и греется' : 'Качалка на ' + ru(q, 0) + '°'; txt.setAttribute('class', over() ? 'er' : 'lg'); };
        now(pos == null ? want() : pos);
      }
    });
    // качалка доезжает не мгновенно: SG90 проходит 60° примерно за 0,1 с, показываем втрое медленнее
    var lp = m.loop(function (dt) { var t = want(), d = t - pos, v = 200 * dt; pos = Math.abs(d) <= v ? t : pos + (d > 0 ? v : -v); now(pos); if (pos === t) lp.play(false); });
    pos = want();
    function go() { var k = KIND[z.k]; st.draw(); if (m.calm) { pos = want(); if (now) now(pos); } else lp.play(true); o.set('ang', over() ? 'дальше некуда' : ru(want(), 0) + '°'); o.bad('ang', over()); o.set('duty', ru(z.us / z.T / 10, 1) + ' %'); o.set('rng', ru(k[1] / 1000, 1) + '–' + ru(k[2] / 1000, 1) + ' мс, ' + k[3] + '°'); o.set('code', '__HAL_TIM_SET_COMPARE(&SERVO_TIM, SERVO_CH, ' + z.us + ');'); m.say(over() ? 'Импульс ' + z.us + ' микросекунд, качалка у упора' : 'Угол ' + ru(want(), 0) + ' градусов'); }
    var us = m.slider({ label: 'Длина импульса, она же CCR', unit: 'мкс', min: 400, max: 2600, step: 10, exact: true, v: z.us, fmt: String, set: function (v) { z.us = Math.round(v); go(); } });
    var kd = m.pick({ label: 'Привод', list: [['sg', 'SG90'], ['fs', 'FS90']], v: 'sg', set: function (v) { z.k = v; seen = {}; go(); } });
    var pr = m.pick({ label: 'Период', list: [[20, '20 мс'], [15, '15 мс']], v: 20, set: function (v) { z.T = v; go(); } });
    var o = L.facts([['ang', 'Угол'], ['duty', 'Заполнение'], ['rng', 'Рабочий ход привода', 'lm-w2'], ['code', 'В программе', 'lm-all lm-cd']]);
    m.put(st.el, m.row('lm-1', us), m.row(kd, pr), o.el); go();
    m.task('f45', function () { return z.us === 1250; });
    m.task('ends', function () { var k = KIND[z.k]; if (z.us <= k[1]) seen.a = 1; if (z.us >= k[2]) seen.b = 1; return seen.a && seen.b; });
    m.task('per', function () { return z.T === 15; });
    return { reset: function () { z = { k: 'sg', us: 1500, T: 20 }; seen = {}; us.set(1500); kd.set('sg'); pr.set(20); go(); } };
  }
});
