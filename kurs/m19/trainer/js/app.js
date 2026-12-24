/* Страницы тренажёра: список уроков, урок, задание, повторение, словарь. Адрес после решётки: #5, #5/2, #review, #words, #ui */
(function () {
  'use strict';
  const { $, $$, esc, md, html, plural } = T, main = $('#main'), here = $('#here'), LV = ['', 'Уровень 1. Основы', 'Уровень 2. Практика', 'Уровень 3. Продвинутый'];
  let ctx = null;
  const KIND = {
    words: ['book', 'Новые слова', n => plural(n, 'слово', 'слова', 'слов')], hear: ['sound', 'Слушай и выбирай', n => plural(n, 'слово', 'слова', 'слов') + ' на слух'], sim: ['click', 'Окно SOLIDWORKS', n => plural(n, 'команда', 'команды', 'команд') + ', три уровня'],
    dict: ['keys', 'Диктант', n => plural(n, 'размер', 'размера', 'размеров')], order: ['order', 'Соберите фразу', n => plural(n, 'фраза', 'фразы', 'фраз')], pairs: ['pairs', 'Похожие слова', n => plural(n, 'пара', 'пары', 'пар')], speak: ['mic', 'Говорите вслух', n => plural(n, 'фраза', 'фразы', 'фраз')],
    choice: ['quest', 'Вопросы', n => plural(n, 'вопрос', 'вопроса', 'вопросов')], explore: ['eye', 'Прогулка по окну', () => 'нажимайте на всё'], read: ['book', 'Чтение', n => plural(n, 'фраза', 'фразы', 'фраз')],
    talk: ['timer', 'Показ с таймером', n => plural(n, 'часть', 'части', 'частей') + ' и вопросы из зала'], exam: ['timer', 'Экзамен', n => plural(n, 'этап', 'этапа', 'этапов') + ', часы на 60 минут']
  };
  const res = k => T.get('r:' + k, null), lessonDone = l => l.a.filter((a, i) => res(l.n + '/' + (i + 1))).length;
  const when = t => { const m = Math.round((t - Date.now()) / 6e4); if (m < 60) return 'через ' + plural(Math.max(1, m), 'минуту', 'минуты', 'минут'); if (m < 60 * 22) return 'через ' + plural(Math.round(m / 60), 'час', 'часа', 'часов'); const d = Math.round(m / 1440); return d <= 1 ? 'завтра' : 'через ' + plural(d, 'день', 'дня', 'дней'); };
  const title = t => { document.title = (t ? t + ' · ' : '') + 'Тренажёр: английский для SOLIDWORKS'; };

  function home() {
    title(''); here.textContent = ''; const due = T.cards.due().filter(k => WRD[k]).length, all = Object.keys(T.cards.all()).length, nx = T.cards.next();
    const last = T.get('last', null), L = LSN.filter(l => l.a), cur = L.find(l => lessonDone(l) < l.a.length) || L[0];
    main.innerHTML = `<div class="hero2"><div><h1>Английский для SOLIDWORKS: тренажёр</h1><p>Голос говорит по-английски, что сделать, а вы нажимаете кнопку, грань детали или вводите размер. Ставить SOLIDWORKS и PDM не нужно: их окна есть прямо здесь. Ничего не нужно знать заранее: начните с урока 19.1.</p></div>
      <a class="go" href="#${last && L.some(l => String(l.n) === last.split('/')[0]) ? last : cur.n}">${last ? 'Продолжить' : 'Начать с урока 19.1'}</a></div>
      ${all ? `<div class="rev"><p>${due ? `<b>Сегодня повторить: ${plural(due, 'слово', 'слова', 'слов')}.</b> Это ${plural(Math.max(1, Math.round(due * 12 / 60)), 'минута', 'минуты', 'минут')}.` : `<b>Повторять пока нечего.</b> Слова вернутся ${when(nx)}.`} Всего в памяти ${plural(all, 'слово', 'слова', 'слов')}.</p><a class="${due ? 'go' : 'tb'}" href="#review">${due ? 'Повторить' : 'Повторить раньше срока'}</a></div>` : ''}
      ${[1, 2, 3].map(v => `<h2 class="lvh">${LV[v]}</h2><ul class="lsn">${LSN.filter(l => l.lv === v).map(l => l.a ? `<li><a href="#${l.n}"><span class="n">19.${l.n}</span><b>${esc(l.t)}</b><span class="m">${(d => d ? (d === l.a.length ? 'пройден' : `${d} из ${l.a.length}`) : plural(l.a.length, 'задание', 'задания', 'заданий'))(lessonDone(l))}</span><small>${esc(l.d)}</small></a></li>` : `<li><a class="soon" aria-disabled="true"><span class="n">19.${l.n}</span><b>${esc(l.t)}</b><span class="m">готовится</span><small>${esc(l.d)}</small></a></li>`).join('')}</ul>`).join('')}
      <div class="ftr"><a href="#words">Все слова со звуком</a><a href="#ui">Все кнопки окна со звуком</a><label class="chk"><input type="checkbox" id="mute" ${T.get('mute', false) ? '' : 'checked'}> Сигнал «верно» и «неверно»</label><label class="chk"><input type="checkbox" id="slow" ${T.rate < 1 ? 'checked' : ''}> Голос медленнее</label><button type="button" class="lnk" id="wipe">Начать всё заново</button></div>
      <p class="sm">Голос синтезирован программой Kokoro, произношение американское. Результаты хранятся только в этом браузере.</p>`;
    $('#mute').onchange = e => T.put('mute', !e.target.checked); $('#slow').onchange = e => { T.rate = e.target.checked ? .82 : 1; T.put('rate', T.rate); };
    $('#wipe').onclick = e => { const b = e.target; if (!b.dataset.s) { b.dataset.s = 1; b.textContent = 'Точно стереть слова и результаты? Нажмите ещё раз'; return; } Object.keys(localStorage).filter(k => k.startsWith('kurs:t19:')).forEach(k => localStorage.removeItem(k)); home(); };
  }

  // готовые файлы к уроку: в папке files, у тренажёра одним файлом – рядом с ним
  const FILES = { 14: ['phone_stand_step.zip', 'Четыре готовые детали подставки, формат STEP, архив 37 КБ. Распакуйте его и откройте каждую деталь в SOLIDWORKS: File, Open.'] };
  function lesson(n) {
    const l = LSN.find(x => x.n === n && x.a); if (!l) return home(); title(l.t); here.textContent = 'Урок 19.' + n; const nx = LSN.find(x => x.n === n + 1 && x.a), first = l.a.findIndex((a, i) => !res(n + '/' + (i + 1)));
    main.innerHTML = `<div class="hero2"><div><h1>${esc(l.t)}</h1><p>${esc(l.d)}. Идите по порядку: каждое задание опирается на предыдущее. За один раз хватит двух или трёх.</p></div><a class="tb site" href="../${n}.html">Открыть урок 19.${n}</a></div>
      <ol class="tk">${l.a.map((a, i) => { const k = KIND[a.k] || KIND.choice, r = res(n + '/' + (i + 1)); return `<li><a href="#${n}/${i + 1}" ${i === first ? 'class="cur"' : ''}>${icon(k[0])}<b>${esc(a.t || k[1])}</b><small>${a.t && a.t !== k[1] ? k[1] + ', ' : ''}${k[2](a.c)}</small><span class="m">${r ? `<b>${r.ok} из ${r.n}</b>${r.lv ? '<br>уровень ' + r.lv : ''}` : i === first ? 'начните здесь' : ''}</span></a></li>`; }).join('')}</ol>${FILES[n] ? `<p class="fls"><a class="tb" href="${window.ONE19 ? '' : 'files/'}${FILES[n][0]}" download>${icon('folder')}Файлы урока</a><span>${FILES[n][1]}</span></p>` : ''}
      <div class="nx" style="margin-top:22px">${nx ? `<a class="tb" href="#${nx.n}">Следующий урок: 19.${nx.n}</a>` : ''}<a class="tb" href="#">Все уроки</a></div>`;
  }

  async function task(n, k, lv) {
    const l = LSN.find(x => x.n === n && x.a); if (!l || !l.a[k - 1]) return lesson(n); main.innerHTML = '<p>Загружается…</p>';
    const me = ctx = { key: n + '/' + k, lv }; await T.load(`data/l${n}.js`); const a = LES[n].a[k - 1], q = KIND[a.k];
    if (['words', 'hear'].includes(a.k)) await meshes(a.w); if (a.k === 'choice') await Promise.all(LES[n].need.map(m => T.load('data/' + m + '.js'))); if (me.dead) return;
    title(a.t || q[1]); here.textContent = 'Урок 19.' + n; T.put('last', n + '/' + k);
    const more = l.a[k]; me.nav = `${more ? `<a class="go" href="#${n}/${k + 1}">Дальше: ${esc((more.t || KIND[more.k][1]).replace(/^./, c => c.toLowerCase()))}</a>` : ''}<a class="tb" href="#${n}">Все задания урока</a>`;
    if (!more && LSN.find(x => x.n === n + 1 && x.a)) me.nav = `<a class="go" href="#${n + 1}">Дальше: урок 19.${n + 1}</a>` + me.nav;
    me.done = r => { const o = res(me.key); if (!o || (r.lv || 0) > (o.lv || 0) || ((r.lv || 0) === (o.lv || 0) && r.ok >= o.ok)) T.put('r:' + me.key, { ok: r.ok, n: r.n, lv: r.lv || (o && o.lv) || undefined, t: Date.now() }); };
    me.again = () => { me.dead = true; T.stop(); task(n, k, me.lv); };
    main.innerHTML = `<div class="hd"><h1>${esc(a.t || q[1])}${a.en ? ` <span lang="en">${esc(a.en)}</span>` : ''}</h1><a class="tb sm" href="#${n}">Задание ${k} из ${l.a.length}</a></div><div class="play"></div>`; window.scrollTo(0, 0);
    T.players[a.k]($('.play', main), a, me).catch(e => { console.error(e); main.append(html(`<p class="fbk no">Не получилось открыть задание: ${esc(e.message)}. Обновите страницу.</p>`)); });
  }
  const meshes = L => Promise.all([...new Set(L.map(id => WRD[id] && WRD[id].p.startsWith('3:') && WMESH[WRD[id].p.slice(2).split('@')[0]]).filter(Boolean).flatMap(x => x.split(',')))].map(m => T.load('data/' + m + '.js')));

  async function review() {
    title('Повторение'); here.textContent = 'Повторение'; const me = ctx = { key: 'review' }; const C = T.cards.all(); let L = T.cards.due().filter(k => WRD[k]).slice(0, 20), early = false;
    if (!Object.keys(C).length) { main.innerHTML = `<div class="act"><h1>Повторение</h1><p>Здесь появятся слова из уроков. Сначала пройдите первые слова урока 19.1.</p><a class="go" href="#1/1">Первые слова</a></div>`; return; }
    if (!L.length) { early = true; L = Object.keys(C).filter(k => WRD[k]).sort((a, b) => (C[b].e || 0) - (C[a].e || 0) || C[a].t - C[b].t).slice(0, 12); }
    await meshes(L); const pool = Object.keys(C).filter(k => WRD[k]); await meshes(pool.concat(LSN.filter(l => l.w).flatMap(l => l.w).filter(k => L.some(z => WRD[z].l === WRD[k].l)))); if (me.dead) return;
    main.innerHTML = `<div class="hd"><h1>Повторение</h1></div><div class="play"><div class="pg"><i></i></div><div class="act"></div></div>`; const box = $('.act', main), pg = $('.pg i', main), Q = T.shuffle(L).map(id => ({ id })), n = Q.length, bad = new Set(); let d = 0;
    if (early) { box.innerHTML = '<p>Срок повторения ещё не подошёл. Вот слова, в которых было больше всего ошибок.</p>'; await T.wait(1400); box.innerHTML = ''; }
    while (Q.length) { const q = Q.shift(), b = (C[q.id] || {}).b || 0, kind = q.r ? 'ru' : b < 1 ? (Math.random() < .5 ? 'pic' : 'ru') : b < 3 ? 'en' : 'type'; box.innerHTML = ''; const ok = await T.askWord(box, q.id, kind, pool); if (me.dead) return; if (ok) d++; else { bad.add(q.id); q.r = 1; Q.splice(Math.min(3, Q.length), 0, q); } pg.style.width = Math.round(d / n * 100) + '%'; }
    const left = T.cards.due().filter(k => WRD[k]).length; me.done = () => { }; me.again = () => review();
    T.finish($('.play', main), `<h2>${bad.size ? `С первого раза вспомнили ${n - bad.size} из ${n}` : 'Вспомнили всё'}</h2><p>${left ? `Осталось ещё ${plural(left, 'слово', 'слова', 'слов')}.` : `Следующее повторение ${when(T.cards.next())}.`}</p>${bad.size ? `<ul class="log">${[...bad].map(id => `<li>${T.btnSound(WRD[id].s, WRD[id].en, 'sm')}<span class="e">${esc(WRD[id].en)}<span class="r">${esc(WRD[id].ru)}</span></span></li>`).join('')}</ul>` : ''}${left ? '<button type="button" class="go" data-again>Продолжить</button>' : ''}<a class="tb" href="#">Все уроки</a>`, me, {});
  }

  function words() {
    title('Все слова'); here.textContent = 'Слова'; const C = T.cards.all(), st = k => !C[k] ? '' : C[k].b >= 4 ? 'помню' : C[k].b >= 2 ? 'закрепляется' : 'новое';
    main.innerHTML = `<div class="hd"><h1>Все слова</h1></div><p class="intro">Нажмите значок звука, чтобы послушать. Справа видно, как слово запомнилось. Русскими буквами чтение записано приблизительно: например, звуков θ и ð в русском нет, здесь вместо них «с» и «з». Точно звучит запись.</p><div class="ans"><input type="search" id="fw" placeholder="Найти слово или перевод" aria-label="Найти слово" autocomplete="off"></div>${Object.entries(WSEC).map(([s, x]) => `<section class="ws"><h2>19.${s.split('.')[0]}. ${esc(x.t)}</h2><ul class="log wl">${x.w.map(k => { const w = WRD[k]; return `<li data-q="${esc((w.en + ' ' + w.ru).toLowerCase())}">${T.btnSound(w.s, w.en, 'sm')}<span class="e"><span lang="en">${esc(w.en)}</span> <span class="ipa">/${w.ipa}/</span> <span class="rr">${w.rr}</span><span class="r">${esc(w.ru)}</span></span><span class="xx1"><i lang="en">${esc(w.ex)}</i> ${T.btnSound(w.e, 'Пример', 'sm')}</span><span class="m">${st(k)}</span></li>`; }).join('')}</ul></section>`).join('')}`;
    $('#fw').oninput = e => { const q = e.target.value.trim().toLowerCase(); $$('.wl li').forEach(l => { l.hidden = q && !l.dataset.q.includes(q); }); $$('.ws').forEach(s => { s.hidden = !$$('li', s).some(l => !l.hidden); }); };
  }
  const UG = [['m', 'Меню'], ['q', 'Верхняя строка'], ['z', 'Части окна'], ['tab', 'Вкладки'], ['p', 'Вкладки слева'], ['f', 'Элементы'], ['s', 'Эскиз'], ['r', 'Взаимосвязи'], ['e', 'Оценить'], ['h', 'Листовой металл'], ['a', 'Сборка'], ['t', 'Сопряжения'], ['d', 'Чертёж: виды'], ['n', 'Чертёж: примечания'], ['v', 'Панель видов'], ['o', 'Стороны'], ['g', 'Дерево'], ['pm', 'Настройки команды']];
  function ui() {
    title('Кнопки окна'); here.textContent = 'Кнопки'; main.innerHTML = `<div class="hd"><h1>Кнопки и части окна SOLIDWORKS</h1></div><p class="intro">Значки нарисованы для курса, поэтому немного отличаются от настоящих. Русские названия взяты из официальных руководств; в вашей версии слово может отличаться, значок тот же.</p><div class="ans"><input type="search" id="fw" placeholder="Найти кнопку" aria-label="Найти кнопку" autocomplete="off"></div>${UG.map(([g, t]) => `<section class="ws"><h2>${t}</h2><ul class="log wl">${Object.entries(UIW).filter(([k]) => k.split('.')[0] === g).map(([k, w]) => `<li data-q="${esc((w.en + ' ' + w.ru + ' ' + (w.rw || '')).toLowerCase())}">${T.btnSound(w.s, w.en, 'sm')}${w.ic ? icon(w.ic) : '<span class="ico"></span>'}<span class="e"><span lang="en">${esc(w.en)}</span> <span class="ipa">/${w.ipa}/</span> <span class="rr">${w.rr}</span><span class="r">${esc(w.ru)}</span></span><span class="xx1">${w.rw ? '«' + esc(w.rw) + '»' : ''}</span></li>`).join('')}</ul></section>`).join('')}`;
    $('#fw').oninput = e => { const q = e.target.value.trim().toLowerCase(); $$('.wl li').forEach(l => { l.hidden = q && !l.dataset.q.includes(q); }); $$('.ws').forEach(s => { s.hidden = !$$('li', s).some(l => !l.hidden); }); };
  }

  function route() {
    if (ctx) { ctx.dead = true; ctx = null; } T.stop(); T.keys(null); const h = decodeURIComponent(location.hash.slice(1)); let m;
    if (h === 'review') review(); else if (h === 'words') words(); else if (h === 'ui') ui(); else if ((m = /^(\d+)\/(\d+)(?:\/(\d))?$/.exec(h))) task(+m[1], +m[2], m[3] ? +m[3] : undefined); else if (/^\d+$/.test(h)) lesson(+h); else home(); if (!/\//.test(h)) window.scrollTo(0, 0);
  }
  /* на сайте шапка общая, и строка «Модуль 19, Тренажёр» стоит под ней; в файле на компьютере своя шапка, строка переезжает в неё */
  const own = $('#theme'), root = document.documentElement;
  if (own) {
    own.before($('.tnav')); own.innerHTML = icon('theme');
    own.onclick = () => { const v = root.dataset.theme === 'dark' ? 'light' : 'dark'; root.dataset.theme = v; try { localStorage.setItem('theme', v); } catch (e) { } };
  }
  new MutationObserver(() => { if (T.stage) T.stage.v.box.dispatchEvent(new Event('t-theme')); }).observe(root, { attributeFilter: ['data-theme'] });
  addEventListener('hashchange', route); route();
})();
