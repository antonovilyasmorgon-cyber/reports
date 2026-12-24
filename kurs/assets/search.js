/* Поиск по курсу: какие страницы отвечают на вопрос и в каком порядке. Загружается вместе с заголовками, когда поиск открыли.
   KURS_SEARCH.find(data, ready) -> find(запрос, вид страниц, сколько), KURS_SEARCH.words(запрос) -> слова с синонимами для фильтров уроков и шпаргалок,
   KURS_SEARCH.at(строка, слово, откуда) -> место слова для подсветки. У ответа find есть said: [как написано, что искали] для опечаток.
   Проверка: search_quality.mjs и вопросы.txt, 144 вопроса новичка. */
(function () {
  'use strict';
  var norm = window.KURS.norm;
  // основа русского слова (алгоритм Портера): «прерываний», «прошивается» и «закончилась» находят остальные формы
  function stem(w) {
    var m = /^[а-я]{5,}$/.test(w) && /^(.*?[аеиоуыэюя])(.*)$/.exec(w), r, s;
    if (!m) return w;
    var cut = function (x) { var y = r.replace(x, function (a, k) { return /^[ая]$/.test(k) ? k : ''; }); if (y === r) return false; r = y; return true; };
    r = m[2];
    if (!cut(/([ая])(?:в|вши|вшись)$|(?:ив|ивши|ившись|ыв|ывши|ывшись)$/)) {
      cut(/(?:ся|сь)$/);
      if (cut(/(?:ее|ие|ые|ое|ими|ыми|ей|ий|ый|ой|ем|им|ым|ом|его|ого|ему|ому|их|ых|ую|юю|ая|яя|ою|ею)$/)) cut(/([ая])(?:ем|нн|вш|ющ|щ)$|(?:ивш|ывш|ующ)$/);
      else cut(/([ая])(?:ла|на|ете|йте|ли|й|л|ем|н|ло|но|ет|ют|ны|ть|ешь|нно)$|(?:ила|ыла|ена|ейте|уйте|ите|или|ыли|ей|уй|ил|ыл|им|ым|ен|ило|ыло|ено|ят|ует|уют|ит|ыт|ены|ить|ыть|ишь|ую|ю)$/)
        || cut(/(?:иями|ями|ами|ией|иям|ием|иях|ев|ов|ие|ье|еи|ии|ей|ой|ий|ям|ем|ам|ом|ах|ях|ию|ью|ия|ья|а|е|и|й|о|у|ы|ь|ю|я)$/);
    }
    s = (m[1] + r).replace(/[иь]$/, '').replace(/нн$/, 'н').replace(/^(.{5,})[ая]$/, '$1');      // «заказать» и «заказ», «прошивается» и «прошивка»
    return s.length >= 4 ? s : w.slice(0, 4);
  }
  // одно и то же разными словами: ищем все слова группы. После «<» то, как это пишут в запросе, в уроках таких слов нет
  var SAME = ('экран дисплей<display|мотор двигател|wi-fi wifi<вайфа вай-фа|bluetooth<блютуз блютус блютус|modbus<модбас модбус|uart usart lpuart<уарт юарт|i2c<и2ц ай2си|spi<спи|gpio<гпио|шим pwm|ацп adc|цап dac|dma<дма|usb<юсб' +
    '|freertos<фриртос фреертос ртос|zephyr<зефир|altium<альтиум алтиум|kicad<кикад|solidworks<солид|github<гитхаб|git<гит|linux<линукс|docker<докер|python<питон пайтон|stm32<стм стм32|esp32<есп есп32 эсп эсп32 esp|nucleo<нуклео|cubeide<кубиде|cubemx<кубмх|скача установ<постави инсталл|заказ|printf<принтф|oled<олед|st-link<стлинк stlink' +
    '|коммит commit|ветк branch|слиян merge|форк fork|репозитор repository<репо|pull request<пулл-реквест|клонир clone|паять пайк паял припа<паят|купи покупк|прошив прошит прошьет<прош|сторож watchdog iwdg|отладчик отладк<дебаг debug|загрузчик bootloader|прерыван interrupt|очеред queue|семафор semaphore|мьютекс mutex<мутекс' +
    '|кнопк кнопок<кноп button|терминал putty|светодиод<led|аккумулятор батаре<батар|видит видн обнаруж<виде|спящ sleep режим+сна режимы+сна|памят<memory|sd-карт microsd карта+памяти карту+памяти|температур термометр|расстоян дальном ультразвук|кракозябр крякозябр<каракул иероглиф|hardfault hard+fault<хардфолт|осциллограф oscilloscope|мультиметр<тестер|компиля собира сборк' +
    '|переполн overflow хватает<закончи кончил|перегре грее нагрев|собеседован interview|резюме resume|молчит отвеча<молч|rtc реального+времени<ртс').split('|').map(function (g) {
      g = g.split('<'); var a = g[0].split(' ').map(function (x) { return x.replace(/\+/g, ' '); }); return { all: a, ask: a.concat((g[1] || '').split(' ').filter(Boolean)) };
    });
  // выражения из нескольких слов до разбора на слова
  var PHRASE = [[/(сделать|создать|спроектировать|нарисовать|развести|разработать|собрать)( свою| свои| печатную| собственную)* плату?ы?/g, 'печатная плата'], [/вай[\s-]?фай\S*|wi\s?fi/g, 'wi-fi'], [/пул+[\s-]?(реквест\S*|request)|pull request/g, 'пулл-реквест'], [/гит[\s-]хаб\S*/g, 'github'], [/hard fault|хард фолт/g, 'hardfault'], [/часы реального времени/g, 'rtc'], [/карт\S* памяти|(sd|сд)[\s-]?карт\S*/g, 'sd-карт'], [/ай ту си/g, 'i2c'], [/(прош|залить|загрузить)\S*( \S+)?( \S+)? (esp|есп|эсп)-?(32)?(?=\s|$)|(esp|есп|эсп)-?(32)?( \S+)? прош\S*/g, 'idf.py flash'], [/(ком|com|сом)[\s-]?порт/g, 'com-порт'], [/st link|ст[\s-]линк/g, 'st-link']];
  var LET = /[a-zа-я0-9]/, KEYS = 'qwertyuiop[]asdfghjkl;\'zxcvbnm,.', RUS = 'йцукенгшщзхъфывапролджэячсмитьбю';
  function forms(w) {
    var t = stem(w), g = SAME.filter(function (g) { return g.ask.some(function (f) { return f === t || f === w || f.length > 3 && w.indexOf(f) === 0; }); })[0];
    return g ? g.all : [t];
  }
  // слово ещё не дописали: «модб» уже Modbus
  function begun(w) { return w.length > 2 && SAME.filter(function (g) { return g.ask.some(function (x) { return x.indexOf(w) === 0; }); })[0]; }
  // слова запроса: все и только значащие
  function split(q) {
    var ask = q;
    PHRASE.forEach(function (x) { ask = ask.replace(x[0], x[1]); });
    var parts = ask.split(/[^\wа-я.\-+#>\[\];',]+/).map(function (x) { return x.replace(/^[.,;'\-]+|[.,;'\-]+$/g, ''); }).filter(Boolean);
    // «как прошить плату»: служебные слова не ищем, если есть другие
    var main = parts.filter(function (x) { return !/^(как|что|это|где|для|чем|или|при|под|над|без|если|чтобы|почему|зачем|не|ни|нет|на|по|из|от|до|за|ли|же|бы|а|в|и|к|о|с|у|the|a|to|is|of|no|not|какой|какая|какую|какие|такое|свой|свою|свои|мой|мою|мне|можно|нужно|надо|хочу|ничего|никак|вообще|просто|когда)$/.test(x); });
    return { all: parts, main: main };
  }
  // место слова в строке, начиная с i. Латинское слово и короткое ищем с начала слова: «can» не должно находить «scan»
  function at(s, f, i) {
    var edge = f.length < 4 || /^[a-z0-9]/.test(f), L = /^\d/.test(f) ? LET : /[a-zа-я]/, x = s.indexOf(f, i);
    while (x >= 0 && edge && (L.test(s.charAt(x - 1)) || f.length < 4 && /[a-zа-я]/.test(s.charAt(x + f.length)))) x = s.indexOf(f, x + f.length);
    return x;
  }
  function times(s, f, max) { for (var n = 0, x = at(s, f, 0); x >= 0 && n < max; n++) x = at(s, f, x + f.length); return n; }
  window.KURS_SEARCH = { at: at, words: function (q) {
    var w = split(norm(q).trim()); return (w.main.length ? w.main : w.all).map(function (w) { var g = begun(w); return g ? forms(w).concat(g.all) : forms(w); });
  }, find: function (data, ready) {
    var memo = {};
    function count(fs) {      // раздел -> сколько раз в нём встретилось любое слово группы. Тексты большие, поэтому считаем один раз
      var k = fs.join('|'), c = memo[k];
      if (c) return c;
      c = new Uint16Array(data.s.length);
      data.s.forEach(function (r, i) { fs.forEach(function (f) { c[i] += times(r[4], f, 99) + times(r[5], f, 9); }); });
      if (ready()) memo[k] = c;
      return c;
    }
    // опечатка: ближайшее слово из заголовков, одна ошибка, в длинном слове две
    var words = null;
    function near(w) {
      if (!words) { words = {}; data.s.forEach(function (r) { r[5].split(/[^a-zа-я0-9]+/).forEach(add); }); data.p.forEach(function (p) { p[4].split(/[^a-zа-я0-9]+/).forEach(add); }); }
      function add(x) { if (x.length > 3) words[x] = (words[x] || 0) + 1; }
      var best = '', top = 0, lim = w.length > 7 ? 2 : 1;
      if (w.length < 5) return '';
      SAME.forEach(function (g) { g.ask.forEach(function (f) { if (f.length > 4) test(f, 3); }); });
      for (var x in words) test(x, words[x]);
      function test(x, n) { var e = dist(w, x, lim); if (e <= lim) { var v = (lim + 1 - e) * 1000 + n; if (v > top) { top = v; best = x; } } }
      return best;
    }
    function dist(a, b, lim) {
      if (Math.abs(a.length - b.length) > lim) return 9;
      var p = [], q, i, j; for (j = 0; j <= b.length; j++) p[j] = j;
      for (i = 1; i <= a.length; i++) {
        q = [i]; var min = i;
        for (j = 1; j <= b.length; j++) { q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) q[j] = Math.min(q[j], (p.p || p)[j - 2] + 1); if (q[j] < min) min = q[j]; }
        if (min > lim) return 9;
        q.p = p; p = q;
      }
      return p[b.length];
    }
    function keys(w) { return w.split('').map(function (c) { var i = KEYS.indexOf(c), k = RUS.indexOf(c); return i >= 0 ? RUS[i] : k >= 0 ? KEYS[k] : c; }).join(''); }
    function find(q, kind, max) {
      var full = norm(q).trim(), res = [], said = [], w = split(full), main = w.main, parts = w.all;
      var bad = /(^|\s)(не|no|not)\s|(^|\s)нет\s(?!плат)|ошибк|проблем|сбо[йи]|завис|молчит|сломал|error|fail/.test(full);
      var what = bad ? main.filter(function (x) { return !/^(ошибк|проблем|работа|неисправн|сломал|error|fail)/.test(x); }) : main;
      var ts = (what.length ? what : main.length ? main : parts).map(function (w) {
        var f = forms(w), c = count(f), some = function (c) { for (var i = 0; i < c.length; i++) if (c[i]) return true; return false; };
        if (some(c)) return { f: f, c: c };
        var g = begun(w);
        if (g && some(c = count(g.all))) return { f: g.all, c: c };
        var k = keys(w), y = ready() ? [k, near(w), near(k)] : [k];      // другая раскладка клавиатуры, потом опечатка
        for (var i = 0; i < y.length; i++) if (y[i] && y[i] !== w) { f = forms(y[i]); c = count(f); if (some(c)) { said.push([w, y[i]]); return { f: f, c: c }; } }
        return null;
      }).filter(Boolean);
      if (!ts.length) return res;
      var N = data.p.length, sum = 0;
      ts.forEach(function (t) {      // на странице, где слово разбирают, оно стоит чаще всего
        t.p = {}; t.top = 1; t.n = 0;
        data.s.forEach(function (r, i) { if (t.c[i]) { if (!t.p[r[0]]) { t.p[r[0]] = 0; t.n++; } t.p[r[0]] += t.c[i]; } });
        for (var k in t.p) if (t.p[k] > t.top) t.top = t.p[k];
        t.w = Math.log(1 + N / (t.n || 1)); sum += t.w;      // редкое слово запроса важнее частого
      });
      var has = function (s, t) { return t.f.reduce(function (a, f) { return Math.max(a, times(s, f, 1) ? 1 : 0); }, 0); };
      // HAL_UART_Transmit: урок с UART в названии подходит больше, чем урок, где функция просто встретилась
      ts.forEach(function (t) { t.bits = /_/.test(t.f[0]) ? t.f[0].split('_').filter(function (x) { return x.length > 2 && x !== 'hal'; }) : []; });
      var title = data.p.map(function (p) { return ts.map(function (t) { return has(p[4], t); }); }), label = data.p.map(function (p) { return ts.map(function (t) { return has(norm(p[2]), t); }); });
      var first = {};
      data.s.forEach(function (r, i) {
        var p = data.p[r[0]], top = first[r[0]] === undefined; first[r[0]] = 1; if (kind && p[3] !== kind) return;
        var sc = 0, cov = 0, here = 0;
        ts.forEach(function (t, k) {
          var n = t.c[i], all = t.p[r[0]] || 0, h = has(r[5], t), a = 0, in1 = title[r[0]][k], in2 = label[r[0]][k];
          if (h) a += 12;
          if (in1) a += top ? 14 : 3;
          if (in2) a += 4;
          if (n) a += 2 + Math.min(n, 6);
          if (t.bits.some(function (x) { return p[4].indexOf(x) >= 0; })) a += 8;
          a += 12 * all / t.top;
          cov += t.w * (n || h || in1 ? 1 : in2 ? .8 : all ? .4 : 0); here += n || h || in1 && top ? 1 : 0;
          sc += 72 * a / (a + 30) * t.w;      // два слова, найденных средне, лучше одного, найденного отлично
        });
        cov /= sum;
        if (!here || cov < .45) return;
        sc = sc * ts.length / sum * cov * cov;
        if (ts.length > 1) { if (r[5].indexOf(full) >= 0) sc += 15; else if (r[4].indexOf(full) >= 0) sc += 7; }
        if (r[5].replace(/^[\d.]+\s+/, '') === full) sc += 10;      // раздел так и называется
        if (top) {
          if (p[4] === full) sc += 25;
          if (ts.length > 1 && title[r[0]].every(Boolean)) sc += 10;      // в названии страницы есть все слова
          if (ts[0].f.some(function (f) { return p[4].indexOf(f) === 0; })) sc += 6;      // название страницы начинается с этого слова
        }
        if (p[3] === 'c') sc += 4; else if (p[5]) sc += (3 - p[5]) * 4;      // начальный уровень выше
        if (bad && cov > .5) {      // вопрос о беде: сначала «Не работает», потом «Частые ошибки» уроков
          if (ts.some(function (t) { return t.f.some(function (f) { return r[5].indexOf('не ' + f) >= 0; }); })) sc += 14;
          if (p[0] === 'cheats/not-working.html') sc += r[1] ? 28 : 8;
          else if (/не работает|не отвеча|не прошив|не собира|не срабат|молчит|пусто|частые ошибк|неисправн|сбоит/.test(r[5])) sc += 8;
        }
        if (/источник|содержание|^ответы|^решени/.test(r[5])) sc -= 8; else if (!bad && /^(упражнени|проверьте себя|задани|что запомнить|о чем этот урок)/.test(r[5])) sc -= 5;      // сначала объяснение, потом задания
        if (/словар|сокращения|на печать|надписи в программах/.test(p[4])) sc *= .5;      // словарь называет всё подряд
        res.push([sc, r, p]);
      });
      res.sort(function (a, b) { return b[0] - a[0]; });
      var per = {}; res = res.filter(function (x) { var k = x[1][0]; per[k] = (per[k] || 0) + 1; return per[k] <= (kind ? 6 : 2); });
      var show = [].concat.apply([], ts.slice().sort(function (a, b) { return b.w - a.w; }).map(function (t) { return t.f; }));
      res = res.slice(0, max || 30).map(function (x) { return { p: x[2], r: x[1], t: show }; });
      res.said = said;
      return res;
    }
    return find;
  } };
})();
