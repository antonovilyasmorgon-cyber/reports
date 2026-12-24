/* Виды заданий: слова, «слушай и выбирай», окно SOLIDWORKS, диктант, сборка фразы, похожие слова, речь, вопросы.
   Каждый игрок получает (коробка, задание, {key, done}) и сам рисует себя. */
(function () {
  'use strict';
  const { $, $$, esc, md, html, shuffle, wait, plural, norm } = T, P = T.players = {};
  const hover = matchMedia('(hover:hover)').matches;
  const cache = new Map(); // картинки слов рисуются один раз
  T.wpic = (id, w, h) => { const k = id + (w || ''); if (!cache.has(k)) cache.set(k, pic(WRD[id].p, w, h)); return cache.get(k); };
  const note = (ok, h) => `<div class="fbk ${ok ? 'ok' : 'no'}" role="status">${h}</div>`;
  const hear = (w, cls) => T.btnSound(w.s, 'Послушать: ' + w.en, cls) + T.btnSound(w.m, 'Послушать мужской голос: ' + w.en, (cls || '') + ' alt');
  /* цифры 1–9 выбирают ответ, Enter – дальше, пробел – послушать ещё раз */
  let keys = null; T.keys = m => { keys = m; };
  document.addEventListener('keydown', e => { if (!keys || e.ctrlKey || e.metaKey || e.altKey) return; const inp = /^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName); if (inp && e.key !== 'Enter') return; const k = e.key === ' ' ? 'space' : e.key; const f = keys[k] || (/^[1-9]$/.test(k) && keys.n && (() => keys.n(+k - 1))); if (!f) return; if ((k === 'Enter' || k === 'space') && /^(BUTTON|A)$/.test(e.target.tagName) && !e.target.closest('.auto')) return; e.preventDefault(); f(); });
  /* выбор одного ответа. o: [{h – html, ok, v}] → обещание с тем, что выбрано */
  function ask(box, o, cls) {
    return new Promise(res => {
      const w = html(`<div class="${cls || 'opts'}">${o.map((x, i) => `<button type="button" data-i="${i}">${x.h}</button>`).join('')}</div>`); box.append(w); let end = false;
      const go = i => { if (end || !o[i]) return; end = true; const B = $$('button[data-i]', w); B.forEach(b => { b.disabled = true; }); o.forEach((x, j) => { if (x.ok) B[j].classList.add('right'); }); if (!o[i].ok) B[i].classList.add('wrong'); T.beep(o[i].ok); keys = null; res(o[i]); };
      w.addEventListener('click', e => { const b = e.target.closest('button[data-i]'); if (b) go(+b.dataset.i); }); T.keys({ n: go, space: () => { const s = $('.snd', box); if (s) s.click(); } });
    });
  }
  /* на телефоне окно с вопросом (Check In, Copy Tree…) встаёт под командой, а не поверх неё: команда видна всегда */
  T.under = (sb, el) => {
    const f = () => { if (!sb.isConnected) { removeEventListener('scroll', f); removeEventListener('resize', f); ro.disconnect(); return; } sb.style.setProperty('--cmdb', Math.max(0, Math.round(el.getBoundingClientRect().bottom)) + 'px'); }, ro = new ResizeObserver(f);
    ro.observe(el); addEventListener('scroll', f, { passive: true }); addEventListener('resize', f); f();
  };
  const next = (box, t) => new Promise(res => { const b = html(`<div class="nx auto"><button type="button" class="go">${t || 'Дальше'}</button></div>`); box.append(b); const g = $('button', b); const f = () => { keys = null; T.stop(); res(); }; g.onclick = f; T.keys({ Enter: f, space: f }); if (hover) g.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); });
  function frame(root, a) { root.innerHTML = `<div class="pg"><i></i></div><div class="act"></div>`; const pg = $('.pg i', root), box = $('.act', root); return { box, step: (i, n) => { pg.style.width = Math.round(i / n * 100) + '%'; }, wipe: () => { box.innerHTML = ''; } }; }
  function finish(root, h, ctx, r) { ctx.done(r); keys = null; root.innerHTML = `<div class="act res">${h}<div class="nx">${ctx.nav || ''}</div></div>`; $$('[data-again]', root).forEach(b => { b.onclick = () => ctx.again(); }); if (ctx.after) ctx.after(root); }
  T.finish = finish;
  const score = (ok, n) => `<h2>${ok === n ? 'Всё верно с первого раза' : `С первого раза верно: ${ok} из ${n}`}</h2>`;
  const again = '<button type="button" class="tb" data-again>Пройти ещё раз</button>';

  /* ---------- вопрос про слово: четыре вида, от лёгкого к трудному ---------- */
  const others = (id, pool, n, by) => { const me = WRD[id], seen = new Set([by ? me[by] : me.en]); return shuffle(pool.filter(x => x !== id)).concat(shuffle(Object.keys(WRD).filter(x => WRD[x].l === me.l && !pool.includes(x)))).filter(x => { const v = by ? WRD[x][by] : WRD[x].en; if (seen.has(v)) return false; seen.add(v); return true; }).slice(0, n); };
  const full = id => { const w = WRD[id]; return `<b>${esc(w.en)}</b> <span class="ipa">/${w.ipa}/</span> <span class="rr">${w.rr}</span> – ${esc(w.ru)}. <br><i lang="en">${esc(w.ex)}</i> ${T.btnSound(w.e, 'Пример', 'sm')}`; };
  async function askWord(box, id, kind, pool) {
    const w = WRD[id]; let ok;
    if (kind === 'pic') {
      box.append(html(`<div class="q1"><div class="row">${hear(w)}<span class="sm">Послушайте и выберите картинку</span></div></div>`)); T.play(w.s);
      ok = (await ask(box, shuffle([id, ...others(id, pool, 3, 'p')]).map(x => ({ h: T.wpic(x), ok: x === id })), 'pics')).ok;
    } else if (kind === 'ru') {
      box.append(html(`<div class="q1"><div class="row">${hear(w)}<span class="sm">Послушайте и выберите перевод</span></div></div>`)); T.play(Math.random() < .5 ? w.s : w.m);
      ok = (await ask(box, shuffle([id, ...others(id, pool, 3, 'ru')]).map(x => ({ h: esc(WRD[x].ru), ok: x === id })))).ok;
    } else if (kind === 'en') {
      box.append(html(`<div class="q1"><div class="wq">${T.wpic(id)}<div><div class="big">${esc(w.ru)}</div><span class="sm">Как это по-английски?</span></div></div></div>`));
      ok = (await ask(box, shuffle([id, ...others(id, pool, 3)]).map(x => ({ h: esc(WRD[x].en), ok: x === id })), 'opts row')).ok;
    } else {
      box.append(html(`<div class="q1"><div class="wq">${T.wpic(id)}<div><div class="big">${esc(w.ru)}</div><span class="sm">Напишите по-английски. ${w.en.length > 3 ? `Первая буква: <b>${esc(w.en[0])}</b>, ` : ''}${plural(w.en.replace(/[ -]/g, '').length, 'буква', 'буквы', 'букв')}</span></div></div></div>`));
      ok = await new Promise(res => { const f = html(`<form class="ans"><input lang="en" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Слово по-английски"><button class="go">Проверить</button><button type="button" class="tb idk">Не помню</button></form>`); box.append(f); const i = $('input', f); if (hover) i.focus(); let end = false; const go = v => { if (end) return; end = true; const r = norm(v).replace(/-/g, ' ') === norm(w.en).replace(/-/g, ' '); T.beep(r); i.disabled = true; $$('button', f).forEach(b => { b.disabled = true; }); i.classList.add(r ? 'right' : 'wrong'); if (!r && v) box.append(html(`<p class="sm">Вы написали: <s lang="en">${esc(v)}</s></p>`)); res(r); }; f.onsubmit = e => { e.preventDefault(); if (i.value.trim()) go(i.value); }; $('.idk', f).onclick = () => go(''); });
    }
    T.cards.grade(id, ok); if (kind === 'en' || kind === 'type') T.play(w.s);
    box.append(html(note(ok, (ok ? '' : 'Правильно: ') + full(id)))); await next(box); return ok;
  }
  T.askWord = askWord;

  /* ---------- новые слова: показать по три, спросить, вернуться к ним позже ---------- */
  P.words = async function (root, a, ctx) {
    const { box, step, wipe } = frame(root, a), L = a.w, Q = [], first = {}; let i = 0, done = 0; const need = L.length * 4;
    const show = async id => { wipe(); const w = WRD[id]; T.cards.see(id); box.append(html(`<div class="q1"><div class="wc">${T.wpic(id, 320, 230)}<div class="t"><b lang="en">${esc(w.en)}</b><p class="ipa">/${w.ipa}/ <span class="rr">${w.rr}</span></p><p class="tr1">${esc(w.ru)}</p>${w.n ? `<p class="sm">${md(w.n)}</p>` : ''}<p class="row">${hear(w)}<button type="button" class="tb slow">Медленно</button></p><p class="ex"><i lang="en">${esc(w.ex)}</i> ${T.btnSound(w.e, 'Пример', 'sm')}<br>${esc(w.er)}</p></div></div></div>`)); $('.slow', box).onclick = () => T.play(w.s, true); T.play(w.s); await next(box); done++; step(done, need); };
    const KIND = ['pic', 'ru', 'en'];
    // очередь: слово спрашивают трижды, каждый раз через несколько других
    while (i < L.length || Q.length) {
      if (i < L.length && (Q.length < 4 || i === 0)) { const g = L.slice(i, i + 3); i += 3; for (const id of g) { await show(id); if (ctx.dead) return; } g.forEach((id, j) => Q.push({ id, s: 0 })); continue; }
      const q = Q.shift(); wipe(); const ok = await askWord(box, q.id, q.r || KIND[q.s], L); if (ctx.dead) return; if (!(q.id in first)) first[q.id] = ok; else first[q.id] = first[q.id] && ok;
      if (ok) { q.s++; q.r = null; done++; } else { q.r = 'ru'; }
      step(done, need); if (q.s < KIND.length) Q.splice(ok ? Math.min(Q.length, 4) : Math.min(Q.length, 2), 0, q);
    }
    const good = L.filter(x => first[x]).length;
    finish(root, `${score(good, L.length)}<p>Слова сохранены для повторения. Первый раз они вернутся через 20 часов, потом через 3 дня, через неделю и всё реже. Ошибка возвращает слово назад. Загляните завтра в раздел «Повторение»: это 5 минут.</p><ul class="log">${L.map(id => `<li class="${first[id] ? '' : 'er'}">${T.btnSound(WRD[id].s, WRD[id].en, 'sm')}<span class="e">${esc(WRD[id].en)}<span class="r">${esc(WRD[id].ru)}</span></span></li>`).join('')}</ul>${again}`, ctx, { ok: good, n: L.length });
  };

  /* ---------- слушай и выбирай картинку ---------- */
  P.hear = async function (root, a, ctx) {
    const { box, step, wipe } = frame(root, a), Q = shuffle(a.w).map(id => ({ id })), n = Q.length, bad = new Set(); let d = 0; const map = T.get('h:' + ctx.key, 0);
    box.append(html(`<div class="q1"><p>${a.i ? md(a.i) : `Вы услышите ${plural(n, 'слово', 'слова', 'слов')}. Нажимайте картинку, которая подходит. Слово на экране появится после ответа.`}</p></div>`)); await next(box, 'Начать'); if (ctx.dead) return;
    while (Q.length) { const q = Q.shift(); wipe(); const ok = await askWord(box, q.id, d % 4 === 3 ? 'ru' : 'pic', a.w); if (ctx.dead) return; if (ok) d++; else { bad.add(q.id); Q.splice(Math.min(3, Q.length), 0, q); } step(d, n); }
    T.put('h:' + ctx.key, map + 1); const ok = n - bad.size;
    finish(root, `${score(ok, n)}${bad.size ? `<p>Эти слова пока путаются. Послушайте их ещё раз:</p><ul class="log">${[...bad].map(id => `<li>${T.btnSound(WRD[id].s, WRD[id].en, 'sm')}<span class="e">${esc(WRD[id].en)}<span class="r">${esc(WRD[id].ru)}</span></span></li>`).join('')}</ul>` : ''}${again}`, ctx, { ok, n });
  };

  /* ---------- диктант ---------- */
  const flat = s => norm(s).replace(/мм|mm|градусов|градуса|degrees?|deg/g, '').replace(/[ø⌀]|\bd(?=[\d.])|диам\.?/g, 'ø').replace(/\+\s*\/\s*-|\+-/g, '±').replace(/[*x×]/g, 'x').replace(/^р(?=\d)|^r(?=[\d.])/g, 'r').replace(/^м(?=\d)/g, 'm').replace(/(\.\d*?)0+(?=\D|$)/g, '$1').replace(/\.(?=\D|$)/g, '').replace(/\s/g, '');
  T.sameSize = (v, L) => L.some(x => flat(x) === flat(v));
  P.dict = async function (root, a, ctx) {
    const { box, step, wipe } = frame(root, a), n = a.g.reduce((s, g) => s + g.x.length, 0), res = []; let d = 0, m = false;
    const G = a.g.filter(g => g.x.length);
    for (let gi = 0; gi < G.length; gi++) {
      const g = G[gi]; wipe(); box.append(html(`<div class="q1">${g.t ? `<div class="big">${esc(g.t)}</div>` : ''}<p>${gi === 0 ? md(a.i || 'Послушайте размер и запишите его цифрами и знаками, как на чертеже. Миллиметры писать не нужно.') : 'Следующая часть, немного труднее.'}</p></div>`)); await next(box, 'Начать'); if (ctx.dead) return;
      const Q = g.x.map(x => ({ x, t: 0 }));
      while (Q.length) {
        const q = Q.shift(), x = q.x; wipe(); m = !m;
        box.append(html(`<div class="q1"><div class="row">${T.btnSound(x.s, 'Послушать')}${T.btnSound(x.m, 'Послушать мужской голос', 'alt')}<button type="button" class="tb slow">Медленно</button><span class="sm">Что вы слышите?</span></div></div>`)); $('.slow', box).onclick = () => T.play(x.s, true); T.play(m ? x.s : x.m);
        const ok = await new Promise(r => {
          const f = html(`<form class="ans"><input autocomplete="off" inputmode="decimal" aria-label="Размер" spellcheck="false"><button class="go">Проверить</button></form>`), k = html(`<div class="keys" aria-label="Знаки">${['Ø', 'R', '°', '±', '×', 'M'].map(c => `<button type="button">${c}</button>`).join('')}</div>`); box.append(f, k); const i = $('input', f); if (hover) i.focus(); let end = false;
          k.onclick = e => { const b = e.target.closest('button'); if (!b || end) return; const p = i.selectionStart ?? i.value.length; i.value = i.value.slice(0, p) + b.textContent + i.value.slice(i.selectionEnd ?? p); i.focus(); try { i.setSelectionRange(p + 1, p + 1); } catch (e) { } };
          T.keys({ space: () => T.play(x.s) }); f.onsubmit = e => { e.preventDefault(); if (end || !i.value.trim()) return; end = true; const v = T.sameSize(i.value, x.a); T.beep(v); i.disabled = true; i.classList.add(v ? 'right' : 'wrong'); $$('button', f).forEach(b => { b.disabled = true; }); q.v = i.value; r(v); };
        });
        if (!q.t) res.push({ x, ok, v: q.v }); q.t++;
        box.append(html(note(ok, `${ok ? '' : `Вы написали <b>${esc(q.v)}</b>, а прозвучало `}<b>${esc(x.a[0])}</b>. <br><span lang="en">${esc(x.c)}</span> ${T.btnSound(x.s, 'Ещё раз', 'sm')}${x.r ? '<br>' + esc(x.r) : ''}`)));
        await next(box); if (ctx.dead) return; if (ok || q.t > 2) d++; else Q.splice(Math.min(2, Q.length), 0, q); step(d, n);
      }
    }
    const ok = res.filter(r => r.ok).length;
    finish(root, `${score(ok, n)}<ul class="log">${res.map(r => `<li class="${r.ok ? '' : 'er'}">${T.btnSound(r.x.s, r.x.c, 'sm')}<span class="e">${esc(r.x.a[0])}<span class="r" lang="en">${esc(r.x.c)}</span></span></li>`).join('')}</ul>${again}`, ctx, { ok, n });
  };

  /* ---------- собрать фразу из слов ---------- */
  P.order = async function (root, a, ctx) {
    const { box, step, wipe } = frame(root, a), n = a.x.length, Q = shuffle(a.x.map((x, i) => ({ x, i }))), res = []; let d = 0;
    if (a.i) { box.append(html(`<div class="q1"><p>${md(a.i)}</p></div>`)); await next(box, 'Начать'); if (ctx.dead) return; }
    while (Q.length) {
      const q = Q.shift(), x = q.x; wipe(); const end = /[.?!]$/.exec(x.c), words = x.c.replace(/[.?!]$/, '').split(' ');
      box.append(html(`<div class="q1"><div class="big">${esc(x.r)}</div><span class="sm">Соберите фразу по-английски. Нажимайте слова по порядку.${x.x ? ' Есть лишние слова.' : ''}</span></div>`));
      const ok = await new Promise(r => {
        const all = shuffle(words.concat(x.x || []).map((w, k) => ({ w, k }))), to = html('<div class="chips to" aria-label="Ваша фраза"></div>'), from = html(`<div class="chips">${all.map(o => `<button type="button" lang="en" data-k="${o.k}">${esc(o.w.replace(/^[A-Z](?=[a-z])/, c => o.k === 0 && !/^(I|SOLIDWORKS)$/.test(o.w) ? c.toLowerCase() : c))}</button>`).join('')}</div>`), nx = html('<div class="nx"><button type="button" class="go" disabled>Проверить</button><button type="button" class="tb">Послушать и собрать</button></div>');
        box.append(to, from, nx); let hint = false; const go = $('.go', nx), upd = () => { go.disabled = !to.children.length; };
        from.onclick = e => { const b = e.target.closest('button'); if (!b || b.classList.contains('used')) return; const c = b.cloneNode(true); b.classList.add('used'); c.onclick = () => { c.remove(); b.classList.remove('used'); upd(); }; to.append(c); upd(); };
        $('.tb', nx).onclick = () => { hint = true; T.play(x.s); };
        go.onclick = () => { const v = [...to.children].map(b => b.textContent).join(' '), right = norm(v) === norm(x.c); T.beep(right); if (!right) { box.append(html(`<p class="sm">У вас: <s lang="en">${esc(v)}</s></p>`)); } $$('button', from).concat($$('button', to), $$('button', nx)).forEach(b => { b.disabled = true; }); keys = null; r(right && !hint); q.right = right; };
        T.keys({ Enter: () => { if (!go.disabled) go.click(); } });
      });
      T.play(x.s); if (!q.t) res.push({ x, ok }); q.t = (q.t || 0) + 1;
      box.append(html(note(q.right, `<b lang="en">${esc(x.c)}</b> ${T.btnSound(x.s, 'Послушать', 'sm')}<br>${esc(x.r)}<br><span class="sm">Повторите вслух два раза.</span>`))); await next(box); if (ctx.dead) return;
      if (q.right || q.t > 2) d++; else Q.splice(Math.min(2, Q.length), 0, q); step(d, n);
    }
    const ok = res.filter(r => r.ok).length;
    finish(root, `${score(ok, n)}<ul class="log">${res.map(r => `<li class="${r.ok ? '' : 'er'}">${T.btnSound(r.x.s, r.x.c, 'sm')}<span class="e" lang="en">${esc(r.x.c)}<span class="r" lang="ru">${esc(r.x.r)}</span></span></li>`).join('')}</ul>${again}`, ctx, { ok, n });
  };

  /* ---------- похожие слова ---------- */
  P.pairs = async function (root, a, ctx) {
    const { box, step, wipe } = frame(root, a), R = Math.max(10, a.x.length * 2), S = {}; let ok = 0;
    box.append(html(`<div class="q1"><p>${md(a.i || 'Прозвучит одно слово из пары. Нажмите то, что услышали.')}</p><div class="prs">${a.x.map(p => `<div>${p.map(o => `<span>${T.btnSound(o.s, o.c, 'sm')} <b>${esc(o.l)}</b> <i lang="en">${esc(o.c)}</i></span>`).join('')}</div>`).join('')}</div></div>`)); await next(box, 'Начать'); if (ctx.dead) return;
    const order = shuffle([...Array(R).keys()].map(i => a.x[i % a.x.length]));
    for (let i = 0; i < R; i++) {
      const p = order[i], c = Math.random() < .5 ? 0 : 1, o = p[c], f = Math.random() < .5 ? o.s : o.m; wipe(); step(i, R);
      box.append(html(`<div class="q1"><div class="row">${T.btnSound(f, 'Послушать')}<span class="sm">Какое слово прозвучало? ${i + 1} из ${R}</span></div></div>`)); T.play(f);
      const r = await ask(box, p.map((x, j) => ({ h: `<span class="big">${esc(x.l)}</span>`, ok: j === c })), 'opts row two'); if (ctx.dead) return; const key = p[0].l + ' / ' + p[1].l; S[key] = S[key] || [0, 0]; S[key][1]++; if (r.ok) { ok++; S[key][0]++; await wait(450); } else { box.append(html(note(false, `Прозвучало <b>${esc(o.l)}</b>. Сравните: ${p.map(x => `${T.btnSound(x.s, x.c, 'sm')} ${esc(x.c)}`).join(' и ')}`))); await next(box); }
      if (ctx.dead) return;
    }
    finish(root, `${score(ok, R)}<ul class="log">${Object.entries(S).map(([k, v]) => `<li class="${v[0] === v[1] ? '' : 'er'}"><span class="e">${esc(k)}<span class="r">${v[0]} из ${v[1]}</span></span></li>`).join('')}</ul>${ok < R * .9 ? '<p>Меньше девяти из десяти? Это нормально. Послушайте пары в начале ещё раз и повторите задание завтра.</p>' : ''}${again}`, ctx, { ok, n: R });
  };

  /* ---------- вопросы ---------- */
  P.choice = async function (root, a, ctx) {
    const { box, step, wipe } = frame(root, a), n = a.x.length, Q = a.x.map(x => ({ x })), res = []; let d = 0;
    if (a.i) { box.append(html(`<div class="q1"><p>${md(a.i)}</p></div>`)); await next(box, 'Начать'); if (ctx.dead) return; }
    while (Q.length) {
      const q = Q.shift(), x = q.x; wipe(); box.append(html(`<div class="q1">${x.p ? `<div class="one">${pic(x.p, 320, 230)}</div>` : ''}<div class="row">${x.s && !x.l ? T.btnSound(x.s, 'Послушать') : ''}<div class="big">${md(x.q)}</div></div></div>`)); if (x.s && !x.l) T.play(x.s);
      const r = await ask(box, shuffle(x.o.map(o => ({ h: md(o.replace(/^\*/, '')), ok: o[0] === '*' })))); if (ctx.dead) return; if (!q.t) res.push(r.ok); q.t = 1;
      box.append(html(note(r.ok, `${r.ok ? '' : `Правильно: <b>${md(x.o.find(o => o[0] === '*').slice(1))}</b>. `}${x.w ? md(x.w) : ''}${x.c ? ` <i lang="en">${esc(x.c)}</i> ${T.btnSound(x.s, 'Послушать', 'sm')}` : ''}` || 'Верно'))); if (x.l) T.play(x.s); await next(box); if (ctx.dead) return;
      if (r.ok) d++; else Q.push(q); step(d, n);
    }
    const ok = res.filter(Boolean).length; finish(root, score(ok, n) + again, ctx, { ok, n });
  };

  /* ---------- говорите вслух: послушать, записать себя, сравнить ---------- */
  let stream = null; const canRec = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder), SR = window.SpeechRecognition || window.webkitSpeechRecognition;
  P.speak = async function (root, a, ctx) {
    const { box, step, wipe } = frame(root, a), n = a.x.length; let good = 0, sr = T.get('sr', false);
    box.append(html(`<div class="q1"><p>${md(a.i || 'Послушайте фразу, повторите вслух и запишите себя. Потом послушайте обе записи подряд.')}</p><p class="sm">Запись остаётся в этой вкладке: она никуда не отправляется и исчезает, когда вы уходите со страницы.</p>${SR ? `<label class="chk"><input type="checkbox" ${sr ? 'checked' : ''}> Показывать, что услышала программа. Для этого браузер отправляет звук в Google или Apple. Можно не включать.</label>` : ''}</div>`)); const cb = $('.chk input', box); if (cb) cb.onchange = () => { sr = cb.checked; T.put('sr', sr); };
    await next(box, 'Начать'); if (ctx.dead) return;
    for (let i = 0; i < n; i++) {
      const x = a.x[i]; wipe(); step(i, n);
      const r = await new Promise(res => {
        const w = html(`<div class="q1"><span class="sm">${i + 1} из ${n}</span><div class="big" lang="en">${esc(x.c)}</div><div class="sm">${esc(x.r)}</div>${x.n ? `<p class="sm">${md(x.n)}</p>` : ''}<div class="row">${T.btnSound(x.s, 'Послушать')}${T.btnSound(x.m, 'Послушать мужской голос', 'alt')}<button type="button" class="tb slow">Медленно</button></div><div class="nx rc">${canRec ? `<button type="button" class="tb rec">${icon('mic')}<span>Записать себя</span></button>` : '<span class="sm">Браузер не даёт записать звук. Повторите фразу вслух три раза.</span>'}<button type="button" class="tb cmp" hidden>Сравнить</button></div><p class="sm heard" hidden></p><div class="nx"><button type="button" class="go ok1">Получилось</button><button type="button" class="tb no1">Пока трудно</button></div></div>`); box.append(w); T.play(x.s); $('.slow', w).onclick = () => T.play(x.s, true);
        let rec = null, url = null; const b = $('.rec', w), c = $('.cmp', w), hd = $('.heard', w); const mine = () => new Promise(z => { const q = new Audio(url); q.onended = z; q.onerror = z; q.play().catch(z); });
        if (b) b.onclick = async () => {
          if (rec && rec.state === 'recording') { rec.stop(); return; } T.stop(); try { stream = stream && stream.active ? stream : await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { b.replaceWith(html('<span class="sm">Нет доступа к микрофону. Повторите фразу вслух три раза.</span>')); return; }
          const D = []; rec = new MediaRecorder(stream); rec.ondataavailable = e => D.push(e.data); rec.onstop = async () => { b.classList.remove('on'); $('span', b).textContent = 'Записать ещё раз'; if (url) URL.revokeObjectURL(url); url = URL.createObjectURL(new Blob(D, { type: rec.mimeType })); c.hidden = false; await mine(); }; rec.start(); b.classList.add('on'); $('span', b).textContent = 'Остановить'; setTimeout(() => { if (rec && rec.state === 'recording') rec.stop(); }, 9000);
          if (sr && SR) try { const s = new SR(); s.lang = 'en-US'; s.onresult = e => { const t = e.results[0][0].transcript; hd.hidden = false; const W = norm(x.c).split(' '), H = norm(t).split(' '); hd.innerHTML = 'Программа услышала: ' + H.map(z => `<span class="${W.includes(z) ? 'hitw' : 'mis'}" lang="en">${esc(z)}</span>`).join(' '); }; s.start(); } catch (e) { }
        };
        c.onclick = async () => { await T.play(x.s); await wait(200); await mine(); }; const end = v => { if (rec && rec.state === 'recording') rec.stop(); if (url) setTimeout(() => URL.revokeObjectURL(url), 500); res(v); };
        $('.ok1', w).onclick = () => end(true); $('.no1', w).onclick = () => end(false); T.keys({ space: () => T.play(x.s) });
      });
      if (ctx.dead) break; if (r) good++; else if (!x.z) { a = { ...a, x: a.x.concat([{ ...x, z: 1 }]) }; }
      if (ctx.dead) break;
    }
    if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } if (ctx.dead) return;
    finish(root, `<h2>Вы сказали вслух ${plural(n, 'фразу', 'фразы', 'фраз')}</h2><p>Скажите их ещё раз сегодня вечером, без текста: посмотрите на перевод и вспомните фразу.</p><ul class="log">${a.x.slice(0, n).map(x => `<li>${T.btnSound(x.s, x.c, 'sm')}<span class="e" lang="en">${esc(x.c)}<span class="r" lang="ru">${esc(x.r)}</span></span></li>`).join('')}</ul>${again}`, ctx, { ok: Math.min(good, n), n });
  };

  /* ---------- окно SOLIDWORKS: выполнить команду ---------- */
  const NM = { face: 'грань', edge: 'ребро', pt: 'точка', line: 'линия', plane: 'плоскость', dim: 'размер', area: 'место на чертеже' };
  // названия мест на наших деталях: что сказать, если человек нажал не туда
  const PLACE = { side: ['side', 'бок'], long: ['long face', 'длинная грань'], end: ['end', 'конец'], in_l: ['inner face of the lug', 'внутренняя грань проушины'], in_r: ['inner face of the lug', 'внутренняя грань проушины'], out_l: ['outer face of the lug', 'наружная грань проушины'], out_r: ['outer face of the lug', 'наружная грань проушины'], round: ['top of the lug', 'верх проушины'], lip: ['lip', 'бортик'], shaft: ['round face', 'круглая грань'], head: ['head', 'головка'], under: ['face under the head', 'грань под головкой'], htop: ['top of the head', 'верх головки'], top: ['top face', 'верхняя грань'], bottom: ['bottom face', 'нижняя грань'], front: ['front face', 'передняя грань'], back: ['back face', 'задняя грань'], right: ['right face', 'правая грань'], left: ['left face', 'левая грань'], hole: ['hole', 'отверстие'], slot: ['slot', 'прорезь'], rib: ['rib', 'ребро жёсткости'], pocket: ['pocket', 'карман'], pocket_floor: ['bottom of the pocket', 'дно кармана'], boss_side: ['boss', 'бобышка'], boss_top: ['top of the boss', 'верх бобышки'], fillet: ['fillet', 'скругление'], chamfer: ['chamfer', 'фаска'], base_top: ['top of the base', 'верх основания'], wall_front: ['wall', 'стенка'], wall_top: ['top of the wall', 'верх стенки'], wall_hole: ['hole in the wall', 'отверстие в стенке'], base_hole: ['hole in the base', 'отверстие в основании'], gusset: ['gusset', 'косынка'], origin: ['origin', 'исходная точка'], bar: ['bar', 'стержень'], base: ['base', 'основание'], wall: ['wall', 'стенка'], hole_edge: ['edge of the hole', 'кромка отверстия'], boss_edge: ['edge of the boss', 'кромка бобышки'], front_top: ['top front edge', 'верхнее переднее ребро'], front_bottom: ['bottom front edge', 'нижнее переднее ребро'], right_top: ['top right edge', 'верхнее правое ребро'], hole_left: ['left hole', 'левое отверстие'], hole_right: ['right hole', 'правое отверстие'], inner_right: ['inner face of the right wall', 'внутренняя грань правой стенки'], inner_left: ['inner face of the left wall', 'внутренняя грань левой стенки'] };
  const PART = { base: ['base', 'основание'], arm: ['arm', 'рычаг'], holder: ['holder', 'держатель'], pin: ['pin', 'палец'], phone: ['phone', 'телефон'] };
  // места и линии на чертеже
  T.AREA = { rev: ['revision table', 'таблица изменений'], 'rev.b': ['row B', 'строка B'], 'rev.d': ['description', 'описание изменения'], 'rev.z': ['zone', 'зона'], 'rev.ap': ['approved', 'кто согласовал'], near60: ['empty area', 'свободное место'], front: ['front view', 'вид спереди'], top: ['top view', 'вид сверху'], left: ['side view', 'вид сбоку'], iso: ['isometric view', 'изометрия'], sec: ['section view', 'разрез'], det: ['detail view', 'выносной вид'], broken: ['broken-out section', 'местный разрез'], groove: ['groove', 'канавка'], hidden: ['hidden line', 'невидимая линия'], center: ['centerline', 'осевая линия'], cl: ['centerline of the left hole', 'ось левого отверстия'], cr: ['centerline of the right hole', 'ось правого отверстия'], cv: ['centerline of the V', 'ось углового паза'], cutting: ['cutting line', 'линия разреза'], hatch: ['hatch', 'штриховка'], circle: ['detail circle', 'окружность выносного вида'], spline: ['spline', 'граница местного разреза'], fr: ['sheet border', 'рамка листа'], fr2: ['title block', 'основная надпись'], sym: ['projection symbol', 'знак расположения видов'], tb: ['title block', 'основная надпись'], 'tb.title': ['title', 'название'], 'tb.material': ['material', 'материал'], 'tb.scale': ['scale', 'масштаб'], 'tb.sheet': ['sheet number', 'номер листа'], 'tb.proj': ['projection symbol', 'знак расположения видов'], 'tb.dwg': ['drawing number', 'номер чертежа'], 'tb.drawn': ['drawn by', 'кто чертил'], 'tb.rev': ['revision', 'версия'], 'tb.size': ['sheet size', 'формат листа'] };
  Object.assign(T.AREA, { ebot: ['bottom edge', 'нижнее ребро'], etop: ['top edge', 'верхнее ребро'], eleft: ['left edge', 'левое ребро'], eright: ['right edge', 'правое ребро'], v1: ['left face of the V', 'левая грань углового паза'], v2: ['right face of the V', 'правая грань углового паза'], gl: ['groove edge', 'край канавки'], gr: ['groove edge', 'край канавки'], h1: ['left hole', 'левое отверстие'], h2: ['right hole', 'правое отверстие'], r3: ['corner radius', 'скругление угла'], weld: ['weld', 'сварной шов'], corner: ['corner', 'угол, место шва'], empty3: ['empty area', 'свободное место'], corner3: ['empty area', 'свободное место'],
    base: ['base', 'основание'], lug: ['lug', 'проушина'], arm: ['arm', 'рычаг'], holder: ['holder', 'держатель'], pin: ['pin', 'палец'], expl: ['exploded view', 'разнесённый вид'], bom: ['bill of materials', 'спецификация'],
    D60: ['length dimension', 'размер по длине'], D30: ['width of the V', 'ширина паза'], D36: ['height dimension', 'размер по высоте'], D45: ['distance between the holes', 'расстояние между отверстиями'], A90: ['angular dimension', 'угловой размер'], HC: ['hole callout', 'надпись у отверстия'], R3: ['radius', 'радиус'], SF: ['surface finish symbol', 'знак шероховатости'], DA: ['datum', 'база'], GT: ['geometric tolerance', 'допуск формы и расположения'], NT: ['note', 'примечание'], WS: ['weld symbol', 'знак сварки'] });
  const CELL = n => { const m = /^bom\.([inq])(\d)$/.exec(n || ''); if (m) return { i: ['item number', 'номер позиции'], n: ['part number', 'обозначение детали'], q: ['quantity', 'количество'] }[m[1]].map((x, k) => `${x}, ${k ? 'строка' : 'item'} ${m[2]}`); return /^B\d$/.test(n || '') ? [`balloon ${n[1]}`, `номер позиции ${n[1]}`] : null; };
  T.PLACE = PLACE;
  function what(ev) {
    if (ev.kind === 'pm') return { ru: 'поле, которое пока менять не нужно' }; if (ev.kind === 'key') return { en: ev.id, ru: 'клавиша' }; if (ev.kind === 'drag') return { ru: 'другое место: перетащить нужно не туда' };
    if (ev.t === 'ui') { const id = ev.names.find(i => T.ui(i)); const u = id && T.ui(id); if (ev.names[0] && /^(tn|cx|cf|mt|sz):/.test(ev.names[0])) return { en: ev.names[0].slice(3) === 'top' ? 'Configuration(s)' : ev.names[0].slice(3), ru: { tn: 'строка дерева', cx: 'пункт меню', cf: 'строка в ConfigurationManager', mt: 'материал', sz: 'строка окна' }[ev.names[0].slice(0, 2)] }; if (ev.names[0] && ev.names[0].startsWith('nd.')) return { en: { 'nd.part': 'Part', 'nd.asm': 'Assembly', 'nd.drw': 'Drawing', 'nd.ok': 'OK', 'nd.cancel': 'Cancel', 'nd.close': 'Close', 'nd.apply': 'Apply' }[ev.names[0]], ru: 'кнопка окна' }; return u ? { en: u.en, ru: u.ru, s: u.s } : null; }
    const n = (ev.names || [])[0]; if (!ev.t) return { ru: 'пустое место' }; if (/^(area|line|dim|pt)$/.test(ev.t)) { const q = T.AREA[n] || CELL(n); if (q) return { en: q[0], ru: q[1] }; }
    if (n && n.includes('.')) { const [p, f] = n.split('.'), A = PART[p.replace(/\d$/, '')], F = PLACE[(ev.names.map(x => x.split('.')[1]).filter(x => PLACE[x] && !/\d$/.test(x)))[0]] || PLACE[f]; if (A) return F ? { en: `${A[0]}, ${F[0]}`, ru: `${A[1]}, ${F[1]}` } : { en: A[0], ru: A[1] }; } if (n && PLACE[n]) return { en: PLACE[n][0], ru: PLACE[n][1] }; if (ev.t === 'plane') { const u = T.ui('g.' + n); return u ? { en: u.en, ru: u.ru, s: u.s } : { ru: 'плоскость' }; } return { ru: NM[ev.t] || 'другое место' };
  }
  function match(st, ev) {
    return (st.to || []).some(t => {
      if (t.startsWith('pdm:')) return ev.kind === 'pdm' && T.vaultMatch(t.slice(4), ev); if (t.startsWith('ink:')) return ev.kind === 'ink' && ev.on.includes(t.slice(4)); if (t.startsWith('tip:')) return ev.kind === 'ink' && ev.to.includes(t.slice(4)); if (t === 'empty') return ev.kind === 'click' && !ev.t; if (t.startsWith('grab:')) return ev.kind === 'move' && ev.k2 === 'grab' && ev.n === t.slice(5) && ev.by >= 8; if (t === 'rotate') return ev.kind === 'move' && ev.k2 === 'rotate'; if (t === 'pan') return ev.kind === 'move' && ev.k2 === 'pan'; if (t.startsWith('zoom:')) return ev.kind === 'move' && ev.k2 === 'zoom' && ev.dir === t.slice(5);
      if (t.startsWith('key:')) return ev.kind === 'key' && ev.id === t.slice(4); if (t.startsWith('num=')) return ev.kind === 'num' && T.sameSize(ev.v, [t.slice(4)]);
      if (t.startsWith('pm:')) { const [id, v] = t.slice(3).split('='); if (ev.kind !== 'pm' || ev.id !== id) return false; if (v === undefined) return true; const z = x => norm(x).replace(/[–—]/g, '-').replace(/\s*-\s*/g, '-').replace(/^(ra)(?=\d)/, '$1 '); return /^[\d.]+$/.test(v) ? parseFloat(String(ev.v).replace(',', '.')) === parseFloat(v) : z(ev.v) === z(v); }
      if (t.startsWith('drag:')) { const [a, b] = t.slice(5).split('>'); return ev.kind === 'drag' && ev.from === a && (b === 'down' ? ev.dy > 0 : b === 'up' ? ev.dy < 0 : ev.to === b || (ev.tos || []).includes(b)); }
      if (t.startsWith('zone:')) { if (ev.kind !== 'click' || !ev.zone) return false; const [x, y] = ev.zone, z = t.slice(5); return (!z.includes('r') || x > 12) && (!z.includes('l') || x < -12) && (!z.includes('u') || y > 12) && (!z.includes('d') || y < -12); }
      let k = 'click'; if (/^(dbl|rc):/.test(t)) { k = t.split(':')[0]; t = t.replace(/^(dbl|rc):/, ''); } if (ev.kind !== k) return false;
      const m = /^(face|edge|pt|line|plane|dim|area):(.*)$/.exec(t); if (m) return ev.t === m[1] && (ev.names || []).includes(m[2]) || (m[1] === 'face' && ev.tol && T.stage && T.stage.v.near(m[2], ev.x, ev.y, ev.tol));
      return ev.t === 'ui' && (ev.names || [])[0] === t || (ev.t === 'ui' && /^z\./.test(t) && (ev.names || []).includes(t));
    });
  }
  T.simMatch = match;
  const LV = [['1', 'С текстом', 'Команда звучит и написана на экране.'], ['2', 'На слух', 'Команда только звучит. Текст можно открыть, если не разобрали.'], ['3', 'Как на работе', 'Команда только звучит, у кнопок нет подписей.']];
  P.sim = async function (root, a, ctx) {
    const best = T.get('sim:' + ctx.key, 0), rec = Math.min(3, best + 1);
    root.addEventListener('click', e => { const b = e.target.closest('[data-lv]'); if (b && root.contains(b)) { ctx.lv = +b.dataset.lv; ctx.again(); } });
    if (!ctx.lv) { // сначала рассказать, что делать, и дать выбрать уровень
      root.innerHTML = `<div class="act st0">${a.i ? `<p class="lead1">${md(a.i)}</p>` : ''}<p class="sm">В задании ${plural(a.st.filter(s => !s.say).length, 'команда', 'команды', 'команд')}. Проходите уровни по порядку: сначала читаете и слушаете, потом только слушаете.</p><div class="lv3s" role="group" aria-label="Уровень">${LV.map(l => `<button type="button" data-lv="${l[0]}" class="${+l[0] === rec ? 'rec1' : ''}"><b>${l[0]}. ${l[1]}</b><span>${l[2]}</span>${best >= +l[0] ? '<i>пройден</i>' : +l[0] === rec ? '<i>начните здесь</i>' : ''}</button>`).join('')}</div></div>`;
      T.keys({ Enter: () => { ctx.lv = rec; ctx.again(); }, n: i => { if (LV[i]) { ctx.lv = i + 1; ctx.again(); } } }); return;
    }
    const lv = ctx.lv, need = a.need || []; await Promise.all(need.map(m => T.load('data/' + m + '.js'))); if (ctx.dead) return;
    root.innerHTML = '<div class="simbox"></div>'; const hd = $('.hd'); if (hd) { const q = html(`<button type="button" class="tb sm lvb">Уровень ${lv}: ${LV[lv - 1][1].toLowerCase()}</button>`); q.onclick = () => { ctx.lv = 0; ctx.again(); }; hd.append(q); }
    const sb = $('.simbox', root), cmd = html(`<div class="tcmd"><button type="button" class="snd" aria-label="Повторить команду">${icon('sound')}</button><div class="tx"><div class="en" lang="en"></div><div class="ru" hidden></div></div><div class="bs"></div><div class="fb" role="status"></div></div>`), pg = html('<div class="pg"><i></i></div>'); sb.append(cmd, pg); T.under(sb, cmd);
    let i = -1, miss = 0, busy = false, shown = false, dir = 0, pend = false, left = null, help = false; const log = [], S = a.st, tasks = S.filter(s => !s.say).length;
    const stage = new T.Stage(sb, ev => act(ev)); T.stage = stage; let S0 = { ...(a.set || {}) };
    const mark = s => { stage.v.clear(); (s || '').split(',').filter(Boolean).forEach(n => { const [x, h] = n.split(':'); stage.v.mark(x, h || 'sel'); }); };
    const put = p => { const q = { ...p }; if (lv === 3) q.labels = 0; else if (!('labels' in q)) q.labels = 1; const m = q.mark; delete q.mark; stage.set(q); if (m !== undefined || 'gfx' in q) mark(m); };
    const en = $('.en', cmd), ru = $('.ru', cmd), fb = $('.fb', cmd), bs = $('.bs', cmd), sn = $('.snd', cmd);
    const voice = () => { const s = S[i]; if (!s) return; return T.play(lv === 1 ? s.s : lv === 2 ? s.m : (i % 2 ? s.s : s.m)); };
    const say = (c, h) => { fb.className = 'fb ' + c; fb.innerHTML = h; };
    const text = () => { shown = true; const s = S[i]; en.textContent = s.c; en.classList.remove('hid'); ru.textContent = s.r; ru.hidden = false; buttons(); };
    const buttons = () => { const s = S[i]; if (!s || s.say || busy) { bs.innerHTML = ''; return; } bs.innerHTML = `<button type="button" data-b="slow">Медленно</button>${ru.hidden ? `<button type="button" data-b="text">${lv === 1 ? 'Перевод' : 'Текст'}</button>` : ''}${s.q ? '' : '<button type="button" data-b="hint">Показать, где</button>'}`; };
    bs.onclick = e => { const b = e.target.closest('[data-b]'); if (!b) return; if (b.dataset.b === 'slow') T.play(lv === 2 ? S[i].m : S[i].s, true); if (b.dataset.b === 'text') { if (lv > 1) miss = Math.max(miss, 1); text(); voice(); } if (b.dataset.b === 'hint') { miss++; hint(); } };
    sn.onclick = voice;
    const HA = { click: 'Нажмите подсвеченное место.', rc: 'Нажмите подсвеченное место правой кнопкой. На телефоне нажмите и подержите.', dbl: 'Нажмите подсвеченное место два раза подряд.' };
    const hint = () => { text(); const t = left ? left[0] : S[i].to[0]; const f = stage.hint(t, true); if (t.startsWith('pdm:')) { help = true; say('info', !f || !f.el ? 'Послушайте команду ещё раз.' : f.act === 'type' ? `Введите <b lang="en">${esc(f.v)}</b> в подсвеченное поле и нажмите Enter.` : f.act === 'select' ? `Выберите в списке <b lang="en">${esc(f.v)}</b>.` : HA[f.act] || HA.click); return; } const v = esc(t.split('=')[1] || ''), tg = f && f.el ? f.el.tagName + (f.el.type || '') : ''; if (t.startsWith('num=') || /^INPUTtext|^INPUTnumber/.test(tg)) say('info', `Введите <b>${v}</b> в поле и нажмите Enter.`); else if (/^SELECT/.test(tg)) say('info', `Выберите в списке <b lang="en">${v}</b>.`); else if (/checkbox/.test(tg)) say('info', v === '0' ? 'Снимите галочку.' : 'Поставьте галочку.'); else if (t.startsWith('pm:')) say('info', 'Нажмите подсвеченную кнопку в панели слева.'); else if (t.startsWith('zoom')) say('info', 'Крутите колесо мыши над деталью. На телефоне разведите или сведите два пальца.'); else if (t === 'rotate') say('info', 'Нажмите на деталь и ведите в сторону.'); else if (t.startsWith('ink:')) say('info', 'Обведите подсвеченное место: нажмите рядом, не отпускайте и ведите вокруг.'); else if (t.startsWith('tip:')) say('info', 'Нажмите в стороне, не отпускайте и ведите линию к подсвеченному месту.'); else if (t.startsWith('grab:')) say('info', 'Нажмите на подсвеченную деталь, не отпускайте и ведите мышь.'); else if (t.startsWith('drag:pt:')) say('info', 'Нажмите на красный квадратик, не отпускайте и ведите к подсвеченному месту. Можно и двумя щелчками: сначала квадратик, потом место.'); else if (t.startsWith('dbl:')) say('info', 'Нажмите на подсвеченное место два раза подряд.'); else if (t.startsWith('rc:')) say('info', 'Нажмите на подсвеченное место правой кнопкой. На телефоне нажмите и подержите.'); else say('info', f && (f.v || f.el) ? 'Место подсвечено. Нажмите его.' : 'Нажмите то, о чём говорит команда.'); };
    // на телефоне карточка с командой не должна закрывать модель, когда нажимать надо на неё
    const seen = s => { if (innerWidth > 820 || !s.to || !/^((dbl|rc):)?(face|edge|pt|line|plane|dim|area|grab|drag:pt|zone|rotate|pan|empty|ink|tip)\b/.test(s.to[0])) return; setTimeout(() => { const c = en.closest('.tcmd'), g = stage.q('.sw-gfx'); if (!c || !g) return; const d = g.getBoundingClientRect().top - c.getBoundingClientRect().bottom - 6; if (d < -4) scrollBy({ top: d, behavior: window.__fast ? 'auto' : 'smooth' }); }, 90); };
    async function go() {
      i++; miss = 0; busy = false; help = false; pg.firstChild.style.width = Math.round(i / S.length * 100) + '%'; if (i >= S.length) return end(); const s = S[i]; left = s.all ? s.all.slice() : null; const kinds = new Set((s.to || []).map(t => t.replace(/^(dbl|rc):/, '').split(':')[0])); stage.v.filter = kinds.size && [...kinds].every(k => k === 'area') ? 'area' : kinds.size && [...kinds].every(k => k === 'face' || k === 'edge') ? (kinds.has('face') ? 'face' : 'edge') : null; // на маленьком экране ребро не должно перехватывать грань
      stage.v.dropk = s.to && /^drag:pt/.test(s.to[0]) ? s.to[0].split('>')[1].split(':')[0] : null;
      if (s.more) { say('info', 'Верно, продолжайте.'); buttons(); seen(s); keys = { space: voice }; if (pend) { pend = false; right(); } return; } shown = false;
      en.textContent = lv === 1 ? s.c : 'Слушайте команду'; en.classList.toggle('hid', lv > 1); ru.hidden = true; ru.textContent = s.r; fb.className = 'fb'; fb.innerHTML = ''; buttons(); keys = { space: voice };
      if (s.say) { if (s.p) put(s.p); en.textContent = s.c; en.classList.remove('hid'); ru.hidden = false; voice(); return cont(); }
      if (s.q) { s.q = shuffle(s.q); const o = html(`<div class="ch">${s.q.map(x => `<button type="button" lang="en">${esc(x.replace(/^\*/, ''))}</button>`).join('')}</div>`); fb.append(o); fb.className = 'fb info'; o.onclick = e => { const b = e.target.closest('button'); if (!b || busy) return; const ok = s.q[[...o.children].indexOf(b)][0] === '*'; T.beep(ok); if (ok) { b.classList.add('right'); right(); } else { b.classList.add('wrong'); b.disabled = true; miss++; text(); } }; keys.n = n => { if (o.children[n]) o.children[n].click(); }; }
      seen(s); if (S[i + 1]) T.preload([S[i + 1].s, S[i + 1].m]); if (pend) { pend = false; return right(); } voice();
    }
    const cont = () => { bs.innerHTML = '<button type="button" class="go">Дальше</button>'; const f = () => { keys = null; go(); }; bs.firstChild.onclick = e => { e.stopPropagation(); f(); }; keys = { Enter: f, space: f }; if (hover) bs.firstChild.focus({ preventScroll: true }); };
    async function right() {
      const s = S[i]; busy = true; log.push({ s, ok: !miss }); T.beep(true); stage.hint('', false); if (s.p) put(s.p); else mark(''); buttons();
      if (s.n) { say('ok', md(s.n)); text(); bs.innerHTML = ''; busy = true; cont(); return; }
      say('ok', 'Верно'); await wait(420); if (!ctx.dead) go();
    }
    function act(ev) {
      if (ctx.dead || i < 0 || i >= S.length) return; const s = S[i]; if (busy) { if (!s.n && S[i + 1] && S[i + 1].to && ev.kind !== 'move' && match(S[i + 1], ev)) pend = true; else if (ev.kind === 'pdm' && ev.hard) stage.vx.back(); return; } // уже нажали следующее
      if (s.say || s.q) { if (ev.kind === 'pdm' && ev.hard) stage.vx.back(); return; }
      if (ev.kind === 'pdm') { // хранилище: мелкие шаги свободны, засчитывается сделанное дело
        if (match(s, ev)) return right(); if (ev.info) { T.beep(false); say('info', esc(ev.info)); return; }
        const find = ev.srch && /^pdm:(found|search)=/.test(s.to[0] || ''), near = !ev.hard && { sel: 'Выбрано', tab: 'Открыта вкладка', view: 'Показано', cmp: 'Сравнивается', dlg: 'Открылось окно' }[ev.id];
        if (near && (s.to[0] || '').startsWith(`pdm:${ev.id}=`) && !/,/.test(s.to[0]) && ev.s.length > ev.id.length + 1) { miss++; if (miss > 1) text(); T.beep(false); say('no', `${near}: <b lang="en">${esc(ev.s.slice(ev.id.length + 1).replace('@', ', version '))}</b>. А нужно другое. Послушайте команду ещё раз.`); if (miss > 2) setTimeout(() => { if (!busy && !ctx.dead) hint(); }, 1400); else voice(); return; }
        if (!ev.hard && !find) { if (help) setTimeout(() => { if (help && !busy && !ctx.dead) hint(); }, 60); return; }
        miss++; T.beep(false); if (ev.hard) stage.vx.back(); if (miss > 1) text(); say('no', `${find ? `Нашлось не то: ${plural((stage.vx.s.res || []).length, 'файл', 'файла', 'файлов')}. Проверьте условия поиска.` : `Нужно другое, а ${esc(ev.ru || 'это лишнее действие')}. Хранилище вернулось, как было.`} ${miss > 1 ? 'Прочитайте команду и попробуйте ещё раз.' : 'Послушайте команду ещё раз.'}`); if (miss > 2) setTimeout(() => { if (!busy && !ctx.dead) hint(); }, 1400); else voice(); return;
      }
      if (ev.kind === 'move') { const k2 = ev.mk; if (ev.end || ev.mk === 'zoom') { const e = { ...ev, k2 }; if (match(s, e)) { if (ev.mk === 'zoom') { dir++; if (dir < 3) return; dir = 0; } right(); } } return; }
      if (ev.kind === 'fly') { return; }
      if (ev.kind === 'ink') { // линия от руки: засчитывается, если обвела нужное место или пришла к нему
        if (match(s, ev)) return right(); const my = stage.v.my; if (my) { my.s.pop(); if (!my.s.length) stage.v.my = null; stage.v.draw(); } miss++; T.beep(false); if (miss > 1) text();
        say('no', (s.to[0] || '').startsWith('ink:') ? `${ev.far < 14 ? 'Линия слишком короткая.' : 'Линия не обошла нужное место кругом.'} Нажмите рядом с ним, не отпускайте и обведите целиком.` : (s.to[0] || '').startsWith('tip:') ? 'Стрелка пришла не туда. Нажмите в стороне и ведите линию к нужному месту.' : 'Рисовать сейчас не нужно. Послушайте команду ещё раз.'); if (miss > 2) hint(); return;
      }
      if (left) { const t = left.find(t => match({ to: [t] }, ev)); if (t) { left = left.filter(x => x !== t); const m = /^(\w+):(.*)$/.exec(t); if (m) stage.v.mark(m[2], 'sel'); if (!left.length) return right(); T.beep(true); say('info', `Выбрано ${s.all.length - left.length} из ${s.all.length}.`); return; } if (s.all.some(t => match({ to: [t] }, ev))) return; }
      else if (match(s, ev)) return right();
      if (ev.kind === 'pm' && (s.to[0] || '').startsWith('pm:') && ev.id === s.to[0].slice(3).split('=')[0]) { miss++; T.beep(false); if (miss > 1) text(); say('no', `Сейчас в поле <b>${esc(ev.v === '1' ? 'галочка стоит' : ev.v === '0' ? 'галочка снята' : ev.v)}</b>. Послушайте команду ещё раз.`); voice(); return; }
      if (ev.kind === 'click' && s.to.some(t => t === 'dbl:' + (ev.names || [])[0] || t === 'dbl:' + ev.t + ':' + (ev.names || [])[0])) return; // первый щелчок из двух
      if (ev.kind === 'dbl') return; if (ev.kind === 'pm' && (!(s.to[0] || '').startsWith('pm:') || ev.el && ev.el.closest('.sw-dlg'))) { /* поле поменяли раньше времени: вернуть как было */ stage.set(ev.el && ev.el.closest('.sw-dlg') ? { dlg: stage.s.dlg } : { pm: stage.s.pm }); }
      miss++; T.beep(false); const w = ev.kind === 'num' ? { ru: `вы ввели ${ev.v}` } : what(ev); if (miss > 1) text();
      say('no', `${w && w.en ? `Это <b lang="en">${esc(w.en)}</b> – ${esc(w.ru)}. ${w.s ? T.btnSound(w.s, w.en, 'sm') : ''}` : w ? `Здесь ${esc(w.ru)}. ` : ''}${miss > 1 ? 'Прочитайте команду и попробуйте ещё раз.' : 'Послушайте команду ещё раз.'}`); if (miss > 2) hint(); else setTimeout(() => { if (!busy && !ctx.dead) voice(); }, 350);
    }
    function end() {
      keys = null; const L = log.filter(l => !l.s.say), ok = L.filter(l => l.ok).length, pass = ok >= Math.ceil(tasks * .8); if (pass && lv > best) T.put('sim:' + ctx.key, lv); mark('');
      const nextLv = pass && lv < 3 ? `<button type="button" class="go" data-lv="${lv + 1}">Уровень ${lv + 1}: ${LV[lv][1].toLowerCase()}</button>` : ''; ctx.done({ ok, n: tasks, lv: pass ? lv : 0 });
      sb.innerHTML = `<div class="act res">${score(ok, tasks)}<p>${a.e ? md(a.e) + ' ' : ''}${pass ? (lv < 3 ? 'Теперь попробуйте то же самое на следующем уровне.' : 'Вы работаете по английским командам без подсказок.') : 'Чтобы открыть следующий уровень, выполните с первого раза восемь команд из десяти. Повторите: второй раз всегда легче.'}</p><div class="nx">${nextLv}<button type="button" class="tb" data-lv="${lv}">Этот уровень ещё раз</button>${ctx.nav || ''}</div>
      ${a.tell ? `<h3>Расскажите, что вы сделали</h3><p class="sm">Сначала попробуйте сами: посмотрите на русскую строку и скажите её по-английски вслух. Потом откройте ответ и послушайте.</p><ul class="log tell">${a.tell.map(t => `<li>${T.btnSound(t.s, t.c, 'sm')}<span class="e"><button type="button" class="opn">${esc(t.r)}</button><span class="r" lang="en" hidden>${esc(t.c)}</span></span></li>`).join('')}</ul>` : ''}
      <h3>Все команды</h3><ul class="log">${L.map(l => `<li class="${l.ok ? '' : 'er'}">${T.btnSound(l.s.s, l.s.c, 'sm')}<span class="e" lang="en">${esc(l.s.c)}<span class="r" lang="ru">${esc(l.s.r)}</span></span></li>`).join('')}</ul></div>`;
      $$('.opn', sb).forEach(b => { b.onclick = () => { const r = b.nextElementSibling; r.hidden = !r.hidden; if (!r.hidden) $('.snd', b.closest('li')).click(); }; }); sb.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
    T.sim = { get i() { return i; }, get step() { return S[i]; }, get busy() { return busy; }, get left() { return left; }, stage, lv }; // для автоматической проверки
    put({ ...S0 }); const all = S.flatMap(q => q.to || []).join(' '); // на телефоне часть окна скрыта: показать то, что понадобится
    stage.el.classList.toggle('showmenu', /(^|[ :])m\./.test(all)); stage.el.classList.toggle('showtask', /z\.task/.test(all)); stage.el.classList.toggle('showhud', /(^|[ :])v\./.test(all)); go();
  };

  /* ---------- свободная прогулка по окну: нажал – узнал ---------- */
  P.explore = async function (root, a, ctx) {
    await Promise.all((a.need || []).concat(a.set && a.set.gfx && WMESH[a.set.gfx] ? WMESH[a.set.gfx].split(',') : a.set && a.set.pdm ? ['vault'] : ['mesh_sample']).map(m => T.load('data/' + m + '.js'))); if (ctx.dead) return;
    const L = a.find || [], got = new Set(T.get('ex:' + ctx.key, [])); root.innerHTML = `${a.i ? `<p class="intro">${md(a.i)}</p>` : ''}<div class="tcmd exp"><button type="button" class="snd" hidden>${icon('sound')}</button><div class="tx"><div class="en" lang="en">Нажмите на любую часть окна</div><div class="ru">Здесь появится её название, перевод и звук.</div></div><div class="bs"><span class="cnt"></span></div></div><div class="sb"></div><details class="fnd"><summary>Что ещё не найдено</summary><div class="chips2"></div></details><div class="nx">${ctx.nav || ''}</div>`;
    const cnt = () => { $('.cnt', root).textContent = `Найдено ${L.filter(x => got.has(x)).length} из ${L.length}`; $('.chips2', root).innerHTML = L.filter(x => !got.has(x)).map(x => `<span lang="en">${esc(T.ui(x).en)}</span>`).join('') || 'Всё найдено'; };
    const sn = $('.snd', root); const st = new T.Stage($('.sb', root), ev => {
      if (ev.kind !== 'click') return; let id = null; if (ev.t === 'ui') id = ev.names.find(x => T.ui(x)); else if (ev.t === 'plane') id = 'g.' + ev.names[0]; else if (ev.t === 'pt') id = 'z.origin'; else id = 'z.gfx'; const u = id && T.ui(id);
      if (/^tab\./.test(id || '')) st.set({ tab: id.slice(4) }); if (id === 'p.tree') st.set({ left: 'tree' }); if (id === 'p.prop') st.set({ left: 'pm' }); if (id === 'p.conf') st.set({ left: 'conf' });
      const nm = ev.names && /^tn:/.test(ev.names[0] || '') ? { en: ev.names[0].slice(3), ru: 'шаг построения в дереве: нажмите два раза, и SOLIDWORKS покажет его размеры' } : null; if (!u && !nm) return; const q = nm || u; $('.en', root).innerHTML = `${esc(q.en)} ${q.ipa ? `<span class="ipa">/${q.ipa}/</span>` : ''}`; $('.ru', root).textContent = q.ru + (q.rw ? `. В русском SOLIDWORKS: «${q.rw}»` : ''); sn.hidden = !q.s; sn.dataset.snd = q.s || ''; if (q.s) T.play(q.s);
      if (id && !nm) { got.add(id); if (ev.names) ev.names.forEach(n => /^z\./.test(n) && n === id && got.add(n)); T.put('ex:' + ctx.key, [...got]); cnt(); if (L.length && L.every(x => got.has(x)) && !ctx.fin) { ctx.fin = 1; ctx.done({ ok: L.length, n: L.length }); } }
    }); T.stage = st; st.el.classList.add('showmenu', 'showtask', 'showhud'); st.set(a.set || {}); if (st.vx) st.vx.explore = 1; cnt();
  };

  /* ---------- читать и слушать ---------- */
  P.read = async function (root, a, ctx) {
    root.innerHTML = `<div class="act"><div class="q1">${a.i ? `<p>${md(a.i)}</p>` : ''}<div class="nx"><button type="button" class="tb all">${icon('sound')}Послушать всё</button><button type="button" class="tb trn">Показать перевод</button></div></div><ul class="log rdl">${a.x.map(x => `<li>${T.btnSound(x.s, x.c, 'sm')}<span class="e" lang="en">${esc(x.c)}<span class="r" lang="ru" hidden>${esc(x.r)}</span></span></li>`).join('')}</ul><div class="nx"><button type="button" class="go">Готово, дальше</button></div></div>`;
    $('.all', root).onclick = async () => { for (const x of a.x) { if (ctx.dead) return; await T.play(x.s); await wait(350); } }; $('.trn', root).onclick = e => { const h = $('.log .r', root).hidden; $$('.log .r', root).forEach(r => { r.hidden = !h; }); e.target.textContent = h ? 'Скрыть перевод' : 'Показать перевод'; };
    $('.go', root).onclick = () => finish(root, `<h2>Готово</h2>${again}`, ctx, { ok: a.x.length, n: a.x.length });
  };
})();
