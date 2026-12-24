/* АЦП (урок 3.6). v: sar - взвешивание, samp - время выборки, noise - шум и среднее.
   Число = V / 3,3 × 4096, до ближайшего целого, не больше 4095. Выборка: заряд 7 пФ через R источника и 6 кОм внутри (худший случай по даташиту F446),
   АЦП работает на 21 МГц. Взвешивание сравнивает с серединой деления, как настоящий АЦП: первое переключение на половине деления. */
LIVE.def('adc', function (m) {
  'use strict';
  var L = LIVE, h = L.h, ru = L.ru, si = L.si, tx = L.tx, ln = L.ln, pa = L.pa, REF = 3.3;
  return m.v === 'samp' ? samp() : m.v === 'noise' ? noise() : sar();

  function sar() {
    var s, B = 12, set0 = function () { s = { v: 2, n: 0 }; B = 12; }; set0();
    var full = function () { return 1 << B; }, code = function () { return Math.min(full() - 1, Math.floor(s.v / REF * full() + .5)); };
    // шаги: какая гиря, сколько вышло вместе, осталась ли
    function run() { var a = [], sum = 0; for (var k = B - 1; k >= 0; k--) { var w = 1 << k, t = sum + w, ok = s.v / REF * full() + .5 >= t; a.push({ w: w, t: t, ok: ok, was: sum }); if (ok) sum = t; } return a; }
    var volt = function (n) { return n / full() * REF; }, V = function (x, d) { return ru(x, d == null ? 3 : d) + ' В'; };
    var st = m.stage({
      label: 'Взвешивание: напряжение на входе и гири по шагам',
      h: function (w, f) { return (w > 600 ? 330 : 296) + (f - 15) * 6; },
      draw: function (g, w, H, f) {
        var wide = w > 600, x0 = 16, x1 = w - 16, y1 = 34, y0 = H - (wide ? 84 : 54) - (f - 15) * 3, a = run(), cw = (x1 - x0) / B, y = function (v) { return y0 - Math.min(v, 3.46) / 3.46 * (y0 - y1); }, i, vy = y(s.v);
        if (s.n) g.appendChild(h('rect', { x: L.r1(x0 + (s.n - 1) * cw), y: y1 - 6, width: L.r1(cw), height: y0 - y1 + (wide ? 60 : 38) + (f - 15) * 2, class: 'fo', rx: 5 }));
        [0, .825, 1.65, 2.475, 3.3].forEach(function (v) { g.appendChild(ln(x0, y(v), x1, y(v), v ? 'ax' : 'ax2')); });
        g.appendChild(tx(x1, y(3.3) - 6, '3,3 В', 'e', 'mu')); g.appendChild(tx(x1, y(1.65) - 6, '1,65 В', 'e', 'mu halo'));
        for (i = 0; i < B; i++) {
          var q = a[i], x = x0 + i * cw, on = i < s.n;
          if (on) {
            g.appendChild(h('rect', { x: L.r1(x + 2), y: L.r1(y(volt(q.was))), width: L.r1(cw - 4), height: L.r1(y0 - y(volt(q.was))), class: 'a3' }));      // гири, которые уже лежат
            g.appendChild(h('rect', { x: L.r1(x + 2.5), y: L.r1(y(volt(q.t))), width: L.r1(cw - 5), height: Math.max(2.5, L.r1(y(volt(q.was)) - y(volt(q.t)))), class: q.ok ? 'f3' : 'ar', rx: 2 }));
            if (!q.ok) g.appendChild(h('rect', { x: L.r1(x + 2.5), y: L.r1(y(volt(q.t))), width: L.r1(cw - 5), height: Math.max(2.5, L.r1(y(volt(q.was)) - y(volt(q.t)))), class: 'lr w1', rx: 2 }));
          }
          g.appendChild(tx(x + cw / 2, y0 + 23 + (f - 15), on ? (q.ok ? '1' : '0') : '·', 'm', 'mo lg' + (on ? '' : ' mu')));
          if (wide) g.appendChild(tx(x + cw / 2, y0 + 47 + (f - 15) * 2, String(q.w), 'm', 'mu'));
        }
        L.add(g, [ln(x0, vy, x1, vy, 'l1 w3'), tx(x0 + 4, vy < y1 + 22 ? vy + f + 5 : vy - 8, 'на входе ' + V(s.v), 0, 'bo halo')]);
        g.appendChild(tx(x0, H - (wide ? 8 : 9), wide ? 'Внизу вес каждой гири в делениях, над ним цифра ответа' : 'Цифры ответа, от старшей к младшей', 0, 'mu'));
      }
    });
    var ms = h('p', { class: 'lm-ms', style: 'min-height:4.9em' });
    function show() {
      st.draw(); var a = run(), q = a[s.n - 1], c = code(), done = s.n === B;
      if (!q) ms.innerHTML = 'На одной чаше ' + V(s.v) + ', другая пуста. Положите первую гирю: ' + (1 << B - 1) + ' делений, это ' + V(volt(1 << B - 1)) + '.';
      else ms.innerHTML = '<b>Шаг ' + s.n + ' из ' + B + ', гиря ' + q.w + '.</b> ' + (q.was ? 'Вместе с прежними ' + q.was + ' + ' + q.w + ' = ' + q.t + ', это ' : 'Это ') + P(volt(q.t), q) + '. На входе ' + P(s.v, q) + (q.ok ? (volt(q.t) > s.v + 1e-9 ? ', не хватает меньше чем полделения. Гиря остаётся, пишем 1.' : ', не меньше. Гиря остаётся, пишем 1.') : ', меньше. Гирю снимаем, пишем 0.');
      out.set('bin', a.map(function (x, i) { return (i && (B - i) % 4 === 0 ? ' ' : '') + (i < s.n ? (x.ok ? 1 : 0) : '·'); }).join(''));
      out.set('code', done ? String(c) : 'ещё ' + (B - s.n) + ' ' + word(B - s.n)); out.set('mv', done ? ru(c * 3300 / (full() - 1), B > 10 ? 0 : 1) + ' мВ' : '–');
      out.set('lsb', ru(3300 / full(), 3) + ' мВ'); out.set('t', ru(B / 21, 2) + ' мкс<small>' + B + ' тактов по 21 МГц</small>');
      next.disabled = done; m.say(done ? 'Ответ ' + c : ms.textContent);
    }
    // близкие числа показываем в милливольтах с десятыми, иначе на глаз они одинаковые
    function P(v, q) { return Math.abs(volt(q.t) - s.v) < .01 ? ru(v * 1000, 1) + ' мВ' : V(v); }
    function word(n) { return n === 1 ? 'шаг' : n > 1 && n < 5 ? 'шага' : 'шагов'; }
    var next = L.btn('Положить гирю', function () { s.n++; show(); m.changed(); }, 'lm-main'), all = L.btn('Взвесить до конца', function () { s.n = B; show(); m.changed(); }), re = L.btn('Снять всё', function () { s.n = 0; show(); });
    var v = m.slider({ label: 'Напряжение на входе', unit: 'В', min: 0, max: 3.6, step: .005, exact: true, v: s.v, dec: 3, set: function (x) { s.v = Math.round(x * 1000) / 1000; show(); } });
    var b = m.pick({ label: 'Сколько цифр в ответе', list: [[12, '12'], [10, '10'], [8, '8'], [6, '6']], v: 12, set: function (x) { B = x; s.n = Math.min(s.n, B); if (s.n) s.n = B; show(); } });
    var out = L.facts([['code', 'Число АЦП'], ['mv', 'Обратно в милливольты', 'lm-w2'], ['bin', 'Двоичная запись', 'lm-w2 lm-cd'], ['lsb', 'Одно деление'], ['t', 'Взвешивание длится', 'lm-w2']]);
    m.put(st.el, h('div', { class: 'lm-hide' }, ms), m.row('lm-1', h('div', { class: 'lm-bs' }, next, all, re)), m.row('lm-2', v, b), out.el); show();
    m.task('two', function () { return B === 12 && s.n === 12 && s.v === 2; });
    m.task('one', function () { return B === 12 && s.n === 12 && code() === 1024; });
    m.task('over', function () { return s.v > REF && s.n === B; });
    return { reset: function () { set0(); v.set(s.v); b.set(12); show(); } };
  }

  function samp() {
    var F = 21e6, C = 7e-12, RI = 6000, CY = [3, 15, 28, 56, 84, 112, 144, 480], s, set0 = function () { s = { R: 50000, k: 3, cap: false, prev: 0 }; }; set0();
    var V = 1.65, tau = function () { return ((s.cap ? 0 : s.R) + RI) * C; }, at = function (t) { return V + (s.prev - V) * Math.exp(-t / tau()); };
    var end = function () { return s.k / F; }, code = function (v) { return Math.min(4095, Math.floor(v / REF * 4096 + .5)); };
    var st = m.stage({
      label: 'Как заряжается конденсатор внутри АЦП за время выборки',
      h: function (w, f) { return 352 + (f - 15) * 6; },
      draw: function (g, w, H, f) {
        var wide = w > 600, y = 46, i;
        // цепь: делитель, вывод, ключ, конденсатор
        var X = wide ? [70, 210, 330, 470, 610] : [22, 88, 158, 226, 290], k = wide ? 1 : .62;
        if (w < 672) X = X.map(function (q) { return wide ? q * (w - 62) / 610 : q; });
        var res = function (cx, cy, l1, l2) { return [h('rect', { x: cx - 23 * k - 4, y: cy - 8, width: 46 * k + 8, height: 16, rx: 2, class: 'fc' }), h('rect', { x: cx - 23 * k - 4, y: cy - 8, width: 46 * k + 8, height: 16, rx: 2, class: 'li' }), tx(cx, cy - 15, l1, 'm'), l2 ? tx(cx, cy + 23, l2, 'm', 'mu') : null]; };
        var gnd = function (x, y) { return pa('M' + x + ' ' + y + 'v9m-10 0h20m-16 5h12m-8 5h4', 'li'); };
        L.add(g, [ln(X[0], y, X[4], y, 'li'), h('circle', { cx: X[0], cy: y, r: 5, class: 'f1' }), tx(wide ? X[0] : 14, y - 15, '1,65 В', wide ? 'm' : 0, 'bo'), res(X[1] + (wide ? 0 : 6), y, si(s.R, 'Ом', 2), 'делитель'), h('circle', { cx: X[2], cy: y, r: 4.5, class: 'fi' }), tx(X[2], y - 15, 'вывод', 'm', 'mu'), res(X[3], y, '6 кОм', wide ? 'внутри АЦП' : 'внутри')]);
        if (s.cap) L.add(g, [ln(X[2], y, X[2], y + 14, 'l3'), pa('M' + (X[2] - 12) + ' ' + (y + 14) + 'h24m-24 7h24', 'l3 w3'), ln(X[2], y + 21, X[2], y + 28, 'l3'), pa('M' + (X[2] - 9) + ' ' + (y + 29) + 'h18', 'l3'), tx(X[2] + 17, y + 23, wide ? '100 нФ' : '', 0, 'bo')]);
        L.add(g, [ln(X[4], y, X[4], y + 12, 'li'), pa('M' + (X[4] - 13) + ' ' + (y + 12) + 'h26m-26 7h26', 'l1 w3'), ln(X[4], y + 19, X[4], y + 24, 'li'), gnd(X[4], y + 24), tx(wide ? X[4] + 21 : X[4], wide ? y + 21 : y - 15, '7 пФ', wide ? 0 : 'm', 'bo')]);
        // заряд
        var x0 = 16, x1 = w - 16, y1 = 134, y0 = H - 40 - (f - 15) * 2, W = L.nice(end() * 1.15 * 1e9) / 1e9; if (W < 5e-7) W = 5e-7;
        var x = function (t) { return x0 + t / W * (x1 - x0); }, yy = function (v) { return y0 - v / 3.3 * (y0 - y1); }, p = [], te = end();
        for (i = 0; i <= 160; i++) p.push([x(te * i / 160), yy(at(te * i / 160))]);
        var ye = yy(at(te)), good = code(at(te)) === code(V);
        L.add(g, [h('rect', { x: x0, y: y1, width: L.r1(x(te) - x0), height: y0 - y1, class: 'a1' }), ln(x0, y0, x1, y0, 'ax2'), ln(x0, yy(V), x1, yy(V), 'l2 da')]);
        for (i = 0; i <= 5; i++) { var tt = W * i / 5; if (i) g.appendChild(ln(x(tt), y0, x(tt), y0 + 5, 'ax2')); if (i !== 4 || wide) g.appendChild(tx(x(tt), y0 + 8 + f, i ? (i === 5 ? si(W, 'с') : ru(tt * (W > 1.9e-6 ? 1e6 : 1e9), 1)) : '0', i ? (i === 5 ? 'e' : 'm') : 0, 'mu')); }
        g.appendChild(tx(x1, yy(V) - 7, 'на выводе 1,65 В', 'e', 'halo'));
        L.add(g, [pa(L.poly(p), 'l1 w3'), ln(x(te), y1, x(te), y0, 'li da w1'), pa('M' + L.r1(x(te)) + ' ' + L.r1(ye) + 'H' + x1, 'l1 dt'), h('circle', { cx: L.r1(x(te)), cy: L.r1(ye), r: 6.5, class: good ? 'f3' : 'fr' })]);
        var room = x1 - x(te) > f * 13, ty = s.prev ? y1 + f + 2 : ye + (y0 - ye > 2.4 * f ? f * 1.7 : -9), lab = good ? 'успел: ' + code(at(te)) : 'замерли здесь: ' + code(at(te));
        g.appendChild(tx(room ? x(te) + 11 : x(te) - 11, s.prev && !good ? yy(V) - ye < f * 2.3 ? yy(V) + f * 1.5 : ye - 11 : ty, lab, room ? 0 : 'e', 'bo halo'));
        g.appendChild(tx(x0 + 7, s.prev ? y0 - 9 : y1 + f + 1, wide ? 'выборка, ' + s.k + ' ' + takt(s.k) + ' = ' + si(te, 'с') : s.k + ' ' + takt(s.k) + ' = ' + si(te, 'с'), 0, 'halo'));
      }
    });
    function takt(n) { return n % 10 > 1 && n % 10 < 5 && (n % 100 < 10 || n % 100 > 20) ? 'такта' : 'тактов'; }
    function show() {
      st.draw(); var c = code(at(end())), e = c - 2048, part = (at(end()) - s.prev) / (V - s.prev);
      out.set('code', String(c)); out.bad('code', e !== 0); out.set('mv', ru(c * 3300 / 4095) + ' мВ'); out.set('part', ru(part * 100, part > .99 && part < .9999 ? 2 : 0) + ' % пути'); out.set('tau', si(tau(), 'с'));
      out.set('all', si((s.k + 12) / F, 'с'));
      ms.innerHTML = e === 0 ? '<b>Верно, 2048.</b> Конденсатор успел дойти до 1,65 В.' : '<b>Ошибка ' + (e < 0 ? '−' : '+') + Math.abs(e) + ' ' + word(Math.abs(e)) + '.</b> Конденсатор отключили раньше, чем он ' + (s.prev ? 'разрядился' : 'зарядился') + '. Число сдвинулось к прошлому каналу.';
      ms.classList.toggle('lm-bad', e !== 0); m.say(ms.textContent);
    }
    function word(n) { var a = n % 10, b = n % 100; return a === 1 && b !== 11 ? 'деление' : a > 1 && a < 5 && (b < 10 || b > 20) ? 'деления' : 'делений'; }
    var ms = h('p', { class: 'lm-ms', style: 'min-height:3.1em' });
    var r = m.slider({ label: 'Сопротивление источника', unit: 'Ом', min: 1000, max: 200000, log: true, v: s.R, text: true, exact: true, snap: function (v) { var k = Math.pow(10, Math.floor(Math.log10(v) + 1e-9) - 1); return Math.round(v / k) * k; }, fmt: function (v) { return L.sig(v / 1000, 3) + ' к'; }, set: function (v) { s.R = v; show(); } });
    var cy = m.pick({ label: 'Выборка, тактов АЦП', cls: 'lm-all', list: CY.map(function (k) { return [k, String(k)]; }), v: 3, set: function (k) { s.k = k; show(); } });
    var pv = m.pick({ label: 'Прошлый канал', list: [[0, '0 В'], [3.3, '3,3 В']], v: 0, set: function (v) { s.prev = v; show(); } });
    var cp = m.flip({ label: 'Конденсатор 100 нФ у вывода', v: false, set: function (v) { s.cap = v; show(); } });
    var out = L.facts([['code', 'Число АЦП'], ['mv', 'В милливольтах'], ['part', 'Успел пройти'], ['tau', 'Постоянная времени'], ['all', 'Всё измерение']]);
    m.put(st.el, h('div', { class: 'lm-hide' }, ms), m.row('lm-1', cy), m.row('lm-2', r, h('div', { class: 'lm-bs' }, pv.el, cp.el)), out.el); show();
    m.task('s84', function () { return s.R === 50000 && !s.cap && s.k === 84; });
    m.task('cap', function () { return s.cap && s.k === 15 && s.R >= 50000; });
    m.task('prev', function () { return s.prev > 0 && s.k === 3 && !s.cap; });
    return { reset: function () { set0(); r.set(s.R); cy.set(3); pv.set(0); cp.set(false); show(); } };
  }

  function noise() {
    var SG = 4, s, N0 = 1, seed, raw, set0 = function () { s = { n: 1, off: false }; seed = 7; gen(); };
    function rnd() { seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
    function gauss() { return Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd()); }
    var M = 48; function gen() { raw = []; for (var i = 0; i < M; i++) { var a = []; for (var j = 0; j < 256; j++) a.push(Math.round(2048 + SG * gauss())); raw.push(a); } }
    set0();
    var sh = function () { return s.off ? 5 : 0; }, mean = function (i, n) { var a = raw[i], t = 0; for (var j = 0; j < n; j++) t += a[j]; return t / n + sh(); };
    var sd = function (n) { var a = [], t = 0, q = 0, i; for (i = 0; i < M; i++) { a.push(mean(i, n)); t += a[i]; } t /= M; for (i = 0; i < M; i++) q += (a[i] - t) * (a[i] - t); return Math.sqrt(q / (M - 1)); };
    var st = m.stage({
      label: 'Отдельные измерения и средние из нескольких',
      h: function (w, f) { return 330 + (f - 15) * 5; },
      draw: function (g, w, H, f) {
        var x0 = 54, x1 = w - 16, hh = (H - 78) / 2;
        [[1, 34, 'Одно измерение', 'f1'], [s.n, 34 + hh + 36, s.n === 1 ? 'Среднее из одного: то же самое' : 'Среднее из ' + s.n, 'f3']].forEach(function (r) {
          var y1 = r[1], y0 = y1 + hh - 8, y = function (v) { return (y0 + y1) / 2 - (v - 2048) / 15 * (y0 - y1) / 2; };
          L.add(g, [tx(x0, y1 - 10, r[2], 0, 'hd'), ln(x0, y(2048 - 12), x1, y(2048 - 12), 'ax'), ln(x0, y(2048 + 12), x1, y(2048 + 12), 'ax'), ln(x0, y(2048), x1, y(2048), 'l2 da')]);
          [[-12, '2036'], [0, '2048'], [12, '2060']].forEach(function (t) { g.appendChild(tx(x0 - 8, y(2048 + t[0]) + 5, t[1], 'e', 'mu')); });
          for (var i = 0; i < M; i++) g.appendChild(h('circle', { cx: L.r1(x0 + 8 + i * (x1 - x0 - 16) / (M - 1)), cy: L.r1(y(L.clamp(mean(i, r[0]), 2034, 2062))), r: w > 600 ? 4 : 3, class: r[3] }));
        });
      }
    });
    function show() {
      st.draw(); var q = sd(s.n), k = s.n === 1 ? 1 : sd(1) / q;
      out.set('one', '±' + ru(3 * SG) + ' делений'); out.set('avg', '±' + ru(3 * SG / Math.sqrt(s.n), 2) + ' ' + (s.n === 1 ? 'делений' : 'деления')); out.set('k', s.n === 1 ? '–' : 'в ' + ru(Math.sqrt(s.n)) + ' раз' + (Math.sqrt(s.n) < 5 ? 'а' : '') + '<small>здесь вышло в ' + ru(k, 1) + '</small>'); out.set('t', si(s.n * 96 / 21e6, 'с'));
      m.say('Среднее из ' + s.n + ', шум меньше в ' + ru(Math.sqrt(s.n)) + ' раз');
    }
    var n = m.pick({ label: 'Сколько измерений усредняем', cls: 'lm-all', list: [1, 4, 16, 64, 256].map(function (k) { return [k, String(k)]; }), v: 1, set: function (k) { s.n = k; show(); } });
    var o = m.flip({ label: 'Добавить сдвиг нуля, +5 делений', v: false, set: function (v) { s.off = v; show(); } });
    var out = L.facts([['one', 'Разброс одного'], ['avg', 'Разброс среднего'], ['k', 'Шум меньше'], ['t', 'Нужно времени']]);
    m.put(st.el, m.row('lm-1', n), m.row('lm-2', o, h('div', { class: 'lm-bs' }, L.btn('Измерить ещё раз', function () { gen(); show(); }))), out.el); show();
    m.task('n64', function () { return s.n === 64; });
    m.task('off', function () { return s.off && s.n >= 64; });
    return { reset: function () { set0(); n.set(1); o.set(false); show(); } };
  }
});
