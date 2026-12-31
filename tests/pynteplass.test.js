const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const smaa = Object.keys(k.standardState().base.smaa).filter((x) => x !== 'slag');
const modeller = Object.keys(k.BASENAVN).filter((t) => t !== 'smaa').map((t) => [['base.type', t]]).concat(smaa.map((x) => [['base.type', 'smaa'], ['base.smaa.slag', x]]));
const lag = (m, ...e) => k.lag(['nivaa', 'erfaren'], ...m, ...e), navn = (m) => m.map((x) => x[1]).join(' '), finn = (s, n = 'plass') => k.bygg(s).deler.flatMap((d) => d.symboler.filter((y) => y.plass === n).map((y) => ({ y, d })));
/* origami er brettet på skrå, og spiralen er en smal strimmel, så de har ingen hel side */
const UTEN = ['origami', 'spiral'];

test('plass til pynt: på alle sidene modellen har, innenfor sømmen og unna lukking og lommer', () => {
  for (const m of modeller) {
    const l = k.flaterPaa(lag(m)); if (UTEN.includes(m.at(-1)[1])) { assert.equal(l.length, 0, navn(m)); continue; }
    assert.ok(l.length, navn(m));
    for (const flate of l) for (const form of ['rekt', 'rund']) {
      const s = lag(m, ['details.plass.til', 'merke'], ['details.plass.flate', flate], ['details.plass.form', form], ['details.plass.bredde', 20], ['details.plass.hoyde', 15]), f = finn(s), hva = navn(m) + ' ' + flate;
      assert.equal(f.length, 1, hva + k.bygg(s).varsler); const { y, d } = f[0]; assert.equal(y.flate, flate);
      for (const p of y.poly) assert.ok(k.innenforPoly(d.soemPoly, p[0], p[1]), hva);
      for (const q of d.symboler) if (['knapp', 'knapphull', 'hull'].includes(q.type)) assert.ok(Math.abs(q.p[0] - y.p[0]) > 10 || Math.abs(q.p[1] - y.p[1]) > 7.5, hva);
    }
  }
});
test('plass til pynt: står i veiledningen, i 3D og på mønsteret, og kan dras', () => {
  for (const til of Object.keys(k.PLASSTIL).slice(1)) { const s = lag([['base.type', 'konvolutt']], ['details.plass.til', til], ['details.plass.bredde', 25], ['details.plass.hoyde', 20]); assert.ok(k.plassSteg(s).length === 2); assert.ok(k.syrekkefolge(s).some((x) => /ruten/.test(x))); }
  const uten = lag([['base.type', 'klaff']]), med = lag([['base.type', 'klaff']], ['details.plass.til', 'htv'], ['details.plass.flate', 'bakside']);
  assert.ok(k.figur3D(med, 0).linjer.length > k.figur3D(uten, 0).linjer.length);
  const g = k.grepPunkter(med).find((x) => x.id === 'Pplass'), q = JSON.parse(JSON.stringify(med)); assert.ok(g); assert.ok(k.draGrep(q, g, med, [10, 5])); const a = finn(med)[0].y.p, b = finn(q)[0].y.p; assert.ok(Math.abs(b[0] - a[0] - 10) < 1 && Math.abs(b[1] - a[1] - 5) < 1);
});
test('plass til pynt: to plasser på samme side dekker ikke hverandre, og for stor plass gir beskjed', () => {
  const s = lag([['base.type', 'klaff'], ['base.bredde', 200], ['base.hoyde', 150]], ['details.plass.til', 'merke'], ['details.plass.flate', 'bakside'], ['details.plass2.til', 'broderi'], ['details.plass2.flate', 'bakside']), a = finn(s)[0].y, b = finn(s, 'plass2')[0].y;
  assert.ok(Math.abs(a.p[0] - b.p[0]) >= 60 || Math.abs(a.p[1] - b.p[1]) >= 40);
  const stor = lag([['base.type', 'klaff']], ['details.plass.til', 'merke'], ['details.plass.bredde', 250]); assert.match(k.bygg(stor).varsler.join(), /ikke plass til pynten/); assert.equal(k.FORLITEN.test(k.bygg(stor).varsler[0]), true);
  assert.equal(finn(k.utenPynt(s)).length, 0);
});
test('broderimotivet får plass på en side som finnes, på alle modeller med en hel side', () => {
  for (const m of modeller) if (!UTEN.includes(m.at(-1)[1])) for (const flate of k.flaterPaa(lag(m))) { const s = lag(m, ['details.motiv.type', 'hjerte'], ['details.motiv.stoerrelse', 15], ['details.motiv.flate', flate]); assert.ok(k.bygg(s).deler.some((d) => d.motiv.length), navn(m) + ' ' + flate); }
});
test('plassen starter der den får plass, på alle modeller i avdelingene', () => {
  const f = k.FELT.find((x) => x.sti === 'details.plass.til');
  for (const m of ['klaff', 'konvolutt', 'glidelaas', 'snorepose', 'kryss', 'rund', 'kort', 'boks', 'kome', 'boeyle']) {
    const s = k.lag(['nivaa', 'erfaren'], ['base.type', m]); s.details.plass.til = 'merke'; f.etter(s);
    assert.ok(k.bygg(s).deler.some((d) => d.symboler.some((y) => y.plass === 'plass')), m);
  }
});
