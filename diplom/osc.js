'use strict';
// Страница прибора. Данные приходят с USB (Web Serial), с сервера (relay.php) или из демо.
// Посылка: A5 5A | тип | длина (2 байта) | данные | CRC-16 (2 байта).

const CLOCK = 48e6, NO_ZERO = 0xFFFF;
const CMD = { INFO: 1, STATE: 2, CONFIG: 3, START: 4, STOP: 5 }, FRAME = 0x90;
const FRAME_SIZE = [1536, 3072, 1024];
const RATES = [[56, 80, 96, 120, 240, 480, 960, 2400, 4800, 9600, 24000, 48000],
               [12, 24, 48, 96, 240, 480, 960, 2400, 4800, 9600, 24000, 48000]];
const $ = id => document.getElementById(id);

// ---------- Протокол ----------

function crc16(a) {
  let c = 0xFFFF;
  for (const b of a) {
    c ^= b << 8;
    for (let i = 0; i < 8; i++) c = (c & 0x8000 ? c << 1 ^ 0x1021 : c << 1) & 0xFFFF;
  }
  return c;
}

function packet(type, data = []) {
  const body = [type, data.length & 255, data.length >> 8, ...data], c = crc16(body);
  return new Uint8Array([0xA5, 0x5A, ...body, c & 255, c >> 8]);
}

function configPacket(c) {
  const d = new DataView(new ArrayBuffer(12));
  d.setUint8(0, c.mode); d.setUint32(1, c.div, true); d.setUint8(5, c.source); d.setUint8(6, c.edge);
  d.setUint8(7, c.sweep); d.setUint16(8, c.pre, true); d.setUint16(10, c.level, true);
  return packet(CMD.CONFIG, new Uint8Array(d.buffer));
}

// Собирает посылки из кусков, испорченные пропускает
class Reader {
  buf = new Uint8Array(0);
  feed(part) {
    const b = new Uint8Array(this.buf.length + part.length);
    b.set(this.buf); b.set(part, this.buf.length);
    const out = [];
    let i = 0;
    while (b.length - i >= 7) {
      const n = b[i + 3] | b[i + 4] << 8;
      if (b[i] !== 0xA5 || b[i + 1] !== 0x5A || n > 4096) { i++; continue; }
      if (b.length - i < n + 7) break;
      if (crc16(b.subarray(i + 2, i + 5 + n)) !== (b[i + 5 + n] | b[i + 6 + n] << 8)) { i++; continue; }
      out.push({ type: b[i + 2], data: b.slice(i + 5, i + 5 + n) });
      i += n + 7;
    }
    this.buf = b.slice(i);
    return out;
  }
}

function parseFrame(a) {
  const d = new DataView(a.buffer, a.byteOffset, a.length);
  if (a.length < 19) return null;
  const f = { mode: a[2], forced: !!(a[3] & 1), div: d.getUint32(4, true), count: d.getUint16(8, true),
              trig: d.getUint16(10, true), sa: [a[12], a[13], a[14]], vdda: d.getUint16(15, true), zero: d.getUint16(17, true) };
  const adc = f.mode !== 1, la = f.mode !== 0;
  if (f.mode > 3 || !f.div || !f.vdda || f.count < 2 || f.sa.some(x => x > 2) || a.length !== 19 + f.count * (2 * adc + la)) return null;
  const s = scaleOf(f.sa, f.vdda, f.zero);
  f.rate = CLOCK / f.div;
  f.volts = adc ? Float32Array.from({ length: f.count }, (_, i) => (d.getUint16(19 + 2 * i, true) - s.zero) * s.step) : null;
  f.la = la ? a.slice(19 + 2 * adc * f.count) : null;
  return f;
}

function scaleOf(sa, vdda, zero) {
  const step = vdda / 1000 / 4096, k = [1, 1 / 10, 1 / 101][sa[1]] * [1, 1 / 2, 1 / 5][sa[2]];
  return { step: step / (8 * k), zero: zero === NO_ZERO ? 5 / 3 / step : zero };   // без калибровки: расчётные 5/3 В
}

// ---------- Измерения: те же правила, что в программе для Windows ----------

