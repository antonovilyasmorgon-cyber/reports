(function () {
  'use strict';
  var d = document, root = d.body.dataset.root || '', $ = function (s, e) { return (e || d).querySelector(s); }, $$ = function (s, e) { return [].slice.call((e || d).querySelectorAll(s)); };
  var store = {
    get: function (k, def) { try { return JSON.parse(localStorage.getItem('kurs:' + k)) || def; } catch (e) { return def; } },
    set: function (k, v) { try { localStorage.setItem('kurs:' + k, JSON.stringify(v)); } catch (e) { } }
  };

  function el(t, c, x) { var e = d.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; if (t === 'button') e.type = 'button'; return e; }

  // тема: цвета перетекают плавно, выбор общий с основным сайтом (ключ theme)
  var html = d.documentElement, timer, want;
  // полоса браузера на телефоне того же цвета, что шапка
  function bar() { var m = $('meta[name=theme-color]'); if (m) m.content = getComputedStyle(html).getPropertyValue('--bg').trim(); }
  $('[data-theme-toggle]').addEventListener('click', function () {
    var now = want || html.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'), paint = function () { html.dataset.theme = want; bar(); };
    want = now === 'dark' ? 'light' : 'dark';
    // длинный урок на телефоне не успевает перекрашивать тысячи надписей по кадрам, поэтому браузер плавно сменяет один снимок экрана другим
    if (d.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) d.startViewTransition(paint).ready.catch(function () { });
    else {
      html.classList.add('theming'); paint();
      clearTimeout(timer); timer = setTimeout(function () { html.classList.remove('theming'); }, 520);
    }
    try { localStorage.setItem('theme', want); } catch (e) { }
  });
  // страница, открытая кнопкой «Назад», берёт тему, выбранную позже
  addEventListener('pageshow', function (e) {
    var t; try { t = localStorage.getItem('theme'); } catch (x) { }
    if (e.persisted && t) { html.dataset.theme = want = t; bar(); }
  });

  // вид текста: размер букв и шрифт. До показа страницы их ставит строка в <head>
  var rd = $('.rd'), view = store.get('view', {}), book = false;
  function option(box, key, title, list) {
    var f = box.appendChild(el('fieldset')); f.appendChild(el('legend', '', title));
    list.forEach(function (o) {
      var l = f.appendChild(el('label')), i = l.appendChild(el('input'));
      i.type = 'radio'; i.name = key; i.value = o[0]; i.checked = (view[key] || '') === o[0];
      if (o[2]) i.setAttribute('aria-label', o[2]);
      l.appendChild(el('span', key + '-' + (o[0] || 'm'), o[1]));
    });
    f.addEventListener('change', function (e) {
      view[key] = e.target.value; store.set('view', view);
      if (view[key]) html.dataset[key] = view[key]; else delete html.dataset[key];
      wide();
    });
  }
  if (rd) {
    rd.addEventListener('toggle', function () {
      if (!rd.open || book) return;
      book = true; var b = rd.appendChild(el('div'));
      option(b, 'size', 'Размер букв', [['s', 'А', 'мелкий'], ['', 'А', 'обычный'], ['l', 'А', 'крупный'], ['xl', 'А', 'очень крупный']]);
      option(b, 'font', 'Шрифт текста', [['', 'Прямой'], ['book', 'Книжный']]);
      option(b, 'code', 'Длинные строки кода', [['', 'Листать вбок'], ['wrap', 'Переносить']]);
    });
    d.addEventListener('click', function (e) { if (rd.open && !rd.contains(e.target)) rd.open = false; });
    rd.addEventListener('keydown', function (e) { if (e.key === 'Escape') { rd.open = false; $('summary', rd).focus(); } });
  }

  // широкие таблицы. Не хватает чуть-чуть: ужимаем поля, буквы и шапку (класс tight), и листать не надо. Остальным подсказка сверху, первый столбец остаётся на месте
  function wide() {
    var t = $$('.tw'), over = function (e) { return e.scrollWidth - e.clientWidth; };
    t.forEach(function (e) { e.classList.remove('tight'); });
    var near = t.map(over).map(function (v, i) { return v > 1 && v < 110 ? t[i] : null; }).filter(Boolean);
    near.forEach(function (e) { e.classList.add('tight'); });
    near.map(over).forEach(function (v, i) { if (v > 1) near[i].classList.remove('tight'); });
    var m = t.map(function (e) { var c = $('tr > *', e); return [e.scrollWidth - e.clientWidth, c ? c.offsetWidth : 0, e.clientWidth]; });
    t.forEach(function (e, i) {
      var w = m[i][0] > 6, h = e.previousElementSibling, on = h && h.classList.contains('swh');
      e.classList.toggle('fix', w && m[i][1] < m[i][2] * .42);
      if (w) { e.tabIndex = 0; e.setAttribute('role', 'region'); e.setAttribute('aria-label', 'Таблица, листается вбок'); } else ['tabindex', 'role', 'aria-label'].forEach(function (a) { e.removeAttribute(a); });
      if (w && !on) { h = el('p', 'swh', 'Листайте таблицу вбок'); h.insertAdjacentHTML('beforeend', '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16M14 6l6 6-6 6"/></svg>'); e.before(h); }
      else if (!w && on) h.remove();
    });
  }
  var rs; wide();
  addEventListener('resize', function () { clearTimeout(rs); rs = setTimeout(wide, 150); });
  if (d.fonts && d.fonts.ready) d.fonts.ready.then(wide);

  // копирование
  function copyText(t) {
    if (navigator.clipboard && window.isSecureContext) return navigator.clipboard.writeText(t).catch(function () { return old(t); });
    return old(t);
  }
  function old(t) {
    return new Promise(function (ok, no) {
      var a = d.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;top:0;left:-999px'; d.body.appendChild(a); a.select();
      var r = false; try { r = d.execCommand('copy'); } catch (e) { } a.remove(); r ? ok() : no();
    });
  }
  d.addEventListener('click', function (e) {
    var b = e.target.closest('.copy'); if (!b) return;
    var c = b.closest('.code');
    copyText(c.dataset.copy !== undefined ? c.dataset.copy : $('pre', c).textContent).then(function () { b.textContent = 'Скопировано'; }, function () { b.textContent = 'Не вышло'; })
      .then(function () { setTimeout(function () { b.textContent = 'Копировать'; }, 1600); });
  });

  // путь к папке с файлами урока на этом компьютере
  d.addEventListener('click', function (e) {
    var b = e.target.closest('.cpp'); if (!b) return;
    var u = decodeURIComponent($('a', b.parentNode).href).replace(/^file:\/\/\/?/, '').replace(/\/$/, '');
    if (/^[A-Z]:/i.test(u)) u = u.replace(/\//g, '\\'); else if (u[0] !== '/' && !/^https?:/.test(u)) u = '/' + u;
    copyText(u).then(function () { b.textContent = 'Путь скопирован'; }, function () { b.textContent = 'Не вышло'; })
      .then(function () { setTimeout(function () { b.textContent = 'Скопировать путь'; }, 1800); });
  });

  // пройденные уроки
  var done = store.get('done', {});
  function paint() {
    $$('[data-l]').forEach(function (e) { e.classList.toggle('is-done', !!done[e.dataset.l]); });
    $$('[data-count]').forEach(function (e) {
      var n = Object.keys(done).reduce(function (a, k) { return a + (k.indexOf(e.dataset.count) === 0 ? +done[k] || 1 : 0); }, 0);
      e.textContent = n ? ', пройдено ' + n : '';
    });
    var b = $('[data-done]');
    if (b) { var on = !!done[b.dataset.done]; b.setAttribute('aria-pressed', on); b.textContent = on ? 'Пройдено ✓' : 'Отметить пройденным'; }
  }
  var db = $('[data-done]');
  if (db) {
    db.addEventListener('click', function () { var k = db.dataset.done; if (done[k]) delete done[k]; else done[k] = +db.dataset.w || 1; store.set('done', done); paint(); });
    var go = $('.nb .rn') || $('.nb .next');
    store.set('last', { u: db.dataset.done, t: d.body.dataset.title, n: go && go.pathname.split('/').slice(-2).join('/') + go.hash, nt: go && go.lastChild.textContent });
  }
  paint();
  var cont = $('.cont:not([data-next])'), last = store.get('last', null);
  // «Что нового»: точка у строки на главной, пока человек, который уже здесь учится, не открыл страницу
  $$('.fresh').forEach(function (a) { a.classList.toggle('on', !!last && store.get('seen', '') !== a.dataset.fresh); });
  if ($('.freshp')) store.set('seen', $('.freshp').dataset.fresh || '');
  if (cont && last && /^m\d\d\/[\w-]+\.html$/.test(last.u)) {
    var on1 = done[last.u] && /^m\d\d\/[\w-]+\.html(#[\w-]*)?$/.test(last.n || '') && !/index\.html/.test(last.n);
    if (on1) $('small', cont).textContent = 'Следующий урок';
    cont.href = on1 ? last.n : last.u; $('b', cont).textContent = on1 ? last.nt : last.t; cont.hidden = false;
  }

  // маршрут: сколько пройдено и что дальше
  var road = $('.road');
  if (road) {
    var way = $$('.blk li', road), got = way.filter(function (e) { return done[e.dataset.l]; }).length,
      nxt = way.filter(function (e) { return e.dataset.l && !done[e.dataset.l]; })[0], bx = $('[data-next]', road), ps = $('[data-road]', road);
    if (got) { ps.textContent = 'Пройдено ' + got + ' из ' + way.length + (nxt ? '' : '. Остальные уроки готовятся'); ps.hidden = false; }
    if (nxt) { bx.href = $('a', nxt).getAttribute('href'); $('small', bx).textContent = got ? 'Дальше по дорожной карте' : 'Начните отсюда'; $('b', bx).textContent = $('.n', nxt).textContent + ' ' + $('b', nxt).textContent; bx.hidden = false; }
    var unfold = function () { var e = location.hash && d.getElementById(location.hash.slice(1)); if (e && e.tagName === 'DETAILS') { e.open = true; e.scrollIntoView({ behavior: 'instant' }); } };
    addEventListener('hashchange', unfold); unfold();
  }

  // боковое меню на узком экране закрыто
  var sd = $('.side details'); if (sd && innerWidth <= 860) sd.open = false;
  var cur = $('.side [aria-current]'); if (cur && innerWidth > 860) { var sb = $('.side'); sb.scrollTop = Math.max(0, cur.offsetTop - sb.clientHeight / 2); }

  // где мы в содержании
  var links = $$('.toc a'), heads = links.map(function (a) { return d.getElementById(a.getAttribute('href').slice(1)); }), tick = false;
  function spy() {
    tick = false; var k = -1;
    heads.forEach(function (h, i) { if (h && h.offsetParent !== null && h.getBoundingClientRect().top < 130) k = i; });
    links.forEach(function (a, i) {
      if (a.classList.toggle('on', i === k)) { var t = $('.toc'), y = a.offsetTop - t.scrollTop; if (y < 40 || y > t.clientHeight - 60) t.scrollTop = a.offsetTop - t.clientHeight / 2; }
    });
  }
  if (links.length) { addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(spy); } }, { passive: true }); spy(); }

  // картинка крупно: на телефоне сразу увеличена до читаемых подписей, ещё нажатие показывает её целиком
  var z, zi;
  function grow(x, y) {       // x и y: доля ширины и высоты, куда нажали
    var w = Math.min(zi.naturalWidth, Math.max(innerWidth * 2.4, 1100));
    zi.style.width = w + 'px'; z.classList.add('full');
    z.scrollLeft = x * w - innerWidth / 2; z.scrollTop = y * zi.offsetHeight - innerHeight / 2;
  }
  function shrink() { zi.style.width = ''; z.classList.remove('full'); }
  function spot(e, im) { var r = im.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height]; }
  d.addEventListener('click', function (e) {
    var im = e.target.closest('figure img, .card img'); if (!im) return;
    if (!z) {
      z = d.body.appendChild(el('dialog', 'zoom')); z.setAttribute('aria-label', 'Картинка крупно');
      zi = z.appendChild(el('img')); z.appendChild(el('button', '', 'Закрыть'));
      z.addEventListener('click', function (e) {
        if (e.target !== zi) z.close(); else if (z.classList.contains('full')) shrink(); else if (zi.naturalWidth > zi.clientWidth * 1.15) grow.apply(null, spot(e, zi));
      });
      // «Назад» на телефоне закрывает картинку, а не страницу
      addEventListener('popstate', function () { if (z.open) z.close(); });
      z.addEventListener('close', function () { if (history.state && history.state.zoom) history.back(); });
    }
    var at = spot(e, im);
    zi.src = im.currentSrc || im.src; zi.alt = im.alt; shrink(); z.showModal(); z.scrollTo(0, 0);
    try { history.pushState({ zoom: 1 }, ''); } catch (x) { }
    if (innerWidth <= 860 && zi.naturalWidth > innerWidth * 1.3) grow(at[0], at[1]);
  });

  // поиск
  // сначала приходят заголовки (140 КБ), по ним уже можно искать; тексты уроков (3 МБ) догружаются следом
  var data = null, wait = null, full = null, ready = false, find, ver = (d.currentScript.src.split('?')[1] || '');      // тот же номер сборки, что у site.js: заголовки и тексты всегда от одной сборки
  function script(name) {
    return new Promise(function (ok, no) { var s = d.createElement('script'); s.src = root + 'assets/' + name + (ver && '?' + ver); s.onload = ok; s.onerror = no; d.head.appendChild(s); });
  }
  var lib = null;
  function engine() { return lib || (lib = script('search.js').catch(function (e) { lib = null; throw e; })); }
  // слова для фильтров: сначала как написаны, а когда придёт search.js, с окончаниями и синонимами. Ответ: на каждое слово список его форм
  function terms(q, again) {
    if (window.KURS_SEARCH) return window.KURS_SEARCH.words(q);
    if (q.trim()) engine().then(again, function () { });
    return norm(q).split(/\s+/).filter(Boolean).map(function (w) { return [w]; });
  }
  function has(text, ws) { return ws.every(function (f) { return f.some(function (w) { return text.indexOf(w) >= 0; }); }); }
  function load() {
    return wait || (wait = Promise.all([engine(), script('search-heads.js')]).then(function () {
      data = window.KURS_DATA; find = window.KURS_SEARCH.find(data, function () { return ready; });
      data.s.forEach(function (r) { r[3] = r[4] = ''; r[5] = norm(r[2]); });
      data.p.forEach(function (p) { p[5] = p[4]; p[4] = norm(p[1]); });
      full = script('search-text.js').then(spread);
      full.catch(function () { });
      return data;
    }, function (e) { wait = null; throw e; }));
  }
  // тексты раскладываются кусками по 10 мс, чтобы страница не замирала на телефоне
  function spread() {
    var x = window.KURS_TEXT, i = 0;
    return new Promise(function (ok) {
      (function go() {
        for (var t = performance.now(); i < x.length && performance.now() - t < 10; i++) { data.s[i][3] = x[i]; data.s[i][4] = norm(x[i]); }
        if (i < x.length) setTimeout(go); else { ready = true; window.KURS_TEXT = null; ok(); }
      })();
    });
  }
  function norm(s) { return s.toLowerCase().replace(/ё/g, 'е').replace(/[\u00ad\u200b\u2060]/g, ''); }        // невидимые знаки в «кбит/с» и «Wi-Fi» не мешают искать
  function mark(el, text, ts) {
    var n = norm(text), i = 0;
    while (i < text.length) {
      var b = -1, l = 0; ts.forEach(function (t) { var k = window.KURS_SEARCH.at(n, t, i); if (k >= 0 && (b < 0 || k < b)) { b = k; l = t.length; } });
      if (b < 0) break;
      el.appendChild(d.createTextNode(text.slice(i, b))); var m = d.createElement('mark'); m.textContent = text.slice(b, b + l); el.appendChild(m); i = b + l;
    }
    el.appendChild(d.createTextNode(text.slice(i)));
  }
  function show(box, hits, q) {
    box.textContent = '';
    if (!hits.length) { var p = d.createElement('p'); p.textContent = q.trim() ? 'Ничего не нашлось. Попробуйте одно слово или его начало.' : ''; box.appendChild(p); return; }
    if (hits.said && hits.said.length) { var w = d.createElement('p'); w.className = 'sd-w'; w.setAttribute('role', 'status'); w.textContent = 'Опечатка? ' + hits.said.map(function (x) { return 'Вместо «' + x[0] + '» ищу «' + x[1] + '»'; }).join('. ') + '.'; box.appendChild(w); }
    hits.forEach(function (h) {
      var a = d.createElement('a'); a.className = 'hit'; a.href = root + h.p[0] + (h.r[1] ? '#' + h.r[1] : '');
      var i = d.createElement('i'); i.textContent = h.p[2] + (h.r[2] ? ': ' + h.p[1] : ''); a.appendChild(i); a.appendChild(d.createElement('br'));
      var b = d.createElement('b'); mark(b, h.r[2] || h.p[1], h.t); a.appendChild(b);
      var x = h.r[4], at = -1; h.t.some(function (t) { at = window.KURS_SEARCH.at(x, t, 0); return at >= 0; });
      var from = Math.max(0, at - 50); if (from) { var sp = h.r[3].indexOf(' ', from); if (sp > 0 && sp < at) from = sp + 1; }
      var s = d.createElement('small'), t = h.r[3].slice(from, from + 170); mark(s, (from ? '… ' : '') + t + (h.r[3].length > from + 170 ? ' …' : ''), h.t); a.appendChild(s);
      box.appendChild(a);
    });
  }
  var dlg = $('.sd'), inp = $('input', dlg), box = $('.sd-r', dlg), tm;
  // пустое окно подсказывает, что спросить можно обычными словами
  function hints() {
    box.textContent = ''; box.appendChild(el('p', '', 'Спросите обычными словами, например:')); var r = box.appendChild(el('div', 'sd-q'));
    ['плата не видна компьютеру', 'дребезг кнопки', 'подключить дисплей', 'отменить коммит', 'как читать даташит', 'что купить'].forEach(function (t) {
      var b = r.appendChild(el('button', '', t));
      b.addEventListener('click', function () { inp.value = t; inp.dispatchEvent(new Event('input')); inp.focus(); });
    });
  }
  function hook(input, out, kind) {
    var note = function (t) { var p = d.createElement('p'); p.className = 'sd-w'; p.setAttribute('role', 'status'); p.textContent = t; return p; };
    // тексты ещё едут: показываем то, что нашлось в заголовках, и говорим, что поиск не закончен
    var draw = function () {
      var q = input.value.trim().length > 1 ? input.value : '', hits = q ? find(q, kind) : [];
      if (!q && out === box) return hints();
      if (ready || !q) return show(out, hits, q);
      if (hits.length) show(out, hits, q); else out.textContent = '';
      var p = out.appendChild(note('Ищу в текстах уроков…'));
      full.then(function () { if (input.value === q) draw(); }, function () { p.textContent = 'Тексты уроков не загрузились, здесь только заголовки. Проверьте интернет и нажмите ещё раз.'; });
    };
    input.addEventListener('input', function () {
      clearTimeout(tm); tm = setTimeout(function () {
        if (!data && input.value.trim().length > 1) { out.textContent = ''; out.appendChild(note('Открываю поиск…')); }
        load().then(draw, function () { out.textContent = 'Поиск не загрузился. Проверьте интернет и попробуйте ещё раз. Если вы открыли курс с диска, папка «Сайт» должна быть скопирована целиком.'; });
      }, 110);
    });
  }
  hook(inp, box, '');
  function open() { if (!dlg.open) dlg.showModal(); inp.focus(); inp.select(); if (!inp.value.trim()) hints(); load().catch(function () { }); }
  d.addEventListener('click', function (e) {
    if (e.target.closest('[data-search]')) open();
    else if (e.target === dlg || e.target.closest('[data-close]') || (e.target.closest('.sd .hit'))) dlg.close();
  });
  d.addEventListener('keydown', function (e) {
    var typing = /INPUT|TEXTAREA/.test(d.activeElement.tagName);
    if ((!typing && (e.key === '/' || e.key === '.' && e.code === 'Slash')) || ((e.ctrlKey || e.metaKey) && e.code === 'KeyK')) { e.preventDefault(); open(); return; }
    if (!dlg.open) return;
    var hs = $$('.hit', box), k = hs.findIndex(function (h) { return h.classList.contains('on'); });
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); if (!hs.length) return; if (k >= 0) hs[k].classList.remove('on');
      k = (k + (e.key === 'ArrowDown' ? 1 : -1) + hs.length) % hs.length; hs[k].classList.add('on'); hs[k].scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && hs.length && d.activeElement === inp) { e.preventDefault(); hs[Math.max(k, 0)].click(); }
  });

  // задания с ответом на странице. Разметку делает quiz.py, ответы лежат в kurs:q
  var saved = store.get('q', {}), sets = {}, qr = $('.qr'), hit = -1;
  function plain(s) {
    return s.toLowerCase().replace(/[’‘ʼ`´]/g, "'").replace(/[‐‑–—−]/g, '-').replace(/[µμ]/g, 'u').replace(/ω/g, 'ohm').replace(/ё/g, 'е')
      .replace(/(\d),(\d)/g, '$1.$2').replace(/\s+/g, ' ').replace(/(\d) (?=\d{3}(\D|$))/g, '$1').replace(/(\d) (?=[a-zа-я°%])/g, '$1').replace(/ ?\/ ?/g, '/').trim().replace(/\s*[.!?;]+$/, '');
  }
  // «25», «25°», «25 градусов» и «25 °C» это один ответ. Ошибка только в известной другой единице: кОм вместо Ом
  var UNITS = ' в мв мкв кв а ма мка на ом мом ком вт мвт квт ф мкф нф пф гн мгн мкгн гц кгц мгц ггц с мс мкс нс мин ч м мм см км г кг мг % °c °f к кбайт мбайт байт бит дб мач ач вч раз ';
  function num(s) {
    var m = /^([+-]? ?\d+(?:\.\d+)?)\s*([a-zа-я°%].*)?$/.exec(plain(s));
    return m && [+m[1].replace(' ', ''), (m[2] || '').replace(/[\s·*.]/g, '').replace(/°с/, '°c').replace(/ohm$/, 'ом')];
  }
  function same(t, v) {
    if (plain(t) === plain(v)) return true;
    var a = num(t), b = num(v);
    return !!a && !!b && a[0] === b[0] && (!a[1] || !b[1] || a[1] === b[1] || UNITS.indexOf(' ' + b[1] + ' ') < 0);
  }
  function fits(list, v) {        // среди верных есть и запись с единицей, и голое число: единицу сверяем с первой
    var full = list.filter(function (t) { var n = num(t); return n && n[1]; });
    return list.some(function (t) { var n = num(t); return n && !n[1] && full.length ? plain(t) === plain(v) || (num(v) || [])[1] === '' && same(t, v) : same(t, v); });
  }
  window.KURS_FITS = fits;      // тем же сравнением пользуется recall.js
  $$('.qz').forEach(function (z) {
    var id = z.dataset.q, self = z.dataset.t === 'self', qs = $$('.q', z), sum = z.appendChild(el('div', 'qz-s')),
      hs = qs.map(function (q) { return q.dataset.h; }), named = hs.every(Boolean), was = saved[id] || {},      // ответ хранится по имени вопроса (qkeys.py), прежние записи – по номеру версии
      a = was.h && named ? hs.map(function (h) { return was.h[h]; }) : was.v && z.dataset.v.split(' ').indexOf(was.v) >= 0 ? was.a : [];
    sum.setAttribute('role', 'status');
    function right(q) { return q.dataset.r.split(' ').map(Number); }
    function good(i) {        // верно ли отвечено на вопрос i, null: ответа ещё нет
      var q = qs[i], v = a[i];
      if (v == null) return null;
      if (q.dataset.r) { var r = right(q); v = [].concat(v); return v.length === r.length && r.every(function (k) { return v.indexOf(k) >= 0; }); }
      if (q.dataset.a) return fits(JSON.parse(q.dataset.a), v);
      return v === 1;
    }
    function score() {
      var r = { n: qs.length, left: 0, good: 0, bad: [] };
      qs.forEach(function (q, i) { var g = good(i); if (g === null) r.left++; else if (g) r.good++; else r.bad.push(i + 1); });
      return r;
    }
    function keep() { var o = {}; hs.forEach(function (h, i) { if (a[i] != null) o[h] = a[i]; }); saved[id] = named ? { h: o } : { v: z.dataset.v, a: a }; store.set('q', saved); }
    if (was.v && a.length) keep();
    function answer(i, v) { a[i] = v; keep(); draw(i); total(); result(); }
    function draw(i) {
      var q = qs[i], g = good(i), has = g !== null, w = $('.q-w', q), f = $('.q-f', q), gap = $$('.gap', q), show = q.dataset.show, r, p;
      q.classList.toggle('is-ok', g === true); q.classList.toggle('is-no', g === false);
      if (q.dataset.r) {
        r = right(q); p = has ? [].concat(a[i]) : [];
        var bs = $$('.q-o button', q);
        bs.forEach(function (b, k) {
          b.className = !has ? '' : r.indexOf(k) >= 0 ? 'ok' : p.indexOf(k) >= 0 ? 'no' : 'off';
          b.setAttribute('aria-pressed', p.indexOf(k) >= 0); b.setAttribute('aria-disabled', has);
        });
        if ($('.q-go', q)) { $('.q-go', q).hidden = has; $('.q-go', q).disabled = true; }
        show = r.length === 1 ? bs[r[0]].textContent : '';
      }
      if (f) { var inp = $('input', f); inp.value = has ? a[i] : ''; inp.readOnly = has; $('button', f).hidden = has; }
      if (w) { w.hidden = !has; $('b', w).textContent = g ? 'Верно.' : 'Неверно.' + (show && show.length < 31 ? ' Правильно: ' + show.replace(/\.$/, '') + '.' : ''); }
      if (gap.length === 1) {      // верное слово встаёт на место пропуска
        gap[0].innerHTML = has ? '' : '<span class="vh">пропуск</span>'; if (has) gap[0].textContent = show.replace(/^[–-]$/, '');
        gap[0].classList.toggle('on', has); gap[0].hidden = has && !gap[0].textContent;
      }
      $$('.q-m button', q).forEach(function (b, k) { b.setAttribute('aria-pressed', has && a[i] === 1 - k); });
      $$('.q-say', q).forEach(function (b) { b.hidden = !has; });
    }
    function total() {
      var s = score(), n = s.n - s.left, b;
      sum.textContent = ''; sum.hidden = !n; if (!n) return;
      sum.appendChild(el('b', '', s.left ? 'Отвечено ' + n + ' из ' + s.n : (self ? 'Знаете ' : 'Верно ') + s.good + ' из ' + s.n));
      if (!s.left && s.bad.length) sum.appendChild(el('span', '', (self ? 'Повторить вопросы: ' : 'Посмотрите ещё раз: ') + s.bad.join(', ')));
      b = sum.appendChild(el('button', '', 'Начать заново'));
      b.addEventListener('click', function () {
        a = []; delete saved[id]; store.set('q', saved);
        qs.forEach(function (q, i) { $$('.qa', q).forEach(function (x) { x.open = false; }); draw(i); });
        total(); result(); z.scrollIntoView({ block: 'nearest' }); $('button,summary,input', z).focus({ preventScroll: true });
      });
      if (qr && !s.left) { b = sum.appendChild(el('a', '', 'К результату теста')); b.href = '#' + (qr.id = qr.id || 'itog'); }
    }
    sets[id] = score;
    qs.forEach(function (q, i) {
      var bs = $$('.q-o button', q), many = q.dataset.m !== undefined, go = $('.q-go', q), f = $('.q-f', q), qa = $('.qa > div', q);
      var picked = function () { return bs.map(function (b, k) { return b.getAttribute('aria-pressed') === 'true' ? k : -1; }).filter(function (k) { return k >= 0; }); };
      bs.forEach(function (b, k) {
        b.addEventListener('click', function () {
          if (a[i] != null) return;
          if (!many) return answer(i, k);
          b.setAttribute('aria-pressed', b.getAttribute('aria-pressed') !== 'true'); go.disabled = !picked().length;
        });
      });
      if (go) go.addEventListener('click', function () { answer(i, picked()); });
      if (f) f.addEventListener('submit', function (e) { e.preventDefault(); var v = $('input', f).value.trim(); if (v && a[i] == null) answer(i, v); });
      if (qa) {
        var m = qa.appendChild(el('p', 'q-m'));
        (self ? ['Знаю', 'Повторить'] : ['Получилось', 'Не получилось']).forEach(function (t, k) { m.appendChild(el('button', '', t)).addEventListener('click', function () { answer(i, 1 - k); }); });
      }
      draw(i);
    });
    total();
  });
  // список приёмки задания: галочки хранятся в этом браузере
  var ck = store.get('ck', {});
  $$('[data-ck]').forEach(function (c) {
    c.checked = !!ck[c.dataset.ck];
    c.addEventListener('change', function () { if (c.checked) ck[c.dataset.ck] = 1; else delete ck[c.dataset.ck]; store.set('ck', ck); });
  });
  // итог теста: какое правило подошло. Как только ответов хватает, показываем совет, остальные части можно не проходить
  function result() {
    if (!qr) return;
    var parts = JSON.parse(qr.dataset.parts), rules = JSON.parse(qr.dataset.rules), wait = [], seen = {};
    var fit = rules.some(function (r, i) {
      var sum = 0; wait = [];
      r.p.forEach(function (p) { var s = sets[parts[p]]; if (!s) return; s = s(); sum += s.good; seen[p] = s; if (s.left) wait.push(p); });
      if (wait.length) return true;
      if (r.lt === undefined && r.ge === undefined || sum < r.lt || sum >= r.ge) { hit = i; return true; }
    });
    var ready = fit && !wait.length, li = $$('li', qr), tr = [], t = qr.nextElementSibling;
    if (!ready) hit = -1;
    while (t && !t.classList.contains('tw') && !/^H\d$/.test(t.tagName)) t = t.nextElementSibling;
    if (t && t.classList.contains('tw')) tr = $$('tbody tr', t);
    li.forEach(function (e, i) { e.hidden = i !== hit; });
    if (tr.length === li.length) tr.forEach(function (e, i) { e.classList.toggle('sel', i === hit); });
    qr.classList.toggle('on', ready);
    var name = function (p) { return p.length === 1 ? 'часть ' + p : '«' + p + '»'; };
    $('p', qr).textContent = ready ? Object.keys(seen).map(function (p) { return name(p) + ': ' + seen[p].good + ' из ' + seen[p].n; }).join(', ').replace(/^./, function (c) { return c.toUpperCase(); }) + '.'
      : 'Ваш результат появится здесь. Осталось ответить: ' + wait.map(name).join(', ') + '.';
  }
  result();
  // подпись на кнопке «Показать ответ»
  d.addEventListener('toggle', function (e) { var q = e.target; if (q.classList && q.classList.contains('qa') && !q.classList.contains('q-ck')) $('summary', q).textContent = q.open ? 'Скрыть ответ' : 'Показать ответ'; }, true);

  // слова и звуки, которые можно послушать: ссылка .say ведёт на запись, нажатие играет её на месте
  var says = $$('.say'), au, now, queue = [], qb, slow = store.get('slow', false);
  function hush() { queue = []; if (au) au.pause(); if (now) now.classList.remove('on'); now = null; if (qb) { qb.textContent = 'Слушать подряд'; qb.setAttribute('aria-pressed', false); qb = null; } }
  function say(a, next) {
    if (!au) au = new Audio();
    if (now) now.classList.remove('on');
    now = a; a.classList.add('on');
    au.onended = function () { a.classList.remove('on'); if (next) setTimeout(function () { if (now === a) next(); }, 650); else now = null; };
    au.onerror = function () { a.classList.remove('on'); a.classList.add('off'); a.title = 'Запись не открылась'; if (next) next(); };
    au.src = a.getAttribute('href'); au.defaultPlaybackRate = au.playbackRate = slow ? .75 : 1;
    var p = au.play(); if (p) p.catch(function () { });
  }
  function line() { var a = queue.shift(); if (!a) return hush(); a.scrollIntoView({ block: 'nearest' }); say(a, line); if (queue[0] && Audio.ahead) Audio.ahead(queue[0].getAttribute('href')); }        // следующее слово грузится заранее, packs.js
  // длинная запись из урока: плеер открывается под абзацем, в нём есть пауза и перемотка
  if ($('.rec')) d.addEventListener('click', function (e) {
    var a = e.target.closest('.rec'), p, box; if (!a || e.ctrlKey || e.metaKey) return;
    e.preventDefault(); hush(); p = a.player;
    if (!p) { p = a.player = el('audio', 'qz-a'); p.controls = true; p.src = a.getAttribute('href'); box = a.closest('p,li,td,dd'); if (box.tagName === 'P') box.after(p); else box.appendChild(p); }
    if (p.paused) { $$('audio').forEach(function (x) { x.pause(); }); p.play().catch(function () { }); } else p.pause();
  });
  if (says.length) {
    d.addEventListener('click', function (e) {
      var a = e.target.closest('.say'); if (!a || e.ctrlKey || e.metaKey) return;
      e.preventDefault(); var again = now === a && au && !au.paused; hush(); if (!again) say(a);
    });
    $$('.tw').forEach(function (t) {
      var list = $$('.say', t); if (list.length < 4) return;
      if (t.classList.contains('dbl')) {      // две половины рядом: сначала вся левая, потом правая
        var side = function (a) { var c = a.closest('td'); return c && c.cellIndex >= c.parentNode.cells.length / 2 ? 1 : 0; };
        list = list.filter(function (a) { return !side(a); }).concat(list.filter(side));
      }
      var bar = el('p', 'say-b'), b = bar.appendChild(el('button', '', 'Слушать подряд')), s = bar.appendChild(el('button', 'slow', 'Медленнее'));
      b.addEventListener('click', function () { var mine = qb === b; hush(); if (mine) return; qb = b; b.textContent = 'Остановить'; b.setAttribute('aria-pressed', true); queue = list.slice(); line(); });
      s.setAttribute('aria-pressed', slow);
      s.addEventListener('click', function () { slow = !slow; store.set('slow', slow); $$('.say-b .slow').forEach(function (x) { x.setAttribute('aria-pressed', slow); }); if (au) au.playbackRate = slow ? .75 : 1; });
      var h = t.previousElementSibling; (h && h.classList.contains('swh') ? h : t).before(bar);
    });
  }

  // шпаргалки
  var cf = $('[data-cheat-find]');
  if (cf) { var cr = $('.cr'), cl = $('.cl'); hook(cf, cr, 'c'); cf.addEventListener('input', function () { cl.hidden = cf.value.trim().length > 1; if (!cl.hidden) cr.textContent = ''; }); }
  var ff = $('[data-filter]');
  if (ff) {
    var secs = $$('.cheat > section'), txt = secs.map(function (s) { return norm(s.textContent); });
    ff.addEventListener('input', function sift() {
      var ts = terms(ff.value, sift), any = false, lastSec = null;
      secs.forEach(function (s, i) {
        var hit = has(txt[i], ts);
        if (s.classList.contains('sec')) { lastSec = s; s.hidden = !hit; } else { s.hidden = !hit; if (hit && lastSec) lastSec.hidden = false; }
        any = any || hit;
      });
      $('.none').hidden = any;
    });
  }

  // общие помощники для nav.js
  window.KURS = { $: $, $$: $$, el: el, root: root, script: script, norm: norm, terms: terms, has: has, done: function () { return store.get('done', {}); } };
})();
