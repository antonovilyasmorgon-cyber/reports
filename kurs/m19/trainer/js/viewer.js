/* Объёмная модель: показать, повернуть, нажать на грань, ребро или точку. Без чужих библиотек, чистый WebGL.
   Оси как в SOLIDWORKS: Y вверх, Z на зрителя. Размеры в сетке в сотых долях миллиметра. */
(function () {
  'use strict';
  const VS = `attribute vec3 p;attribute vec3 n;uniform mat4 M;uniform mat3 R;varying vec3 N;
    void main(){N=R*n;gl_Position=M*vec4(p,1.);}`;
  const FS = `precision mediump float;varying vec3 N;uniform vec4 c;uniform float lit;
    void main(){vec3 n=normalize(N);float a=max(dot(n,normalize(vec3(-.35,.75,.75))),0.);float b=max(dot(n,normalize(vec3(.8,-.1,.45))),0.);
    float l=mix(1.,.47+.52*a+.07*b,lit);gl_FragColor=vec4(c.rgb*l,c.a);}`;
  // линия толщиной в пиксели: каждый отрезок - прямоугольник на экране
  const LV = `attribute vec3 a;attribute vec3 b;attribute vec2 s;uniform mat4 M;uniform vec2 vp;uniform float w;uniform float z;
    void main(){vec4 A=M*vec4(a,1.),B=M*vec4(b,1.);vec2 d=(B.xy-A.xy)*vp;float L=length(d);d=L>1e-4?d/L:vec2(1.,0.);
    vec4 q=s.y<.5?A:B;vec2 o=vec2(-d.y,d.x)*s.x*w+(s.y<.5?-d:d)*w*.5;q.xy+=o/vp;q.z-=z;gl_Position=q;}`;
  const LF = `precision mediump float;uniform vec4 c;void main(){gl_FragColor=c;}`;
  const VIEWS = { front: [0, 0], back: [180, 0], right: [-90, 0], left: [90, 0], top: [0, 90], bottom: [0, -90], iso: [-45, 35.264], iso2: [45, 35.264], isob: [135, 30], nice: [-32, 26], nice2: [30, 26], low: [-28, 14], n60: [180, 30], isol: [45, 35.264], under: [-45, -30], expl: [-70, 22] };
  const rad = d => d * Math.PI / 180;
  function program(gl, v, f) {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
      const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h);
      if (!gl.getShaderParameter(h, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(h));
      gl.attachShader(p, h);
    }
    gl.linkProgram(p); return p;
  }
  function hex(c) { // '#rrggbb' или 'rgb(…)' -> 0..1
    c = c.trim(); let m = c.match(/^#(..)(..)(..)$/); if (m) return m.slice(1, 4).map(x => parseInt(x, 16) / 255);
    m = c.match(/^#(.)(.)(.)$/); if (m) return m.slice(1, 4).map(x => parseInt(x + x, 16) / 255);
    m = c.match(/[\d.]+/g); return m ? m.slice(0, 3).map(x => x / 255) : [.5, .5, .5];
  }
  /* сборка: [[сетка, имя, положение (9 чисел поворота и 3 сдвига) | 0, цвет]] -> одна сетка; у грани два имени: arm.hole и arm */
  const PCOL = { base: '#b9c3cc', arm: '#c9acd9', holder: '#a6d1c9', pin: '#87929b', phone: '#4a5560' };
  const deep = c => '#' + hex(c).map(v => Math.round(v * 165).toString(16).padStart(2, '0')).join(''); // срез темнее своей детали
  const place = (m, a, k, t, out) => { for (let i = 0; i < a.length; i += 3) { const x = a[i], y = a[i + 1], z = a[i + 2]; for (let r = 0; r < 3; r++) out[k + i + r] = m ? m[r * 3] * x + m[r * 3 + 1] * y + m[r * 3 + 2] * z + (t ? m[9 + r] * 100 : 0) : a[i + r]; } };
  function join(parts) {
    const J = { v: [], vn: [], f: [], e: [], pt: [], parts: [] };
    for (const [nm, n, m, col] of parts) {
      const q = window.MESH && MESH[nm]; if (!q) { console.error('нет сетки', nm); continue; } const b = J.v.length / 3, P = { n, q, m: m || null, v: J.v.length, e: J.e.length }; J.parts.push(P); const al = x => (x.all || (x.n ? [x.n] : [])).map(k => n + '.' + k).concat(n);
      J.v.length += q.v.length; J.vn.length += q.vn.length; place(m, q.v, P.v, 1, J.v); place(m, q.vn, P.v, 0, J.vn);
      q.f.forEach(f => J.f.push({ ...f, t: f.t.map(i => i + b), n: al(f)[0], all: al(f), col: f.n === 'cut' ? deep(col || PCOL[n.replace(/\d+$/, '')] || '#c3cad0') : col || PCOL[n.replace(/\d+$/, '')] })); q.e.forEach(e => { const p = new Array(e.p.length); place(m, e.p, 0, 1, p); J.e.push({ ...e, p, n: al(e)[0], all: al(e) }); });
    }
    return J;
  }
  /* сдвинуть одну деталь собранной сетки */
  function shift(J, n, m) { const P = J.parts.find(p => p.n === n); if (!P) return; P.m = m; place(m, P.q.v, P.v, 1, J.v); place(m, P.q.vn, P.v, 0, J.vn); P.q.e.forEach((e, i) => place(m, e.p, 0, 1, J.e[P.e + i].p)); }
  /* сцена по описанию: имя сетки или список деталей -> готовая сетка */
  const I12 = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0];
  function quat(m) { const [a, b, c, d, e, f, g, h, i] = m, t = a + e + i; if (t > 0) { const s = Math.sqrt(t + 1) * 2; return [s / 4, (h - f) / s, (c - g) / s, (d - b) / s]; } if (a > e && a > i) { const s = Math.sqrt(1 + a - e - i) * 2; return [(h - f) / s, s / 4, (b + d) / s, (c + g) / s]; } if (e > i) { const s = Math.sqrt(1 + e - a - i) * 2; return [(c - g) / s, (b + d) / s, s / 4, (f + h) / s]; } const s = Math.sqrt(1 + i - a - e) * 2; return [(d - b) / s, (c + g) / s, (f + h) / s, s / 4]; }
  function unquat(q) { const L = Math.hypot(...q) || 1, [w, x, y, z] = q.map(v => v / L); return [1 - 2 * (y * y + z * z), 2 * (x * y - w * z), 2 * (x * z + w * y), 2 * (x * y + w * z), 1 - 2 * (x * x + z * z), 2 * (y * z - w * x), 2 * (x * z - w * y), 2 * (y * z + w * x), 1 - 2 * (x * x + y * y)]; }
  function uses(sc) { // лист чертежа собирают из кусков: use – имена
    const o = { ...sc, lines: [], ink: [], texts: [], planes: [], pts: [], dims: [] }; const add = q => { for (const k of ['lines', 'ink', 'texts', 'planes', 'pts', 'dims']) if (q[k]) o[k] = o[k].concat(q[k]); };
    sc.use.forEach(n => { const q = (window.SC || {})[n]; if (!q) { console.error('нет куска', n); return; } add(q); }); add(sc); delete o.use; return o;
  }
  const resolve = sc => sc.use ? resolve(uses(sc)) : ({ ...sc, mesh: sc.parts ? join(sc.parts) : typeof sc.mesh === 'string' ? (window.MESH || {})[sc.mesh] : sc.mesh });
  class Viewer {
    constructor(box, opt = {}) {
      this.box = box; this.opt = opt;
      this.cv = document.createElement('canvas'); this.cv.className = 'v3d'; this.cv.tabIndex = 0;
      this.cv.setAttribute('role', 'img'); this.cv.setAttribute('aria-label', opt.label || 'Объёмная модель');
      this.ov = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); this.ov.setAttribute('class', 'v3o');
      box.append(this.cv, this.ov);
      const gl = this.gl = this.cv.getContext('webgl', { antialias: true, alpha: true, preserveDrawingBuffer: !!opt.keep });
      this.ok = !!gl;
      this.yaw = -45; this.pitch = 35.264; this.zoom = 1; this.pan = [0, 0]; this.c = [0, 0, 0]; this.rad = 50;
      this.mesh = null; this.lines = []; this.pts = []; this.dims = []; this.planes = []; this.marks = []; this.texts = []; this.ink = []; this.mks = []; this.my = null; this.tg = {}; this.pen = null; this.hl = {}; this.hover = null; this.filter = null;
      if (!gl) { box.classList.add('no3d'); return; }
      this.pf = program(gl, VS, FS); this.pl = program(gl, LV, LF);
      this.u = (p, n) => (p['$' + n] = p['$' + n] || gl.getUniformLocation(p, n));
      this.at = (p, n) => { const k = '@' + n; if (p[k] === undefined) p[k] = gl.getAttribLocation(p, n); return p[k]; };
      this.buf = {}; this.events();
      new ResizeObserver(() => this.draw()).observe(box);
      this.colors();
    }
    colors() {
      const s = getComputedStyle(this.box), v = (n, d) => hex(s.getPropertyValue(n) || d);
      this.col = { part: v('--part', '#c3cad0'), edge: v('--pedge', '#20262b'), sel: v('--psel', '#4a90d9'), hov: v('--phov', '#f0a04b'), good: v('--pgood', '#3fa66b'), bad: v('--pbad', '#d9534f'), under: v('--punder', '#2b6fd1'), full: v('--pfull', '#111111'), over: v('--pover', '#c79a00'), plane: v('--pplane', '#7aa7d6'), constr: v('--pconstr', '#8a6d3b'), thin: v('--pthin', '#4a545c'), blue: v('--sw-a', '#0b63a5'), paper: v('--card', '#ffffff') };
      this.draw();
    }
    /* scene: {mesh, lines:[{p:[…],n,c,d}], pts:[{p,n}], dims:[…], planes:[…]} */
    set(sc, keep) {
      this.mesh = sc.mesh || null; this.lines = sc.lines || []; this.pts = (sc.pts || []).concat(this.mesh && this.mesh.pt || []); this.dims = sc.dims || []; this.planes = sc.planes || []; this.ink = sc.ink || []; this.marks = sc.marks || []; this.mks = sc.mks || []; this.my = null; this.tg = sc.tg || {}; this.ring = null; this.offm = this.offm || new Set();
      this.rub = null; this.hs = null; this.hl = {}; this.hover = null; this.alpha = sc.alpha || 1; this.flat = !!sc.flat; this.grab = sc.grab || null; this.texts = sc.texts || []; this.tm = null; this.tri = sc.tri ? { p: sc.tri, d: [0, 0, 0] } : null; cancelAnimationFrame(this.ag); cancelAnimationFrame(this.ab);
      if (this.gl) this.upload();
      if (!keep) this.fit(sc.box); else this.draw();
      return this;
    }
    fit(b) {
      let lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      const add = a => { for (let i = 0; i < a.length; i += 3) for (let k = 0; k < 3; k++) { const q = a[i + k] / 100; if (q < lo[k]) lo[k] = q; if (q > hi[k]) hi[k] = q; } };
      if (b) { lo = b.slice(0, 3); hi = b.slice(3, 6); } else {
        if (this.mesh) add(this.mesh.v);
        this.lines.forEach(l => add(l.p)); this.pts.forEach(l => add(l.p)); this.planes.forEach(l => add(l.p));
        if (lo[0] > hi[0]) { lo = [-40, -40, -40]; hi = [40, 40, 40]; }
      }
      this.c = [0, 1, 2].map(k => (lo[k] + hi[k]) / 2); this.rad = Math.max(8, Math.hypot(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / 2);
      this.bb = [lo, hi]; this.zoom = 1; this.pan = [0, 0]; this.draw();
    }
    /* детали плавно едут из прежнего положения в новое: was – {имя: матрица} */
    glide(was, ms = 650) {
      const J = this.mesh; if (!J || !J.parts || window.__fast || matchMedia('(prefers-reduced-motion:reduce)').matches) return;
      const L = J.parts.filter(p => was[p.n]).map(p => ({ n: p.n, a: was[p.n], b: (p.m || I12).slice() })).filter(q => q.a.some((v, i) => Math.abs(v - q.b[i]) > 1e-3)); if (!L.length) return;
      L.forEach(q => { q.p = quat(q.a); q.q = quat(q.b); if (q.p.reduce((s, v, i) => s + v * q.q[i], 0) < 0) q.q = q.q.map(v => -v); }); const t0 = performance.now();
      const step = t => { let k = Math.min(1, Math.max(0, (t - t0) / ms)); const e = k * k * (3 - 2 * k); L.forEach(q => { const m = k < 1 ? unquat(q.p.map((v, i) => v + (q.q[i] - v) * e)).concat([9, 10, 11].map(i => q.a[i] + (q.b[i] - q.a[i]) * e)) : q.b; shift(J, q.n, m); }); this.tm = null; this.upload(); this.draw(); if (k < 1) this.ag = requestAnimationFrame(step); }; step(t0); this.ag = requestAnimationFrame(step);
    }
    /* рамка кадра меняется плавно: old – прежний габарит */
    refit(old, ms = 650) {
      if (window.__fast || matchMedia('(prefers-reduced-motion:reduce)').matches) return; const nb = this.bb, t0 = performance.now(); cancelAnimationFrame(this.ab);
      const step = t => { let k = Math.min(1, Math.max(0, (t - t0) / ms)); k = k * k * (3 - 2 * k); this.bb = [0, 1].map(j => old[j].map((v, i) => v + (nb[j][i] - v) * k)); this.c = [0, 1, 2].map(i => (this.bb[0][i] + this.bb[1][i]) / 2); this.rad = Math.max(8, Math.hypot(...[0, 1, 2].map(i => this.bb[1][i] - this.bb[0][i])) / 2); this.draw(); if (k < 1) this.ab = requestAnimationFrame(step); }; step(t0); this.ab = requestAnimationFrame(step);
    }
    view(name, anim) {
      const [y, p] = Array.isArray(name) ? name : VIEWS[name]; cancelAnimationFrame(this.an);
      if (!anim || matchMedia('(prefers-reduced-motion:reduce)').matches) { this.yaw = y; this.pitch = p; this.pan = [0, 0]; this.draw(); return; }
      const y0 = this.yaw, p0 = this.pitch, q0 = this.pan.slice(), z0 = this.zoom; let d = ((y - y0 + 540) % 360) - 180; const t0 = performance.now();
      const step = t => { let k = Math.min(1, (t - t0) / 450); k = k * k * (3 - 2 * k); this.yaw = y0 + d * k; this.pitch = p0 + (p - p0) * k; this.pan = q0.map(v => v * (1 - k)); this.zoom = z0 + (1 - z0) * k; this.draw(); if (k < 1) this.an = requestAnimationFrame(step); };
      this.an = requestAnimationFrame(step);
    }
    size() {
      const r = this.box.getBoundingClientRect(), d = this.opt.dpr || Math.min(2.5, devicePixelRatio || 1);
      this.w = r.width; this.h = r.height; this.dpr = d; const W = Math.round(r.width * d), H = Math.round(r.height * d);
      if (this.cv.width !== W || this.cv.height !== H) { this.cv.width = W; this.cv.height = H; }
      return W > 0 && H > 0;
    }
    matrix() {
      const cy = Math.cos(rad(this.yaw)), sy = Math.sin(rad(this.yaw)), cp = Math.cos(rad(this.pitch)), sp = Math.sin(rad(this.pitch));
      // строки: вправо, вверх, на зрителя
      this.R = [[cy, 0, sy], [sp * sy, cp, -sp * cy], [-cp * sy, sp, cp * cy]];
      const m = this.opt.margin || 1.08; let hw = 0, hh = 0;
      if (this.bb) { // вписать габарит в экран
        const [lo, hi] = this.bb;
        for (let i = 0; i < 8; i++) { const q = [i & 1 ? hi[0] : lo[0], i & 2 ? hi[1] : lo[1], i & 4 ? hi[2] : lo[2]].map((v, k) => v - this.c[k]); hw = Math.max(hw, Math.abs(dot(this.R[0], q))); hh = Math.max(hh, Math.abs(dot(this.R[1], q))); }
      } else hw = hh = this.rad;
      const pad = this.opt.pad || 26, s = this.s = this.zoom * Math.min((this.w / 2 - pad) / (hw * m), (this.h / 2 - pad) / (hh * m)); // пикселей на мм
      const ax = 2 * s / this.w, ay = 2 * s / this.h, az = 1 / (this.rad * 3), R = this.R, c = this.c;
      const t = R.map(r => -dot(r, c));
      this.M = new Float32Array([ax * R[0][0], ay * R[1][0], -az * R[2][0], 0, ax * R[0][1], ay * R[1][1], -az * R[2][1], 0, ax * R[0][2], ay * R[1][2], -az * R[2][2], 0, ax * t[0] + this.pan[0] * 2 / this.w, ay * t[1] + this.pan[1] * 2 / this.h, -az * t[2], 1]);
      this.N = new Float32Array([R[0][0], R[1][0], R[2][0], R[0][1], R[1][1], R[2][1], R[0][2], R[1][2], R[2][2]]);
    }
    proj(p) { const q = [p[0] - this.c[0], p[1] - this.c[1], p[2] - this.c[2]]; return [this.w / 2 + dot(this.R[0], q) * this.s + this.pan[0], this.h / 2 - dot(this.R[1], q) * this.s - this.pan[1], dot(this.R[2], q)]; }
    unproj(x, y) { const a = (x - this.w / 2 - this.pan[0]) / this.s, b = (this.h / 2 - y - this.pan[1]) / this.s; return [0, 1, 2].map(k => +(this.c[k] + this.R[0][k] * a + this.R[1][k] * b).toFixed(3)); }
    /* конец линии от руки: что она обвела и куда пришла */
    inked(L) {
      const near = Math.max(30, this.w * .05), on = [], to = []; let far = 0; for (const [n, p] of Object.entries(this.tg)) {
        const q = this.proj(p); let a = 0, r = 0; for (let i = 0; i < L.length; i++) { const u = [L[i][0] - q[0], L[i][1] - q[1]]; r += Math.hypot(...u) / L.length; if (i) { const w = [L[i - 1][0] - q[0], L[i - 1][1] - q[1]]; a += Math.atan2(w[0] * u[1] - w[1] * u[0], w[0] * u[0] + w[1] * u[1]); } }
        if (Math.abs(a) > 4.4 && r > 7 && r < Math.min(this.w, this.h) * .42) on.push(n); if ([L[0], L[L.length - 1]].some(e => Math.hypot(e[0] - q[0], e[1] - q[1]) < near) && Math.abs(a) < 2.5) to.push(n);
      }
      for (const e of L) far = Math.max(far, Math.hypot(e[0] - L[0][0], e[1] - L[0][1])); return { on, to, far };
    }
    /* повернуть модель к пометке, как команда Orient */
    orient(n) { const m = this.mks.concat(this.my || []).find(q => q.n === n); if (!m) return; if (m.box) { const old = this.bb; this.fit(m.box); if (old) this.refit(old, 450); } else if (m.z) { this.tz = [m.z, m.pn]; } this.view(m.v, true); if (m.z) { const k = window.__fast || matchMedia('(prefers-reduced-motion:reduce)').matches; const set = () => { this.zoom = m.z; this.pan = m.pn.slice(); this.draw(); }; if (k) { cancelAnimationFrame(this.an); this.yaw = m.v[0]; this.pitch = m.v[1]; set(); } else setTimeout(set, 470); } }
    upload() {
      const gl = this.gl, mk = (k, a, T) => { this.buf[k] = this.buf[k] || gl.createBuffer(); const t = T || gl.ARRAY_BUFFER; gl.bindBuffer(t, this.buf[k]); gl.bufferData(t, a, gl.STATIC_DRAW); };
      const m = this.mesh; this.fr = [];
      if (m) {
        mk('v', new Float32Array(m.v.map(x => x / 100))); mk('n', new Float32Array(m.vn.map(x => x / 100)));
        const ix = []; m.f.forEach((f, i) => { this.fr.push([ix.length, f.t.length]); for (const q of f.t) ix.push(q); }); mk('i', new Uint16Array(ix), gl.ELEMENT_ARRAY_BUFFER); this.ni = ix.length;
      }
      const seg = (a, d) => { // ломаная -> прямоугольники
        for (let i = 0; i + 5 < a.length; i += 3) {
          const A = [a[i] / 100, a[i + 1] / 100, a[i + 2] / 100], B = [a[i + 3] / 100, a[i + 4] / 100, a[i + 5] / 100];
          let parts = [[0, 1]]; if (d) { const L = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), n = Math.max(1, Math.round(L / (d === 2 ? 3.6 : 6))); parts = []; for (let k = 0; k < n; k++) { parts.push([k / n, (k + (d === 2 ? .66 : .62)) / n]); if (d !== 2) parts.push([(k + .76) / n, (k + .86) / n]); } }
          for (const [u, v] of parts) { const P = A.map((q, k) => q + (B[k] - q) * u), Q = A.map((q, k) => q + (B[k] - q) * v); for (const [x, y] of [[-1, 0], [1, 0], [1, 1], [-1, 0], [1, 1], [-1, 1]]) L.push(...P, ...Q, x, y); }
        }
      };
      let L = []; this.er = []; if (m) m.e.forEach(e => { const a = L.length / 8; seg(e.p); this.er.push([a, L.length / 8 - a]); }); mk('e', new Float32Array(L));
      L = []; this.lr = []; this.lines.forEach(e => { const a = L.length / 8; seg(e.p, e.d); this.lr.push([a, L.length / 8 - a]); }); mk('l', new Float32Array(L));
      L = []; this.pr = []; this.planes.forEach(e => { const p = e.p.map(x => x / 100), a = L.length / 3; L.push(...p.slice(0, 9), ...p.slice(0, 3), ...p.slice(6, 12)); this.pr.push([a, 6]); }); mk('p', new Float32Array(L.length ? L : [0]));
      L = []; this.pe = []; this.planes.forEach(e => { const a = L.length / 8; seg(e.p.concat(e.p.slice(0, 3))); this.pe.push([a, L.length / 8 - a]); }); mk('q', new Float32Array(L));
    }
    draw() { if (this.rq) return; if (this.opt.now) return this.render(); this.rq = requestAnimationFrame(() => { this.rq = 0; this.render(); }); }
    render() {
      const gl = this.gl; if (!gl || !this.size()) return; this.matrix();
      gl.viewport(0, 0, this.cv.width, this.cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const C = this.col, st = n => this.hl[n], hv = this.hover;
      if (this.mesh) {
        const p = this.pf; gl.useProgram(p); gl.uniformMatrix4fv(this.u(p, 'M'), false, this.M); gl.uniformMatrix3fv(this.u(p, 'R'), false, this.N); gl.uniform1f(this.u(p, 'lit'), 1);
        const bind = (k, n) => { gl.bindBuffer(gl.ARRAY_BUFFER, this.buf[k]); const a = this.at(p, n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 0, 0); };
        bind('v', 'p'); bind('n', 'n'); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.buf.i); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.2, 1.2);
        this.mesh.f.forEach((f, i) => { const s = faceNames(f).map(st).find(Boolean); let c = s ? C[s] : C.part; if (f.col && !s) c = hex(f.col); if (hv && hv.t === 'face' && hv.i === i && !s) c = mix(C.part, C.hov, .55); gl.uniform4f(this.u(p, 'c'), ...c, this.alpha); gl.drawElements(gl.TRIANGLES, this.fr[i][1], gl.UNSIGNED_SHORT, this.fr[i][0] * 2); });
        gl.disable(gl.POLYGON_OFFSET_FILL);
      }
      if (this.planes.length) {
        const p = this.pf; gl.useProgram(p); gl.uniformMatrix4fv(this.u(p, 'M'), false, this.M); gl.uniform1f(this.u(p, 'lit'), 0); gl.bindBuffer(gl.ARRAY_BUFFER, this.buf.p); const a = this.at(p, 'p'), b = this.at(p, 'n'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 3, gl.FLOAT, false, 0, 0); gl.disableVertexAttribArray(b); gl.vertexAttrib3f(b, 0, 0, 1);
        gl.depthMask(false); this.planes.forEach((e, i) => { const s = st(e.n), h = hv && (hv.t === 'plane' || hv.t === 'area') && hv.i === i; if (e.bg) gl.uniform4f(this.u(p, 'c'), ...C.paper, 1); else if (e.a) { if (!s && !h) return; gl.uniform4f(this.u(p, 'c'), ...(s ? C[s] : C.hov), .2); } else gl.uniform4f(this.u(p, 'c'), ...(s ? C[s] : h ? C.hov : C.plane), s || h ? .42 : .2); gl.drawArrays(gl.TRIANGLES, this.pr[i][0], 6); }); gl.depthMask(true);
      }
      const p = this.pl; gl.useProgram(p); gl.uniformMatrix4fv(this.u(p, 'M'), false, this.M); gl.uniform2f(this.u(p, 'vp'), this.w / 2, this.h / 2);
      const ln = (k, R, each, z) => { if (!R || !R.length) return; gl.bindBuffer(gl.ARRAY_BUFFER, this.buf[k]); [['a', 3, 0], ['b', 3, 12], ['s', 2, 24]].forEach(([n, q, o]) => { const a = this.at(p, n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, q, gl.FLOAT, false, 32, o); }); R.forEach(([a, n], i) => { const [c, w, al] = each(i); if (!c) return; gl.uniform4f(this.u(p, 'c'), ...c, al === undefined ? 1 : al); gl.uniform1f(this.u(p, 'w'), w / 2); gl.uniform1f(this.u(p, 'z'), z || 0); gl.drawArrays(gl.TRIANGLES, a, n); }); };
      if (this.mesh) ln('e', this.er, i => { const e = this.mesh.e[i], s = faceNames(e).map(st).find(Boolean), h = hv && hv.t === 'edge' && hv.i === i; return s ? [C[s], 4.4] : h ? [C.hov, 4] : e.s ? [mix(C.edge, C.part, .62), 1] : [C.edge, this.opt.lw || 1.5]; }, .0009);
      ln('q', this.pe, i => { const e = this.planes[i]; if (e.bg) return [C.thin, 1, .5]; if (!e.a) return [C.plane, 1.4, .9]; const s = st(e.n), h = hv && hv.t === 'area' && hv.i === i; return s ? [C[s], 1.6, .95] : h ? [C.hov, 1.6, .95] : []; });
      const lc = tp => i => { const e = this.lines[i]; if (!!e.t !== tp) return []; const s = st(e.n), h = hv && hv.t === 'line' && hv.i === i; return s ? [C[s], 4.2] : h ? [C.hov, 4] : [C[e.c || 'under'], e.w || (e.d ? 1.6 : 2.3)]; }; ln('l', this.lr, lc(false), .003); if (this.lines.some(e => e.t)) { gl.disable(gl.DEPTH_TEST); ln('l', this.lr, lc(true), .003); gl.enable(gl.DEPTH_TEST); }
      this.overlay();
    }
    overlay() { // точки, размеры и подписи поверх модели
      const o = this.ov; o.setAttribute('viewBox', `0 0 ${this.w} ${this.h}`); let h = '';
      const P = a => this.proj(a), f = v => v.toFixed(1);
      this.pts.forEach((e, i) => { const q = P(e.p.map(x => x / 100)), s = this.hl[e.n], hv = this.hover && this.hover.t === 'pt' && this.hover.i === i; if (e.k === 'com') { h += `<g class="com" transform="translate(${f(q[0])} ${f(q[1])})"><circle r="10"/><path d="M0 0V-10A10 10 0 0 1 10 0ZM0 0V10A10 10 0 0 1-10 0Z"/><path class="x" d="M-15 0H15M0-15V15"/></g>`; return; } if (e.o) { h += `<g class="org ${s || ''}"><path d="M${f(q[0])} ${f(q[1])}h26m-6-4 6 4-6 4M${f(q[0])} ${f(q[1])}v-26m-4 6 4-6 4 6"/></g>`; } if (e.q) return; if (e.h) { h += `<rect class="hdl ${s || ''} ${hv || this.hs === e.n ? 'on' : ''}" x="${f(q[0] - 6)}" y="${f(q[1] - 6)}" width="12" height="12" rx="2"/>`; return; } h += `<circle class="pt ${s || ''} ${hv ? 'hov' : ''} ${e.c || ''}" cx="${f(q[0])}" cy="${f(q[1])}" r="${s || hv ? 5.5 : 3.4}"/>`; });
      this.dims.forEach((d, i) => { h += dimSvg(this, d, i); });
      this.ink.forEach(e => { let d = ''; for (let k = 0; k < e.p.length; k += 2) { const q = P([e.p[k] / 100, e.p[k + 1] / 100, 0]); d += (k ? 'L' : 'M') + f(q[0]) + ' ' + f(q[1]); } h += `<path class="ink ${e.c || ''}" d="${d}Z"/>`; });
      this.texts.forEach(e => { const q = P(e.at), z = Math.max(e.c ? 3 : 5, (e.s || 3.5) * this.s); h += `<text class="tx3 ${e.c || ''} ${this.hl[e.n] || ''}" x="${f(q[0])}" y="${f(q[1])}"${e.rot ? ` transform="rotate(${e.rot} ${f(q[0])} ${f(q[1])})"` : ''} font-size="${f(z)}" text-anchor="${e.al || 'middle'}">${e.t}</text>`; });
      if (this.rub) { const [a, b] = this.rub; h += `<path class="rub" d="M${f(a[0])} ${f(a[1])}L${f(b[0])} ${f(b[1])}"/><circle class="rub" cx="${f(b[0])}" cy="${f(b[1])}" r="6"/>`; }
      this.mks.concat(this.my || []).forEach(m => { // пометки от руки: видны только в том положении модели, в котором их рисовали
        const dy = ((this.yaw - m.v[0] + 540) % 360) - 180; if (this.offm.has(m.n) || !m.live && Math.hypot(dy, this.pitch - m.v[1]) > .8) return;
        h += `<g class="mkp ${m.c || ''}">` + m.s.map(a => { let d = ''; for (let k = 0; k < a.length; k += 3) { const q = P(a.slice(k, k + 3)); d += (k ? 'L' : 'M') + f(q[0]) + ' ' + f(q[1]); } return `<path d="${d}"/>`; }).join('') + (m.t || []).map(t => { const q = P(t.p), z = Math.max(12, Math.min(17, this.w / 34)), w = Math.min(wid(t.t, z) + 14, this.w - 8), x = Math.max(3, Math.min(this.w - w - 3, q[0])), y = Math.max(z + 6, Math.min(this.h - 8, q[1])); return `<rect x="${f(x)}" y="${f(y - z - 2)}" width="${f(w)}" height="${f(z + 11)}" rx="4"/><text x="${f(x + 7)}" y="${f(y + 1)}" style="font-size:${f(z)}px">${t.t.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</text>`; }).join('') + '</g>';
      });
      if (this.ring && this.tg[this.ring]) { const q = P(this.tg[this.ring]); h += `<circle class="ringh" cx="${f(q[0])}" cy="${f(q[1])}" r="34"/>`; }
      if (this.tri) { // стрелки трёх осей у выбранной детали
        const c = this.tri.p.map((v, k) => v + this.tri.d[k]), O = P(c); 'xyz'.split('').forEach((a, i) => { const q = this.triEnd(i, c), dx = q[0] - O[0], dy = q[1] - O[1], L = Math.hypot(dx, dy); if (L < 8) return; const u = [dx / L, dy / L]; h += `<g class="tri t${a}"><path d="M${f(O[0])} ${f(O[1])}L${f(q[0])} ${f(q[1])}"/><path class="hd" d="M${f(q[0] + u[0] * 9)} ${f(q[1] + u[1] * 9)}L${f(q[0] - u[1] * 6)} ${f(q[1] + u[0] * 6)}L${f(q[0] + u[1] * 6)} ${f(q[1] - u[0] * 6)}Z"/></g>`; }); h += `<circle class="tri0" cx="${f(O[0])}" cy="${f(O[1])}" r="5"/>`;
      }
      this.marks.forEach((m, i) => { // подпись с выноской: at – точка на детали, to – сдвиг подписи в пикселях
        const a = P(m.at), x = a[0] + m.to[0], y = a[1] + m.to[1], al = m.to[0] < -4 ? 'end' : m.to[0] > 4 ? 'start' : 'middle', dx = al === 'end' ? -5 : al === 'start' ? 5 : 0;
        h += `<g class="mk"><path d="M${f(a[0])} ${f(a[1])}L${f(x)} ${f(y)}"/><circle cx="${f(a[0])}" cy="${f(a[1])}" r="3"/>` + (m.num ? `<circle class="nbr" cx="${f(x)}" cy="${f(y)}" r="12"/><text x="${f(x)}" y="${f(y + 5)}" text-anchor="middle">${m.num}</text>` : `<text x="${f(x + dx)}" y="${f(y + (al === 'middle' ? (m.to[1] < 0 ? -6 : 16) : 5))}" text-anchor="${al}">${m.t}</text>`) + '</g>';
      });
      o.innerHTML = h;
    }
    /* красная ручка под указателем: её тянут к новому ребру */
    handle(a, t) { let b = null; this.pts.forEach(e => { if (!e.h) return; const q = this.proj(e.p.map(x => x / 100)), d = Math.hypot(q[0] - a[0], q[1] - a[1]); if (d < Math.max(12, t * 1.4) && (!b || d < b.d)) b = { n: e.n, d, q }; }); return b; }
    drop(from, q, t) { this.rub = null; this.hs = null; this.hover = null; this.draw(); const h = this.pick(q[0], q[1], t * 1.5, this.dropk); if (this.onpick) this.onpick({ kind: 'drag', from, t: h ? h.t : null, names: h ? h.names : [], x: q[0], y: q[1], tol: t }); }
    triEnd(i, c) { const e = c.slice(); e[i] += 26; return this.proj(e); }
    onTri(x, y) { if (!this.tri || !this.grab || !this.grab.ax) return false; const i = this.grab.ax.findIndex(v => Math.abs(v) > .5), c = this.tri.p.map((v, k) => v + this.tri.d[k]), A = this.proj(c), B = this.triEnd(i, c), dx = B[0] - A[0], dy = B[1] - A[1], L = dx * dx + dy * dy || 1, u = Math.max(0, Math.min(1.15, ((x - A[0]) * dx + (y - A[1]) * dy) / L)); return Math.hypot(A[0] + dx * u - x, A[1] + dy * u - y) < 13; }
    mark(names, how) { [].concat(names).forEach(n => { if (how) this.hl[n] = how; else delete this.hl[n]; }); this.draw(); }
    clear() { this.hl = {}; this.draw(); }
    /* что под точкой экрана: вершина, линия эскиза, ребро, грань, плоскость, размер */
    pick(x, y, tol = 8, want) {
      if (!this.gl || !this.mesh && !this.lines.length && !this.pts.length && !this.planes.length) return null; this.size(); this.matrix();
      const dm = this.dims.findIndex(d => d.n && (d._b && NOTE.test(d.k) ? x > d._b[0] - tol / 2 && x < d._b[2] + tol / 2 && y > d._b[1] - tol / 2 && y < d._b[3] + tol / 2 : d._t && Math.abs(d._t[0] - x) < d._t[2] / 2 + tol / 2 && Math.abs(d._t[1] - y) < 12 + tol / 2)); if (dm >= 0) return { t: 'dim', i: dm, names: [this.dims[dm].n] };
      const area = () => { let A = null; this.planes.forEach((e, i) => { if (!e.a) return; const q = [0, 3, 6, 9].map(k => this.proj(e.p.slice(k, k + 3).map(v => v / 100))), X = q.map(p => p[0]), Y = q.map(p => p[1]), t = want === 'area' ? tol / 3 : 0; if (x < Math.min(...X) - t || x > Math.max(...X) + t || y < Math.min(...Y) - t || y > Math.max(...Y) + t) return; const S = (Math.max(...X) - Math.min(...X)) * (Math.max(...Y) - Math.min(...Y)); A = A || { t: 'area', L: [] }; A.L.push([S, i, e.n]); }); if (!A) return null; A.L.sort((a, b) => a[0] - b[0]); return { t: 'area', i: A.L[0][1], names: A.L.map(q => q[2]) }; };
      if (want === 'area') return area();
      const hit = this.ray(x, y); let best = null;
      const seen = q => { const r = this.ray(q[0], q[1]); return !r || r.z < q[2] + this.rad * .012; };
      const pts = tol * 1.3; this.pts.forEach((e, i) => { const q = this.proj(e.p.map(v => v / 100)), d = Math.hypot(q[0] - x, q[1] - y); if (d < pts && (!best || d < best.d) && (e.o || seen(q))) best = { t: 'pt', i, names: [e.n], d }; });
      if (best && want !== 'line' && want !== 'edge') return best; if (best && best.d < 4) return best; const pt = best; best = null;
      const poly = (arr, t) => arr.forEach((e, i) => { const a = e.p; let A = this.proj([a[0] / 100, a[1] / 100, a[2] / 100]); for (let k = 3; k < a.length; k += 3) { const B = this.proj([a[k] / 100, a[k + 1] / 100, a[k + 2] / 100]), dx = B[0] - A[0], dy = B[1] - A[1], L = dx * dx + dy * dy; let u = L ? ((x - A[0]) * dx + (y - A[1]) * dy) / L : 0; u = Math.max(0, Math.min(1, u)); const q = [A[0] + dx * u, A[1] + dy * u, A[2] + (B[2] - A[2]) * u], d = Math.hypot(q[0] - x, q[1] - y); if (d < tol && (!best || d < best.d) && (t === 'line' || seen(q))) best = { t, i, names: t === 'edge' ? faceNames(e) : [e.n], d }; A = B; } });
      poly(this.lines, 'line'); if (!best && this.mesh) poly(this.mesh.e.map(e => e.s ? { p: [] } : e), 'edge');
      if (best && !(want === 'face' && best.t === 'edge' && best.d > 1.5)) return best; if (pt) return pt;
      if (hit) return { t: 'face', i: hit.i, names: faceNames(this.mesh.f[hit.i]), k: this.mesh.f[hit.i].k, p: hit.p };
      if (best) return best;
      const ar = area(); if (ar) return ar;
      for (let i = this.planes.length - 1; i >= 0; i--) { if (this.planes[i].bg || this.planes[i].a) continue; const q = []; for (let k = 0; k < 12; k += 3) q.push(this.proj(this.planes[i].p.slice(k, k + 3).map(v => v / 100))); if (inside(q, x, y)) return { t: 'plane', i, names: [this.planes[i].n] }; }
      return null;
    }
    /* мелкая грань (отверстие под винт): щелчок рядом тоже считается */
    near(name, x, y, tol = 8) {
      if (!this.mesh) return false; const v = this.mesh.v;
      return this.mesh.f.some((f, i) => {
        if (!faceNames(f).includes(name)) return false; let a = 1e9, b = 1e9, c = -1e9, d = -1e9;
        for (const k of f.t) { const q = this.proj([v[k * 3] / 100, v[k * 3 + 1] / 100, v[k * 3 + 2] / 100]); a = Math.min(a, q[0]); b = Math.min(b, q[1]); c = Math.max(c, q[0]); d = Math.max(d, q[1]); }
        if (Math.min(c - a, d - b) > 26 || Math.max(c - a, d - b) > 60 || x < a - tol || x > c + tol || y < b - tol || y > d + tol) return false;
        for (let u = 1; u < 12; u++) for (let w = 1; w < 12; w++) { const X = a + (c - a) * u / 12, Y = b + (d - b) * w / 12; if (Math.hypot(X - x, Y - y) > tol + 2) continue; const r = this.ray(X, Y); if (r && r.i === i) return true; }
        return false;
      });
    }
    ray(x, y) { // ближайшая к зрителю грань
      if (!this.mesh) return null; const m = this.mesh; if (this.pc !== m) { this.pc = m; }
      const R = this.R, sx = (x - this.w / 2 - this.pan[0]) / this.s, sy = (this.h / 2 - y - this.pan[1]) / this.s, v = m.v; let best = null;
      if (this.tk !== this.yaw + '/' + this.pitch || this.tm !== m) { this.tk = this.yaw + '/' + this.pitch; this.tm = m; const n = v.length / 3, T = this.T = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const q = [v[i * 3] / 100 - this.c[0], v[i * 3 + 1] / 100 - this.c[1], v[i * 3 + 2] / 100 - this.c[2]]; T[i * 3] = dot(R[0], q); T[i * 3 + 1] = dot(R[1], q); T[i * 3 + 2] = dot(R[2], q); } }
      const T = this.T; m.f.forEach((f, i) => { const t = f.t; for (let k = 0; k < t.length; k += 3) { const a = t[k] * 3, b = t[k + 1] * 3, c = t[k + 2] * 3, x1 = T[a] - sx, y1 = T[a + 1] - sy, x2 = T[b] - sx, y2 = T[b + 1] - sy, x3 = T[c] - sx, y3 = T[c + 1] - sy, A = x2 * y3 - x3 * y2, B = x3 * y1 - x1 * y3, C = x1 * y2 - x2 * y1, S = A + B + C; if (S <= 1e-9 || A < 0 || B < 0 || C < 0) continue; const z = (A * T[a + 2] + B * T[b + 2] + C * T[c + 2]) / S; if (!best || z > best.z) best = { i, z }; } });
      return best;
    }
    events() {
      const cv = this.cv, pt = new Map(); let mv = 0, st = null, last = 0, lp = 0;
      const xy = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
      const tol = e => e.pointerType === 'touch' ? 17 : 8;
      cv.addEventListener('contextmenu', e => e.preventDefault());
      cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pt.set(e.pointerId, xy(e)); mv = 0; cancelAnimationFrame(this.an); st = { y: this.yaw, p: this.pitch, z: this.zoom, n: this.pan.slice(), a: xy(e), b: e.button, s: e.shiftKey || e.ctrlKey }; if (pt.size === 2) { const [a, b] = [...pt.values()]; st.d = Math.hypot(a[0] - b[0], a[1] - b[1]); st.m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; } cancelAnimationFrame(this.ag); if (this.pen && pt.size === 1 && st.b === 0) { clearTimeout(lp); st.k = [st.a]; if (!this.my || !this.my.live) this.my = { n: 'my', live: 1, v: [this.yaw, this.pitch], z: this.zoom, pn: this.pan.slice(), s: [], t: [] }; this.my.s.push(this.unproj(...st.a)); return; } if (st.k) return; st.h = pt.size === 1 && st.b === 0 ? this.handle(st.a, tol(e)) : null; if (st.h) { /* тянем ручку */ } else if (this.grab && pt.size === 1 && st.b === 0) { const h = this.pick(st.a[0], st.a[1], tol(e), 'face'); if (this.onTri(st.a[0], st.a[1]) || h && h.names.some(x => (this.grab.m || [this.grab.n]).includes(x))) st.g = this.startGrab(st.a); } else if (st) st.g = null; clearTimeout(lp); if (e.pointerType === 'touch') lp = setTimeout(() => { if (mv < 6 && pt.size === 1) { mv = 99; this.fire('context', st.a, 17); } }, 550); });
      cv.addEventListener('pointermove', e => {
        const q = xy(e);
        if (!pt.has(e.pointerId)) { if (e.pointerType !== 'mouse' || this.opt.nohover) return; const h = this.pick(q[0], q[1], 8, this.filter); const k = h ? h.t + h.i : '', o = this.hover ? this.hover.t + this.hover.i : ''; if (k !== o) { this.hover = h; cv.style.cursor = h ? 'pointer' : ''; this.draw(); } return; }
        pt.set(e.pointerId, q); if (st.k) { const z = st.k[st.k.length - 1]; if (Math.hypot(q[0] - z[0], q[1] - z[1]) > 2.5) { st.k.push(q); this.my.s[this.my.s.length - 1].push(...this.unproj(...q)); this.draw(); } return; } const dx = q[0] - st.a[0], dy = q[1] - st.a[1]; mv = Math.max(mv, Math.hypot(dx, dy));
        if (pt.size === 2) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; this.zoom = clamp(st.z * d / st.d, .3, 8); this.pan = [st.n[0] + m[0] - st.m[0], st.n[1] - m[1] + st.m[1]]; mv = 99; this.draw(); if (this.onmove && Math.abs(d / st.d - 1) > .12) this.onmove({ kind: 'zoom', by: this.zoom, dir: d > st.d ? 'in' : 'out' }); return; }
        if (mv < 5) return; clearTimeout(lp); this.hover = null; if (st.h) { this.rub = [st.h.q, q]; const h = this.pick(q[0], q[1], tol(e) * 1.5, this.dropk); this.hover = h && h.names[0] !== st.h.n ? h : null; cv.style.cursor = 'grabbing'; this.draw(); return; } if (st.g) { st.g(q); cv.style.cursor = 'grabbing'; return; }
        if (st.b === 2 || st.s || this.opt.fixed) this.pan = [st.n[0] + dx, st.n[1] - dy]; else { this.yaw = st.y + dx * .5; this.pitch = clamp(st.p + dy * .5, -90, 90); }
        this.draw(); if (this.onmove) this.onmove({ kind: st.b === 2 || st.s || this.opt.fixed ? 'pan' : 'rotate', by: Math.hypot(this.yaw - st.y, this.pitch - st.p) });
      });
      const up = e => { clearTimeout(lp); if (!pt.has(e.pointerId)) return; if (st.k) { pt.delete(e.pointerId); const L = st.k; st.k = null; if (L.length < 4) { this.my.s.pop(); this.draw(); return; } if (this.onpick) this.onpick({ kind: 'ink', ...this.inked(L), names: [] }); return; } if (st.h) { pt.delete(e.pointerId); cv.style.cursor = ''; if (mv >= 5) this.drop(st.h.n, xy(e), tol(e)); else { this.hs = this.hs === st.h.n ? null : st.h.n; this.draw(); } return; } if (this.hs && mv < 5 && st.b === 0) { const n = this.hs; pt.delete(e.pointerId); this.drop(n, st.a, tol(e)); return; } if (st.g && mv >= 5) { const by = st.g(null); pt.delete(e.pointerId); cv.style.cursor = ''; if (this.onmove) this.onmove({ kind: 'grab', n: this.grab.n, by, end: true }); return; } const n = pt.size; pt.delete(e.pointerId); if (n > 1) return; if (mv < 5) { const now = e.timeStamp; if (st.b === 2) this.fire('context', st.a, tol(e)); else { this.fire('pick', st.a, tol(e)); if (now - last < 380) this.fire('double', st.a, tol(e)); last = now; } } else if (mv < 99 && this.onmove) this.onmove({ kind: st.b === 2 || st.s ? 'pan' : 'rotate', by: Math.hypot(this.yaw - st.y, this.pitch - st.p), end: true }); };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { clearTimeout(lp); pt.delete(e.pointerId); }); cv.addEventListener('pointerleave', () => { if (this.hover) { this.hover = null; this.draw(); } });
      cv.addEventListener('wheel', e => { if (!this.opt.wheel) return; e.preventDefault(); const k = Math.exp(-e.deltaY * .0012); this.zoom = clamp(this.zoom * k, .3, 8); this.draw(); if (this.onmove) this.onmove({ kind: 'zoom', by: this.zoom, dir: e.deltaY < 0 ? 'in' : 'out' }); }, { passive: false });
      cv.addEventListener('keydown', e => { const k = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, -15], ArrowDown: [0, 15] }[e.key]; if (k && !this.opt.fixed) { e.preventDefault(); this.yaw += k[0]; this.pitch = clamp(this.pitch + k[1], -90, 90); this.draw(); if (this.onmove) this.onmove({ kind: 'rotate', by: 15, end: true }); } });
    }
    /* grab: {n – деталь, k: 'free' | 'rot' | 'slide', o – точка оси, ax – ось, lo, hi} */
    startGrab(a) {
      const g = this.grab, J = this.mesh, W = (g.m || [g.n]).map(n => J.parts && J.parts.find(p => p.n === n)).filter(Boolean), P = W[0]; if (!P) return null; const M = W.map(p => (p.m || [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]).slice()); const m0 = (P.m || [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0]).slice(); let by = 0;
      const c = g.o ? this.proj(g.o) : null, w0 = c && Math.atan2(a[1] - c[1], a[0] - c[0]), ax = g.ax || [1, 0, 0], sg = dot(ax, this.R[2]) >= 0 ? -1 : 1; let last = 0, sum = 0;
      const turn = d => { const t = rad(d), C = Math.cos(t), S = Math.sin(t), [x, y, z] = ax, k = 1 - C, T = [k * x * x + C, k * x * y - S * z, k * x * z + S * y, k * x * y + S * z, k * y * y + C, k * y * z - S * x, k * x * z - S * y, k * y * z + S * x, k * z * z + C], m = new Array(12); for (let r = 0; r < 3; r++) { for (let j = 0; j < 3; j++) m[r * 3 + j] = T[r * 3] * m0[j] + T[r * 3 + 1] * m0[3 + j] + T[r * 3 + 2] * m0[6 + j]; m[9 + r] = T[r * 3] * (m0[9] - g.o[0]) + T[r * 3 + 1] * (m0[10] - g.o[1]) + T[r * 3 + 2] * (m0[11] - g.o[2]) + g.o[r]; } return m; };
      return q => {
        if (!q) return by; let m; const dx = (q[0] - a[0]) / this.s, dy = (a[1] - q[1]) / this.s;
        if (g.k === 'rot') { let d = Math.atan2(q[1] - c[1], q[0] - c[0]) - w0; while (d - last > Math.PI) d -= 2 * Math.PI; while (d - last < -Math.PI) d += 2 * Math.PI; last = d; sum = clamp(d * sg * 180 / Math.PI, g.lo === undefined ? -360 : g.lo, g.hi === undefined ? 360 : g.hi); m = turn(sum); by = Math.max(by, Math.abs(sum)); }
        else if (g.k === 'cyl') { // вдоль оси и вокруг неё сразу: конец детали идёт за мышью
          const w = [ax[1] * g.r[2] - ax[2] * g.r[1], ax[2] * g.r[0] - ax[0] * g.r[2], ax[0] * g.r[1] - ax[1] * g.r[0]], A = [dot(this.R[0], ax), dot(this.R[1], ax)], B = [dot(this.R[0], w), dot(this.R[1], w)], D = A[0] * B[1] - A[1] * B[0]; let u, t = 0;
          if (Math.abs(D) > 4) { u = (dx * B[1] - dy * B[0]) / D; t = (A[0] * dy - A[1] * dx) / D * 180 / Math.PI; } else u = (dx * A[0] + dy * A[1]) / (A[0] * A[0] + A[1] * A[1] || 1);
          u = clamp(u, g.lo, g.hi); t = clamp(t, g.rlo, g.rhi); m = turn(t); for (let k = 0; k < 3; k++) m[9 + k] += ax[k] * u; by = Math.max(by, Math.abs(u), Math.abs(t));
        }
        else { let v = [0, 1, 2].map(k => dx * this.R[0][k] + dy * this.R[1][k]); if (g.k === 'slide') { const p = [dot(this.R[0], ax), dot(this.R[1], ax)], L = p[0] * p[0] + p[1] * p[1] || 1, u = clamp((dx * p[0] + dy * p[1]) / L, g.lo === undefined ? -1e3 : g.lo, g.hi === undefined ? 1e3 : g.hi); v = ax.map(k => k * u); } m = m0.slice(); for (let k = 0; k < 3; k++) m[9 + k] += v[k]; by = Math.max(by, Math.hypot(...v)); if (this.tri) this.tri.d = v; W.slice(1).forEach((p, i) => { const q = M[i + 1].slice(); for (let k = 0; k < 3; k++) q[9 + k] += v[k]; shift(J, p.n, q); }); }
        shift(J, W[0].n, m); this.tm = null; this.upload(); this.draw(); return by;
      };
    }
    fire(kind, a, tol) { const h = this.pick(a[0], a[1], tol, this.filter); if (this.onpick) this.onpick({ kind, tol, hit: h, x: a[0], y: a[1], t: h && h.t, names: h ? h.names.filter(Boolean) : [] }); }
  }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const faceNames = f => f.all || (f.n ? [f.n] : ['']);
  const inside = (q, x, y) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > y !== q[j][1] > y && x < (q[j][0] - q[i][0]) * (y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };
  /* размеры: {k:'lin',a,b,o:[сдвиг в мм],t} {k:'dia'|'rad',a – точка на дуге,c – центр,t,o} {k:'ang',c,a,b,t} */
  /* обозначения на чертеже: рисуются в пикселях, чтобы читались и на телефоне. Знак – квадрат 20 × 20 */
  const SY = {
    '⌴': ['M3 7v8h14V7'], '⌵': ['M3 7l7 8 7-8'], '↧': ['M5 4h10M10 4v7', 'M6.500 9.500h7L10 16z'],
    flat: ['M2 14.500h11l5-9H7z'], par: ['M6 16.500L11 3.500M10 16.500L15 3.500'], perp: ['M3 16h14M10 16V4'], pos: ['M10 5a5 5 0 1 1 0 10a5 5 0 1 1 0-10M10 1.500v17M1.500 10h17'], conc: ['M10 3a7 7 0 1 1 0 14a7 7 0 1 1 0-14M10 6.500a3.500 3.500 0 1 1 0 7a3.500 3.500 0 1 1 0-7'], run: ['M4 16L13 7', 'M16.500 3.500l-7.500 3 4.500 4.500z'], stag: ['M5 5h10L5 15h10']
  };
  const mcv = document.createElement('canvas').getContext('2d');
  const wid = (s, z) => { mcv.font = `600 ${z}px Inter,"Segoe UI",sans-serif`; return [...s].reduce((w, c) => SY[c] ? w + z * 1.05 : w, 0) + mcv.measureText([...s].filter(c => !SY[c]).join('')).width; };
  const sym = (k, x, y, z) => `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(z / 20).toFixed(3)})"><path class="sy" d="${SY[k][0]}"/>${SY[k][1] ? `<path class="ar" d="${SY[k][1]}"/>` : ''}</g>`;
  const run = (s, x, y, z) => { let h = '', b = ''; const put = () => { if (b) { h += `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" style="font-size:${z.toFixed(1)}px" xml:space="preserve">${b}</text>`; x += wid(b, z); b = ''; } }; for (const c of s) if (SY[c]) { put(); h += sym(c, x, y - z * .88, z * 1.05); x += z * 1.05; } else b += c; put(); return h; };
  function note(v, d, fz) {
    const P = q => v.proj(q), f = x => x.toFixed(1), a = P(d.a), T = d.o ? P(d.a.map((x, k) => x + d.o[k])) : a, cl = `dm ${v.hl[d.n] || ''} ${d.c || ''}`; let h = '';
    const bx = (x, y, w, H) => { d._b = [x, y, x + w, y + H]; d._t = [x + w / 2, y + H / 2, w]; return `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(H)}" rx="2"/>`; };
    const tip = (x, y, dx, dy, k = 9) => { const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L; return `<path class="ar" d="M${f(x)} ${f(y)}l${f(dx * k - dy * k / 3)} ${f(dy * k + dx * k / 3)}l${f(dy * k / 1.5)} ${f(-dx * k / 1.5)}z"/>`; };
    const dx = T[0] - a[0], dy = T[1] - a[1], L = Math.hypot(dx, dy) || 1, u = [dx / L, dy / L], r = dx >= -1;
    if (d.k === 'cal') { const t = [].concat(d.t), w = Math.max(...t.map(s => wid(s, fz))) + 8, H = t.length * (fz + 6) + 2, x = r ? T[0] + 8 : T[0] - 8 - w; h = `<path class="ex" d="M${f(a[0])} ${f(a[1])}L${f(T[0])} ${f(T[1])}h${r ? 8 : -8}"/>` + (d.dot ? `<circle class="ar" cx="${f(a[0])}" cy="${f(a[1])}" r="3"/>` : tip(a[0], a[1], dx, dy)) + bx(x, T[1] - H / 2, w, H) + t.map((s, i) => run(s, x + 4, T[1] - H / 2 + (i + 1) * (fz + 6) - 5, fz)).join(''); }
    if (d.k === 'note') { const t = [].concat(d.t), w = Math.max(...t.map(s => wid(s, fz))) + 8, H = t.length * (fz + 7) + 4; h = bx(a[0], a[1], w, H) + t.map((s, i) => run(s, a[0] + 4, a[1] + (i + 1) * (fz + 7) - 5, fz)).join(''); }
    if (d.k === 'bal') { const R = fz * .9; h = `<path class="ex" d="M${f(a[0])} ${f(a[1])}L${f(T[0] - u[0] * R)} ${f(T[1] - u[1] * R)}"/><circle class="ar" cx="${f(a[0])}" cy="${f(a[1])}" r="3"/><circle class="bl" cx="${f(T[0])}" cy="${f(T[1])}" r="${f(R)}"/><text x="${f(T[0])}" y="${f(T[1] + fz * .35)}" text-anchor="middle" style="font-size:${f(fz)}px">${d.t}</text>`; d._b = [T[0] - R, T[1] - R, T[0] + R, T[1] + R]; d._t = [T[0], T[1], 2 * R]; }
    if (d.k === 'dat') { const s = fz * 1.5, k = fz * .62, e = Math.max(k, L - s / 2); h = `<path class="ar" d="M${f(a[0] - u[1] * k * .7)} ${f(a[1] + u[0] * k * .7)}L${f(a[0] + u[1] * k * .7)} ${f(a[1] - u[0] * k * .7)}L${f(a[0] + u[0] * k)} ${f(a[1] + u[1] * k)}z"/><path class="ex" d="M${f(a[0] + u[0] * k)} ${f(a[1] + u[1] * k)}L${f(a[0] + u[0] * e)} ${f(a[1] + u[1] * e)}"/>` + bx(T[0] - s / 2, T[1] - s / 2, s, s).replace('<rect', '<rect class="fc3"') + `<text x="${f(T[0])}" y="${f(T[1] + fz * .36)}" text-anchor="middle" style="font-size:${f(fz)}px">${d.t}</text>`; }
    if (d.k === 'gt') { const c = [].concat(d.t), z = fz * 1.6, W = [z * 1.05, ...c.slice(1).map(s => wid(s, fz) + 14)], w = W.reduce((p, q) => p + q, 0), x0 = r ? T[0] : T[0] - w; let x = x0; h = `<path class="ex" d="M${f(a[0])} ${f(a[1])}L${f(T[0])} ${f(T[1])}"/>` + tip(a[0], a[1], dx, dy) + bx(x0, T[1] - z / 2, w, z).replace('<rect', '<rect class="fc3"') + sym(c[0], x + z * .1, T[1] - z * .42, z * .84); x += W[0]; c.slice(1).forEach((s, i) => { h += `<path class="ex" d="M${f(x)} ${f(T[1] - z / 2)}v${f(z)}"/>` + run(s, x + 7, T[1] + fz * .36, fz); x += W[i + 1]; }); }
    if (d.k === 'sf') { const w = d.t ? wid(d.t, fz) + 10 : 12, q = fz / 14, g = (x, y) => `${f(x * q)} ${f(y * q)}`, m = d.m || 'mach'; h = `<g transform="translate(${f(a[0])} ${f(a[1])}) rotate(${-(d.r || 0)})"><path class="sy" d="M${g(-5.5, -9.5)}L0 0L${g(12.500, -21.600)}H${f(12.5 * q + w)}${m === 'mach' ? `M${g(-5.5, -9.5)}H${f(5.5 * q)}` : ''}"/>${m === 'proh' ? `<circle class="sy" cx="0" cy="${f(-6.3 * q)}" r="${f(3.1 * q)}"/>` : ''}${d.t ? run(d.t, 11 * q + 3, -21.6 * q + fz + 2, fz) : ''}</g>`; const R = (d.r || 0) * Math.PI / 180, c = [(12.5 * q + w) / 2, -11 * q], X = a[0] + c[0] * Math.cos(R) + c[1] * Math.sin(R), Y = a[1] - c[0] * Math.sin(R) + c[1] * Math.cos(R); d._t = [X, Y, w + 16]; d._b = [X - 26, Y - 16, X + 26, Y + 16]; }
    if (d.k === 'wld') { const z = fz, tr = (x, y, s) => `<path class="sy" d="M${f(x)} ${f(y)}v${f(-s * z)}l${f(z)} ${f(s * z)}z"/>`, w1 = wid(d.s, z), w2 = wid(d.l || '', z), st = d.stag ? z * .9 : 0, w = 14 + w1 + 6 + z + 8 + w2 + 8 + st, x0 = r ? T[0] : T[0] - w; h = `<path class="ex" d="M${f(a[0])} ${f(a[1])}L${f(T[0])} ${f(T[1])}M${f(x0)} ${f(T[1])}h${f(w)}"/>` + tip(a[0], a[1], dx, dy) + run(d.s, x0 + 14, T[1] - 5, z) + tr(x0 + 20 + w1 + st, T[1], 1) + run(d.l || '', x0 + 28 + w1 + z + st, T[1] - 5, z) + (d.both ? run(d.s, x0 + 14, T[1] + z + 3, z) + tr(x0 + 20 + w1, T[1], -1) + run(d.l || '', x0 + 28 + w1 + z, T[1] + z + 3, z) : '') + (d.flag ? `<path class="ar" d="M${f(T[0])} ${f(T[1])}v${f(-z * 1.9)}l${f(z * .95)} ${f(z * .42)}L${f(T[0] + 1)} ${f(T[1] - z * 1.05)}V${f(T[1])}z"/>` : ''); d._b = [x0, T[1] - z - 8, x0 + w, T[1] + (d.both ? z + 8 : 6)]; d._t = [x0 + w / 2, T[1], w]; }
    return `<g class="${cl}" data-dim="${d.n || ''}">${h}</g>`;
  }
  const NOTE = /^(cal|note|bal|dat|gt|sf|wld)$/;
  function dimSvg(v, d, i) {
    const fz = v.opt.fixed || v.flat ? Math.max(11, Math.min(15, v.s * 5)) : 15; if (NOTE.test(d.k)) return note(v, d, fz);
    const P = q => v.proj(q), f = x => x.toFixed(1), add = (a, b) => a.map((x, k) => x + b[k]), cl = `dm ${v.hl[d.n] || ''} ${d.c || ''}`; let h = '';
    const arrow = (x, y, dx, dy) => { const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L; return `M${f(x)} ${f(y)}l${f(dx * 9 - dy * 3)} ${f(dy * 9 + dx * 3)}l${f(dy * 6)} ${f(-dx * 6)}z`; };
    const text = (x, y, t) => { const k = fz / 15, w = t.replace(/&[a-z]+;/g, 'x').length * 8.4 * k + 12 * k; d._t = [x, y, w]; return `<rect x="${f(x - w / 2)}" y="${f(y - 12 * k)}" width="${f(w)}" height="${f(24 * k)}" rx="4"/><text x="${f(x)}" y="${f(y + 5 * k)}" text-anchor="middle"${k < 1 ? ` style="font-size:${f(fz)}px"` : ''}>${t}</text>`; };
    if (d.k === 'lin') { const a = P(d.a), b = P(d.b), A = P(add(d.a, d.o)), B = P(add(d.b, d.o)), ex = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; return `M${f(p[0] + u[0] * 3)} ${f(p[1] + u[1] * 3)}L${f(q[0] + u[0] * 5)} ${f(q[1] + u[1] * 5)}`; }, dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy), u = [dx / (L || 1), dy / (L || 1)], out = L < 34; h += `<path class="ex" d="${ex(a, A)}${ex(b, B)}M${f(A[0] - (out ? u[0] * 16 : 0))} ${f(A[1] - (out ? u[1] * 16 : 0))}L${f(B[0] + (out ? u[0] * 16 : 0))} ${f(B[1] + (out ? u[1] * 16 : 0))}"/><path class="ar" d="${out ? arrow(A[0], A[1], -dx, -dy) + arrow(B[0], B[1], dx, dy) : arrow(A[0], A[1], dx, dy) + arrow(B[0], B[1], -dx, -dy)}"/>`; const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], sh = out ? [m[0] + u[0] * (L / 2 + 34), m[1] + u[1] * (L / 2 + 34)] : m; h += text(sh[0], sh[1], d.t); }
    if (d.k === 'dia' || d.k === 'rad') { const a = P(d.a), c = P(d.c), T = P(add(d.a, d.o)); h += `<path class="ex" d="M${f(a[0])} ${f(a[1])}L${f(T[0])} ${f(T[1])}"/><path class="ar" d="${arrow(a[0], a[1], T[0] - a[0], T[1] - a[1])}"/>` + text(T[0], T[1], d.t); }
    if (d.k === 'ang') { const c = P(d.c), a = P(d.a), b = P(d.b), r = d.m ? Math.hypot(a[0] - c[0], a[1] - c[1]) : d.r || 42, ua = Math.atan2(a[1] - c[1], a[0] - c[0]), ub = Math.atan2(b[1] - c[1], b[0] - c[0]); let da = ub - ua; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; const p1 = [c[0] + r * Math.cos(ua), c[1] + r * Math.sin(ua)], p2 = [c[0] + r * Math.cos(ub), c[1] + r * Math.sin(ub)], m = ua + da / 2, xl = (u, k) => d.m ? `M${f(c[0])} ${f(c[1])}L${f(c[0] + (r + 8) * Math.cos(u))} ${f(c[1] + (r + 8) * Math.sin(u))}` : ''; h += `<path class="ex" d="${xl(ua)}${xl(ub)}M${f(p1[0])} ${f(p1[1])}A${r} ${r} 0 0 ${da > 0 ? 1 : 0} ${f(p2[0])} ${f(p2[1])}"/>` + text(c[0] + (r + 20) * Math.cos(m), c[1] + (r + 20) * Math.sin(m), d.t); }
    return `<g class="${cl}" data-dim="${d.n || ''}">${h}</g>`;
  }
  /* знак чертежа отдельной картинкой: "cal 2X Ø5.5 THRU//⌴Ø10 ↧5.5", "gt par 0.02 A", "sf mach Ra 1.6", "wld 5 50-100 both stag flag", "dat A", "bal 4", "lin 20 ±0.1" */
  Viewer.sign = function (s) {
    const [k, ...q] = s.split(' '), t = q.join(' '), v = { proj: p => p, hl: {}, opt: { fixed: 1 }, s: 3.4 }, A = [60, 120, 0]; let d, base = '', B;
    if (k === 'cal') d = { a: A, o: [30, -34, 0], t: t.split('//') }; if (k === 'gt') d = { a: A, o: [26, -40, 0], t: q }; if (k === 'dat') { d = { a: A, o: [0, 40, 0], t }; base = 'M14 120h92'; } if (k === 'bal') d = { a: A, o: [40, -34, 0], t };
    if (k === 'sf') { d = { a: A, m: q[0], t: q.slice(1).join(' ') }; base = 'M10 120h110'; } if (k === 'wld') { const f = x => q.includes(x); d = { a: A, o: [30, -38, 0], s: q[0], l: /\d/.test(q[1] || '') ? q[1] : '', both: f('both'), stag: f('stag'), flag: f('flag') }; } if (k === 'note') d = { a: A, t: t.split('//') };
    if (k === 'lin') { d = { k, a: [20, 80, 0], b: [150, 80, 0], o: [0, 34, 0], t }; const g = dimSvg(v, d, 0); return `<svg viewBox="6 22 158 110" class="pic sgn" aria-hidden="true"><rect x="20" y="30" width="130" height="50" class="lo"/>${g}</svg>`; }
    const g = note(v, { k, ...d }, 17), D = { k, ...d }; note(v, D, 17); B = D._b.slice(); if (k === 'sf') B = [44, 84, 60 + 18 + wid(D.t || '', 17) + 16, 126]; if (d.o || k === 'sf') { B[0] = Math.min(B[0], A[0] - 6); B[1] = Math.min(B[1], A[1] - 6); B[2] = Math.max(B[2], A[0] + 6); B[3] = Math.max(B[3], A[1] + 4); } if (d.flag) B[1] -= 16; if (base) { B[0] = Math.min(B[0], 10); B[2] = Math.max(B[2], k === 'sf' ? 122 : 108); }
    let w = B[2] - B[0] + 12, h = B[3] - B[1] + 12, x = B[0] - 6, y = B[1] - 6; if (w < 150) { x -= (150 - w) / 2; w = 150; } if (h < 80) { y -= (80 - h) / 2; h = 80; }
    return `<svg viewBox="${x.toFixed(1)} ${y.toFixed(1)} ${w.toFixed(1)} ${h.toFixed(1)}" class="pic sgn" aria-hidden="true">${base ? `<path d="${base}"/>` : ''}${g}</svg>`;
  };
  /* картинка детали без своего холста на странице: один общий контекст на все миниатюры */
  let TH = null;
  Viewer.thumb = function (scene, view, w, h, marks, opt) {
    if (!TH) { const b = document.createElement('div'); b.className = 'v3box th3'; b.style.cssText = 'position:fixed;left:-3000px;top:0;visibility:hidden'; document.body.append(b); TH = new Viewer(b, { now: true, keep: true, nohover: true, pad: 8, dpr: 2, lw: 1.3 }); }
    if (!TH.ok) return ''; TH.box.style.width = w + 'px'; TH.box.style.height = h + 'px'; TH.opt.now = false; TH.colors(); TH.set(scene, true); TH.yaw = 0; TH.fit(scene.box); TH.view(view || 'iso');
    Object.entries(marks || {}).forEach(([n, how]) => { TH.hl[n] = how; }); cancelAnimationFrame(TH.rq); TH.rq = 0; TH.render(); return TH.cv.toDataURL('image/png');
  };
  window.Viewer = Viewer; window.Viewer.VIEWS = VIEWS; Viewer.resolve = resolve; Viewer.join = join;
})();
