/* Экзамен с часами: английское задание из этапов, хранилище открыто целиком, что сделано – страница видит сама.
   Тексты этапов лежат в tasks/L25.txt, здесь правила: когда строка выполнена (ok), куда вести подсказку (to) и что показать рядом (chip).
   ok возвращает: true – сделано насовсем, 1 – пока верно (галочка живая), строка – сделано не так, почему. */
(function () {
  'use strict';
  const { $, $$, esc, md, html, shuffle, plural, norm } = T, P = T.players, mmss = T.mmss;
  const SRC = 'Projects/Desk Lamp', bn = n => n.replace(/\.[^.]+$/, ''), last = p => p.split('/').pop(), low = s => String(s).toLowerCase();
  const NAME = { asm: 'Desk Lamp.SLDASM', asmd: 'Desk Lamp.SLDDRW', base: 'Lamp Base.SLDPRT', arm: 'Lamp Arm.SLDPRT', armd: 'Lamp Arm.SLDDRW', shade: 'Shade.SLDPRT' }, STD = ['Pin 6x24.SLDPRT', 'Screw M4x12.SLDPRT'], NEW = ['Cable.SLDPRT', 'Switch.SLDPRT'], LIST = ['Pin 8x40', 'Screw M6x16', 'V-Block', 'Knob', 'Heat Sink'];
  const RU = { asm: 'сборки', asmd: 'чертежа сборки', base: 'основания', arm: 'рычага', armd: 'чертежа рычага', shade: 'плафона' };

  /* всё, что правила спрашивают у хранилища */
  class Look {
    constructor(v, me) { this.v = v; this.me = me; this.d = {}; }
    get s() { return this.v.s; } get files() { return this.v.db.files; }
    by(n) { return this.files.filter(f => f.n === n).pop(); }
    copied(n) { return this.files.filter(f => f.h[0] && f.h[0][3] === 'Copied from ' + n).pop(); }
    f(k) { return this.copied(NAME[k]); }
    n(k) { const f = this.f(k); return f ? f.n : NAME[k]; }
    get dir() { const f = this.f('asm'); return f ? f.d : ''; }
    get mv() { return this.me + '_move'; }
    get mine() { return this.files.filter(f => f.d === this.dir); }
    on(f, ...tab) { const L = this.v.sel; return !!f && L.length === 1 && L[0] === f && (!tab.length || (tab.includes(this.s.tab) && !this.s.dlg)); }
    found(L) { const R = (this.s.res || []).map(i => this.v.byId(i)).filter(Boolean).map(f => f.n); return this.s.view === 'search' && this.s.res && L.every(n => R.some(x => x === n || bn(x) === n)) && R.length; }
    tree(mv) { const d = this.s.dlg; return d && d.k === 'tree' && !!d.mv === !!mv && this.v.byId(d.top).n === (mv ? this.n('asm') : NAME.asm) ? d : null; }
    row(d, n) { return d.rows.find(r => this.v.byId(r.f).n === n); }
    cut(k, n) { const f = this.f(k), c = this.by(n); return !!(f && c && f.cust.some(r => r.f === c.id)); }
    note(f) { const h = f.h.filter(z => +z[0]).pop(); return h && h[1] === 'You' && (h[3] || '').trim().length > 2; }
  }
  const pick = (x, f, tab, name) => x.on(f) ? `tab=${name}` : `sel=${f.n}`;
  const mine = (x, k) => k.every(q => x.f(q) && x.f(q).by === 'me'), names = (x, k) => k.map(q => x.n(q)).sort().join(','), FOUR = ['arm', 'armd', 'asm', 'asmd'];
  const serial = n => /^PS-\d+\./.test(n);
  // окно Copy Tree и Move Tree: что ещё не настроено
  const treeTo = (x, mv, dest) => {
    const d = x.tree(mv), w = mv ? 'mtree' : 'ctree', nm = mv ? 'Move Tree' : 'Copy Tree', me = low(dest); if (!d) return `dlg=${nm}:${mv ? x.n('asm') : NAME.asm}`;
    if (!d.dr) return 'chk=Include drawings:1'; const s = STD.find(n => (x.row(d, n) || {}).on); if (s) return `chk=${s}:0`; const off = d.rows.find(r => !r.on && !STD.includes(x.v.byId(r.f).n)); if (off) return `chk=${x.v.byId(off.f).n}:1`;
    if (!mv && !d.nd) return 'chk=Name drawings after their models:1'; if (!mv && d.rows.some(r => r.on && !serial(r.n))) return 'apply=Rename with serial number';
    if (low(last(d.dest)) !== me) return x.v.db.dirs.some(p => low(p) === 'projects/' + me) ? 'dest=' + last(x.v.db.dirs.find(p => low(p) === 'projects/' + me)) : `newfolder=${dest}@Projects`; return `${w}=${dest}`;
  };
  const attach = (x, k, c) => x.f(k).by !== 'me' ? `co=${x.n(k)}` : `paste=${c}@${x.n(k)}`;
  const RULE = {
    /* 1. найти */
    open: { ok: x => x.s.view === 'files' && x.s.path === SRC, to: () => 'open=Desk Lamp' },
    what: { ok: x => x.on(x.by(NAME.asm), 'contains', 'bom'), to: x => pick(x, x.by(NAME.asm), 0, 'Bill of Materials') },
    both: { ok: x => { const n = x.found(['Pin 6x24', 'Shade']); return n && (n <= 8 || 'Нашлось слишком много файлов. Уточните условие: Pin OR Shade.'); }, to: () => 'search=name:Pin OR Shade' },
    loc1: { ok: (x, e) => e.s === 'browse=Pin 6x24.SLDPRT', to: x => x.found(['Pin 6x24']) ? 'browse=Pin 6x24.SLDPRT' : x.s.view !== 'search' && x.s.res ? 'dlg=Search' : 'search=name:Pin OR Shade' },
    loc2: { ok: (x, e) => e.s === 'browse=Shade.SLDPRT', to: x => x.found(['Shade']) ? 'browse=Shade.SLDPRT' : x.s.view !== 'search' && x.s.res ? 'dlg=Search' : 'search=name:Pin OR Shade' },
    /* 2. скопировать */
    tree: { ok: x => { if (x.f('asm')) { const no = Object.keys(NAME).filter(k => !x.f(k)); return no.length ? `В копии нет ${no.map(k => RU[k]).join(', ')}.` : true; } const d = x.tree(); return d && d.dr ? 1 : 0; }, to: x => treeTo(x, 0, x.me) },
    std: { ok: x => { if (x.f('asm')) return STD.some(n => x.copied(n)) ? 'В копию попали стандартные изделия, а они должны оставаться в библиотеке.' : true; const d = x.tree(); return d && STD.every(n => !(x.row(d, n) || {}).on) ? 1 : 0; }, to: x => treeTo(x, 0, x.me) },
    names: { ok: x => { const f = k => x.f(k); if (f('asm')) return !['asm', 'base', 'arm', 'shade'].every(k => f(k) && serial(f(k).n)) ? 'У файлов копии остались старые имена.' : f('armd') && bn(f('armd').n) === bn(f('arm').n) && f('asmd') && bn(f('asmd').n) === bn(f('asm').n) ? true : 'Чертёж рычага называется не так, как сам рычаг.'; const d = x.tree(); return d && d.nd && d.rows.filter(r => r.on).every(r => serial(r.n)) ? 1 : 0; }, to: x => treeTo(x, 0, x.me) },
    folder: { chip: x => x.me, ok: x => { const me = 'projects/' + low(x.me); if (x.f('asm')) return low(x.dir) === me || (x.d.folder ? true : `Копия лежит в папке ${last(x.dir)}, а нужна ${x.me}.`); const d = x.tree(); return d && low(d.dest) === me ? 1 : 0; }, to: x => treeTo(x, 0, x.me) },
    copy: { ok: x => !!x.f('asm'), to: x => treeTo(x, 0, x.me) },
    links: { ok: x => x.on(x.f('asm'), 'contains'), to: x => x.f('asm') ? pick(x, x.f('asm'), 0, 'Contains') : treeTo(x, 0, x.me) },
    /* 3. свои ссылки */
    r1: { ok: x => x.cut('arm', 'Arm Cut.DXF'), to: x => attach(x, 'arm', 'Arm Cut.DXF') },
    r2: { ok: x => x.cut('base', 'Base Cut.DXF'), to: x => attach(x, 'base', 'Base Cut.DXF') },
    r3: { ok: x => x.d.r2 && x.on(x.f('base'), 'contains'), to: x => x.d.r2 ? pick(x, x.f('base'), 0, 'Contains') : attach(x, 'base', 'Base Cut.DXF') },
    r4: { ok: x => x.d.r2 && !x.cut('base', 'Base Cut.DXF'), to: x => x.f('base').by !== 'me' ? `co=${x.n('base')}` : `unref=Base Cut.DXF@${x.n('base')}` },
    r5: { ok: x => x.d.r1 && x.d.r4 && ['arm', 'base'].every(k => !x.f(k).by && x.f(k).v > 1), to: x => `ci=${['arm', 'base'].filter(k => x.f(k).by === 'me').map(k => x.n(k)).sort().join(',')}+com`, soft: x => ['arm', 'base'].some(k => x.note(x.f(k))) },
    /* 4. перенести */
    m1: { chip: x => x.mv, ok: x => { const L = Object.keys(NAME).map(k => x.f(k)), at = 'projects/' + low(x.mv); if (L.every(f => low(f.d) === at)) return true; if (L.some(f => low(f.d) === at)) return 'Переехали не все файлы: часть осталась в старой папке.'; const d = x.tree(1); return d && d.dr && low(d.dest) === at ? 1 : 0; }, to: x => treeTo(x, 1, x.mv) },
    m2: { ok: x => { const L = STD.map(n => x.by(n)); if (L.some(f => !/^Library/.test(f.d))) return 'Стандартные изделия уехали из библиотеки, и другие проекты их не найдут.'; if (x.d.m1 || low(x.dir) === 'projects/' + low(x.mv)) return true; const d = x.tree(1); return d && STD.every(n => !(x.row(d, n) || {}).on) ? 1 : 0; }, to: x => treeTo(x, 1, x.mv) },
    m3: { ok: x => low(x.dir) === 'projects/' + low(x.mv) && x.on(x.f('asm'), 'contains'), to: x => pick(x, x.f('asm'), 0, 'Contains') },
    /* 5. новые файлы */
    n1: { ok: x => { const n = x.found(NEW); return n && (n === 2 || 'Нашлись и чужие файлы. Оставьте только то, что взяли вы: Checked out by, You.'); }, to: () => 'search=out:out;by:You' },
    n2: { ok: x => x.s.favs.some(f => f.q.out === 'out' || f.q.by === 'You') || (x.s.favs.length ? 'В избранном лежит другой поиск. Сначала найдите новые файлы, потом нажмите Add to Favorites.' : 0), to: x => x.s.view !== 'search' ? 'dlg=Search' : x.s.q.by === 'You' && x.s.q.out === 'out' ? 'fav=New files' : 'search=out:out;by:You' },
    n3: { ok: x => NEW.every(n => { const f = x.by(n); return !f.priv && !f.by; }), to: () => `ci=${NEW.join(',')}+com`, soft: x => NEW.some(n => x.note(x.by(n))) },
    n4: { ok: (x, e) => x.d.n3 && /^run=/.test(e.s) && (!(x.s.res || []).length || 'В списке ещё есть файлы, которые вы не вернули.'), to: x => 'run=' + (x.s.favs.find(f => f.q.out === 'out' || f.q.by === 'You') || { n: '' }).n },
    /* 6. что затронет изменение */
    a1: { ok: x => x.on(x.f('arm'), 'where'), to: x => pick(x, x.f('arm'), 0, 'Where Used') },
    /* 7. изменить */
    e1: { ok: x => mine(x, FOUR), to: x => `co=${names(x, FOUR)}` },
    e2: { ok: x => x.f('arm').mesh === 'pd_larm200', to: x => `edit=${x.n('arm')}` },
    e3: { ok: x => x.f('asm').pic === 'ld.200', to: x => `edit=${x.n('asm')}` },
    e4: { ok: x => x.f('armd').svg === 'larm200' && x.f('asmd').svg === 'lamp200', to: x => `edit=${x.n(x.f('armd').svg === 'larm200' ? 'asmd' : 'armd')}` },
    e5: { chip: () => 'Lamp arm, 200 mm', ok: x => { const f = x.f('arm'); return /arm\W+200/i.test(f.card.desc) && !f.un; }, to: x => { const f = x.f('arm'); return f.by !== 'me' ? `co=${f.n}` : !x.on(f) ? `sel=${f.n}` : /arm\W+200/i.test(f.card.desc) ? `card=${f.n}` : 'fld=Description:Lamp arm, 200 mm'; } },
    e6: { ok: x => { const L = FOUR.map(k => x.f(k)); return x.d.e2 && x.d.e3 && x.d.e4 && x.d.e5 && L.every(f => !f.by && !f.mod); }, to: x => `ci=${FOUR.filter(k => x.f(k).by === 'me').map(k => x.n(k)).sort().join(',')}+com`, soft: x => FOUR.some(k => x.note(x.f(k))) },
    /* 8. версии */
    h1: { ok: x => { const d = x.s.dlg; return !!d && d.k === 'hist' && d.f === x.f('shade').id; }, to: x => `dlg=History:${x.n('shade')}` },
    h2: { ok: (x, e) => e.s === `view=${x.n('shade')}@1`, to: x => `view=${x.n('shade')}@1` },
    h3: { ok: (x, e) => e.s === `save=${x.n('shade')}@1`, to: x => `save=${x.n('shade')}@1` },
    h4: { ok: (x, e) => e.s === `getv=${x.n('shade')}@1`, to: x => `getv=${x.n('shade')}@1` },
    h5: { ok: (x, e) => e.s === `roll=${x.n('shade')}@1`, to: x => `roll=${x.n('shade')}@1` },
    /* 9. согласовать */
    w1: { ok: x => x.mine.every(f => f.st === 'Waiting for Approval'), to: x => { const L = x.mine.filter(f => f.st === 'Under Editing'), b = L.filter(f => f.by === 'me'); return b.length ? `ci=${b.map(f => f.n).sort().join(',')}` : `state=Submit for Approval@${L.map(f => f.n).sort().join(',')}`; } },
    w2: { ok: x => { const d = x.s.dlg; return !!d && d.k === 'hist' && d.f === x.by('Switch.SLDPRT').id; }, to: () => 'dlg=History:Switch.SLDPRT' },
    w3: { ok: x => { const f = x.by('Switch.SLDPRT'); return /^\s*abs\b/i.test(f.card.mat) && !f.by && f.v > 1; }, to: x => { const f = x.by('Switch.SLDPRT'), ok = /^\s*abs\b/i.test(f.card.mat); return f.by !== 'me' ? 'co=Switch.SLDPRT' : !ok ? (x.on(f) ? 'fld=Material:ABS' : 'sel=Switch.SLDPRT') : f.un ? 'card=Switch.SLDPRT' : 'ci=Switch.SLDPRT+com'; } },
    w4: { ok: x => x.d.w3 && x.by('Switch.SLDPRT').st === 'Waiting for Approval', to: () => 'state=Submit for Approval@Switch.SLDPRT' },
    /* 10. список */
    l1: { chip: () => LIST, ok: x => { const n = x.found(LIST); return n && (n <= 7 || `Нашлось файлов: ${n}. Это больше, чем в списке: уточните условие.`); }, to: () => 'search=name:"Pin 8x40" OR "Screw M6x16" OR V-Block OR Knob OR "Heat Sink"' }
  };
  /* что случается в начале этапа: файлы от коллег, чужая ошибка. Номер – с нуля */
  const file = (x, d, n, card, o) => x.files.push({ id: x.v.db.id++, d, n, card: { num: '', desc: '', mat: '', drawn: 'Mark', proj: last(d), ...card }, h: [], refs: [], cust: [], by: '', mod: 0, rev: '-', v: 0, l: 0, st: 'Under Editing', ...o });
  const START = {
    2: x => { const h = [[1, 'Mark', x.v.now(), 'Laser cutting files']]; file(x, x.dir, 'Arm Cut.DXF', { desc: 'Laser cutting file, arm' }, { h: h.map(z => z.slice()), v: 1, svg: 'dxfarm' }); file(x, x.dir, 'Base Cut.DXF', { desc: 'Laser cutting file, base' }, { h, v: 1, svg: 'dxfbase' }); x.s.path = x.dir; x.s.view = 'files'; },
    4: x => { NEW.forEach(n => file(x, x.dir, n, { desc: bn(n), drawn: 'You' }, { by: 'me', priv: 1, l: 1, st: 'Private State' })); },
    7: x => { const f = x.f('shade'), m = f.mesh; f.v++; f.vm = { ...(f.vm || {}), 1: m, [f.v]: 'pd_shade2' }; f.mesh = 'pd_shade2'; f.h.push([f.v, 'Mark', x.v.now(), 'Made the shade wider']); }
  };
  const say2 = (f, st, who, x, com) => { f.st = st; if (st === 'Approved') f.rev = x.v.nextRev(f); f.h.push([st, who, x.v.now(), com]); };

  /* окно SOLIDWORKS для четырёх файлов этапа 7. t – куда нажать дальше */
  const SW = {
    arm: { set: f => ({ doc: 'part', title: bn(f.n), tab: 'features', left: 'tree', tree: 'Boss-Extrude1;Cut-Extrude1', mat: '1060 Alloy', gfx: 'lg.180', view: 'iso', status: bn(f.n), mode: 'Editing Part' }), t: w => w.b ? 'q.save' : w.v ? 'q.rebuild' : w.m ? 'num=200' : w.d ? 'dbl:dim:dL' : 'dbl:tn:Boss-Extrude1' },
    asm: { set: (f, x) => ({ doc: 'asm', title: bn(f.n), tab: 'assembly', left: 'tree', tree: `(f) ${bn(x.n('base'))}<1>;${bn(x.n('arm'))}<1>;${bn(x.n('shade'))}<1>;Pin 6x24<1>;Pin 6x24<2>;Mates>Concentric1>Concentric2>Angle1>Angle2`, mat: '', gfx: 'ld.180', view: 'iso', status: 'Fully Defined', mode: 'Editing Assembly', dlg: 'ask|SOLIDWORKS|The models in this assembly have changed. Do you want to rebuild the assembly now?' }), t: w => w.b ? 'q.save' : w.q ? 'nd.yes' : 'q.rebuild' },
    armd: { set: f => ({ doc: 'drw', title: bn(f.n) + ' - Sheet1', tab: 'annot', left: 'tree', tree: 'Sheet1>Drawing View1>Drawing View2>Drawing View3', mat: '', gfx: 'cl.200', view: 'front', status: bn(f.n) + ' - Sheet1', mode: 'Editing Sheet1' }), dim: 'DL', t: w => w.b ? 'q.save' : 'dim:DL' },
    asmd: { set: f => ({ doc: 'drw', title: bn(f.n) + ' - Sheet1', tab: 'annot', left: 'tree', tree: 'Sheet1>Drawing View1>Drawing View2', mat: '', gfx: 'ca.200', view: 'front', status: bn(f.n) + ' - Sheet1', mode: 'Editing Sheet1' }), dim: 'DH', t: w => w.b ? 'q.save' : 'dim:DH' }
  };

  P.exam = async function (root, a, ctx) {
    await Promise.all((a.need || []).map(m => T.load('data/' + m + '.js'))); if (ctx.dead) return;
    const S = a.sg, N = S.length, KEY = 'exam:' + ctx.key, G = a.goal || 3600, old = T.get(KEY, null); let me = T.get('exam:me', ''), strict = false, i = 0, spent = 0, rep = S.map(() => ({ t: 0, h: 0, r: 0, w: 0 })), snap = null;
    const okName = s => /^[A-Za-z][A-Za-z' -]{0,22}[A-Za-z]$/.test(s.trim());
    /* ---- первый экран */
    root.innerHTML = `<div class="act st0 ex0">${a.i ? `<p class="lead1">${md(a.i)}</p>` : ''}${a.br ? `<div class="exb"><div class="exb-h"><b lang="en">The assignment</b><button type="button" class="tb sm" data-tr>Перевод</button></div>${a.br.map(b => `<p>${T.btnSound(b.s, 'Послушать', 'sm')}<span lang="en">${esc(b.c)}<span class="r" lang="ru" hidden>${esc(b.r)}</span></span></p>`).join('')}</div>` : ''}<label class="exn"><b>Ваша фамилия латинскими буквами</b><input autocomplete="off" autocapitalize="words" spellcheck="false" maxlength="24" value="${esc(me.replace(/_/g, ' '))}" placeholder="Ivanova"><span class="sm">Так будет называться папка вашего проекта. Фамилия остаётся в этом браузере.</span></label>${old ? `<div class="exc"><p>Вы остановились на этапе ${old.i + 1} из ${N}. Прошло ${mmss(old.spent)}.</p><button type="button" class="go" data-go="2">Продолжить</button></div>` : ''}<div class="lv3s ex2" role="group" aria-label="Как проходить"><button type="button" data-go="0" class="${T.get(KEY + ':ok', 0) ? '' : 'rec1'}"><b>Репетиция</b><span>Перевод виден, подсказки свободны, часы идут без ограничения.</span>${T.get(KEY + ':ok', 0) ? '' : '<i>начните здесь</i>'}</button><button type="button" data-go="1" class="${T.get(KEY + ':ok', 0) ? 'rec1' : ''}"><b>Экзамен</b><span>Только английский текст и ${Math.round(G / 60)} минут. Перевод и подсказки попадут в отчёт.</span></button></div><p class="sm bad1" role="status"></p></div>`;
    const inp = $('.exn input', root), tb = $('[data-tr]', root); if (tb) tb.onclick = () => $$('.exb .r', root).forEach(r => { r.hidden = !r.hidden; }); const how = await new Promise(r => { root.onclick = e => { const b = e.target.closest('[data-go]'); if (!b) return; if (b.dataset.go !== '2' && !okName(inp.value)) { $('.bad1', root).textContent = 'Введите фамилию латинскими буквами, например Ivanova. Таблица «Имя и фамилия латиницей» есть в уроке 14.3.'; inp.focus(); return; } r(+b.dataset.go); }; }); root.onclick = null; if (ctx.dead) return;
    if (how === 2) { ({ me, strict, i, spent, rep, snap } = old); } else { me = inp.value.trim().replace(/\s+/g, '_'); strict = !!how; T.put('exam:me', me); T.put(KEY, null); }
    /* ---- рабочий экран */
    root.innerHTML = '<div class="simbox"></div>'; const sb = $('.simbox', root), cmd = html(`<div class="tcmd exm"><div class="ex-h"><span class="ex-n"></span><b class="ex-t" lang="en"></b><span class="ex-c"><b class="clk" role="timer"></b><button type="button" class="tb sm ps">Пауза</button></span></div><div class="tl-bar">${S.map(() => '<i><u></u></i>').join('')}</div><p class="ex-d" hidden></p><ol class="ex-l"></ol><div class="ex-f"><div class="fb" role="status"></div><div class="bs"></div></div></div>`); sb.append(cmd);
    /* на телефоне список требований едет вместе с экраном: узкая полоска открывает его поверх окна */
    const bar = html('<div class="exbar"><button type="button" class="tb sm" aria-expanded="false"></button><b class="clk"></b></div>'), pan = html('<div class="expn" hidden></div>'), ol = $('.ex-l', cmd); sb.append(bar); bar.append(pan); T.under(sb, bar);
    const list = on => { $('button', bar).setAttribute('aria-expanded', on); pan.hidden = !on; if (on) pan.append(ol); else if (!cmd.contains(ol)) $('.ex-f', cmd).before(ol); }; $('button', bar).onclick = () => list(pan.hidden);
    const stage = new T.Stage(sb, ev => act(ev)); T.stage = stage; stage.set({ ...(a.set || {}), labels: 1 }); const x = new Look(stage.vx, me);
    let done = x.d, live = {}, warn = {}, open = new Set(), tr = !strict, help = null, w = null, busy = false, pause = false, t1 = performance.now(), saved = 0, over = false, turn = 0, was = '';
    const L = () => S[i].x, shown = r => !r.a || r.a.split(' ').every(k => done[k] || (k === 'anna' ? x.anna > 1 : k === 'approved' ? x.appr : 0)), left = () => L().filter(r => shown(r) && !done[r.id]), fb = $('.fb', cmd), bs = $('.bs', cmd);
    let tt = 0; const toast = html('<button type="button" class="toast" aria-label="К требованиям этапа" hidden></button>'); cmd.append(toast); toast.onclick = () => { toast.hidden = true; cmd.scrollIntoView({ block: 'start' }); };
    const say = (c, h) => { fb.className = 'fb ' + c; fb.innerHTML = h; const y = fb.getBoundingClientRect(); clearTimeout(tt); toast.hidden = y.bottom > 90 && y.top < innerHeight; if (!toast.hidden) { toast.className = 'toast ' + c; toast.innerHTML = h; tt = setTimeout(() => { toast.hidden = true; }, 2200 + h.length * 45); } }, fill = s => esc(s).replace(/\{(\w+)\}/g, (m, k) => `<b lang="en">${esc(k === 'me' ? me : k === 'move' ? x.mv : bn(x.n(k)))}</b>`);
    const tick = setInterval(() => {
      if (ctx.dead || !root.contains(cmd)) { clearInterval(tick); return; } const t = performance.now(), d = (t - t1) / 1000; t1 = t; if (pause || over) return; spent += d; rep[i].t += d; const c = $('.clk', cmd), z = G - spent;
      c.textContent = strict ? (z >= 0 ? mmss(Math.ceil(z)) : '+' + mmss(-z)) : mmss(spent); c.classList.toggle('late', strict && z < 0); $('.clk', bar).textContent = c.textContent; if (strict && z < 0 && !rep.late) { rep.late = 1; say('info', 'Час прошёл. Доделайте до конца: отчёт покажет, где ушло время.'); }
      const B = $$('.tl-bar i', cmd); B.forEach((b, j) => { b.classList.toggle('on', j === i); b.firstChild.style.width = Math.min(100, rep[j].t / (S[j].m * 60) * 100) + '%'; b.classList.toggle('late', rep[j].t > S[j].m * 75); }); if (spent - saved > 8) { saved = spent; keep(); }
    }, 250);
    const keep = () => T.put(KEY, { me, strict, i, spent, rep, snap });
    const chips = r => { const c = RULE[r.id] && RULE[r.id].chip; return c ? [].concat(c(x)).map(z => `<code lang="en">${esc(z)}</code>`).join('') : ''; };
    function draw() {
      const st = S[i]; $('.ex-n', cmd).textContent = `Этап ${i + 1} из ${N}`; $('.ex-t', cmd).innerHTML = `${esc(st.en)}${tr ? `<span class="r" lang="ru">${esc(st.t)}</span>` : ''}`; const D = $('.ex-d', cmd); D.hidden = !st.d; if (st.d) D.innerHTML = `${T.btnSound(st.d.s, 'Послушать', 'sm')}<span lang="en">${esc(st.d.c)}${tr ? `<span class="r" lang="ru">${esc(st.d.r)}</span>` : ''}</span>`;
      ol.innerHTML = L().filter(shown).map(r => { const v = done[r.id] ? 'ok' : warn[r.id] ? 'wr' : live[r.id] ? 'lv' : ''; return `<li class="${v}" data-r="${r.id}"><span class="tk1" aria-label="${v === 'ok' ? 'сделано' : 'не сделано'}">${v === 'ok' || v === 'lv' ? icon('ok') : ''}</span><span class="e" lang="en">${esc(r.c)} ${chips(r)}${tr || open.has(r.id) ? `<span class="r" lang="ru">${esc(r.r)}</span>` : ''}${warn[r.id] ? `<span class="wx" lang="ru">${esc(warn[r.id])} Нажмите «Начать этап заново».</span>` : ''}${r.q && !done[r.id] ? `<span class="ch">${r.q.map((q, j) => `<button type="button" lang="en" data-q="${r.id}:${j}" ${(r.no || []).includes(j) ? 'class="wrong" disabled' : ''}>${esc(q.replace(/^\*/, ''))}</button>`).join('')}</span>` : ''}${r.q && done[r.id] ? `<span class="an" lang="en">${esc(r.q.find(q => q[0] === '*').slice(1))}</span>${r.n ? `<span class="r" lang="ru">${fill(r.n)}</span>` : ''}` : ''}</span>${T.btnSound(r.s, 'Послушать', 'sm')}</li>`; }).join('');
      const all = !left().length && L().every(r => done[r.id]); $('button', bar).innerHTML = `Требования: ${L().filter(r => done[r.id]).length} из ${L().length}`; if (all) list(false); bs.innerHTML = all ? `<button type="button" class="go">${i + 1 < N ? 'Следующий этап' : 'Сдать работу'}</button>` : `<button type="button" data-b="hint">Подсказка</button>${tr ? '' : '<button type="button" data-b="tr">Перевод</button>'}${w ? '<button type="button" data-b="vault">Вернуться в хранилище</button>' : ''}<button type="button" data-b="redo">Начать этап заново</button>`;
      if (all) { T.keys({ Enter: next }); $('.go', bs).onclick = next; } else T.keys(null);
    }
    bs.onclick = e => {
      const b = e.target.closest('[data-b]'); if (!b || pause) return; const k = b.dataset.b;
      if (k === 'tr') { rep[i].r++; tr = true; draw(); tr = false; b.remove(); L().forEach(r => open.add(r.id)); draw(); } if (k === 'vault') { back(); say('info', 'Файл закрыт без сохранения.'); }
      if (k === 'hint') { rep[i].h++; const r = left()[0]; help = r ? r.id : null; hint(true); } if (k === 'redo') { rep[i].w++; restore(); say('info', 'Хранилище вернулось к началу этапа.'); }
    };
    ol.onclick = e => { const q = e.target.closest('[data-q]'); if (q && !pause) answer(...q.dataset.q.split(':')); };
    const answer = (id, j) => { const r = L().find(z => z.id === id), ok = r.q[j][0] === '*'; T.beep(ok); if (ok) { done[id] = 1; say('ok', 'Верно.'); done1(); } else { (r.no = r.no || []).push(+j); rep[i].w++; say('no', `Нет. ${r.n && r.no.length > 1 ? fill(r.n) : 'Посмотрите в хранилище ещё раз.'}`); } draw(); };
    $('.ps', cmd).onclick = () => { pause = !pause; $('.ps', cmd).textContent = pause ? 'Продолжить' : 'Пауза'; cmd.classList.toggle('pz', pause); stage.box.classList.toggle('pz1', pause); if (pause) say('info', 'Пауза: часы стоят.'); else { fb.className = 'fb'; fb.innerHTML = ''; } };
    /* ---- подсказка: что делать словами и куда нажать стрелкой */
    const goal = () => { if (w) return SW[w.k].t(w); const r = left().find(z => !z.q); if (!r) return ''; const q = L().find(z => z.id === help && !done[z.id] && !z.q) || r; return 'pdm:' + RULE[q.id].to(x); };
    function hint(loud) {
      const q = help && L().find(r => r.id === help && !done[r.id]); if (!q) { help = null; return; } if (q.q) { if (loud) say('info', 'Это вопрос: ответ виден в хранилище. ' + (q.n ? fill(q.n) : '')); help = null; return; }
      const t = goal(), f = t && stage.hint(t, true), v = f && f.v && typeof f.v === 'string' ? f.v : t.startsWith('num=') ? t.slice(4) : '', act1 = !f || (!f.el && !f.v && !f.ring) ? '' : t.startsWith('num=') || f.act === 'type' ? `Введите <b lang="en">${esc(v)}</b> и нажмите Enter.` : f.act === 'select' ? `Выберите в списке <b lang="en">${esc(v)}</b>.` : f.act === 'rc' ? 'Нажмите подсвеченное место правой кнопкой. На телефоне нажмите и подержите.' : f.act === 'dbl' || t.startsWith('dbl:') ? 'Нажмите подсвеченное место два раза подряд.' : 'Нажмите подсвеченное место.';
      say('info', `${q.n ? `${fill(q.n)} ` : ''}${act1 ? `<br><b>Сейчас:</b> ${act1}` : ''}`);
    }
    /* ---- окно SOLIDWORKS */
    const back = () => { w = null; stage.hint('', false); stage.set({ doc: 'pdm', dlg: null }); stage.vx.pk = ''; stage.vx.render(); draw(); };
    function edit(n) {
      const k = Object.keys(SW).find(q => x.n(q) === n && x.f(q)), f = k && x.f(k); if (i !== 6 || !k) return say('info', 'Сейчас открывать файл в SOLIDWORKS не нужно: на этом этапе хватает хранилища.');
      if (f.by !== 'me') return say('no', 'Файл открылся бы только для чтения. Сначала возьмите его в работу: Check Out.'); const armOk = x.f('arm').mesh === 'pd_larm200', asmOk = x.f('asm').pic === 'ld.200';
      if ({ arm: armOk, asm: asmOk, armd: f.svg === 'larm200', asmd: f.svg === 'lamp200' }[k]) return say('info', 'Этот файл вы уже обновили.'); if (k !== 'arm' && !armOk) return say('info', 'Сначала измените рычаг: остальные файлы берут размер из него.'); if (k === 'asmd' && !asmOk) return say('info', 'Сначала перестройте сборку: чертёж показывает её.');
      w = { k, f }; if (k === 'asm') w.q = 1; const p = SW[k].set(f, x); if (SW[k].dim) SC[k === 'armd' ? '_fal200' : '_gal200'].texts.forEach(z => { if (z.t === '#NUM' || z.num) { z.num = 1; z.t = f.card.num || bn(f.n); } });
      stage.set({ dlg: null, pm: null, cc: null, sel: '', ctx: null, labels: 1, ...p }); draw(); say('info', 'Файл открыт в SOLIDWORKS. После сохранения вы вернётесь в хранилище.');
    }
    function store() { const f = w.f, k = w.k; if (k === 'arm') { f.vm = f.vm || { 1: f.mesh }; f.mesh = 'pd_larm200'; } else { f.vp = f.vp || { 1: f.pic || f.svg }; if (k === 'asm') f.pic = 'ld.200'; else f.svg = k === 'armd' ? 'larm200' : 'lamp200'; } f.mod = 1; back(); say('ok', 'Файл сохранён на вашем компьютере. В хранилище он вернётся после Check In.'); check({ s: 'saved=' + f.n }); }
    function window1(ev) {
      const is = t => T.simMatch({ to: [t] }, ev), k = w.k; if (is('q.close')) { back(); return; } if (ev.kind === 'move' || ev.kind === 'fly' || ev.kind === 'ink') return;
      if (k === 'arm') {
        if (is('dbl:tn:Boss-Extrude1') || (ev.kind === 'dbl' && ev.t === 'face')) { if (!w.d) { w.d = 1; stage.set({ gfx: 'lg.180d', sel: 'tn:Boss-Extrude1' }); } } else if (is('dbl:dim:dL')) { if (!w.v) { w.m = 1; stage.set({ dlg: 'modify|D1@Sketch1' }); } } else if (ev.kind === 'dbl' && ev.t === 'dim') say('no', 'Это другой размер. Длина рычага – 180.');
        else if (ev.kind === 'num') { if (T.sameSize(ev.v, ['200'])) { w.v = 1; w.m = 0; stage.set({ dlg: null, gfx: 'lg.180e' }); say('info', 'Число новое, а деталь ещё старая: её нужно перестроить.'); } else say('no', `Вы ввели ${esc(ev.v)}, а в задании 200 миллиметров.`); }
        else if (is('pm.cancel')) { w.m = 0; stage.set({ dlg: null }); } else if (is('q.rebuild') || is('key:Ctrl+B')) { if (w.v && !w.b) { w.b = 1; stage.set({ gfx: 'lg.200d' }); say('ok', 'Рычаг стал длиннее. Осталось сохранить файл.'); } else if (!w.v) say('info', 'Перестраивать пока нечего: размер ещё старый.'); }
        else if (is('q.save')) { if (w.b) return store(); say('no', w.v ? 'Сначала перестройте деталь: Rebuild.' : 'Сохранять пока нечего: длина ещё 180.'); } else return;
      } else if (k === 'asm') {
        if (is('nd.yes') || (is('q.rebuild') && !w.b)) { w.q = 0; w.b = 1; stage.set({ dlg: null, gfx: 'ld.200' }); say('ok', 'Сборка перестроена: рычаг стал длиннее. Сохраните её.'); } else if (is('nd.no')) { w.q = 0; stage.set({ dlg: null }); say('info', 'Сборка пока со старым рычагом. Нажмите Rebuild.'); } else if (is('q.save')) { if (w.b) return store(); say('no', 'Сначала перестройте сборку.'); } else return;
      } else if (is('dim:' + SW[k].dim)) { w.b = 1; stage.v.mark(SW[k].dim, 'sel'); say('ok', `Да, раньше здесь было ${k === 'armd' ? '180' : '196.9'}. Чертёж обновился сам, сохраните его.`); } else if (ev.kind === 'click' && ev.t === 'dim') say('no', 'Этот размер не изменился. Найдите тот, который стал больше.'); else if (is('q.save')) { if (w.b) return store(); say('no', 'Сначала найдите на чертеже размер, который изменился, и нажмите на него.'); } else return;
      if (help) hint(); turn++;
    }
    /* ---- события */
    function act(ev) {
      if (ctx.dead || pause || over) return; if (ev.kind !== 'pdm') { if (w) window1(ev); return; }
      if (ev.info) { T.beep(false); say('info', esc(ev.info)); return; } if (/^edit=/.test(ev.s)) { edit(ev.s.slice(5)); if (w && help) hint(); return; }
      if (/^state=Passed Approval@/.test(ev.s) || (/^state=Editing Required@/.test(ev.s) && x.anna !== 0)) { stage.vx.back(); T.beep(false); say('no', 'Автор не согласует собственные файлы. Их проверяет Анна, подождите её ответа.'); return; }
      if (/^ctree=/.test(ev.s)) x.files.forEach(f => { if (f.h.length === 1 && /^Copied from/.test(f.h[0][3]) && !f.vm && !f.vp) { if (f.mesh) f.vm = { 1: f.mesh }; else if (f.pic || f.svg) f.vp = { 1: f.pic || f.svg }; } });
      if (!/^(sel|tab|open|menu|sub)=/.test(ev.s) && (fb.classList.contains('no') || (!help && fb.classList.contains('info')))) { fb.className = 'fb'; fb.innerHTML = ''; } check(ev); if (help) setTimeout(() => { if (!ctx.dead && help) hint(); }, 60);
    }
    function check(ev) {
      let hit = 0; live = {}; warn = {}; const wrong = [];
      L().forEach(r => { const q = RULE[r.id]; if (!q || done[r.id] || !shown(r)) return; const v = q.ok(x, ev); if (v === true) { done[r.id] = 1; hit++; if (q.soft && !q.soft(x)) { rep[i].w++; wrong.push('Сделано, но без пояснения: через месяц никто не вспомнит, что менялось.'); } } else if (typeof v === 'string') warn[r.id] = v; else if (v) live[r.id] = 1; });
      Object.keys(warn).forEach(k => { if (!x['w_' + k]) { x['w_' + k] = 1; rep[i].w++; } }); if (hit) { T.beep(true); say(wrong.length ? 'info' : 'ok', wrong[0] || (hit > 1 ? 'Сделано сразу несколько пунктов.' : 'Сделано.')); if (help && done[help]) { help = null; stage.hint('', false); } done1(); } draw();
    }
    function done1() { // ответы Анны на этапе согласования
      if (i === 8 && done.w1 && !x.anna) { x.anna = 1; const n = i; setTimeout(() => { if (ctx.dead || over || i !== n) return; say2(x.by('Switch.SLDPRT'), 'Under Editing', 'Anna', x, 'The material is missing. Please add it: ABS.'); stage.vx.pk = ''; stage.vx.render(); x.anna = 2; say('info', 'Анна ответила: один файл вернулся.'); draw(); }, window.__fast ? 60 : 1500); }
      if (i === 8 && done.w4 && !x.appr) { const n = i; setTimeout(() => { if (ctx.dead || over || i !== n) return; x.mine.forEach(f => { if (f.st === 'Waiting for Approval') say2(f, 'Approved', 'Anna', x, 'Approved, no remarks'); }); stage.vx.pk = ''; stage.vx.render(); x.appr = 1; say('ok', 'Анна согласовала все файлы.'); draw(); }, window.__fast ? 60 : 1500); }
      if (L().every(r => done[r.id])) { say('ok', i + 1 < N ? 'Этап готов.' : 'Все этапы готовы.'); if (innerWidth <= 820) { stage.hint('', false); if (x.s.dlg) { x.s.dlg = null; stage.vx.render(); } const n = i; setTimeout(() => { if (!ctx.dead && !over && i === n) cmd.scrollIntoView({ block: 'start', behavior: 'smooth' }); }, 900); } }
    }
    /* ---- этапы */
    const restore = () => { const [db, s] = JSON.parse(snap); stage.vx.db = db; stage.vx.s = s; stage.vx.prev = null; x.d = done = {}; x.anna = i > 8 ? 2 : 0; x.appr = 0; Object.keys(x).filter(k => k.startsWith('w_')).forEach(k => delete x[k]); live = {}; warn = {}; open = new Set(); help = null; L().forEach(r => { delete r.no; }); if (w) back(); stage.hint('', false); stage.vx.pk = ''; stage.vx.render(); draw(); };
    const enter = fresh => { if (fresh) { x.d = done = {}; if (START[i]) START[i](x); snap = JSON.stringify([stage.vx.db, { ...stage.vx.s, dlg: null, menu: null, ctx: null, sub: null }]); } L().forEach(r => { if (r.q) r.q = shuffle(r.q); }); restore(); keep(); fb.className = 'fb'; fb.innerHTML = ''; toast.hidden = true; list(false); if (cmd.getBoundingClientRect().top < 60) cmd.scrollIntoView({ block: 'start' }); };
    function next() { T.keys(null); if (i + 1 >= N) return end(); i++; enter(true); }
    function end() {
      over = true; clearInterval(tick); T.put(KEY, null); T.put(KEY + ':ok', T.get(KEY + ':ok', 0) + 1); T.keys(null); const lines = S.reduce((n, s) => n + s.x.length, 0), bad = rep.reduce((n, r, j) => n + Math.min(S[j].x.length, r.h + r.w + (strict ? r.r : 0)), 0), in1 = spent <= G, weak = S.map((s, j) => ({ s, r: rep[j] })).filter(({ s, r }) => r.h > 1 || r.w > 1 || r.t > s.m * 90);
      const head = strict ? (in1 ? `Экзамен сдан за ${mmss(spent)}` : `Задание выполнено за ${mmss(spent)}`) : `Репетиция пройдена за ${mmss(spent)}`;
      T.finish(root, `<h2>${head}</h2><p>${strict ? (in1 ? `Вы уложились в ${Math.round(G / 60)} минут${bad ? '' : ' без подсказок и ошибок'}.` : `Это на ${mmss(spent - G)} дольше часа. Таблица покажет, где ушло время.`) : 'Теперь попробуйте экзамен: тот же порядок, но текст только английский и часы на 60 минут.'}</p><div class="tw"><table class="exr"><thead><tr><th>Этап</th><th>Время</th><th>План</th><th>Подсказки</th><th>Ошибки</th></tr></thead><tbody>${S.map((s, j) => `<tr class="${rep[j].t > s.m * 60 ? 'late' : ''}"><td><b>${j + 1}. ${esc(s.t)}</b><span lang="en">${esc(s.en)}</span></td><td>${mmss(rep[j].t)}</td><td>${s.m}:00</td><td>${rep[j].h || '–'}</td><td>${rep[j].w || '–'}</td></tr>`).join('')}</tbody></table></div>${weak.length ? `<h3>Что повторить</h3><ul class="chkl">${weak.map(({ s }) => `<li>${esc(s.t)}: ${s.l.map(n => `<a href="#${n.split('.')[1]}">урок ${n}</a>`).join(', ')}</li>`).join('')}</ul>` : ''}${a.tell ? `<h3>Сдайте работу</h3><p class="sm">Скажите по-английски, что вы сделали: посмотрите на русскую строку, произнесите её вслух, потом откройте ответ.</p><ul class="log tell">${a.tell.map(t => `<li>${T.btnSound(t.s, t.c, 'sm')}<span class="e"><button type="button" class="opn">${esc(t.r)}</button><span class="r" lang="en" hidden>${esc(t.c)}</span></span></li>`).join('')}</ul>` : ''}<button type="button" class="tb" data-again>Пройти ещё раз</button>`, ctx, { ok: Math.max(0, lines - bad), n: lines });
      $$('.opn', root).forEach(b => { b.onclick = () => { const r = b.nextElementSibling; r.hidden = !r.hidden; if (!r.hidden) $('.snd', b.closest('li')).click(); }; });
    }
    /* для автоматической проверки: та же форма, что у заданий с окном */
    T.sim = { get i() { const t = T.sim.step; const k = i + '|' + (t ? t.c + '|' + (t.to || t.q).join() : '') + (w ? JSON.stringify([w.d, w.m, w.v, w.b, w.q]) : ''); if (k !== was) { was = k; turn++; } return turn; }, get step() { if (over) return null; const r = left()[0]; if (!r) return L().every(z => done[z.id]) ? { c: 'дальше', say: 1, to: [] } : { c: 'ждём Анну', to: ['pdm:wait'], wait: 1 }; return r.q ? { c: r.c, q: r.q } : { c: r.c, to: [goal()] }; }, get busy() { return busy; }, get left() { return null; }, stage, x, get st() { return i; } };
    enter(how !== 2);
  };
  T.examRules = RULE;
})();
