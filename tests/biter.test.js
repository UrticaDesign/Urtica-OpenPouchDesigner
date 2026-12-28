const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const nær = (a, b, hva, slakk = 0.1) => assert.ok(Math.abs(a - b) <= slakk, `${hva}: ${a}, ventet ${b}`);
const delt = (kol, rad, ...e) => k.lag(['details.biter.type', 'antall'], ['details.biter.kolonner', kol], ['details.biter.rader', rad], ...e);
const areal = (p) => k.polyAreal(p);

test('biter: søm mot søm fyller bitene hele delen, på alle maler', () => {
  for (const id of Object.keys(k.MALER)) {
    const s = k.brukMal(k.standardState(), id);
    k.settSti(s, 'details.dekor.linjer', 'ingen'); k.settSti(s, 'details.biter.type', 'antall'); k.settSti(s, 'details.biter.kolonner', 3); k.settSti(s, 'details.biter.rader', 2);
    const m = k.bygg(s);
    for (const d of m.deler.filter((x) => x.delt)) {
      const sum = d.biter.reduce((n, b) => n + areal(b.soem) * b.antall / d.antall.ytter, 0);
      nær(sum / areal(d.poly), 1, id + ' ' + d.navn, 0.005);
    }
  }
});
test('biter: et rektangel 140 × 260 i 2 × 2 gir 76 × 136 med 6 mm sømrom', () => {
  const s = delt(2, 2, ['base.type', 'klaff'], ['base.klaff.form', 'rett']), d = k.bygg(s).deler[0];
  assert.equal(d.biter.reduce((n, b) => n + b.antall, 0), 4);
  d.biter.forEach((b) => { nær(b.maal[0], 76, 'bredde'); nær(b.maal[1], 136, 'høyde'); });
});
test('biter etter stoffrest: ingen bit er større enn resten', () => {
  for (const rest of [60, 90, 120, 200]) {
    const s = k.lag(['details.biter.type', 'rest'], ['details.biter.maksBredde', rest], ['details.biter.maksHoyde', rest]);
    k.bygg(s).deler.forEach((d) => (d.biter || []).forEach((b) => assert.ok(b.maal[0] <= rest + 0.1 && b.maal[1] <= rest + 0.1, `${rest}: ${b.maal}`)));
  }
});
test('biter: innbuktet form deles i flere stykker', () => {
  const u = [[0, 0], [30, 0], [30, 20], [20, 20], [20, 10], [10, 10], [10, 20], [0, 20]];
  const biter = k.klippPoly(u, 1, 15, 1);
  assert.equal(biter.length, 2); biter.forEach((b) => nær(areal(b), 50, 'areal'));
  nær(k.klippPoly(u, 1, 15, -1).reduce((n, b) => n + areal(b), 0), 400, 'resten');
});
test('biter: stofflisten viser bitene i stedet for hele ytterstoffet', () => {
  const s = delt(2, 1), l = k.stoffliste(s, k.bygg(s));
  assert.ok(!l.some((r) => r.stoff === 'Ytterstoff')); assert.ok(l.some((r) => /^Bit/.test(r.stoff))); assert.ok(l.some((r) => r.stoff === 'Fôr'));
});
test('biter: quilting før klipping gir biter til det grovklippede målet', () => {
  const s = delt(2, 1, ['details.dekor.linjer', 'ruter']);
  const uten = k.bygg(delt(2, 1)).deler[0].biter[0].maal[1], m = k.bygg(s).deler[0];
  assert.ok(m.biter[0].maal[1] > uten);
});
test('biter: forskjøvet oppsett fyller delen, og med tre stoffer ligger like stoffer aldri kant i kant', () => {
  for (const [oppsett, stoffer] of [['ruter', 2], ['ruter', 3], ['forskjoevet', 3], ['forskjoevet', 4]]) for (const kol of [2, 3, 5]) {
    const s = delt(kol, 4, ['details.biter.oppsett', oppsett], ['details.biter.stoffer', stoffer]), d = k.bygg(s).deler[0], g = k.biteRutenett(s, d);
    nær(d.biter.reduce((n, b) => n + areal(b.soem) * b.antall, 0) / areal(d.poly), 1, oppsett + kol, 0.005);
    const stoff = {}; d.biter.forEach((b) => b.navn.replace(/^Bit(er)? /, '').split(', ').filter((n) => /^[A-Z]\d/.test(n)).forEach((n) => { stoff[n] = /stoff (\d)/.exec(b.navn)[1]; }));
    const rute = g.rader.flatMap((r, j) => [...r.x, 1e4].map((x, i) => ({ n: String.fromCharCode(65 + j) + (i + 1), j, a: i ? r.x[i - 1] : -1e4, b: x })));
    for (const p of rute) for (const q of rute) if ((q.j === p.j && q.a === p.b) || (q.j === p.j + 1 && Math.min(p.b, q.b) - Math.max(p.a, q.a) > 0.01)) assert.notEqual(stoff[p.n], stoff[q.n], [oppsett, stoffer, p.n, q.n].join());
  }
});
test('biter: sashiko over skjøtene holder seg innenfor stripen', () => {
  const s = delt(2, 3, ['nivaa', 'erfaren'], ['base.type', 'snorepose'], ['base.bredde', 200], ['base.hoyde', 260], ['details.sashiko.motiv', 'shippo'], ['details.sashiko.skjoet', true], ['details.sashiko.skjoetbredde', 30]), d = k.bygg(s).deler[0];
  assert.ok(d.sashiko.length > 5); const l = k.biteRutenett(s, d).skjoeter, uten = k.bygg(k.lag(['nivaa', 'erfaren'], ['base.type', 'snorepose'], ['base.bredde', 200], ['base.hoyde', 260], ['details.sashiko.motiv', 'shippo'])).deler[0];
  const sum = (l) => l.reduce((n, q) => n + k.linjeLengde(q), 0); assert.ok(sum(d.sashiko) < 0.7 * sum(uten.sashiko));
  d.sashiko.flat().forEach((p) => assert.ok(l.some((a) => (Math.abs(p[0] - a[0][0]) < 15.1 && a[0][0] === a[1][0]) || (Math.abs(p[1] - a[0][1]) < 15.1 && a[0][1] === a[1][1])), p.join()));
});
