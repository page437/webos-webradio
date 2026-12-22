/* Webradio für LG webOS – Sender aus radio-browser.info
 * Tasten: Pfeile/OK, Zurück, 1–9 Favoriten, 0 Stopp, Gelb Favorit an/aus,
 *         Rot Bildschirm aus, Play/Pause/Stop.
 */
(function () {
  'use strict';

  // ------------------------------------------------------------ Daten
  var SERVERS = [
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
    { name: 'Party', color: '#b7950b', tags: ['party', 'partyhits', 'party music'] },
    { name: 'Silvester', color: '#4a235a', tags: ['silvester', 'new year', 'newyear', 'neujahr', 'nye', "new year's eve"],
      names: ['silvester', 'new year'] },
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

  // Suchkacheln unter dem Suchfeld (im Menü auf Grün änderbar)
  var DEFAULT_CHIPS = ['Weihnachten', 'Silvester', 'SWR', 'RPR1', 'Antenne', 'Radio Bob', '80er', 'Schlager', 'Karneval'];
  var MAX_CHIPS = 24;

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
  var chips = sanitizeChips(load('chips', DEFAULT_CHIPS));
  var keymap = sanitizeKeymap(load('keymap', DEFAULT_KEYMAP));

  function sanitizeChips(list) {
    if (!Array.isArray(list)) return DEFAULT_CHIPS.slice();
    var out = [];
    list.forEach(function (c) {
      c = typeof c === 'string' ? c.trim() : '';
      if (c && out.indexOf(c) < 0 && out.length < MAX_CHIPS) out.push(c);
    });
    return out;
  }
  function sanitizeKeymap(m) {
    var out = {};
    Object.keys(DEFAULT_KEYMAP).forEach(function (k) {
      out[k] = m && ACTIONS[m[k]] ? m[k] : DEFAULT_KEYMAP[k];
    });
    return out;
  }

  // ------------------------------------------------------------ API
  var serverIdx = 0;
  function api(path) {
    var tries = 0;
    function attempt() {
      var base = SERVERS[serverIdx % SERVERS.length];
      return fetchTimeout(base + path, 8000).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).catch(function (err) {
        tries++;
        serverIdx++;
        if (tries < SERVERS.length) return attempt();
        throw err;
      });
    }
    return attempt();
  }
  function fetchTimeout(url, ms) {
    return new Promise(function (resolve, reject) {
      var t = setTimeout(function () { reject(new Error('timeout')); }, ms);
      fetch(url).then(function (r) { clearTimeout(t); resolve(r); }, function (e) { clearTimeout(t); reject(e); });
    });
  }
  var BASE_PARAMS = '&hidebroken=true&order=clickcount&reverse=true&limit=60';
  function searchBy(field, value) {
    return api('/json/stations/search?' + field + '=' + encodeURIComponent(value) + BASE_PARAMS)
      .catch(function () { return []; });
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

    v.appendChild(el('h2', null, 'Genres'));
    var tiles = el('div', 'tiles');
    var search = el('div', 'tile f', '🔍 Suche');
    search.style.background = '#1b4f72';
    search.onclick = function () { show(renderSearch); };
    tiles.appendChild(search);
    GENRES.forEach(function (g) {
      var t = el('div', 'tile f', g.name);
      t.style.background = g.color;
      t.onclick = function () { openList(g.name, function () { return stationsForGenre(g); }); };
      tiles.appendChild(t);
    });
    v.appendChild(tiles);

    v.appendChild(el('h2', null, 'Meine Kacheln'));
    var own = el('div', 'tiles');
    chips.forEach(function (c) {
      var t = el('div', 'tile own f', c);
      t.onclick = function () { openList('„' + c + '“', function () { return stationsForQuery(c); }); };
      own.appendChild(t);
    });
    var add = el('div', 'tile own empty f', chips.length ? '＋ Kacheln bearbeiten (Grün)' : 'Noch keine eigenen Kacheln – Grün drücken');
    add.onclick = openMenu;
    own.appendChild(add);
    v.appendChild(own);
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
    if (!list.length) { box.appendChild(el('div', 'msg', 'Keine Sender gefunden.')); return; }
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
    var chipRow = el('div', 'chips');
    chips.forEach(function (c) {
      var ch = el('div', 'chip f', c);
      ch.onclick = function () { input.value = c; runSearch(c); };
      chipRow.appendChild(ch);
    });
    if (!chips.length) chipRow.appendChild(el('div', 'msg', 'Keine eigenen Kacheln – im Menü (Grün) anlegen'));
    v.appendChild(chipRow);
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
    take.textContent = hasChip(lastQuery) ? '✓ Ist eine Kachel' : '＋ Als Kachel übernehmen';
  }
  function hasChip(q) {
    var lq = q.trim().toLowerCase();
    return chips.some(function (c) { return c.toLowerCase() === lq; });
  }
  function addChip(q) {
    q = (q || '').trim();
    if (!q) return;
    if (hasChip(q)) { toast('„' + q + '“ ist schon eine Kachel'); return; }
    if (chips.length >= MAX_CHIPS) { toast('Höchstens ' + MAX_CHIPS + ' Kacheln – im Menü (Grün) eine löschen'); return; }
    chips = sanitizeChips(chips.concat([q]));
    save('chips', chips);
    toast('„' + q + '“ liegt jetzt als Kachel auf der Startseite');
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
    $('player').classList.remove('hidden');
    $('np-name').textContent = s.name.trim();
    $('np-info').textContent = shortInfo(s);
    setLogo($('np-logo'), s);
    setState('Lädt …');
    // Klick an die Datenbank melden (hält die Beliebtheit aktuell)
    if (s.stationuuid) api('/json/url/' + s.stationuuid).catch(function () {});
  }
  function togglePause() {
    if (!current) { if (lastStation) play(lastStation); return; }
    if (audio.paused) { audio.play().catch(function () {}); } else { audio.pause(); }
  }
  function stop() {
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

    v.appendChild(el('h2', 'sub', 'Meine Kacheln (Startseite und Suche) – OK zum Bearbeiten, leer lassen zum Löschen'));
    var box = el('div', 'chipedit');
    v.appendChild(box);
    function redraw(focusIndex) {
      box.innerHTML = '';
      chips.forEach(function (c, i) {
        var input = chipInput(c, function (value) {
          value = value.trim();
          var next = chips.slice();
          if (value) next[i] = value; else next.splice(i, 1);
          chips = sanitizeChips(next);
          save('chips', chips);
          redraw(Math.min(i, chips.length));
        });
        box.appendChild(input);
      });
      if (chips.length < MAX_CHIPS) {
        var add = chipInput('', function (value) {
          value = value.trim();
          if (!value) return;
          chips = sanitizeChips(chips.concat([value]));
          save('chips', chips);
          redraw(chips.length);
        });
        add.placeholder = '+ neue Kachel';
        add.classList.add('add');
        box.appendChild(add);
      }
      var reset = el('div', 'chip f reset', 'Standard wiederherstellen');
      reset.onclick = function () {
        chips = DEFAULT_CHIPS.slice();
        save('chips', chips);
        toast('Kacheln zurückgesetzt');
        redraw(0);
      };
      box.appendChild(reset);
      if (focusIndex !== undefined) setFocus(box.querySelectorAll('.f')[focusIndex]);
    }
    redraw();
    setFocus(focusables()[0]);
  }

  /**
   * Eingabefeld für eine Suchkachel: OK öffnet die Bildschirmtastatur. Übernommen
   * wird beim Verlassen des Feldes (Enter, Zurück oder Fertig auf der Tastatur).
   */
  function chipInput(value, onCommit) {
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
          if (now - lastBack < 2000) { window.close(); }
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
