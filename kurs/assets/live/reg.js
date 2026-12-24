/* Регистры и биты. v: hex - биты и шестнадцатеричное число, con - регистр, который зажигает светодиод (урок 1.2, ответы как у прошивки explorer),
   mask - действия с одним битом (урок 1.5), field - поле из двух битов в MODER (урок 6.2). */
LIVE.def('reg', function (m) {
  'use strict';
  var L = LIVE, h = L.h, ru = L.ru, tx = L.tx, ln = L.ln, pa = L.pa;
  var hex = function (v, n) { var s = (v >>> 0).toString(16).toUpperCase(); while (s.length < n) s = '0' + s; return s; };
  var bin = function (v, n) { var s = ''; for (var i = n - 1; i >= 0; i--) s += (v >>> i & 1) + (i && i % 4 === 0 ? ' ' : ''); return s; };
  // ячейка бита: кнопка, если её можно нажать
  function cell(i, f) {
    var ends = i % 4 === 3 ? ' lm-a' : i % 4 ? '' : ' lm-z', b = h(f ? 'button' : 'span', { class: 'lm-bit' + ends }), n = h('small', {}, String(i)), t = document.createTextNode('0'); b.appendChild(n); b.appendChild(t); if (f) b.addEventListener('click', f);
    return { el: b, set: function (v, c) { t.data = v == null ? '·' : v ? '1' : '0'; b.className = 'lm-bit' + ends + (v ? ' lm-one' : '') + (c ? ' ' + c : ''); if (f) { b.setAttribute('aria-pressed', !!v); b.setAttribute('aria-label', 'Бит ' + i + (v ? ', единица' : ', ноль')); } } };
  }
  return m.v === 'con' ? con() : m.v === 'mask' ? mask() : m.v === 'field' ? field() : hexm();

  function hexm() {
    var N = 16, x = 0x20, cs = [], hs = [], box = h('div', { class: 'lm-nbs lm-h4' });
    for (var k = N / 4 - 1; k >= 0; k--) (function (k) {
      var nb = h('div', { class: 'lm-nb' }); for (var i = k * 4 + 3; i >= k * 4; i--) (function (i) { cs[i] = cell(i, function () { x ^= 1 << i; show(); m.changed(); }); nb.appendChild(cs[i].el); })(i);
      hs[k] = h('p', { class: 'lm-hx' }); nb.appendChild(hs[k]); box.appendChild(nb);
    })(k);
    var hx = m.slider, f = field1('Шестнадца\u00adтеричное', function () { return '0x' + hex(x, 4); }, function (t) { t = t.trim().replace(/^0x/i, ''); return /^[0-9a-f]{1,4}$/i.test(t) ? parseInt(t, 16) : NaN; }), d = field1('Десятичное', function () { return String(x); }, function (t) { var v = L.read(t); return v >= 0 && v < 65536 && v === Math.floor(v) ? v : NaN; });
    function field1(l, get, put) {
      var id = 'lmr' + Math.random().toString(36).slice(2, 8), i = h('input', { type: 'text', id: id, class: 'lm-n', autocomplete: 'off', spellcheck: 'false', autocapitalize: 'off' });
      i.addEventListener('change', function () { var v = put(i.value); if (!isNaN(v)) x = v; show(); m.changed(); }); i.addEventListener('focus', function () { i.select(); }); i.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); i.blur(); } });
      return { el: h('div', { class: 'lm-s' }, h('label', { for: id }, l), h('span', { class: 'lm-v' }, i)), show: function () { i.value = get(); } };
    }
    var out = L.facts([['ones', 'Единицы стоят в битах', 'lm-w2'], ['sum', 'Почему столько', 'lm-all lm-cd']]);
    function show() {
      for (var i = 0; i < N; i++) cs[i].set(x >> i & 1); for (i = 0; i < 4; i++) hs[i].innerHTML = '<small>' + bin(x >> i * 4 & 15, 4) + ' это</small>' + hex(x >> i * 4 & 15, 1);
      f.show(); d.show(); var on = []; for (i = 15; i >= 0; i--) if (x >> i & 1) on.push(i);
      out.set('ones', on.length ? on.join(', ') : 'нигде'); out.set('sum', on.length ? on.map(function (b) { return ru(1 << b); }).join(' + ') + (on.length > 1 ? ' = ' + ru(x) : '') : '0'); m.say('Число 0x' + hex(x, 4) + ', десятичное ' + x);
    }
    m.put(box, m.row('lm-2', f, d), m.row('lm-1', h('div', { class: 'lm-bs' }, L.btn('Все нули', function () { x = 0; show(); m.changed(); }), L.btn('Прибавить 1', function () { x = x + 1 & 0xffff; show(); m.changed(); }), L.btn('Сдвинуть влево', function () { x = x << 1 & 0xffff; show(); m.changed(); }))), out.el); show();
    m.task('b13', function () { return x === 0x2000; }); m.task('h', function () { return x === 0x48; }); m.task('ff', function () { return x === 0xff; });
    return { reset: function () { x = 0x20; show(); } };
  }

  /* регистр, который зажигает светодиод. Ответы консоли: explorer.c из папки Код/Урок_02 */
  function con() {
    var BD = {
      f4: { n: 'NUCLEO-F446RE', led: 'LD2', p: 'PA5', port: 'A', odr: 0x40020014, bit: 5, idr: 0x40020810, on: 0, tap: 0x40023830, tb: 0, t0: 5, tn: 'RCC AHB1ENR', top: 0x20020000, pc: 0x080032A1, hello: 0x0800428C, uid: 0x1FFF7A10, ram: 0x20000, clk: [['core    ', 84], ['HCLK    ', 84], ['APB1 bus', 42], ['APB2 bus', 84]] },
      g0: { n: 'NUCLEO-G071RB', led: 'LD4', p: 'PA5', port: 'A', odr: 0x50000014, bit: 5, idr: 0x50000810, on: 0, tap: 0x40021034, tb: 0, t0: 5, tn: 'RCC IOPENR', top: 0x20009000, pc: 0x08002FD9, hello: 0x08004526, uid: 0x1FFF7590, ram: 0x9000, clk: [['core    ', 64], ['HCLK    ', 64], ['APB bus ', 64]] },
      h7: { n: 'NUCLEO-H743ZI2', led: 'LD1', p: 'PB0', port: 'B', odr: 0x58020414, bit: 0, idr: 0x58020810, on: 1, tap: 0x580244E0, tb: 1, t0: 14, tn: 'RCC AHB4ENR', top: 0x20020000, pc: 0x08003485, hello: 0x08005031, uid: 0x1FF1E800, ram: 0x20000, clk: [['core    ', 400], ['HCLK    ', 200], ['APB1 bus', 100], ['APB2 bus', 100]] }
    };
    var key = 'f4', B, odr, tap, btn, ram, dead, t0, hist = [], hp = 0, did = {}, lit = null;
    function boot() { B = BD[key]; odr = 0; tap = B.t0; dead = false; t0 = Date.now(); if (!ram) ram = {}; }
    boot(); btn = false;
    var open = function () { return tap >> B.tb & 1; }, openC = function () { return tap >> 2 & 1; }, idr = function () { return openC() ? ((btn ? B.on : 1 - B.on) << 13) : 0; }, sec = function () { return Math.floor((Date.now() - t0) / 1000); };
    var hello = [0x48, 0x65, 0x6C, 0x6C, 0x6F, 0x20, 0x66, 0x72, 0x6F, 0x6D, 0x20, 0x46, 0x6C, 0x61, 0x73, 0x68, 0x21, 0], uid = [0x28, 0, 0x34, 0, 9, 0x51, 0x38, 0x34, 0x36, 0x38, 0x37, 0x37];
    var SEC = 0x200001D4;                                                           // где лежит seconds у F446RE
    // байт памяти: null - на плате там что-то есть, но здесь не изображено, undefined - адреса нет
    function byte(a) {
      var w = function (v) { return v >>> (a & 3) * 8 & 255; }, q = (a & ~3) >>> 0;
      if (a >= 0x20000000 && a < 0x20000000 + B.ram) { if (key === 'f4' && q === SEC && ram[q] == null) return w(sec()); if (key === 'f4' && q === SEC) return w(ram[q].v + Math.floor((Date.now() - ram[q].t) / 1000)); return ram[q] == null ? 0 : w(ram[q].v); }
      if (q === 0x08000000) return w(B.top); if (q === 0x08000004) return w(B.pc);
      if (a >= B.hello && a < B.hello + hello.length) return hello[a - B.hello]; if (a >= B.uid && a < B.uid + 12) return uid[a - B.uid];
      if (q === B.odr) return open() ? w(odr) : 0; if (q === B.idr) return w(idr()); if (q === B.tap) return w(tap); if (q === B.odr + 4) return 0;
      if (a >= 0x08000000 && a < 0x08200000 || a >= 0x1FF00000 && a < 0x20000000 || a >= 0x40000000 && a < 0x60000000 || a >= 0xE0000000) return null; return undefined;
    }
    function rd(a) { var v = 0; for (var i = 0; i < 4; i++) { var b = byte(a + i); if (b == null) return b; v += b * Math.pow(256, i); } return v; }
    function wr(a, v) {
      v = v >>> 0; if (a === B.odr) { if (open()) odr = v & 0xffff; else did.lost = 1; } else if (a === B.odr + 4) { if (open()) odr = (odr & ~(v >>> 16) | v) & 0xffff; } else if (a === B.tap) tap = v & 0x7ff;
      else if (a >= 0x20000000 && a < 0x20000000 + B.ram) ram[a] = { v: v, t: Date.now() }; else if (a >= 0x08000000 && a < 0x08200000 || a === B.idr) { /* только для чтения */ } else { var r = rd(a); return r === undefined ? r : r === null ? null : 0; } return 0;
    }
    /* ---- окно порта ---- */
    var pre = h('pre', { class: 'lm-con', tabindex: '0', 'aria-label': 'Окно порта' }), inp = h('input', { type: 'text', 'aria-label': 'Команда', placeholder: 'команда, например help', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'send' });
    function put(t, c) { pre.appendChild(c ? h(c, {}, t) : document.createTextNode(t)); while (pre.childNodes.length > 120) pre.removeChild(pre.firstChild); pre.scrollTop = pre.scrollHeight; }
    function hi() { pre.textContent = ''; put('=== Memory explorer, ' + B.n + ' ===\nType help and press Enter.\n'); }
    function word(a, v) { put('  [' + hex(a, 8) + '] = 0x' + hex(v, 8) + ' = ' + (v >>> 0) + '\n  bits: ' + bin(v, 32) + '\n'); }
    var A8 = function (s, n) { while (s.length < n) s += ' '; return s; };
    function run(line) {
      put('> '); put(line + '\n', 'b'); if (dead) return put('Программа стоит. Нажмите RESET.\n', 'i');
      var p = line.trim().split(/\s+/), c = p[0], a = p[1] ? parseInt(p[1].replace(/^0x/i, ''), 16) : NaN, v = p[2] ? parseInt(p[2].replace(/^0x/i, ''), 16) : NaN; if (!c) return; if (p[1] && isNaN(a)) a = 0; if (p[2] && isNaN(v)) v = 0;
      if (c === 'help') put('  where        where the program and its variables live\n  r ADDR       read 4 bytes\n  w ADDR VALUE write 4 bytes\n  d ADDR       show 64 bytes as numbers and letters\n  clock        show frequencies\n  help         this list\n');
      else if (c === 'where') { var w = function (t, x, n) { return '  ' + A8(t, 14) + ' ' + hex(x, 8) + '  ' + n + '\n'; }; put((key === 'f4' ? w('main()', 0x08002D60, 'Flash, program code') : '') + w('text hello', B.hello, 'Flash, constant') + (key === 'f4' ? w('seconds', SEC, 'RAM, variable') + w('local', 0x2001FFA0, 'RAM, variable on the stack') : '') + w(B.led, B.odr, 'GPIO' + B.port + ' ODR, bit ' + B.bit + ': the LED switch') + w('B1', B.idr, 'GPIOC IDR, bit 13: ' + B.on + ' = pressed')); }
      else if (c === 'clock') put(B.clk.map(function (x) { return '  ' + x[0] + ' ' + x[1] + ' MHz\n'; }).join(''));
      else if (isNaN(a)) put('  ? type help\n');
      else if (c === 'd') {
        var o = '', un = false; for (var i = 0; i < 4 && !un; i++) { var s = '', l = ''; for (var j = 0; j < 16; j++) { var b = byte(a + i * 16 + j); if (b === undefined) { un = true; break; } s += (b === null ? '··' : hex(b, 2)) + ' '; l += b === null ? '·' : b >= 32 && b < 127 ? String.fromCharCode(b) : '.'; } if (!un) o += '  ' + hex(a + i * 16, 8) + '  ' + s + ' ' + l + '\n'; }
        put(o); if (un) fault(); else if (/·/.test(o)) put('Точки посередине строки: эти байты есть на плате, а в модели их нет.\n', 'i');
      } else if (a % 4) put('  address must end with 0, 4, 8 or C\n');
      else if (c === 'r' || c === 'w' && !isNaN(v)) {
        var bad = c === 'w' ? wr(a, v) : 0, z = rd(a); if (z === undefined) fault(); else if (z === null || bad === null) put('Этого регистра в модели нет. На плате прошивка ответит.\n', 'i'); else { word(a, z); if (a === B.idr && c === 'r' && btn) did.key = 1; }
      } else put('  ? type help\n');
      show(); m.changed();
    }
    function fault() { dead = true; put('\n  HARD FAULT: there is nothing at this address.\n  The program has stopped. Press the black RESET button.\n'); }
    function send() { var t = inp.value; if (!t.trim()) return; hist.push(t); hp = hist.length; inp.value = ''; run(t); }
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); send(); } else if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && hist.length) { e.preventDefault(); hp = L.clamp(hp + (e.key === 'ArrowUp' ? -1 : 1), 0, hist.length); inp.value = hist[hp] || ''; } });

    /* ---- рисунок: три регистра, светодиод и кнопка ---- */
    var st = m.stage({
      label: 'Три регистра и то, что к ним подключено на плате',
      h: function (w, f) { return 330 + (f - 15) * 14; },
      draw: function (g, w, H, f) {
        var x0 = 16, cw = (w - 32) / 16, big = cw > 30, y = 12 + f, X = function (b) { return x0 + (15.5 - b) * cw; };
        function row(name, a, v, marks, note) {
          L.add(g, [tx(x0, y, name, 0, 'hd'), tx(w - 16, y, hex(a, 8), 'e', 'mo mu')]); var t = y + 9;
          for (var b = 15; b >= 0; b--) {
            var one = v >> b & 1, mk = marks[b];
            g.appendChild(h('rect', { x: L.r1(x0 + (15 - b) * cw), y: t, width: L.r1(cw), height: 30, class: one ? 'fi' : 'fc' })); g.appendChild(h('rect', { x: L.r1(x0 + (15 - b) * cw), y: t, width: L.r1(cw), height: 30, class: 'ax2' }));
            g.appendChild(h('text', { x: L.r1(X(b)), y: t + 21, 'text-anchor': 'middle', class: 'mo bo', style: one ? 'fill:var(--card)' : 'fill:var(--mut)' }, String(one)));
          }
          for (b in marks) g.appendChild(h('rect', { x: L.r1(x0 + (15 - b) * cw), y: t, width: L.r1(cw), height: 30, class: 'l2 w3' }));
          y = t + 30; return t;
        }
        // кран
        var mk = {}; mk[B.tb] = 1; row(big ? 'Кран портов, ' + B.tn : B.tn, B.tap, tap, mk);
        L.add(g, [pa('M' + L.r1(X(B.tb)) + ' ' + (y + 2) + 'v' + (4 + f * .6), 'l2'), tx(X(B.tb) - 9, y + 9 + f, open() ? 'порт ' + B.port + ': такты идут' : 'порт ' + B.port + ': такты закрыты', 'e', open() ? '' : 'er')]);
        // светодиод
        y += 36 + f; mk = {}; mk[B.bit] = 1; row(big ? 'Выходы порта ' + B.port + ', GPIO' + B.port + ' ODR' : 'GPIO' + B.port + ' ODR', B.odr, open() ? odr : 0, mk);
        var lx = L.clamp(X(B.bit), 40, w - 40), on = odr >> B.bit & 1; L.add(g, [pa('M' + L.r1(X(B.bit)) + ' ' + (y + 2) + 'V' + (y + 18), 'l2')]); L.led(g, lx, y + 34, 14, on ? 1 : 0); lit = on;
        g.appendChild(tx(lx - 26, y + 39, (w > 480 ? 'бит ' + B.bit + ' – ножка ' : '') + B.p + ' – ' + B.led + (on ? ' горит' : ' погашен'), 'e', on ? 'bo' : ''));
        // кнопка
        y += 58 + f; mk = {}; mk[13] = 1; row(big ? 'Входы порта C, GPIOC IDR' : 'GPIOC IDR', B.idr, idr(), mk);
        var bx = Math.max(34, X(13)); L.add(g, [pa('M' + L.r1(X(13)) + ' ' + (y + 2) + 'V' + (y + 17), 'l2'), h('circle', { cx: bx, cy: y + 34, r: 15, class: 'ax2 fo' }), h('circle', { cx: bx, cy: y + 34, r: btn ? 8 : 10.5, class: 'f1' }), tx(bx + 25, y + 39, (w > 480 ? 'бит 13 – ножка ' : '') + 'PC13 – кнопка B1' + (btn ? ' нажата' : ' отпущена'))]);
      }
    });
    function show() { st.draw(); chips(); }
    var bar = h('div', { class: 'lm-ch1' }), last = '';
    function chips() {
      if (last === key) return; last = key; bar.textContent = ''; var o = hex(B.odr, 8), one = hex(1 << B.bit, 1);
      [['r ' + o, 'прочитать'], ['w ' + o + ' ' + one, 'зажечь'], ['w ' + o + ' 0', 'погасить'], ['r ' + hex(B.idr, 8), 'кнопка B1'], ['w ' + hex(B.tap, 8) + ' ' + hex(B.t0 & ~(1 << B.tb), 1), 'закрыть кран'], ['w ' + hex(B.tap, 8) + ' ' + hex(B.t0, 1), 'открыть кран']].forEach(function (x) { bar.appendChild(h('button', { class: 'lm-bt', on: { click: function () { hist.push(x[0]); hp = hist.length; run(x[0]); } } }, x[0], h('small', {}, x[1]))); });
    }
    var bd = m.pick({ label: 'Плата', list: [['f4', 'F446RE'], ['g0', 'G071RB'], ['h7', 'H743ZI2']], v: 'f4', set: function (v) { key = v; ram = null; boot(); hi(); show(); } });
    var kb = m.flip({ label: 'Держать кнопку B1 нажатой', v: false, set: function (v) { btn = v; show(); } }), rs = L.btn('RESET', function () { boot(); hi(); show(); });
    m.put(st.el, pre, h('div', { class: 'lm-in' }, inp, L.btn('Enter', send, 'lm-main')), m.row('lm-1', h('div', {}, h('p', { class: 'lm-lb' }, 'Готовые команды из опытов'), bar)), m.row('lm-2', h('div', { class: 'lm-bs', style: 'gap:9px 20px' }, kb.el, rs), bd)); hi(); show();
    m.task('led', function () { return lit === 1; }); m.task('key', function () { return did.key; }); m.task('tap', function () { return did.lost; });
    return { reset: function () { key = 'f4'; ram = null; btn = false; did = {}; bd.set('f4'); kb.set(false); boot(); hi(); show(); } };
  }

  /* одно действие с одним битом: было, маска, стало */
  function mask() {
    var OPS = { or: ['|=', 'Поставить 1'], and: ['&= ~', 'Поставить 0'], xor: ['^=', 'Перевернуть'], test: ['&', 'Проверить'], eq: ['=', 'Просто записать'] }, s, did = {}, set0 = function () { s = { x: 0x81, op: 'or', n: 5 }; did = {}; }; set0();
    var bit = function () { return 1 << s.n; }, res = function () { var b = bit(); return (s.op === 'or' ? s.x | b : s.op === 'and' ? s.x & ~b : s.op === 'xor' ? s.x ^ b : s.op === 'test' ? s.x & b : b) & 255; };
    var a = [], b = [], c = [], box = h('div', { class: 'lm-nbs' }), t2 = [], t3 = [], t1, n2, n3;
    [1, 0].forEach(function (k) {
      var nb = h('div', { class: 'lm-nb' }), i; nb.appendChild(h('p', { class: 'lm-rw' }, 'Было', k ? null : t1 = h('code')));
      for (i = k * 4 + 3; i >= k * 4; i--) (function (i) { a[i] = cell(i, function () { s.x ^= 1 << i; show(); m.changed(); }); nb.appendChild(a[i].el); })(i);
      nb.appendChild(h('p', { class: 'lm-rw' }, t2[k] = h('span'), k ? null : n2 = h('code'))); for (i = k * 4 + 3; i >= k * 4; i--) { b[i] = cell(i); nb.appendChild(b[i].el); }
      nb.appendChild(h('p', { class: 'lm-rw' }, t3[k] = h('span'), k ? null : n3 = h('code'))); for (i = k * 4 + 3; i >= k * 4; i--) { c[i] = cell(i); nb.appendChild(c[i].el); } box.appendChild(nb);
    });
    var code = function () { var q = '(1U << ' + s.n + ')'; return s.op === 'test' ? 'if (x & ' + q + ')' : 'x ' + OPS[s.op][0] + (s.op === 'and' ? '' : ' ') + q + ';'; };
    function show() {
      var r = res(), mk = s.op === 'and' ? ~bit() & 255 : bit();
      for (var i = 0; i < 8; i++) { a[i].set(s.x >> i & 1); b[i].set(mk >> i & 1, i === s.n ? '' : 'lm-dim'); c[i].set(r >> i & 1, s.op !== 'test' && (r ^ s.x) >> i & 1 ? 'lm-ch' : ''); }
      [0, 1].forEach(function (k) { t2[k].textContent = s.op === 'and' ? 'Маска перевёрнута' : s.op === 'eq' ? 'Новое число' : 'Маска'; t3[k].textContent = s.op === 'test' ? 'Осталось' : 'Стало'; }); t1.textContent = '0x' + hex(s.x, 2); n2.textContent = '0x' + hex(mk, 2); n3.textContent = '0x' + hex(r, 2);
      var ch = r ^ s.x, k = 0; for (i = 0; i < 8; i++) k += ch >> i & 1;
      out.set('code', code()); out.set('num', '0x' + hex(s.x, 2) + (s.op === 'test' ? ' & 0x' + hex(mk, 2) + ' = 0x' : ' → 0x') + hex(r, 2));
      out.set('say', s.op === 'test' ? (r ? 'Не ноль, условие выполнено: бит ' + s.n + ' равен 1.' : 'Ноль, условие не выполнено: бит ' + s.n + ' равен 0.') : !k ? 'Ничего не изменилось: бит ' + s.n + ' уже был такой.' : k === 1 && s.op !== 'eq' ? 'Изменился один бит, остальные на месте.' : 'Изменилось битов: ' + k + '. ' + (s.op === 'eq' ? 'Соседи стёрты: = записывает всё число целиком.' : ''));
      if (s.op === 'eq' && k > 1) did.eq = 1; m.say(code() + '. Стало 0x' + hex(r, 2));
    }
    var op = m.pick({ label: 'Действие', cls: 'lm-all', list: ['or', 'and', 'xor', 'test', 'eq'].map(function (k) { return [k, [h('code', { style: 'background:none' }, k === 'and' ? '&= ~' : OPS[k][0]), h('small', {}, OPS[k][1])], OPS[k][1]]; }), v: s.op, set: function (v) { s.op = v; show(); } });
    var n = m.slider({ label: 'Номер бита n', min: 0, max: 7, step: 1, v: s.n, nofield: true, fmt: String, set: function (v) { s.n = v; show(); } });
    var go = L.btn('Записать «стало» в x', function () { if (s.op !== 'test') { s.x = res(); show(); m.changed(); } });
    var out = L.facts([['code', 'Строка программы', 'lm-w2 lm-cd'], ['num', 'Числом', 'lm-w2 lm-cd'], ['say', 'Что вышло', 'lm-all']]);
    m.put(box, m.row('lm-1', op), m.row('lm-2', n, h('div', { class: 'lm-bs' }, go)), out.el); show();
    m.task('off7', function () { return s.op === 'and' && s.n === 7 && s.x >> 7 & 1; }); m.task('eq', function () { return did.eq; }); m.task('test', function () { return s.op === 'test' && !(s.x & bit()); });
    return { reset: function () { set0(); op.set(s.op); n.set(s.n); show(); } };
  }

  /* поле из двух битов: MODER, ножки PA7...PA4 */
  function field() {
    var MODE = ['вход', 'выход', 'альт. функция', 'аналоговый'], X0 = 0x4E, s, did, set0 = function () { s = { x: X0, p: 5, v: 1, how: 'or' }; did = {}; }; set0();       // биты 15...8: 01 00 11 10
    var sh = function () { return (s.p - 4) * 2; }, fld = function (x, p) { return x >> (p - 4) * 2 & 3; }, mid = function () { return s.how === 'or' ? s.x : s.x & ~(3 << sh()); }, res = function () { return s.how === 'eq' ? s.v << sh() : mid() | s.v << sh(); };
    var a = [], b = [], c = [], la = [], lb = [], lc = [], t2 = [], t3 = [], box = h('div', { class: 'lm-nbs' });
    [1, 0].forEach(function (k) {
      var nb = h('div', { class: 'lm-nb' }), P = [k * 2 + 5, k * 2 + 4];
      function line(t, arr, lab) { nb.appendChild(h('p', { class: 'lm-rw' }, t)); for (var i = k * 4 + 3; i >= k * 4; i--) { arr[i] = cell(i + 8); nb.appendChild(arr[i].el); } P.forEach(function (p) { lab[p] = h('span', { style: 'grid-column:span 2;text-align:center;font-size:1rem;line-height:1.3;padding-top:3px' }); nb.appendChild(lab[p]); }); }
      line('Было', a, la); line(t2[k] = h('span'), b, lb); line(t3[k] = h('span'), c, lc); box.appendChild(nb);
    });
    function show() {
      var r = res() & 255, q = mid(), i, p; for (i = 0; i < 8; i++) { var me = i >> 1 === s.p - 4; a[i].set(s.x >> i & 1, me ? 'lm-ch' : ''); b[i].set(s.how === 'eq' ? 0 : q >> i & 1, me ? 'lm-ch' : 'lm-dim'); c[i].set(r >> i & 1, (r ^ s.x) >> i & 1 ? 'lm-ch' : ''); }
      for (p = 4; p < 8; p++) { la[p].textContent = 'PA' + p + ': ' + MODE[fld(s.x, p)]; lb[p].textContent = ''; lc[p].textContent = 'PA' + p + ': ' + MODE[fld(r, p)]; lc[p].style.fontWeight = fld(r, p) !== fld(s.x, p) || p === s.p ? 650 : 430; }
      [0, 1].forEach(function (k) { t2[k].textContent = s.how === 'or' ? 'Не стираем' : s.how === 'eq' ? 'Старое пропало' : k ? 'Соседей не трогаем' : 'Стёрли поле'; t3[k].textContent = 'Стало'; });
      var S = s.p * 2, V = s.v + 'u << ' + S; out.set('code', s.how === 'or' ? 'GPIOA->MODER |= (' + V + ');' : s.how === 'eq' ? 'GPIOA->MODER = (' + V + ');' : 'uint32_t v = GPIOA->MODER;\nv &= ~(3u << ' + S + ');\nv |=  (' + V + ');\nGPIOA->MODER = v;');
      var good = fld(r, s.p) === s.v, side = false; for (p = 4; p < 8; p++) if (p !== s.p && fld(r, p) !== fld(s.x, p)) side = true;
      out.set('say', good && !side ? 'PA' + s.p + ' – ' + MODE[s.v] + ', как и хотели. Соседние ножки не задеты.' : !good ? 'Хотели ' + two(s.v) + ', а вышло ' + two(fld(r, s.p)) + ', это ' + MODE[fld(r, s.p)] + ': |= старые единицы не убирает.' : 'PA' + s.p + ' как надо, но соседи сбиты: = записывает весь регистр, все остальные поля стали 00, вход.'); out.bad('say', !good || side);
      did.good = good && !side; did.side = side; m.say('PA' + s.p + ', стало ' + two(fld(r, s.p)));
    }
    function two(v) { return (v >> 1) + '' + (v & 1); }
    var pin = m.pick({ label: 'Ножка', list: [7, 6, 5, 4].map(function (p) { return [p, 'PA' + p]; }), v: s.p, set: function (v) { s.p = v; show(); } });
    var val = m.pick({ label: 'Нужный режим', list: [0, 1, 2, 3].map(function (v) { return [v, [two(v), h('small', {}, MODE[v])]]; }), v: s.v, set: function (v) { s.v = v; show(); } });
    var how = m.pick({ label: 'Как записываем', cls: 'lm-all', list: [['or', ['только |=', h('small', {}, 'без стирания')]], ['clr', ['&= ~, потом |=', h('small', {}, 'стереть и записать')]], ['eq', ['=', h('small', {}, 'весь регистр сразу')]]], v: s.how, set: function (v) { s.how = v; show(); } });
    var out = L.facts([['say', 'Что вышло', 'lm-all'], ['code', 'В программе', 'lm-all lm-cd']]);
    m.put(box, m.row('lm-1', how), m.row('lm-2', pin, val), out.el); show();
    m.task('ok', function () { return s.p === 5 && s.v === 1 && s.how === 'clr'; }); m.task('luck', function () { return s.how === 'or' && s.p === 6 && s.v === 2; }); m.task('all', function () { return s.how === 'eq' && did.side; });
    return { reset: function () { set0(); pin.set(s.p); val.set(s.v); how.set(s.how); show(); } };
  }
});
