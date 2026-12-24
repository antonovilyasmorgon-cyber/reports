/* Словарь модуля 14: поиск, повторение слов через растущие сроки, слова и фразы на слух.
   DICT = {s: [[тема, название, урок], …], n: {урок: название}, m: {тема: [слова из других тем]}, w: слова, a: сокращения, f: фразы, l: надписи, au: записи}. Внешних запросов нет. */
(function () {
  'use strict';
  const D = window.DICT, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => [...(r || document).querySelectorAll(s)];
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const plural = (n, a, b, c) => { const m = n % 100, k = n % 10; return n + ' ' + (m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c); };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  const norm = s => String(s).toLowerCase().replace(/\u0301/g, '').replace(/ё/g, 'е').replace(/[’‘`]/g, "'").replace(/[‑–—…-]/g, ' ').replace(/\s+/g, ' ').trim();
  const SEC = Object.fromEntries(D.s), W = D.w.map(a => ({ k: 'w', id: a[0], en: a[1], ipa: a[2], ru: a[3], ex: a[4], exru: a[5], nt: a[6], sec: a[7], au: a[8], ax: a[9] }));
  const A = D.a.map(a => ({ k: 'a', en: a[0], rd: a[1], full: a[2], ru: a[3], pl: a[4], pf: a[5] })), F = D.f.map(a => ({ k: 'f', g: a[0], en: a[1], ru: a[2], pl: a[3] })), L = D.l.map(a => ({ k: 'l', g: a[0], en: a[1], ru: a[2], pl: a[3] }));
  const by = Object.fromEntries(W.map(w => [w.id, w])), app = $('#app');
  /* темы по урокам: у слова одна своя тема, но встречаться оно может и в других; «u14.5» – все темы урока сразу */
  const LES = {}, ALSO = Object.fromEntries(Object.entries(D.m || {}).map(([k, v]) => [k, new Set(v)]));
  D.s.forEach(([k, , n]) => { if (n) (LES[n] = LES[n] || []).push(k); });
  const inn = (w, k) => !k || w.sec === k || !!(ALSO[k] && ALSO[k].has(w.id)) || !!(k[0] === 'u' && LES[k.slice(1)] && LES[k.slice(1)].some(t => inn(w, t)));
  const topic = h => SEC[h] ? h : ((n, l) => (l = LES[n]) ? (l.length > 1 ? 'u' + n : l[0]) : '')(/^\d+$/.test(h) ? '14.' + h : String(h).replace(/^u/, ''));

  /* звук */
  const spk = '<svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 7.5v5h3.200L11 16.500v-13L6.200 7.500z" fill="currentColor"/><path d="M14 7.200a4 4 0 0 1 0 5.600M16.300 4.800a7.300 7.300 0 0 1 0 10.400"/></svg>';
  let au = null, turn = 0;
  const src = i => D.dir ? D.dir + D.au[i] + '.mp3' : 'data:audio/mpeg;base64,' + D.au[i];
  const lamp = i => $$('[data-s]').forEach(b => b.classList.toggle('d-on', i !== null && b.dataset.s === String(i)));
  function stop() { turn++; if (au) { au.pause(); au = null; } lamp(null); }
  function play(i, slow) {
    stop(); if (i === null || i === undefined || i < 0) return Promise.resolve(false);
    const t = turn, a = au = new Audio(src(i)); a.playbackRate = slow ? .72 : 1; lamp(i);
    return new Promise(res => { const end = ok => { if (t === turn) lamp(null); res(ok && t === turn); }; a.onended = () => end(true); a.onerror = () => end(false); const p = a.play(); if (p) p.catch(() => end(false)); });
  }
  const snd = (i, name, cls) => i === null || i === undefined || i < 0 ? '' : `<button type="button" class="d-s ${cls || ''}" data-s="${i}" aria-label="Послушать: ${esc(name)}" title="Послушать">${spk}</button>`;
  document.addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; if (b.classList.contains('d-on')) stop(); else play(+b.dataset.s, e.shiftKey); });
  /* слова и фразы внутри строки становятся нажимаемыми */
  function mark(t, pl) {
    let out = '', at = 0;
    (pl || []).forEach(([x, i]) => { const k = t.indexOf(x, at); if (k < 0) return; out += esc(t.slice(at, k)) + `<button type="button" class="d-p" data-s="${i}" title="Послушать">${esc(x)}</button>`; at = k + x.length; });
    return out + esc(t.slice(at));
  }

  /* память браузера */
  const K = 'kurs:t14:', get = (k, d) => { try { const v = localStorage.getItem(K + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, put = (k, v) => { try { localStorage.setItem(K + k, JSON.stringify(v)); } catch (e) { } };
  const STEP = [0, 1, 3, 7, 16, 35, 80], KNOWN = 4;
  let C = get('cards', {});
  const day = n => { const d = new Date(); return +new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); };
  const due = () => Object.keys(C).filter(k => by[k] && C[k].t <= Date.now()).sort((a, b) => C[a].t - C[b].t);
  const save = (id, b, err) => { const c = C[id] || { n: 0, e: 0 }; C[id] = { b, t: day(STEP[b]), n: c.n + 1, e: c.e + (err ? 1 : 0) }; put('cards', C); };
  const state = id => !C[id] ? '' : C[id].b >= KNOWN ? '<span class="d-st">знаю</span>' : '<span class="d-st">учу</span>';

  /* 1. поиск */
  const LAY = Object.fromEntries([...'йцукенгшщзхъфывапролджэячсмитьбю'].map((c, i) => [c, 'qwertyuiop[]asdfghjkl;\'zxcvbnm,.'[i]])), YAL = Object.fromEntries(Object.entries(LAY).map(([a, b]) => [b, a]));
  const flip = s => [...s].map(c => LAY[c] || YAL[c] || c).join('');
  const all = [...W, ...A, ...F, ...L];
  all.forEach(x => { x.q1 = norm(x.en.replace(/[()]/g, '')); x.q2 = norm(x.ru); x.q3 = norm([x.full, x.nt, x.ex, x.exru, ...(x.rd || []).flatMap(a => [a[0], a[1]])].filter(Boolean).join(' ')); });
  const AZ = W.slice().sort((a, b) => a.q1 < b.q1 ? -1 : 1);
  let V = { k: 'w', sec: '', q: '', n: 60 };
  function find(q) {
    q = norm(q); const re = new RegExp('(^|[^a-zа-я0-9])' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    return all.map((x, i) => { const s = x.q1 === q ? 0 : x.q1.startsWith(q) ? 1 : re.test(x.q1) ? 2 : re.test(x.q2) ? (x.q2.startsWith(q) ? 1.5 : 2.5) : q.length > 2 && (x.q1.includes(q) || x.q2.includes(q)) ? 4 : q.length > 2 && re.test(x.q3) ? 5 : 9; return [s + (x.k === 'w' ? 0 : x.k === 'a' ? .2 : .4), x.q1.length, i, x]; })
      .filter(a => a[0] < 9).sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]).map(a => a[3]);
  }
  function li(x) {
    if (x.k === 'w') return `<li>${snd(x.au, x.en)}<div class="d-t"><b lang="en">${esc(x.en)}</b>${state(x.id)} <span class="d-ipa">/${esc(x.ipa)}/</span></div><div class="d-r"><span class="d-ru">${esc(x.ru)}</span>${x.nt ? `<span class="d-nt">${esc(x.nt)}</span>` : ''}${x.ex ? `<p class="d-e"><button type="button" class="d-p" lang="en" data-s="${x.ax}" title="Послушать">${esc(x.ex)}</button><i>${esc(x.exru)}</i></p>` : ''}</div></li>`;
    if (x.k === 'a') { // у каждого чтения свой значок; если чтение одно, оно стоит в первом столбце
      const one = x.rd.length === 1, rd = x.rd.map(([t, h, n]) => `<span class="d-rd">${one ? '' : snd(n, t, 'd-sm')}<span><span class="d-ipa" lang="en">${esc(t)}</span>${h ? ` <span class="d-ht">«${esc(h)}»</span>` : ''}</span></span>`).join('');
      return `<li>${one ? snd(x.rd[0][2], x.en) : x.rd.length ? '<span></span>' : snd((x.pl[0] || [])[1], x.en)}<div class="d-t"><b lang="en">${mark(x.en, x.pl.length > 1 ? x.pl : [])}</b>${rd}</div><div class="d-r"><span class="d-ru">${esc(x.ru)}</span>${x.full ? `<p class="d-e" lang="en">${mark(x.full, x.pf)}</p>` : ''}</div></li>`;
    }
    return `<li>${snd((x.pl[0] || [])[1], x.en)}<div class="d-t" lang="en">${mark(x.en, x.pl.length > 1 ? x.pl : [])}</div><div class="d-r"><span class="d-ru">${esc(x.ru)}</span><span class="d-nt">${esc(x.g)}</span></div></li>`;
  }
  function list() {
    let r, q = V.q.trim(), fl = '';
    if (q) { r = find(q); if (!r.length) { r = find(flip(q.toLowerCase())); if (r.length) fl = flip(q.toLowerCase()); } if (V.k !== '*') { const o = r.filter(x => x.k === V.k && (V.k !== 'w' || inn(x, V.sec))); if (o.length) r = o; else if (r.length) fl += ' '; } }
    else r = V.k === 'w' ? (V.sec ? W.filter(x => inn(x, V.sec)) : AZ) : V.k === 'a' ? A : V.k === 'f' ? F : V.k === 'l' ? L : AZ;
    $('#cnt').textContent = r.length ? (q ? 'Найдено: ' + r.length : 'Всего здесь: ' + r.length) + (fl.trim() ? '. Похоже, была другая раскладка, искали «' + fl.trim() + '»' : fl ? '. В выбранном разделе такого нет, показано из всего словаря' : '') : 'Ничего не нашлось. Попробуйте начало слова или перевод.';
    $('#ls').innerHTML = r.slice(0, V.n).map(li).join(''); $('#more').hidden = r.length <= V.n;
  }
  const secs = (v, first) => {
    const o = (k, t) => `<option value="${k}"${v === k ? ' selected' : ''}>${esc(t)} (${W.filter(w => inn(w, k)).length})</option>`; let h = `<option value="">${first}</option>`, was = '';
    D.s.forEach(([k, t, n]) => { if (!n) h += o(k, t); else if (LES[n].length < 2) h += o(k, 'Урок ' + n + '. ' + t); else if (was !== n) h += `<optgroup label="${esc('Урок ' + n + '. ' + (D.n && D.n[n] || ''))}">` + o('u' + n, 'Урок ' + n + ', все темы') + LES[n].map(x => o(x, SEC[x])).join('') + '</optgroup>'; was = n; });
    return h;
  };
  function vSearch() {
    app.innerHTML = `<div class="d-flt"><input type="search" id="q" placeholder="По-английски или по-русски" aria-label="Поиск по словарю" autocomplete="off" spellcheck="false" value="${esc(V.q)}">
      <div class="d-row" id="kd">${[['w', 'Слова'], ['a', 'Сокращения'], ['f', 'Фразы'], ['l', 'Надписи'], ['*', 'Искать везде']].map(([k, t]) => `<button type="button" class="d-b d-sm" data-k="${k}" aria-pressed="${V.k === k}">${t}</button>`).join('')}</div>
      <label class="d-row" id="sl"><span>Тема:</span><select id="sc">${secs(V.sec, 'все темы, по алфавиту')}</select></label></div>
      <p class="d-cnt" id="cnt" role="status"></p><ul class="d-ls" id="ls"></ul><div class="d-act"><button type="button" class="d-b" id="more">Показать ещё</button></div>`;
    $('#sl').hidden = V.k !== 'w';
    $('#q').addEventListener('input', e => { V.q = e.target.value; V.n = 60; list(); });
    $('#kd').addEventListener('click', e => { const b = e.target.closest('[data-k]'); if (!b) return; V.k = b.dataset.k; V.n = 60; $$('#kd button').forEach(x => x.setAttribute('aria-pressed', x === b)); $('#sl').hidden = V.k !== 'w'; list(); });
    $('#sc').addEventListener('change', e => { V.sec = e.target.value; V.n = 60; list(); });
    $('#more').addEventListener('click', () => { V.n += 120; list(); });
    list(); if (matchMedia('(min-width:700px)').matches) $('#q').focus({ preventScroll: true });
  }

  /* карточка слова целиком */
  const rec = () => navigator.mediaDevices && window.MediaRecorder ? '<div class="d-act"><button type="button" class="d-b d-sm" data-rec>Записать себя и сравнить</button><span class="d-hint" style="margin:0;align-self:center" data-rm></span></div>' : '';
  const card = w => `<div class="d-w">${snd(w.au, w.en)}<b lang="en">${esc(w.en)}</b><span class="d-ipa">/${esc(w.ipa)}/</span></div><p class="d-ru">${esc(w.ru)}</p>${w.nt ? `<p class="d-nt">${esc(w.nt)}</p>` : ''}${w.ex ? `<div class="d-e">${snd(w.ax, w.ex)}<span><span lang="en">${esc(w.ex)}</span><i>${esc(w.exru)}</i></span></div>` : ''}${rec()}`;
  /* запись своего голоса: остаётся в памяти страницы, никуда не отправляется */
  let mr = null, mine = null;
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-rec]'); if (!b) return; const m = b.parentNode.querySelector('[data-rm]');
    if (mr) { mr.stop(); return; }
    try {
      const st = await navigator.mediaDevices.getUserMedia({ audio: true }), ch = []; stop(); mr = new MediaRecorder(st); mr.ondataavailable = x => ch.push(x.data);
      const lim = setTimeout(() => mr && mr.stop(), 6000);
      mr.onstop = async () => { clearTimeout(lim); st.getTracks().forEach(t => t.stop()); mr = null; b.textContent = 'Записать ещё раз'; if (mine) URL.revokeObjectURL(mine); mine = URL.createObjectURL(new Blob(ch)); m.textContent = 'Сначала вы, потом образец'; const a = new Audio(mine); a.onended = () => S && S.w && play(S.w.au); a.play(); };
      mr.start(); b.textContent = 'Стоп'; m.textContent = 'Говорите…';
    } catch (x) { m.textContent = 'Браузер не дал доступ к микрофону'; }
  });

  /* 2. учить: новые слова и повторение */
  const mean = s => new Set(norm(s.replace(/\([^)]*\)/g, '')).split(/ ?[,;/] ?/).filter(Boolean)), near = (a, b) => { const m = mean(a.ru); return [...mean(b.ru)].some(x => m.has(x)); };
  const plain = w => norm(w.en.replace(/\s*\([^)]*\)/g, ''));
  function dist(a, b) { const m = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let p = m[0]; m[0] = i; for (let j = 1; j <= b.length; j++) { const t = m[j]; m[j] = Math.min(m[j] + 1, m[j - 1] + 1, p + (a[i - 1] !== b[j - 1])); p = t; } } return m[b.length]; }
  const others = (w, like) => { let p = W.filter(x => x.id !== w.id && !near(x, w) && plain(x) !== plain(w)); if (like) return p.map(x => [dist(x.ipa, w.ipa) / Math.max(x.ipa.length, w.ipa.length) + Math.random() * .12, x]).sort((a, b) => a[0] - b[0]).slice(0, 3).map(a => a[1]); const s = shuffle(p.filter(x => x.sec === w.sec)); const o = []; for (const x of [...s, ...shuffle(p)]) { if (o.length === 3) break; if (!o.some(y => near(x, y))) o.push(x); } return o; };
  let S = null, key = null;
  document.addEventListener('keydown', e => { if (key && !e.ctrlKey && !e.metaKey && !e.altKey) key(e); });
  const pool = sec => { return W.filter(w => !C[w.id] && (sec ? inn(w, sec) : w.ex)); };
  function vLearn() {
    run(false); S = null; key = null; stop(); const d = due(), n = get('new', 10), sec = get('sec', ''), kn = Object.values(C).filter(c => c.b >= KNOWN).length, tot = Object.keys(C).length;
    app.innerHTML = `<ul class="d-num"><li><b>${d.length}</b>повторить сегодня</li><li><b>${tot - kn}</b>учу сейчас</li><li><b>${kn}</b>знаю</li><li><b>${W.length}</b>всего слов</li></ul>
      <div class="d-set"><label><span>Тема новых слов:</span><select id="ns">${secs(sec, 'все темы по порядку')}</select></label>
      <label><span>Новых слов за раз:</span><select id="nn">${[0, 5, 10, 15, 20].map(x => `<option${x === n ? ' selected' : ''}>${x}</option>`).join('')}</select></label>
      <label><input type="checkbox" id="nt"${get('type', true) ? ' checked' : ''}><span>Просить написать слово с клавиатуры, когда оно уже знакомо</span></label>
      <div class="d-act" style="margin:0"><button type="button" class="d-b d-go" id="go">Начать</button></div></div>
      <p class="d-hint">Сначала показываем новые слова со звуком, потом спрашиваем: на слух, с выбором, письменно. Верный ответ отодвигает следующее повторение: через день, 3 дня, неделю, 16, 35 и 80 дней. Ошибка возвращает слово на завтра. Прогресс хранится только в этом браузере.</p>
      ${tot ? '<div class="d-act"><button type="button" class="d-b d-sm" id="zero">Забыть прогресс</button></div>' : ''}`;
    $('#ns').onchange = e => put('sec', e.target.value); $('#nn').onchange = e => put('new', +e.target.value); $('#nt').onchange = e => put('type', e.target.checked);
    $('#go').onclick = () => begin(); const z = $('#zero'); if (z) z.onclick = () => { if (z.dataset.a) { C = {}; put('cards', C); vLearn(); } else { z.dataset.a = 1; z.textContent = 'Точно забыть всё? Нажмите ещё раз'; } };
  }
  function begin(extra) {
    const sec = get('sec', ''), n = extra || get('new', 10), nw = pool(sec).slice(0, n), rv = extra ? [] : due().slice(0, 60); const Q = [];
    if (sec === '') nw.sort((a, b) => W.indexOf(a) - W.indexOf(b));
    for (let i = 0; i < nw.length; i += 4) { const g = nw.slice(i, i + 4); g.forEach(w => Q.push({ w, m: 'intro' })); shuffle(g).forEach(w => Q.push({ w, m: 'hear', nw: 1 })); shuffle(g).forEach(w => Q.push({ w, m: 'pick', nw: 2 })); }
    const R = shuffle(rv).map(id => { const w = by[id], b = C[id].b; return { w, m: b <= 1 ? 'hear' : b === 2 || !get('type', true) ? 'pick' : 'type', b }; });
    S = { Q: [...R, ...Q], i: 0, bad: new Map(), n: nw.length, r: R.length, w: null, all: 0 }; S.all = S.Q.length;
    if (!S.Q.length) { app.innerHTML = `<div class="d-card"><p class="d-ru">На сегодня повторений нет${n ? ', а новые слова в этой теме закончились' : ''}.</p><div class="d-act"><button type="button" class="d-b d-go" id="bk">Выбрать другую тему</button></div></div>`; $('#bk').onclick = vLearn; return; }
    step();
  }
  const run = on => app.parentNode.classList.toggle('d-run', on);
  function step() {
    run(true); stop(); const s = S.Q[S.i]; if (!s) return fin(); const w = S.w = s.w; key = null; S.done = false;
    const bar = `<div class="d-bar" role="progressbar" aria-label="Пройдено" aria-valuemin="0" aria-valuemax="${S.Q.length}" aria-valuenow="${S.i}"><i style="width:${100 * S.i / S.Q.length}%"></i></div>`;
    if (s.m === 'intro') {
      app.innerHTML = bar + `<div class="d-card"><p class="d-q">Новое слово. Послушайте и повторите вслух.</p>${card(w)}<div class="d-act"><button type="button" class="d-b d-go" id="nx">Дальше</button></div></div>`;
      const go = () => { S.i++; step(); }; $('#nx').onclick = go; $('#nx').focus({ preventScroll: true }); play(w.au); key = e => { if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); play(w.au); } }; return;
    }
    if (s.m === 'type') {
      app.innerHTML = bar + `<div class="d-card"><p class="d-q">${/ – /.test(w.en) ? 'Напишите три формы глагола через пробел' : /…/.test(w.en) ? 'Напишите по-английски обе части связки' : 'Напишите по-английски'}</p><p class="d-ru">${esc(w.ru)}</p>${w.nt ? `<p class="d-nt">${esc(w.nt)}</p>` : ''}<form id="fm"><input class="d-inp" id="in" lang="en" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Ответ по-английски"><div class="d-act"><button class="d-b d-go">Проверить</button><button type="button" class="d-b" id="h1">Первая буква</button><button type="button" class="d-b" id="dk">Не помню</button></div></form><div id="fb"></div></div>`;
      const inp = $('#in'); inp.focus({ preventScroll: true }); let hint = false;
      $('#h1').onclick = () => { hint = true; inp.placeholder = plain(w)[0] + '…'; inp.focus(); };
      $('#dk').onclick = () => answer(false, 'Посмотрите ответ. Слово появится ещё раз через несколько вопросов.');
      $('#fm').onsubmit = e => { e.preventDefault(); if (S.done) return next(); const a = norm(inp.value).replace(/[.,!?]/g, ''); if (!a) return; const ab = (w.en.match(/\(([^)]+)\)/) || [])[1];
        if (a === plain(w) || a.replace(/ /g, '') === plain(w).replace(/ /g, '') || ab && a === norm(ab)) return answer(true, hint ? 'Верно, с подсказкой.' : 'Верно.', hint);
        const alt = W.find(x => x.id !== w.id && plain(x) === a && near(x, w)); if (alt) { $('#fb').innerHTML = `<div class="d-fb"><p>${esc(alt.en)} тоже подходит по смыслу. Здесь загадано другое слово, первая буква «${esc(plain(w)[0])}».</p></div>`; inp.select(); return; }
        if (dist(a, plain(w)) === 1 && plain(w).length > 4) return answer(false, `Почти, ошибка в одной букве. Вы написали: <span lang="en">${esc(inp.value.trim())}</span>`); answer(false, `Неверно. Вы написали: <span lang="en">${esc(inp.value.trim())}</span>`); };
      return;
    }
    const hear = s.m === 'hear', o = shuffle([w, ...others(w, false)]);
    app.innerHTML = bar + `<div class="d-card"><p class="d-q">${hear ? 'Послушайте слово и выберите перевод' : 'Выберите слово по-английски'}</p>${hear ? `<div class="d-w">${snd(w.au, 'слово', 'd-big')}</div>` : `<p class="d-ru">${esc(w.ru)}</p>${w.nt ? `<p class="d-nt">${esc(w.nt)}</p>` : ''}`}<div class="d-opt">${o.map((x, i) => `<button type="button" class="d-b" data-o="${x.id}"><kbd>${i + 1}</kbd><span${hear ? '' : ' lang="en"'}>${esc(hear ? x.ru : x.en)}</span></button>`).join('')}</div><div id="fb"></div></div>`;
    const pick = b => { if (S.done) return; const ok = b.dataset.o === w.id; $$('.d-opt .d-b').forEach(x => { x.disabled = true; if (x.dataset.o === w.id) x.classList.add('d-ok'); }); if (!ok) b.classList.add('d-no'); const y = by[b.dataset.o]; answer(ok, ok ? 'Верно.' : hear ? `Неверно. «${esc(y.ru)}» – это <span lang="en">${esc(y.en)}</span>.` : `Неверно. <span lang="en">${esc(y.en)}</span> – это «${esc(y.ru)}».`); };
    $('.d-opt').onclick = e => { const b = e.target.closest('[data-o]'); if (b) pick(b); };
    key = e => { const b = $$('.d-opt .d-b')[+e.key - 1]; if (b && !S.done) { e.preventDefault(); pick(b); } else if (e.key === ' ' && hear && e.target.tagName !== 'BUTTON') { e.preventDefault(); play(w.au); } };
    if (hear) play(w.au);
  }
  function answer(ok, text, soft) {
    if (S.done) return; S.done = true; const s = S.Q[S.i], w = s.w;
    if (!ok) { S.bad.set(w.id, w); S.Q.splice(Math.min(S.i + 4, S.Q.length), 0, { w, m: s.m === 'type' ? 'pick' : s.m, re: 1, nw: s.nw }); if (!s.nw) save(w.id, 1, true); else S['e' + w.id] = 1; }
    else if (s.nw === 2 || s.re && s.nw) save(w.id, 1, !!S['e' + w.id]);
    else if (!s.nw && !s.re) save(w.id, soft ? Math.max(1, s.b) : Math.min(6, s.b + 1), false);
    const f = $('#fm'); if (f) f.hidden = true; $('#fb').innerHTML = `<div class="d-fb ${ok ? 'd-ok' : 'd-no'}" role="status"><p><b>${text}</b></p></div><div style="margin-top:16px">${card(w)}</div><div class="d-act"><button type="button" class="d-b d-go" id="nx">Дальше</button></div>`;
    $('#nx').onclick = next; $('#nx').focus({ preventScroll: true }); $('#nx').scrollIntoView({ block: 'nearest' }); play(w.au);
  }
  function next() { S.i++; step(); }
  function fin() {
    run(false); key = null; const b = [...S.bad.values()], left = pool(get('sec', '')).length, tm = Object.values(C).filter(c => c.t > Date.now() && c.t <= day(1)).length, n = S.n, r = S.r; S = { w: null };
    app.innerHTML = `<div class="d-card"><p class="d-ru">Готово. ${n ? 'Новых слов: ' + n + (r ? ', повторено: ' + r : '') : 'Повторено слов: ' + r}.</p><p>Завтра повторить: ${plural(tm, 'слово', 'слова', 'слов')}.</p>${b.length ? `<p>Были ошибки, послушайте ещё раз:</p><ul class="d-ls">${b.map(li).join('')}</ul>` : '<p>Ошибок нет.</p>'}<div class="d-act">${left ? '<button type="button" class="d-b" id="m5">Ещё 5 новых слов</button>' : ''}<button type="button" class="d-b d-go" id="bk">Закончить</button></div></div>`;
    $('#bk').onclick = vLearn; const m = $('#m5'); if (m) m.onclick = () => begin(5); scrollTo(0, 0);
  }

  /* 3. на слух */
  const EASY = W.filter(w => w.ex && w.ex.split(' ').length <= 9 && /^[A-Za-z' ,.?!-]+$/.test(w.ex) && !/[A-Z]{2}/.test(w.ex));
  let H = { m: 'w' };
  function vHear() {
    run(false); S = { w: null }; key = null; stop();
    app.innerHTML = `<div class="d-set"><p><b>Слова.</b> Голос произносит слово, вы выбираете его из четырёх похожих.</p><p><b>Фразы.</b> Голос читает короткое предложение, вы записываете его. Ошибки покажем по словам.</p>
      <label><span>Тема:</span><select id="hs">${secs(get('hsec', ''), 'все темы вперемешку')}</select></label><div class="d-act" style="margin:0"><button type="button" class="d-b d-go" data-h="w">10 слов</button><button type="button" class="d-b d-go" data-h="f">10 фраз</button></div></div>`;
    $('#hs').onchange = e => put('hsec', e.target.value);
    $$('[data-h]').forEach(b => b.onclick = () => { const sec = get('hsec', ''), p = shuffle((b.dataset.h === 'w' ? W : EASY).filter(w => inn(w, sec))); H = { m: b.dataset.h, q: p.slice(0, 10), i: 0, ok: 0, bad: [] }; if (H.q.length) hear(); else b.parentNode.insertAdjacentHTML('afterend', '<p>В этой теме коротких фраз нет, выберите другую.</p>'); });
  }
  const toks = s => norm(s).replace(/[^a-z0-9' ]/g, ' ').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
  function diff(a, b) { // a – как надо, b – как написано
    const n = a.length, m = b.length, t = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0)); for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i][j] = a[i] === b[j] ? t[i + 1][j + 1] + 1 : Math.max(t[i + 1][j], t[i][j + 1]);
    const o = []; let i = 0, j = 0; while (i < n || j < m) { if (i < n && j < m && a[i] === b[j]) { o.push(esc(a[i])); i++; j++; } else if (j < m && (i === n || t[i][j + 1] >= t[i + 1][j])) o.push(`<span class="d-x">${esc(b[j++])}</span>`); else o.push(`<b class="d-m">${esc(a[i++])}</b>`); } return o.join(' ');
  }
  function hear() {
    run(true); stop(); const w = H.q[H.i]; S = { w, done: false }; key = null; if (!w) return hfin();
    const bar = `<div class="d-bar"><i style="width:${10 * H.i}%"></i></div>`, nx = () => { H.i++; hear(); };
    const show = (ok, t) => { S.done = true; if (ok) H.ok++; else H.bad.push(w); $('#fb').innerHTML = `<div class="d-fb ${ok ? 'd-ok' : 'd-no'}" role="status">${t}</div><div style="margin-top:16px">${card(w)}</div><div class="d-act"><button type="button" class="d-b d-go" id="nx">Дальше</button></div>`; $('#nx').onclick = nx; $('#nx').focus({ preventScroll: true }); $('#nx').scrollIntoView({ block: 'nearest' }); };
    if (H.m === 'w') {
      const o = shuffle([w, ...others(w, true)]);
      app.innerHTML = bar + `<div class="d-card"><p class="d-q">Какое слово вы слышите?</p><div class="d-w">${snd(w.au, 'слово', 'd-big')}<button type="button" class="d-b d-sm" id="sl">Медленнее</button></div><div class="d-opt">${o.map((x, i) => `<button type="button" class="d-b" data-o="${x.id}"><kbd>${i + 1}</kbd><span lang="en">${esc(x.en)}</span></button>`).join('')}</div><div id="fb"></div></div>`;
      const pick = b => { if (S.done) return; const ok = b.dataset.o === w.id; $$('.d-opt .d-b').forEach(x => { x.disabled = true; if (x.dataset.o === w.id) x.classList.add('d-ok'); }); if (!ok) b.classList.add('d-no'); const y = by[b.dataset.o]; show(ok, ok ? '<p><b>Верно.</b></p>' : `<p><b>Неверно.</b> Сравните на слух: ${snd(y.au, y.en)} <span lang="en">${esc(y.en)}</span> и ${snd(w.au, w.en)} <span lang="en">${esc(w.en)}</span></p>`); };
      $('.d-opt').onclick = e => { const b = e.target.closest('[data-o]'); if (b) pick(b); };
      key = e => { const b = $$('.d-opt .d-b')[+e.key - 1]; if (b && !S.done) { e.preventDefault(); pick(b); } else if (e.key === ' ' && e.target.tagName !== 'BUTTON') { e.preventDefault(); play(w.au); } };
      $('#sl').onclick = () => play(w.au, true); play(w.au); return;
    }
    app.innerHTML = bar + `<div class="d-card"><p class="d-q">Запишите предложение. Слушать можно сколько угодно раз.</p><div class="d-w">${snd(w.ax, 'предложение', 'd-big')}<button type="button" class="d-b d-sm" id="sl">Медленнее</button></div><form id="fm"><input class="d-inp" id="in" lang="en" autocomplete="off" autocapitalize="off" spellcheck="false" aria-label="Предложение по-английски"><div class="d-act"><button class="d-b d-go">Проверить</button><button type="button" class="d-b" id="h1">Подсказка: перевод</button><button type="button" class="d-b" id="dk">Показать ответ</button></div><p class="d-hint" id="ht"></p></form><div id="fb"></div></div>`;
    $('#in').focus({ preventScroll: true }); $('#sl').onclick = () => play(w.ax, true); $('#h1').onclick = () => { $('#ht').textContent = w.exru; $('#in').focus(); };
    const chk = give => { const a = toks(w.ex), b = toks($('#in').value), ok = a.join(' ') === b.join(' '); if (!give && !b.length) return; $('#fm').hidden = true; show(ok, ok ? '<p><b>Всё верно.</b></p>' : `<p><b>${give ? 'Ответ' : 'Есть отличия'}.</b></p><p class="d-df" lang="en">${give ? esc(w.ex) : diff(a, b)}</p>${give ? '' : '<p>Подчёркнуто то, что пропущено или написано иначе. Зачёркнуто лишнее.</p>'}`); };
    $('#fm').onsubmit = e => { e.preventDefault(); chk(false); }; $('#dk').onclick = () => chk(true); play(w.ax);
  }
  function hfin() {
    run(false); key = null; app.innerHTML = `<div class="d-card"><p class="d-ru">Верно ${H.ok} из ${H.q.length}.</p>${H.bad.length ? `<p>Послушайте ещё раз:</p><ul class="d-ls">${H.bad.map(li).join('')}</ul>` : ''}<div class="d-act"><button type="button" class="d-b" id="ag">Ещё раз</button><button type="button" class="d-b d-go" id="bk">Закончить</button></div></div>`;
    $('#bk').onclick = vHear; $('#ag').onclick = () => { H = { m: H.m, q: shuffle(H.q), i: 0, ok: 0, bad: [] }; hear(); }; scrollTo(0, 0);
  }

  /* вкладки: #slovar, #uchit, #na-sluh; тема или урок через косую черту: #uchit/mcu, #uchit/14.7; коротко #7 – слова урока 14.7 */
  const TAB = { slovar: vSearch, uchit: vLearn, 'na-sluh': vHear };
  function go() {
    run(false); let [t, sec] = location.hash.slice(1).split('/'); if (/^\d+$/.test(t)) { sec = t; t = 'uchit'; } const k = TAB[t] ? t : 'slovar'; key = null; S = null; stop();
    const tp = sec && topic(sec); if (tp) { if (k === 'slovar') { V.k = 'w'; V.sec = tp; } else put(k === 'uchit' ? 'sec' : 'hsec', tp); }
    $$('.d-tabs [data-t]').forEach(b => b.setAttribute('aria-selected', b.dataset.t === k)); TAB[k]();
  }
  $('.d-tabs').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; if (location.hash === '#' + b.dataset.t) go(); else location.hash = b.dataset.t; });
  addEventListener('hashchange', go); go();
})();
