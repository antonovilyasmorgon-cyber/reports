/* Картинки к словам, которых нет на модели: части окна, мышь, клавиши, размеры. Рисунки свои, 120x90. */
(function () {
  'use strict';
  const S = (b, x) => `<svg viewBox="0 0 120 90" class="pic" aria-hidden="true">${b}</svg>`;
  const T = (x, y, t, c, a) => `<text x="${x}" y="${y}" class="${c || ''}" text-anchor="${a || 'middle'}">${t}</text>`;
  const R = (x, y, w, h, c, r) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r || 0}" class="${c || ''}"/>`;
  const L = (d, c) => `<path d="${d}" class="${c || ''}"/>`;
  const box = 'M66 44l16-8 16 8v16l-16 8-16-8zM66 44l16 8 16-8M82 52v16';
  /* окно программы, одна часть выделена */
  function win(z) {
    const h = k => k === z ? 'hi' : 'lo';
    let s = R(4, 5, 112, 80, 'fr', 4) + R(6, 7, 108, 9, h('menu')) + R(6, 17, 108, 14, h('toolbar')) + R(6, 33, 30, 43, h('tree')) + R(38, 33, 76, 43, h('gfx')) + R(6, 77, 108, 7, h('status'));
    s += L('M9 11.500h8M20 11.500h8M31 11.500h8') + [10, 22, 34, 46, 58].map(x => R(x, 20, 8, 8, z === 'icon' && x === 34 ? 'hi' : 'sm', 1)).join('') + [39, 45, 51, 57, 63].map((y, i) => L(`M${i ? 13 : 9} ${y}h${i ? 16 : 18}`)).join('') + L(box, 'bd') + L('M9 80.500h22M88 80.500h20');
    if (z === 'tab') s += R(6, 29, 24, 7, 'hi') + R(31, 29, 24, 7, 'sm') + R(56, 29, 24, 7, 'sm'); if (z === 'corner') s += R(98, 33, 16, 14, 'hi') + L('M102 40l3 3 6-7', 'ac');
    if (z === 'all') s = R(4, 5, 112, 80, 'hi', 4) + s.replace('class="fr"', 'class="fr nf"'); if (z === 'cmd') s += R(30, 18, 16, 12, 'hi');
    if (z === 'dlg') s += R(44, 38, 60, 32, 'hi', 3) + L('M50 46h26') + R(70, 60, 13, 6, 'sm') + R(86, 60, 13, 6, 'sm'); if (z === 'pane') s += '';
    return S(s);
  }
  const mouse = (l, r, w, x) => S(L('M46 34a16 16 0 0 1 32 0v24a16 16 0 0 1-32 0z', 'fr') + (l ? L('M46 40v-6a16 16 0 0 1 16-16v22z', 'hi') : '') + (r ? L('M62 40V18a16 16 0 0 1 16 16v6z', 'hi') : '') + L('M46 40h32M62 18v22') + R(59, 24, 6, 11, w ? 'hi' : 'sm', 3) + (x || ''));
  const waves = L('M40 22l-7-5M36 31l-9-2M46 14l-4-7', 'ac'), waves2 = waves + L('M30 14l-6-4M25 25l-8-2M38 5l-3-5', 'ac');
  const key = t => S(R(28, 20, 64, 50, 'fr', 8) + R(33, 22, 54, 40, 'lo', 6) + T(60, 47, t, t.length > 5 ? '' : t.length > 3 ? 'k2' : 'k'));
  const dimH = (y, x1, x2, t) => L(`M${x1} ${y - 9}v13M${x2} ${y - 9}v13`, 'ln') + L(`M${x1} ${y}H${x2}`, 'ac') + L(`M${x1} ${y}l7-3v6zM${x2} ${y}l-7-3v6z`, 'af') + T((x1 + x2) / 2, y + 14, t, 'a');
  const dimV = (x, y1, y2, t) => L(`M${x - 4} ${y1}h13M${x - 4} ${y2}h13`, 'ln') + L(`M${x} ${y1}V${y2}`, 'ac') + L(`M${x} ${y1}l-3 7h6zM${x} ${y2}l-3-7h6z`, 'af') + T(x + 15, (y1 + y2) / 2 + 5, t, 'a');
  const iso = 'M14 44l34-16 40 16-34 18zM14 44v14l40 18V62M88 44v14L54 76';
  const P = {
    window: () => win('all'), menu: () => win('menu'), toolbar: () => win('toolbar'), tab: () => win('tab'), icon: () => win('icon'), tree: () => win('tree'), pane: () => win('tree'), gfx: () => win('gfx'), statusbar: () => win('status'), dialog: () => win('dlg'), command: () => win('cmd'), ccorner: () => win('corner'),
    list: () => S(R(14, 16, 92, 18, 'fr', 2) + T(22, 29, 'Blind', '', 'start') + L('M92 22l5 6 5-6', 'ac') + R(14, 34, 92, 42, 'lo') + R(14, 48, 92, 14, 'hi') + T(22, 45, 'Blind', 's', 'start') + T(22, 59, 'Through All', 's', 'start') + T(22, 72, 'Mid Plane', 's', 'start')),
    box: () => S(T(14, 32, 'Depth', 's', 'start') + R(14, 38, 92, 22, 'hi', 2) + T(22, 54, '10.00mm', '', 'start')), checkbox: () => S(R(18, 34, 22, 22, 'hi', 3) + L('M22 45l5 6 9-12', 'ac') + T(50, 50, 'Merge', '', 'start')), arrow: () => S(L('M20 45h72m-20-20 20 20-20 20', 'ac th')), corner: () => S(R(20, 16, 80, 58, 'fr') + L('M78 16h22v22', 'ac th')),
    name: () => S(R(12, 30, 96, 30, 'fr', 3) + T(60, 51, 'bracket')), folder: () => S(L('M22 24h26l8 9h42v40H22z', 'hi')), file: () => S(L('M38 14h30l16 16v46H38z', 'fr') + L('M68 14v16h16') + L('M48 44h26M48 53h26M48 62h16', 'ln')),
    top: () => S(R(24, 14, 72, 62, 'fr') + R(24, 14, 72, 16, 'hi')), bottom: () => S(R(24, 14, 72, 62, 'fr') + R(24, 60, 72, 16, 'hi')), left: () => S(R(24, 14, 72, 62, 'fr') + R(24, 14, 20, 62, 'hi')), right: () => S(R(24, 14, 72, 62, 'fr') + R(76, 14, 20, 62, 'hi')), middle: () => S(R(24, 14, 72, 62, 'fr') + R(48, 32, 24, 26, 'hi')),
    between: () => S(R(16, 26, 26, 38, 'fr') + R(78, 26, 26, 38, 'fr') + R(48, 34, 24, 22, 'hi')), nextto: () => S(R(24, 24, 32, 42, 'fr') + R(60, 24, 32, 42, 'hi')), above: () => S(R(40, 46, 40, 28, 'fr') + R(40, 14, 40, 26, 'hi')), below: () => S(R(40, 14, 40, 28, 'fr') + R(40, 48, 40, 26, 'hi')),
    click: () => mouse(1, 0, 0, waves), dblclick: () => mouse(1, 0, 0, waves2 + T(100, 30, '×2', 'a')), rclick: () => mouse(0, 1, 0, L('M84 22l7-5M88 31l9-2M78 14l4-7', 'ac')), press: () => mouse(1, 0, 0, L('M52 2v14m-5-6 5 6 5-6', 'ac')), release: () => mouse(1, 0, 0, L('M52 16V2m-5 6 5-6 5 6', 'ac')), hold: () => mouse(1, 0, 0, L('M52 2v14m-5-6 5 6 5-6', 'ac') + T(100, 50, '…', 'a')), drag: () => mouse(1, 0, 0, L('M84 46h28m-8-7 8 7-8 7', 'ac')), drop: () => S(R(66, 44, 38, 30, 'lo', 3) + R(16, 12, 26, 20, 'hi', 3) + L('M44 26q30 0 38 16m-9-3 9 3 2-9', 'ac')), wheel: () => mouse(0, 0, 1, L('M96 20v14m-5-6 5 6 5-6M96 66V52m-5 6 5-6 5 6', 'ac')),
    type: () => S(R(12, 34, 96, 44, 'fr', 5) + [0, 1, 2, 3, 4, 5, 6].map(i => R(18 + i * 12.5, 40, 9, 8, 'sm', 1.5) + R(18 + i * 12.5, 52, 9, 8, 'sm', 1.5)).join('') + R(34, 64, 50, 8, 'sm', 1.5) + R(26, 6, 68, 20, 'hi', 3) + T(60, 21, '25|')), enter: () => key('Enter'), esc: () => key('Esc'), del: () => key('Delete'), ctrl: () => key('Ctrl'), shift: () => key('Shift'), space: () => key('Space'), fkey: () => key('F'), f6: () => key('Ctrl+B'),
    clear: () => S(R(18, 34, 22, 22, 'fr', 3) + T(50, 50, 'Merge', '', 'start') + L('M29 28v-14m-5 8 5 6 5-6', 'ac')), rotate: () => S(L('M44 38l16-8 16 8v18l-16 8-16-8zM44 38l16 8 16-8M60 46v18', 'bd') + L('M26 58a38 24 0 0 1 8-32m-9 2 9-2 1 9M94 32a38 24 0 0 1-8 32m9-2-9 2-1-9', 'ac')), zoomin: () => S(L('M30 40a22 22 0 1 0 44 0a22 22 0 1 0-44 0zM68 57l20 20', 'fr') + L('M42 40h20M52 30v20', 'ac th')), zoomout: () => S(L('M30 40a22 22 0 1 0 44 0a22 22 0 1 0-44 0zM68 57l20 20', 'fr') + L('M42 40h20', 'ac th')), pan: () => S(L('M60 12v66M22 45h76m-8-7 8 7-8 7M30 38l-8 7 8 7M53 20l7-8 7 8M53 70l7 8 7-8', 'ac') + R(48, 34, 24, 22, 'hi', 2)),
    expand: () => S(L('M20 24l7 7-7 7', 'ac') + T(34, 36, 'Extrude1', '', 'start') + L('M20 58l7 0M24 54l0 8', 'nf') + T(48, 62, 'Sketch1', 's', 'start') + L('M38 44v14h6', 'ln')), collapse: () => S(L('M18 27l7 7 7-7', 'ac') + T(38, 38, 'Extrude1', '', 'start')), hide: () => S(L('M24 45q36-36 72 0-36 36-72 0z', 'fr') + L('M50 45a10 10 0 1 0 20 0a10 10 0 1 0-20 0', 'hi') + L('M28 76L92 14', 'ac th')), show: () => S(L('M24 45q36-36 72 0-36 36-72 0z', 'fr') + L('M50 45a10 10 0 1 0 20 0a10 10 0 1 0-20 0', 'hi')),
    length: () => S(R(18, 20, 84, 28, 'lo') + dimH(62, 18, 102, 'length')), width: () => S(L(iso, 'bd') + L('M58 82l34-18', 'ac') + L('M58 82l8-1-3-5zM92 64l-8 1 3 5z', 'af') + T(84, 88, 'width', 'a')), height: () => S(R(12, 14, 38, 62, 'lo') + dimV(60, 14, 76, 'height').replace('text-anchor="middle"', 'text-anchor="start"').replace('x="75"', 'x="67"')), depth: () => S(L('M14 20h92v56H14z', 'lo') + L('M44 20v34h32V20', 'fr') + dimV(84, 20, 54, '').replace(/<text.*?<\/text>/, '') + T(60, 40, 'depth', 's a')), thickness: () => S(L('M12 40h70l20-12H32zM12 40v9h70v-9M82 49l20-12v-9', 'bd') + L('M6 28v12M6 61V49', 'ac') + L('M6 40l-3-7h6zM6 49l-3 7h6z', 'af') + T(52, 74, 'thickness', 'a')),
    diameter: () => S(L('M26 45a34 34 0 1 0 68 0a34 34 0 1 0-68 0z', 'lo') + L('M36 69L84 21', 'ac') + L('M36 69l3-7 4 4zM84 21l-3 7-4-4z', 'af') + T(60, 40, 'Ø', 'a')), radius: () => S(L('M26 45a34 34 0 1 0 68 0a34 34 0 1 0-68 0z', 'lo') + L('M60 45L84 21', 'ac') + L('M84 21l-3 7-4-4z', 'af') + L('M57 45h6M60 42v6') + T(66, 28, 'R', 'a')), angle: () => S(L('M16 74h88M16 74L84 16') + L('M64 74a48 48 0 0 0-12-31', 'ac') + T(80, 62, '40°', 'a')), distance: () => S(L('M20 40a6 6 0 1 0 12 0a6 6 0 1 0-12 0zM88 40a6 6 0 1 0 12 0a6 6 0 1 0-12 0z', 'hi') + dimH(62, 26, 94, 'distance')),
    tolerance: () => S(T(60, 42, '20 ±0.1', 'k') + L('M34 60h52', 'ln') + L('M34 54v12M86 54v12M60 50v18', 'ac') + T(34, 80, '19.9', 's') + T(86, 80, '20.1', 's')), plusminus: () => S(T(60, 62, '±', 'xx')), point: () => S(T(38, 60, '2', 'xx') + L('M58 58h4', 'nf') + `<circle cx="60" cy="57" r="5" class="af"/>` + T(82, 60, '5', 'xx')), scale: () => S(R(14, 48, 22, 22, 'hi') + R(54, 20, 50, 50, 'lo') + T(45, 84, '1 : 2', 'a')), number: () => S(T(60, 58, '25', 'xx')), equal: () => S(L('M22 28h34M22 62h34M64 28h34M64 62h34', 'nf') + L('M20 30h32M68 30h32', 'ac') + T(60, 66, '=', 'xx')), value: () => S(R(14, 32, 92, 26, 'fr', 3) + R(20, 36, 44, 18, 'hi', 2) + T(42, 50, '6.00') + T(82, 50, 'mm')), digit: () => S(T(60, 58, '7', 'xx')),
    // картинки для слов, у которых рядом есть похожее слово: кнопка/значок, направление/стрелка, дерево/панель …
    okbtn: () => S(R(26, 26, 68, 38, 'hi', 8) + T(60, 53, 'OK', 'k') + L('M84 56v22l6-5 4 9 5-2-4-9h8z', 'fr')),
    treebig: () => S(R(14, 8, 92, 74, 'lo', 3) + T(22, 25, 'bracket', '', 'start') + L('M26 31v40M26 41h9M26 56h9M26 71h9', 'ln') + T(40, 45, 'Front Plane', 's', 'start') + T(40, 60, 'Extrude1', 's', 'start') + T(40, 75, 'Fillet1', 's', 'start')),
    featnode: () => S(R(10, 8, 100, 74, 'lo', 3) + R(30, 48, 76, 16, 'hi', 2) + T(18, 25, 'bracket', '', 'start') + L('M22 31v40M22 41h9M22 56h9M22 71h9', 'ln') + T(36, 45, 'Front Plane', 's', 'start') + T(36, 60, 'Extrude1', 's', 'start') + T(36, 75, 'Hole1', 's', 'start')),
    endpoint: () => S(L('M24 68L90 24') + `<circle cx="24" cy="68" r="4" class="fr"/><circle cx="90" cy="24" r="8" class="hi"/>` + L('M98 46l-4-10M108 34l-8-4', 'ac')),
    endcond: () => S(L('M20 14v62') + R(94, 14, 12, 62, 'lo') + L('M24 36h38m-8-6 8 6-8 6', 'ac th') + L('M62 26v20', 'ac') + L('M24 60h62m-8-6 8 6-8 6', 'ln') + T(66, 32, '?', 'a', 'start')),
    merge: () => S(R(10, 34, 26, 22, 'lo') + R(24, 20, 14, 36, 'hi') + L('M48 45h20m-7-6 7 6-7 6', 'ac') + L('M78 34h14V20h14v36H78z', 'hi')),
    direction: () => S(L('M14 66l34-14 40 12-34 16zM14 66v5l40 14v-5M88 64v5L54 85', 'bd') + L('M50 58V14m-10 12 10-12 10 12', 'ac th')),
    reverse: () => S(L('M42 74V18m-11 12 11-12 11 12', 'ln') + L('M80 16v56m-11-12 11 12 11-12', 'ac th')),
    degree: () => S(T(60, 60, '90°', 'xx')),
    ruler: () => S(R(8, 26, 104, 38, 'fr', 2) + R(36.6, 26, 9.4, 38, 'hi') + [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => L(`M${13 + i * 9.4} 26v${i % 5 ? 10 : 18}`)).join('') + T(13, 58, '0', 's') + T(60, 58, '5', 's') + T(107, 58, '10', 's') + T(41, 80, '1 mm', 'a')),
    unit: () => S(R(22, 12, 76, 20, 'hi', 2) + R(22, 35, 76, 20, 'fr', 2) + R(22, 58, 76, 20, 'fr', 2) + T(60, 27, 'mm') + T(60, 50, 'cm') + T(60, 73, 'inch')),
    flat: () => S(L('M14 32l24-14h70l-24 14zM14 32v4h70v-4M84 36l24-14v-4', 'hi') + L('M14 66q12-16 24 0t24 0 24 0 22-4') + L('M96 52l14 26M110 52L96 78', 'ln')),
    relation: () => S(L('M20 30h76') + L('M20 62h76') + L('M58 34v24m-5-6 5 6 5-6M53 40l5-6 5 6', 'ac') + R(80, 36, 24, 20, 'hi', 3) + L('M88 51l3-10M94 51l3-10', 'ac')),
    plus: () => S(R(18, 28, 34, 34, 'fr', 2) + L('M60 45h20M70 35v20', 'ac th') + R(88, 34, 22, 22, 'hi', 2)),
    vertex: () => S(L('M60 12l38 18v32L60 82 22 62V30zM22 30l38 18 38-18M60 48v34', 'fr') + '<circle cx="60" cy="48" r="7" class="hi"/>' + L('M60 48v0', 'ac')),
    first: () => S(['1', '2', '3'].map((t, i) => `<circle cx="${28 + i * 32}" cy="45" r="12" class="${i ? 'lo' : 'hi'}"/>` + T(28 + i * 32, 50, t)).join('') + L('M42 45h4M74 45h4', 'ln')), undo: () => S(L('M44 26L26 42l18 16M28 42h42a18 18 0 0 1 0 36H56', 'ac th')), redo: () => S(L('M76 26l18 16-18 16M92 42H50a18 18 0 0 0 0 36h14', 'ac th'))
  };
  window.PICS = P;
  /* картинка по записи из словаря: i:значок, s:рисунок, 3:сетка@вид@имя=цвет */
  window.pic = function (p, w, h) {
    if (!p || p === '-') return ''; const k = p[0], v = p.slice(2);
    if (k === 'i') return icon(v, 'bigi'); if (k === 's') return P[v] ? P[v]() : `<b>?${v}</b>`;
    if (k === '3') { const [m, view, marks] = v.split('@'), M = Object.fromEntries((marks || '').split(',').filter(Boolean).map(x => x.split('='))); const sc = window.SC && SC[m] ? SC[m] : { mesh: window.MESH && MESH[m] }; if (!sc.mesh && !sc.lines) return `<b>?${m}</b>`; return `<img alt="" src="${Viewer.thumb({ ...sc, mesh: typeof sc.mesh === 'string' ? MESH[sc.mesh] : sc.mesh }, view || 'iso', w || 200, h || 150, M)}">`; }
    return '';
  };
})();
