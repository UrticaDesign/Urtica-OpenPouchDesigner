'use strict';
/* Åtte feil funnet i en egen kontroll av utregningene i v0.14.0. Én test for hver. */
const test = require('node:test'), assert = require('node:assert'), k = require('./kjerne.js');
const erfaren = (...p) => k.lag(['nivaa', 'erfaren'], ...p);
const kryss = p => {
  const o = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]), n = p.length; let ut = 0;
  for (let i = 0; i < n; i++) for (let j = i + 2; j < n; j++) {
    if (i === 0 && j === n - 1) continue;
    const a = p[i], b = p[(i + 1) % n], c = p[j], d = p[(j + 1) % n];
    if (o(a, b, c) * o(a, b, d) < -1e-9 && o(c, d, a) * o(c, d, b) < -1e-9) ut++;
  }
  return ut;
};

test('sidestykker som er lavere foran, klippes speilvendt', () => {
  for (const vinger of ['paasatt', 'trekkspill']) for (const prosent of [70, 100]) {
    const s = erfaren(['base.dybde', 30], ['base.klaff.vinger', vinger], ['base.klaff.forsideProsent', prosent]), d = k.bygg(s).deler.find(x => x.id === 'side');
    assert.strictEqual(/halvparten speilvendt/.test(d.klippTillegg), prosent < 100, vinger + prosent);
    assert.strictEqual(/speilbilder/.test(k.syrekkefolge(s).join(' ')), prosent < 100);
  }
});
test('hver snor er lengre enn veien rundt posen', () => {
  for (const bredde of [150, 400]) for (const snorer of [1, 2]) {
    const i = k.bygg(erfaren(['base.type', 'snorepose'], ['base.bredde', bredde], ['base.snorepose.snorer', snorer])).info.find(x => /^Snor/.test(x[0]));
    assert.strictEqual(i[1][0], 2 * bredde + 300);
  }
});
test('borrelåsen på klaffen treffer motstykket', () => {
  for (const type of ['borrelaas', 'trykknapp', 'knapp']) {
    const s = erfaren(['details.lukning.type', type]), m = k.klaffMaal(s), d = k.bygg(s).deler[0], y = d.symboler.filter(x => type === 'borrelaas' ? x.type === 'felt' : x.type === 'knapp' || x.type === 'knapphull').map(x => x.p[1] + d.start[1]);
    assert.strictEqual(y.length, 2);
    /* avstanden fra toppen av lommeboken, på klaffen og på forsiden; knapphullet er tegnet fra den ene enden */
    const avvik = Math.abs((m.K - y[0]) - (m.yE - y[1]));
    assert.ok(avvik < (type === 'knapp' ? 12 : 0.01), type + ' ' + avvik);
  }
});
test('bøyle som er høyere enn lommeboken, gir et helt mønster og beskjed', () => {
  for (const ut of [0, 15]) for (const hoyde of [60, 90]) {
    const s = erfaren(['base.type', 'boeyle'], ['base.hoyde', hoyde], ['base.boeyle.bein', 95], ['base.boeyle.ut', ut]), m = k.bygg(s), p = m.deler[0];
    assert.ok(p.poly.every(q => isFinite(q[0] + q[1])) && !kryss(p.poly) && !kryss(p.soemPoly));
    assert.ok(m.varsler.some(v => /for høy til lommeboken/.test(v)) && !m.varsler.some(v => /ikke like lange/.test(v)), m.varsler.join());
    assert.ok(k.boeyleMaal(s).H - k.boeyleMaal(s).y >= 40);
  }
});
test('bøyle med bredde nær hengselet beholder hjørnet', () => {
  for (let bredde = 110; bredde <= 122; bredde += 0.25) {
    const p = k.bygg(erfaren(['base.type', 'boeyle'], ['base.bredde', bredde], ['base.hoyde', 198], ['base.boeyle.bredde', 94], ['base.boeyle.bein', 20], ['base.boeyle.hjorne', 6], ['base.boeyle.ut', 12], ['base.boeyle.bunn', 114])).deler[0];
    assert.ok(p.b.w < bredde + 30 && !kryss(p.poly) && !kryss(p.soemPoly), bredde + ': ' + p.b.w);
  }
});
test('lomme på fôret: teksten sier hvilken vei merket overføres', () => {
  const s = erfaren(['details.lomme.type', 'innerlomme'], ['details.lomme.side', 20]);
  assert.match(k.syrekkefolge(s).join(' '), /vrangen av fôret/);
  s.details.lomme.type = 'ingen';
  assert.doesNotMatch(k.syrekkefolge(s).join(' '), /Merket for lommen/);
});
test('brettet lomme på avrundet klaff: klippelinjen krysser ikke seg selv', () => {
  for (const sted of ['lomme', 'utelomme']) for (const hoyde of [30, 40, 50]) {
    k.bygg(erfaren(['details.' + sted + '.type', 'brettet'], ['details.' + sted + '.flate', 'klaff'], ['details.' + sted + '.hoyde', hoyde])).deler.forEach(d => assert.strictEqual(kryss(d.poly), 0, sted + hoyde + d.id));
  }
});
test('ferdig mål med firkanter oppgis likt på glidelås og snorepose', () => {
  const g = k.bygg(erfaren(['base.type', 'glidelaas'], ['base.glidelaas.plass', 'kant'], ['base.glidelaas.form', 'innsydd'], ['base.glidelaas.firkant', 20])).info;
  const p = k.bygg(erfaren(['base.type', 'snorepose'], ['base.bredde', 300], ['base.hoyde', 300], ['base.snorepose.bunn', 'firkant'], ['base.snorepose.firkant', 25])).info;
  const finn = (l, n) => Array.from(l.find(x => x[0] === n)[1]);
  assert.deepStrictEqual([finn(g, 'Ferdig mål')[0], finn(g, 'Bunnen')], [120, [80, 40]]);
  assert.deepStrictEqual([finn(p, 'Ferdig mål')[0], finn(p, 'Bunnen')], [300, [250, 50]]);
});
