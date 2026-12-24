/* Учебное хранилище: папки, файлы, карты данных, ссылки и история. Всё придумано для уроков 19.19–19.25.
   Файл: [папка, имя, {num, desc, mat, proj}, 'ссылки; +свои ссылки', [[версия или состояние, кто, когда, комментарий]…], {l – версия на диске, by – кто взял, mesh/pic/svg – картинка}] */
(function () {
  'use strict';
  const A = 'Anna', M = 'Mark', PS = 'Projects/Phone Stand', DL = 'Projects/Desk Lamp', WS = 'Projects/Workshop', PIN = 'Library/Pins', SCR = 'Library/Screws';
  const st = 'Plain Carbon Steel', al = '1060 Alloy', d = n => `${n} Nov 2026`, v1 = (u, n) => [1, u, d(n), 'First version'], ok = (u, a, b) => [v1(u, a), ['Approved', M, d(b), 'Released']];
  const P = 'Phone Stand', L = 'Desk Lamp', W = 'Workshop', pinm = { mesh: 'ps_pin' }, scm = { mesh: 'pd_screw' };
  const stand = () => ({
    vault: 'Vault', dirs: ['Library', PIN, SCR, 'Projects', DL, PS, WS], local: [PS], open: '', next: 201, favs: [],
    files: [
      [PS, 'Phone Stand.SLDASM', { num: 'PS-100', desc: 'Phone stand', proj: P }, 'Base.SLDPRT;Arm.SLDPRT;Holder.SLDPRT;Pin 6x24.SLDPRT*2', [v1(A, 2), [2, A, d(9), 'Added the holder'], [3, M, d(20), 'Changed the angle to 75 degrees']], { pic: 'ps.50' }],
      [PS, 'Phone Stand.SLDDRW', { num: 'PS-100', desc: 'Assembly drawing', proj: P }, 'Phone Stand.SLDASM', [v1(A, 10), [2, M, d(20), 'Updated the angle']], { svg: 'stand' }],
      [PS, 'Base.SLDPRT', { num: 'PS-101', desc: 'Base', mat: st, proj: P }, '', [v1(A, 2), [2, A, d(6), 'Changed the corner radius to 8 mm']], { mesh: 'ps_base' }],
      [PS, 'Base.SLDDRW', { num: 'PS-101', desc: 'Part drawing', proj: P }, 'Base.SLDPRT', [v1(A, 7)], { svg: 'base' }],
      [PS, 'Base.DXF', { num: 'PS-101', desc: 'Laser cutting file', proj: P }, '', [v1(A, 8)], { svg: 'dxf' }],
      [PS, 'Arm.SLDPRT', { num: 'PS-102', desc: 'Arm', mat: 'ABS', proj: P }, '', [v1(A, 2), [2, A, d(5), 'Added two holes'], [3, M, d(18), 'Removed one hole']], { mesh: 'pd_arm3', vm: { 1: 'pd_arm1', 2: 'ps_arm', 3: 'pd_arm3' }, l: 2 }],
      [PS, 'Arm.SLDDRW', { num: 'PS-102', desc: 'Part drawing', proj: P }, 'Arm.SLDPRT', [v1(A, 7)], { svg: 'arm' }],
      [PS, 'Holder.SLDPRT', { num: 'PS-103', desc: 'Holder', mat: 'ABS', proj: P }, '', [v1(A, 3), [2, M, d(12), 'Added the slot for the cable']], { mesh: 'ps_holder', view: 'iso' }],
      [PS, 'Holder.SLDDRW', { num: 'PS-103', desc: 'Part drawing', proj: P }, 'Holder.SLDPRT', [v1(A, 7)], { svg: 'holder' }],
      [PIN, 'Pin 6x24.SLDPRT', { num: 'ST-624', desc: 'Pin', mat: st, drawn: M }, '', ok(M, 1, 2), { ...pinm, l: 1 }],
      [PIN, 'Pin 6x30.SLDPRT', { num: 'ST-630', desc: 'Pin', mat: st, drawn: M }, '', ok(M, 1, 2), pinm],
      [PIN, 'Pin 8x40.SLDPRT', { num: 'ST-840', desc: 'Pin', mat: st, drawn: M }, '', ok(M, 1, 2), pinm],
      [SCR, 'Screw M4x12.SLDPRT', { num: 'ST-412', desc: 'Screw', mat: st, drawn: M }, '', ok(M, 1, 2), scm],
      [SCR, 'Screw M4x20.SLDPRT', { num: 'ST-420', desc: 'Screw', mat: st, drawn: M }, '', ok(M, 1, 2), scm],
      [SCR, 'Screw M6x16.SLDPRT', { num: 'ST-616', desc: 'Screw', mat: st, drawn: M }, '', ok(M, 1, 2), scm],
      [DL, 'Desk Lamp.SLDASM', { num: 'DL-100', desc: 'Desk lamp', proj: L }, 'Lamp Base.SLDPRT;Lamp Arm.SLDPRT;Shade.SLDPRT;Pin 6x24.SLDPRT*2;Screw M4x12.SLDPRT*4', [v1(M, 11), ['Approved', A, d(16), 'Released']], { pic: 'ld.all' }],
      [DL, 'Desk Lamp.SLDDRW', { num: 'DL-100', desc: 'Assembly drawing', proj: L }, 'Desk Lamp.SLDASM', ok(M, 12, 16), { svg: 'lamp' }],
      [DL, 'Lamp Base.SLDPRT', { num: 'DL-101', desc: 'Lamp base', mat: st, proj: L }, '', ok(M, 11, 16), { mesh: 'pd_lbase' }],
      [DL, 'Lamp Arm.SLDPRT', { num: 'DL-102', desc: 'Lamp arm', mat: al, proj: L }, '', ok(M, 11, 16), { mesh: 'pd_larm' }],
      [DL, 'Shade.SLDPRT', { num: 'DL-103', desc: 'Shade', mat: al, proj: L }, '', [v1(M, 11), [2, A, d(14), 'Changed the diameter to 96 mm'], ['Approved', M, d(16), 'Released']], { mesh: 'pd_shade' }],
      [WS, 'V-Block.SLDPRT', { num: 'WS-101', desc: 'V-block', mat: st, proj: W }, '', [v1(A, 4), ['Waiting for Approval', A, d(19), 'Please check']], { mesh: 'vblock.chamfer' }],
      [WS, 'V-Block.SLDDRW', { num: 'WS-101', desc: 'Part drawing', proj: W }, 'V-Block.SLDPRT', [v1(A, 5), ['Waiting for Approval', A, d(19), 'Please check']], { svg: 'vblock' }],
      [WS, 'Knob.SLDPRT', { num: 'WS-102', desc: 'Knob', mat: 'ABS', proj: W }, '', [v1(A, 4)], { mesh: 'knob.hole' }],
      [WS, 'Handle.SLDPRT', { num: 'WS-103', desc: 'Handle', mat: al, proj: W }, '', [v1(A, 4)], { mesh: 'handle.hole' }],
      [WS, 'Heat Sink.SLDPRT', { num: 'WS-104', desc: 'Heat sink', mat: al, proj: W }, '', [v1(M, 6)], { mesh: 'heatsink.hole' }]
    ]
  });
  /* переделать набор: файлы по имени, новые файлы, порядок в папке */
  const mk = f => { const v = stand(), F = n => v.files.find(x => x[1] === n), o = (n, p) => { const x = F(n); x[5] = { ...x[5], ...p }; }; f(v, F, o); return v; };
  const by = (o, who, L) => L.forEach(n => o(n, { by: who }));
  // рычаг уже исправлен: версия 4 такая же, как 2
  const good = (F, o) => { F('Arm.SLDPRT')[4].push([4, 'You', d(23), 'Two holes again']); o('Arm.SLDPRT', { mesh: 'ps_arm', l: 4, vm: { 1: 'pd_arm1', 2: 'ps_arm', 3: 'pd_arm3', 4: 'ps_arm' } }); };
  // 19.23: рычаг 50 -> 60 мм. step 0 – до изменения, 1 – файлы изменены и лежат у вас, 2 – возвращены новыми версиями
  const FOUR = ['Arm.SLDPRT', 'Arm.SLDDRW', 'Phone Stand.SLDASM', 'Phone Stand.SLDDRW'];
  const arm60 = (F, o, step) => {
    good(F, o); F('Arm.SLDPRT')[2].desc = F('Arm.SLDDRW')[2].desc = 'Arm, 50 mm'; if (!step) return;
    o('Arm.SLDPRT', { mesh: 'pd_arm60' }); o('Arm.SLDDRW', { svg: 'arm60', vp: { 1: 'arm' } }); o('Phone Stand.SLDASM', { pic: 'ps.60', vp: { 1: 'ps.50', 2: 'ps.50', 3: 'ps.50' } }); o('Phone Stand.SLDDRW', { svg: 'stand60', vp: { 1: 'stand', 2: 'stand' } });
    if (step === 1) return FOUR.forEach(n => o(n, { by: 'me', mod: 1 }));
    F('Arm.SLDPRT')[2].desc = 'Arm, 60 mm'; FOUR.forEach(n => { const x = F(n), v = Math.max(...x[4].map(h => +h[0] || 0)) + 1; x[4].push([v, 'You', d(26), 'Made the arm 10 mm longer']); const p = x[5]; o(n, p.mesh ? { l: v, vm: { ...p.vm, [v]: p.mesh } } : { l: v, vp: { ...p.vp, [v]: p.pic || p.svg } }); });
  };
  window.VLT = {
    tour: stand(),
    stand: mk((v, F, o) => { v.open = PS; o('Holder.SLDPRT', { by: M }); }),
    find: mk((v, F, o) => { good(F, o); o('Holder.SLDPRT', { by: M }); o('Knob.SLDPRT', { by: A }); v.files.push([PS, 'Rubber Pad.SLDPRT', { num: '', desc: 'Rubber pad', mat: '', proj: P, drawn: 'You' }, '', [], { priv: 1, by: 'me', l: 1 }], [WS, 'Cable Clip.SLDPRT', { num: '', desc: 'Cable clip', mat: 'ABS', proj: W, drawn: 'You' }, '', [], { priv: 1, by: 'me', l: 1 }]); }),
    refs: mk((v, F, o) => { good(F, o); v.open = PS; F('Base.SLDPRT')[3] = '+Base old.DXF'; v.files.push([PS, 'Base old.DXF', { num: 'PS-101', desc: 'Old laser cutting file', proj: P }, '', [v1(A, 3)], { svg: 'dxfold' }]); }),
    refs2: mk((v, F, o) => { good(F, o); v.open = PS; F('Base.SLDPRT')[3] = '+Base old.DXF;+Base.DXF'; F('Base.SLDPRT')[4].push([3, 'You', d(23), 'Added the DXF file']); o('Base.SLDPRT', { l: 3 }); v.files.push([PS, 'Base old.DXF', { num: 'PS-101', desc: 'Old laser cutting file', proj: P }, '', [v1(A, 3)], { svg: 'dxfold' }]); }),
    // плафон переложили мимо PDM: ссылка в лампе потерялась
    lost: mk((v, F, o) => { good(F, o); v.open = DL; F('Shade.SLDPRT')[0] = WS; ['Desk Lamp.SLDASM', 'Desk Lamp.SLDDRW', 'Lamp Base.SLDPRT', 'Lamp Arm.SLDPRT', 'Shade.SLDPRT'].forEach(n => { F(n)[4] = F(n)[4].filter(z => z[0] !== 'Approved'); }); F('Desk Lamp.SLDASM')[3] = F('Desk Lamp.SLDASM')[3].replace('Shade.SLDPRT', '!Shade.SLDPRT'); }),
    tree: mk((v, F, o) => { good(F, o); v.open = PS; }),
    move: mk((v, F, o) => { good(F, o); v.open = PS; }),
    flow: mk((v, F, o) => { arm60(F, o, 0); v.open = PS; }),
    flow1: mk((v, F, o) => { arm60(F, o, 1); v.open = PS; }),
    flow2: mk((v, F, o) => { arm60(F, o, 2); v.open = PS; }),
    // проверяющий сверяет чертёж с картой: в карте детали записан не тот материал
    review: mk((v, F, o) => { arm60(F, o, 2); v.local = [PS, WS]; F('V-Block.SLDPRT')[2].mat = al; }),
    // 19.25: экзамен. У лампы есть чертёж рычага, в карте рычага записана длина
    exam: mk((v, F, o) => { good(F, o); v.local = []; F('Lamp Arm.SLDPRT')[2].desc = 'Lamp arm, 180 mm'; v.files.push([DL, 'Lamp Arm.SLDDRW', { num: 'DL-102', desc: 'Part drawing', proj: L }, 'Lamp Arm.SLDPRT', ok(M, 12, 16), { svg: 'larm' }]); }),
    // у ручки не заполнен материал
    knob: mk((v, F, o) => { arm60(F, o, 2); v.open = WS; F('Knob.SLDPRT')[2].mat = ''; F('Knob.SLDPRT')[4] = [v1(A, 4)]; })
  };
})();
