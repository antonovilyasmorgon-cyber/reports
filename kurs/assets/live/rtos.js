/* Планировщик FreeRTOS. v: two - две задачи из урока 4.1, prio - три задачи и приоритеты (4.2), until - osDelay против osDelayUntil (4.2).
   Время идёт целыми тиками по 1 мс, выбор задачи сделан как в FreeRTOS: важнее та, у кого число больше, равные меняются на каждом тике. */
LIVE.def('rtos', function (m) {
  'use strict';
  var L = LIVE, h = L.h, ru = L.ru, tx = L.tx, ln = L.ln, add = L.add, P = m.p;
  function rect(x, y, w, ht, c, r) { return h('rect', { x: L.r1(x), y: L.r1(y), width: L.r1(Math.max(0, w)), height: L.r1(Math.max(0, ht)), rx: r || null, class: c }); }
  function num(n, a, b, c) { n = Math.abs(n) % 100; var k = n % 10; return n > 10 && n < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c; }
  // условные знаки под рисунком: работает, готова, спит
  function legend(g, x, y, f, c, nar) {
    [['работает', 'f'], [nar ? 'готова' : 'готова, но ждёт', 'r'], ['спит', 's']].forEach(function (q) {
      if (q[1] === 's') g.appendChild(ln(x, y - f * .33, x + 20, y - f * .33, 'l' + c + ' w1')); else add(g, q[1] === 'f' ? rect(x, y - 11, 20, 12, 'f' + c, 2) : [rect(x, y - 11, 20, 12, 'a' + c, 2), rect(x, y - 11, 20, 12, 'l' + c + ' w1 da', 2)]);
      g.appendChild(tx(x + 26, y, q[0], 0, 'mu')); x += 26 + q[0].length * f * .56 + (nar ? 11 : 16);
    });
  }
  return { two: two, prio: prio, until: until }[m.v]();

  /* ---------------------------------------------------------------- две задачи: первая секунда */
  function two() {
    var END = 1000, WORK = P.work || 523, PER = 200, hi, hal, t, sub, S;
    function init() { hi = 1; hal = 0; t = 0; sub = 0; }
    // led: когда переключается светодиод; w0, w1: когда идёт расчёт (w1 = null, если не дошла очередь); ev: моменты, где что-то меняется
    function plan() {
      var i, first = hi ? 0 : WORK; S = { led: [], ev: [], done: hi && hal ? null : WORK };
      for (i = first; i <= END; i += PER) S.led.push(i);
      if (!hi) S.ev.push([0, 1]);
      S.led.forEach(function (q) { S.ev.push([q, 0]); if (!hal && q < END) S.ev.push([q, 1]); });
      if (hi && !hal) S.ev.push([WORK, 1]);
      S.ev.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); S.first = first;
    }
    init(); plan();
    // состояния трёх задач в момент t: X работает, R готова, B ждёт
    function at() {
      var tog = S.led.indexOf(t) >= 0 && !sub, led = hal ? hi || t >= WORK ? 'X' : 'R' : tog ? 'X' : t < S.first ? 'R' : 'B', wrk = S.done == null ? 'R' : t < S.done ? led === 'X' ? 'R' : 'X' : 'B';
      return { led: led, work: wrk, idle: led === 'X' || wrk === 'X' ? 'R' : 'X', next: S.led.filter(function (q) { return q > t; })[0], on: S.led.filter(function (q) { return q < t || q === t && (sub || tog || hal); }).length % 2 };
    }
    var NAME = { X: 'Running, работает', R: 'Ready, готова', B: 'Blocked, спит' };
    var st = m.stage({ label: 'Первая секунда: кто занимает процессор и что делает светодиод', h: function (w, f) { return 6 * f + 220; }, draw: draw });
    function draw(g, w, H, f) {
      var x0 = 14, x1 = w - 14, X = function (q) { return x0 + (x1 - x0) * q / END; }, a = at(), y = 10, B = 22, cur = X(t) + (sub ? 2.5 : 0), nar = w < 560, back = h('g');
      g.appendChild(back);
      function lane(name, c, state, runs, ready) {
        y += f; add(g, [tx(x0, y, nar ? name.replace('приоритет ', '') : name, 0, 'hd halo'), m.wait ? null : tx(x1, y, NAME[state] + (state === 'B' && c === 1 && a.next && a.next <= END ? ' до ' + a.next + ' мс' : ''), 'e', (state === 'X' ? 'bo' : 'mu') + ' halo')]); y += 8;
        g.appendChild(ln(x0, y + B / 2, x1, y + B / 2, c ? 'l' + c + ' w1' : 'ax2'));
        ready.forEach(function (q) { add(g, [rect(X(q[0]), y, X(q[1]) - X(q[0]), B, 'fc', 3), rect(X(q[0]), y, X(q[1]) - X(q[0]), B, 'a' + c, 3), rect(X(q[0]), y, X(q[1]) - X(q[0]), B, 'l' + c + ' w1 da', 3)]); });
        runs.forEach(function (q) { g.appendChild(rect(X(q[0]), y, Math.max(4, X(q[1]) - X(q[0])), B, c ? 'f' + c : 'fu', 2)); }); if (!m.wait) add(g, [ln(cur, y - 2, cur, y + B + 2, 'li w3'), ln(cur, y - 2, cur, y + B + 2, 'lk')]); y += B + 13;
      }
      // светодиод
      y += f; add(g, [tx(x0, y, 'Светодиод LD2', 0, 'hd halo')]); if (!m.wait) { var r = 7, ly = y - f * .35; add(g, [h('circle', { cx: x1 - r, cy: ly, r: r, class: a.on ? 'fg' : 'fo' }), h('circle', { cx: x1 - r, cy: ly, r: r, class: 'ax2' }), tx(x1 - 2 * r - 7, y, a.on ? 'горит' : 'не горит', 'e', 'mu halo')]); }
      y += 10; var d = 'M' + x0 + ' ' + (y + 16), on = 0; S.led.forEach(function (q) { d += 'H' + L.r1(X(q)) + 'V' + (on ? y + 16 : y); on = !on; }); g.appendChild(L.pa(d + 'H' + x1, 'l3')); y += 16 + 14;
      var bits = S.led.map(function (q) { return [q, q + .01]; });
      lane('ledTask, приоритет ' + (hi ? 32 : 16), 1, a.led, hal ? [[S.first, END]] : bits, S.first ? [[0, S.first]] : []);
      lane('workTask, приоритет 24', 2, a.work, S.done == null ? [] : [[0, S.done]], S.done == null ? [[0, END]] : []);
      lane('IDLE, приоритет 0', 0, a.idle, hal ? [] : [[WORK, END]], []);
      // шкала
      add(g, [ln(x0, y, x1, y, 'ax2')]); for (var i = 0; i <= 5; i++) add(g, [ln(X(i * 200), y, X(i * 200), y + 5, 'ax2'), nar && i === 4 ? null : tx(X(i * 200), y + f + 10, i ? i === 5 ? '1000 мс' : i * 200 : '0', i ? i === 5 ? 'e' : 'm' : 0, 'mu')]);
      if (!m.wait) { back.appendChild(ln(cur, 10 + f + 4, cur, y + 4, 'li')); g.appendChild(h('path', { d: 'M' + L.r1(cur - 6) + ' ' + (y + 11) + 'h12l-6 -9z', class: 'fi' })); }
      legend(g, x0, H - 10, f, 1, nar);
    }
    var pp = m.pick({ label: 'Приоритет ledTask', v: hi, list: [[1, ['выше, 32', h('small', {}, 'AboveNormal')]], [0, ['ниже, 16', h('small', {}, 'BelowNormal')]]], set: function (v) { hi = v; re(); } });
    var ph = m.pick({ label: 'Как ledTask ждёт 200 мс', v: hal, list: [[0, 'osDelay'], [1, 'HAL_Delay']], set: function (v) { hal = v; re(); } });
    var ts = m.slider({ label: 'Время от запуска', unit: 'мс', min: 0, max: END, step: 1, v: 0, set: function (v) { t = v; sub = S.ev.some(function (q) { return q[0] === t && !q[1]; }) ? 0 : 1; up(); } });
    var nx = L.btn('Следующее событие', function () { var q = S.ev.filter(function (q) { return q[0] > t || q[0] === t && q[1] > sub; })[0] || S.ev[0]; t = q[0]; sub = q[1]; up(); m.changed(); }, 'lm-main');
    var ms = h('p', { class: 'lm-ms lm-m3' }), fc = L.facts([['led', 'Светодиод стоял без движения'], ['work', 'Расчёт закончен'], ['idle', 'Свободного времени (IDLE)']], 'lm-n3');
    m.put(st.el, ms, m.row('lm-2', h('div', { class: 'lm-bs' }, nx), ts), m.row('lm-2', pp, ph), fc.el);
    function re() { plan(); t = 0; sub = hi ? 0 : 1; up(); }
    function say() {
      var e = S.ev.filter(function (q) { return q[0] < t || q[0] === t && q[1] <= sub; }).pop() || [0, 0], T = e[0], b = '<b>' + T + ' мс.</b> ', nxt = S.led.filter(function (q) { return q > T; })[0], till = nxt && nxt < END ? ' до ' + nxt + ' мс' : '';
      if (hal) {
        if (!hi) return T < WORK ? '<b>0 мс.</b> Обе задачи готовы, важнее workTask. ledTask ждёт очереди, светодиод стоит.' : T === WORK ? b + 'workTask закончила и уснула, процессор у ledTask. Она ждёт в HAL_Delay, крутится в пустом цикле и до IDLE очередь не пускает.' : b + 'ledTask переключила светодиод и снова крутится в цикле. IDLE не получила ни миллисекунды.';
        return T ? b + 'ledTask переключила светодиод и снова ждёт в пустом цикле. workTask готова с самого начала, но процессор ей так и не достался.' : b + 'ledTask важнее, процессор у неё. Она переключила светодиод и ждёт в HAL_Delay: крутится в пустом цикле, но не засыпает.';
      }
      if (!hi) return T < WORK ? '<b>0 мс.</b> Обе задачи готовы, но важнее теперь workTask. ledTask ждёт очереди, светодиод стоит.' : e[1] ? '<b>Через несколько микросекунд.</b> ledTask переключила светодиод и уснула' + till + '. Работает IDLE.' : T === WORK ? b + 'workTask закончила расчёт и уснула. Только теперь процессор достался ledTask.' : b + 'Тик разбудил ledTask. Процессор был у IDLE, отнимать его ни у кого не пришлось.';
      if (T === WORK) return b + 'Расчёт закончен, workTask уснула на 2 секунды. Готовых задач нет, работает IDLE.';
      if (e[1]) return '<b>Через несколько микросекунд.</b> ledTask переключила светодиод и уснула' + till + '. ' + (T < WORK ? T ? 'workTask считает дальше с того же места.' : 'Процессор свободен, его получила workTask.' : 'Снова работает IDLE.');
      return !T ? b + 'Обе задачи готовы. Планировщик выбрал ledTask: её приоритет выше.' : T < WORK ? b + 'Тик разбудил ledTask. Она важнее, и планировщик остановил workTask посреди расчёта. Это вытеснение.' : b + 'Тик разбудил ledTask. Процессор был у IDLE, отнимать его ни у кого не пришлось.';
    }
    function up() {
      ts.set(t); var s = say(); ms.innerHTML = s; st.say('Первая секунда работы двух задач. ' + ms.textContent);
      fc.set('led', (S.first || PER) + ' мс'); fc.bad('led', S.first > PER); fc.set('work', S.done == null ? 'никогда' : 'на ' + S.done + '-й мс'); fc.bad('work', S.done == null); fc.set('idle', (hal ? 0 : END - WORK) + ' мс из 1000');
      nx.textContent = S.ev.some(function (q) { return q[0] > t || q[0] === t && q[1] > sub; }) ? 'Следующее событие' : 'Сначала'; st.draw();
    }
    m.task('vyt', function () { return hi && !hal && !sub && t > 0 && t < WORK; });
    m.task('low', function () { return !hi && !hal; });
    m.task('idle', function () { return !hi && hal; });
    up();
    return { reset: function () { init(); plan(); pp.set(hi); ph.set(hal); up(); }, wake: function (first) { if (first) { hal = 1; ph.set(1); plan(); t = 400; sub = 0; } up(); } };
  }

  /* ---------------------------------------------------------------- три задачи и приоритеты */
  function prio() {
    var T = [{ n: 'Кнопка', per: 20, w: 1, lim: 5 }, { n: 'Экран', per: 50, w: 8, lim: 50 }, { n: 'Расчёт', per: 100, w: 60, lim: 100 }], WIN = 100, pr, calc, R;
    function init() { pr = [24, 24, 40]; calc = 60; }
    function run() {
      T[2].w = calc; var now = -1, lists = {}, q = [[], [], []], left = [0, 0, 0], seg = [[], [], []], wait = [[], [], []], worst = [0, 0, 0], miss = [0, 0, 0], busy = 0, t, i;
      pr.forEach(function (p) { lists[p] = lists[p] || { a: [], i: -1 }; });
      function put(k) { var l = lists[pr[k]]; if (l.i < 0) l.a.push(k); else { l.a.splice(l.i, 0, k); l.i++; } }       // новая готовая задача встаёт в конец круга
      function drop(k) { var l = lists[pr[k]], j = l.a.indexOf(k); l.a.splice(j, 1); if (j <= l.i) l.i--; }
      function pick() { var p = Object.keys(lists).map(Number).sort(function (a, b) { return b - a; }); for (var j = 0; j < p.length; j++) { var l = lists[p[j]]; if (l.a.length) { l.i = (l.i + 1) % l.a.length; return l.a[l.i]; } } return -1; }
      for (t = 0; t < 4 * WIN; t++) {
        var sw = now < 0;
        for (i = 0; i < 3; i++) if (t % T[i].per === 0) { q[i].push(t); if (q[i].length === 1) { left[i] = T[i].w; put(i); if (now < 0 || pr[i] > pr[now]) sw = true; } }
        if (now >= 0 && lists[pr[now]].a.length > 1) sw = true;
        if (sw) now = pick();
        for (i = 0; i < 3; i++) if (q[i].length && t < WIN) { var A = i === now ? seg[i] : wait[i], z = A[A.length - 1]; if (z && z[1] === t) z[1] = t + 1; else A.push([t, t + 1]); }
        if (now < 0) continue; if (t < WIN) busy++;
        if (--left[now] === 0) { var a = t + 1 - q[now].shift(); if (a > worst[now]) worst[now] = a; if (q[now].length) left[now] = T[now].w; else { drop(now); now = -1; } }
      }
      R = { seg: seg, wait: wait, worst: worst, load: 0, over: false }; T.forEach(function (x, k) { R.load += x.w / x.per; if (q[k].length > 1) R.over = true; });
      R.late = T.map(function (x, k) { return worst[k] > x.lim || q[k].length > 1 && k === 2 || !worst[k]; });
    }
    init(); run();
    var st = m.stage({ label: 'Сто миллисекунд работы трёх задач', h: function (w, f) { return 5 * f + 192; }, draw: draw });
    function draw(g, w, H, f) {
      var x0 = 14, x1 = w - 14, X = function (q) { return x0 + (x1 - x0) * q / WIN; }, y = 10, B = 24;
      T.forEach(function (z, k) {
        var c = k + 1, bad = R.late[k], v = R.worst[k]; y += f; g.appendChild(tx(x0, y, z.n + (w > 520 ? ': раз в ' + z.per + ' мс, работы ' + z.w + ' мс' : ', раз в ' + z.per + ' мс'), 0, 'hd'));
        if (!m.wait) g.appendChild(tx(x1, y, (w > 520 ? 'готово за ' : '') + (!v || v > 300 ? 'опоздал' : v + ' мс' + (w > 420 || !bad ? ', срок ' + z.lim : ', поздно')), 'e', bad ? 'er' : 'mu')); y += 8;
        g.appendChild(ln(x0, y + B / 2, x1, y + B / 2, 'l' + c + ' w1'));
        if (!m.wait) {
          R.wait[k].forEach(function (q) { if (X(q[1]) - X(q[0]) > 9) add(g, [rect(X(q[0]), y, X(q[1]) - X(q[0]), B, 'fc', 2), rect(X(q[0]), y, X(q[1]) - X(q[0]), B, 'a' + c, 2), rect(X(q[0]), y, X(q[1]) - X(q[0]), B, 'l' + c + ' w1 da', 2)]); else g.appendChild(rect(X(q[0]), y, X(q[1]) - X(q[0]), B, 'a' + c)); });
          R.seg[k].forEach(function (q) { g.appendChild(rect(X(q[0]), y, X(q[1]) - X(q[0]), B, 'f' + c)); });
        }
        for (var i = 0; i < WIN; i += z.per) g.appendChild(h('path', { d: 'M' + L.r1(X(i) + (i ? 0 : 5)) + ' ' + (y + B + 2) + 'l5 8h-10z', class: 'fi' }));      // проснулась
        y += B + 18;
      });
      add(g, ln(x0, y, x1, y, 'ax2')); for (var i = 0; i <= 5; i++) add(g, [ln(X(i * 20), y, X(i * 20), y + 5, 'ax2'), w < 420 && i === 4 ? null : tx(X(i * 20), y + f + 6, i ? i === 5 ? '100 мс' : i * 20 : '0', i ? i === 5 ? 'e' : 'm' : 0, 'mu')]);
      add(g, [h('path', { d: 'M' + (x0 + 6) + ' ' + (H - 20) + 'l5 8h-10z', class: 'fi' }), tx(x0 + 18, H - 11, 'проснулась', 0, 'mu')]); if (w > 420) legend(g, x0 + 18 + 10 * f * .56 + 18, H - 11, f, 1); else { var lx = x0 + 18 + 10 * f * .56 + 14; add(g, [rect(lx, H - 22, 20, 12, 'f1', 2), tx(lx + 26, H - 11, 'работает', 0, 'mu'), rect(lx + 32 + 8 * f * .6, H - 22, 20, 12, 'a1', 2), rect(lx + 32 + 8 * f * .6, H - 22, 20, 12, 'l1 w1 da', 2), tx(lx + 58 + 8 * f * .6, H - 11, 'ждёт', 0, 'mu')]); }
    }
    var LIST = [[8, ['Low', h('small', {}, '8')]], [24, ['Normal', h('small', {}, '24')]], [40, ['High', h('small', {}, '40')]]];
    var pk = T.map(function (z, k) { return m.pick({ label: z.n + ', приоритет', v: pr[k], list: LIST.map(function (q) { return [q[0], [q[1][0], h('small', {}, q[1][1].textContent)]]; }), set: function (v) { pr[k] = v; up(); } }); });
    var ks = m.slider({ label: 'Расчёт длится', unit: 'мс', min: 10, max: 100, step: 1, v: calc, set: function (v) { calc = v; up(); } });
    var ms = h('p', { class: 'lm-ms lm-m3' });
    m.put(st.el, ms, m.row('lm-3', pk[0], pk[1], pk[2]), m.row('lm-1', ks));
    function up() {
      run(); st.draw(); var l = T.filter(function (z, k) { return R.late[k]; }).map(function (z) { return z.n.toLowerCase(); }), ld = ru(Math.min(999, R.load * 100), 0) + ' %', same = pr[0] === pr[2] || pr[1] === pr[2] || pr[0] === pr[1], s;
      if (R.load > 1) s = '<b>Работы больше, чем времени: ' + ld + '.</b> Кому-то не хватит при любых приоритетах.';
      else if (!l.length) s = '<b>Все успевают.</b> Процессор занят на ' + ld + '.' + (same ? ' Равные задачи меняются на каждом тике, раз в 1 мс.' : ' Расчёт прерывали, но своё время он получил.');
      else if (R.late[0] || R.late[1]) s = '<b>' + (l.length > 1 ? 'Опоздали: ' + l.join(' и ') : 'Опоздал' + (R.late[0] ? 'а кнопка' : ' экран')) + '.</b> ' + (pr[2] > Math.min(pr[0], pr[1]) ? 'Расчёт важнее, и пока он не закончит, ' + (pr[2] > pr[0] && pr[2] > pr[1] ? 'остальные' : 'менее важные') + ' ждут. Хотя процессор занят только на ' + ld + '.' : 'Её обгоняют задачи поважнее или равные ей. Процессор занят на ' + ld + '.');
      else s = '<b>Расчёт не уложился в 100 мс.</b> Остальное время забрали кнопка и экран.';
      ms.innerHTML = s; ms.classList.toggle('lm-bad', !!l.length); st.say('Сто миллисекунд работы трёх задач. ' + ms.textContent);
    }
    m.task('fit', function () { return !R.late.some(Boolean) && calc === 60; });
    m.task('same', function () { return pr[0] === pr[1] && pr[1] === pr[2]; });
    m.task('load', function () { return pr[0] > pr[2] && pr[1] > pr[2] && (calc === 79 || calc === 80); });
    up();
    return { reset: function () { init(); pk.forEach(function (p, k) { p.set(pr[k]); }); ks.set(calc); up(); }, wake: up };
  }

  /* ---------------------------------------------------------------- osDelay и osDelayUntil */
  function until() {
    var N = 20, PER = 100, w, vary, R, rnd = [1.5, .5, 1.25, .75, 1, 1.4, .6, 1.1, .9, 1, .7, 1.3, 1.2, .8, 1, .55, 1.45, 1, 1.15, .85];       // разброс длительности, в среднем 1
    function init() { w = P.w || 12; vary = false; }
    function run() {
      var a = 0, b = 0, i; R = { d: [], u: [], late: 0 };
      for (i = 0; i < N; i++) { var q = Math.max(0, Math.round(w * (vary ? rnd[i] : 1))); R.d.push([a, a + q]); a += q + PER; R.u.push([b, b + q]); if (b + q > (i + 1) * PER) R.late++; b = Math.max(b + q, (i + 1) * PER); }
      R.a = a; R.b = b;
    }
    init(); run();
    var st = m.stage({ label: 'Начала измерений при osDelay и при osDelayUntil на общей шкале времени', h: function (w, f) { return 5 * f + 130; }, draw: draw });
    function draw(g, W, H, f) {
      var x0 = 14, x1 = W - 14, VIEW = W < 560 ? 420 : 740, X = function (q) { return x0 + (x1 - x0) * q / VIEW; }, y = 10, B = 24, i, xi;
      [['osDelay(100)', R.d, 2], ['osDelayUntil', R.u, 1]].forEach(function (z, k) {
        y += f; g.appendChild(tx(x0, y, z[0], 0, 'hd mo')); if (!m.wait || !k) g.appendChild(tx(x1, y, W > 480 ? k ? 'измерения точно по плану' : 'подписано опоздание, мс' : k ? 'по плану' : 'опоздание, мс', 'e', 'mu')); y += 8;
        if (m.wait && !k || !m.wait) z[1].forEach(function (q, n) {
          if (X(q[0]) > x1 - 2) return; var x = X(q[0]), e = Math.min(x1, X(q[1])), late = q[0] - n * PER;
          add(g, [rect(x, y, Math.max(3, e - x), B, 'f' + z[2], 2), late && !(m.wait && n > 1) && Math.max(e, x + 3) + 5 + (1 + String(late).length) * f * .62 < x1 ? tx(Math.max(e, x + 3) + 5, y + B / 2 + f * .35, '+' + late, 0, 'halo') : null]);
        });
        for (i = 0; i * PER <= VIEW; i++) g.insertBefore(ln(X(i * PER), y - 5, X(i * PER), y + B + 8, 'li da w1'), g.firstChild);
        g.appendChild(ln(x0, y + B, x1, y + B, 'ax2')); y += B + 20;
      });
      y -= 6; for (i = 0; i * PER <= VIEW; i++) { xi = X(i * PER); g.appendChild(tx(xi, y + f + 2, i ? i * PER : '0', i ? xi > x1 - 24 ? 'e' : 'm' : 0, 'mu')); }
      g.appendChild(tx(x0, H - 10, W > 480 ? 'Пунктир: когда измерение нужно по плану, каждые 100 мс' : 'Пунктир: план, каждые 100 мс', 0, 'mu'));
    }
    var ks = m.slider({ label: 'Сама работа длится', unit: 'мс', min: 0, max: 130, step: 1, v: w, set: function (v) { w = v; up(); } });
    var fl = m.flip({ label: 'Каждый раз по-разному', v: false, set: function (v) { vary = v; up(); } });
    var fc = L.facts([['d', '20 циклов с osDelay'], ['u', '20 циклов с osDelayUntil'], ['h', 'Часы на osDelay отстанут за час']], 'lm-n3'), ms = h('p', { class: 'lm-ms lm-m3' });
    m.put(st.el, ms, m.row('lm-2', ks, fl), fc.el);
    function up() {
      run(); st.draw(); var per = R.a / N, lag = 60 * (1 - PER / per), gap = R.d.map(function (q, i) { return i ? q[0] - R.d[i - 1][0] : 0; }).slice(1), lo = Math.min.apply(null, gap), hi = Math.max.apply(null, gap), s;
      fc.set('d', R.a + ' мс'); fc.bad('d', R.a > N * PER); fc.set('u', R.b + ' мс'); fc.bad('u', R.b > N * PER); fc.set('h', lag < .02 ? '0' : lag < 1 ? 'на ' + ru(lag * 60, 0) + ' с' : 'на ' + ru(lag, 1) + ' мин');
      if (R.late > 3) s = '<b>Работа не помещается в период.</b> Время будильника уже прошло, osDelayUntil не спит и возвращает ошибку. Задача стала жадной.';
      else if (!w) s = 'Работа мгновенная, и разницы нет. Но так не бывает.';
      else if (vary) s = 'Между началами измерений при osDelay то ' + lo + ', то ' + hi + ' мс. При osDelayUntil всегда 100.';
      else s = 'Период с osDelay: ' + w + ' + 100 = ' + (w + 100) + ' мс. С osDelayUntil работа входит в эти 100 мс, и сон короче: ' + (100 - w) + ' мс.';
      ms.innerHTML = s; ms.classList.toggle('lm-bad', R.late > 3); st.say('Измерения каждые 100 мс. ' + ms.textContent);
    }
    m.task('sec', function () { return R.a === 3000; });
    m.task('vary', function () { return vary && w > 0; });
    m.task('greedy', function () { return !vary && w > PER; });
    up();
    return { reset: function () { init(); ks.set(w); fl.set(vary); up(); }, wake: up };
  }
});
