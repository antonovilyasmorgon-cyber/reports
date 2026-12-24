/* Показ с таймером: план, ключевые слова, модель перед глазами, запись голоса, вопросы из зала */
(function () {
  'use strict';
  const { $, $$, esc, md, html, shuffle, plural } = T, P = T.players;
  const mmss = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`, canRec = !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia && window.MediaRecorder);
  const press = b => new Promise(r => { const f = () => { T.keys(null); r(); }; b.onclick = f; T.keys({ Enter: f }); });
  const list = x => `<li>${T.btnSound(x.s, x.c, 'sm')}<span class="e" lang="en">${esc(x.c)}<span class="r" lang="ru">${esc(x.r)}</span></span></li>`;
  T.mmss = mmss;
  P.talk = async function (root, a, ctx) {
    await Promise.all((a.need || []).map(m => T.load('data/' + m + '.js'))); if (ctx.dead) return;
    const G0 = a.goal || 180, n = a.pt.length, peek = new Set(), D = [], was = T.get('talk:' + ctx.key, 0), K = [1, .8, .65]; let rec = null, stream = null, url = null, kf = K[Math.min(was, 2)];
    const round = s => Math.round(s / 5) * 5;
    root.innerHTML = `<div class="act st0">${a.i ? `<p class="lead1">${md(a.i)}</p>` : ''}<ol class="tlplan">${a.pt.map(p => `<li><b>${esc(p.t)}</b> <i lang="en">${esc(p.en)}</i><span data-s="${p.sec}">${round(p.sec * kf)} с</span></li>`).join('')}</ol><p class="sm">Повторите показ три раза подряд, и каждый раз короче. Слова уже знакомы, поэтому речь становится быстрее и ровнее.</p><div class="opts row tms" role="group" aria-label="Сколько времени">${K.map((k, i) => `<button type="button" data-k="${k}" aria-pressed="${k === kf}"><b>${mmss(round(G0 * k))}</b><br>${['первый раз', 'второй раз', 'третий раз'][i]}</button>`).join('')}</div>${canRec ? '<label class="chk"><input type="checkbox" class="recq"> Записать мой голос, чтобы потом послушать себя</label><p class="sm">Запись остаётся в этой вкладке, никуда не отправляется и исчезает, когда вы уходите со страницы.</p>' : ''}<div class="nx"><button type="button" class="go">Начать показ</button></div></div>`;
    $('.tms', root).onclick = e => { const b = e.target.closest('[data-k]'); if (!b) return; kf = +b.dataset.k; $$('[data-k]', root).forEach(x => x.setAttribute('aria-pressed', x === b)); $$('.tlplan [data-s]', root).forEach(x => { x.textContent = round(x.dataset.s * kf) + ' с'; }); };
    await press($('.go', root)); if (ctx.dead) return; const G = round(G0 * kf), L = a.pt.map(p => ({ ...p, sec: round(p.sec * kf) }));
    if (canRec && $('.recq', root).checked) {
      try { stream = await navigator.mediaDevices.getUserMedia({ audio: true }); rec = new MediaRecorder(stream); rec.ondataavailable = e => D.push(e.data); rec.start(); } catch (e) { rec = null; }
    }
    const quiet = () => { if (stream) stream.getTracks().forEach(t => t.stop()); };
    root.innerHTML = `<div class="talk"><div class="tl-t"><b class="clk" role="timer">0:00</b><span class="sm">из ${mmss(G)}</span><div class="tl-bar">${L.map(p => `<i style="flex:${p.sec}"><u></u></i>`).join('')}</div></div><div class="tl-g"><div class="tl-v"><div class="v3box"></div></div><div class="tl-p"></div></div></div>`;
    const v = new Viewer($('.v3box', root), { wheel: true }), side = $('.tl-p', root), B = $$('.tl-bar i', root), t0 = performance.now(), spent = L.map(() => 0); let i = 0, last = t0, g0 = null;
    const tick = setInterval(() => {
      if (ctx.dead || !$('.talk', root)) { clearInterval(tick); quiet(); return; }
      const t = performance.now(), j = Math.min(i, n - 1); spent[j] += (t - last) / 1000; last = t; $('.clk', root).textContent = mmss((t - t0) / 1000);
      const k = spent[j] / L[j].sec; B[j].firstChild.style.width = Math.min(100, k * 100) + '%'; B[j].classList.toggle('late', k > 1.25);
    }, 200);
    for (; i < n; i++) {
      const p = L[i], [g, w] = (p.g || '').split('@');
      if (g && g !== g0) { const old = v.bb; v.set(Viewer.resolve((window.SC && SC[g]) || { mesh: g })); if (old && g0) v.refit(old); g0 = g; }
      if (w) v.view(w, !!i); B.forEach((b, j) => b.classList.toggle('on', j === i));
      side.innerHTML = `<span class="sm">Часть ${i + 1} из ${n}, примерно ${p.sec} с</span><div class="tl-n" lang="en">${esc(p.en)}</div><p>${esc(p.t)}</p><div class="kw" lang="en">${p.k.map(k => `<span>${esc(k)}</span>`).join('')}</div><button type="button" class="tb pk">Подсказать фразы</button><ul class="log ph" hidden>${p.x.map(list).join('')}</ul><div class="nx"><button type="button" class="go">${i + 1 < n ? 'Следующая часть' : 'Закончить показ'}</button></div>`;
      $('.pk', side).onclick = e => { peek.add(i); $('.ph', side).hidden = false; e.target.hidden = true; };
      if (innerWidth <= 820) root.scrollIntoView({ block: 'start' }); await press($('.go', side)); if (ctx.dead) return;
    }
    clearInterval(tick); const total = (performance.now() - t0) / 1000;
    if (rec) { await new Promise(r => { rec.onstop = r; rec.stop(); }); url = URL.createObjectURL(new Blob(D, { type: rec.mimeType })); } quiet();
    // вопросы из зала: голос спрашивает, человек отвечает вслух и сверяется с образцом
    const Q = shuffle(a.qa || []).slice(0, 4).map(x => ({ x })), all = Q.length; let good = 0, k = 0;
    while (Q.length) {
      const q = Q.shift(), x = q.x, f = k++ % 2 ? x.s : x.m;
      root.innerHTML = `<div class="act"><div class="q1"><div class="row">${T.btnSound(f, 'Послушать вопрос')}<span class="sm">Вопрос из зала. Ответьте вслух одной или двумя фразами, потом откройте образец.</span></div><div class="big" lang="en" hidden>${esc(x.c)}</div><div class="sm tr0" hidden>${esc(x.r)}</div><div class="nx"><button type="button" class="tb txq">Текст вопроса</button><button type="button" class="go sho">Образец ответа</button></div><div class="fbk ok" hidden><b lang="en">${esc(x.a)}</b> ${T.btnSound(x.as, 'Послушать', 'sm')}<br>${esc(x.ar)}</div><div class="nx fin" hidden><button type="button" class="go ok1">Ответил(а)</button><button type="button" class="tb no1">Пока трудно</button></div></div></div>`;
      const show = () => { $('.big', root).hidden = false; $('.tr0', root).hidden = false; $('.txq', root).hidden = true; };
      T.play(f); $('.txq', root).onclick = show; await press($('.sho', root)); if (ctx.dead) return;
      show(); $('.sho', root).hidden = true; $('.fbk', root).hidden = false; $('.fin', root).hidden = false; T.play(x.as);
      const ok = await new Promise(r => { $('.ok1', root).onclick = () => r(true); $('.no1', root).onclick = () => r(false); T.keys({ Enter: () => r(true) }); });
      T.keys(null); T.stop(); if (ctx.dead) return; if (ok && !q.t) good++; if (!ok && !q.t) Q.push({ x, t: 1 });
    }
    T.put('talk:' + ctx.key, was + 1); const own = n - peek.size, pace = total < G * .6 ? 'Это коротко. Добавьте к каждой детали одну фразу: из чего она и зачем.' : total <= G * 1.25 ? 'Хороший темп: слушатели не устанут.' : 'Это долго. Говорите о каждой детали одной или двумя фразами.';
    T.finish(root, `<h2>Показ занял ${mmss(total)}</h2><p>${pace} ${own === n ? 'Все части вы провели без подсказок.' : `Без подсказок прошло ${plural(own, 'часть', 'части', 'частей')} из ${n}. Повторите показ: подсказок понадобится меньше.`}${all ? ` На вопросы ответили с первого раза: ${good} из ${all}.` : ''}</p>${url ? `<p>Ваша запись:</p><audio controls src="${url}"></audio>` : ''}${a.chk ? `<h3>Проверьте себя</h3><ul class="chkl">${a.chk.map(c => `<li><label class="chk"><input type="checkbox"><span>${md(c)}</span></label></li>`).join('')}</ul>` : ''}<h3>Фразы показа</h3>${L.map(p => `<p class="sm"><b>${esc(p.t)}</b></p><ul class="log">${p.x.map(list).join('')}</ul>`).join('')}<button type="button" class="tb" data-again>${was + 1 < 3 ? `Показать ещё раз, за ${mmss(round(G0 * K[was + 1]))}` : 'Показать ещё раз'}</button>`, ctx, { ok: own + good, n: n + all });
  };
})();