function measure(u, rate) {
  let min = Infinity, max = -Infinity;
  for (const v of u) { if (v < min) min = v; if (v > max) max = v; }
  const middle = (min + max) / 2, gap = (max - min) * 0.1, ups = [];
  let low = false, cross = 0;
  for (let i = 1; i < u.length; i++) {
    if (u[i - 1] < middle && u[i] >= middle) cross = i - 1 + (middle - u[i - 1]) / (u[i] - u[i - 1]);
    if (u[i] < middle - gap) low = true;
    if (u[i] > middle + gap && low) { ups.push(cross); low = false; }
  }
  const periodic = ups.length > 1;
  const from = periodic ? Math.round(ups[0]) : 0, to = periodic ? Math.round(ups.at(-1)) : u.length;
  let sum = 0, sq = 0, high = 0;
  for (let i = from; i < to; i++) { sum += u[i]; sq += u[i] * u[i]; high += u[i] > middle; }
  const n = to - from;
  return { min, max, mean: sum / n, rms: Math.sqrt(sq / n),
           freq: periodic ? (ups.length - 1) * rate / (ups.at(-1) - ups[0]) : null, duty: periodic ? high / n : null };
}

const number = v => v.toLocaleString('ru', { maximumSignificantDigits: 4 });
function unit(v, name, steps) {
  for (const [k, p] of steps) if (Math.abs(v) >= k * 0.9995) return `${number(v / k)} ${p}${name}`;
  return `0 ${name}`;
}
const timeText = v => unit(v, 'с', [[1, ''], [1e-3, 'м'], [1e-6, 'мк'], [1e-9, 'н']]);
const voltText = v => unit(v, 'В', [[1, ''], [1e-3, 'м'], [1e-6, 'мк']]);
const freqText = v => v < 1 ? `${number(v)} Гц` : unit(v, 'Гц', [[1e6, 'М'], [1e3, 'к'], [1, '']]);
const rateText = d => { const r = CLOCK / d; return r >= 1e6 ? `${number(r / 1e6)} млн/с` : `${(r / 1e3).toLocaleString('ru', { maximumSignificantDigits: 3 })} тыс./с`; };

// ---------- График ----------

const canvas = $('plot'), g = canvas.getContext('2d');
let frame = null, view = null, range = [-0.2, 0.2], levelShown = null;
let goal = null, old = null;              // куда едет вид; прежняя картинка, пока она растворяется
const PAD = { l: 62, r: 10, t: 14, b: 24 }, LANE = 26;

function niceStep(span, parts) {
  const raw = span / parts, base = 10 ** Math.floor(Math.log10(raw));
  return [1, 2, 5, 10].map(k => k * base).find(s => raw <= s * 1.0001);
}

const full = () => [-frame.trig / frame.rate, (frame.count - 1 - frame.trig) / frame.rate];

// Плавный переход: step получает долю пути от 0 до 1. Новый переход с тем же именем отменяет прежний.
const calm = matchMedia('(prefers-reduced-motion: reduce)'), moves = {};
function glide(name, ms, step) {
  cancelAnimationFrame(moves[name]);
  if (!ms || calm.matches) { step(1); return; }
  const start = performance.now();
  const next = now => {
    const p = Math.min(1, Math.max(0, (now - start) / ms));
    if (p < 1) moves[name] = requestAnimationFrame(next);
    step(1 - (1 - p) ** 3);
  };
  moves[name] = requestAnimationFrame(next);
}

function setView(next, ms = 0) {
  const was = view;
  goal = next;
  glide('view', ms, p => { view = p === 1 ? next : next.map((v, i) => was[i] + (v - was[i]) * p); draw(); });
}

function dissolve() {
  if (!canvas.width || !canvas.height) return;
  const was = document.createElement('canvas');
  was.width = canvas.width; was.height = canvas.height;
  was.getContext('2d').drawImage(canvas, 0, 0);
  glide('old', 250, p => { old = p < 1 ? { was, alpha: 1 - p } : null; draw(); });
}

function settle() {                       // сразу в конец всех переходов
  for (const name in moves) cancelAnimationFrame(moves[name]);
  view = goal; old = null;
  draw();
}

