/* Повторение: вопросы из пройденных уроков возвращаются через 1, 3, 7, 21 и 60 дней. Разметку делает recall.py.
   kurs:rep = {"1.4-a": [ступень, день]}, день считается от 1 января 1970 по местному времени. */
(function () {
  'use strict';
  var d = document, $ = function (s, e) { return (e || d).querySelector(s); }, $$ = function (s, e) { return [].slice.call((e || d).querySelectorAll(s)); };
  var GAP = [1, 3, 7, 21, 60], SIZE = 10, now = new Date(), today = Math.floor((now - now.getTimezoneOffset() * 6e4) / 864e5);
  function get(k) { try { return JSON.parse(localStorage.getItem('kurs:' + k)) || {}; } catch (e) { return {}; } }
  function set(k, v) { try { localStorage.setItem('kurs:' + k, JSON.stringify(v)); } catch (e) { } }
  function el(t, c, x) { var e = d.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; if (t === 'button') e.type = 'button'; return e; }
  function plural(n, a, b, c) { var m = n % 100; if (m > 10 && m < 20) return n + ' ' + c; m %= 10; return n + ' ' + (m === 1 ? a : m > 1 && m < 5 ? b : c); }
  var asks = function (n) { return plural(n, 'вопрос', 'вопроса', 'вопросов'); };
  var rep = get('rep');

  // верный ответ отодвигает вопрос на следующую ступень, если его срок уже подошёл; неверный возвращает завтра
  function mark(id, ok) {
    var r = rep[id] || [0, today];
    if (!ok) r = [0, today + GAP[0]];
    else if (r[1] <= today) { r = [Math.min(r[0] + 1, GAP.length - 1), 0]; r[1] = today + GAP[r[0]]; }
    rep[id] = r; set('rep', rep);
  }
  // урок пройден: его вопросы придут по одному, через день, три дня и неделю
  function learn(ids, days) {
    var n = 0;
    ids.forEach(function (id, i) { if (id && !rep[id]) { rep[id] = [0, today + (days || GAP)[i % 3]]; n++; } });
    if (n) set('rep', rep);
  }

  // страница урока и проверка после блока: ответы проверяет site.js, здесь только сроки
  var own = $$('[data-own]').map(function (e) { return e.dataset.own; }).join(' ').split(' '), db = $('[data-done]');
  if (own[0] && db) {
    var passed = function () { if (db.getAttribute('aria-pressed') === 'true') learn(own); };
    passed(); db.addEventListener('click', passed);
  }
  var state = function (q) { return q.classList.contains('is-ok') ? 1 : q.classList.contains('is-no') ? 2 : 0; };
  var qs = $$('.qz .q[data-id]');
  if (qs.length) {
    qs.forEach(function (q) { q.was = state(q); });
    var look = function () { qs.forEach(function (q) { var s = state(q); if (s && s !== q.was) mark(q.dataset.id, s === 1); q.was = s; }); };
    d.addEventListener('click', look); d.addEventListener('submit', look);
    $$('.rep details').forEach(function (x) { if ($$('.q', x).every(state)) x.open = false; });      // уже отвечено: блок сложен
  }

  // напоминание на главной и в маршруте
  var due = Object.keys(rep).filter(function (id) { return rep[id][1] <= today; }).length;
  $$('[data-due]').forEach(function (e) { if (due) { $('b', e).textContent = asks(due); e.hidden = false; } });

  // маршрут: только короткий путь
  var sw = $('[data-short]');
  if (sw) {
    var way = function () {
      $$('.blk').forEach(function (b) { var n = 0; $$('li[data-f]', b).forEach(function (li) { li.hidden = sw.checked && li.dataset.f !== '1'; n += !li.hidden; }); b.hidden = !n; });
      $$('.lev').forEach(function (s) { s.hidden = $$('.blk', s).every(function (b) { return b.hidden; }); });
    };
    sw.checked = get('short') === true; way();
    sw.addEventListener('change', function () { set('short', sw.checked); way(); });
  }

  // ---------------------------------------------------------------- страница «Повторение»
  var box = $('.rpt-q'), tpl = $('template'), info = $('.rpt-n'), list = $('.rpt-l');
  if (!box || !tpl) return;
  var bank = {}, page = {}, all = [], done = get('done'), said = {}, again, queue, at, total, good, busy = false;
  $$('section', tpl.content).forEach(function (s) {
    $$('.q', s).forEach(function (q) { var id = q.dataset.id; bank[id] = q; page[id] = s.dataset.l; all.push(id); });
  });
  var les = function (id) { return id.split('-')[0]; };
  function mine() { return all.filter(function (id) { return rep[id] || done[page[id]]; }); }
  function wait(n) { return n === 1 ? 'завтра' : new Date((today + n) * 864e5).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: 'UTC' }); }
  function ready(early) {
    return mine().filter(function (id) { return early ? rep[id][1] > today && !said[id] : rep[id][1] <= today; })
      .sort(function (a, b) { return rep[a][1] - rep[b][1] || all.indexOf(a) - all.indexOf(b); });
  }
  function mix(ids) {      // вопросы одного урока не идут подряд
    var res = [];
    while (ids.length) {
      var k = ids.findIndex(function (id) { return !res.length || les(id) !== les(res[res.length - 1]); });
      res.push(ids.splice(Math.max(k, 0), 1)[0]);
    }
    return res;
  }
  function enroll() {      // отмеченные уроки, которых ещё нет в расписании: первый вопрос сразу
    var by = {};
    all.forEach(function (id) { if (done[page[id]] && !rep[id]) (by[les(id)] = by[les(id)] || []).push(id); });
    Object.keys(by).forEach(function (n) { learn(by[n], [0, 3, 7]); });
  }
  function begin(early) {
    queue = mix(ready(early).slice(0, SIZE)); total = queue.length; at = good = 0; busy = false; again = {};
    if (queue.length) show(); else rest();
  }
  function rest() {      // спрашивать нечего
    box.textContent = ''; var m = mine();
    if (!m.length) {
      info.textContent = 'Здесь пока пусто. Отметьте уроки, которые вы уже прошли, и появятся первые вопросы.'; list.open = true; return;
    }
    info.textContent = 'На сегодня вопросов нет. ' + next(); more();
  }
  function next() {
    var t = mine().map(function (id) { return rep[id][1] - today; }).filter(function (n) { return n > 0; }), n = Math.min.apply(null, t);
    return t.length ? 'Следующее повторение ' + wait(n) + ': ' + asks(t.filter(function (x) { return x === n; }).length) + '.' : '';
  }
  function more() {
    var left = ready(false).length, early = ready(true).length, p = el('p', 'rpt-b'), b;
    if (!left && !early) return;
    b = p.appendChild(el('button', 'bt' + (left ? '' : ' alt'), left ? 'Ещё ' + asks(Math.min(left, SIZE)) : 'Повторить заранее, ' + asks(Math.min(early, SIZE))));
    b.addEventListener('click', function () { begin(!left); });
    box.appendChild(p);
  }
  function show() {
    var id = queue[at], q = d.importNode(bank[id], true), z = el('div', 'qz'), ol = z.appendChild(el('ol')), go = el('button', 'bt', at + 1 < queue.length ? 'Дальше' : 'Закончить'), p = el('p', 'rpt-b');
    info.textContent = at < total ? 'Вопрос ' + (at + 1) + ' из ' + total : 'Ещё раз то, где была ошибка';
    ol.style.counterReset = 'q ' + at; ol.appendChild(q); p.appendChild(go); p.hidden = true;
    box.textContent = ''; box.appendChild(z); box.appendChild(p);
    wire(q, function (ok) {
      busy = true; said[id] = 1; mark(id, ok);
      if (ok) { if (at < total) good++; } else if (!again[id]) { again[id] = 1; queue.push(id); }
      go.textContent = at + 1 < queue.length ? 'Дальше' : 'Закончить'; p.hidden = false; go.focus({ preventScroll: true }); p.scrollIntoView({ block: 'nearest' });
    });
    go.addEventListener('click', function () { at++; if (at < queue.length) { show(); var t = $('.q-t', box); t.tabIndex = -1; t.focus({ preventScroll: true }); box.scrollIntoView({ block: 'nearest' }); } else finish(); });
  }
  function finish() {
    busy = false; box.textContent = '';
    var left = ready(false).length;
    info.textContent = 'Верно с первого раза: ' + good + ' из ' + total + '. ' + (left ? 'Сегодня можно повторить ещё ' + asks(left) + '.' : 'На сегодня всё. ' + next());
    more(); info.scrollIntoView({ block: 'nearest' });
  }
  function wire(q, end) {
    var w = $('.q-w', q), f = $('.q-f', q), go = $('.q-go', q), qa = $('.qa', q), o = $('.q-o', q), over = false;
    function close(ok, show) {
      if (over) return; over = true; q.classList.add(ok ? 'is-ok' : 'is-no');
      if (w) { w.hidden = false; $('b', w).textContent = ok ? 'Верно.' : 'Неверно.' + (show && show.length < 31 ? ' Правильно: ' + show.replace(/\.$/, '') + '.' : ''); }
      end(ok);
    }
    if (o) {
      var bs = $$('button', o), right = q.dataset.r.split(' ').map(Number).map(function (k) { return bs[k]; }), on = [];
      bs.slice().sort(function () { return Math.random() - .5; }).forEach(function (b) { o.appendChild(b); });      // чтобы запоминался ответ, а не его место
      var check = function () {
        bs.forEach(function (b) { b.className = right.indexOf(b) >= 0 ? 'ok' : on.indexOf(b) >= 0 ? 'no' : 'off'; b.setAttribute('aria-pressed', on.indexOf(b) >= 0); b.setAttribute('aria-disabled', true); });
        close(on.length === right.length && right.every(function (b) { return on.indexOf(b) >= 0; }), right.length === 1 ? right[0].textContent : '');
      };
      bs.forEach(function (b) {
        b.addEventListener('click', function () {
          if (over) return;
          if (!go) { on = [b]; return check(); }
          var k = on.indexOf(b); if (k < 0) on.push(b); else on.splice(k, 1);
          b.setAttribute('aria-pressed', k < 0); go.disabled = !on.length;
        });
      });
      if (go) go.addEventListener('click', function () { go.hidden = true; check(); });
    } else if (f) {
      f.addEventListener('submit', function (e) {
        e.preventDefault(); var i = $('input', f), v = i.value.trim(); if (!v || over) return;
        i.readOnly = true; $('button', f).hidden = true;
        close(window.KURS_FITS(JSON.parse(q.dataset.a), v), q.dataset.show);      // сравнивает site.js: «0,5», «0.5» и «0,5 с» это один ответ
      });
    } else if (qa) {
      var m = $('div', qa).appendChild(el('p', 'q-m'));
      ['Получилось', 'Не получилось'].forEach(function (t, k) {
        var b = m.appendChild(el('button', '', t)); b.setAttribute('aria-pressed', false);
        b.addEventListener('click', function () { if (!over) { b.setAttribute('aria-pressed', true); close(!k); } });
      });
    }
  }
  // отметки уроков общие с кнопкой «Отметить пройденным»
  $$('[data-pick]').forEach(function (c) {
    c.checked = !!done[c.dataset.pick];
    c.addEventListener('change', function () {
      done = get('done'); if (c.checked) done[c.dataset.pick] = +c.dataset.w || 1; else delete done[c.dataset.pick];
      set('done', done);
      if (!c.checked) { all.forEach(function (id) { if (page[id] === c.dataset.pick) delete rep[id]; }); set('rep', rep); }
      enroll(); if (!busy) begin(false);
    });
  });
  enroll(); begin(false);
})();
