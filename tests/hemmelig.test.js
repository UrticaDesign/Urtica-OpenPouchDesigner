const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const naer = (a, b, m) => assert.ok(Math.abs(a - b) < 0.6, (m || '') + ' ' + a + ' ≠ ' + b);
const TYPER = ['bak', 'soem', 'klaff', 'klaffinn', 'bunn', 'glidelaas'];
const erf = (...l) => k.lag(['nivaa', 'erfaren'], ['base.bredde', 200], ['base.hoyde', 150], ...l);
const poser = (m) => m.deler.filter((d) => /^hemmelig/.test(d.id));
const PASSER = { klaff: ['bak', 'soem', 'klaff', 'klaffinn', 'glidelaas'], konvolutt: ['bak', 'glidelaas'], glidelaas: ['bak', 'soem', 'glidelaas'], snorepose: ['bak', 'soem', 'glidelaas'], boks: ['bunn'], rull: [], kort: [], boeyle: ['bak'] };

test('hemmelig lomme: bare det som lar seg sy på modellen kan velges, og alt får plass uten varsler', () => {
  for (const [base, passer] of Object.entries(PASSER)) for (const type of TYPER) {
    const s = erf(['base.type', base], ['details.hemmelig.type', type], ['details.hemmelig.lukking', 'borrelaas']);
    if (type === 'bak' && passer.includes('bak')) k.settSti(s, 'details.lomme.type', 'innerlomme');
    const uten = JSON.parse(JSON.stringify(s)); uten.details.hemmelig.type = 'ingen';
    const navn = base + ' ' + type, foer = [...k.bygg(uten).varsler], m = k.bygg(s), v = m.varsler.filter((x) => !foer.includes(x));
    assert.equal(k.hemtype(s), passer.includes(type) ? type : 'ingen', navn);
    assert.equal(poser(m).length, !passer.includes(type) ? 0 : type === 'glidelaas' ? 2 : 1, navn); assert.equal(v.length, 0, navn + v);
    assert.equal(k.syrekkefolge(s).some((x) => /Den (hemmelige lommen|løse bunnen):/.test(x)), passer.includes(type), navn);
    for (const d of poser(m)) assert.equal(d.antall.ytter, 0);
  }
});
test('hemmelig lomme bak en vanlig: skjult på alle kanter, og sier fra når det ikke er noen lomme foran', () => {
  const s = k.lag(['base.bredde', 200], ['base.hoyde', 150], ['details.hemmelig.type', 'bak']);
  assert.equal(poser(k.bygg(s)).length, 0); assert.match(k.bygg(s).varsler.join(), /påsatt lomme/);
  for (const sted of ['lomme', 'utelomme']) for (const flate of ['bakside', 'forside', 'klaff']) {
    const q = JSON.parse(JSON.stringify(s)); k.settSti(q, 'base.klaff.hoyde', 120); k.settSti(q, 'details.' + sted + '.type', 'innerlomme'); k.settSti(q, 'details.' + sted + '.flate', flate);
    k.settSti(q, 'details.lukning.type', 'ingen'); k.settSti(q, 'details.' + sted + '.hoyde', 80);
    const m = k.bygg(q), l = m.deler[0].symboler.filter((x) => x.type === 'omriss'), ute = l.find((x) => x.lomme), inne = l.find((x) => x.hemmelig);
    assert.equal(m.varsler.length, 0, m.varsler.join()); naer(inne.w, ute.w - 10); naer(inne.h, ute.h - 15); assert.equal(!!inne.paaFor, sted === 'lomme');
    assert.ok(inne.p[1] - inne.h / 2 > ute.p[1] - ute.h / 2 + 4.9 && inne.p[1] + inne.h / 2 < ute.p[1] + ute.h / 2 - 4.9);
    /* 10 mm lavere enn åpningen, som peker mot overkanten */
    const opp = ute.poly[0][1] < ute.p[1] ? -1 : 1; naer(Math.abs(ute.p[1] + opp * ute.h / 2 - inne.p[1] - opp * inne.h / 2), 10);
    naer(poser(m)[0].soem.h, 2 * inne.h);
  }
});
test('hemmelig åpning i sidesømmen: ikke på siden med vrengeåpningen, og ikke oppå merkelapp eller stropp', () => {
  for (const base of ['klaff', 'glidelaas', 'snorepose']) for (const merke of ['ingen', 'hoyre', 'venstre']) for (const nokkel of ['ingen', 'hoyre', 'venstre', 'auto']) {
    const s = erf(['base.type', base], ['base.hoyde', 200], ['details.hemmelig.type', 'soem'], ['details.merke.side', merke], ['details.nokkel.side', nokkel]);
    const m = k.bygg(s), navn = [base, merke, nokkel, m.varsler].join(' '), d = m.deler.find((x) => x.symboler.some((y) => y.hemmelig));
    if (!d) { assert.match(m.varsler.join(), /hemmelige åpningen kommer i veien/, navn); continue; }
    const o = d.symboler.find((y) => y.hemmelig), venstre = o.p[0] < d.soem.x + d.soem.w / 2;
    naer(venstre ? o.p[0] - 4 - d.soem.x : d.soem.x + d.soem.w - o.p[0] - 4, 0, navn);
    if (d.vreng && Math.abs(d.vreng.midt[0] - d.soem.x - (venstre ? 0 : d.soem.w)) < 15) assert.fail(navn);
    for (const y of d.symboler) if (y !== o && y.feste && Math.abs(y.p[0] - o.p[0]) < 40) assert.ok(Math.abs(y.p[1] - o.p[1]) >= (y.h + o.h) / 2, navn);
  }
  const s = erf(['details.hemmelig.type', 'soem']); assert.match(k.syrekkefolge(s).join(' '), /Sy bare gjennom forsiden og fôret på baksiden/);
});
test('hemmelig lomme i og under klaffen: samme form som klaffen, og vrengeåpningen kolliderer ikke', () => {
  for (const form of ['rett', 'rundet', 'spiss', 'skraa']) {
    const s = erf(['base.klaff.form', form], ['details.hemmelig.type', 'klaffinn']), m = k.bygg(s), d = poser(m)[0];
    naer(d.soem.w, k.klaffMaal(s).w, form); assert.ok(d.soem.h <= s.base.klaff.hoyde + 0.6); assert.ok(d.symboler.some((x) => x.type === 'knapp'), form);
    assert.equal(/speilvendt/.test(d.klippTillegg), form === 'skraa');
  }
  const s = erf(['details.hemmelig.type', 'klaff'], ['base.klaff.vrengplass', 'topp']); assert.match(k.bygg(s).varsler.join(), /der den hemmelige åpningen skal være/);
  const steg = k.syrekkefolge(erf(['details.hemmelig.type', 'klaff'])); assert.ok(steg.findIndex((x) => /motstykket til lukkingen i ytterstoffet/.test(x)) < steg.findIndex((x) => /Legg ytterstoff og fôr rett mot rett/.test(x)));
});
test('dobbel bunn er 4 mm mindre enn bunnen den dekker', () => {
  const p = poser(k.bygg(erf(['base.dybde', 40], ['details.hemmelig.type', 'bunn'])))[0]; naer(p.soem.w, 196); naer(p.soem.h, 36); assert.equal(p.antall.for, 2);
  const f = poser(k.bygg(erf(['base.type', 'snorepose'], ['base.snorepose.bunn', 'fold'], ['details.hemmelig.type', 'bunn'])))[0]; naer(f.soem.w, 196); naer(f.soem.h, 56);
});
test('hemmelig lomme: ITH sier fra, sashiko sys ikke gjennom den, og Nybegynner har bare den enkleste', () => {
  for (const type of ['soem', 'klaff', 'klaffinn', 'glidelaas']) {
    const s = erf(['details.hemmelig.type', type], ['details.ith.paa', true], ['details.metode.broderamme', 'v360m']), rammer = () => /hemmelige lommen kan ikke sys/.test(k.bygg(s).varsler.join());
    assert.equal(rammer(), type === 'soem' || type === 'klaff', type); k.settSti(s, 'details.ith.slutt', false); assert.equal(rammer(), false);
    k.settSti(s, 'details.ith.paa', false); assert.equal(k.kanSashikoEtter(s), false, type);
    assert.ok(k.forNybegynner(s).some((x) => x[0] === 'details.hemmelig.type' && x[1] === 'ingen'), type);
  }
  const f = k.FELT.find((x) => x.sti === 'details.hemmelig.type'); assert.equal(Object.keys(f.valg).filter((n) => !f.skjulValg(k.standardState()).includes(n)).join(), 'ingen,bak');
  const g = k.standardState(); delete g.details.hemmelig; assert.equal(k.lesDesignfil(JSON.stringify(g)).details.hemmelig.type, 'ingen');
});
test('snorepose med skjult bunnfold: 13 × 14 cm med 6 cm fold gir 36 × 15 cm ytterstoff', () => {
  const s = k.lag(['base.type', 'snorepose'], ['base.bredde', 130], ['base.hoyde', 140], ['base.snorepose.bunn', 'fold']), m = k.bygg(s), d = m.deler[0];
  assert.equal(m.varsler.length, 0); naer(d.b.w, 150); naer(d.b.h, 360); assert.equal(d.brettStreker.length, 2); assert.equal(d.dalStreker.length, 1);
  assert.match(k.syrekkefolge(s).join(' '), /Skyv bunnen opp mellom lagene/); assert.ok(!k.forNybegynner(s).length);
});
test('lommer rundt innsiden av snoreposen: to striper, dobbelt så høye, og aldri over vrengeåpningen', () => {
  const s = erf(['base.type', 'snorepose'], ['base.hoyde', 240], ['base.snorepose.bunn', 'flat'], ['base.snorepose.lommer', 4]), m = k.bygg(s), l = m.deler.find((d) => d.id === 'innelommer');
  assert.equal(l.antall.for, 2); naer(l.soem.w, 200); naer(l.soem.h, 140); const d = m.deler[0]; assert.ok(d.vreng.midt[1] + d.vreng.l / 2 <= d.soem.y + 240 - 70 + 0.1);
  k.settSti(s, 'nivaa', 'nybegynner'); assert.ok(!k.bygg(s).deler.some((x) => x.id === 'innelommer'));
});
