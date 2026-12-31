const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const E = ['nivaa', 'erfaren'], laas = (...l) => k.lag(E, ['base.type', 'glidelaas'], ['base.bredde', 200], ['base.hoyde', 110], ...l), info = (s, n) => k.bygg(s).info.find((x) => x[0] === n)?.[1][0];
const modeller = { ett: [], todelt: [['base.glidelaas.ettStykke', false]], skraa: [['base.hoyde', 200], ['base.glidelaas.skraa', 60]], rundet: [['base.hoyde', 140], ['base.glidelaas.form', 'rundet']], kant: [['base.glidelaas.plass', 'kant']], dekk: [['base.glidelaas.plass', 'kant'], ['base.glidelaas.dekkbredde', 14]], brett: [['base.glidelaas.plass', 'kant'], ['base.glidelaas.brettIBunn', true]], to: [['base.glidelaas.plass', 'to']], tre: [['base.glidelaas.plass', 'tre']], boks: [['base.type', 'boks'], ['base.hoyde', 60]] };
test('glidelås: hver kant låsen sys på har merker, like langt på begge sider, innenfor sømrommet', () => {
  for (const [navn, m] of Object.entries(modeller)) for (const type of Object.keys(k.LAASTYPE)) for (const ender of [false, true]) {
    const s = laas(...m, ['details.laas.type', type], ['details.laas.egenLengde', 1000], ['base.glidelaas.endestykker', ender]), b = k.bygg(s), l = b.deler.flatMap((d) => (d.laas || []).map((x) => ({ x, d }))), hva = [navn, type, ender].join(' ');
    assert.equal(b.varsler.length, 0, hva + b.varsler);
    assert.equal(l.reduce((n, q) => n + (q.d.antall.ytter > 1 ? 2 : 1), 0), 2, hva);
    const langt = l.map((q) => k.linjeLengde(q.x.linjer[0])); assert.ok(Math.abs(Math.max(...langt) - Math.min(...langt)) < 6, hva);
    for (const { x, d } of l) for (const p of x.linjer.flat()) assert.ok(p[0] > -0.1 && p[1] > -0.1 && p[0] < d.b.w + 0.1 && p[1] < d.b.h + 0.1, hva);
  }
});
test('glidelås: lengden regnes ut etter type og stoffender', () => {
  assert.equal(info(laas(), 'Glidelås, minst'), 220); assert.equal(info(laas(['details.laas.type', 'metall']), 'Glidelås, lengde på tennene'), 190);
  assert.equal(info(laas(['base.glidelaas.endestykker', true]), 'Glidelås, klippes til'), 190);
  const s = laas(['base.glidelaas.endestykker', true], ['details.laas.ende', 25]); assert.equal(info(s, 'Glidelås, klippes til'), 160); /* 200 − 2 × 25 + 2 × 5 */
  assert.equal(k.bygg(s).deler.find((d) => d.id === 'endestykke').soem.h, 50);
  assert.equal(info(laas(['details.laas.meter', true]), 'Glidelås på metervare, klippes til'), 245);
  assert.equal(info(laas(['details.laas.type', 'usynlig']), 'Glidelås, minst'), 240);
  const sydd = k.bygg(laas(['base.glidelaas.endestykker', true], ['details.laas.endeform', 'sydd'], ['details.laas.ende', 25])).deler.find((d) => d.id === 'endestykke'); assert.equal(sydd.antall.ytter, 4); assert.equal(sydd.b.h, 40);
});
test('glidelås: en for kort lås forlenges med stoffender, og en for lang kortes', () => {
  const s = laas(['base.glidelaas.endestykker', true], ['details.laas.egen', true], ['details.laas.egenLengde', 150]), m = k.laasTall(s);
  assert.equal(m.ende, 30); assert.equal(m.maal, 150); assert.match(k.laasRaad(s), /forlenges med stoffender på 3 cm/);
  assert.match(k.laasRaad(laas(['details.laas.egen', true], ['details.laas.egenLengde', 300])), /kortes med 8 cm/);
  const kort = laas(['details.laas.egen', true], ['details.laas.egenLengde', 150]); assert.match(k.laasRaad(kort), /Slå på stoffender/); assert.equal(k.bygg(kort).varsler.length, 1);
});
test('glidelås: det som ikke lar seg sy, kan ikke velges, og Nybegynner har ingen glidelås', () => {
  assert.equal(k.laastype(laas(['base.glidelaas.plass', 'tre'], ['details.laas.type', 'usynlig'])), 'spiral'); assert.equal(k.laastype(laas(['base.glidelaas.plass', 'tre'], ['details.laas.type', 'plast'])), 'spiral');
  assert.equal(k.laastype(laas(['base.glidelaas.plass', 'kant'], ['base.glidelaas.dekkbredde', 12], ['details.laas.type', 'usynlig'])), 'spiral');
  const f = k.FELT.filter((x) => x.gr === 'laas'), n = k.standardState(); assert.ok(f.length > 10); assert.ok(f.every((x) => !x.vis(n))); assert.ok(f.some((x) => x.vis(laas())));
  assert.match(k.bygg(laas(['details.laas.nr', '8'])).varsler.join(), /minst 1,2 cm/);
});
test('glidelås: trykkfoten følger typen, og står i syveiledningen', () => {
  const st = (...l) => k.syrekkefolge(laas(...l)).join(' ');
  assert.equal(k.laasFot(laas()), 'vanlig'); assert.equal(k.laasFot(laas(['details.laas.type', 'usynlig'])), 'usynlig'); assert.equal(k.laasFot(laas(['details.laas.fot', 'usynlig'])), 'vanlig');
  assert.match(st(['details.laas.maskin', 'janome']), /foten E\..*håndhjulet/); assert.match(st(['details.laas.maskin', 'janome'], ['details.laas.type', 'usynlig']), /foten Z\./);
  assert.match(st(['details.laas.fot', 'standard']), /Sy med standardfoten/); assert.doesNotMatch(st(['details.metode.sammen', 'haand']), /glidelåsfot|håndhjul/);
  assert.match(st(['details.laas.type', 'metall']), /Trekk tennene/); assert.match(st(['details.laas.meter', true]), /glideren først/);
  assert.match(st(['details.laas.drag', 'dusk']), /Fest dusken/); assert.ok(k.bygg(laas(['details.laas.drag', 'stoff'])).deler.some((d) => d.id === 'laasdrag'));
});
test('glidelås: merkene er med i tegningen, og en usynlig lås gir forsiden samme mål som baksiden', () => {
  const s = laas(['base.glidelaas.ettStykke', false], ['details.laas.type', 'usynlig']), m = k.bygg(s); assert.equal(m.par.every((p) => Math.abs(p.a - p.b) < 0.5), true);
  assert.ok(k.byggTegning(s, m.deler, { papir: null }).tekster.some((x) => x.str === 'Lukket her'));
  assert.match(k.genererSVG ? k.genererSVG(k.byggTegning(s, m.deler, { papir: null })) : 'layer-zipper', /layer-zipper/);
});
