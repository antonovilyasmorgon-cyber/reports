/* NUCLEO-F446RE в объёме: детали, перемычки, кнопки, светодиоды. Свой WebGL без библиотек.
   Размеры в миллиметрах сняты с чертежа ST (UM1724, рис. 5), начало в левом верхнем углу платы, USB вверху, y вниз.
   Кто от чего питается и что показывает LD1: UM1724, разделы 6.2-6.4, и схема MB1136: LD3 стоит сразу за JP5, до стабилизатора и до JP6.
   Объём включается по нажатию. До этого, а также там, где нет WebGL, та же плата нарисована сверху на обычном холсте. */
(function () {
  'use strict';
  var L = window.LIVE, h = L.h, D = document, PI = Math.PI, W = 70, HH = 82.5, UP = 56;
  var INK = '#2c5f9e', HOT = [1, .5, .05], BL = [.13, .135, .15], GOLD = [.86, .7, .36], STEEL = [.74, .76, .79];

  /* ---------- детали ---------- */
  // at: где висит имя, box: что считается попаданием [x0, y0, x1, y1, высота]
  var PARTS = [null,
    { n: 'CN1', s: 'разъём USB', t: 'Гнездо Mini-B. Через него идут питание, прошивка и текст.', at: [[47.1, 3, 4]], box: [[43, -2, 51.2, 7.8, 4], [42, -24, 52.2, -2, 6]] },
    { n: 'LD1', s: 'светодиод связи', t: 'Показывает, как ST-LINK разговаривает с компьютером.', at: [[60.4, 6.35, 2]], box: [[58.6, 4.8, 62.2, 7.9, 2]] },
    { n: 'CN2', s: 'перемычки программатора', t: 'Два колпачка соединяют ST-LINK с нижней микросхемой. По ним идут запись и отладка.', at: [[22.2, 6.35, 8.6]], box: [[20.8, 1, 23.6, 11.6, 8.6]] },
    { n: 'U2', s: 'микросхема ST-LINK', t: 'Программатор. Внутри программа от ST, её вы не меняете.', at: [[35, 15.2, 1.5]], box: [[30.5, 10.7, 39.5, 19.7, 1.5]] },
    { n: 'B1, USER', s: 'синяя кнопка', t: 'Её читает ваша программа, вывод PC13. Здесь по нажатию меняется скорость LD2.', at: [[26.7, 29.2, 8]], box: [[23.2, 25.9, 30.2, 32.5, 8]] },
    { n: 'B2, RESET', s: 'чёрная кнопка', t: 'Запускает программу с начала, чем бы та ни была занята.', at: [[43.2, 29.2, 8]], box: [[39.7, 25.9, 46.7, 32.5, 8]] },
    { n: 'LD2', s: 'зелёный светодиод', t: 'Им управляет ваша программа, вывод PA5.', dn: 1, at: [[44.4, 43.1, .8]], box: [[43, 42.2, 46, 44, .8]] },
    { n: 'LD3', s: 'красный светодиод', t: 'Горит, когда до нижней части платы дошли 5 В.', dn: 1, at: [[22.8, 44.4, .8]], box: [[21.3, 43.4, 24.3, 45.4, .8]] },
    { n: 'JP5', s: 'выбор питания', t: 'Сторона U5V – питание от кабеля USB, сторона E5V – от внешнего источника.', at: [[45.8, 35, 8.6]], box: [[41.8, 33.6, 49.8, 36.3, 8.6]] },
    { n: 'JP6, IDD', s: 'питание микросхемы', t: 'Через этот колпачок ток идёт в микроконтроллер. На его место включают амперметр, чтобы измерить потребление.', at: [[34.3, 41.3, 8.6]], box: [[31.6, 40, 37, 42.6, 8.6]] },
    { n: 'U5', s: 'микроконтроллер', t: 'STM32F446RET6. Для него вы и пишете программы.', at: [[32.5, 58.4, 1.6]], box: [[26.4, 52.4, 38.5, 64.4, 1.6]] },
    { n: 'CN5, CN6, CN8, CN9', s: 'гнёзда Arduino', t: 'Для проводов и плат расширения. Имена контактов напечатаны рядом.', at: [[59.13, 44.2, 8.6, 'CN5'], [10.87, 50.8, 8.6, 'CN6'], [10.87, 71.1, 8.6, 'CN8'], [59.13, 68.6, 8.6, 'CN9']], box: [[57.8, 31.4, 60.4, 56.9, 8.6], [9.6, 40.6, 12.1, 61, 8.6], [9.6, 63.4, 12.1, 78.8, 8.6], [57.8, 58.3, 60.4, 78.8, 8.6]] },
    { n: 'CN7, CN10', s: 'штыри ST morpho', t: 'На них выведены почти все ножки микросхемы.', at: [[4.5, 54.6, 8.6, 'CN7'], [65.5, 54.6, 8.6, 'CN10']], box: [[2, 30.4, 7.1, 78.8, 8.6], [62.9, 30.4, 68.1, 78.8, 8.6]] }
  ];
  // что двигается или светится: номер предмета в буфере. 0 - неподвижное, 1..13 - сами детали
  var CA = 14, CB = 15, C5 = 16, C6 = 17, P1 = 18, P2 = 19, USB = 20, G1 = 21, G2 = 22, G3 = 23, N = 24;
  var OWN = { 14: 3, 15: 3, 16: 9, 17: 10, 18: 5, 19: 6, 20: -1 };

  /* ---------- геометрия: всё собрано из призм ---------- */
  var list = [];
  function rect(x0, y0, x1, y1) { return [[x0, y0], [x0, y1], [x1, y1], [x1, y0]]; }
  function round(x, y, rx, ry, n) { for (var p = [], i = 0; i < n; i++) p.push([x + rx * Math.cos(2 * PI * i / n), y - ry * Math.sin(2 * PI * i / n)]); return p; }
  function pill(x, y, w, l, n) { for (var p = [], i = 0; i <= 2 * n + 1; i++) { var a = PI * (i > n ? i - 1 : i) / n; p.push([x + w / 2 * Math.cos(a), y - (i > n ? -1 : 1) * (l - w) / 2 - w / 2 * Math.sin(a)]); } return p; }
  // контур, низ, верх, цвет, предмет; c - фаска, m - металл, t - верх с рисунка платы, s - гладкие бока
  function put(p, z0, z1, col, o, x) { x = x || {}; list.push({ p: p, a: z0, b: z1, c: col, o: o || 0, k: x.c || 0, m: x.m || 0, t: x.t ? 1 : 0, s: !!x.s }); }
  function box(x, y, w, l, z0, z1, col, o, k) { put(rect(x - w / 2, y - l / 2, x + w / 2, y + l / 2), z0, z1, col, o, k); }
  var PIN = 2.54, HEAD = [], SOCK = [];
  // штыри: n контактов от (x, y) с шагом dx, dy; long - торчат и снизу
  function pins(x, y, n, across, o, long) {
    var l = n * PIN - .1, cx = across ? x + (n - 1) * PIN / 2 : x, cy = across ? y : y + (n - 1) * PIN / 2;
    box(cx, cy, across ? l : 2.4, across ? 2.4 : l, 0, 2.5, BL, o, { c: .25 }); HEAD.push([cx, cy, across ? l : 2.4, across ? 2.4 : l]);
    for (var i = 0; i < n; i++) box(across ? x + i * PIN : x, across ? y : y + i * PIN, .64, .64, long ? -8.5 : 2.4, 8.4, GOLD, o, { c: .16, m: .8 });
  }
  function sock(x, y, n, o) { box(x, y + (n - 1) * PIN / 2, 2.5, n * PIN, 0, 8.5, BL, o, { t: 1 }); SOCK.push([x, y, n]); }
  function cap(x, y, across, o) { var w = across ? 5 : 2.36, l = across ? 2.36 : 5; box(x, y, w, l, 2.55, 8.7, [.1, .105, .12], o, { c: .35 }); box(x, y, w - 1.5, l - 1.5, 8.6, 8.72, [.24, .25, .28], o); }
  function chip(x, y, w, l, z, o) { box(x, y, w, l, .12, z, [.17, .175, .19], o, { t: 1 }); }
  // мелочь с двумя контактами: конденсатор или резистор
  function two(x, y, across, col, w, l, z) {
    w = w || 1.6; l = l || .82; z = z || .6; var e = w * .22, d = (w - e) / 2, s = across ? function (a, b, c, k, m, q) { box(x + a, y, b, c, .05, k, m, 0, q); } : function (a, b, c, k, m, q) { box(x, y + a, c, b, .05, k, m, 0, q); };
    s(0, w - 2 * e, l, z, col); s(-d, e, l + .02, z + .02, [.8, .81, .83], { m: .4 }); s(d, e, l + .02, z + .02, [.8, .81, .83], { m: .4 });
  }

  function build() {
    var i, C = [.72, .6, .45], R = [.2, .21, .23];
    pins(3.25, 31.74, 19, 0, 13, 1); pins(5.79, 31.74, 19, 0, 13, 1); pins(64.21, 31.74, 19, 0, 13, 1); pins(66.75, 31.74, 19, 0, 13, 1);
    sock(10.87, 41.9, 8, 12); sock(10.87, 64.76, 6, 12); sock(59.13, 32.76, 10, 12); sock(59.13, 59.68, 8, 12);
    pins(8.29, 8.88, 6, 0); pins(12.09, 19.73, 2, 0); pins(33.04, 2.54, 2, 1);
    pins(3.25, 3.8, 2, 0); cap(3.25, 5.07, 0, 0); pins(66.75, 3.8, 2, 0); cap(66.75, 5.07, 0, 0);
    pins(22.22, 2.54, 4, 0, 3); cap(22.22, 3.81, 0, CA); cap(22.22, 8.89, 0, CB);
    pins(43.28, 34.96, 3, 1, 9); cap(47.09, 34.96, 1, C5); pins(33.04, 41.3, 2, 1, 10); cap(34.31, 41.3, 1, C6);
    // USB
    box(47.1, 3.05, 7.7, 9.1, .1, 4, STEEL, 1, { c: .45, m: .75 }); box(47.1, -1.52, 6.4, .06, .75, 3.4, [.06, .06, .07], 1); box(47.1, 3.4, 5.4, .5, 3.98, 4.03, [.5, .52, .55], 1); box(43.2, 6.4, 1.2, 1.8, 0, 1.2, STEEL, 1, { m: .7 }); box(51, 6.4, 1.2, 1.8, 0, 1.2, STEEL, 1, { m: .7 });
    box(47.1, -.2, 6.3, 8, .9, 3.2, STEEL, USB, { m: .8 }); put([[42.4, -5.6], [42.4, -17], [44, -20.5], [50.2, -20.5], [51.8, -17], [51.8, -5.6], [50.8, -4.2], [43.4, -4.2]], -1.4, 5.6, [.16, .17, .19], USB, { c: 1.1 }); box(47.1, -10.5, 4, 5, 5.5, 5.72, [.3, .31, .34], USB);
    // светодиоды
    box(60.4, 6.35, 3.4, 2.8, .05, 1.9, [.95, .95, .93], 0, { c: .15 }); put(round(60.4, 6.35, 1.15, 1.15, 18), 1.8, 1.93, [.84, .85, .8], 2);
    [[44.4, 43.1, 7, [.78, .84, .76]], [22.8, 44.4, 8, [.86, .8, .76]]].forEach(function (q) { box(q[0], q[1], 1.7, .9, .05, .42, [.92, .9, .84]); box(q[0], q[1], 1, .86, .4, .85, q[3], q[2], { c: .12 }); });
    // кнопки
    [[26.7, [.09, .5, .86], P1, 5], [43.17, [.12, .125, .14], P2, 6]].forEach(function (q) {
      box(q[0], 29.2, 6.1, 6.1, .1, 3.3, [.15, .155, .17], q[3], { c: .2 }); box(q[0], 29.2, 5.7, 5.7, 3.25, 3.5, STEEL, q[3], { m: .7 }); [-1, 1].forEach(function (a) { [-2.2, 2.2].forEach(function (b) { box(q[0] + a * 3.9, 29.2 + b, 1.7, .9, .02, .3, STEEL, 0, { m: .6 }); }); });
      put(round(q[0], 29.2, 1.8, 1.8, 20), 3.4, 5, q[1], q[2], { s: 1 }); put(round(q[0], 29.2, 2.75, 2.75, 28), 4.9, 8.2, q[1], q[2], { s: 1, c: .5 });
    });
    // микросхемы, кварцы, крупные детали
    chip(32.47, 58.4, 10, 10, 1.55, 11); chip(35, 15.23, 7, 7, 1.5, 4); chip(60.95, 19.6, 4.9, 3.9, 1.7); chip(51.5, 16.4, 1.7, 2.9, 1.2); chip(55.7, 15.8, 1.4, 2.6, 1.1); chip(29.1, 36.8, 3.5, 6.5, 1.7); chip(45.8, 39.3, 3, 3, .95);
    chip(12.8, 8.8, 1.4, 1.1, .9); chip(51.5, 9.9, 1.4, 1.1, .9); chip(54.7, 20.2, 1.3, 1.6, .9); chip(21.2, 34.96, 4.4, 2.7, 2.2);
    box(32.6, 36.8, 2, 3.1, .05, .35, STEEL, 0, { m: .6 });
    put(pill(25.44, 16.5, 4.3, 10.6, 9), .3, 3.6, [.8, .79, .74], 0, { s: 1, c: .5, m: .8 }); put(pill(25.44, 16.5, 5, 11.4, 9), .02, .4, STEEL, 0, { s: 1, m: .7 });
    box(20.5, 73.6, 8, 3.8, .1, 2.6, [.15, .155, .17], 0, { c: .2 }); [16, 25].forEach(function (x) { [72.2, 75].forEach(function (y) { box(x, y, 1.4, 1, .02, .3, STEEL, 0, { m: .6 }); }); });
    two(21.2, 38.7, 1, [.85, .62, .16], 4.6, 3, 2.1); two(35.6, 36.8, 0, [.85, .62, .16], 4, 2, 1.7); two(28.6, 46, 0, C, 3.4, 1.7, 1.3); two(43.9, 53.8, 1, C, 3.2, 1.7, 1.3); two(43.9, 56.2, 1, C, 3.2, 1.7, 1.3);
    // мелочь: x, y, направление (h лежит, v стоит), r резистор, c конденсатор. Места сняты с чертежа по площадкам
    ('12.8,6.9hr 12.8,10.7hr 12.8,12.6hr 12.8,14.5hr 12.8,16.4hr 18.5,13.2hr 28,6.9vr 29.2,6.9vr 32.5,6.9vc 34.3,6.9vr 35.6,6.9vr 36.9,6.9vr 42,11.9vc 43.8,11.9vr 45.8,11.9vr 47,11.9vr 48.3,11.9vr 50.8,11.9vc 52.2,11.9vc ' +
      '54.6,11.9vr 55.8,11.9vr 57.2,11.9vr 58.4,11.9vr 59.7,11.9vr 60.9,11.9vr 17.8,15.7vr 19.2,15.7vr 17.8,18.3vr 19.2,18.3vr 22.3,14.6vc 22.3,17.4vc 28.6,16.4vc 43.2,17hr 43.2,18.6hr 47.1,17vc 48.9,17vc 5.8,19.6vr 50.8,20.2vc 52.8,20.2vc 56.6,20.1vr 37.5,21.5hc ' +
      '35,26.5hc 35,28.5hr 35,30.3hc 35,32.3hr 41.2,39.2vc 42.5,39.2vc 49,39.2vc 50.2,39.2vc 47.7,43hr 26.7,47.4vc 22.9,47.5hr 43.3,51.9hc 21.7,61.4vr 23.5,61.4vc 43.2,62.6vc 44.6,62.6vc 26.8,68.3vr 28,68.3vr 29.3,68.3vr 30.5,68.3vr 31.8,68.3vc 35.3,67.6hc 24.2,68.9hc 29.3,76hc 31.8,76hc 24.2,77hc')
      .split(' ').forEach(function (q) { var a = /^([\d.]+),([\d.]+)(.)(.)$/.exec(q); two(+a[1], +a[2], a[3] === 'h', a[4] === 'r' ? R : C); });
  }

  /* ---------- рисунок платы сверху: шелкография, выводы, надписи на корпусах ---------- */
  var SLOT = [[-1, 16], [18.5, 39], [42.1, 50.4], [53.65, 71]], HOLE = [[10.87, 27.93], [59.06, 29.2], [43.89, 80]];
  var EDGE = [[1.2, 0], [0, 1.2], [0, 79.2], [1.2, 80.4], [11.4, 80.4], [13.5, 82.5], [46.5, 82.5], [48.6, 80.4], [68.8, 80.4], [70, 79.2], [70, 1.2], [68.8, 0]];
  var TXT = 'CN12 3.2 1.4|GND 3.3 9.2|CN11 66.6 1.4|GND 66.7 9.2|SWD 8.3 6.7|CN4 8.3 23.6|CN3 12.1 17.8|TX 14.9 20.1|RX 14.9 22.6|JP4 3.2 16.9|CN2 22.2 13|JP1 38.6 3.2|CN1 53.4 4|LD1 60.4 3.6|COM 60.4 9.4|U2 30 11|X1 21.6 23|T2 64.8 16.8|USER 18.6 27.1|B1 21.4 29.6|RESET 50 27.1|B2 48.6 29.6|MB1136 12.8 32.4 l 1.9|rev C 12.8 34.7 l 1.9|D4 21.2 32.4|C16 21.2 41.8|U3 25.5 41.3|E5V 41 34.9 v|U5V 51 34.9 v|JP5 48.6 32.4|PWR 45.8 37.2|U4 45.8 41.4|JP6 30.8 41.3 v|IDD 34.3 43.8|LD3 22.8 42.9|R32 22.9 49.2|LD2 44.4 45|R31 47.7 45|U5 24.4 64.6|X2 17.6 70.7|X3 37.4 75.6|' +
    'E5V 7.5 36.8 l|GND 7.5 39.4 l|IOREF 12.7 44.44 l|NRST 12.7 46.98 l|3V3 12.7 49.52 l|5V 12.7 52.06 l|GND 12.7 54.6 l|GND 12.7 57.14 l|VIN 12.7 59.68 l|POWER 18.5 52.8 v|CN6 10.9 62.2|A0 12.7 64.76 l|A1 12.7 67.3 l|A2 12.7 69.84 l|A3 12.7 72.38 l|A4 12.7 74.92 l|A5 12.7 77.46 l|CN8 10.9 80|CN7 4.5 80|' +
    'SCL/D15 57.4 32.76 r|SDA/D14 57.4 35.3 r|AVDD 57.4 37.84 r|GND 57.4 40.38 r|SCK/D13 57.4 42.92 r|MISO/D12 57.4 45.46 r|PWM/MOSI/D11 57.4 48 r|PWM/CS/D10 57.4 50.54 r|PWM/D9 57.4 53.08 r|D8 57.4 55.62 r|CN5 59.1 57.6|D7 57.4 59.68 r|PWM/D6 57.4 62.22 r|PWM/D5 57.4 64.76 r|D4 57.4 67.3 r|PWM/D3 57.4 69.84 r|D2 57.4 72.38 r|TX/D1 57.4 74.92 r|RX/D0 57.4 77.46 r|CN9 59.1 80|CN10 65.5 80';
  function path(c, p) { c.beginPath(); p.forEach(function (q, i) { c[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); c.closePath(); }
  function text(c, t, x, y, a, s, col, w, rot) { c.save(); c.translate(x, y); if (rot) c.rotate(-PI / 2); c.scale(.1, .1); c.font = (w || 600) + ' ' + s * 10 + 'px "IBM Plex Sans",Arial,sans-serif'; c.textAlign = a; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(t, 0, s * .6); c.restore(); }
  function picture(pw, ph) {
    var cv = D.createElement('canvas'), c = cv.getContext('2d'), k = pw / W; cv.width = pw; cv.height = ph; c.scale(k, ph / HH);
    path(c, EDGE); c.fillStyle = '#e9eff7'; c.fill();
    // еле заметные дорожки под маской
    c.strokeStyle = 'rgba(120,150,190,.17)'; c.lineWidth = .3; c.beginPath();
    for (var i = 0; i < 15; i++) { var y = 33 + i * 2.9; c.moveTo(8, y); c.lineTo(17 + i % 4, y); c.lineTo(20 + i % 5, y + 3); c.moveTo(62, y); c.lineTo(50 - i % 5, y); c.lineTo(46 - i % 3, y - 3); c.moveTo(16 + i * 2.6, 23.8); c.lineTo(16 + i * 2.6, 20 - i % 4); } c.stroke();
    // тени от деталей: свет слева сверху
    c.save(); c.shadowColor = 'rgba(25,45,80,.5)'; c.fillStyle = '#9fb0c6';
    list.forEach(function (q) { if (q.o > 13 || q.a > .4 || q.b < 1) return; c.shadowBlur = Math.min(3, .7 + q.b * .3) * k; c.shadowOffsetX = Math.min(1.6, q.b * .22) * k; c.shadowOffsetY = Math.min(1.8, q.b * .26) * k; path(c, q.p); c.fill(); });
    c.restore();
    // шелкография: рамки, подписи
    c.strokeStyle = INK; c.lineWidth = .16; c.lineJoin = 'round';
    HEAD.forEach(function (q) { c.strokeRect(q[0] - q[2] / 2 - .25, q[1] - q[3] / 2 - .25, q[2] + .5, q[3] + .5); }); SOCK.forEach(function (q) { c.strokeRect(q[0] - 1.55, q[1] - 1.55, 3.1, (q[2] - 1) * PIN + 3.1); });
    c.strokeRect(19.6, 1.2, 1, 4.6); c.strokeRect(19.6, 6.9, 1, 4.6); c.fillStyle = INK; c.fillRect(24.6, 1.2, 1.1, 10.3); c.strokeRect(12.4, 48, 7.2, 13); c.strokeRect(12.4, 63.4, 3.6, 15.4); path(c, pill(30.7, 73, 4.4, 10.6, 9).map(function (q) { return [30.7 + (q[1] - 73), 73 + (q[0] - 30.7)]; })); c.stroke();
    TXT.split('|').forEach(function (q) { var a = /^(.*?) ([\d.]+) ([\d.]+) ?([lrv]?) ?([\d.]*)$/.exec(q), s = +a[5] || 1.42; text(c, a[1], +a[2], +a[3], a[4] === 'l' ? 'left' : a[4] === 'r' ? 'right' : 'center', s, INK, 600, a[4] === 'v'); });
    text(c, 'ST-LINK', 18.5, 6.4, 'center', 1.25, INK, 600, 1); text(c, 'NUCLEO', 26.9, 6.4, 'center', 1.25, INK, 600, 1);
    // выводы микросхем
    c.fillStyle = '#aab2bd';
    function legs(x, y, w, n, p, l, two) { for (var i = 0; i < n; i++) { var a = (i - (n - 1) / 2) * p, e = p * .27; c.fillRect(x + a - e, y - w / 2 - l, 2 * e, w + 2 * l); if (!two) c.fillRect(x - w / 2 - l, y + a - e, w + 2 * l, 2 * e); } }
    legs(32.47, 58.4, 10, 16, .5, 1, 0); legs(35, 15.23, 7, 12, .5, .9, 0); legs(60.95, 19.6, 3.9, 4, 1.27, 1.1, 1);
    [-2.3, 0, 2.3].forEach(function (d) { c.fillRect(26, 36.8 + d - .4, 1.5, .8); }); [-.95, 0, .95].forEach(function (d) { c.fillRect(50, 16.4 + d - .2, 3, .4); }); c.fillRect(54.4, 14.6, 2.6, .5); c.fillRect(54.4, 16.5, 2.6, .5); c.fillRect(18.4, 34.2, 5.6, 1.5); [8.8, 9.9].forEach(function (y, i) { c.fillRect((i ? 51.5 : 12.8) - 1.1, y - .25, 2.2, .5); });
    // корпуса сверху
    list.forEach(function (q) { if (!q.t) return; path(c, q.p); c.fillStyle = q.b > 5 ? '#26282d' : '#2b2d32'; c.fill(); });
    SOCK.forEach(function (q) { for (var i = 0; i < q[2]; i++) { var y = q[1] + i * PIN; c.fillStyle = '#3a3d44'; c.fillRect(q[0] - .82, y - .82, 1.64, 1.64); c.fillStyle = '#050506'; c.fillRect(q[0] - .55, y - .55, 1.1, 1.1); c.fillStyle = '#8d7a45'; c.fillRect(q[0] - .5, y - .5, 1, .22); } });
    text(c, 'STM32F446', 32.47, 57.4, 'center', 1.45, '#c9ccd1', 500); text(c, 'RET6', 32.47, 59.4, 'center', 1.45, '#c9ccd1', 500); text(c, 'STM32F103', 35, 14.6, 'center', 1, '#c0c4c9', 500); text(c, 'CBT6', 35, 16, 'center', 1, '#c0c4c9', 500);
    c.fillStyle = '#16171a'; [[28.5, 62.4, .42], [32.4, 17.8, .32], [58.9, 21, .3]].forEach(function (q) { c.beginPath(); c.arc(q[0], q[1], q[2], 0, 7); c.fill(); }); c.fillStyle = '#d6d9dd'; c.fillRect(19.5, 33.6, .6, 2.7);
    // наклейка с именем платы
    c.save(); c.shadowColor = 'rgba(25,45,80,.35)'; c.shadowBlur = .5 * k; c.shadowOffsetY = .15 * k; c.fillStyle = '#fdfdfb'; c.fillRect(31.2, 44.9, 10, 5.4); c.restore(); text(c, 'NUCLEO', 36.2, 46.5, 'center', 1.75, '#14161a', 700); text(c, '-F446RE', 36.2, 48.6, 'center', 1.75, '#14161a', 700);
    // площадки без деталей и отверстия
    [[3.25, 19], [3.25, 21.6], [28.2, 73], [33.2, 73]].forEach(function (q) { c.fillStyle = '#c9a552'; c.beginPath(); c.arc(q[0], q[1], .85, 0, 7); c.fill(); c.fillStyle = '#5b4a20'; c.beginPath(); c.arc(q[0], q[1], .42, 0, 7); c.fill(); });
    c.globalCompositeOperation = 'destination-out'; HOLE.forEach(function (q) { c.beginPath(); c.arc(q[0], q[1], 1.6, 0, 7); c.fill(); }); SLOT.forEach(function (q) { c.beginPath(); c.rect(q[0], 24.6, q[1] - q[0], .9); c.fill(); });
    return cv;
  }

  /* ---------- треугольники ---------- */
  function mesh() {
    var v = [], at = {}, X = function (p) { return p[0] - W / 2; }, Y = function (p) { return HH / 2 - p[1]; };
    function tri(a, b, c, na, nb, nc, col, m, o, k) { [[a, na], [b, nb], [c, nc]].forEach(function (q) { v.push(q[0][0], q[0][1], q[0][2], q[1][0], q[1][1], q[1][2], col[0], col[1], col[2], m, o, k); }); }
    function quad(a, b, c, d, na, nb, nc, nd, col, m, o, k) { tri(a, b, c, na, nb, nc, col, m, o, k); tri(a, c, d, na, nc, nd, col, m, o, k); }
    function cut(name) { at[name] = v.length / 12; }
    // стенка вдоль ломаной; dir = -1 - смотрит внутрь (прорези, отверстия)
    function wall(p, z0, z1, col, dir, open) { for (var i = 0; i < p.length - (open ? 1 : 0); i++) { var a = p[i], b = p[(i + 1) % p.length], x = Y(b) - Y(a), y = X(a) - X(b), l = Math.hypot(x, y) / dir, n = [x / l, y / l, 0]; quad([X(a), Y(a), z0], [X(b), Y(b), z0], [X(b), Y(b), z1], [X(a), Y(a), z1], n, n, n, n, col, 0, 0, 0); } }
    function prism(q) {
      var p = q.p.map(function (a) { return [X(a), Y(a)]; }), n = p.length, i, e = [], nn = [], t = [], z = q.b - q.k, up = [0, 0, 1];
      for (i = 0; i < n; i++) { var a = p[i], b = p[(i + 1) % n], x = b[1] - a[1], y = a[0] - b[0], l = Math.hypot(x, y) || 1; e.push([x / l, y / l]); }
      for (i = 0; i < n; i++) { var f = e[(i + n - 1) % n], g = e[i], d = 1 + f[0] * g[0] + f[1] * g[1], s = [(f[0] + g[0]) / d, (f[1] + g[1]) / d]; t.push([p[i][0] - s[0] * q.k, p[i][1] - s[1] * q.k]); var r = Math.hypot(s[0], s[1]) || 1; nn.push([s[0] / r, s[1] / r]); }
      for (i = 0; i < n; i++) {
        var j = (i + 1) % n, A = p[i], B = p[j], na = q.s ? nn[i] : e[i], nb = q.s ? nn[j] : e[i]; if (A[0] === B[0] && A[1] === B[1]) continue;
        quad([A[0], A[1], q.a], [B[0], B[1], q.a], [B[0], B[1], z], [A[0], A[1], z], [na[0], na[1], 0], [nb[0], nb[1], 0], [nb[0], nb[1], 0], [na[0], na[1], 0], q.c, q.m, q.o, 0);
        if (q.k) quad([A[0], A[1], z], [B[0], B[1], z], [t[j][0], t[j][1], q.b], [t[i][0], t[i][1], q.b], [na[0] * .7, na[1] * .7, .7], [nb[0] * .7, nb[1] * .7, .7], [nb[0] * .7, nb[1] * .7, .7], [na[0] * .7, na[1] * .7, .7], q.c, q.m, q.o, 0);
      }
      for (i = 1; i < n - 1; i++) tri([t[0][0], t[0][1], q.b], [t[i][0], t[i][1], q.b], [t[i + 1][0], t[i + 1][1], q.b], up, up, up, q.c, q.m, q.o, q.t);
    }
    // кабель: труба по точкам
    function tube(p, r, col, o) {
      for (var i = 0, ring = []; i < p.length; i++) { var a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], l = Math.hypot(d[0], d[1], d[2]), s = [d[1] / l, -d[0] / l, 0], q = Math.hypot(s[0], s[1]); s = [s[0] / q, s[1] / q, 0]; var u = [s[1] * d[2] / l, -s[0] * d[2] / l, (s[0] * d[1] - s[1] * d[0]) / l]; ring.push([]); for (var k = 0; k < 12; k++) { var c = Math.cos(k * PI / 6), e = Math.sin(k * PI / 6), n = [s[0] * c + u[0] * e, s[1] * c + u[1] * e, u[2] * e]; ring[i].push([[p[i][0] + n[0] * r, p[i][1] + n[1] * r, p[i][2] + n[2] * r], n]); } }
      for (i = 0; i < p.length - 1; i++) for (k = 0; k < 12; k++) { var A = ring[i][k], B = ring[i][(k + 1) % 12], C = ring[i + 1][(k + 1) % 12], E = ring[i + 1][k]; quad(A[0], B[0], C[0], E[0], A[1], B[1], C[1], E[1], col, 0, o, 0); }
    }
    cut('shade'); [[-70, -70], [70, -70], [70, 90], [-70, 90]].forEach(function (q, i, a) { if (i < 2) tri([a[0][0], a[0][1], -8.6], [a[i + 1][0], a[i + 1][1], -8.6], [a[i + 2][0], a[i + 2][1], -8.6], [0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 0], 0, 0, 2); });
    cut('body'); var u = [0, 0, 1]; quad([-35, -41.25, 0], [35, -41.25, 0], [35, 41.25, 0], [-35, 41.25, 0], u, u, u, u, [1, 1, 1], 0, 0, 1);
    var side = [.8, .84, .84]; wall(EDGE.slice(0, 2).concat([[0, 24.6]]), -1.6, 0, side, 1, 1); wall([[0, 25.5]].concat(EDGE.slice(2, 10), [[70, 25.5]]), -1.6, 0, side, 1, 1); wall([[70, 24.6], [70, 1.2], [68.8, 0], [1.2, 0]], -1.6, 0, side, 1, 1);
    SLOT.forEach(function (q) { wall(rect(Math.max(0, q[0]), 24.6, Math.min(70, q[1]), 25.5), -1.6, 0, side, -1); }); HOLE.forEach(function (q) { wall(round(q[0], q[1], 1.6, 1.6, 20), -1.6, 0, side, -1); });
    list.forEach(prism);
    for (var p = [], i = 0; i <= 26; i++) { var s = i / 26, a = s * s * (3 - 2 * s); p.push([12.1 + 34 * a * s, 61.5 + 34 * s, 2.1 - 8.6 * Math.min(1, s * 2.4) * Math.min(1, s * 2.4) * (3 - 2 * Math.min(1, s * 2.4))]); } tube(p, 2, [.17, .18, .2], USB); tube([[12.1, 60.8, 2.1], [12.1, 64.5, 2]], 2.7, [.2, .21, .23], USB);
    cut('glow'); [[60.4, 6.35, 2, G1, 8.5], [44.4, 43.1, .8, G2, 6.5], [22.8, 44.4, .8, G3, 6.5]].forEach(function (q) { var c = [q[0] - 35, 41.25 - q[1], q[2]], f = function (a, b) { return [a, b, q[4]]; }; quad(c, c, c, c, f(-1, -1), f(1, -1), f(1, 1), f(-1, 1), [1, 1, 1], 0, q[3], 3); });
    cut('end'); return { v: new Float32Array(v), at: at };
  }

  /* ---------- WebGL ---------- */
  var VS = 'attribute vec3 p,n;attribute vec4 c;attribute vec2 q;uniform mat4 M;uniform vec4 look[' + N + '];uniform vec3 move[' + N + '];uniform vec3 eye,rt,up;varying vec3 vN,vP;varying vec4 vC,vK;varying vec2 vT;varying float vX;' +
    'void main(){int i=int(q.x+.5);vec3 w=p+move[i];vN=n;vC=c;vK=look[i];vX=q.y;vT=vec2((p.x+35.)/70.,(41.25-p.y)/82.5);if(q.y>2.5){vT=n.xy;w+=(rt*n.x+up*n.y)*n.z+normalize(eye-w)*5.;}vP=w;gl_Position=M*vec4(w,1.);}';
  var FS = '#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nuniform sampler2D tx;uniform vec3 eye;varying vec3 vN,vP;varying vec4 vC,vK;varying vec2 vT;varying float vX;' +
    'void main(){if(vX>2.5){float r=1.-min(1.,length(vT));float a=r*r*vK.a;gl_FragColor=vec4(vK.rgb*a,a);return;}' +
    'if(vX>1.5){float d=length(max(abs(vP.xy-vec2(2.,-3.))-vec2(29.,34.),0.));float a=.38*pow(smoothstep(19.,0.,d),1.6);gl_FragColor=vec4(0.,0.,0.,a);return;}' +
    'vec3 b=vC.rgb;if(vX>.5){vec4 t=texture2D(tx,vT);if(t.a<.5)discard;b=t.rgb;}' +
    'vec3 n=normalize(vN),v=normalize(eye-vP),l=normalize(vec3(-.42,.5,.95)),r=reflect(-v,n);float m=vC.a,d=max(dot(n,l),0.),s=pow(max(dot(n,normalize(l+v)),0.),mix(26.,46.,m))*mix(.1,.75,m);' +
    'vec3 a=mix(vec3(.36,.38,.44),vec3(.64,.65,.68),n.z*.5+.5);vec3 k=b*(a+.42*d);k=mix(k,b*(.3+1.05*smoothstep(-.35,.95,r.z)),m*.8)+s;k=mix(k,vK.rgb*(.55+.5*d+.15*n.z),vK.a);gl_FragColor=vec4(k,1.);}';
  function open3(cv, lost) {
    var g = cv.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' }); if (!g) return null;
    var pr = g.createProgram(), M = mesh(), un = {}, tex = g.createTexture(), ext = g.getExtension('EXT_texture_filter_anisotropic');
    [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]].forEach(function (q) { var s = g.createShader(q[0]); g.shaderSource(s, q[1]); g.compileShader(s); if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw Error(g.getShaderInfoLog(s)); g.attachShader(pr, s); });
    ['p', 'n', 'c', 'q'].forEach(function (a, i) { g.bindAttribLocation(pr, i, a); }); g.linkProgram(pr); if (!g.getProgramParameter(pr, g.LINK_STATUS)) throw Error(g.getProgramInfoLog(pr)); g.useProgram(pr);
    ['M', 'look', 'move', 'eye', 'rt', 'up', 'tx'].forEach(function (a) { un[a] = g.getUniformLocation(pr, a); });
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, M.v, g.STATIC_DRAW); [[0, 3, 0], [1, 3, 12], [2, 4, 24], [3, 2, 40]].forEach(function (a) { g.enableVertexAttribArray(a[0]); g.vertexAttribPointer(a[0], a[1], g.FLOAT, false, 48, a[2]); });
    var side = Math.min(2048, g.getParameter(g.MAX_TEXTURE_SIZE)); g.bindTexture(g.TEXTURE_2D, tex); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, picture(side, side)); g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); if (ext) g.texParameterf(g.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    g.enable(g.DEPTH_TEST); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); g.uniform1i(un.tx, 0); g.clearColor(0, 0, 0, 0);
    cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); lost(); });
    return function (cam, look, move) {
      g.viewport(0, 0, cv.width, cv.height); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.uniformMatrix4fv(un.M, false, cam.M); g.uniform3fv(un.eye, cam.eye); g.uniform3fv(un.rt, cam.r); g.uniform3fv(un.up, cam.u); g.uniform4fv(un.look, look); g.uniform3fv(un.move, move);
      g.enable(g.BLEND); g.depthMask(false); g.drawArrays(g.TRIANGLES, M.at.shade, M.at.body - M.at.shade); g.disable(g.BLEND); g.depthMask(true); g.drawArrays(g.TRIANGLES, M.at.body, M.at.glow - M.at.body);
      g.enable(g.BLEND); g.depthMask(false); g.drawArrays(g.TRIANGLES, M.at.glow, M.at.end - M.at.glow); g.depthMask(true);
    };
  }

  /* ---------- модель: питание, программа, управление ---------- */
  var PER = [500, 100, 1000], RED = [1, .1, .06], GREEN = [.1, .92, .32], AMBER = [1, .55, .04], HOME = { y: -.36, p: .84 }, OUT = { 14: [-29.6, -2.2, -11], 15: [-29.6, -5, -11], 17: [-41.6, 0, -11], 20: [15, 23, -7.1] };
  var css = function (c) { return 'rgb(' + c.map(function (x) { return Math.round(255 * Math.min(1, x)); }) + ')'; }, mix = function (a, b, k) { return a.map(function (x, i) { return x + (b[i] - x) * k; }); };

  L.def('board', function (m) {
    if (!list.length) { build(); list.slice().sort(function (a, b) { return a.b - b.b; }).forEach(function (q, i) { q.z = i; }); }
    var S, sel = 8, hot = 0, T = 0, st = { el: null, w: 0, h: 0 }, C = { y: 0, p: PI / 2, z: 1, c: [0, 0, 0] }, G = { y: 0, p: PI / 2, z: 1 }, V, fit2 = {}, gl = null, c3 = null, pic = null, anim = {}, move = new Float32Array(N * 3), look = new Float32Array(N * 4), raf = 0, last = 0, clock, P = null, dead = false;
    // плата с той же неисправностью, что в вопросе: кабель вставлен, а колпачок JP5 на стороне E5V
    function fresh() { S = { usb: 1, known: 1, left: 0, u5: 0, cn2: 1, jp6: 1, mode: 0, led: 0, acc: 0, fl: 0, last: '', rst: 0, slow: 0, krug: 0 }; anim = {}; move.fill(0); move[C5 * 3] = -PIN; }
    fresh();
    var v5 = function () { return S.usb === 1 && S.known && S.u5; }, mcu = function () { return v5() && S.jp6; }, run = function () { return mcu() && !(S.fl && S.cn2) && !S.rst; };
    // LD1: [что видно, что значит, цвет сейчас]
    function ld1() {
      var t = clock && clock.on ? T : 0;
      return !S.usb ? ['не\u00a0горит', 'ST-LINK без питания', null] : S.fl ? ['мигает красным и зелёным', 'идёт запись', t % .5 < .25 ? RED : GREEN] : S.usb === 2 ? ['медленно мигает красным', 'питание есть, компьютер не отвечает', t % 1.4 < .7 ? RED : null] :
        !S.known ? ['быстро мигает красным', 'компьютер знакомится с ST-LINK', t % .3 < .15 ? RED : null] : S.last === 'ok' ? ['горит зелёным', 'последняя запись удалась', GREEN] : S.last ? ['горит оранжевым', 'запись не удалась', AMBER] : ['горит красным', 'компьютер узнал ST-LINK', RED];
    }

    /* что произошло на плате */
    function start() { S.led = 1; S.acc = S.mode = S.slow = 0; }
    function known() { S.known = 1; S.left = 0; if (mcu()) start(); }
    function plug(v) {
      if (S.usb === v) return; S.usb = v; S.known = 0; S.last = ''; S.fl = 0; S.left = v === 1 ? 1.5 : 0; fly(USB, v ? [0, 0, 0] : OUT[USB], v ? 2 : 5);
      if (v === 1 && !clock.on) known(); after();
    }
    function flash() { S.fl = mcu() && S.cn2 ? 2.4 : 1.4; S.last = ''; if (!clock.on) flashed(); after(); }
    function flashed() { S.fl = 0; S.last = mcu() && S.cn2 ? 'ok' : 'no'; if (S.last === 'ok') start(); }
    function b1() { if (run()) { S.mode = (S.mode + 1) % 3; if (S.mode === 2) S.slow = 1; } after(); }
    function b2() { S.rst = 0; if (mcu() && !S.fl) { if (S.slow) S.krug = 1; start(); } after(); }
    function caps(k, o, to) { var was = mcu(); S[k] = S[k] ? 0 : 1; o.forEach(function (x) { fly(x, S[k] ? [0, 0, 0] : to || OUT[x], 12); }); if (mcu() && !was) start(); after(); }
    function push(o, on) { move[o * 3 + 2] = on ? -1.3 : 0; ask(); }
    function click(o, f) { push(o, 1); setTimeout(function () { push(o, 0); }, 150); f(); }
    function after() { paint(); ask(); m.changed(); }

    m.task('fix', function () { return run(); });
    m.task('krug', function () { return S.krug; });
    m.task('dead', function () { return v5() && !mcu(); });
    m.task('swd', function () { return run() && S.last === 'no' && !S.cn2; });

    /* кнопки под рисунком: у каждой детали свои */
    var ACT = {
      1: function () { return [['К компьютеру', function () { plug(1); }, S.usb === 1], ['К зарядке', function () { plug(2); }, S.usb === 2], ['Вынуть', function () { plug(0); }, S.usb === 0]]; },
      3: function () { return [[S.cn2 ? 'Снять оба колпачка' : 'Надеть оба колпачка', function () { caps('cn2', [CA, CB]); }]]; },
      4: function () { return [['Записать прошивку', flash, null, S.usb !== 1 || !S.known || S.fl]]; },
      5: function () { return [['Нажать B1', function () { click(P1, b1); }]]; },
      6: function () { return [['Нажать RESET', function () { click(P2, b2); }]]; },
      9: function () { return [[S.u5 ? 'Переставить на E5V' : 'Переставить на U5V', function () { caps('u5', [C5], [-PIN, 0, 0]); }]]; },
      10: function () { return [[S.jp6 ? 'Снять колпачок' : 'Надеть колпачок', function () { caps('jp6', [C6]); }]]; }
    };
    function now(i) {
      var l = ld1(), p = PER[S.mode];
      return i === 1 ? ['Кабель вынут.', 'Кабель ведёт к компьютеру.', 'Кабель ведёт к зарядке.'][S.usb] : i === 2 ? 'Сейчас ' + l[0] + ': ' + l[1] + '.' : i === 3 ? (S.cn2 ? 'Стоят оба.' : 'Сняты, лежат рядом с платой.') :
        i === 4 ? (S.fl ? 'Идёт запись.' : S.last === 'ok' ? 'Записано, программа запущена заново.' : S.last ? (mcu() ? 'Не вышло: ST-LINK не видит микроконтроллер.' : 'Не вышло: микроконтроллер без питания.') : S.usb === 1 ? 'Готов записать прошивку.' : 'Прошивка придёт с компьютера, а он не подключён.') :
        i === 7 ? (run() ? 'Сейчас переключается каждые ' + p + ' мс.' : mcu() ? 'Программа стоит.' : 'Сейчас не горит: микроконтроллер без питания.') : i === 8 ? (v5() ? 'Сейчас горит.' : 'Сейчас не горит.') : i === 9 ? 'Колпачок на стороне ' + (S.u5 ? 'U5V.' : 'E5V.') : i === 10 ? (S.jp6 ? 'Стоит.' : 'Снят, лежит рядом с платой.') :
        i === 11 || i === 5 || i === 6 ? (run() ? 'Программа работает.' : mcu() ? 'Программа стоит.' : 'Питания нет, программа не работает.') : '';
    }

    /* разметка */
    var pad = h('div', { class: 'lm-cv', tabindex: 0, role: 'application', 'aria-label': 'Плата NUCLEO-F446RE. Стрелки поворачивают её, плюс и минус приближают. Все детали есть в списке под рисунком' }), c2 = h('canvas'), tags = h('div', { class: 'lm-tgs', 'aria-hidden': 'true' });
    var bTop = L.btn('Сверху', function () { turn(G.p > 1.5 ? HOME : { y: 0, p: PI / 2 }); }), bIn = L.btn('+', function () { zoom(1.45); }, 'lm-sq'), bOut = L.btn('−', function () { zoom(1 / 1.45); }, 'lm-sq'), bar = h('div', { class: 'lm-vb lm-hide' }, bTop, bIn, bOut), no3, bGo = L.btn('Показать плату в 3D', function () { open(); pad.focus({ preventScroll: true }); }, 'lm-main lm-go3 lm-hide');
    bIn.setAttribute('aria-label', 'Ближе'); bOut.setAttribute('aria-label', 'Дальше');
    L.add(pad, [c2, tags]); no3 = h('p', { class: 'lm-no3' }, 'В этом браузере 3D не работает, поэтому плата показана сверху.'); no3.hidden = true; st.el = h('div', { class: 'lm-st lm-3v' }, pad, bar, bGo, no3);
    var facts = L.facts([['a', 'LD1', 'связь'], ['b', 'LD3', 'питание'], ['c', 'LD2', 'программа']].map(function (q) { return [q[0], [h('b', {}, q[1]), ' ', h('span', {}, q[2])]]; }), 'lm-l3');
    var list1 = h('select', { class: 'lm-sel', 'aria-label': 'Деталь платы' }, PARTS.map(function (q, i) { return q && h('option', { value: i }, i + '. ' + q.n + ' – ' + q.s); }).slice(1)), prev = L.btn('‹', function () { choose((sel + 11) % 13 + 1); }, 'lm-sq'), next = L.btn('›', function () { choose(sel % 13 + 1); }, 'lm-sq');
    prev.setAttribute('aria-label', 'Предыдущая деталь'); next.setAttribute('aria-label', 'Следующая деталь'); list1.addEventListener('change', function () { choose(+list1.value); });
    var iT = h('p'), iN = h('p', { class: 'lm-nw1' }), acts = [0, 1, 2].map(function (k) { return L.btn('', function () { var a = (ACT[sel] || Array)()[k]; if (a && !a[3]) a[1](); }); }), info = h('div', { class: 'lm-ms lm-bi' }, h('div', { 'aria-live': 'polite' }, iT, iN), h('div', { class: 'lm-bs' }, acts));
    m.put(st.el, facts.el, h('div', { class: 'lm-pn lm-hide' }, prev, list1, next), info);

    function panel(i) {
      var q = PARTS[i], a = (ACT[i] || Array)(); if (iT.lm !== i) { iT.lm = i; iT.textContent = ''; L.add(iT, [h('b', {}, i + '. ' + q.n), ', ' + q.s + '. ' + q.t]); }
      var t = now(i); if (iN.textContent !== t) iN.textContent = t; iN.hidden = !t;
      acts.forEach(function (b, k) { var x = a[k]; b.hidden = !x; b.textContent = x ? x[0] : ''; b.classList.toggle('lm-on', !!(x && x[2])); if (x && x[2] != null) b.setAttribute('aria-pressed', !!x[2]); else b.removeAttribute('aria-pressed'); if (x && x[3]) b.setAttribute('aria-disabled', 'true'); else b.removeAttribute('aria-disabled'); });
      acts[0].parentNode.hidden = !a.length;
    }
    var dot = function (c, t) { return '<i class="lm-dot" style="' + (c ? 'background:' + css(c) + ';border-color:' + css(mix(c, [0, 0, 0], .3)) : '') + '"></i>' + t; };
    function paint() {
      var l = ld1(), on = run(); panel(sel);
      facts.set('a', dot(!S.usb ? null : S.last === 'ok' ? GREEN : S.last ? AMBER : RED, l[0])); facts.set('b', dot(v5() ? RED : null, v5() ? 'горит' : 'не\u00a0горит')); facts.set('c', dot(on ? GREEN : null, on ? 'мигает по\u00a0' + PER[S.mode] + '\u00a0мс' : 'не\u00a0горит'));
    }
    function choose(i) { sel = i; list1.value = i; names(); paint(); ask(); }
    // высота панели одна для всех деталей, чтобы страница не прыгала
    function steady() { var max = 0; info.style.minHeight = ''; for (var i = 1; i < 14; i++) { panel(i); max = Math.max(max, info.offsetHeight); } info.style.minHeight = max + 'px'; panel(sel); }

    /* имена на рисунке */
    var shown = [];
    function names() {
      tags.textContent = ''; shown = []; if (!m.wait) [[sel, ''], [hot && hot !== sel ? hot : 0, ' lm-gh']].forEach(function (q) {
        if (!q[0]) return; PARTS[q[0]].at.forEach(function (a) { var small = /^[278]$/.test(q[0]), e = h('span', { class: 'lm-tg' + q[1] }, a[3] || PARTS[q[0]].n), s = h('i', { class: 'lm-stem' + q[1] + (small ? ' lm-ring' : '') }); L.add(tags, [s, e]); shown.push({ a: a, e: e, s: s, w: e.offsetWidth, r: small ? 13 : 0, dn: PARTS[q[0]].dn }); });
      });
    }
    function place() {
      shown.forEach(function (q) { var p = spot(q.a[0], q.a[1], q.a[2]), x = p[0], y = p[1], ok = x > 0 && x < st.w && y > 8 && y < st.h + 20, up = y > 60 && !q.dn; q.e.style.display = q.s.style.display = ok ? '' : 'none'; if (!ok) return; q.e.style.transform = 'translate(' + L.clamp(x - q.w / 2, 5, st.w - q.w - 5).toFixed(1) + 'px,' + (up ? y - q.r - 48 : y + q.r + 18).toFixed(1) + 'px)'; q.s.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (up ? y - q.r - 20 : y + q.r).toFixed(1) + 'px)'; q.s.classList.toggle('lm-dw', !up); });
    }

    /* камера */
    function turn(a) { G.y = a.y; G.p = a.p; ask(); }
    function zoom(k) { G.z = L.clamp(G.z * k, 1, 4.4); ask(); }
    // камера стоит в 260 мм от платы. Размер и место рисунка подбираются так, чтобы плата со штекером занимала весь свободный экран
    var EDGES = [[-36, -42, -7], [36, -42, -7], [-36, 42, -7], [36, 42, -7], [-36, -42, 8.6], [36, -42, 8.6], [-36, 42, 8.6], [36, 42, 8.6], [8, 60, -2], [17, 60, -2], [12, 60, 6]];
    function camera() {
      var w = st.w, H = st.h, sy = Math.sin(C.y), cy = Math.cos(C.y), sp = Math.sin(C.p), cp = Math.cos(C.p), d = [cp * sy, -cp * cy, sp], r = [cy, sy, 0], u = [-sp * sy, sp * cy, cp], R = 260, i;
      var dot = function (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }, see = function (p) { var z = R - dot(p, d); return [dot(p, r) / z, dot(p, u) / z]; }, x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      EDGES.forEach(function (p) { var q = see(p); x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); });
      var g = Math.min((w - 24) / (x1 - x0), (H - UP - 10) / (y1 - y0)) * C.z, f = see(C.c), k = L.clamp((C.z - 1) / .8, 0, 1), cx = (x0 + x1) / 2 * (1 - k) + f[0] * k, cyy = (y0 + y1) / 2 * (1 - k) + f[1] * k;
      // из мм в доли экрана: k - пикселей на единицу тангенса, cx и cyy - что в середине свободного места
      var e = d.map(function (v) { return v * R; }), n = 120, far = 420, A = (far + n) / (far - n), B = -2 * far * n / (far - n), kx = 2 * g / w, ky = 2 * g / H, s = UP / H, W4 = [-d[0], -d[1], -d[2], R], M = new Float32Array(16);
      for (i = 0; i < 4; i++) { M[i * 4] = (i < 3 ? r[i] * kx : 0) - cx * kx * W4[i]; M[i * 4 + 1] = (i < 3 ? u[i] * ky : 0) - (cyy * ky + s) * W4[i]; M[i * 4 + 2] = W4[i] * A + (i === 3 ? B : 0); M[i * 4 + 3] = W4[i]; }
      V = { M: M, eye: e, r: r, u: u, d: d, kx: kx, ky: ky, cx: cx, cy: cyy, s: s };
    }
    // точка платы (мм) на экране
    function spot(x, y, z) {
      if (!gl) return [fit2.x + x * fit2.k, fit2.y + y * fit2.k];
      var a = [x - 35, 41.25 - y, z, 1], f = function (k) { return V.M[k] * a[0] + V.M[k + 4] * a[1] + V.M[k + 8] * a[2] + V.M[k + 12]; }, w = f(3); return [(f(0) / w + 1) / 2 * st.w, (1 - f(1) / w) / 2 * st.h];
    }
    function hit(px, py, near) {
      var best = 1e9, who = 0, i;
      if (gl && !V) camera();      // нажали раньше первого кадра
      if (gl) {
        var x = (px / st.w * 2 - 1) / V.kx + V.cx, y = (1 - py / st.h * 2 + V.s) / V.ky + V.cy, d = [0, 1, 2].map(function (k) { return -V.d[k] + V.r[k] * x + V.u[k] * y; });
        for (i = 1; i < 14; i++) PARTS[i].box.forEach(function (b, k) { if (i === 1 && k && !S.usb) return; var lo = [b[0] - 35, 41.25 - b[3], -.2], hi = [b[2] - 35, 41.25 - b[1], b[4]], t0 = 0, t1 = 1e9; for (var a = 0; a < 3; a++) { var p = (lo[a] - V.eye[a]) / d[a], q = (hi[a] - V.eye[a]) / d[a]; t0 = Math.max(t0, Math.min(p, q)); t1 = Math.min(t1, Math.max(p, q)); } if (t0 < t1 && t0 < best) { best = t0; who = i; } });
      } else { var mx = (px - fit2.x) / fit2.k, my = (py - fit2.y) / fit2.k; for (i = 1; i < 14; i++) PARTS[i].box.forEach(function (b) { if (mx > b[0] && mx < b[2] && my > b[1] && my < b[3]) who = i; }); }
      if (!who) { best = near; for (i = 1; i < 14; i++) PARTS[i].at.forEach(function (a) { var p = spot(a[0], a[1], a[2] / 2), r = Math.hypot(p[0] - px, p[1] - py); if (r < best) { best = r; who = i; } }); }
      return who;
    }

    /* кадр: считается, только когда что-то изменилось */
    function fly(o, to, hop) { var a = [move[o * 3], move[o * 3 + 1], move[o * 3 + 2]]; if (m.calm) { move.set(to, o * 3); return; } anim[o] = { a: a, b: to, s: 0, h: hop }; }
    function ask() { if (!raf && st.w && !m.wait) raf = requestAnimationFrame(frame); }
    function frame(t) {
      raf = 0; var dt = Math.min(.05, (t - last) / 1000 || .016), busy = false, k = m.calm ? 1 : 1 - Math.exp(-dt * 9); last = t;
      for (var o in anim) { var a = anim[o]; a.s = Math.min(1, a.s + dt / .5); var e = a.s * a.s * (3 - 2 * a.s); for (var i = 0; i < 3; i++) move[o * 3 + i] = a.b[i] === a.a[i] ? a.b[i] : a.a[i] + (a.b[i] - a.a[i]) * e; move[o * 3 + 2] += Math.sin(PI * a.s) * a.h; if (a.s === 1) delete anim[o]; else busy = true; }
      if (gl) {
        var p = PARTS[sel].at[0], c = [p[0] - 35, 41.25 - p[1], p[2]];
        [['y', G.y], ['p', G.p], ['z', G.z]].forEach(function (q) { var d = q[1] - C[q[0]]; if (Math.abs(d) > .002) { C[q[0]] += d * k; busy = true; } else C[q[0]] = q[1]; });
        for (i = 0; i < 3; i++) { var g = c[i] - C.c[i]; if (Math.abs(g) > .03) { C.c[i] += g * k; busy = true; } else C.c[i] = c[i]; }
      }
      show(); if (busy) ask(); else last = 0;
    }
    function show() {
      var l = ld1()[2], g = run() && (S.led || !clock.on) ? GREEN : null, r = v5() ? RED : null, o;
      for (o = 0; o < N; o++) { var w = OWN[o] || o; look.set(HOT.concat(!o || m.wait ? 0 : w === sel ? .5 : w === hot ? .28 : 0), o * 4); }
      [[2, G1, l], [7, G2, g], [8, G3, r]].forEach(function (q) { if (q[2]) look.set(mix(q[2], [1, 1, 1], .12).concat(.95), q[0] * 4); look.set((q[2] || RED).concat(q[2] ? .82 : 0), q[1] * 4); });
      if (gl) { camera(); gl(V, look, move); } else flat();
      place();
    }
    // та же плата сверху: рисунок и детали по высоте
    function flat() {
      var d = Math.min(2, devicePixelRatio || 1), w = st.w, H = st.h, k = Math.min((w - 20) / 90, (H - UP - 14) / 106), c = c2.getContext('2d'); fit2 = { k: k, x: w / 2 - 35 * k, y: UP + 22 * k };
      if (c2.width !== Math.round(w * d) || !pic) { c2.width = Math.round(w * d); c2.height = Math.round(H * d); pic = picture(Math.round(W * k * d), Math.round(HH * k * d)); }
      c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, w, H); c.save(); c.shadowColor = 'rgba(0,0,0,.35)'; c.shadowBlur = 16 * d; c.shadowOffsetY = 4 * d; c.drawImage(pic, fit2.x, fit2.y, W * k, HH * k); c.restore(); c.translate(fit2.x, fit2.y); c.scale(k, k);
      var x = move[USB * 3], y = -move[USB * 3 + 1]; c.strokeStyle = css([.17, .18, .2]); c.lineWidth = 4; c.beginPath(); c.moveTo(47.1 + x, -19 + y); c.bezierCurveTo(47.1 + x, -34 + y, 60 + x, -36, 70 + x, -60); c.stroke();
      list.slice().sort(function (a, b) { return a.z - b.z; }).forEach(function (q) { var o = q.o, a = look[o * 4 + 3], X = move[o * 3], Y = -move[o * 3 + 1]; if (q.t && !a) return; path(c, X || Y ? q.p.map(function (p) { return [p[0] + X, p[1] + Y]; }) : q.p); c.globalAlpha = q.t ? a * .7 : 1; c.fillStyle = css(q.t ? HOT : mix(q.c, [look[o * 4], look[o * 4 + 1], look[o * 4 + 2]], a)); c.fill(); }); c.globalAlpha = 1;
      [[60.4, 6.35, G1], [44.4, 43.1, G2], [22.8, 44.4, G3]].forEach(function (q) { var a = look[q[2] * 4 + 3]; if (!a) return; var z = [look[q[2] * 4], look[q[2] * 4 + 1], look[q[2] * 4 + 2]].map(function (v) { return Math.round(v * 255); }), g = c.createRadialGradient(q[0], q[1], .5, q[0], q[1], 6); g.addColorStop(0, 'rgba(' + z + ',.8)'); g.addColorStop(1, 'rgba(' + z + ',0)'); c.fillStyle = g; c.fillRect(q[0] - 6, q[1] - 6, 12, 12); });
    }
    st.size = function () { var w = Math.floor(st.el.clientWidth); if (!w || w === st.w) return; st.w = w; st.h = w < 600 ? Math.round(w * 1.04) + UP : Math.round(L.clamp(w * .6, 430, 560)); pad.style.height = st.h + 'px'; if (c3) fit3(); if (!m.wait) steady(); st.draw(); };
    st.draw = function () { if (st.w && !raf) { last = 0; frame(0); } }; m.stages.push(st);
    if (window.ResizeObserver) new ResizeObserver(function () { requestAnimationFrame(st.size); }).observe(st.el); else addEventListener('resize', st.size);
    function fit3() { var d = Math.min(2, devicePixelRatio || 1); c3.width = Math.round(st.w * d); c3.height = Math.round(st.h * d); }

    /* объём */
    function open() {
      if (gl || dead) return; bGo.hidden = true; c3 = h('canvas'); fit3();
      try { gl = open3(c3, function () { flatAgain(); bGo.hidden = false; dead = false; }); } catch (e) { gl = null; if (window.console) console.error('board', e); }
      if (!gl) { flatAgain(); no3.hidden = false; return; }
      c2.hidden = true; pad.insertBefore(c3, tags); bar.hidden = false; st.el.classList.add('lm-on3'); C.y = 0; C.p = PI / 2; C.z = 1; G.z = 1; turn(HOME); if (m.calm) C.y = HOME.y, C.p = HOME.p;
    }
    function flatAgain() { dead = true; gl = null; if (c3 && c3.parentNode) c3.parentNode.removeChild(c3); c3 = null; c2.hidden = false; bar.hidden = true; bGo.hidden = true; st.el.classList.remove('lm-on3'); ask(); }
    bar.hidden = true; if (!window.WebGLRenderingContext) { bGo.hidden = true; no3.hidden = false; }

    /* мышь, палец, клавиши */
    function at(e) { var r = pad.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
    pad.addEventListener('pointerdown', function (e) {
      if (e.button || m.wait) return; var p = at(e), i = hit(p[0], p[1], e.pointerType === 'mouse' ? 16 : 28); P = { x: e.clientX, y: e.clientY, i: i, go: false }; try { pad.setPointerCapture(e.pointerId); } catch (x) { }
      if (i === 5 || i === 6) { push(i === 5 ? P1 : P2, 1); if (i === 6) { S.rst = 1; paint(); } }
    });
    pad.addEventListener('pointermove', function (e) {
      if (!P) { if (e.pointerType !== 'mouse' || m.wait) return; var q = at(e), i = hit(q[0], q[1], 14); if (i !== hot) { hot = i; pad.style.cursor = i ? 'pointer' : ''; names(); ask(); } return; }
      var dx = e.clientX - P.x, dy = e.clientY - P.y; if (!P.go && Math.hypot(dx, dy) < 7) return; if (!P.go) { P.go = true; if (P.i === 5 || P.i === 6) { push(P1, 0); push(P2, 0); if (S.rst) { S.rst = 0; paint(); } } }
      if (gl) { P.x = e.clientX; P.y = e.clientY; G.y = C.y = C.y - dx * .0085; G.p = C.p = L.clamp(C.p + dy * .0065, .22, PI / 2); if (hot) { hot = 0; names(); } ask(); }
    });
    function drop(e) {
      if (!P) return; var q = P; P = null; if (q.i === 5 || q.i === 6) setTimeout(function () { push(P1, 0); push(P2, 0); }, 90);
      if (q.go || e.type === 'pointercancel') { if (S.rst) { S.rst = 0; paint(); } return; }
      if (q.i) { choose(q.i); if (q.i === 5) b1(); if (q.i === 6) b2(); }
    }
    pad.addEventListener('pointerup', drop); pad.addEventListener('pointercancel', drop); pad.addEventListener('pointerleave', function () { if (hot && !P) { hot = 0; names(); ask(); } });
    pad.addEventListener('keydown', function (e) {
      var k = { ArrowLeft: [.16, 0], ArrowRight: [-.16, 0], ArrowUp: [0, -.12], ArrowDown: [0, .12] }[e.key]; if (!gl || e.ctrlKey || e.metaKey || e.altKey) return;
      if (k) turn({ y: G.y + k[0], p: L.clamp(G.p + k[1], .22, PI / 2) }); else if (e.key === '+' || e.key === '=') zoom(1.45); else if (e.key === '-' || e.key === '−') zoom(1 / 1.45); else return; e.preventDefault();
    });

    // на паузе ждать нечего: знакомство с компьютером и запись заканчиваются сразу
    clock = m.clock(st, function (dt) {
      var was = [ld1()[2], S.led, S.fl > 0, S.known].join(); T += dt;
      if (S.left > 0 && (S.left -= dt) <= 0) { known(); paint(); m.changed(); } if (S.fl > 0 && (S.fl -= dt) <= 0) { flashed(); paint(); m.changed(); }
      if (run()) { S.acc += dt * 1000; while (S.acc >= PER[S.mode]) { S.acc -= PER[S.mode]; S.led ^= 1; } } if (was !== [ld1()[2], S.led, S.fl > 0, S.known].join()) ask();
    }, function (v) { if (!clock || m.wait) return; if (!v) { if (S.left > 0) known(); if (S.fl) flashed(); paint(); m.changed(); } ask(); });
    list1.value = sel; paint();
    return {
      wake: function (first) { steady(); names(); if (first) setTimeout(open, 60); ask(); },
      reset: function () { fresh(); hot = 0; G.z = 1; if (gl) turn(HOME); choose(8); }
    };
  });
})();
