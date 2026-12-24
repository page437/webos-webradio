// Runs the clock in Chromium at pretended times; the network is blocked, no station plays.
//   NODE_PATH=<node_modules with playwright> CHROME=<chromium> node test/clock.js [dir for pictures]
const { chromium } = require('playwright');
const path = require('path');
const out = process.argv[2], wait = (ms) => new Promise((r) => setTimeout(r, ms));
let bad = 0;
const ok = (what, good, seen) => { if (!good) bad++; console.log((good ? 'ok      ' : 'FALSCH  ') + what + (good ? '' : ' ' + JSON.stringify(seen))); };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME });
  const open = async (start) => {
    const c = await b.newContext({ viewport: { width: 1920, height: 1080 }, timezoneId: 'Europe/Berlin', locale: 'de-DE' });
    const p = await c.newPage();
    p.on('pageerror', (e) => ok('Browserfehler ' + e.message, false));
    await p.route(/^https?:/, (r) => r.abort());
    await p.addInitScript((start) => {
      const Real = Date, shift = new Real(start).getTime() - Real.now();
      window.Date = class extends Real { constructor(...a) { if (a.length) super(...a); else super(Real.now() + shift); } static now() { return Real.now() + shift; } };
    }, start);
    await p.goto('file://' + path.join(__dirname, '../app/index.html'));
    return p;
  };
  const see = (p) => p.evaluate(() => {
    const t = (s) => document.querySelector(s).textContent, big = document.getElementById('bigclock');
    return { small: t('#clock .time'), date: t('#clock .date'), mode: big.className, big: t('#bigclock .time'), top: t('#bigclock .top'), shown: getComputedStyle(big).visibility };
  });
  const shot = (p, name) => out && p.screenshot({ path: path.join(out, name + '.png') });
  await Promise.all([
    (async () => {
      const p = await open('2026-12-24T17:05:07.200'); await wait(300); let v = await see(p);
      ok('Uhrzeit mit Sekunden', /^17:05:0[78]$/.test(v.small), v); ok('Datum', v.date === 'Donnerstag, 24. Dezember 2026', v); ok('sonst nicht groß', v.shown === 'hidden', v);
      await wait(2000); const w = await see(p); ok('Sekunden laufen', w.small > v.small, [v, w]);
      const gap = await p.evaluate(() => { const r = (e) => { const x = document.createRange(); x.selectNodeContents(e); return x.getBoundingClientRect(); }; const c = r(document.querySelector('#clock .date')); return [c.left - r(document.querySelector('h1')).right, document.querySelector('#hint').getBoundingClientRect().left - c.right]; });
      ok('Uhr berührt weder Titel noch Tastenhilfe', gap.every((g) => g > 20), gap); await shot(p, 'uhr-klein');
    })(),
    (async () => {
      const p = await open('2026-12-24T17:59:58.500'); await wait(300); ok('vor der vollen Stunde klein', (await see(p)).shown === 'hidden');
      await wait(3500); let v = await see(p); ok('zur vollen Stunde groß', v.mode === 'on hour' && v.shown === 'visible' && /^18:00:0/.test(v.big), v); await shot(p, 'uhr-gross');
      await wait(8000); v = await see(p); ok('danach wieder klein', v.mode === '' && v.shown === 'hidden' && /^18:00:/.test(v.small), v);
    })(),
    (async () => {
      const p = await open('2026-12-31T23:59:48.500'); await wait(300); ok('Silvester 23:59:48 noch klein', (await see(p)).shown === 'hidden');
      await wait(5000); let v = await see(p); ok('Countdown', /^on count beat/.test(v.mode) && +v.big === 60 - +v.small.slice(-2), v); await shot(p, 'silvester-countdown');
      await wait(8500); v = await see(p); ok('Neujahr', v.mode === 'on newyear' && /^00:00:0/.test(v.big) && v.top === 'Frohes neues Jahr 2027!' && v.date === 'Freitag, 1. Januar 2027', v); await shot(p, 'silvester-neujahr');
      await wait(31000); v = await see(p); ok('Neujahr danach wieder klein', v.shown === 'hidden', v);
    })(),
  ]);
  await b.close(); console.log(bad ? bad + ' FALSCH' : 'alles ok'); process.exit(bad ? 1 : 0);
})();
