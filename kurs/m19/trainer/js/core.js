/* Общие мелочи тренажёра: разметка, звук, память браузера. Внешних запросов нет. */
(function () {
  'use strict';
  const T = window.T = {};
  T.$ = (s, r) => (r || document).querySelector(s);
  T.$$ = (s, r) => [...(r || document).querySelectorAll(s)];
  T.esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  // короткая разметка в текстах: **жирно**, *курсив*, `клавиша`
  T.md = s => T.esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/(^|[^*])\*([^*]+)\*/g, '$1<i>$2</i>').replace(/`([^`]+)`/g, '<kbd>$1</kbd>').replace(/&lt;br&gt;/g, '<br>');
  T.html = h => { const t = document.createElement('template'); t.innerHTML = h.trim(); return t.content.firstElementChild; };
  T.shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  T.wait = ms => new Promise(r => setTimeout(r, ms));
  T.plural = (n, a, b, c) => { const m = n % 100, k = n % 10; return n + ' ' + (m > 10 && m < 20 ? c : k === 1 ? a : k > 1 && k < 5 ? b : c); };
  T.norm = s => String(s).toLowerCase().replace(/[‘’`]/g, "'").replace(/ё/g, 'е').replace(/×/g, 'x').replace(/(\d)\s*х/g, '$1x').replace(/х(?=\d)/g, 'x').replace(/⌀|ø/g, 'ø').replace(/,(?=\d)/g, '.').replace(/\s+/g, ' ').replace(/[.!?;:]+$/, '').trim();
  /* память: всё под ключом kurs:t19, чтобы не пересекаться с сайтом */
  const K = 'kurs:t19:';
  T.get = (k, d) => { try { const v = localStorage.getItem(K + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } };
  T.put = (k, v) => { try { localStorage.setItem(K + k, JSON.stringify(v)); } catch (e) { } };
  /* звук */
  let cur = null, cache = {};
  T.rate = T.get('rate', 1);
  T.stop = () => { if (cur) { cur.pause(); cur = null; } };
  T.play = (f, slow) => new Promise(res => {
    T.stop(); if (!f) return res(false);
    const a = cache[f] || (cache[f] = new Audio(T.src(f))); a.currentTime = 0; a.playbackRate = slow ? .72 : T.rate; a.preservesPitch = true; cur = a;
    document.dispatchEvent(new CustomEvent('t-play', { detail: f }));
    const done = ok => { a.onended = a.onerror = null; document.dispatchEvent(new CustomEvent('t-stop', { detail: f })); res(ok); };
    a.onended = () => done(true); a.onerror = () => done(false); a.onpause = () => { if (cur !== a) done(false); };
    const p = a.play(); if (p) p.catch(() => done(false));
  });
  T.say = async list => { for (const f of list) { if (Array.isArray(f)) { await T.play(f[0]); } else await T.play(f); await T.wait(250); } };
  /* где лежит запись: рядом в папке mp3, а в варианте одним файлом – внутри страницы */
  T.src = f => window.AU19 ? 'data:audio/mpeg;base64,' + (AU19[f] || '') : 'mp3/' + f + '.mp3';
  T.preload = list => list.forEach(f => { if (f && !cache[f]) { const a = cache[f] = new Audio(); a.preload = 'auto'; a.src = T.src(f); } });
  /* короткий сигнал «верно» и «неверно», без файлов */
  let ac = null;
  T.beep = ok => { if (T.get('mute', false)) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); const t = ac.currentTime; (ok ? [660, 880] : [220]).forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0, t + i * .08); g.gain.linearRampToValueAtTime(.07, t + i * .08 + .01); g.gain.exponentialRampToValueAtTime(.0001, t + i * .08 + .16); o.connect(g).connect(ac.destination); o.start(t + i * .08); o.stop(t + i * .08 + .18); }); } catch (e) { } };
  /* данные подгружаются обычными скриптами, поэтому тренажёр открывается и с диска */
  const got = {};
  T.load = src => window.ONE19 ? Promise.resolve() : got[src] || (got[src] = new Promise((ok, no) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => { delete got[src]; no(Error(src)); }; document.head.append(s); }));
  T.btnSound = (f, label, cls) => `<button type="button" class="snd ${cls || ''}" data-snd="${f || ''}" ${f ? '' : 'hidden'} aria-label="${T.esc(label || 'Послушать')}">${icon('sound')}</button>`;
  document.addEventListener('click', e => { const b = e.target.closest('[data-snd]'); if (b && b.dataset.snd) { e.stopPropagation(); T.play(b.dataset.snd, e.shiftKey); } }, true);
  document.addEventListener('t-play', e => T.$$('[data-snd]').forEach(b => b.classList.toggle('on', b.dataset.snd === e.detail)));
  document.addEventListener('t-stop', () => T.$$('[data-snd].on').forEach(b => b.classList.remove('on')));
  /* слова: повторение через растущие промежутки. Ячейка 0…6, срок в минутах */
  const STEP = [10, 60 * 20, 60 * 24 * 3, 60 * 24 * 7, 60 * 24 * 16, 60 * 24 * 35, 60 * 24 * 80];
  T.cards = {
    all: () => T.get('cards', {}),
    see(id) { const c = this.all(); if (!c[id]) { c[id] = { b: 0, t: Date.now() + STEP[0] * 6e4 }; T.put('cards', c); } },
    grade(id, ok) { const c = this.all(), x = c[id] || { b: 0 }; x.b = ok ? Math.min(6, x.b + 1) : Math.max(0, x.b - 2); x.t = Date.now() + STEP[x.b] * 6e4; x.n = (x.n || 0) + 1; if (!ok) x.e = (x.e || 0) + 1; c[id] = x; T.put('cards', c); },
    due(now) { const c = this.all(); now = now || Date.now(); return Object.keys(c).filter(k => c[k].t <= now).sort((a, b) => c[a].t - c[b].t); },
    next() { const t = Object.values(this.all()).map(x => x.t); return t.length ? Math.min(...t) : 0; }
  };
})();
