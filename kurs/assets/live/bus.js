/* Сигналы на проводах. v: uart - байт на проводе и приёмник со своей скоростью (уроки 3.3 и 6.3), i2c - разговор с датчиком по шагам (3.7),
   ring - обмен байтами в SPI по тактам, mode - режимы SPI: на каком фронте кто читает (3.8). */
LIVE.def('bus', function (m) {
  'use strict';
  var L = LIVE, h = L.h, ru = L.ru, tx = L.tx, ln = L.ln, pa = L.pa, add = L.add;
  function hex(b) { return '0x' + (b < 16 ? '0' : '') + b.toString(16).toUpperCase(); }
  function bin(b) { b = ('0000000' + b.toString(2)).slice(-8); return b.slice(0, 4) + '\u00a0' + b.slice(4); }
  function rect(x, y, w, ht, c, r) { return h('rect', { x: L.r1(x), y: L.r1(y), width: L.r1(Math.max(0, w)), height: L.r1(ht), rx: r || null, class: c }); }
  return { uart: uart, i2c: i2c, ring: ring, mode: mode }[m.v]();

  /* ---------------------------------------------------------------- UART */
  function uart() {
    var DIV = 365, apb = m.p.apb, clk = apb ? 16 : 42, txt = 'Hello', fr = 115200, sel = 0, seen = {}, R;
    function speed() { return clk * 1e6 / DIV; }          // настоящая скорость платы: частота шины на целый делитель
    function name(b) { return b > 32 && b < 127 ? '«' + String.fromCharCode(b) + '»' : b === 32 ? 'пробел' : ''; }

    // Время считаем в битах передатчика. Приёмник ждёт спада, потом смотрит в середину каждого своего бита
    function sim() {
      var B = [].slice.call(new TextEncoder().encode(txt)), N = B.length * 10, u = speed() / fr, out = [], t = -1, i;
      function lv(x) { if (x < 0 || x >= N) return 1; i = Math.floor(x); var r = i % 10; return r === 0 ? 0 : r === 9 ? 1 : B[(i - r) / 10] >> (r - 1) & 1; }
      for (var e = 0; e < N; e++) {
        if (e <= t || lv(e) || !lv(e - 1)) continue;
        var s = [], b = 0, k;
        for (k = 0; k < 10; k++) { var at = e + (k + .5) * u; s.push({ at: at, v: lv(at), ok: e % 10 === 0 && Math.floor(at - e) === k }); }
        if (s[0].v) { t = s[0].at; continue; }
        for (k = 1; k < 9; k++) b |= s[k].v << (k - 1);
        out.push({ e: e, s: s, b: b, fe: !s[9].v }); t = s[9].at;
      }
      R = { B: B, N: N, u: u, lv: lv, out: out, ok: out.length === B.length && out.every(function (x, j) { return x.b === B[j] && !x.fe; }) };
      R.text = new TextDecoder('utf-8').decode(new Uint8Array(out.map(function (x) { return x.b; }))).replace(/[\x00-\x1f\x7f-\x9f]/g, '·');
      if (sel >= out.length) sel = 0;
    }

    var st = m.stage({ label: 'Сигнал на проводе TX и моменты, когда его читает приёмник', h: function (w, f) { return m.wait ? 3 * f + 94 : 5 * f + 146 + (w < 560 ? f + 5 : 0); }, draw: draw });
    function draw(g, w, H, f) {
      var q = R.out[sel], e = q ? q.e : 0, span = m.wait ? 10 : Math.max(10, 10 * R.u), mg = Math.max(.9, span * .035), pad = 12, k = (w - 2 * pad) / (span + mg + Math.max(.8, span * .035)), i, x;
      var X = function (t) { return pad + (t - e + mg) * k; }, c = Math.floor(e / 10), b = R.B[c], y0 = f + 9, yn = y0 + f + 11, yt = yn + 12, yb = yt + 42, yd = yb + f + 8;
      if (!R.N) { g.appendChild(ln(pad, yt, w - pad, yt, 'l1')); g.appendChild(tx(pad, y0, w < 560 ? 'Передавать нечего, на проводе 1' : 'Передавать нечего. На проводе единица, это покой', 0, 'mu')); return; }
      var far = span > 14;
      g.appendChild(tx(pad, y0, far ? 'Плата передаёт «' + txt + '» целиком' : 'Плата передаёт ' + (name(b) ? name(b) + ', это ' : 'байт ') + hex(b), 0, 'hd'));
      for (i = Math.max(0, Math.floor(e - mg)); i < Math.min(R.N, Math.ceil(e + span + mg)); i++) {
        x = Math.max(0, X(i)); g.appendChild(rect(x, yt - 7, Math.min(w, X(i + 1)) - x, yb - yt + 14, i % 10 === 0 ? 'a2' : i % 10 === 9 ? 'a3' : 'a1'));
        if (k >= 13 && X(i + .5) > 6 && X(i + .5) < w - 6) g.appendChild(tx(X(i + .5), yd, R.lv(i), 'm', 'mo'));
        if (k < 13 && i % 10 === 0 && k * 10 >= 12 && X(i + 5) > 6 && X(i + 5) < w - 6) g.appendChild(tx(X(i + 5), yn, String.fromCharCode(R.B[i / 10]), 'm', 'mo bo'));
      }
      if (k >= 22) for (i = 0; i < 10; i++) { x = i ? i < 9 ? X(c * 10 + i + .5) : X(c * 10 + 9) + 3 : X(c * 10 + 1) - 3; if (x > 14 && x < w - 14) g.appendChild(tx(x, yn, i ? i < 9 ? 'b' + (i - 1) : 'стоп' : 'старт', i ? i < 9 ? 'm' : 0 : 'e', 'mu')); }
      var d = 'M0 ' + (R.lv(e - mg) ? yt : yb), t = Math.ceil(e - mg);
      for (; X(t) < w; t++) if (R.lv(t) !== R.lv(t - 1)) d += 'H' + L.r1(X(t)) + 'V' + (R.lv(t) ? yt : yb);
      g.appendChild(pa(d + 'H' + w, 'l1'));
      if (m.wait || !q) return;
      var y1 = yd + 9, y2 = y1 + 26, yv = y2 + f + 4;
      var tight = q.s.length > 1 && Math.abs(X(q.s[1].at) - X(q.s[0].at)) < 11;      // моменты чтения так близко, что цифры не помещаются по одной
      if (tight) g.appendChild(tx(Math.max(pad, X(q.s[0].at) - 5), yv, q.s.map(function (s) { return s.v; }).join(''), 0, 'mo'));
      q.s.forEach(function (s) {
        x = X(s.at); var o = s.ok ? 'l3' : 'lr';
        add(g, [h('circle', { cx: L.r1(x), cy: s.v ? yt : yb, r: 4, class: s.ok ? 'f3' : 'fr' }), pa('M' + L.r1(x) + ' ' + y2 + 'V' + y1 + 'm-5 7l5 -7l5 7', o), tight ? null : tx(x, yv, s.v, 'm', s.ok ? 'mo' : 'mo er')]);
      });
      var got = 'Приёмник прочитал ' + hex(q.b), wh = (name(q.b) || 'такой буквы нет') + (q.fe ? ', стоп-бита нет' : ''), gc = q.b === b && !q.fe ? 'hd' : 'hd er';
      if (w < 560) add(g, [tx(pad, yv + f + 12, got, 0, gc), tx(pad, yv + 2 * f + 17, wh, 0, gc)]); else g.appendChild(tx(pad, yv + f + 12, got + ', ' + wh, 0, gc));
    }

    var con = h('div', { class: 'lm-con lm-cs' }), chips = h('div', { class: 'lm-ch1' }), chipBox = h('div', { class: 'lm-hide' }, h('p', { class: 'lm-lb' }, 'Что понял приёмник'), chips), ms = h('p', { class: 'lm-ms' });
    var fw = m.field({ label: 'Что отправляет плата', v: txt, max: 8, set: function (v) { txt = v; sel = 0; up(); } });
    var sp = m.slider({ html: 'Скорость в PuTTY', unit: 'бод', min: 9600, max: 230400, log: true, exact: true, v: fr, fmt: function (v) { return ru(v); }, snap: Math.round, set: function (v) { fr = v; qk.set(v); up(); } });
    var qk = m.pick({ label: 'Быстрый выбор', v: fr, list: (apb ? [115200, 43836] : [9600, 38400, 115200, 230400]).map(function (v) { return [v, ru(v)]; }), set: function (v) { fr = v; sp.set(v); up(); } });
    var ap = apb && m.pick({ label: 'Частота шины APB1', v: clk, list: [[42, ['42 МГц', h('small', {}, 'PLL включилась')]], [16, ['16 МГц', h('small', {}, 'PLL не включилась')]]], set: function (v) { clk = v; up(); } });
    var fc = L.facts((apb ? [['real', 'Настоящая скорость платы', 'lm-all lm-cd']] : []).concat([['bt', 'Бит у платы'], ['br', 'Бит у приёмника'], ['d', 'Разница скоростей'], ['sh', 'Сдвиг к стоп-биту']]));
    m.put(st.el, con, m.row(chipBox), m.row('lm-2', ap, apb ? qk : fw, sp), apb ? null : m.row(qk), fc.el, ms);

    m.task('edge', function () { var d = Math.abs(fr / speed() - 1); if (R.ok && d > .042) seen.a = 1; if (!R.ok && d < .09) seen.b = 1; return seen.a && seen.b; });
    m.task('fast', function () { return R.N && Math.abs(fr / speed() - 2) < .06; });
    m.task('one', function () { return txt === '1' && R.ok; });
    m.task('find', function () { return clk === 16 && R.ok; });
    m.task('back', function () { return clk === 42 && Math.abs(fr - 43836) < 2200; });

    function up() {
      sim(); var S = speed(), d = fr / S, j;
      con.textContent = ''; add(con, [h('i', {}, 'PuTTY, ' + ru(fr) + ' '), h('b', {}, R.text)]);
      chips.textContent = '';
      R.out.forEach(function (q, i) {
        chips.appendChild(h('button', { class: 'lm-bt' + (i === sel ? ' lm-on' : ''), 'aria-pressed': String(i === sel), on: { click: function () { sel = i; up(); chips.children[i].focus(); } } }, name(q.b).replace(/[«»]/g, '') || '?', h('small', {}, hex(q.b))));
      });
      fc.set('bt', L.si(1 / S, 'с')); fc.set('br', L.si(1 / fr, 'с'));
      fc.set('d', d > 1.9 ? 'в ' + L.sig(d, 2) + ' раза быстрее' : d < .53 ? 'в ' + L.sig(1 / d, 2) + (/^(2|3|4)(,|$)|,/.test(L.sig(1 / d, 2)) ? ' раза' : ' раз') + ' медленнее' : (d > 1 ? '+' : '') + ru((d - 1) * 100, Math.abs(d - 1) < .01 ? 2 : 1) + ' %');
      var sh = Math.abs(9.5 * (R.u - 1)); fc.set('sh', ru(sh, sh < 1 ? 2 : 1) + ' бита<small>предел 0,5</small>'); fc.bad('sh', sh > .5);
      if (apb) fc.set('real', ru(clk * 1e6) + ' / 365 = ' + ru(S) + ' бод');
      var q = R.out[sel], w = q && q.s.findIndex(function (s) { return !s.ok; }), bad = q && w >= 0 && !R.ok;
      ms.className = 'lm-ms' + (bad ? ' lm-bad' : '');
      ms.textContent = !R.N ? 'Введите букву или слово.' : !bad ? (sh > .25 ? 'Метки уже съехали, но пока остаются в своих битах. На следующей букве отсчёт начнётся заново.' : R.B.length > 1 ? 'Метки стоят посередине битов. На каждой букве приёмник ловит новый старт-бит, поэтому ошибка не копится.' : 'Метки стоят посередине битов, байт дошёл целым.')
        : R.u > 1.9 ? 'Пока приёмник читает один бит, плата передаёт ' + ru(R.u, R.u < 9.95 ? 1 : 0) + '. Буквы пролетают мимо.'
        : R.u < .53 ? 'Приёмник спешит и читает один бит дважды.'
        : (w === 9 ? 'Метка стоп-бита попала в b7' : 'Начиная с ' + (w ? 'b' + (w - 1) : 'старт-бита') + ' метки попадают в чужие биты') + (q.fe ? '. На месте стоп-бита ноль: это ошибка FE, framing.' : '.');
      st.draw(); m.changed();
    }
    up();
    return { reset: function () { clk = apb ? 16 : 42; txt = 'Hello'; fr = 115200; sel = 0; seen = {}; fw.set(txt); sp.set(fr); qk.set(fr); if (ap) ap.set(clk); up(); }, wake: function (first) { if (first && !apb) { fr = 9600; sp.set(fr); qk.set(fr); } up(); } };
  }

  /* ---------------------------------------------------------------- I2C */
  function i2c() {
    var CALL = { a: ['0x76 << 1', 0xEC], b: ['0x76', 0x76], c: ['0x77 << 1', 0xEE] }, arg = 'a', sdo = 0, pull = true, c = 0, seq, blk, ok, sl, adr;
    // весь разговор по шагам: старт, биты, ответы, стоп. who: m - линией управляет плата, s - датчик, n - никто
    function build() {
      var a = CALL[arg][1] & 0xFE, g = 0; adr = a >> 1; ok = adr === (sdo ? 0x77 : 0x76); seq = []; blk = [];
      function one(o, t, who) { blk.push({ t: t, who: who, w: t === 'Sr' ? 3 : 2 }); o.g = g; o.who = who; o.bl = blk.length - 1; seq.push(o); }
      function byte(b, who, what, t, long) { blk.push({ t: t, long: long, who: who, w: 5 }); for (var i = 7; i >= 0; i--) seq.push({ k: 'b', v: b >> i & 1, i: i, b: b, who: who, what: what, g: g, bl: blk.length - 1 }); }
      one({ k: 'S' }, 'S', 'm'); byte(a, 'm', 'adr', hex(adr), hex(adr) + ' + W');
      one({ k: 'a', v: ok ? 0 : 1, of: 'adr' }, ok ? 'A' : 'N', ok ? 's' : 'n');
      if (ok) {
        g = 1; byte(0xD0, 'm', 'reg', '0xD0'); one({ k: 'a', v: 0, of: 'reg' }, 'A', 's');
        g = 2; one({ k: 'R' }, 'Sr', 'm'); byte(a | 1, 'm', 'adr', hex(adr), hex(adr) + ' + R'); one({ k: 'a', v: 0, of: 'adr' }, 'A', 's');
        g = 3; byte(0x60, 's', 'data', '0x60'); one({ k: 'a', v: 1, of: 'data' }, 'N', 'm');
      }
      one({ k: 'P' }, 'P', 'm');
      c = Math.min(c, seq.length - 1);
    }
    build();

    var st = m.stage({ label: 'Линии SCL и SDA, один байт разговора', h: function (w, f) { return 2 * f + (w > 560 ? 212 : 221); }, draw: draw });
    function draw(g, w, H, f) {
      var wide = w > 560, pad = 12, i, cur = seq[c], live = !m.wait;
      if (!pull) {
        [['SCL', 70], ['SDA', 130]].forEach(function (r) { g.appendChild(tx(pad, r[1] + 4, r[0], 0, 'hd')); g.appendChild(ln(52, r[1] + 10, w, r[1] + 10, 'lr')); });
        g.appendChild(tx(pad, 32, wide ? 'Подтяжек нет: поднять линии нечем, на обеих ноль' : 'Поднять линии нечем: на обеих 0', 0, 'hd er')); return;
      }
      // лента: весь разговор блоками
      var sum = blk.reduce(function (a, b) { return a + b.w; }, 0), full = 35, u = (w - 2 * pad) / full, x = pad, y = 12, C = { m: ['a1', 'l1'], s: ['a3', 'l3'], n: ['ar', 'lr'] };
      blk.forEach(function (b, j) {
        var W = b.w * u - 3, o = C[b.who], on = live && cur.bl === j, q = m.wait && (b.t === 'A' || b.t === 'N');
        add(g, [rect(x, y, W, 34, 'fc', 5), rect(x, y, W, 34, (q ? 'fc' : o[0]) + ' ' + (q ? 'lu' : o[1]) + (on ? ' w3' : ' w1'), 5), tx(x + W / 2, y + 17 + f * .35, q ? '?' : wide && b.long || b.t, 'm', b.w > 3 ? 'mo' : on ? 'mo bo' : 'mo')]);
        x += b.w * u;
      });
      if (sum < 30) g.appendChild(tx(x + 8, y + 17 + f * .35, wide ? 'дальше разговора нет' : 'всё', 0, 'mu'));
      // осциллограмма байта, внутри которого стоит указатель
      var it = seq.filter(function (s) { return s.g === cur.g; }), n0 = seq.indexOf(it[0]), x0 = 46, un = (w - x0 - 8) / Math.max(11, it.length + .3), X = function (t) { return x0 + t * un; };
      var yd = y + 34 + f + 16, ch = yd + 9, cl = ch + 30, dh = cl + 20, dl = dh + 36, yn = dl + f + 10, stop = it.length;
      if (live) { g.appendChild(rect(X(c - n0), yd - f - 5, un, yn - yd + f + 12 + (wide ? 0 : f + 2), 'a4', 5)); }
      add(g, [tx(pad, ch + 21, 'SCL', 0, 'hd'), tx(pad, dh + 24, 'SDA', 0, 'hd')]);
      var sc = 'M' + X(-.15) + ' ' + (cur.g ? cl : ch), sd = { t: -.15, v: cur.g ? 0 : 1, who: 'm' };
      function clkTo(t, v) { sc += 'H' + L.r1(X(t)) + 'V' + (v ? ch : cl); }
      function data(t, v, who) {
        g.appendChild(pa('M' + L.r1(X(sd.t)) + ' ' + (sd.v ? dh : dl) + 'H' + L.r1(X(t)), sd.c || 'l1'));
        var cc = { m: 'l1', s: 'l3', n: 'lu da' }[who]; if (v !== sd.v) g.appendChild(pa('M' + L.r1(X(t)) + ' ' + (sd.v ? dh : dl) + 'V' + (v ? dh : dl), cc.replace(' da', '')));
        sd = { t: t, v: v, who: who, c: cc };
      }
      it.forEach(function (s, n) {
        var hid = m.wait && s.k === 'a';
        if (s.k === 'S') { data(n + .45, 0, 'm'); clkTo(n + .85, 0); }
        else if (s.k === 'R') { data(n + .1, 1, 'm'); clkTo(n + .32, 1); data(n + .56, 0, 'm'); clkTo(n + .85, 0); }
        else if (s.k === 'P') { if (m.wait) return; data(n + .08, 0, 'm'); clkTo(n + .35, 1); data(n + .66, 1, 'm'); }
        else {
          if (hid) stop = n; if (!hid) data(n + .08, s.v, s.who); else data(n + .08, sd.v, 'm');
          clkTo(n + .32, 1); clkTo(n + .78, 0); g.appendChild(tx(X(n + .55), yd, hid ? '?' : s.v, 'm', 'mo' + (live && n0 + n === c ? ' bo' : '')));
        }
      });
      if (!m.wait) data(it.length + .1, sd.v, 'm');
      sc += 'H' + L.r1(X(m.wait ? stop + 1 : it.length + .1)); g.appendChild(pa(sc, 'li'));
      // подписи под битами
      it.forEach(function (s, n) {
        var t = '', a = 'm', xx = X(n + .5);
        if (s.k === 'S') t = 'старт'; else if (s.k === 'R') t = wide ? 'снова старт' : 'Sr';
        else if (s.k === 'P') { t = m.wait ? '' : 'стоп'; if (!wide) { a = 'e'; xx = w - 5; } }
        else if (s.k === 'a') { t = m.wait ? '' : s.v ? 'NACK' : 'ACK'; if (!wide) xx += 4; }
        else if (s.what === 'adr') { if (s.i === 4) t = 'адрес ' + hex(adr); if (s.i === 0) { t = wide ? s.v ? 'чтение' : 'запись' : s.v ? 'R' : 'W'; if (!wide) xx -= 3; } }
        else if (s.i === 4) { t = s.what === 'reg' ? 'номер регистра 0xD0' : 'ответ датчика 0x60'; xx = X(n + 1); }
        if (t) g.appendChild(tx(xx, yn + (!wide && t === 'NACK' ? f + 3 : 0), t, a, s.who === 'n' ? 'er halo' : 'halo'));
      });
      if (wide) { var lx = w - pad; [['никто', 'lu da'], ['датчик', 'l3'], ['плата', 'l1']].forEach(function (z) { g.appendChild(tx(lx, H - 9, z[0], 'e', 'mu')); lx -= z[0].length * f * .56 + 12; g.appendChild(ln(lx - 22, H - 9 - f * .3, lx, H - 9 - f * .3, z[1])); lx -= 38; }); g.appendChild(tx(lx + 10, H - 9, 'На SDA говорит:', 'e', 'mu')); }
      else { lx = pad; g.appendChild(tx(lx, H - 9, 'На SDA:', 0, 'mu')); lx += 4.1 * f; [['плата', 'l1'], ['датчик', 'l3'], ['никто', 'lu da']].forEach(function (z) { g.appendChild(ln(lx, H - 9 - f * .3, lx + 20, H - 9 - f * .3, z[1])); g.appendChild(tx(lx + 25, H - 9, z[0], 0, 'mu')); lx += 34 + z[0].length * f * .56; }); }
    }

    function tell() {
      if (!pull) return 'Плата умеет только прижать линию к земле или отпустить её. Поднимает линию резистор, а его нет. HAL видит нули и считает, что шину кто-то занял.';
      var s = seq[c], one = s.v ? 'единица: ' : 'ноль: ', act = s.who === 's' ? (s.v ? 'датчик отпустил SDA, вверх её тянет резистор' : 'датчик прижал SDA к земле') : (s.v ? 'плата отпустила SDA, вверх её тянет резистор' : 'плата прижала SDA к земле');
      if (s.k === 'S') return '<b>Старт.</b> SCL вверху, а плата опускает SDA. Все на шине просыпаются и слушают.';
      if (s.k === 'R') return '<b>Повторный старт.</b> SDA падает при высоком SCL. Шину плата не отпускает: номер регистра назван, теперь она будет читать.';
      if (s.k === 'P') return ok ? '<b>Стоп.</b> SCL вверху, SDA поднимается. Шина свободна, функция вернёт <code>HAL_OK</code>.' : '<b>Стоп.</b> Говорить не с кем, плата освобождает шину. Функция вернёт <code>HAL_ERROR</code>, код ошибки 0x04.';
      if (s.k === 'a') {
        if (s.who === 'n') return '<b>Девятый такт, NACK.</b> Плата отпустила SDA и ждёт. Устройства с адресом ' + hex(adr) + ' на шине нет, линию никто не прижал, и на ней единица.';
        if (s.of === 'data') return '<b>NACK от платы.</b> Байт она получила. Единица здесь значит «больше не нужно», и датчик отпускает линию.';
        return '<b>Девятый такт, ACK.</b> Плата отпустила SDA, а датчик прижал её к земле: «' + (s.of === 'reg' ? 'номер регистра принял' : 'я здесь') + '».';
      }
      if (s.what === 'adr') return s.i ? '<b>Адрес, бит ' + (8 - s.i) + ' из 7,</b> ' + one + act + '.' : s.v ? '<b>Восьмой бит, 1:</b> дальше плата будет читать.' : '<b>Восьмой бит, 0:</b> дальше плата будет писать.';
      if (s.what === 'reg') return '<b>Номер регистра, бит ' + s.i + ',</b> ' + one + act + '.';
      return '<b>Ответ, бит ' + s.i + ',</b> ' + one + act + '. Такты всё равно даёт плата.';
    }

    var ms = h('p', { class: 'lm-ms lm-m3' }), bs = h('div', { class: 'lm-bs lm-bs3' });
    function go(x) { c = L.clamp(x, 0, seq.length - 1); sl.set(c); up(); m.say(ms.textContent); m.changed(); }
    var back = L.btn('Назад', function () { go(c - 1); }), next = L.btn('Дальше', function () { go(c + 1); }, 'lm-main'), jump = L.btn('До ответа', function () { var i = c + 1; while (i < seq.length - 1 && seq[i].k !== 'a') i++; go(i); });
    add(bs, [back, next, jump]);
    sl = m.slider({ label: 'Шаг разговора', min: 0, max: seq.length - 1, step: 1, v: 0, nofield: true, fmt: function (v) { return (v + 1) + ' из ' + seq.length; }, set: function (v) { c = v; up(); } });
    var pa1 = m.pick({ label: 'Адрес в вызове HAL', v: arg, list: Object.keys(CALL).map(function (k) { return [k, h('code', {}, CALL[k][0])]; }), set: function (v) { arg = v; c = 0; re(); } });
    var ps = m.pick({ label: 'Вывод SDO датчика соединён', v: sdo, list: [[0, ['с землёй', h('small', {}, 'адрес 0x76')]], [1, ['с 3,3 В', h('small', {}, 'адрес 0x77')]]], set: function (v) { sdo = v; c = 0; re(); } });
    var fp = m.flip({ label: 'Резисторы подтяжки на месте', v: pull, set: function (v) { pull = v; up(); } });
    var fc = L.facts([['call', 'Вызов', 'lm-all lm-cd'], ['byte', 'Первый байт на проводе', 'lm-w2'], ['ret', 'Что вернёт функция', 'lm-w2']]);
    m.put(st.el, ms, m.row('lm-2', bs, sl), m.row('lm-2', pa1, ps), m.row(fp), fc.el);
    function re() { build(); sl.max(seq.length - 1); sl.set(c); up(); }
    function up() {
      ms.innerHTML = tell(); ms.classList.toggle('lm-bad', !pull || seq[c].who === 'n');
      back.disabled = !pull || c === 0; next.disabled = jump.disabled = !pull || c === seq.length - 1; sl.show(pull);
      fc.set('call', 'HAL_I2C_Mem_Read(&hi2c1, ' + CALL[arg][0] + ', 0xD0, I2C_MEMADD_SIZE_8BIT, &id, 1, 50);');
      var a = CALL[arg][1] & 0xFE;
      fc.set('byte', pull ? hex(a) + ' = ' + bin(a) + '<small>адрес ' + hex(adr) + ' и бит записи</small>' : 'не ушёл');
      fc.set('ret', !pull ? 'не HAL_OK<small>ошибка 0x20: шина занята</small>' : ok ? 'HAL_OK<small>id = 0x60, это BME280</small>' : 'HAL_ERROR<small>ошибка 0x04: никто не ответил</small>'); fc.bad('ret', !pull || !ok);
      st.draw();
    }
    m.task('raw', function () { return pull && arg === 'b' && c >= 9; });
    m.task('alt', function () { return pull && sdo === 1 && ok && c >= 9; });
    m.task('last', function () { return pull && ok && c >= seq.length - 2; });
    up();
    return { reset: function () { arg = 'a'; sdo = 0; pull = true; c = 0; pa1.set(arg); ps.set(sdo); fp.set(pull); re(); }, wake: function (first) { if (first) { c = 0; } up(); } };
  }

  /* ---------------------------------------------------------------- SPI: кольцо из двух регистров */
  function ring() {
    var M, S, n, cs, ask, sent, got, a = 0, todo = 0, log;
    function bits(b, who) { var r = []; for (var i = 7; i >= 0; i--) r.push({ v: b >> i & 1, w: who }); return r; }
    function val(r) { return r.reduce(function (s, x) { return s * 2 + x.v; }, 0); }
    function init() { M = bits(0xD0, 'm'); S = bits(0, 's'); n = 0; cs = 0; ask = -1; sent = []; got = []; a = todo = 0; log = ''; }
    init();
    var st = m.stage({ label: 'Два сдвиговых регистра, соединённых проводами MOSI и MISO в кольцо', h: function (w, f) { return 2 * f + 174; }, draw: draw });
    function draw(g, w, H, f) {
      var ce = Math.min(56, Math.floor((w - 84) / 8)), W = ce * 8, x = Math.round((w - W) / 2), ch = 40, y1 = f + 19, ym = y1 + ch + 19, y2 = ym + f + 21, yb = y2 + ch + 19, id = 'lmr' + m.el.id;
      add(g, h('defs', {}, h('clipPath', { id: id + 'a' }, h('rect', { x: x, y: y1, width: W, height: ch })), h('clipPath', { id: id + 'b' }, h('rect', { x: x, y: y2, width: W, height: ch }))));
      var mosi = pa('M' + x + ' ' + (y1 + ch / 2) + 'H' + (x - 27) + 'V' + yb + 'H' + (x + W + 27) + 'V' + (y2 + ch / 2) + 'H' + (x + W + 3), 'l2'), miso = pa('M' + x + ' ' + (y2 + ch / 2) + 'H' + (x - 14) + 'V' + ym + 'H' + (x + W + 14) + 'V' + (y1 + ch / 2) + 'H' + (x + W + 3), 'l3' + (cs ? ' da' : ''));
      add(g, [mosi, miso, pa('M' + (x + W + 10) + ' ' + (y2 + ch / 2 - 5) + 'l-7 5l7 5', 'l2'), pa('M' + (x + W + 10) + ' ' + (y1 + ch / 2 - 5) + 'l-7 5l7 5', 'l3')]);
      add(g, [tx(w / 2, ym + f * .35, 'MISO', 'm', 'hd halo'), tx(w / 2, yb + f * .35, 'MOSI', 'm', 'hd halo')]);
      function reg(r, y, clip, dim) {
        g.appendChild(rect(x, y, W, ch, 'fc', 6)); var in_ = h('g', { 'clip-path': 'url(#' + id + clip + ')' });
        if (r) r.forEach(function (b, i) { var X = x + (i - a) * ce; add(in_, [rect(X, y, ce, ch, b.w === 'm' ? 'a2' : 'a3'), i ? ln(X, y, X, y + ch, 'ax2') : null, tx(X + ce / 2, y + ch / 2 + f * .38, b.v, 'm', 'lg mo')]); });
        else in_.appendChild(tx(x + W / 2, y + ch / 2 + f * .35, 'пусто', 'm', 'mu'));
        add(g, [in_, h('rect', { x: x, y: y, width: W, height: ch, rx: 6, class: dim ? 'lu da' : 'li' })]);
      }
      reg(M, y1, 'a'); reg(S, y2, 'b', cs);
      g.appendChild(tx(x, y1 - 8, 'Регистр в STM32', 0, 'hd')); g.appendChild(tx(x, y2 - 8, 'Регистр в датчике', 0, 'hd'));
      g.appendChild(tx(x + W, y1 - 8, !M ? '' : n === 8 ? 'принято ' + hex(val(M)) : n ? 'такт ' + n + ' из 8' : 'уйдёт ' + hex(val(M)), 'e', n === 8 ? 'bo' : 'mu')); g.appendChild(tx(x + W, y2 - 8, (cs ? 'CS вверху' : 'CS внизу') + (W > 330 ? cs ? ', не слушает' : ', слушает' : ''), 'e', 'mu halo'));
      if (a > 0) [[mosi, M[0], 'fc l2'], [miso, S[0], 'fc l3']].forEach(function (z) { var p = z[0].getPointAtLength(z[0].getTotalLength() * a); add(g, [h('circle', { cx: L.r1(p.x), cy: L.r1(p.y), r: 13, class: z[2] }), tx(p.x, p.y + f * .36, z[1].v, 'm', 'mo bo mv')]); });
    }
    // один такт: крайние левые биты меняются местами через провода
    function shift() {
      var x = M[0], y = S[0]; M = M.slice(1).concat({ v: y.v, w: 's' }); S = S.slice(1).concat({ v: x.v, w: 'm' }); n++;
      if (n < 8) return; sent.push(val(S)); got.push(val(M)); log += 'x';
      if (ask < 0) ask = val(S);
    }
    var lp = m.loop(function (dt) { a += dt * (todo > 1 ? 4.5 : 3); if (a >= 1) { a = 0; shift(); todo--; up(); if (!todo) lp.play(false); } else st.draw(); });
    function run(k) { if (cs || n > 7 || !M || todo) return; if (m.calm) { while (k--) shift(); up(); } else { todo = k; lp.play(true); up(); } }
    function load(b) { M = bits(b, 'm'); S = bits(ask >= 0 && sent.length && (ask | 0) === 0xD0 && got.length === 1 ? 0x60 : 0, 's'); n = 0; up(); }
    var one = L.btn('Такт', function () { run(1); }, 'lm-main'), all = L.btn('До конца байта', function () { run(8 - n); }), l1 = L.btn([h('code', {}, '0xD0'), ' вопрос'], function () { load(0xD0); }), l2 = L.btn([h('code', {}, '0xFF'), ' пустышка'], function () { load(0xFF); });
    var cb = L.btn('Поднять CS', function () { if (!cs) { cs = 1; todo = 0; a = 0; lp.play(false); if (sent.length || n) log += '|'; ask = -1; sent = []; got = []; M = null; S = bits(0, 's'); n = 8; hist.push(0); } else { cs = 0; } up(); });
    var hist = [], ms = h('p', { class: 'lm-ms lm-m3' }), fc = L.facts([['s', 'Отправлено, пока CS внизу', 'lm-w2'], ['g', 'Принято за эти же такты', 'lm-w2']]);
    m.put(st.el, ms, m.row('lm-2', h('div', {}, h('p', { class: 'lm-lb' }, 'Такты даёт только плата'), h('div', { class: 'lm-bs' }, one, all)), h('div', {}, h('p', { class: 'lm-lb' }, 'Положить следующий байт'), h('div', { class: 'lm-bs' }, l1, l2)), h('div', {}, h('p', { class: 'lm-lb' }, 'Линия CS'), h('div', { class: 'lm-bs' }, cb))), fc.el);
    var row = function (l) { return l.length ? l.map(hex).join('  ') : '–'; };
    function up() {
      var bz = todo > 0, i = got.length - 1, t;
      one.disabled = all.disabled = cs || n > 7 || !M || bz; l1.disabled = l2.disabled = cs || n < 8 || bz; cb.textContent = cs ? 'Опустить CS' : 'Поднять CS';
      fc.set('s', row(sent)); fc.set('g', row(got));
      if (cs) t = 'CS вверху: разговор закончен, вопрос датчик забыл. Опустите CS, и начнётся новый.';
      else if (!M) t = 'CS внизу, датчик слушает. Положите байт: первый он поймёт как номер регистра.';
      else if (n < 8) t = n ? 'Ушло ' + n + ' и пришло ' + n + '. Каждый такт сдвигает оба регистра на одну ячейку.' : got.length ? (val(S) ? 'Датчик положил в регистр ответ, 0x60. Чтобы он приехал, нужны восемь тактов.' : 'Байт положен. Датчику пока сказать нечего, у него нули.') : 'Плата положила ' + (val(M) === 0xD0 ? 'вопрос 0xD0' : 'пустышку 0xFF') + '. Датчик ещё ничего не знает, у него нули.';
      else if (got[i] === 0x60) t = 'Пришло 0x60: это BME280. Пустышка нужна была только ради восьми тактов.';
      else if (!i) t = ask === 0xD0 ? 'Вопрос дошёл, а принятый байт – ещё не ответ: пока ехал вопрос, датчик не знал, о чём его спросят. Положите следующий байт.' : 'Датчик принял 0xFF за номер регистра. Там ничего нет, ответа 0x60 не будет.';
      else t = 'Обмен прошёл. Номер модели датчик уже отдал, дальше у него нули.';
      ms.textContent = t; st.draw(); m.changed();
    }
    m.task('swap', function () { return got.length && sent[0] === 0xD0; });
    m.task('get', function () { return got[1] === 0x60; });
    m.task('cs', function () { if (got.length === 1 && sent[0] === 0xD0) hist = [1]; return hist[0] === 1 && hist[1] === 0 && got.length === 1 && sent[0] === 0xFF; });
    up();
    return { reset: function () { lp.play(false); init(); hist = []; up(); } };
  }

  /* ---------------------------------------------------------------- SPI: режимы */
  function mode() {
    var b = 0x21, mm = 0, sm = 1, lsb = 0, late = 1, R;
    // бит k занимает на проводе клетку от k до k + 1. Плата меняет его на одном фронте, а верный фронт для чтения стоит посередине клетки
    function calc() {
      var pol = mm >> 1, pha = mm & 1, w = [], i, r = 0, up = sm === 0 || sm === 3, good = (mm === 0 || mm === 3) === up, at = [], v = [];
      for (i = 0; i < 8; i++) w.push(b >> (lsb ? i : 7 - i) & 1);
      for (i = 0; i < 8; i++) { var k = good ? i : pha ? (late ? i : i - 1) : (late ? i + 1 : i); at.push(good ? i + .5 : pha ? i : i + 1); v.push(k < 0 || k > 7 ? 0 : w[k]); r = r * 2 + v[i]; }
      R = { w: w, v: v, at: at, good: good, r: r, pol: pol, pha: pha };
    }
    calc();
    var st = m.stage({ label: 'Такт SCK, биты на MOSI и моменты чтения', h: function (w, f) { return m.wait ? f + 124 : 3 * f + 148; }, draw: draw });
    function draw(g, w, H, f) {
      var x0 = 58, u = (w - x0 - 12) / 9, X = function (t) { return x0 + (t + .5) * u; }, hi = 24, lo = 58, yc = 92, i, lv = function (v) { return v ? hi : lo; };
      add(g, [tx(12, 46, 'SCK', 0, 'hd'), tx(12, yc + 16 + f * .35, 'MOSI', 0, 'hd')]);
      var d = 'M' + L.r1(X(-.5)) + ' ' + lv(R.pol);
      for (i = 0; i < 8; i++) d += 'H' + L.r1(X(i + (R.pha ? 0 : .5))) + 'V' + lv(!R.pol) + 'H' + L.r1(X(i + (R.pha ? .5 : 1))) + 'V' + lv(R.pol);
      g.appendChild(pa(d + 'H' + L.r1(X(8.5)), 'l1'));
      R.w.forEach(function (v, k) { add(g, [rect(X(k) + 1.5, yc, u - 3, 32, 'a2', 4), rect(X(k) + 1.5, yc, u - 3, 32, 'l2 w1', 4), tx(X(k + .5), yc + 16 + f * .36, v, 'm', 'mo lg')]); });
      if (m.wait) return;
      var yv = yc + 32 + f + 14;
      R.at.forEach(function (t, k) {
        var x = L.r1(X(t)), ok = R.good; add(g, [pa('M' + x + ' ' + (hi + 8) + 'V' + (yc + 34) + 'm-5 -7l5 7l5 -7', (ok ? 'l3' : 'lr')), tx(x, yv, R.v[k], 'm', 'mo bo' + (ok ? '' : ' er'))]);
      });
      g.appendChild(tx(12, yv + f + 14, 'Приёмник прочитал ' + hex(R.r) + (R.good ? lsb ? ', задом наперёд' : ', верно' : R.r === b ? ', но это везение' : ''), 0, R.good && !lsb ? 'hd' : 'hd er'));
    }
    var modes = [0, 1, 2, 3].map(function (i) { return [i, String(i), 'режим ' + i]; });
    var pm = m.pick({ label: 'Режим платы', v: mm, list: modes, set: function (v) { mm = v; up(); } }), ps = m.pick({ label: 'Режим приёмника', v: sm, list: modes, set: function (v) { sm = v; up(); } });
    var po = m.pick({ label: 'Какой бит плата шлёт первым', v: lsb, list: [[0, ['старший', h('small', {}, 'MSB first')]], [1, ['младший', h('small', {}, 'LSB first')]]], set: function (v) { lsb = v; up(); } });
    var pl = m.pick({ label: 'На этом фронте бит меняется. Приёмник успел прочитать', v: late, list: [[1, 'уже новый бит'], [0, 'ещё старый бит']], set: function (v) { late = v; up(); } });
    var sb = m.slider({ label: 'Байт', min: 0, max: 255, step: 1, v: b, text: true, fmt: hex, parse: function (s) { s = s.trim().replace(/^0x/i, ''); return /^[0-9a-f]{1,2}$/i.test(s) ? parseInt(s, 16) : NaN; }, set: function (v) { b = v; up(); } });
    var fc = L.facts([['t', 'Отправлено', 'lm-w2'], ['r', 'Прочитано', 'lm-w2'], ['c', 'Настройка платы в CubeMX', 'lm-all']]), ms = h('p', { class: 'lm-ms' }), prow = m.row(pl);
    m.put(st.el, m.row('lm-2', pm, ps), prow, m.row('lm-2', sb, po), fc.el, ms);
    function up() {
      calc(); prow.hidden = R.good;
      fc.set('t', hex(b) + ' = ' + bin(b)); fc.set('r', hex(R.r) + ' = ' + bin(R.r)); fc.bad('r', R.r !== b);
      fc.set('c', 'Clock Polarity ' + (R.pol ? 'High' : 'Low') + ', Clock Phase ' + (R.pha ? '2' : '1') + ' Edge, First Bit ' + (lsb ? 'LSB' : 'MSB'));
      ms.className = 'lm-ms' + (R.good && !lsb ? '' : ' lm-bad');
      ms.textContent = !R.good ? 'Плата меняет бит на том же фронте, на котором приёмник читает. Успеет новый бит или прочитается старый, решают наносекунды. Такая пара режимов не работает.'
        : lsb ? 'Фронты верные, а порядок битов разный: приёмник считает первый бит старшим.'
        : mm === sm ? 'Приёмник читает посередине бита, линия давно успокоилась.' : 'Режимы разные, а фронт чтения один и тот же: оба читают на ' + (sm === 0 || sm === 3 ? 'подъёме' : 'спаде') + '. Отличается только покой SCK.';
      st.draw();
    }
    m.task('pair', function () { return mm === 0 && sm === 3; });
    m.task('half', function () { return !lsb && b > 1 && R.r === b >> 1; });
    m.task('lsb', function () { return R.good && lsb && b === 0xD0; });
    up();
    return { reset: function () { b = 0x21; mm = 0; sm = 1; lsb = 0; late = 1; pm.set(mm); ps.set(sm); po.set(lsb); pl.set(late); sb.set(b); up(); }, wake: up };
  }
});
