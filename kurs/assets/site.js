(function () {
  'use strict';
  var d = document, root = d.body.dataset.root || '', $ = function (s, e) { return (e || d).querySelector(s); }, $$ = function (s, e) { return [].slice.call((e || d).querySelectorAll(s)); };
  var store = {
    get: function (k, def) { try { return JSON.parse(localStorage.getItem('kurs:' + k)) || def; } catch (e) { return def; } },
    set: function (k, v) { try { localStorage.setItem('kurs:' + k, JSON.stringify(v)); } catch (e) { } }
  };

  // тема: цвета перетекают плавно, выбор общий с основным сайтом (ключ theme)
  var html = d.documentElement, timer;
  $('[data-theme-toggle]').addEventListener('click', function () {
    var dark = html.dataset.theme ? html.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    html.classList.add('theming');
    html.dataset.theme = dark ? 'light' : 'dark';
    clearTimeout(timer); timer = setTimeout(function () { html.classList.remove('theming'); }, 520);
    try { localStorage.setItem('theme', html.dataset.theme); } catch (e) { }
  });
  // страница, открытая кнопкой «Назад», берёт тему, выбранную позже
  addEventListener('pageshow', function (e) {
    var t; try { t = localStorage.getItem('theme'); } catch (x) { }
    if (e.persisted && t) html.dataset.theme = t;
  });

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
    store.set('last', { u: db.dataset.done, t: d.body.dataset.title });
  }
  paint();
  var cont = $('.cont:not([data-next])'), last = store.get('last', null);
  if (cont && last && /^m\d\d\/[\w-]+\.html$/.test(last.u)) { cont.href = last.u; $('b', cont).textContent = last.t; cont.hidden = false; }

  // маршрут: сколько пройдено и что дальше
  var road = $('.road');
  if (road) {
    var way = $$('.blk li', road), got = way.filter(function (e) { return done[e.dataset.l]; }).length,
      nxt = way.filter(function (e) { return e.dataset.l && !done[e.dataset.l]; })[0], bx = $('[data-next]', road), ps = $('[data-road]', road);
    if (got) { ps.textContent = 'Пройдено ' + got + ' из ' + way.length + (nxt ? '' : '. Остальные уроки готовятся'); ps.hidden = false; }
    if (nxt) { bx.href = $('a', nxt).getAttribute('href'); $('small', bx).textContent = got ? 'Дальше по маршруту' : 'Начните отсюда'; $('b', bx).textContent = $('.n', nxt).textContent + ' ' + $('b', nxt).textContent; bx.hidden = false; }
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

  // увеличение картинок
  var z;
  d.addEventListener('click', function (e) {
    var im = e.target.closest('figure img, .card img'); if (!im) return;
    if (!z) {
      z = d.createElement('dialog'); z.className = 'zoom'; z.setAttribute('aria-label', 'Картинка крупно'); z.innerHTML = '<img alt="">'; d.body.appendChild(z);
      z.addEventListener('click', function () { z.close(); });
    }
    var i = $('img', z); i.src = im.src; i.alt = im.alt; z.showModal();
  });

  // поиск
  var data = null, wait = null;
  function load() {
    if (data) return Promise.resolve(data);
    return wait || (wait = new Promise(function (ok, no) {
      var s = d.createElement('script'); s.src = root + 'assets/search-data.js';
      s.onload = function () {
        data = window.KURS_DATA;
        data.s.forEach(function (r) { r[4] = norm(r[3]); r[5] = norm(r[2]); });
        data.p.forEach(function (p) { p[4] = norm(p[1]); });
        ok(data);
      };
      s.onerror = function () { wait = null; no(); }; d.head.appendChild(s);
    }));
  }
  function norm(s) { return s.toLowerCase().replace(/ё/g, 'е'); }
  // русские окончания отбрасываем, чтобы «кнопки» находило «кнопку»
  function stem(w) {
    if (!/^[а-я]{5,}$/.test(w)) return w;
    var s = w.replace(/(иями|ями|ами|ого|его|ому|ему|ыми|ими|иях|ться|ешь|ить|ать|ять|еть|ов|ев|ей|ой|ый|ий|ая|яя|ое|ее|ые|ие|ую|юю|ом|ем|ам|ям|ах|ях|ию|ия|ии|а|я|о|е|и|ы|у|ю|ь|й)$/, '');
    return s.length >= 4 ? s : w.slice(0, 4);
  }
  function find(q, kind, max) {
    var words = norm(q).split(/[^\wа-я.\-+#>]+/).filter(Boolean), ts = words.map(stem), full = norm(q).trim(), res = [];
    if (!ts.length) return res;
    data.s.forEach(function (r) {
      var p = data.p[r[0]]; if (kind && p[3] !== kind) return;
      var sc = 0;
      for (var i = 0; i < ts.length; i++) {
        var t = ts[i], a = 0;
        if (r[5].indexOf(t) >= 0) a += 12;
        if (p[4].indexOf(t) >= 0) a += r[1] ? 3 : 14;
        var x = r[4].indexOf(t); if (x >= 0) { a += 3; if (r[4].indexOf(t, x + 1) >= 0) a += 1; }
        if (!a) return; sc += a;
      }
      if (ts.length > 1 && r[5].indexOf(full) >= 0) sc += 15; else if (ts.length > 1 && r[4].indexOf(full) >= 0) sc += 7;
      if (p[3] === 'c') sc += 4;
      if (/источник|содержание/.test(r[5])) sc -= 8;
      res.push([sc, r, p]);
    });
    res.sort(function (a, b) { return b[0] - a[0]; });
    var per = {}; res = res.filter(function (x) { var k = x[1][0]; per[k] = (per[k] || 0) + 1; return per[k] <= (kind ? 6 : 3); });
    return res.slice(0, max || 30).map(function (x) { return { p: x[2], r: x[1], t: ts }; });
  }
  function mark(el, text, ts) {
    var n = norm(text), i = 0;
    while (i < text.length) {
      var b = -1, l = 0; ts.forEach(function (t) { var k = n.indexOf(t, i); if (k >= 0 && (b < 0 || k < b)) { b = k; l = t.length; } });
      if (b < 0) break;
      el.appendChild(d.createTextNode(text.slice(i, b))); var m = d.createElement('mark'); m.textContent = text.slice(b, b + l); el.appendChild(m); i = b + l;
    }
    el.appendChild(d.createTextNode(text.slice(i)));
  }
  function show(box, hits, q) {
    box.textContent = '';
    if (!hits.length) { var p = d.createElement('p'); p.textContent = q.trim() ? 'Ничего не нашлось. Попробуйте одно слово или его начало.' : ''; box.appendChild(p); return; }
    hits.forEach(function (h) {
      var a = d.createElement('a'); a.className = 'hit'; a.href = root + h.p[0] + (h.r[1] ? '#' + h.r[1] : '');
      var i = d.createElement('i'); i.textContent = h.p[2] + (h.r[2] ? ': ' + h.p[1] : ''); a.appendChild(i); a.appendChild(d.createElement('br'));
      var b = d.createElement('b'); mark(b, h.r[2] || h.p[1], h.t); a.appendChild(b);
      var x = h.r[4], at = -1; h.t.some(function (t) { at = x.indexOf(t); return at >= 0; });
      var from = Math.max(0, at - 50); if (from) { var sp = h.r[3].indexOf(' ', from); if (sp > 0 && sp < at) from = sp + 1; }
      var s = d.createElement('small'), t = h.r[3].slice(from, from + 170); mark(s, (from ? '… ' : '') + t + (h.r[3].length > from + 170 ? ' …' : ''), h.t); a.appendChild(s);
      box.appendChild(a);
    });
  }
  var dlg = $('.sd'), inp = $('input', dlg), box = $('.sd-r', dlg), tm;
  function hook(input, out, kind) {
    input.addEventListener('input', function () {
      clearTimeout(tm); tm = setTimeout(function () {
        load().then(function () { show(out, input.value.trim().length > 1 ? find(input.value, kind) : [], input.value.trim().length > 1 ? input.value : ''); },
          function () { out.textContent = 'Не удалось открыть файл поиска assets/search-data.js. Проверьте, что папка «Сайт» скопирована целиком.'; });
      }, 110);
    });
  }
  hook(inp, box, '');
  function open() { if (!dlg.open) dlg.showModal(); inp.focus(); inp.select(); load().catch(function () { }); }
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

  // шпаргалки
  var cf = $('[data-cheat-find]');
  if (cf) { var cr = $('.cr'), cl = $('.cl'); hook(cf, cr, 'c'); cf.addEventListener('input', function () { cl.hidden = cf.value.trim().length > 1; if (!cl.hidden) cr.textContent = ''; }); }
  var ff = $('[data-filter]');
  if (ff) {
    var secs = $$('.cheat > section'), txt = secs.map(function (s) { return norm(s.textContent); });
    ff.addEventListener('input', function () {
      var ts = norm(ff.value).split(/\s+/).filter(Boolean).map(stem), any = false, lastSec = null;
      secs.forEach(function (s, i) {
        var hit = ts.every(function (t) { return txt[i].indexOf(t) >= 0; });
        if (s.classList.contains('sec')) { lastSec = s; s.hidden = !hit; } else { s.hidden = !hit; if (hit && lastSec) lastSec.hidden = false; }
        any = any || hit;
      });
      $('.none').hidden = any;
    });
  }
})();