function draw() {
  const dpr = window.devicePixelRatio || 1, W = canvas.clientWidth, H = canvas.clientHeight;
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  }
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#10161b'; g.fillRect(0, 0, W, H);
  g.font = '12px system-ui, Arial, sans-serif'; g.textBaseline = 'middle';
  if (!frame) return;

  const w = W - PAD.l - PAD.r, bottom = H - PAD.b;
  const only = !frame.volts, laneH = only ? (bottom - PAD.t) / 6 : LANE;
  const lanesTop = only ? PAD.t : bottom - (frame.la ? 6 * LANE : 0), aBottom = lanesTop - (frame.la ? 8 : 0);
  const X = t => PAD.l + (t - view[0]) / (view[1] - view[0]) * w;
  const Y = u => aBottom - (u - range[0]) / (range[1] - range[0]) * (aBottom - PAD.t);
  const line = (x1, y1, x2, y2) => { g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); };

  g.lineWidth = 1; g.textAlign = 'center';
  const st = niceStep(view[1] - view[0], Math.max(3, Math.floor(W / 110)));
  for (let k = Math.ceil(view[0] / st - 1e-9); k * st <= view[1] + st * 1e-6; k++) {
    const x = X(k * st);
    g.strokeStyle = '#2b3640'; line(x, PAD.t, x, bottom);
    g.fillStyle = '#b9c6d2'; g.fillText(timeText(k * st), Math.min(x, W - 26), bottom + 13);
  }
  g.textAlign = 'right';
  const i0 = Math.max(0, Math.floor(view[0] * frame.rate + frame.trig)), i1 = Math.min(frame.count - 1, Math.ceil(view[1] * frame.rate + frame.trig));
  const T = i => X((i - frame.trig) / frame.rate);

  if (!only) {
    const sv = niceStep(range[1] - range[0], Math.max(3, Math.floor((aBottom - PAD.t) / 45)));
    for (let k = Math.ceil(range[0] / sv - 1e-9); k * sv <= range[1] + sv * 1e-6; k++) {
      g.strokeStyle = k ? '#2b3640' : '#4c5b69'; line(PAD.l, Y(k * sv), W - PAD.r, Y(k * sv));
      g.fillStyle = '#b9c6d2'; g.fillText(voltText(k * sv), PAD.l - 6, Y(k * sv));
    }
    g.save();
    g.beginPath(); g.rect(PAD.l, PAD.t, w, aBottom - PAD.t); g.clip();
    g.strokeStyle = '#ffd34d'; g.lineWidth = 1.5; g.lineJoin = 'round';
    g.beginPath();
    for (let i = i0; i <= i1; i++) g.lineTo(T(i), Y(frame.volts[i]));
    g.stroke();
    g.restore();
    if (levelShown !== null && levelShown >= range[0] && levelShown <= range[1]) {
      g.strokeStyle = g.fillStyle = '#ff8a3d'; g.setLineDash([5, 4]); line(PAD.l, Y(levelShown), W - PAD.r, Y(levelShown)); g.setLineDash([]);
      g.fillText('порог ' + voltText(levelShown), W - PAD.r - 4, Y(levelShown) - 9);
    }
  }
  if (frame.la) for (let b = 0; b < 6; b++) {
    const top = lanesTop + b * laneH, mid = top + laneH / 2, h = Math.min(18, laneH * 0.34);
    g.fillStyle = '#b9c6d2'; g.fillText('LA' + b, PAD.l - 6, mid);
    g.strokeStyle = '#2b3640'; g.lineWidth = 1; line(PAD.l, top + laneH, W - PAD.r, top + laneH);
    g.save();
    g.beginPath(); g.rect(PAD.l, top, w, laneH); g.clip();
    g.strokeStyle = '#7ee081'; g.lineWidth = 1.2;
    g.beginPath();
    let y = null;
    for (let i = i0; i <= i1; i++) {
      const ny = frame.la[i] >> b & 1 ? mid - h : mid + h;
      if (y === null) g.moveTo(T(i), ny);
      else if (ny !== y) { g.lineTo(T(i), y); g.lineTo(T(i), ny); }
      y = ny;
    }
    g.lineTo(T(i1), y);
    g.stroke();
    g.restore();
  }
  if (!frame.forced && X(0) >= PAD.l) {
    g.fillStyle = '#ff8a3d'; g.beginPath(); g.moveTo(X(0) - 5, 2); g.lineTo(X(0) + 5, 2); g.lineTo(X(0), 11); g.fill();
  }
  if (old) { g.globalAlpha = old.alpha; g.drawImage(old.was, 0, 0, W, H); g.globalAlpha = 1; }
}

