/* Окно, похожее на SOLIDWORKS: лента команд, дерево, панель настроек, модель. Рисунок и код свои.
   Любое действие человека превращается в событие {kind, id…} и уходит в onact. */
(function () {
  'use strict';
  const { esc, html } = T;
  const SETS = {
    features: [['f.extrude'], ['f.revolve', 'f.sweep', 'f.loft'], ['f.cut'], ['f.hole', 'f.cutrev', 'f.cutsweep'], [['f.fillet', 'f.chamfer'], ['f.lpat', 'f.cpat'], 'f.mirror'], ['f.rib', 'f.draft', 'f.shell'], [['f.ref', 'f.plane', 'f.axis', 'f.csys', 'f.point']]],
    sketch: [['s.sketch', 's.dim'], [['s.line', 's.cline', 's.midline'], ['s.rect', 's.crect'], 's.slot', ['s.circle', 's.percircle'], ['s.arc3', 's.arcc', 's.arct'], 's.polygon', 's.spline', 's.ellipse', ['s.fillet', 's.chamfer'], 's.point', 's.text'], ['s.trim', 's.convert', 's.offset'], ['s.mirror', ['s.lpat', 's.cpat']], [['s.rel', 's.addrel']]],
    sheet: [['h.base', 'h.edge', 'h.miter', 'h.hem', 'h.sbend'], ['h.corner', 'h.break'], ['h.unfold', 'h.fold', 'h.flat'], ['h.conv']],
    evaluate: [['e.measure', 'e.mass', 'e.section'], ['e.interf', 'e.check']],
    assembly: [['a.insert', 'a.mate'], ['f.lpat', 'a.move', 'a.rotate'], ['a.explode', 'a.bom'], [['f.ref', 'f.plane', 'f.axis', 'f.point']]],
    drawing: [['d.model', 'd.proj', 'd.aux', 'd.sec', 'd.det'], ['d.std3', 'd.broken', 'd.break', 'd.crop']],
    annot: [['n.dim', 'n.items', 'n.note', 'n.balloon'], ['n.surf', 'n.weld', 'n.gtol', 'n.datum', 'n.hole'], ['n.cmark', 'n.cline', 'n.bom']]
  };
  const TABS = { part: ['features', 'sketch', 'evaluate'], sheetpart: ['features', 'sketch', 'sheet', 'evaluate'], asm: ['assembly', 'sketch', 'evaluate'], drw: ['drawing', 'annot', 'sketch'] };
  const END = ['Blind', 'Through All', 'Up To Next', 'Up To Vertex', 'Up To Surface', 'Offset From Surface', 'Up To Body', 'Mid Plane'];
  const RELS = ['r.hor', 'r.ver', 'r.coi', 'r.mid', 'r.eq', 'r.par', 'r.per', 'r.tan', 'r.con', 'r.sym', 'r.fix'];
  /* панели настроек. k: sel – список, num – число, chk – галочка, btn – кнопка, box – поле выбора, rel – кнопки взаимосвязей, txt – текст */
  const PM = {
    editsketch: { t: 'Edit Sketch', ic: 'sketch', g: [{ t: 'Message', f: [{ k: 'txt', v: 'Select a plane, a planar face or an edge on which to create a sketch.' }] }] },
    extrude: { t: 'Boss-Extrude', ic: 'extrude', ok: 1, g: [{ t: 'From', f: [{ id: 'from', k: 'sel', o: ['Sketch Plane', 'Surface/Face/Plane', 'Vertex', 'Offset'], l: 'Start condition' }] }, { t: 'Direction 1', f: [{ id: 'rev', k: 'btn', ic: 'refresh', l: 'Reverse Direction' }, { id: 'end', k: 'sel', o: END, l: 'End condition' }, { id: 'depth', k: 'num', l: 'Depth', v: '10.00', u: 'mm' }, { id: 'merge', k: 'chk', l: 'Merge result', v: 1 }, { id: 'draft', k: 'btn', ic: 'draft', l: 'Draft On/Off' }] }, { t: 'Direction 2', c: 1, id: 'dir2' }, { t: 'Thin Feature', c: 1, id: 'thin' }, { t: 'Selected Contours', c: 0, id: 'contours' }] },
    cut: { t: 'Cut-Extrude', ic: 'cut', ok: 1, g: [{ t: 'From', f: [{ id: 'from', k: 'sel', o: ['Sketch Plane', 'Surface/Face/Plane', 'Vertex', 'Offset'], l: 'Start condition' }] }, { t: 'Direction 1', f: [{ id: 'rev', k: 'btn', ic: 'refresh', l: 'Reverse Direction' }, { id: 'end', k: 'sel', o: END, l: 'End condition' }, { id: 'depth', k: 'num', l: 'Depth', v: '10.00', u: 'mm' }, { id: 'flip', k: 'chk', l: 'Flip side to cut' }, { id: 'draft', k: 'btn', ic: 'draft', l: 'Draft On/Off' }] }, { t: 'Direction 2', c: 1, id: 'dir2' }, { t: 'Thin Feature', c: 1, id: 'thin' }] },
    dimension: { t: 'Dimension', ic: 'smartdim', ok: 1, g: [{ t: 'Style', c: 0 }, { t: 'Tolerance/Precision', f: [{ id: 'tol', k: 'sel', o: ['None', 'Basic', 'Bilateral', 'Limit', 'Symmetric', 'Fit'], l: 'Tolerance Type' }] }, { t: 'Primary Value', f: [{ id: 'val', k: 'num', l: 'Value', v: '10.00', u: 'mm' }] }] },
    props: { t: 'Properties', ic: 'pprop', ok: 1, g: [{ t: 'Selected Entities', f: [{ id: 'sel', k: 'box', v: '' }] }, { t: 'Existing Relations', f: [{ id: 'has', k: 'box', v: '' }] }, { t: 'Add Relations', f: [{ k: 'rel', o: RELS }] }] },
    fillet: { t: 'Fillet', ic: 'fillet', ok: 1, g: [{ t: 'Items To Fillet', f: [{ id: 'items', k: 'box', v: '' }, { id: 'tan', k: 'chk', l: 'Tangent propagation', v: 1 }] }, { t: 'Fillet Parameters', f: [{ id: 'radius', k: 'num', l: 'Radius', v: '10.00', u: 'mm' }] }] },
    chamfer: { t: 'Chamfer', ic: 'chamfer', ok: 1, g: [{ t: 'Items To Chamfer', f: [{ id: 'items', k: 'box', v: '' }, { id: 'tan', k: 'chk', l: 'Tangent propagation', v: 1 }] }, { t: 'Chamfer Parameters', f: [{ id: 'dist', k: 'num', l: 'Distance', v: '10.00', u: 'mm' }, { id: 'ang', k: 'num', l: 'Angle', v: '45.00', u: 'deg' }] }] }
  };
  const STD = { part: [['g.hist', 'History'], ['g.sens', 'Sensors'], ['g.ann', 'Annotations'], ['g.mat', 'Material <not specified>'], ['g.front', 'Front Plane'], ['g.top', 'Top Plane'], ['g.right', 'Right Plane'], ['g.origin', 'Origin']] };
  const FICO = { 'Boss-Extrude': 'extrude', 'Cut-Extrude': 'cut', Sketch: 'sketch', Fillet: 'fillet', Chamfer: 'chamfer', Revolve: 'revolve', 'Cut-Revolve': 'cutrev', Sweep: 'sweep', LPattern: 'lpattern', CirPattern: 'cpattern', Mirror: 'mirror', Plane: 'plane', Axis: 'axis', Rib: 'rib', Shell: 'shell', 'Base-Flange': 'baseflange', 'Edge-Flange': 'edgeflange', 'Flat-Pattern': 'flatten', 'Sheet-Metal': 'baseflange', Mates: 'mate' };
  const fico = t => FICO[t.replace(/\d+$/, '').replace(/ .*/, '')] || 'filepart';
  T.ui = id => (window.UIW && UIW[id]) || null;

  class Stage {
    constructor(box, act) {
      this.box = box; this.onact = act; this.s = { doc: 'part', title: 'Part1', tab: 'features', left: 'tree', tree: '', pm: null, gfx: '', view: 'iso', status: 'Editing Part', labels: 1, hud: 1 };
      this.el = html(`<div class="sw" lang="en">
        <div class="sw-menu"><span class="sw-logo" aria-hidden="true">${icon('iso')}</span><div class="sw-mb" data-ui="z.menu"></div><div class="sw-qa"></div><button class="sw-find" type="button" data-ui="q.search">${icon('search')}<span>Search</span></button><div class="sw-win"></div></div>
        <div class="sw-cm" data-ui="z.cm"><div class="sw-bt"></div><div class="sw-fly" hidden></div><div class="sw-tabs" data-ui="z.tabs"></div></div>
        <div class="sw-body"><div class="sw-left"><div class="sw-pt"></div><div class="sw-pane"></div></div>
          <div class="sw-gfx" data-ui="z.gfx"><div class="v3box"></div><div class="sw-hud" data-ui="z.hud"></div><div class="sw-cc" data-ui="z.corner"></div><div class="sw-tri" data-ui="z.triad" aria-hidden="true"></div><div class="sw-dlg" hidden></div><div class="sw-ctx" hidden></div><div class="sw-key"></div></div>
          <div class="sw-task" data-ui="z.task">${['home', 'folder', 'contains', 'appear', 'pprop'].map(i => `<span>${icon(i)}</span>`).join('')}</div></div>
        <div class="sw-status" data-ui="z.status"><span class="sw-st"></span><span class="sw-md"></span><span class="sw-un">MMGS</span></div></div>`);
      box.append(this.el);
      const q = s => T.$(s, this.el); this.q = q;
      const mb = ['m.file', 'm.edit', 'm.view', 'm.insert', 'm.tools', 'm.window', 'm.help'];
      q('.sw-mb').innerHTML = mb.map(i => `<button type="button" data-ui="${i}">${T.ui(i) ? T.ui(i).en : i}</button>`).join('');
      q('.sw-qa').innerHTML = ['q.new', 'q.open', 'q.save', 'q.print', 'q.undo', 'q.redo', 'q.rebuild', 'q.options'].map(i => this.ib(i)).join('');
      q('.sw-win').innerHTML = ['q.min', 'q.max', 'q.close'].map(i => this.ib(i)).join('');
      this.v = new Viewer(q('.v3box'), { wheel: true });
      this.v.onpick = e => { if (this.closeMenus() && e.kind === 'pick') return; const k = { pick: 'click', double: 'dbl', context: 'rc' }[e.kind]; this.act({ kind: k, t: e.t, names: e.names, hit: e.hit, x: e.x, y: e.y, zone: this.zone(e.x, e.y) }); };
      this.v.onmove = e => this.act({ ...e, kind: 'move', mk: e.kind });
      this.v.box.addEventListener('t-theme', () => this.v.colors());
      this.el.addEventListener('click', e => this.click(e)); this.el.addEventListener('dblclick', e => this.click(e, 'dbl'));
      this.el.addEventListener('contextmenu', e => { const u = e.target.closest('[data-ui]'); if (u && !e.target.closest('.v3box')) { e.preventDefault(); this.act({ kind: 'rc', t: 'ui', names: [u.dataset.ui], el: u }); } });
      let lp = 0; this.el.addEventListener('touchstart', e => { const u = e.target.closest('.sw-pane [data-ui]'); clearTimeout(lp); if (u) lp = setTimeout(() => { this.skip = true; this.act({ kind: 'rc', t: 'ui', names: [u.dataset.ui], el: u }); }, 550); }, { passive: true });
      ['touchend', 'touchmove', 'touchcancel'].forEach(n => this.el.addEventListener(n, () => clearTimeout(lp), { passive: true }));
      this.el.addEventListener('change', e => { const f = e.target.closest('[data-pm]'); if (f) this.field(f); });
      this.el.addEventListener('keydown', e => { if (e.key === 'Enter') { const f = e.target.closest('input[data-pm]'); if (f) { e.preventDefault(); this.field(f, 1); } const d = e.target.closest('.sw-dlg input'); if (d) { e.preventDefault(); this.modify(d.value); } } });
      this.drag();
      this.set({});
    }
    ib(i, big) { const u = T.ui(i) || { en: i }; return `<button type="button" class="sw-ib" data-ui="${i}" title="${esc(this.s && this.s.labels ? u.en : '')}" aria-label="${esc(u.en)}">${icon(u.ic || 'help')}${big ? `<span>${esc(u.en)}</span>` : ''}</button>`; }
    act(a) { if (this.onact) this.onact(a); }
    zone(x, y) { const o = this.from || [0, 0, 0], p = this.v.proj(o); return [x - p[0], p[1] - y]; }
    /* изменить состояние окна: только то, что передано */
    set(p) {
      const s = this.s, was = { ...s }; Object.assign(s, p); const ch = k => k in p || !this.ready;
      this.el.dataset.doc = s.doc; this.el.classList.toggle('nolabels', !+s.labels);
      if (ch('doc') || ch('tab') || ch('only') || ch('insk') || ch('labels')) { this.tabs(); this.buttons(); }
      if ('left' in p && p.left === 'pm' && was.left !== 'pm' && this.ready && innerWidth <= 820) setTimeout(() => this.q('.sw-left').scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
      if (ch('left') || ch('tree') || ch('pm') || ch('title') || ch('rb') || ch('sel')) this.left(ch('pm'));
      if (ch('status') || ch('mode')) { this.q('.sw-st').textContent = s.status || ''; this.q('.sw-md').textContent = s.mode || (s.doc === 'asm' ? 'Editing Assembly' : 'Editing Part'); }
      if ('mode' in p || !this.ready) this.q('.sw-md').textContent = s.mode || '';
      if (ch('gfx')) this.gfx(was.gfx, 'view' in p); if (ch('view') && s.view) this.v.view(s.view, this.ready && this.v.ok);
      if (ch('cc')) { this.q('.sw-cc').innerHTML = s.cc === 'sketch' ? this.ib('s.exit') + this.ib('pm.cancel') : s.cc ? this.ib('pm.ok') + this.ib('pm.cancel') : ''; }
      if (ch('hud')) this.q('.sw-hud').innerHTML = +s.hud ? ['v.fit', 'v.area', 'v.prev', 'v.section', 'v.orient', 'v.style', 'v.hide', 'v.appear'].map(i => this.ib(i)).join('') : '';
      if (ch('dlg')) this.dialog(s.dlg); if (ch('ctx')) this.ctx(s.ctx); if (ch('fly') || ch('tab')) this.fly(s.fly || null);
      if (ch('key')) this.q('.sw-key').innerHTML = s.key ? s.key.split(' ').map(k => `<button type="button" data-key="${k}">${k}</button>`).join('') : '';
      if (ch('tri')) this.triad(); this.el.classList.toggle('noleft', s.left === 'none'); this.el.classList.toggle('mini', !!+s.mini);
      this.ready = true;
    }
    tabs() { const L = TABS[this.s.doc] || TABS.part; this.q('.sw-tabs').innerHTML = L.map(t => `<button type="button" data-ui="tab.${t}" aria-current="${t === this.s.tab}">${T.ui('tab.' + t) ? T.ui('tab.' + t).en : t}</button>`).join(''); }
    buttons() {
      const only = this.s.only ? this.s.only.split(',') : null, ok = i => !only || only.includes(i);
      this.q('.sw-bt').innerHTML = (SETS[this.s.tab] || []).map(g => {
        const b = g.map(x => { const L = [].concat(x).filter(ok).map(i => i === 's.sketch' && this.s.insk ? 's.exit' : i); if (!L.length) return ''; return `<span class="sw-b">${this.ib(L[0], 1)}${L.length > 1 ? `<button type="button" class="sw-dd" data-fly="${L.join(',')}" aria-label="More tools next to ${esc((T.ui(L[0]) || {}).en || '')}">${icon('flyout')}</button>` : ''}</span>`; }).join('');
        return b ? `<div class="sw-g">${b}</div>` : '';
      }).join('');
    }
    fly(list) { const f = this.q('.sw-fly'); this.s.fly = list; f.hidden = !list; f.innerHTML = list ? list.split(',').map(i => this.ib(i, 1)).join('') : ''; T.$$('.sw-dd', this.el).forEach(b => b.setAttribute('aria-expanded', b.dataset.fly === list)); }
    left(fresh) {
      const s = this.s, on = s.left === 'pm' ? 'p.prop' : s.left === 'conf' ? 'p.conf' : 'p.tree';
      this.q('.sw-pt').innerHTML = ['p.tree', 'p.prop', 'p.conf', 'p.dimx', 'p.disp'].map(i => this.ib(i).replace('class="sw-ib"', `class="sw-ib" aria-current="${i === on}"`)).join('');
      const P = this.q('.sw-pane'); P.dataset.ui = { tree: 'z.tree', pm: 'z.pm', conf: 'p.conf' }[s.left] || '';
      if (s.left === 'pm') { if (fresh || !T.$('.pm', P)) P.innerHTML = this.pmHtml(s.pm); } else if (s.left === 'conf') P.innerHTML = `<div class="tr"><div class="tn"><span>${icon('filepart')}${esc(s.title)} Configuration(s)</span></div>${(s.conf || 'Default').split(';').map(c => `<button type="button" class="tn l1" data-ui="cf:${esc(c.replace('*', ''))}" data-name="${esc(c.replace('*', ''))}">${icon(c.endsWith('*') ? 'ok' : 'min')}${esc(c.replace('*', ''))}</button>`).join('')}</div>`;
      else P.innerHTML = this.treeHtml();
    }
    treeHtml() {
      const s = this.s, node = (id, t, l, ic, x) => `<button type="button" class="tn l${l} ${s.sel === id ? 'sel' : ''} ${x || ''}" data-ui="${esc(id)}" data-name="${esc(t)}">${icon(ic)}<span>${esc(t)}</span></button>`;
      let h = node('g.part', s.title + (s.doc === 'part' ? '  (Default)' : ''), 0, s.doc === 'asm' ? 'fileasm' : s.doc === 'drw' ? 'filedrw' : 'filepart');
      if (s.doc === 'part' || s.doc === 'sheetpart' || s.doc === 'asm') (STD.part).forEach(([i, t]) => { if (s.doc === 'asm' && i === 'g.mat') return; h += node(i, t, 1, (T.ui(i) || {}).ic && T.ui(i).ic !== '-' ? T.ui(i).ic : { 'g.sens': 'eye', 'g.mat': 'appear', 'g.hist': 'history' }[i] || 'fileany'); });
      (s.tree || '').split(';').filter(Boolean).forEach(x => { if (x === '---') { h += `<div class="rb" data-ui="z.rollback"></div>`; return; } const [a, ...b] = x.split('>'), sup = a.endsWith('~'), err = a.endsWith('!'), nm = a.replace(/[~!]$/, ''); h += node('tn:' + nm.replace(/^\(-\) /, ''), nm, 1, fico(nm.replace(/^\(-\) /, '')), (sup ? 'sup' : '') + (err ? ' err' : '')); b.forEach(c => { h += node('tn:' + c.replace(/^\(-\) /, ''), c, 2, fico(c.replace(/^\(-\) /, ''))); }); });
      if (s.doc !== 'drw' && !/---/.test(s.tree || '')) h += `<div class="rb" data-ui="z.rollback" title="rollback bar"></div>`;
      return `<div class="tr">${h}</div>`;
    }
    pmHtml(name) {
      if (!name) return `<div class="pm pm0"><p>No command is active.</p></div>`;
      const [n, ...o] = name.split('|'), D = PM[n], V = Object.fromEntries(o.map(x => { const i = x.indexOf('='); return [x.slice(0, i), x.slice(i + 1)]; })); if (!D) return `<div class="pm">?${esc(n)}</div>`;
      const f = q => {
        const v = q.id in V ? V[q.id] : q.v;
        if (q.k === 'txt') return `<p>${esc(V.msg || q.v)}</p>`;
        if (q.k === 'sel') return `<label class="pfl"><span>${q.l}</span><select data-pm="${q.id}">${q.o.map(x => `<option ${x === v ? 'selected' : ''}>${x}</option>`).join('')}</select></label>`;
        if (q.k === 'num') return `<label class="pfl"><span>${q.l}</span><span class="nu"><input data-pm="${q.id}" inputmode="decimal" autocomplete="off" value="${v}"><i>${q.u || ''}</i></span></label>`;
        if (q.k === 'chk') return `<label class="fc"><input type="checkbox" data-pm="${q.id}" ${+v ? 'checked' : ''}><span>${q.l}</span></label>`;
        if (q.k === 'btn') return `<button type="button" class="fb" data-pm="${q.id}">${icon(q.ic)}<span>${q.l}</span></button>`;
        if (q.k === 'box') return `<div class="bx" data-pmbox="${q.id}">${(v || '').split(',').filter(Boolean).map(x => `<div>${esc(x)}</div>`).join('') || '&nbsp;'}</div>`;
        if (q.k === 'rel') return `<div class="rl">${(V.rel ? V.rel.split(',') : q.o).map(i => this.ib(i, 1)).join('')}</div>`;
        return '';
      };
      return `<div class="pm"><div class="pm-h">${icon(D.ic)}<b>${V.t || D.t}</b></div><div class="pm-b">${D.ok ? this.ib('pm.ok') + this.ib('pm.cancel') : this.ib('pm.cancel')}${this.ib('pm.help')}</div>${D.g.map(g => `<fieldset ${g.f ? '' : 'class="cl"'}><legend>${g.c !== undefined ? `<label>${g.c ? `<input type="checkbox" data-pm="${g.id}">` : ''}${g.t}</label>${icon('down')}` : `${g.t}`}</legend>${(g.f || []).map(f).join('')}</fieldset>`).join('')}</div>`;
    }
    /* значение поля поменяли: сообщить */
    field(f, enter) { const id = f.dataset.pm; const v = f.type === 'checkbox' ? (f.checked ? '1' : '0') : f.value; if (f.tagName === 'INPUT' && f.type !== 'checkbox' && !enter && f.dataset.last === v) return; f.dataset.last = v; this.act({ kind: 'pm', id, v, el: f }); }
    pmVal(id) { const f = T.$(`[data-pm="${id}"]`, this.el); return f ? (f.type === 'checkbox' ? (f.checked ? '1' : '0') : f.value) : null; }
    dialog(d) {
      const b = this.q('.sw-dlg'); b.hidden = !d; if (!d) { b.innerHTML = ''; return; } const [k, v] = d.split('|');
      if (k === 'modify') { b.innerHTML = `<div class="md"><div class="md-h">Modify</div><div class="md-n">${v || 'D1@Sketch1'}</div><label class="nu"><input inputmode="decimal" autocomplete="off" aria-label="Dimension value, mm"><i>mm</i></label><div class="md-b">${this.ib('pm.ok')}${this.ib('pm.cancel')}</div></div>`; const i = T.$('input', b); if (matchMedia('(hover:hover)').matches) i.focus(); }
      if (k === 'mass') { const q = Object.fromEntries(d.split('|').slice(1).map(x => x.split('='))); b.innerHTML = `<div class="md mp"><div class="md-h">Mass Properties</div><dl><dt>Density</dt><dd>0.00 grams per cubic millimeter</dd><dt data-ui="mp.v">Volume</dt><dd data-ui="mp.v">${q.V} cubic millimeters</dd><dt>Surface area</dt><dd>${q.A} square millimeters</dd><dt>Center of mass</dt><dd>X = ${q.X}<br>Y = ${q.Y}<br>Z = ${q.Z}</dd></dl><div class="md-b"><button type="button" class="tb" data-ui="nd.close">Close</button></div></div>`; }
      if (k === 'new') b.innerHTML = `<div class="md nd"><div class="md-h">New SOLIDWORKS Document</div><div class="nd-g">${[['nd.part', 'filepart', 'Part'], ['nd.asm', 'fileasm', 'Assembly'], ['nd.drw', 'filedrw', 'Drawing']].map(x => `<button type="button" data-ui="${x[0]}">${icon(x[1])}<span>${x[2]}</span></button>`).join('')}</div><div class="md-b"><button type="button" class="tb" data-ui="nd.ok">OK</button><button type="button" class="tb" data-ui="nd.cancel">Cancel</button></div></div>`;
    }
    modify(v) { this.act({ kind: 'num', v }); }
    ctx(m) { // меню правой кнопки: "x,y|пункт;пункт"
      const b = this.q('.sw-ctx'); b.hidden = !m; if (!m) { b.innerHTML = ''; return; } const [at, items] = m.split('|'), [x, y] = at.split(','); b.style.left = x + '%'; b.style.top = y + '%';
      b.innerHTML = items.split(';').map(t => `<button type="button" data-ui="cx:${esc(t)}" data-name="${esc(t)}">${esc(t)}</button>`).join('');
    }
    closeMenus() { if (this.s.fly) { this.fly(null); return true; } return false; }
    click(e, kind) {
      if (this.skip) { this.skip = false; return; }
      const d = e.target.closest('[data-fly]'); if (d) { if (kind) return; const o = this.s.fly === d.dataset.fly; this.fly(o ? null : d.dataset.fly); this.act({ kind: 'fly', id: d.dataset.fly }); return; }
      const k = e.target.closest('[data-key]'); if (k) { this.act({ kind: 'key', id: k.dataset.key }); return; }
      if (e.target.closest('select,input')) { return; }
      const p = e.target.closest('.fb[data-pm]'); if (p) { this.act({ kind: 'pm', id: p.dataset.pm, v: 'click', el: p }); return; }
      if (e.target.closest('.v3box')) return;
      const L = []; let u = e.target.closest('[data-ui]'); const first = u; while (u) { if (u.dataset.ui) L.push(u.dataset.ui); u = u.parentElement && u.parentElement.closest('[data-ui]'); }
      if (!L.length) return;
      if (L[0] === 'pm.ok' && this.s.dlg && this.s.dlg.startsWith('modify')) { this.modify(T.$('.sw-dlg input', this.el).value); return; }
      this.act({ kind: kind || 'click', t: 'ui', names: L, el: first });
    }
    drag() { // тянуть полосу отката и ветки дерева
      let d = null; const P = this.q('.sw-left');
      P.addEventListener('pointerdown', e => { const n = e.target.closest('.rb,.tn'); if (!n || !this.s.candrag) return; d = { n, y: e.clientY, id: n.dataset.ui }; });
      window.addEventListener('pointermove', e => { if (!d) return; const dy = e.clientY - d.y; if (Math.abs(dy) > 6) { d.on = true; d.n.classList.add('drag'); d.n.style.transform = `translateY(${dy}px)`; e.preventDefault(); } }, { passive: false });
      window.addEventListener('pointerup', e => { if (!d) return; const x = d; d = null; if (x.on) { x.n.classList.remove('drag'); x.n.style.transform = ''; x.n.style.pointerEvents = 'none'; const t = document.elementFromPoint(e.clientX, e.clientY); x.n.style.pointerEvents = ''; const u = t && t.closest('[data-ui]'); this.skip = true; setTimeout(() => { this.skip = false; }, 60); this.act({ kind: 'drag', from: x.id, to: u ? u.dataset.ui : '', dy: e.clientY - x.y }); } });
    }
    gfx(was, viewToo) {
      const g = this.s.gfx, sc = !g ? {} : (window.SC && SC[g]) || (window.MESH && MESH[g] ? { mesh: MESH[g] } : null); if (!sc) { console.error('нет сцены', g); return; }
      const m = typeof sc.mesh === 'string' ? MESH[sc.mesh] : sc.mesh; if (sc.mesh && !m) console.error('нет сетки', sc.mesh);
      const same = was && was.split('.')[0] === (g || '').split('.')[0] && JSON.stringify(sc.box || 0) === JSON.stringify((this.sc && this.sc.box) || 0); this.v.set({ ...sc, mesh: m }, same && !sc.fit && this.v.bb); this.from = sc.from || [0, 0, 0]; this.sc = sc;
    }
    triad() { this.q('.sw-tri').innerHTML = `<svg viewBox="0 0 60 60"><path class="x" d="M20 38l22 11"/><path class="y" d="M20 38V10"/><path class="z" d="M20 38L4 47"/><text x="45" y="54">X</text><text x="15" y="9">Y</text><text x="0" y="58">Z</text></svg>`; }
    /* показать, куда нажать */
    find(t) {
      if (/^(face|edge|pt|line|plane|vert):/.test(t)) return { v: t.replace(/^\w+:/, '') };
      if (t.startsWith('pm:')) { const q = t.slice(3).split('=')[0]; return { el: T.$(`[data-pm="${q}"]`, this.el) }; }
      const id = t.replace(/^(dbl|rc):/, ''); if (/^(face|edge|pt|line|plane):/.test(id)) return { v: id.replace(/^\w+:/, '') };
      let e = T.$$(`[data-ui="${CSS.escape(id)}"]`, this.el).find(x => x.offsetParent) || null; if (!e) { e = T.$$('[data-fly]', this.el).find(x => x.dataset.fly.split(',').includes(id)) || null; }
      return { el: e };
    }
    hint(t, on) {
      T.$$('.hnt', this.el).forEach(x => x.classList.remove('hnt')); if (!on) { this.v.clear(); return; }
      const f = this.find(t); if (f.v) { this.v.mark(f.v, 'hov'); } else if (f.el) { (f.el.closest('.pfl,.fc') || f.el).classList.add('hnt'); f.el.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }); }
      return f;
    }
  }
  T.Stage = Stage; T.PM = PM; T.SETS = SETS;
})();
