const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const naer = (a, b, m) => assert.ok(Math.abs(a - b) < 0.6, (m || '') + ' ' + a + ' ≠ ' + b);
test('fjærbøyle: posen er like bred som bøylen, og kanalen er 6 mm høyere enn metallet', () => {
  const s = k.lag(['nivaa', 'erfaren'], ['base.type', 'snorepose'], ['base.bredde', 130], ['base.hoyde', 150], ['base.snorepose.loep', 'fjaer'], ['base.snorepose.fjaer', 13]), m = k.bygg(s), kan = m.deler.find((d) => d.id === 'kanal');
  assert.equal(m.varsler.length, 0); assert.equal(kan.antall.ytter, 2); naer(kan.soem.w, 130); naer(kan.soem.h, 2 * 19); naer(m.deler[0].soem.h, 300);
  const info = JSON.stringify(m.info); assert.match(info, /Fjærbøyle, lengde og høyde",\[130,13\]/); assert.doesNotMatch(info, /Snor/);
  const steg = k.syrekkefolge(s).join(' '); assert.match(steg, /Ta ut stiften/); assert.doesNotMatch(steg, /snor/i);
  for (const a of [0, 0.5, 1]) for (const f of k.figur3D(s, a).flater) for (const p of f.p) for (const v of p) assert.ok(Number.isFinite(v));
  assert.ok(k.forNybegynner(s).some((x) => x[0] === 'base.snorepose.loep'));
});
test('matchende sett: målene følger størrelsen, og sømrom, lukking og mønster er like', () => {
  for (const type of k.SETTBASER) for (const trinn of [10, 25, 50]) {
    const s = k.lag(['nivaa', 'erfaren'], ['base.type', type], ['base.bredde', 180], ['base.hoyde', 150]); s.ui.settTrinn = trinn; s.designNavn = 'Prøve'; k.standardBunn(s);
    const foer = JSON.stringify(s), l = k.settListe(s); assert.equal(JSON.stringify(s), foer); assert.equal(l.length, trinn === 50 ? 4 : 5, type);
    for (const r of l) {
      const f = 1 + r.nr * trinn / 100, navn = type + r.nr; assert.ok(Math.abs(r.state.base.bredde - 180 * f) <= 2.5 || r.state.base.bredde % 5 === 0, navn);
      assert.equal(r.state.base.soemrom, s.base.soemrom); assert.equal(JSON.stringify(r.state.details.lukning), JSON.stringify(s.details.lukning)); assert.equal(JSON.stringify(r.state.details.sashiko), JSON.stringify(s.details.sashiko));
      assert.equal(r.state.designNavn, r.nr ? 'Prøve ' + r.navn.toLowerCase() : 'Prøve');
      const igjen = k.rensState(JSON.parse(JSON.stringify(r.state))); assert.equal(JSON.stringify(igjen.base), JSON.stringify(r.state.base), navn);
      for (const p of k.bygg(r.state).par) if (!r.varsler.length) naer(p.a, p.b, navn);
    }
    if (trinn === 25) assert.ok(l.filter((r) => r.nr >= -1).every((r) => !r.varsler.length), type + JSON.stringify(l.map((r) => r.varsler)));
  }
  assert.equal(k.settListe(k.lag(['base.type', 'rull'])).length, 0);
});