function zoom(k, px, ms) {
  if (!frame) return;
  const [a, b] = full(), part = (px - PAD.l) / (canvas.clientWidth - PAD.l - PAD.r), t = view[0] + part * (view[1] - view[0]);
  const width = Math.min(b - a, Math.max(8 / frame.rate, (goal[1] - goal[0]) * k));
  const from = Math.min(Math.max(a, t - part * width), b - width);
  setView([from, from + width], ms);
}

canvas.addEventListener('wheel', e => {
  e.preventDefault();
  const turn = e.deltaY * (e.deltaMode ? 33 : 1) / (e.ctrlKey ? 22 : 100);   // щелчок колеса 1, тачпад шлёт мелкие доли
  zoom(1.25 ** Math.min(1, Math.max(-1, turn)), e.offsetX, 160);
}, { passive: false });
canvas.addEventListener('dblclick', showAll);
const fingers = new Map();
canvas.addEventListener('pointerdown', e => { fingers.set(e.pointerId, e.offsetX); canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => {
  if (!frame || !fingers.has(e.pointerId)) return;
  const before = [...fingers.values()];
  fingers.set(e.pointerId, e.offsetX);
  const now = [...fingers.values()];
  if (now.length === 2) {
    zoom(Math.max(10, Math.abs(before[0] - before[1])) / Math.max(10, Math.abs(now[0] - now[1])), (now[0] + now[1]) / 2);
  } else {
    const [a, b] = full(), width = view[1] - view[0];
    const from = Math.min(Math.max(a, view[0] - (now[0] - before[0]) / (canvas.clientWidth - PAD.l - PAD.r) * width), b - width);
    setView([from, from + width]);
  }
});
for (const n of ['pointerup', 'pointercancel']) canvas.addEventListener(n, e => fingers.delete(e.pointerId));
new ResizeObserver(draw).observe(canvas);

function showAll() { if (frame) setView(full(), 250); }

// ---------- Показ кадра ----------

let state = { sa: [0, 0, 0], vdda: 3300, zero: NO_ZERO, zeros: [NO_ZERO, NO_ZERO, NO_ZERO] };

function showSwitches(sa, vdda) {
  const changed = sa.some((v, i) => v !== state.sa[i]);
  Object.assign(state, { sa, vdda, zero: state.zeros[sa[2]] });
  $('sa1').textContent = ['DC', 'AC', 'GND'][sa[0]];
  $('sa2').textContent = ['1', '1/10', '1/101'][sa[1]];
  $('sa3').textContent = ['1', '1/2', '1/5'][sa[2]];
  $('zero').textContent = state.zero === NO_ZERO ? 'не откалиброван' : 'откалиброван';
  const s = scaleOf(sa, vdda, state.zero), next = [(0 - s.zero) * s.step, (4095 - s.zero) * s.step];
  if (Math.abs(next[1] - range[1]) > 0.02 * next[1]) range = next;        // питание чуть плавает, шкалу не дёргаем
  return changed;
}

function showFrame(f) {
  state.zeros[f.sa[2]] = f.zero;
  const scale = range, changed = showSwitches(f.sa, f.vdda);
  const same = frame && frame.rate === f.rate && frame.trig === f.trig && frame.count === f.count;
  const first = !frame;
  if (!same || range !== scale) dissolve();
  frame = f;
  if (same) draw(); else setView(full());
  if (first) refresh();
  const m = f.volts && measure(f.volts, f.rate), quiet = !m || m.max - m.min < 24 * scaleOf(f.sa, f.vdda, f.zero).step;
  readings = {
    freq: !quiet && m.freq ? freqText(m.freq) : '–',
    period: !quiet && m.freq ? timeText(1 / m.freq) : '–',
    duty: !quiet && m.freq ? (m.duty * 100).toLocaleString('ru', { maximumFractionDigits: 1 }) + ' %' : '–',
    swing: m ? voltText(m.max - m.min) : '–',
    mean: m ? voltText(m.mean) : '–',
    rms: m ? voltText(m.rms) : '–',
  };
  const wait = readingsAt + 250 - performance.now();
  if (wait <= 0) showReadings(); else readingsTimer ||= setTimeout(showReadings, wait);
  if (changed && link?.config) link.config();                             // порог в вольтах тот же, код другой
}

// Кадров много раз в секунду, а цифры меняем раз в 250 мс: иначе они мелькают и их не прочитать
let readings = {}, readingsAt = 0, readingsTimer = 0;
function showReadings() {
  clearTimeout(readingsTimer);
  readingsTimer = 0; readingsAt = performance.now();
  for (const id in readings) $(id).textContent = readings[id];
}

function say(text, bad = false) {
  if ($('status').textContent !== text) $('status').textContent = text;
  $('status').className = bad ? 'bad' : '';
}

// ---------- Источники ----------

let link = null, running = false, single = false;

function currentConfig() {
  const mode = +$('mode').value, s = scaleOf(state.sa, state.vdda, state.zero);
  return { mode, div: +$('rate').value, source: +$('source').value, edge: +$('edge').value, sweep: single ? 2 : +$('sweep').value,
           pre: Math.round(FRAME_SIZE[mode] / 10),
           level: Math.min(4095, Math.max(0, Math.round((+$('level').value || 0) / s.step + s.zero))) };
}

// Прибор на USB. Команды идут по одной: следующая после ответа.
class UsbLink {
  static async open() {
    const port = await navigator.serial.requestPort({ filters: [{ usbVendorId: 0x1A86 }] });
    await port.open({ baudRate: 921600, bufferSize: 16384 });
    const l = new UsbLink();
    l.port = port; l.writer = port.writable.getWriter(); l.waiting = null; l.tail = Promise.resolve(); l.closed = false;
    l.loop = l.read();
    try {
      const i = await l.ask(CMD.INFO);
      if (i[1] !== 1) throw new Error('Версия прошивки не подходит к этой странице');
      state.zeros = [0, 1, 2].map(k => i[14 + 2 * k] | i[15 + 2 * k] << 8);
      l.name = `USB, прошивка ${i[2]}.${i[3]}`;
      const s = await l.ask(CMD.STATE);
      showSwitches([s[1], s[2], s[3]], s[4] | s[5] << 8);
      await l.config();
    } catch (e) { await l.close(); throw e; }
    return l;
  }
  async read() {
    const reader = new Reader();
    try {
      while (!this.closed && this.port.readable) {
        this.reader = this.port.readable.getReader();
        try {
          for (;;) {
            const { value, done } = await this.reader.read();
            if (done) return;
            for (const p of reader.feed(value)) this.take(p);
          }
        } catch (e) {
          if (e.name === 'NetworkError') throw e;       // прибор отключили; остальные сбои приёма переживаем
        } finally { this.reader.releaseLock(); }
      }
    } catch { if (!this.closed) { disconnect(); say('Прибор отключён от USB', true); } }
  }
  take(p) {
    if (p.type === FRAME) {
      const f = parseFrame(p.data);
      if (f && running && link === this) gotFrame(f);
    } else if (this.waiting?.type === p.type) this.waiting.done(p.data);
  }
  ask(cmd, data = packet(cmd)) {
    const job = async () => {
      for (let i = 0; i < 4 && !this.closed; i++) {
        const answer = new Promise(done => { this.waiting = { type: cmd | 0x80, done }; setTimeout(() => done(null), 400); });
        await this.writer.write(data);
        const r = await answer;
        this.waiting = null;
        if (r) return r;
      }
      throw new Error('Прибор не отвечает');
    };
    const r = this.tail.then(job);
    this.tail = r.catch(() => {});
    return r;
  }
  config() { return this.ask(CMD.CONFIG, configPacket(currentConfig())); }
  async start() { await this.config(); await this.ask(CMD.START); }
  stop() { return this.ask(CMD.STOP); }
  async close() {
    this.closed = true;
    try { await this.reader?.cancel(); await this.loop; this.writer.releaseLock(); await this.port.close(); } catch { /* порт уже закрыт */ }
  }
}

// Просмотр издалека: забирает с сервера последний кадр
class RemoteLink {
  constructor(key) { this.key = key; this.name = 'просмотр издалека'; this.tag = ''; this.poll(); }
  async poll() {
    let wait = 400;
    try {
      const bytes = new TextEncoder().encode(this.key);
      const r = await fetch('relay.php?have=' + this.tag, { headers: { 'X-Key': btoa(String.fromCharCode(...bytes)) }, cache: 'no-store' });
      if (this.closed) return;
      if (r.status === 403) { disconnect(); say('Пароль не подошёл', true); return; }
      if (r.status === 503) { disconnect(); say('На сайте ещё не заданы пароли, см. config.php', true); return; }
      const age = +r.headers.get('X-Age');
      if (r.status === 200) {
        const [p] = new Reader().feed(new Uint8Array(await r.arrayBuffer())), f = p && parseFrame(p.data);
        if (this.closed) return;
        this.tag = r.headers.get('X-Tag');
        if (f) showFrame(f);
      } else if (r.status !== 204 && r.status !== 404) throw new Error();
      if (r.status === 404) say('Программа на компьютере с прибором ещё ничего не присылала');
      else if (age > 5) { say('Новых данных нет, показан последний кадр', true); wait = 2000; }
      else say('Идёт передача');
    } catch { say('Нет связи с сайтом, пробую снова', true); wait = 3000; }
    if (!this.closed) setTimeout(() => this.poll(), wait);
  }
  close() { this.closed = true; }
}

// Учебный сигнал: синус 1 кГц с третьей гармоникой, на линиях LA счётчик
class DemoLink {
  name = 'демо, учебный сигнал';
  constructor() { state.zeros = [2068, 2068, 2068]; showSwitches([0, 1, 1], 3300); }
  config() { this.c = currentConfig(); }
  start() { this.config(); clearInterval(this.timer); this.timer = setInterval(() => this.tick(), 60); }
  stop() { clearInterval(this.timer); }
  close() { this.stop(); }
  signal(t) { const w = 2 * Math.PI * 1000 * t; return Math.sin(w) + 0.2 * Math.sin(3 * w); }
  lines(t) { return Math.floor(t * 32000) & 63; }
  tick() {
    const c = this.c, step = c.div / CLOCK, s = scaleOf(state.sa, 3300, 2068), n = FRAME_SIZE[c.mode], level = (c.level - 2068) * s.step;
    const on = t => c.source === 1 ? this.signal(t) > level : !!(this.lines(t) >> (c.source - 2) & 1);
    let t0 = Math.random() * 1e-3, found = false;
    for (let i = 0; c.source && i < 4000 && !found; i++) {
      const t = 0.01 + i * 1e-6;
      if (on(t - 1e-6) === !!c.edge && on(t) === !c.edge) { t0 = t; found = true; }
    }
    if (c.source && !found && c.sweep) return;
    const f = { mode: c.mode, forced: !found, div: c.div, count: n, trig: c.pre, sa: [0, 1, 1], vdda: 3300, zero: 2068, rate: CLOCK / c.div, volts: null, la: null };
    const at = i => t0 + (i - c.pre) * step + 1;
    if (c.mode !== 1) f.volts = Float32Array.from({ length: n }, (_, i) => this.signal(at(i)) + (Math.random() - 0.5) * 0.008);
    if (c.mode !== 0) f.la = Uint8Array.from({ length: n }, (_, i) => this.lines(at(i)));
    gotFrame(f);
  }
}

function gotFrame(f) {
  if (!running) return;
  showFrame(f);
  if (single) { setRunning(false); link.stop(); say('Кадр записан'); }
  else say(!f.forced ? 'Запуск есть' : $('source').value === '0' ? 'Запись' : 'Запуска нет, кадр записан без него');
}

// ---------- Кнопки ----------

function setRunning(on) { running = on; refresh(); }

function refresh() {
  const active = link && !(link instanceof RemoteLink);
  $('run').disabled = $('single').disabled = !active || running;
  $('stop').disabled = !active || !running;
  $('settings').hidden = $('controls').hidden = link instanceof RemoteLink;
  $('usb').hidden = $('remote').hidden = $('demo').hidden = !!link;
  $('off').hidden = !link;
  $('device').textContent = link ? link.name : 'не подключён';
  $('edge').disabled = $('sweep').disabled = $('source').value === '0';
  $('level').disabled = $('source').value !== '1';
  levelShown = active && $('source').value === '1' ? +$('level').value || 0 : null;
  $('png').disabled = $('csv').disabled = $('all').disabled = !frame;
  draw();
}

function disconnect() {
  const l = link;
  link = null; running = single = false;
  l?.close();
  refresh();
}

async function attempt(action) {
  try { await action(); } catch (e) { disconnect(); say(e.message || 'Не получилось', true); }
}

$('usb').onclick = async () => {
  if (!('serial' in navigator)) {
    say(window.isSecureContext ? 'Этот браузер не работает с COM-портом. Откройте страницу в Chrome, Edge, Opera или Firefox на компьютере.'
                               : 'Страницу надо открыть по адресу https://', true);
    return;
  }
  try {
    say('Подключаюсь…');
    link = await UsbLink.open();
    say('Прибор подключён, нажмите «Пуск»');
  } catch (e) {
    say(e.name === 'NotFoundError' ? 'Прибор не выбран' :
        e.name === 'NetworkError' || e.name === 'InvalidStateError' ? 'Порт занят. Закройте программу осциллографа и повторите.' : e.message, true);
  }
  refresh();
};
$('demo').onclick = () => { link = new DemoLink(); refresh(); $('run').click(); };
$('remote').onclick = () => { $('key').value = ''; $('login').returnValue = ''; $('login').showModal(); };
$('login').onclose = () => {
  if ($('login').returnValue !== 'ok' || !$('key').value) return;
  link = new RemoteLink($('key').value); $('key').value = ''; say('Соединяюсь с сайтом…'); refresh();
};
$('off').onclick = async () => {
  if (running && link instanceof UsbLink) await link.stop().catch(() => {});
  disconnect(); say('Отключено');
};
$('run').onclick = () => { single = false; setRunning(true); say('Запись'); attempt(() => link.start()); };
$('single').onclick = () => { single = true; setRunning(true); say('Жду запуска'); attempt(() => link.start()); };
$('stop').onclick = () => { setRunning(false); say('Остановлено'); attempt(() => link.stop()); };
$('all').onclick = showAll;

function fillRates() {
  const mode = +$('mode').value, old = $('rate').value || '240', list = RATES[mode === 1 ? 1 : 0].filter(d => mode !== 2 || d >= 68);
  $('rate').replaceChildren(...list.map(d => new Option(rateText(d), d)));
  $('rate').value = list.includes(+old) ? old : '240';
}
$('mode').addEventListener('change', fillRates);
for (const id of ['mode', 'rate', 'source', 'edge', 'sweep', 'level'])
  $(id).addEventListener('change', () => { refresh(); if (link?.config) attempt(() => link.config()); });

function save(blob, name) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
$('png').onclick = () => { settle(); canvas.toBlob(b => save(b, 'Осциллограмма.png')); };
$('csv').onclick = () => {                              // тот же вид, что у программы: она такой файл откроет
  const n = v => String(+v.toPrecision(9)).replace('.', ','), f = frame;
  const rows = [`Отсчётов в секунду;${n(f.rate)};Запуск;${f.trig}`,
                'Время, с' + (f.volts ? ';U, В' : '') + (f.la ? ';LA0;LA1;LA2;LA3;LA4;LA5' : '')];
  for (let i = 0; i < f.count; i++)
    rows.push(n((i - f.trig) / f.rate) + (f.volts ? ';' + n(f.volts[i]) : '') + (f.la ? [0, 1, 2, 3, 4, 5].map(b => ';' + (f.la[i] >> b & 1)).join('') : ''));
  save(new Blob(['\uFEFF' + rows.join('\n') + '\n'], { type: 'text/csv' }), 'Запись.csv');
};

fillRates();
refresh();
