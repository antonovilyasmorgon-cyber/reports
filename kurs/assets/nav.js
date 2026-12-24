/* Меню «Уроки», «Коротко» по нажатию, карточки направлений, фильтр уроков и линии дорожной карты.
   Данные лежат в assets/menu.js и assets/brief.js и загружаются при первом открытии. Помощники даёт site.js (window.KURS). */
(function () {
  'use strict';
  var K = window.KURS, d = document, $ = K.$, $$ = K.$$, el = K.el, root = K.root, html = d.documentElement,
    wide = matchMedia('(min-width:861px)'), got = {};
  function need(name) { return got[name] || (got[name] = K.script(name).catch(function (e) { got[name] = null; throw e; })); }
  function pads(n) { var s = el('span', 'lv'); s.setAttribute('aria-hidden', true); for (var i = 1; i < 4; i++) s.appendChild(el('i', i <= n ? 'on' : '')); return s; }
  var page = ($('[data-done]') || { dataset: {} }).dataset.done || '', dir = (/\/(m\d\d)\/(?:trainer\/)?[^\/]*$/.exec(decodeURI(location.pathname)) || [])[1];

  // уроки модуля по группам: одинаково в меню и в карточках на главной
  function lessons(box, m, before) {
    var done = K.done();
    m[3].forEach(function (g) {
      var s = el('div', 'mg'), p = s.appendChild(el('p')), ol = s.appendChild(el('ol'));
      if (/ровень/.test(g[0])) p.appendChild(pads(g[1][0][3]));
      p.appendChild(d.createTextNode(g[0]));
      g[1].forEach(function (l) {
        var li = ol.appendChild(el('li', done[l[2]] ? 'is-done' : '')), a = li.appendChild(el('a'));
        a.href = root + l[2];
        if (l[2] === page) a.setAttribute('aria-current', 'page');
        a.appendChild(el('span', 'n', l[0])); a.appendChild(el('span', 't', l[1]));
        if (done[l[2]]) a.appendChild(el('span', 'vh', ', пройден'));
      });
      box.insertBefore(s, before || null);
    });
    if (m[4]) box.insertBefore(el('p', 'mg-n', 'Ещё готовится: ' + m[4]), before || null);
  }

  // ---------------------------------------------------------------- меню
  var btn = $('.mb'), menu, mods, hover;
  function set(b, on) {
    var box = b.nextElementSibling;
    b.setAttribute('aria-expanded', on); box.hidden = !on;
    if (on && !box.firstChild) {
      var m = mods[b.dataset.i], a = box.appendChild(el('a', 'mn-u'));
      a.href = root + m[2]; a.appendChild(el('b', '', m[1])); a.appendChild(el('span', '', 'Страница модуля'));
      lessons(box, m);
    }
  }
  function pick(b) { $$('.mn-b[aria-expanded=true]', menu).forEach(function (x) { if (x !== b) set(x, false); }); set(b, true); menu.scrollTop = 0; }
  function build() {
    mods = window.KURS_MENU; menu = el('dialog', 'mn'); menu.id = 'menu'; menu.setAttribute('aria-label', 'Модули и уроки');
    var h = menu.appendChild(el('div', 'mn-h')), s = menu.appendChild(el('ul', 'mn-s')), t, f;
    h.appendChild(el('b', '', 'Меню')); h.appendChild(el('button', '', 'Закрыть')).addEventListener('click', function () { shut(true); });
    [['index.html', 'Главная'], ['levels.html', 'Все уроки']].forEach(function (x) { var a = s.appendChild(el('li')).appendChild(el('a', '', x[1])); a.href = root + x[0]; });
    $$('.top nav a').forEach(function (a) { s.appendChild(el('li')).appendChild(a.cloneNode(true)); });
    menu.appendChild(el('h2', 'mn-t', 'Модули и уроки'));
    t = menu.appendChild(el('ol', 'mn-m'));
    mods.forEach(function (m, i) {
      var li = t.appendChild(el('li')), b = li.appendChild(el('button', 'mn-b')), x = li.appendChild(el('div', 'mn-l'));
      x.id = 'mn' + m[0]; x.hidden = true; b.dataset.i = i; b.setAttribute('aria-expanded', false); b.setAttribute('aria-controls', x.id);
      b.appendChild(el('span', 'n', ('0' + m[0]).slice(-2))); b.appendChild(el('span', 't', m[1]));
      b.appendChild(el('span', 'm', m[5]));
    });
    f = menu.appendChild(el('p', 'mn-f'));
    [['levels.html', 'Все уроки с фильтром'], ['tech/index.html', 'Темы и технологии'], ['index.html#d-stm32', 'Направления']].forEach(function (x) { var a = f.appendChild(el('a', '', x[1])); a.href = root + x[0]; });
    $('.top').after(menu);
    menu.addEventListener('click', function (e) {
      var b = e.target.closest('.mn-b');
      if (b) { if (wide.matches) pick(b); else set(b, b.getAttribute('aria-expanded') !== 'true'); }
      else if (e.target.closest('a')) shut();
      else if (e.target === menu && !wide.matches) shut(true);
    });
    // мышь на модуле: уроки меняются с задержкой, чтобы по пути к ним не перескочить на соседний модуль
    menu.addEventListener('pointerover', function (e) {
      var b = e.pointerType === 'mouse' && wide.matches && e.target.closest('.mn-b'); clearTimeout(hover);
      if (b && b.getAttribute('aria-expanded') !== 'true') hover = setTimeout(function () { pick(b); }, 130);
    });
    menu.addEventListener('pointerleave', function () { clearTimeout(hover); });
    menu.addEventListener('focusout', function (e) { if (wide.matches && menu.open && e.relatedTarget && !menu.contains(e.relatedTarget) && e.relatedTarget !== btn) shut(); });
    menu.addEventListener('cancel', function (e) { e.preventDefault(); shut(true); });
    menu.addEventListener('keydown', keys);
  }
  function keys(e) {
    var a = d.activeElement, b = a.classList.contains('mn-b') ? a : null, li = a.closest('.mn-m > li'), k = e.key, list, i;
    if (!li || e.altKey || e.ctrlKey || e.metaKey) return;
    if (k === 'ArrowRight' && b) { if (wide.matches) pick(b); else set(b, true); $('.mn-l a', li).focus(); }
    else if (k === 'ArrowLeft' && !b) $('.mn-b', li).focus();
    else if (k === 'ArrowLeft' && b && !wide.matches) set(b, false);
    else if (/^(ArrowDown|ArrowUp|Home|End)$/.test(k)) {
      list = b ? $$('.mn-b', menu) : $$('a', a.closest('.mn-l')); i = list.indexOf(a);
      i = k === 'Home' ? 0 : k === 'End' ? list.length - 1 : (i + (k === 'ArrowDown' ? 1 : -1) + list.length) % list.length;
      list[i].focus(); if (b && wide.matches) pick(list[i]);
    } else return;
    e.preventDefault();
  }
  function show() {
    need('menu.js').then(function () {
      if (!menu) build();
      if (menu.open) return;
      var bs = $$('.mn-b', menu), b = bs.filter(function (x) { return dir && mods[x.dataset.i][2].indexOf(dir + '/') === 0; })[0];
      if (wide.matches) { menu.show(); pick(b || bs[0]); (b || bs[0]).focus({ preventScroll: true }); }
      else { menu.showModal(); html.classList.add('mn-on'); if (b) set(b, true); menu.scrollTop = 0; $('.mn-h button', menu).focus(); }
      btn.setAttribute('aria-expanded', true);
    }, function () { location.href = btn.href; });
  }
  function shut(back) {
    if (!menu || !menu.open) return;
    menu.close(); html.classList.remove('mn-on'); btn.setAttribute('aria-expanded', false); if (back === true) btn.focus();
  }
  if (btn && window.HTMLDialogElement) {
    btn.setAttribute('role', 'button'); btn.setAttribute('aria-expanded', false); btn.setAttribute('aria-haspopup', 'dialog');
    btn.addEventListener('click', function (e) { if (e.ctrlKey || e.metaKey || e.shiftKey) return; e.preventDefault(); if (menu && menu.open) shut(true); else show(); });
    btn.addEventListener('keydown', function (e) { if (e.key === ' ' || e.key === 'ArrowDown') { e.preventDefault(); show(); } });
    ['pointerenter', 'focus', 'touchstart'].forEach(function (n) { btn.addEventListener(n, function () { need('menu.js').catch(function () { }); }, { passive: true }); });
    d.addEventListener('pointerdown', function (e) { if (wide.matches && menu && menu.open && !menu.contains(e.target) && !btn.contains(e.target)) shut(); });
    d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && menu && menu.open) { e.preventDefault(); shut(true); } });
    wide.addEventListener('change', function () { shut(); });
    addEventListener('pageshow', function (e) { if (e.persisted) shut(); });
  }

  // ---------------------------------------------------------------- «Коротко» и модули в карточках: содержимое приходит по нажатию
  function fail(t) { t.appendChild(el('p', 'mg-n', 'Не загрузилось. Проверьте интернет и нажмите ещё раз.')); t.dataset.b = ''; }
  d.addEventListener('toggle', function (e) {
    var t = e.target; if (!t.open || !t.dataset) return;
    if (t.dataset.b === '') {
      t.dataset.b = 1; $$('.mg-n', t).forEach(function (x) { x.remove(); });
      need('brief.js').then(function () {
        var b = window.KURS_BRIEF[t.closest('[data-l]').dataset.l], ul = t.appendChild(el('ul')), p;
        b[0].forEach(function (x) { ul.appendChild(el('li')).innerHTML = x; });
        function link(p, x, c) { var a = p.appendChild(el('a', c, x[1])); a.href = root + x[0]; if (c) a.textContent = x[1].charAt(0).toUpperCase() + x[1].slice(1); }
        if (b[1].length) { p = t.appendChild(el('p', 'bf-c', b[1].length > 1 ? 'Шпаргалки: ' : 'Шпаргалка: ')); b[1].forEach(function (x, i) { if (i) p.appendChild(d.createTextNode(', ')); link(p, x); }); }
        if (b[2].length) { p = t.appendChild(el('p', 'tgs')); b[2].forEach(function (x) { link(p, x, 'tg'); }); }
      }, function () { fail(t); });
    } else if (t.dataset.m && !$('.mg', t)) {
      need('menu.js').then(function () {
        var m = window.KURS_MENU.filter(function (x) { return x[0] === +t.dataset.m; })[0];
        if (!$('.mg', t)) lessons(t, m, $('.dir-a', t));
      }, function () { });
    }
  }, true);

  // ---------------------------------------------------------------- все уроки: фильтр
  var fb = $('.fb');
  if (fb) (function () {
    var rows = $$('main [data-lv]:not(button)'), text = rows.map(function (r) { var t = $('.t', r); return K.norm(t ? t.textContent + ' ' + $('.n', r).textContent : r.textContent); }), secs = $$('main > section'),
      say = $('.fb-n'), q = $('[data-fq]'), nb = $('[data-fb]') || {}, nd = $('[data-fn]') || {}, what = fb.dataset.w || 'уроков', lv = '', tag = '', done = K.done(), more = $('.fb-t');
    fb.hidden = say.hidden = false;
    function read() {
      var h = decodeURIComponent(location.hash.slice(1)), l = /(?:^|&)l([123])/.exec(h), t = /(?:^|&)t=([\w-]+)/.exec(h);
      if (h && !l && !t) return false;
      lv = l ? l[1] : ''; tag = t ? t[1] : ''; return true;
    }
    function apply(write) {
      var ws = K.norm(q.value).split(/\s+/).filter(Boolean).map(K.stem), n = 0;
      rows.forEach(function (r, i) {
        var ok = (!lv || r.dataset.lv === lv) && (!tag || (' ' + r.dataset.t + ' ').indexOf(' ' + tag + ' ') >= 0) && (!nb.checked || r.dataset.nb !== undefined) &&
          (!nd.checked || !done[r.dataset.l]) && ws.every(function (w) { return text[i].indexOf(w) >= 0; });
        r.hidden = !ok; if (ok) n += +r.dataset.w || 1;
      });
      secs.forEach(function (s) { s.hidden = !$('[data-lv]:not([hidden])', s); });
      $$('[data-xlv]').forEach(function (x) { x.hidden = tag || ws.length || nb.checked || lv && x.dataset.xlv !== lv; });
      var name = '';
      $$('.fb-l button').forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.lv === lv); });
      $$('.fb-t button').forEach(function (b) { var on = b.dataset.t === tag; b.setAttribute('aria-pressed', on); if (on) name = b.textContent; });
      $('summary span', more).textContent = name ? ': ' + name : '';
      var some = lv || tag || ws.length || nb.checked || nd.checked;
      say.classList.toggle('on', !!some);
      say.textContent = (some ? n ? 'Подходит ' : 'Таких ' : 'Всего ') + what + (some && !n ? ' нет. ' : ': ' + n + '. ');
      if (some) say.appendChild(el('button', '', 'Сбросить')).addEventListener('click', function () { lv = tag = q.value = ''; nb.checked = nd.checked = false; apply(true); $('.fb-l button').focus(); });
      if (write) try { history.replaceState(null, '', location.pathname + location.search + (lv || tag ? '#' + [lv && 'l' + lv, tag && 't=' + tag].filter(Boolean).join('&') : '')); } catch (e) { }
    }
    fb.addEventListener('click', function (e) {
      var b = e.target.closest('button'); if (!b) return;
      if (b.dataset.lv !== undefined) lv = b.dataset.lv; else tag = tag === b.dataset.t ? '' : b.dataset.t;
      apply(true);
    });
    fb.addEventListener('input', function () { apply(); });
    addEventListener('hashchange', function () { if (read()) { apply(); scrollTo(0, 0); } });
    // ссылка на прибор раскрывает его карточку
    function card() { var c = /^#p-/.test(location.hash) && d.getElementById(location.hash.slice(1)), m = c && $('.more', c); if (m) { m.open = true; c.scrollIntoView({ behavior: 'instant' }); } }
    addEventListener('hashchange', card);
    read(); apply(); if (tag) more.open = false; card();
  })();

  // ---------------------------------------------------------------- дорожная карта: сколько пройдено и линии как на плате
  var box = $('.rm-b');
  if (box) (function () {
    var done = K.done(), NS = 'http://www.w3.org/2000/svg', svg = box.insertBefore(d.createElementNS(NS, 'svg'), box.firstChild), here = true, any = false;
    svg.setAttribute('class', 'rm-w'); svg.setAttribute('aria-hidden', 'true');
    $$('[data-rm]', box).forEach(function (s) {
      var rows = $$('#' + s.dataset.rm + ' .ls > li'), n = rows.filter(function (r) { return done[r.dataset.l]; }).length, a = s.closest('a');
      if (n) { s.textContent = ', пройдено ' + n; any = true; }
      a.style.setProperty('--p', rows.length ? n / rows.length : 0); a.classList.toggle('is-done', !!n && n === rows.length);
      if (here && a.classList.contains('st') && rows.some(function (r) { return r.dataset.l && !done[r.dataset.l]; })) { a.classList.add('now'); here = false; }
    });
    box.classList.toggle('some', any);
    function line(c, p) { var e = svg.appendChild(d.createElementNS(NS, 'path')); e.setAttribute('class', c); e.setAttribute('d', p); }
    function dot(x, y) { var e = svg.appendChild(d.createElementNS(NS, 'circle')); e.setAttribute('cx', x); e.setAttribute('cy', y); e.setAttribute('r', 4.5); }
    function draw() {
      var b = box.getBoundingClientRect(), big = wide.matches;
      if (!b.width) return;
      function at(e) { var r = e.getBoundingClientRect(); return { l: r.left - b.left, r: r.right - b.left, x: (r.left + r.right) / 2 - b.left, y: Math.round((r.top + r.bottom) / 2 - b.top) }; }
      svg.textContent = ''; svg.setAttribute('width', b.width); svg.setAttribute('height', b.height);
      var st = $$('.st', box), a = at(st[0]), z = at(st[st.length - 1]), X = Math.round(big ? a.x : 15);
      line('w', 'M' + X + ' ' + a.y + 'V' + z.y);
      $$('.rm-v a', box).forEach(function (e) {
        var s = at(e.closest('.rm-s').querySelector('.st')), t = at(e), left = t.x < s.x, k = left ? -1 : 1, dy, c, m;
        if (!big) { line('b', 'M' + X + ' ' + (t.y - 14) + 'l14 14H' + t.l); return dot(t.l, t.y); }
        var x0 = left ? s.l : s.r, x1 = left ? t.r : t.l; dy = t.y - s.y; m = (x0 + x1) / 2;
        c = Math.min(12, Math.abs(dy) / 2, Math.abs(x1 - x0) / 2);
        line('b', Math.abs(dy) < 3 ? 'M' + x0 + ' ' + t.y + 'H' + x1 : 'M' + x0 + ' ' + s.y + 'H' + (m - k * c) + 'L' + m + ' ' + (s.y + Math.sign(dy) * c) + 'V' + (t.y - Math.sign(dy) * c) + 'L' + (m + k * c) + ' ' + t.y + 'H' + x1);
        dot(x1, t.y);
      });
    }
    if (window.ResizeObserver) new ResizeObserver(draw).observe(box); else addEventListener('resize', draw);
    draw(); box.classList.add('wired');
  })();
})();
