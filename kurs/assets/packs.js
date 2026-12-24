/* Короткие записи на сайте сложены в большие файлы, сборка packs.py. Адрес записи: 14-01.mp3#t=12.34,13.66&b=74012-82345.
   Здесь new Audio(адрес) учится брать с сервера только эти байты. Скрипты страниц и тренажёров об этом не знают и работают как раньше. */
(function () {
  'use strict';
  var Real = window.Audio, P = window.HTMLMediaElement && HTMLMediaElement.prototype, raw = P && Object.getOwnPropertyDescriptor(P, 'src'), was = P && Object.getOwnPropertyDescriptor(P, 'currentSrc'), got = {}, whole = {};
  if (!raw || !was || !window.fetch || !window.Promise) return;
  // Safari даёт звук только внутри нажатия, а запись приходит чуть позже: пока её ждём, элемент играет тишину
  var apple = /^Apple/.test(navigator.vendor || ''), hush = 'data:audio/wav;base64,UklGRrQBAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YZABAACA' + new Array(134).join('gICA');

  function place(u) {
    var m = /^([^#]+)#(?:.*&)?b=(\d+)-(\d+)/.exec(u), k;
    if (m) return { url: m[1], a: +m[2], b: +m[3], t: u };
    k = window.MP3 && /(?:^|\/)mp3\/([^\/#]+)\.mp3$/.exec(u); k = k && MP3.at[k[1]];
    if (!k) return null;
    k = k.split(' '); m = MP3.bps[k[0]];
    return { url: MP3.dir + k[0] + '.mp3', a: +k[1], b: +k[1] + +k[2], t: MP3.dir + k[0] + '.mp3#t=' + (k[1] / m) + ',' + ((+k[1] + +k[2]) / m) };
  }

  function load(x) {
    var key = x.url + ' ' + x.a, p;
    if (got[key]) return got[key];
    p = whole[x.url] ? Promise.resolve(whole[x.url].slice(x.a, x.b)) : fetch(x.url, { headers: { Range: 'bytes=' + x.a + '-' + (x.b - 1) } }).then(function (r) {
      if (!r.ok) throw Error(r.status);
      return r.arrayBuffer().then(function (d) {
        if (r.status !== 206) { whole[x.url] = d; d = d.slice(x.a, x.b); }       // сервер не умеет отдавать части и прислал всё
        if (d.byteLength !== x.b - x.a) throw Error('length');
        return d;
      });
    });
    got[key] = p = p.then(function (d) { return URL.createObjectURL(new Blob([d], { type: 'audio/mpeg' })); });
    p.catch(function () { delete got[key]; });
    return p;
  }

  function dress(a) {
    var job = null, wish = 0, from = '';
    function put(u) { var r = a.playbackRate; raw.set.call(a, u); a.defaultPlaybackRate = a.playbackRate = r; }        // новый источник сбрасывает скорость
    Object.defineProperty(a, 'src', {
      configurable: true, enumerable: true,
      get: function () { return from || raw.get.call(a); },
      set: function (u) {
        var x = place(String(u)), mine;
        wish++; job = null; from = '';
        if (!x) { raw.set.call(a, u); return; }
        from = new URL(x.t, document.baseURI).href;
        mine = job = load(x).catch(function () { return x.t; }).then(function (b) {      // не вышло взять часть: пусть браузер сам откроет файл на нужной секунде
          if (job !== mine) return;
          job = null; a.loop = false; put(b);
        });
      }
    });
    Object.defineProperty(a, 'currentSrc', { configurable: true, get: function () { return from || was.get.call(a); } });
    a.play = function () {
      var my = ++wish, q;
      if (!job) return P.play.call(a);
      if (apple) { put(hush); a.loop = true; q = P.play.call(a); if (q) q.catch(function () { }); }
      return job.then(function () {
        if (my !== wish) throw new DOMException('stopped', 'AbortError');
        return P.play.call(a);
      });
    };
    a.pause = function () { wish++; P.pause.call(a); };
    return a;
  }

  window.Audio = function (u) { var a = dress(new Real()); if (u !== undefined) a.src = u; return a; };
  window.Audio.prototype = Real.prototype;
  // запись начинает грузиться, как только палец коснулся слова: к нажатию она уже здесь
  Audio.ahead = function (u) { var x = place(u || ''); if (x) load(x).catch(function () { }); };
  document.addEventListener('pointerdown', function (e) { var a = e.target.closest && e.target.closest('.say'); if (a) Audio.ahead(a.getAttribute('href')); }, { passive: true });
})();
