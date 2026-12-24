/* Webradio für LG webOS – Sender aus radio-browser.info
 * Tasten: Pfeile/OK, Zurück, 1–9 Favoriten, 0 Stopp, Gelb Favorit an/aus,
 *         Rot Bildschirm aus, Play/Pause/Stop.
 */
(function () {
  'use strict';

  // ------------------------------------------------------------ Daten
  var VERSION = '1.7.0';   // wie in appinfo.json

  // Standard-Quellen: Spiegel der radio-browser.info-Datenbank (im Menü änderbar)
  var DEFAULT_SERVERS = [
    'https://de1.api.radio-browser.info',
    'https://de2.api.radio-browser.info',
    'https://fi1.api.radio-browser.info',
    'https://nl1.api.radio-browser.info',
    'https://at1.api.radio-browser.info'
  ];

  var GENRES = [
    { name: 'Pop & Hits', color: '#c0392b', tags: ['pop', 'hits', 'top 40', 'charts'] },
    { name: 'Rock', color: '#7f3b1d', tags: ['rock', 'classic rock', 'hard rock'] },
    { name: '80er', color: '#8e44ad', tags: ['80s', '80er', 'eighties'] },
    { name: '90er', color: '#6c3483', tags: ['90s', '90er', 'nineties'] },
    { name: 'Oldies', color: '#9a7d0a', tags: ['oldies', '60s', '70s', '70er', '60er'] },
    { name: 'Schlager', color: '#d35400', tags: ['schlager', 'volksmusik', 'deutscher schlager'] },
    { name: 'Deutschrap & Hip-Hop', color: '#2c3e50', tags: ['deutschrap', 'hip hop', 'hiphop', 'rap'] },
    { name: 'Elektro & Dance', color: '#1f618d', tags: ['electronic', 'dance', 'house', 'techno', 'edm'] },
    { name: 'Chill & Lounge', color: '#117a65', tags: ['chillout', 'chill', 'lounge', 'ambient'] },
    { name: 'Klassik', color: '#5d4037', tags: ['classical', 'klassik', 'klassische musik'] },
    { name: 'Jazz & Blues', color: '#283747', tags: ['jazz', 'blues', 'smooth jazz'] },
    { name: 'Metal', color: '#212121', tags: ['metal', 'heavy metal'] },
    { name: 'Country', color: '#7d6608', tags: ['country'] },
    { name: 'Nachrichten & Talk', color: '#34495e', tags: ['news', 'nachrichten', 'talk', 'information', 'info'] },
    { name: 'Weihnachten', color: '#a93226', tags: ['christmas', 'weihnachten', 'xmas', 'weihnachtsmusik'] },
    { name: 'Party & Silvester', color: '#b7950b', tags: ['party', 'partyhits', 'silvester', 'new year', 'neujahr'] },
    { name: 'Kinder', color: '#239b56', tags: ['kinder', 'kids', 'children'] },
    { name: 'Regional (RLP & NRW)', color: '#1a5276', regional: true }
  ];

  // Suchbegriff -> zusätzliche Schlagwörter (Synonyme, auch englisch)
  var SYNONYMS = {
    weihnacht: ['christmas', 'xmas', 'weihnachten', 'weihnachtsmusik', 'noel'],
    christmas: ['christmas', 'xmas', 'weihnachten'],
    silvester: ['silvester', 'new year', 'newyear', 'neujahr', 'party', 'partyhits'],
    neujahr: ['silvester', 'new year', 'neujahr'],
    party: ['party', 'partyhits', 'silvester'],
    karneval: ['karneval', 'fasching', 'fastnacht', 'carnival'],
    fasching: ['karneval', 'fasching', 'fastnacht'],
    achtziger: ['80s', '80er'], '80er': ['80s', '80er', 'eighties'],
    neunziger: ['90s', '90er'], '90er': ['90s', '90er', 'nineties'],
    klassik: ['classical', 'klassik'], schlager: ['schlager', 'volksmusik'],
    nachrichten: ['news', 'nachrichten'], kinder: ['kinder', 'kids', 'children'],
    entspann: ['chillout', 'relax', 'lounge', 'ambient'], chill: ['chillout', 'chill', 'lounge'],
    hiphop: ['hip hop', 'hiphop', 'rap'], rap: ['rap', 'hip hop', 'deutschrap']
  };

  // Kacheln auf der Startseite: Genres und eigene Suchbegriffe, alles im Menü
  // (Grün) änderbar. Farben aus einer Palette, die zum dunklen Hintergrund passt.
  var MAX_TILES = 48;
  var TILE_COLUMNS = 6;
  var SEARCH_COLOR = '#1b4f72';
  var PALETTE = ['#c0392b', '#d35400', '#b7950b', '#7d6608', '#239b56', '#117a65', '#0e6655', '#1f618d',
    '#2c3e50', '#34495e', '#6c3483', '#8e44ad', '#4a235a', '#a93226', '#7f3b1d', '#5d4037', '#784212'];

  // Belegbare Farbtasten und ihre Aktionen (Menü auf Grün)
  var ACTIONS = {
    random: 'Zufallssender aus der Liste',
    fav: 'Favorit speichern / entfernen',
    none: 'Keine Funktion'
  };
  var ACTION_ORDER = ['random', 'fav', 'none'];
  var DEFAULT_KEYMAP = { yellow: 'random', blue: 'fav' };

  var PLACEHOLDER = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="10" fill="#26303a"/>' +
    '<circle cx="32" cy="36" r="12" fill="none" stroke="#7d8b99" stroke-width="4"/><circle cx="32" cy="36" r="3" fill="#7d8b99"/>' +
    '<path d="M18 18l28 -8" stroke="#7d8b99" stroke-width="4" stroke-linecap="round"/></svg>');

  // ------------------------------------------------------------ Uhr
  var DAYS = ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'];
  var MONTHS = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober',
    'November', 'Dezember'];
  var BIG_SECONDS = 8;        // so lange bleibt die Uhr zur vollen Stunde groß
  var NEW_YEAR_SECONDS = 30;  // und an Neujahr um Mitternacht
  function two(n) { return n < 10 ? '0' + n : String(n); }
  /** Jede Ziffer bekommt gleich viel Platz, damit die Uhr beim Zählen nicht wackelt. */
  function digits(text) {
    return text.split('').map(function (c) { return c === ':' ? '<i class="sep">:</i>' : '<i>' + c + '</i>'; }).join('');
  }
  /** Was groß zu sehen ist: null, 'hour', 'count' (letzte 10 Sekunden des Jahres) oder 'newyear'. */
  function bigMode(d) {
    var s = d.getSeconds();
    if (d.getMonth() === 11 && d.getDate() === 31 && d.getHours() === 23 && d.getMinutes() === 59 && s >= 50) return 'count';
    if (d.getMinutes() !== 0) return null;
    if (d.getMonth() === 0 && d.getDate() === 1 && d.getHours() === 0) return s < NEW_YEAR_SECONDS ? 'newyear' : null;
    return s < BIG_SECONDS ? 'hour' : null;
  }
  function showClock() {
    var d = new Date();
    var time = digits(two(d.getHours()) + ':' + two(d.getMinutes()) + ':' + two(d.getSeconds()));
    var date = DAYS[d.getDay()] + ', ' + d.getDate() + '. ' + MONTHS[d.getMonth()] + ' ' + d.getFullYear();
    document.querySelector('#clock .time').innerHTML = time;
    document.querySelector('#clock .date').textContent = date;
    var big = document.getElementById('bigclock');
    var mode = bigMode(d);
    if (mode) {
      big.querySelector('.top').textContent = mode === 'newyear' ? 'Frohes neues Jahr ' + d.getFullYear() + '!' : '';
      big.querySelector('.time').innerHTML = mode === 'count' ? String(60 - d.getSeconds()) : time;
      big.querySelector('.date').textContent = mode === 'count' ? '' : date;
      big.className = 'on ' + mode + (mode === 'count' ? ' beat' + d.getSeconds() % 2 : '');
    } else if (big.className) {
      big.className = '';
    }
    setTimeout(showClock, 1005 - d.getMilliseconds());
  }
  showClock();

  // ------------------------------------------------------------ Speicher
  function load(key, def) {
    try { var v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch (e) { return def; }
  }
  function save(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) { /* egal */ }
  }
  var favs = load('favs', [null, null, null, null, null, null, null, null, null]);
  var lastStation = load('last', null);
  var lastQuery = '';
  var tiles = loadTiles();
  // Nur beim allerersten Start die Standard-Quellen; eine leer gelöschte Liste bleibt leer
  var storedServers = load('servers', null);
  var servers = storedServers === null ? DEFAULT_SERVERS.slice() : sanitizeServers(storedServers);

  var MAX_SERVERS = 12;
  /** Adresse vereinheitlichen: https:// ergänzen, Schrägstrich am Ende weg; ungültig -> ''. */
  function normalizeServer(u) {
    u = typeof u === 'string' ? u.trim() : '';
    if (!u) return '';
    if (!/^https?:\/\//i.test(u)) u = 'https://' + u;
    u = u.replace(/\/+$/, '');
    try { if (!new URL(u).hostname) return ''; } catch (e) { return ''; }
    return u;
  }
  function sanitizeServers(list) {
    var out = [];
    (Array.isArray(list) ? list : []).forEach(function (u) {
      u = normalizeServer(u);
      if (u && out.indexOf(u) < 0 && out.length < 12) out.push(u);
    });
    return out;
  }
  function isMirror(u) { return /(^|\.)api\.radio-browser\.info$/i.test(new URL(u).hostname); }
  /** Spiegel von radio-browser.info sind eine Quelle (der Reihe nach probiert), jede andere Adresse eine eigene. */
  function sourceGroups() {
    var mirrors = servers.filter(isMirror);
    var groups = mirrors.length ? [mirrors] : [];
    servers.forEach(function (u) { if (!isMirror(u)) groups.push([u]); });
    return groups;
  }
  var keymap = sanitizeKeymap(load('keymap', DEFAULT_KEYMAP));

  function genreByName(name) {
    for (var i = 0; i < GENRES.length; i++) if (GENRES[i].name === name) return GENRES[i];
    return null;
  }
  function defaultTiles() {
    return GENRES.map(function (g) { return { name: g.name, color: g.color, genre: g.name }; });
  }
  /** Bereinigt eine gespeicherte Kachelliste: Namen eindeutig, Farbe gültig, Genre-Bezug erhalten. */
  function sanitizeTiles(list) {
    if (!Array.isArray(list)) return defaultTiles();
    var out = [], seen = {};
    list.forEach(function (t) {
      var name = t && typeof t.name === 'string' ? t.name.trim() : '';
      if (!name || seen[name.toLowerCase()] || out.length >= MAX_TILES) return;
      seen[name.toLowerCase()] = true;
      var tile = { name: name, color: /^#[0-9a-f]{6}$/i.test(t.color || '') ? t.color : null };
      if (t.genre && genreByName(t.genre)) tile.genre = t.genre;
      out.push(tile);
    });
    out.forEach(function (t, i) { if (!t.color) t.color = suggestColor(out.slice(0, i)); });
    return out;
  }
  function loadTiles() {
    var stored = load('tiles', null);
    if (stored) return sanitizeTiles(stored);
    // Umstieg von 1.2.x: die bisherigen Suchkacheln hinter die Genres hängen
    var list = defaultTiles();
    var old = load('chips', null);
    if (Array.isArray(old)) old.forEach(function (c) { if (typeof c === 'string') list.push({ name: c }); });
    var out = sanitizeTiles(list);
    save('tiles', out);
    return out;
  }
  function saveTiles() { save('tiles', tiles); }

  // Farbvorschlag: möglichst anders als die Nachbarkacheln links und darüber
  // (Startseite, die Suche-Kachel steht vorne) und möglichst selten benutzt.
  function rgb(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function colorDist(a, b) {
    a = rgb(a); b = rgb(b);
    var dr = a[0] - b[0], dg = a[1] - b[1], db = a[2] - b[2];
    return Math.sqrt(2 * dr * dr + 4 * dg * dg + 3 * db * db);
  }
  function suggestColor(before, skip) {
    var pos = before.length + 1;
    function colorAt(p) { return p === 0 ? SEARCH_COLOR : (before[p - 1] && before[p - 1].color); }
    var near = [];
    if (pos % TILE_COLUMNS !== 0) near.push(colorAt(pos - 1));
    if (pos >= TILE_COLUMNS) near.push(colorAt(pos - TILE_COLUMNS));
    near = near.filter(Boolean);
    var used = {};
    before.forEach(function (t) { used[t.color] = (used[t.color] || 0) + 1; });
    var best = PALETTE[0], bestScore = -Infinity;
    PALETTE.forEach(function (c) {
      if (c === skip) return;
      var d = near.length ? Math.min.apply(null, near.map(function (n) { return colorDist(c, n); })) : 400;
      var score = Math.min(d, 400) - (used[c] || 0) * 80;
      if (score > bestScore) { bestScore = score; best = c; }
    });
    return best;
  }
  function sanitizeKeymap(m) {
    var out = {};
    Object.keys(DEFAULT_KEYMAP).forEach(function (k) {
      out[k] = m && ACTIONS[m[k]] ? m[k] : DEFAULT_KEYMAP[k];
    });
    return out;
  }

  // ------------------------------------------------------------ API
  var groupIdx = {};
  /** Fragt eine Quelle ab; bei Spiegeln wird bei Fehlern der nächste probiert. */
  function apiGroup(group, path) {
    var tries = 0, key = group[0];
    function attempt() {
      var idx = groupIdx[key] || 0;
      var base = group[idx % group.length];
      return fetchTimeout(base + path, 8000).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).catch(function (err) {
        tries++;
        groupIdx[key] = idx + 1;
        if (tries < group.length) return attempt();
        throw err;
      });
    }
    return attempt();
  }
  /** Erste Quelle (für Klick-Meldungen). */
  function api(path) {
    var g = sourceGroups()[0];
    return g ? apiGroup(g, path) : Promise.reject(new Error('keine Quelle'));
  }
  function fetchTimeout(url, ms) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { reject(new Error('timeout')); }, ms);
      fetch(url).then(function (r) { clearTimeout(t); resolve(r); }, function (e) { clearTimeout(t); reject(e); });
    });
  }
  var BASE_PARAMS = '&hidebroken=true&order=clickcount&reverse=true&limit=60';
  /** Sucht in allen Quellen; merge() entfernt doppelte Sender. */
  function searchBy(field, value) {
    var path = '/json/stations/search?' + field + '=' + encodeURIComponent(value) + BASE_PARAMS;
    return Promise.all(sourceGroups().map(function (g) {
      return apiGroup(g, path).catch(function () { return []; });
    })).then(function (lists) {
      return lists.reduce(function (all, l) { return all.concat(Array.isArray(l) ? l : []); }, []);
    });
  }
  /** Prüft eine Quelle und meldet die Anzahl der Sender. */
  function testServer(u) {
    toast('Prüfe ' + u + ' …', 8000);
    fetchTimeout(u + '/json/stats', 8000).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (st) {
      toast('✓ ' + new URL(u).hostname + ': ' + (st && st.stations ? st.stations + ' Sender' : 'erreichbar') +
        (isMirror(u) ? ' (Spiegel von radio-browser.info)' : ' – wird zusätzlich abgefragt'), 4500);
    }).catch(function () {
      toast('✖ ' + new URL(u).hostname + ' antwortet nicht wie ein radio-browser-Server', 4500);
    });
  }

  /** Führt mehrere Abfragen zusammen: doppelte raus, deutsche Sender zuerst, dann nach Beliebtheit. */
  function merge(lists) {
    var seen = {}, seenName = {}, out = [];
    lists.forEach(function (list) {
      (list || []).forEach(function (s) {
        if (!s || !s.url_resolved && !s.url) return;
        var nameKey = (s.name || '').toLowerCase().replace(/[^a-z0-9äöü]/g, '');
        if (seen[s.stationuuid] || seenName[nameKey]) return;
        seen[s.stationuuid] = true;
        seenName[nameKey] = true;
        out.push(s);
      });
    });
    out.sort(function (a, b) {
      var da = a.countrycode === 'DE' ? 1 : 0, db = b.countrycode === 'DE' ? 1 : 0;
      if (da !== db) return db - da;
      return (b.clickcount || 0) - (a.clickcount || 0);
    });
    return out.slice(0, 120);
  }

  function stationsForGenre(g) {
    if (g.regional) {
      return Promise.all([
        searchBy('state', 'Rheinland'), searchBy('state', 'Rhineland'),
        searchBy('state', 'Nordrhein'), searchBy('state', 'North Rhine'),
        searchBy('name', 'SWR'), searchBy('name', 'WDR'), searchBy('name', 'RPR')
      ]).then(merge);
    }
    var jobs = g.tags.map(function (t) { return searchBy('tag', t); });
    (g.names || []).forEach(function (n) { jobs.push(searchBy('name', n)); });
    return Promise.all(jobs).then(merge);
  }

  function stationsForQuery(q) {
    q = q.trim();
    var lq = q.toLowerCase();
    var tags = [lq];
    Object.keys(SYNONYMS).forEach(function (k) {
      if (lq.length >= 3 && (lq.indexOf(k) === 0 || k.indexOf(lq) === 0)) tags = tags.concat(SYNONYMS[k]);
    });
    GENRES.forEach(function (g) {
      if (g.tags && g.name.toLowerCase().indexOf(lq) === 0 && lq.length >= 3) tags = tags.concat(g.tags);
    });
    tags = tags.filter(function (t, i) { return tags.indexOf(t) === i; }).slice(0, 8);
    var jobs = [searchBy('name', q)].concat(tags.map(function (t) { return searchBy('tag', t); }));
    return Promise.all(jobs).then(merge);
  }

  // ------------------------------------------------------------ Hilfen
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined) e.textContent = text;
    return e;
  }
  /** Sender-Logo: erst das Logo aus der Datenbank, dann das Website-Icon des Senders, sonst Platzhalter. */
  function logoUrls(s) {
    var urls = [];
    if (s && s.favicon) urls.push(s.favicon.replace(/^http:\/\//, 'https://'), s.favicon);
    var host = '';
    try { host = s && s.homepage ? new URL(s.homepage).hostname : ''; } catch (e) { host = ''; }
    if (host) urls.push('https://www.google.com/s2/favicons?domain=' + host + '&sz=128');
    return urls;
  }
  function setLogo(img, s) {
    var urls = logoUrls(s), i = 0;
    function next() {
      if (i < urls.length) { img.src = urls[i++]; } else { img.onerror = null; img.onload = null; img.src = PLACEHOLDER; }
    }
    img.onerror = next;
    // Winzige Icons (z. B. der Standard-Globus von 16 px) sehen auf dem TV schlecht aus
    img.onload = function () { if (img.src !== PLACEHOLDER && img.naturalWidth > 0 && img.naturalWidth < 24) next(); };
    next();
  }
  function logo(s) {
    var img = el('img');
    setLogo(img, s);
    return img;
  }
  var toastTimer;
  function toast(text, ms) {
    var t = $('toast');
    t.textContent = text;
    t.classList.remove('hidden');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.add('hidden'); }, ms || 2500);
  }
  function shortInfo(s) {
    var parts = [];
    if (s.countrycode) parts.push(s.countrycode);
    if (s.codec) parts.push(s.codec + (s.bitrate ? ' ' + s.bitrate + ' kbit/s' : ''));
    if (s.tags) parts.push(s.tags.split(',').slice(0, 4).join(', '));
    return parts.join(' · ');
  }
  function slim(s) {
    return {
      stationuuid: s.stationuuid, name: s.name, url: s.url, url_resolved: s.url_resolved,
      favicon: s.favicon, homepage: s.homepage, countrycode: s.countrycode, codec: s.codec, bitrate: s.bitrate, tags: s.tags
    };
  }
  function favIndex(s) {
    for (var i = 0; i < 9; i++) if (favs[i] && favs[i].stationuuid === s.stationuuid) return i;
    return -1;
  }

  // ------------------------------------------------------------ Fokus / Navigation
  var focused = null;
  function setFocus(e) {
    if (!e) return;
    if (focused) focused.classList.remove('focus');
    focused = e;
    e.classList.add('focus');
    if (e.scrollIntoView) e.scrollIntoView({ block: 'nearest' });
  }
  function focusables() { return Array.prototype.slice.call(document.querySelectorAll('#view .f')); }
  function move(dir) {
    var list = focusables();
    if (!focused || list.indexOf(focused) < 0) { setFocus(list[0]); return; }
    var a = focused.getBoundingClientRect();
    var ax = a.left + a.width / 2, ay = a.top + a.height / 2;
    var best = null, bestScore = Infinity;
    list.forEach(function (e) {
      if (e === focused) return;
      var b = e.getBoundingClientRect();
      var bx = b.left + b.width / 2, by = b.top + b.height / 2;
      var dx = bx - ax, dy = by - ay, score;
      // Nach Mittelpunkten, nicht nach Kanten: die markierte Kachel ist
      // vergrößert und überlappt ihre direkten Nachbarn.
      var MIN = 8;
      var sameRow = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > Math.min(a.height, b.height) / 2;
      if (dir === 'left' || dir === 'right') {
        var d = dir === 'left' ? -dx : dx;
        if (d < MIN) return;
        // Erst in derselben Zeile bleiben, nur am Zeilenende weiter
        score = sameRow ? d : 100000 + d + Math.abs(dy) * 2.5;
      } else {
        var v = dir === 'up' ? -dy : dy;
        if (v < MIN || sameRow) return;
        // Von einer breiten Zeile (z. B. Einstellung) zur linken Kachel darunter
        var cross = a.width > b.width * 2 ? Math.abs(b.left - a.left) : Math.abs(dx);
        score = v * 3 + cross;
      }
      if (score < bestScore) { bestScore = score; best = e; }
    });
    if (best) setFocus(best);
  }

  // ------------------------------------------------------------ Ansichten
  var stack = []; // [{render: fn}]
  function show(render, keepStack) {
    if (!keepStack) stack.push(render);
    var v = $('view');
    v.innerHTML = '';
    v.scrollTop = 0;
    focused = null;
    render(v);
    if (!focused) setFocus(focusables()[0]);
  }
  function back() {
    if (stack.length > 1) {
      stack.pop();
      show(stack[stack.length - 1], true);
      return true;
    }
    return false;
  }

  function renderHome(v) {
    v.appendChild(el('h2', null, 'Favoriten'));
    var row = el('div', 'favs');
    for (var i = 0; i < 9; i++) {
      (function (i) {
        var s = favs[i];
        var d = el('div', 'fav f' + (s ? '' : ' empty'));
        d.appendChild(el('div', 'num', String(i + 1)));
        if (s) {
          d.appendChild(logo(s));
          d.appendChild(el('div', 'nm', s.name));
          d.station = s;
          d.onclick = function () { play(s); };
        } else {
          d.appendChild(el('div', 'nm', 'frei'));
        }
        row.appendChild(d);
      })(i);
    }
    v.appendChild(row);

    v.appendChild(el('h2', null, 'Kacheln'));
    var grid = el('div', 'tiles');
    var search = el('div', 'tile f', '🔍 Suche');
    search.style.background = SEARCH_COLOR;
    search.onclick = function () { show(renderSearch); };
    grid.appendChild(search);
    tiles.forEach(function (t) {
      var d = el('div', 'tile f', t.name);
      d.style.background = t.color;
      d.onclick = function () { openTile(t); };
      grid.appendChild(d);
    });
    var edit = el('div', 'tile own empty f', '＋ Kacheln bearbeiten (Grün)');
    edit.onclick = openMenu;
    grid.appendChild(edit);
    v.appendChild(grid);
  }

  /** Genre-Kacheln suchen nach ihren Schlagwörtern, eigene nach ihrem Namen. */
  function openTile(t) {
    var g = t.genre && genreByName(t.genre);
    openList(t.name, function () { return g ? stationsForGenre(g) : stationsForQuery(t.name); });
  }

  function openList(title, loader) {
    show(function (v) {
      v.appendChild(el('h2', null, title));
      var box = el('div', 'list');
      v.appendChild(box);
      box.appendChild(el('div', 'msg', 'Lade Sender …'));
      loader().then(function (list) {
        if (!document.body.contains(box)) return; // inzwischen weggeblättert
        fillList(box, list);
      }).catch(function () {
        box.innerHTML = '';
        box.appendChild(el('div', 'msg', 'Keine Verbindung zur Senderdatenbank.'));
      });
    });
  }

  function fillList(box, list) {
    box.innerHTML = '';
    box.stations = list; // für den Zufallssender (Gelb)
    if (!list.length) {
      box.appendChild(el('div', 'msg', servers.length ? 'Keine Sender gefunden.'
        : 'Keine Quelle eingetragen – im Menü (Grün) unter „Quellen“ eine eintragen oder „Standard-Quellen wiederherstellen“.'));
      return;
    }
    list.forEach(function (s) {
      var r = el('div', 'row f');
      r.appendChild(logo(s));
      var t = el('div', 't');
      t.appendChild(el('div', 'n', s.name.trim()));
      t.appendChild(el('div', 's', shortInfo(s)));
      r.appendChild(t);
      var star = el('div', 'star', favIndex(s) >= 0 ? '★ ' + (favIndex(s) + 1) : '');
      r.appendChild(star);
      r.station = s;
      r.star = star;
      r.onclick = function () { play(s); };
      box.appendChild(r);
    });
    if (document.body.contains(box)) setFocus(box.querySelector('.f'));
  }

  function renderSearch(v) {
    v.appendChild(el('h2', null, 'Suche – Sendername oder Thema (z. B. Weihnachten, Silvester)'));
    var bar = el('div', 'searchbar');
    var input = el('input');
    input.id = 'q';
    input.type = 'text';
    input.placeholder = 'OK drücken zum Tippen …';
    input.value = lastQuery;
    input.className = 'f';
    input.onclick = function () { input.focus(); };
    input.addEventListener('keydown', function (e) {
      if (e.keyCode === 13) { e.preventDefault(); e.stopPropagation(); input.blur(); runSearch(input.value); }
    });
    bar.appendChild(input);
    var take = el('div', 'chip take f hidden');
    take.id = 'take';
    take.onclick = function () { addChip(lastQuery); };
    bar.appendChild(take);
    v.appendChild(bar);
    var box = el('div', 'list');
    box.id = 'results';
    box.style.marginTop = '24px';
    v.appendChild(box);
    setFocus(input);
    if (lastQuery) runSearch(lastQuery, true);
  }

  function runSearch(q, quiet) {
    q = (q || '').trim();
    if (q.length < 2) { toast('Bitte mindestens 2 Buchstaben'); return; }
    lastQuery = q;
    var box = $('results');
    if (!box) return;
    box.innerHTML = '';
    box.appendChild(el('div', 'msg', 'Suche „' + q + '“ …'));
    updateTake();
    stationsForQuery(q).then(function (list) {
      if (!document.body.contains(box)) return;
      var keep = focused;
      fillList(box, list);
      if (quiet && keep && document.body.contains(keep)) setFocus(keep);
    });
  }

  /** Knopf neben dem Suchfeld: den letzten Suchbegriff als eigene Kachel übernehmen. */
  function updateTake() {
    var take = $('take');
    if (!take) return;
    if (!lastQuery) { take.classList.add('hidden'); return; }
    take.classList.remove('hidden');
    take.textContent = hasTile(lastQuery) ? '✓ Ist eine Kachel' : '＋ Als Kachel übernehmen';
  }
  function hasTile(name) {
    var ln = name.trim().toLowerCase();
    return tiles.some(function (t) { return t.name.toLowerCase() === ln; });
  }
  function addTile(name) {
    name = (name || '').trim();
    if (!name) return false;
    if (hasTile(name)) { toast('„' + name + '“ ist schon eine Kachel'); return false; }
    if (tiles.length >= MAX_TILES) { toast('Höchstens ' + MAX_TILES + ' Kacheln – im Menü (Grün) eine löschen'); return false; }
    tiles.push({ name: name, color: suggestColor(tiles) });
    saveTiles();
    return true;
  }
  function addChip(q) {
    if (addTile(q)) toast('„' + q.trim() + '“ liegt jetzt als Kachel auf der Startseite');
    updateTake();
  }

  // ------------------------------------------------------------ Wiedergabe
  var audio = $('audio');
  var current = null;
  var triedFallback = false;

  function play(s) {
    if (current && current.stationuuid === s.stationuuid && !audio.paused) { togglePause(); return; }
    current = s;
    triedFallback = false;
    audio.src = s.url_resolved || s.url;
    audio.play().catch(function () { /* Fehler kommt über 'error' */ });
    lastStation = slim(s);
    save('last', lastStation);
    share(true);
    $('player').classList.remove('hidden');
    $('np-name').textContent = s.name.trim();
    $('np-info').textContent = shortInfo(s);
    setLogo($('np-logo'), s);
    setState('Lädt …');
    // Klick an die Datenbank melden (hält die Beliebtheit aktuell)
    if (s.stationuuid) api('/json/url/' + s.stationuuid).catch(function () {});
  }
  // Zuletzt gehörter Sender für andere Apps auf dem Fernseher (siehe README). Schreiben darf
  // nur der Homebrew Channel; ohne ihn läuft das Radio normal weiter, nur ohne diese Datei.
  var SHARED = '/media/internal/webradio-sender.json';
  function share(playing) {
    var s = current || lastStation;
    if (!s) return Promise.resolve();
    var text = JSON.stringify({ version: 1, playing: playing, name: (s.name || '').trim(), url: s.url_resolved || s.url,
      fallbackUrl: s.url || '', logo: s.favicon || '', homepage: s.homepage || '', codec: s.codec || '', bitrate: s.bitrate || 0,
      stationuuid: s.stationuuid || '', savedAt: Date.now() });
    // Base64, damit kein Zeichen aus einem Sendernamen als Befehl gelesen werden kann.
    var safe = btoa(unescape(encodeURIComponent(text)));
    return luna('luna://org.webosbrew.hbchannel.service/exec', {
      command: 'echo ' + safe + ' | base64 -d > ' + SHARED + '.part && chmod 644 ' + SHARED + '.part && mv ' + SHARED + '.part ' + SHARED });
  }
  function togglePause() {
    if (!current) { if (lastStation) play(lastStation); return; }
    if (audio.paused) { audio.play().catch(function () {}); share(true); } else { audio.pause(); share(false); }
  }
  function stop() {
    share(false);
    audio.pause();
    audio.removeAttribute('src');
    audio.load();
    setState('■ Gestoppt');
  }
  function setState(t) { $('np-state').textContent = t; }
  audio.addEventListener('playing', function () { setState('▶ Läuft'); });
  audio.addEventListener('waiting', function () { setState('Lädt …'); });
  audio.addEventListener('pause', function () { if (audio.getAttribute('src')) setState('❚❚ Pause'); });
  audio.addEventListener('error', function () {
    if (!current || !audio.getAttribute('src')) return;
    if (!triedFallback && current.url && current.url !== current.url_resolved) {
      triedFallback = true;
      audio.src = current.url;
      audio.play().catch(function () {});
      return;
    }
    setState('✖ Stream nicht erreichbar');
    toast('Dieser Sender ist gerade nicht erreichbar');
  });

  // ------------------------------------------------------------ Favoriten
  function toggleFav(s) {
    var i = favIndex(s);
    if (i >= 0) {
      favs[i] = null;
      toast('Favorit ' + (i + 1) + ' entfernt');
    } else {
      var free = favs.indexOf(null);
      if (free < 0) { toast('Alle 9 Plätze belegt – erst einen Favoriten mit ' + favKeyName() + ' entfernen', 3500); return; }
      favs[free] = slim(s);
      toast('„' + s.name.trim() + '“ liegt jetzt auf Taste ' + (free + 1));
    }
    save('favs', favs);
    refreshStars();
  }
  function refreshStars() {
    focusables().forEach(function (e) {
      if (e.star && e.station) {
        var i = favIndex(e.station);
        e.star.textContent = i >= 0 ? '★ ' + (i + 1) : '';
      }
    });
    if (stack.length === 1) {
      var idx = focusables().indexOf(focused);
      show(renderHome, true);
      setFocus(focusables()[Math.max(0, idx)]);
    }
  }

  // ------------------------------------------------------------ Zufallssender
  /** Spielt einen zufälligen Sender aus der angezeigten Liste (Genre oder Suche), auf der Startseite aus den Favoriten. */
  function playRandom() {
    var box = document.querySelector('#view .list');
    var pool = box && box.stations ? box.stations : null;
    var from = 'Liste';
    if (!pool) {
      if (box) { toast('Liste lädt noch …'); return; }
      pool = favs.filter(function (s) { return s; });
      from = 'Favoriten';
    }
    if (current && pool.length > 1) {
      pool = pool.filter(function (s) { return s.stationuuid !== current.stationuuid; });
    }
    if (!pool.length) {
      toast(from === 'Favoriten' ? 'Erst ein Genre oder eine Suche öffnen' : 'Keine Sender in dieser Liste');
      return;
    }
    var s = pool[Math.floor(Math.random() * pool.length)];
    play(s);
    toast('🎲 ' + s.name.trim());
    // Den gewählten Sender in der Liste markieren
    focusables().some(function (e) {
      if (e.station && e.station.stationuuid === s.stationuuid) { setFocus(e); return true; }
      return false;
    });
  }

  function runKeyAction(action) {
    if (action === 'random') playRandom();
    else if (action === 'fav') {
      if (focused && focused.station) toggleFav(focused.station);
      else if (current) toggleFav(current);
      else toast('Erst einen Sender markieren oder abspielen');
    }
  }

  // ------------------------------------------------------------ Menü (Grün)
  function keyLabel(k) { return k === 'yellow' ? 'Gelb' : 'Blau'; }
  /** Name der Taste, auf der „Favorit“ liegt (für Hinweise), sonst ein Verweis aufs Menü. */
  function favKeyName() {
    if (keymap.blue === 'fav') return 'Blau';
    if (keymap.yellow === 'fav') return 'Gelb';
    return 'der Favoriten-Taste (im Menü auf Grün belegen)';
  }
  function keyClass(k) { return k === 'yellow' ? 'k-yel' : 'k-blu'; }

  function updateHint() {
    var h = $('hint');
    h.innerHTML = '';
    function part(cls, key, text) {
      if (h.childNodes.length) h.appendChild(document.createTextNode(' · '));
      if (key) { var b = el('b', cls, key); h.appendChild(b); h.appendChild(document.createTextNode(' ' + text)); }
      else h.appendChild(document.createTextNode(text));
    }
    part(null, null, 'OK abspielen');
    ['yellow', 'blue'].forEach(function (k) {
      if (keymap[k] !== 'none') part(keyClass(k), keyLabel(k), keymap[k] === 'random' ? 'Zufall' : 'Favorit');
    });
    part('k-red', 'Rot', 'Bildschirm aus');
    part('k-grn', 'Grün', 'Menü');
  }

  var menuOpen = false;
  function openMenu() {
    if (menuOpen) { closeMenu(); return; }
    menuOpen = true;
    show(renderMenu);
  }
  function closeMenu() {
    if (!menuOpen) return;
    menuOpen = false;
    back();
  }

  function renderMenu(v) {
    v.appendChild(el('h2', null, 'Einstellungen – OK ändert, Grün oder Zurück schließt'));
    // oben, denn unter der letzten Zeile kommt man mit der Fernbedienung nicht hin
    v.appendChild(el('p', 'credit', 'Webradio ' + VERSION + ' · created by page437 with claude.ai'));

    v.appendChild(el('h2', 'sub', 'Farbtasten'));
    var keys = el('div', 'list');
    ['yellow', 'blue'].forEach(function (k) {
      var r = el('div', 'row setting f');
      var name = el('div', 't');
      var b = el('b', keyClass(k), keyLabel(k));
      name.appendChild(b);
      var val = el('div', 'val', ACTIONS[keymap[k]]);
      r.appendChild(name);
      r.appendChild(val);
      r.onclick = function () {
        var next = ACTION_ORDER[(ACTION_ORDER.indexOf(keymap[k]) + 1) % ACTION_ORDER.length];
        keymap[k] = next;
        save('keymap', keymap);
        val.textContent = ACTIONS[next];
        updateHint();
      };
      keys.appendChild(r);
    });
    v.appendChild(keys);

    v.appendChild(el('h2', 'sub', 'Kacheln – Name: OK bearbeiten, leer löscht · 🎨 Farbe · ⇄ verschieben'));
    var box = el('div', 'tileedit');
    v.appendChild(box);
    moveState = null;
    function redraw(focusEl) {
      box.innerHTML = '';
      tiles.forEach(function (t, i) {
        var card = el('div', 'tilecard' + (moveState && moveState.index === i ? ' moving' : ''));
        var input = textInput(t.name, function (value) {
          value = value.trim();
          if (!value) {
            tiles.splice(i, 1);
            toast('Kachel „' + t.name + '“ gelöscht');
          } else if (value.toLowerCase() !== t.name.toLowerCase() && hasTile(value)) {
            toast('„' + value + '“ gibt es schon');
          } else {
            t.name = value;
          }
          saveTiles();
          redraw(i);
        });
        input.style.background = t.color;
        var paint = el('div', 'paint f', '🎨');
        paint.onclick = function () {
          t.color = PALETTE[(PALETTE.indexOf(t.color) + 1) % PALETTE.length];
          input.style.background = t.color;
          saveTiles();
        };
        var mv = el('div', 'paint move f', '⇄');
        mv.onclick = function () {
          if (moveState) { endMove(); return; }
          moveState = { index: i, redraw: redraw };
          moveIndexForFocus = i;
          redraw('move');
          toast('Pfeiltasten verschieben · OK oder Zurück: fertig', 4000);
        };
        card.appendChild(input);
        card.appendChild(paint);
        card.appendChild(mv);
        box.appendChild(card);
      });
      var tools = el('div', 'tiletools');
      if (tiles.length < MAX_TILES) {
        var add = textInput('', function (value) {
          if (addTile(value)) redraw('new');
        });
        add.placeholder = '+ neue Kachel';
        add.classList.add('add');
        add.style.background = suggestColor(tiles);
        tools.appendChild(add);
      }
      var restore = el('div', 'chip f reset', 'Standard-Genres hinzufügen');
      restore.onclick = function () {
        var added = 0;
        GENRES.forEach(function (g) {
          var present = tiles.some(function (t) { return t.genre === g.name; });
          if (present || hasTile(g.name) || tiles.length >= MAX_TILES) return;
          // An den alten Platz: hinter das letzte Genre, das in der Standardliste davor kommt
          var gi = GENRES.indexOf(g), at = 0;
          tiles.forEach(function (t, k) {
            var ti = t.genre ? GENRES.indexOf(genreByName(t.genre)) : -1;
            if (ti >= 0 && ti < gi) at = k + 1;
          });
          tiles.splice(at, 0, { name: g.name, color: g.color, genre: g.name });
          added++;
        });
        saveTiles();
        toast(added ? added + ' Genre' + (added > 1 ? 's' : '') + ' wieder hinzugefügt' : 'Alle Standard-Genres sind schon da');
        redraw('restore');
      };
      tools.appendChild(restore);
      box.appendChild(tools);
      var target = null;
      if (focusEl === 'move' && typeof moveIndexForFocus === 'number') {
        target = box.querySelectorAll('.tilecard .move')[moveIndexForFocus];
      } else if (focusEl === 'new') target = box.querySelector('.add') || restore;
      else if (focusEl === 'restore') target = restore;
      else if (typeof focusEl === 'number') {
        var cards = box.querySelectorAll('.tilecard input');
        target = cards[Math.min(focusEl, cards.length - 1)] || box.querySelector('.add');
      }
      if (target) setFocus(target);
    }
    redraw();

    v.appendChild(el('h2', 'sub', 'Quellen – radio-browser.info-Adressen sind Spiegel (der Reihe nach probiert), andere Server werden zusätzlich abgefragt'));
    var src = el('div', 'srcedit');
    v.appendChild(src);
    function redrawSources(focusIndex) {
      src.innerHTML = '';
      servers.forEach(function (u, i) {
        var input = textInput(u, function (value) {
          var next = servers.slice();
          var n = normalizeServer(value);
          if (!value.trim()) next.splice(i, 1);
          else if (!n) { toast('Keine gültige Adresse'); redrawSources(i); return; }
          else next[i] = n;
          servers = sanitizeServers(next);
          if (!servers.length) toast('Keine Quelle mehr eingetragen – „Standard-Quellen wiederherstellen“ holt sie zurück', 4500);
          save('servers', servers);
          if (n) testServer(n);
          redrawSources(i);
        });
        input.classList.add('src');
        src.appendChild(input);
      });
      var tools = el('div', 'tiletools');
      if (servers.length < MAX_SERVERS) {
        var add = textInput('', function (value) {
          var n = normalizeServer(value);
          if (!n) { if (value.trim()) toast('Keine gültige Adresse'); return; }
          servers = sanitizeServers(servers.concat([n]));
          save('servers', servers);
          testServer(n);
          redrawSources(servers.length);
        });
        add.placeholder = '+ neue Quelle (z. B. radio.example.org)';
        add.classList.add('add', 'src');
        tools.appendChild(add);
      }
      var reset = el('div', 'chip f reset', 'Standard-Quellen wiederherstellen');
      reset.onclick = function () {
        servers = DEFAULT_SERVERS.slice();
        save('servers', servers);
        groupIdx = {};
        toast('Standard-Quellen wiederhergestellt');
        redrawSources(-1);
      };
      tools.appendChild(reset);
      src.appendChild(tools);
      if (focusIndex !== undefined) {
        var all = src.querySelectorAll('.f');
        setFocus(focusIndex < 0 ? reset : all[Math.min(focusIndex, all.length - 1)]);
      }
    }
    redrawSources();
    setFocus(focusables()[0]);
  }

  // Verschieben im Menü: ⇄ startet, Pfeiltasten bewegen (4 Spalten), OK/Zurück beendet
  var moveState = null;
  var moveIndexForFocus = null;
  var MENU_COLUMNS = 4;
  function moveBy(delta) {
    var i = moveState.index, j = Math.max(0, Math.min(tiles.length - 1, i + delta));
    if (j === i) return;
    var t = tiles.splice(i, 1)[0];
    tiles.splice(j, 0, t);
    moveState.index = j;
    saveTiles();
    moveIndexForFocus = j;
    moveState.redraw('move');
  }
  function endMove() {
    if (!moveState) return;
    var st = moveState;
    moveState = null;
    moveIndexForFocus = st.index;
    st.redraw('move');
    toast('„' + tiles[st.index].name + '“ steht jetzt an Platz ' + (st.index + 1));
  }

  /**
   * Eingabefeld: OK öffnet die Bildschirmtastatur. Übernommen wird beim
   * Verlassen des Feldes (Enter, Zurück oder Fertig auf der Tastatur).
   */
  function textInput(value, onCommit) {
    var input = el('input', 'chipin f');
    input.type = 'text';
    input.value = value;
    input.onclick = function () { input.focus(); };
    input.addEventListener('keydown', function (e) {
      if (e.keyCode === 13) { e.preventDefault(); e.stopPropagation(); input.blur(); }
    });
    input.addEventListener('blur', function () {
      if (input.value.trim() !== value) onCommit(input.value);
    });
    return input;
  }

  // ------------------------------------------------------------ Bildschirm aus
  function luna(uri, params) {
    return new Promise(function (resolve) {
      var bridge;
      try { bridge = new PalmServiceBridge(); } catch (e) { resolve({ returnValue: false }); return; }
      bridge.onservicecallback = function (msg) {
        try { resolve(JSON.parse(msg)); } catch (e) { resolve({ returnValue: false }); }
      };
      bridge.call(uri, JSON.stringify(params || {}));
    });
  }
  function tvPower(method) {
    var uri = 'luna://com.webos.service.tvpower/power/' + method;
    return luna(uri, {}).then(function (r) {
      if (r && r.returnValue) return true;
      return luna('luna://org.webosbrew.hbchannel.service/exec', { command: 'luna-send -n 1 ' + uri + " '{}'" })
        .then(function (r2) { return !!(r2 && r2.returnValue); });
    });
  }
  var screenOff = false;
  var screenOffPending = false;
  // webOS schaltet das Panel bei jeder Eingabe wieder ein. Schaltet man aus, solange
  // die rote Taste noch gedrückt ist, weckt ihr Loslassen den Bildschirm nach ~100 ms.
  // Darum: auf keyup warten (höchstens 1,5 s), dann noch 600 ms Ruhe.
  function waitForKeyRelease() {
    return new Promise(function (resolve) {
      var done = false, timer = null;
      function finish() {
        if (done) return;
        done = true;
        document.removeEventListener('keyup', finish, true);
        clearTimeout(timer);
        setTimeout(resolve, 600);
      }
      document.addEventListener('keyup', finish, true);
      timer = setTimeout(finish, 1500);
    });
  }
  function screenOffNow() {
    if (screenOffPending) return;
    screenOffPending = true;
    waitForKeyRelease().then(function () {
      return tvPower('turnOffScreen');
    }).then(function (ok) {
      screenOffPending = false;
      if (ok) { screenOff = true; } else { toast('Bildschirm aus nicht möglich (Homebrew Channel / Root?)', 4000); }
    });
  }
  function screenOnNow() {
    screenOff = false;
    tvPower('turnOnScreen');
  }

  // ------------------------------------------------------------ Tasten
  var KEY = { LEFT: 37, UP: 38, RIGHT: 39, DOWN: 40, OK: 13, BACK: 461, ESC: 27,
    RED: 403, GREEN: 404, YELLOW: 405, BLUE: 406, PLAY: 415, PAUSE: 19, STOP: 413, PLAYPAUSE: 10252 };
  var lastBack = 0;

  document.addEventListener('keydown', function (e) {
    var k = e.keyCode;
    if (screenOff) { e.preventDefault(); screenOnNow(); return; }

    // Beim Tippen (Suchfeld, Suchkacheln) gehören die Tasten der Bildschirmtastatur
    if (document.activeElement && document.activeElement.tagName === 'INPUT') {
      if (k === KEY.BACK || k === KEY.ESC) { e.preventDefault(); document.activeElement.blur(); }
      return;
    }

    if (moveState) {
      e.preventDefault();
      if (k === KEY.LEFT) moveBy(-1);
      else if (k === KEY.RIGHT) moveBy(1);
      else if (k === KEY.UP) moveBy(-MENU_COLUMNS);
      else if (k === KEY.DOWN) moveBy(MENU_COLUMNS);
      else if (k === KEY.OK || k === KEY.BACK || k === KEY.ESC || k === KEY.GREEN || k === 172) endMove();
      return;
    }

    var handled = true;
    switch (k) {
      case KEY.LEFT: move('left'); break;
      case KEY.RIGHT: move('right'); break;
      case KEY.UP: move('up'); break;
      case KEY.DOWN: move('down'); break;
      case KEY.OK: if (focused) focused.click(); break;
      case KEY.RED: case 166: screenOffNow(); break;
      case KEY.GREEN: case 172: openMenu(); break;
      case KEY.YELLOW: case 170: if (!menuOpen) runKeyAction(keymap.yellow); break;
      case KEY.BLUE: case 191: if (!menuOpen) runKeyAction(keymap.blue); break;
      case KEY.PLAY: case KEY.PAUSE: case KEY.PLAYPAUSE: togglePause(); break;
      case KEY.STOP: case 48: stop(); break;
      case KEY.BACK: case KEY.ESC:
        if (menuOpen) { closeMenu(); break; }
        if (!back()) {
          var now = Date.now();
          if (now - lastBack < 2000) { share(false); setTimeout(function () { window.close(); }, 250); }
          else { lastBack = now; toast('Nochmal Zurück zum Beenden'); }
        }
        break;
      default:
        if (k >= 49 && k <= 57) {
          var s = favs[k - 49];
          if (s) play(s);
          else toast('Taste ' + (k - 48) + ' ist noch frei – Sender markieren und ' + favKeyName() + ' drücken');
        } else {
          handled = false;
        }
    }
    if (handled) e.preventDefault();
  });

  // Magic Remote: Zeiger auf ein Element = Fokus
  document.addEventListener('mouseover', function (e) {
    var t = e.target;
    while (t && t !== document.body) {
      if (t.classList && t.classList.contains('f')) { setFocus(t); return; }
      t = t.parentNode;
    }
  });

  // ------------------------------------------------------------ Start
  updateHint();
  show(renderHome);
  if (lastStation) play(lastStation);
})();
