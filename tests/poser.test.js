const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const naer = (a, b, m) => assert.ok(Math.abs(a - b) < 0.6, (m || '') + ' ' + a + ' ≠ ' + b);
const pose = (...l) => k.lag(['nivaa', 'erfaren'], ['base.type', 'snorepose'], ['base.bredde', 190], ['base.hoyde', 200], ...l);
test('snorepose: alle bunner med alle løpeganger og snorvalg gir et mønster uten varsler', () => {
  for (const bunn of ['rund', 'spiss', 'sirkel', 'stykke', 'flat', 'fold', 'firkant']) for (const loep of Object.keys(k.LOEP)) for (const ut of ['side', 'foran']) for (const snorer of [1, 2]) {
    const s = pose(['base.snorepose.bunn', bunn], ['base.snorepose.loep', loep], ['base.snorepose.ut', ut], ['base.snorepose.snorer', snorer], ['details.fester.plass', 'begge'], ['details.merke.side', 'hoyre'], ['details.nokkel.side', 'auto']);
    const m = k.bygg(s), navn = [bunn, loep, ut, snorer].join(' '), to = ['rund', 'spiss', 'sirkel', 'stykke'].includes(bunn), alle = m.deler.flatMap((d) => d.symboler);
    assert.equal(m.varsler.length, 0, navn + m.varsler); for (const p of m.par) naer(p.a, p.b, navn);
    assert.equal(m.deler.filter((d) => d.ytter && d.flater.length).length, to ? 2 : 1, navn); assert.equal(m.deler.filter((d) => d.vreng && d.antall.for).length, 1, navn);
    assert.equal(alle.filter((x) => x.type === 'felt' && x.feste && /D-ring/.test(x.tekst)).length, 2, navn);
    if (loep === 'under') assert.equal(alle.filter((x) => x.type === 'hull').length, ut === 'foran' ? 2 * snorer : bunn === 'stykke' ? snorer : 0, navn);
    for (const a of [0, 1]) { const f = k.figur3D(s, a); for (const l of f.flater.concat(f.linjer)) for (const p of l.p) for (const v of p) assert.ok(Number.isFinite(v), navn); }
    assert.ok(k.ferdigFigur(s, false).flater.every((l) => l.every((p) => p.every(Number.isFinite))), navn);
  }
});
test('snorepose: løpegang og merker ligger like langt fra overkanten foran og bak', () => {
  for (const loep of ['under', 'baand', 'hull', 'bue', 'inni']) {
    const m = k.bygg(pose(['base.snorepose.bunn', 'rund'], ['base.snorepose.loep', loep])), [f, b] = m.deler, y = (d) => d.loepStreker.flat().map((p) => Math.round((p[1] - d.soem.y) * 10)).filter((v, i, l) => l.indexOf(v) === i).sort((a, c) => a - c).join(), hull = (d) => d.symboler.filter((x) => x.type === 'hull').map((x) => Math.round(x.p[1] - d.soem.y)).join();
    assert.equal(y(f), y(b), loep); assert.equal(hull(f), hull(b), loep); assert.equal(f.navn, 'Forside'); assert.equal(b.navn, 'Bakside');
  }
});
test('snorepose: rund bunnplate passer rundt posen, og avrundingen og spissen holder seg innenfor', () => {
  const s = pose(['base.snorepose.bunn', 'sirkel']), b = k.bygg(s).deler.find((d) => d.id === 'bunn'); naer(Math.PI * b.soem.w, 380);
  for (const bunn of ['rund', 'spiss']) for (const v of [10, 60, 200]) { const m = k.bygg(pose(['base.snorepose.bunn', bunn], ['base.snorepose.' + (bunn === 'rund' ? 'runding' : 'spiss'), v])); assert.equal(m.varsler.length, 0, bunn + v); naer(m.deler[0].soem.w, 190); }
  const h = k.bygg(pose(['base.hoyde', 260], ['base.snorepose.bunn', 'rund'], ['base.snorepose.runding', 95])).deler[0]; naer(h.soem.h, 260);
});
test('snorepose: kule, perle og dusk er med i stofflisten, tingene og stegene, og Nybegynner får de enkle valgene', () => {
  const s = pose(['base.snorepose.ende', 'kule'], ['base.snorepose.ut', 'foran'], ['base.snorepose.bunn', 'spiss']), m = k.bygg(s); assert.equal(m.deler.find((d) => d.id === 'kule').antall.ytter, 2);
  assert.match(k.syrekkefolge(s).join(' '), /Kulen: sy forsting/); assert.match(k.syrekkefolge(s).join(' '), /inn gjennom det ene hullet foran/);
  for (const e of ['perle', 'dusk']) assert.match(JSON.stringify(k.bygg(pose(['base.snorepose.ende', e])).info), e === 'perle' ? /Perler/ : /Dusker/);
  for (const x of k.forNybegynner(s)) k.settSti(s, x[0], x[1]); assert.equal(s.base.snorepose.bunn, 'flat'); assert.equal(s.base.snorepose.ut, 'side'); assert.equal(s.base.snorepose.ende, 'knute');
});
test('pose av ett kryss: 42 × 42 cm med armer på 14 cm, og naboarmene får like merker i sømmen', () => {
  const s = k.brukMal(k.lag(['nivaa', 'erfaren']), 'krysspose'), m = k.bygg(s), d = m.deler[0];
  assert.equal(m.varsler.length, 0); naer(d.soem.w, 420); naer(d.soem.h, 420); assert.equal(d.brettStreker.length, 4);
  const arm = k.kryssarm(140, 140), til = (p) => p.map((v) => Math.round(v * 10) / 10).join();
  for (let i = 0; i < 4; i++) assert.equal(til(arm(i, [140, 140])), til(arm((i + 1) % 4, [0, 140])), 'hjørne ' + i);
  assert.match(k.syrekkefolge(s).join(' '), /La det være åpent mellom strekene i to sømmer/);
});
test('pose med firkantet bunn: kryss og løse deler, hemper og løpegang gir et mønster uten varsler', () => {
  for (const bunn of ['firkant', 'kryss', 'rund']) for (const topp of ['hemper', 'loep']) for (const hemper of [4, 8]) for (const mot of ['ingen', 'seigaiha']) {
    const s = k.lag(['nivaa', 'erfaren'], ['base.type', 'kome'], ['base.bredde', 150], ['base.hoyde', 165], ['base.kome.bunn', bunn], ['base.kome.topp', topp], ['base.kome.hemper', bunn === 'rund' ? 8 : hemper], ['details.sashiko.motiv', mot]), m = k.bygg(s), navn = [bunn, topp, hemper, mot].join(' ');
    assert.equal(m.varsler.length, 0, navn + m.varsler); assert.equal(m.deler.some((d) => d.id === 'hempe'), topp === 'hemper' || bunn === 'rund', navn);
    const f = k.figur3D(s, 0); for (const l of f.flater.concat(f.linjer)) for (const p of l.p) for (const v of p) assert.ok(Number.isFinite(v), navn);
    if (mot !== 'ingen') assert.ok(f.linjer.some((l) => l.farge === 'sashiko'), navn);
  }
});
test('snorepose med buet sidestykke: sidestykket er like langt som kanten det sys til', () => {
  for (const r of [10, 40, 80]) for (const h of [150, 260]) { const s = pose(['base.hoyde', h], ['base.snorepose.bunn', 'stykke'], ['base.snorepose.runding', r]), m = k.bygg(s), d = m.deler.find((x) => x.id === 'sidestykke'); assert.equal(m.varsler.length, 0); naer(d.soem.h, m.par[0].b); naer(d.soem.w, 60); }
  assert.equal(k.bygg(pose(['base.snorepose.bunn', 'stykke'], ['base.snorepose.loep', 'hemper'])).deler.some((d) => d.id === 'sidestykke'), false);
});
test('pose med kiler: kilene går helt rundt posen, og sidene er like lange som halvkulen tilsier', () => {
  for (const n of [4, 6, 8]) {
    const s = k.brukMal(k.lag(['nivaa', 'erfaren']), 'kilepose'); s.base.kome.kiler = n; const m = k.bygg(s), d = m.deler[0];
    assert.equal(m.varsler.length, 0, n + ' ' + m.varsler); assert.equal(d.antall.ytter, n); naer(d.soem.w * n, Math.PI * 130); naer(d.soem.h, 125 + Math.PI * 65 / 2);
    /* halvveis ned i halvkulen er kilen så bred som omkretsen der delt på antallet */
    const M = k.kileMaal(s), q = M.bue[30]; naer(M.w * q.x / M.R * n, 2 * Math.PI * 65 * Math.SQRT1_2); naer(q.l, Math.PI * 65 / 4);
  }
});
test('pose av en rynket sirkel: diameteren er bunnen og to sider, og hullene ligger i løpegangen', () => {
  const s = k.brukMal(k.lag(['nivaa', 'erfaren']), 'sirkelpose'), m = k.bygg(s), d = m.deler[0]; assert.equal(m.varsler.length, 0); naer(d.soem.w, 310); naer(d.soem.h, 310);
  const lg = k.komeLoep(s), hull = d.symboler.filter((x) => x.type === 'hull').map((x) => x.p[0] - d.soem.x); assert.equal(hull.length, 2); naer(hull[0], (lg.y1 + lg.y2) / 2); naer(hull[1], 310 - (lg.y1 + lg.y2) / 2);
  for (const id of ['kilepose', 'sirkelpose']) { const x = k.brukMal(k.lag(['nivaa', 'erfaren']), id), f = k.figur3D(x, 0); for (const l of f.flater.concat(f.linjer)) for (const p of l.p) for (const v of p) assert.ok(Number.isFinite(v), id); }
});
