const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
function design(id, ut, ark) {
  const s = k.lag(['nivaa', 'erfaren'], ['ui.utskrift', ut]), m = k.MALER[id];
  k.flett(s.base, m.base); if (m.details) k.flett(s.details, m.details);
  if (ark) s.ui.plotterArk = ark;
  const marg = ut === 'kutter' ? 6.5 : 10;
  return { s, marg, g: k.byggTegning(s, k.bygg(s).deler, { papir: k.arkFlate(k.valgtArk(s), marg) }) };
}
const areal = (p) => Math.abs(p.reduce((a, q, i) => { const r = p[(i + 1) % p.length]; return a + q[0] * r[1] - q[1] * r[0]; }, 0)) / 2;

test('ingen del ligger over to ark til vinylkutter og penplotter, i noen mal', () => {
  for (const id of Object.keys(k.MALER)) for (const [ut, ark] of [['kutter'], ['plotter', 'a4'], ['plotter', 'a3'], ['plotter', 'a2']]) {
    const { g } = design(id, ut, ark), P = g.papir;
    for (const d of g.deler) {
      const x = d.pos.x, y = d.pos.y + g.tittelHoyde;
      assert.ok(Math.floor((x + 0.001) / P.w) === Math.floor((x + d.b.w - 0.001) / P.w) && Math.floor((y + 0.001) / P.h) === Math.floor((y + d.b.h - 0.001) / P.h), `${id} ${ut} ${ark || ''} ${d.id}`);
    }
  }
});
test('komebukuroen på vinylkutter får bunnen hel på ett ark, fortsatt på to ark', () => {
  const { g } = design('komebukuro', 'kutter'); assert.equal(g.delt.length, 0); assert.equal(g.fliser.length, 2);
});
test('en del som er større enn arket, deles i biter med lapp, limelinje og passmerker som møtes', () => {
  const { s, g, marg } = design('veske', 'kutter'), hel = k.bygg(s).deler[0], biter = g.deler.filter((d) => d.bitNr);
  assert.equal(g.delt.length, 1); assert.ok(biter.length > 1 && biter.every((b) => b.bitAv === biter.length));
  /* bitene dekker hele delen: arealet er delen pluss lappene */
  const sum = biter.reduce((a, b) => a + areal(b.poly), 0); assert.ok(sum > areal(hel.poly) && sum < areal(hel.poly) * 1.15);
  const lim = g.lagLinjer['layer-join']; assert.ok(lim.some((l) => !l.hel) && lim.some((l) => l.hel));
  /* passmerkene: like mange på lappen som på kanten som legges oppå */
  const store = lim.filter((l) => l.hel && l.p.length === 2).map((l) => Math.round(k.lengde(l.p[0], l.p[1])));
  assert.equal(store.filter((v) => v === 10).length, store.filter((v) => v === 5).length);
  /* til kutteren er limelinjene med i sitt eget lag, og klippelinjen er lukkede former */
  const f = k.flisTegning(g, g.papir && k.valgtArk(s), g.fliser[0], marg, true);
  assert.ok(f.lagLinjer['layer-join'].length && f.lagLinjer['layer-cut'].every((l) => l.lukket));
  assert.equal(f.lagLinjer['layer-seam'].length, 0);
  assert.match(k.limRaad(s), /Velg penn/);
});
test('til printer pakkes arkene som før', () => {
  const s = k.standardState(), g = k.byggTegning(s, k.bygg(s).deler, { papir: k.arkFlate('A4') });
  assert.equal(g.delt.length, 0); assert.equal(g.deler.length, k.bygg(s).deler.length);
});
