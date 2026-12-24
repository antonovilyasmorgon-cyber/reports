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
  const VIEWS = { front: [0, 0], back: [180, 0], right: [-90, 0], left: [90, 0], top: [0, 90], bottom: [0, -90], iso: [-45, 35.264], iso2: [45, 35.264], isob: [135, 30], nice: [-32, 26], nice2: [30, 26], low: [-28, 14] };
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
      this.mesh = null; this.lines = []; this.pts = []; this.dims = []; this.planes = []; this.marks = []; this.hl = {}; this.hover = null; this.filter = null;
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
      this.col = { part: v('--part', '#c3cad0'), edge: v('--pedge', '#20262b'), sel: v('--psel', '#4a90d9'), hov: v('--phov', '#f0a04b'), good: v('--pgood', '#3fa66b'), bad: v('--pbad', '#d9534f'), under: v('--punder', '#2b6fd1'), full: v('--pfull', '#111111'), over: v('--pover', '#c79a00'), plane: v('--pplane', '#7aa7d6'), constr: v('--pconstr', '#8a6d3b') };
      this.draw();
    }
    /* scene: {mesh, lines:[{p:[…],n,c,d}], pts:[{p,n}], dims:[…], planes:[…]} */
    set(sc, keep) {
      this.mesh = sc.mesh || null; this.lines = sc.lines || []; this.pts = (sc.pts || []).concat(this.mesh && this.mesh.pt || []); this.dims = sc.dims || []; this.planes = sc.planes || []; this.marks = sc.marks || [];
      this.hl = {}; this.hover = null; this.alpha = sc.alpha || 1;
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
          let parts = [[0, 1]]; if (d) { const L = Math.hypot(B[0] - A[0], B[1] - A[1], B[2] - A[2]), n = Math.max(1, Math.round(L / 6)); parts = []; for (let k = 0; k < n; k++) { parts.push([k / n, (k + .62) / n]); parts.push([(k + .76) / n, (k + .86) / n]); } }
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
        gl.depthMask(false); this.planes.forEach((e, i) => { const s = st(e.n), h = hv && hv.t === 'plane' && hv.i === i; gl.uniform4f(this.u(p, 'c'), ...(s ? C[s] : h ? C.hov : C.plane), s || h ? .42 : .2); gl.drawArrays(gl.TRIANGLES, this.pr[i][0], 6); }); gl.depthMask(true);
      }
      const p = this.pl; gl.useProgram(p); gl.uniformMatrix4fv(this.u(p, 'M'), false, this.M); gl.uniform2f(this.u(p, 'vp'), this.w / 2, this.h / 2);
      const ln = (k, R, each, z) => { if (!R || !R.length) return; gl.bindBuffer(gl.ARRAY_BUFFER, this.buf[k]); [['a', 3, 0], ['b', 3, 12], ['s', 2, 24]].forEach(([n, q, o]) => { const a = this.at(p, n); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, q, gl.FLOAT, false, 32, o); }); R.forEach(([a, n], i) => { const [c, w, al] = each(i); if (!c) return; gl.uniform4f(this.u(p, 'c'), ...c, al === undefined ? 1 : al); gl.uniform1f(this.u(p, 'w'), w / 2); gl.uniform1f(this.u(p, 'z'), z || 0); gl.drawArrays(gl.TRIANGLES, a, n); }); };
      if (this.mesh) ln('e', this.er, i => { const e = this.mesh.e[i], s = faceNames(e).map(st).find(Boolean), h = hv && hv.t === 'edge' && hv.i === i; return s ? [C[s], 4.4] : h ? [C.hov, 4] : e.s ? [mix(C.edge, C.part, .62), 1] : [C.edge, this.opt.lw || 1.5]; }, .0009);
      ln('q', this.pe, i => [C.plane, 1.4, .9]);
      ln('l', this.lr, i => { const e = this.lines[i], s = st(e.n), h = hv && hv.t === 'line' && hv.i === i; return s ? [C[s], 4.2] : h ? [C.hov, 4] : [C[e.c || 'under'], e.d ? 1.6 : 2.3]; }, .003);
      this.overlay();
    }
    overlay() { // точки, размеры и подписи поверх модели
      const o = this.ov; o.setAttribute('viewBox', `0 0 ${this.w} ${this.h}`); let h = '';
      const P = a => this.proj(a), f = v => v.toFixed(1);
      this.pts.forEach((e, i) => { const q = P(e.p.map(x => x / 100)), s = this.hl[e.n], hv = this.hover && this.hover.t === 'pt' && this.hover.i === i; if (e.o) { h += `<g class="org ${s || ''}"><path d="M${f(q[0])} ${f(q[1])}h26m-6-4 6 4-6 4M${f(q[0])} ${f(q[1])}v-26m-4 6 4-6 4 6"/></g>`; } if (e.q) return; h += `<circle class="pt ${s || ''} ${hv ? 'hov' : ''} ${e.c || ''}" cx="${f(q[0])}" cy="${f(q[1])}" r="${s || hv ? 5.5 : 3.4}"/>`; });
      this.dims.forEach((d, i) => { h += dimSvg(this, d, i); });
      this.marks.forEach((m, i) => { // подпись с выноской: at – точка на детали, to – сдвиг подписи в пикселях
        const a = P(m.at), x = a[0] + m.to[0], y = a[1] + m.to[1], al = m.to[0] < -4 ? 'end' : m.to[0] > 4 ? 'start' : 'middle', dx = al === 'end' ? -5 : al === 'start' ? 5 : 0;
        h += `<g class="mk"><path d="M${f(a[0])} ${f(a[1])}L${f(x)} ${f(y)}"/><circle cx="${f(a[0])}" cy="${f(a[1])}" r="3"/>` + (m.num ? `<circle class="nbr" cx="${f(x)}" cy="${f(y)}" r="12"/><text x="${f(x)}" y="${f(y + 5)}" text-anchor="middle">${m.num}</text>` : `<text x="${f(x + dx)}" y="${f(y + (al === 'middle' ? (m.to[1] < 0 ? -6 : 16) : 5))}" text-anchor="${al}">${m.t}</text>`) + '</g>';
      });
      o.innerHTML = h;
    }
    mark(names, how) { [].concat(names).forEach(n => { if (how) this.hl[n] = how; else delete this.hl[n]; }); this.draw(); }
    clear() { this.hl = {}; this.draw(); }
    /* что под точкой экрана: вершина, линия эскиза, ребро, грань, плоскость, размер */
    pick(x, y, tol = 8, want) {
      if (!this.gl || !this.mesh && !this.lines.length && !this.pts.length && !this.planes.length) return null; this.size(); this.matrix();
      const hit = this.ray(x, y); let best = null;
      const seen = q => { const r = this.ray(q[0], q[1]); return !r || r.z < q[2] + this.rad * .012; };
      const pts = tol * 1.3; this.pts.forEach((e, i) => { const q = this.proj(e.p.map(v => v / 100)), d = Math.hypot(q[0] - x, q[1] - y); if (d < pts && (!best || d < best.d) && (e.o || seen(q))) best = { t: 'pt', i, names: [e.n], d }; });
      if (best && want !== 'line' && want !== 'edge') return best; if (best && best.d < 4) return best; const pt = best; best = null;
      const poly = (arr, t) => arr.forEach((e, i) => { const a = e.p; let A = this.proj([a[0] / 100, a[1] / 100, a[2] / 100]); for (let k = 3; k < a.length; k += 3) { const B = this.proj([a[k] / 100, a[k + 1] / 100, a[k + 2] / 100]), dx = B[0] - A[0], dy = B[1] - A[1], L = dx * dx + dy * dy; let u = L ? ((x - A[0]) * dx + (y - A[1]) * dy) / L : 0; u = Math.max(0, Math.min(1, u)); const q = [A[0] + dx * u, A[1] + dy * u, A[2] + (B[2] - A[2]) * u], d = Math.hypot(q[0] - x, q[1] - y); if (d < tol && (!best || d < best.d) && (t === 'line' || seen(q))) best = { t, i, names: t === 'edge' ? faceNames(e) : [e.n], d }; A = B; } });
      poly(this.lines, 'line'); if (!best && this.mesh) poly(this.mesh.e.map(e => e.s ? { p: [] } : e), 'edge');
      if (best && !(want === 'face' && best.t === 'edge' && best.d > 1.5)) return best; if (pt) return pt;
      if (hit) return { t: 'face', i: hit.i, names: faceNames(this.mesh.f[hit.i]), k: this.mesh.f[hit.i].k, p: hit.p };
      if (best) return best;
      for (let i = this.planes.length - 1; i >= 0; i--) { const q = []; for (let k = 0; k < 12; k += 3) q.push(this.proj(this.planes[i].p.slice(k, k + 3).map(v => v / 100))); if (inside(q, x, y)) return { t: 'plane', i, names: [this.planes[i].n] }; }
      return null;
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
      cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); pt.set(e.pointerId, xy(e)); mv = 0; cancelAnimationFrame(this.an); st = { y: this.yaw, p: this.pitch, z: this.zoom, n: this.pan.slice(), a: xy(e), b: e.button, s: e.shiftKey || e.ctrlKey }; if (pt.size === 2) { const [a, b] = [...pt.values()]; st.d = Math.hypot(a[0] - b[0], a[1] - b[1]); st.m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; } clearTimeout(lp); if (e.pointerType === 'touch') lp = setTimeout(() => { if (mv < 6 && pt.size === 1) { mv = 99; this.fire('context', st.a, 17); } }, 550); });
      cv.addEventListener('pointermove', e => {
        const q = xy(e);
        if (!pt.has(e.pointerId)) { if (e.pointerType !== 'mouse' || this.opt.nohover) return; const h = this.pick(q[0], q[1], 8, this.filter); const k = h ? h.t + h.i : '', o = this.hover ? this.hover.t + this.hover.i : ''; if (k !== o) { this.hover = h; cv.style.cursor = h ? 'pointer' : ''; this.draw(); } return; }
        pt.set(e.pointerId, q); const dx = q[0] - st.a[0], dy = q[1] - st.a[1]; mv = Math.max(mv, Math.hypot(dx, dy));
        if (pt.size === 2) { const [a, b] = [...pt.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; this.zoom = clamp(st.z * d / st.d, .3, 8); this.pan = [st.n[0] + m[0] - st.m[0], st.n[1] - m[1] + st.m[1]]; mv = 99; this.draw(); if (this.onmove && Math.abs(d / st.d - 1) > .12) this.onmove({ kind: 'zoom', by: this.zoom, dir: d > st.d ? 'in' : 'out' }); return; }
        if (mv < 5) return; clearTimeout(lp); this.hover = null;
        if (st.b === 2 || st.s) this.pan = [st.n[0] + dx, st.n[1] - dy]; else if (!this.opt.fixed) { this.yaw = st.y + dx * .5; this.pitch = clamp(st.p + dy * .5, -90, 90); }
        this.draw(); if (this.onmove) this.onmove({ kind: st.b === 2 || st.s ? 'pan' : 'rotate', by: Math.hypot(this.yaw - st.y, this.pitch - st.p) });
      });
      const up = e => { clearTimeout(lp); if (!pt.has(e.pointerId)) return; const n = pt.size; pt.delete(e.pointerId); if (n > 1) return; if (mv < 5) { const now = e.timeStamp; if (st.b === 2) this.fire('context', st.a, tol(e)); else { this.fire('pick', st.a, tol(e)); if (now - last < 380) this.fire('double', st.a, tol(e)); last = now; } } else if (mv < 99 && this.onmove) this.onmove({ kind: st.b === 2 || st.s ? 'pan' : 'rotate', by: Math.hypot(this.yaw - st.y, this.pitch - st.p), end: true }); };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', e => { clearTimeout(lp); pt.delete(e.pointerId); }); cv.addEventListener('pointerleave', () => { if (this.hover) { this.hover = null; this.draw(); } });
      cv.addEventListener('wheel', e => { if (!this.opt.wheel) return; e.preventDefault(); const k = Math.exp(-e.deltaY * .0012); this.zoom = clamp(this.zoom * k, .3, 8); this.draw(); if (this.onmove) this.onmove({ kind: 'zoom', by: this.zoom, dir: e.deltaY < 0 ? 'in' : 'out' }); }, { passive: false });
      cv.addEventListener('keydown', e => { const k = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, -15], ArrowDown: [0, 15] }[e.key]; if (k && !this.opt.fixed) { e.preventDefault(); this.yaw += k[0]; this.pitch = clamp(this.pitch + k[1], -90, 90); this.draw(); if (this.onmove) this.onmove({ kind: 'rotate', by: 15, end: true }); } });
    }
    fire(kind, a, tol) { const h = this.pick(a[0], a[1], tol, this.filter); if (this.onpick) this.onpick({ kind, hit: h, x: a[0], y: a[1], t: h && h.t, names: h ? h.names.filter(Boolean) : [] }); }
  }
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const faceNames = f => f.all || (f.n ? [f.n] : ['']);
  const inside = (q, x, y) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if (q[i][1] > y !== q[j][1] > y && x < (q[j][0] - q[i][0]) * (y - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };
  /* размеры: {k:'lin',a,b,o:[сдвиг в мм],t} {k:'dia'|'rad',a – точка на дуге,c – центр,t,o} {k:'ang',c,a,b,t} */
  function dimSvg(v, d, i) {
    const P = q => v.proj(q), f = x => x.toFixed(1), add = (a, b) => a.map((x, k) => x + b[k]), cl = `dm ${v.hl[d.n] || ''} ${d.c || ''}`; let h = '';
    const arrow = (x, y, dx, dy) => { const L = Math.hypot(dx, dy) || 1; dx /= L; dy /= L; return `M${f(x)} ${f(y)}l${f(dx * 9 - dy * 3)} ${f(dy * 9 + dx * 3)}l${f(dy * 6)} ${f(-dx * 6)}z`; };
    const text = (x, y, t) => { const w = t.replace(/&[a-z]+;/g, 'x').length * 8.4 + 12; return `<rect x="${f(x - w / 2)}" y="${f(y - 12)}" width="${f(w)}" height="24" rx="4"/><text x="${f(x)}" y="${f(y + 5)}" text-anchor="middle">${t}</text>`; };
    if (d.k === 'lin') { const a = P(d.a), b = P(d.b), A = P(add(d.a, d.o)), B = P(add(d.b, d.o)), ex = (p, q) => { const L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, u = [(q[0] - p[0]) / L, (q[1] - p[1]) / L]; return `M${f(p[0] + u[0] * 3)} ${f(p[1] + u[1] * 3)}L${f(q[0] + u[0] * 5)} ${f(q[1] + u[1] * 5)}`; }, dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy), u = [dx / (L || 1), dy / (L || 1)], out = L < 34; h += `<path class="ex" d="${ex(a, A)}${ex(b, B)}M${f(A[0] - (out ? u[0] * 16 : 0))} ${f(A[1] - (out ? u[1] * 16 : 0))}L${f(B[0] + (out ? u[0] * 16 : 0))} ${f(B[1] + (out ? u[1] * 16 : 0))}"/><path class="ar" d="${out ? arrow(A[0], A[1], -dx, -dy) + arrow(B[0], B[1], dx, dy) : arrow(A[0], A[1], dx, dy) + arrow(B[0], B[1], -dx, -dy)}"/>`; const m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2], sh = out ? [m[0] + u[0] * (L / 2 + 34), m[1] + u[1] * (L / 2 + 34)] : m; h += text(sh[0], sh[1], d.t); }
    if (d.k === 'dia' || d.k === 'rad') { const a = P(d.a), c = P(d.c), T = P(add(d.a, d.o)); h += `<path class="ex" d="M${f(a[0])} ${f(a[1])}L${f(T[0])} ${f(T[1])}"/><path class="ar" d="${arrow(a[0], a[1], T[0] - a[0], T[1] - a[1])}"/>` + text(T[0], T[1], d.t); }
    if (d.k === 'ang') { const c = P(d.c), a = P(d.a), b = P(d.b), r = d.r || 42, ua = Math.atan2(a[1] - c[1], a[0] - c[0]), ub = Math.atan2(b[1] - c[1], b[0] - c[0]); let da = ub - ua; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI; const p1 = [c[0] + r * Math.cos(ua), c[1] + r * Math.sin(ua)], p2 = [c[0] + r * Math.cos(ub), c[1] + r * Math.sin(ub)], m = ua + da / 2; h += `<path class="ex" d="M${f(p1[0])} ${f(p1[1])}A${r} ${r} 0 0 ${da > 0 ? 1 : 0} ${f(p2[0])} ${f(p2[1])}"/>` + text(c[0] + (r + 20) * Math.cos(m), c[1] + (r + 20) * Math.sin(m), d.t); }
    return `<g class="${cl}" data-dim="${d.n || ''}">${h}</g>`;
  }
  /* картинка детали без своего холста на странице: один общий контекст на все миниатюры */
  let TH = null;
  Viewer.thumb = function (scene, view, w, h, marks, opt) {
    if (!TH) { const b = document.createElement('div'); b.className = 'v3box th3'; b.style.cssText = 'position:fixed;left:-3000px;top:0;visibility:hidden'; document.body.append(b); TH = new Viewer(b, { now: true, keep: true, nohover: true, pad: 8, dpr: 2, lw: 1.3 }); }
    if (!TH.ok) return ''; TH.box.style.width = w + 'px'; TH.box.style.height = h + 'px'; TH.opt.now = false; TH.colors(); TH.set(scene, true); TH.yaw = 0; TH.fit(scene.box); TH.view(view || 'iso');
    Object.entries(marks || {}).forEach(([n, how]) => { TH.hl[n] = how; }); cancelAnimationFrame(TH.rq); TH.rq = 0; TH.render(); return TH.cv.toDataURL('image/png');
  };
  window.Viewer = Viewer; window.Viewer.VIEWS = VIEWS;
})();
