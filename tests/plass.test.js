const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const erf = (...l) => k.lag(['nivaa', 'erfaren'], ...l), felt = (sti) => k.FELT.find((f) => f.sti === sti);
const naer = (a, b, m) => assert.ok(Math.abs(a - b) < 0.6, (m || '') + ' ' + a + ' ≠ ' + b);
function sjekk(s, sti) { const j = k.plassSjekk(s, felt(sti)); let n = 0; while (!j.steg()) assert.ok(++n < 20000); return j; }

test('valg det ikke er plass til: får beskjed med et mål, og passer når målet følges', () => {
  const s = erf(['base.bredde', 80], ['base.hoyde', 60], ['base.dybde', 30], ['base.klaff.hoyde', 40], ['base.klaff.radiusV', 10]), h = sjekk(s, 'details.hemmelig.type').svar;
  assert.equal(h.klaffinn, 'Klaffen må være minst 6 cm lang.'); assert.equal(h.side, 'Dybden må være minst 4 cm.'); assert.match(h.bak, /påsatt lomme først/); assert.equal(h.ingen, undefined);
  for (const [sti, v, type] of [['base.klaff.hoyde', 60, 'klaffinn'], ['base.dybde', 40, 'side']]) { const q = JSON.parse(JSON.stringify(s)); k.settSti(q, sti, v); assert.equal(sjekk(q, 'details.hemmelig.type').svar[type], undefined, type); }
  assert.match(sjekk(s, 'details.lukning.type').svar.innstikk, /minst 4,5 cm lang/);
  assert.match(sjekk(s, 'details.lomme.type').svar.kortlommer, /^Bredde og høyde må være minst/);
});
test('valg det ikke er plass til: et stort design har ingen grå lommer eller lukkinger, og designet endres ikke av sjekken', () => {
  const s = erf(['base.bredde', 220], ['base.hoyde', 180], ['base.klaff.hoyde', 90], ['base.dybde', 70], ['details.lomme.type', 'innerlomme']), foer = JSON.stringify(s);
  for (const sti of ['details.lomme.type', 'details.utelomme.type', 'details.hemmelig.type', 'details.motiv.type']) assert.deepEqual(Object.keys(sjekk(s, sti).svar), [], sti);
  assert.equal(JSON.stringify(s), foer);
});
test('motiver som får plass når de gjøres mindre, er ikke grå', () => {
  const s = erf(), j = sjekk(s, 'details.motiv.type'), ids = Object.keys(j.krymp); assert.ok(ids.length > 0); assert.deepEqual(Object.keys(j.svar), []);
  for (const id of ids) { const q = JSON.parse(JSON.stringify(s)); q.details.motiv.type = id; j.krymp[id].forEach((x) => k.settSti(q, x[0], x[1])); assert.ok(k.motivPasser(q), id); }
});
test('for liten til et valg som alt er gjort: varselet står, og valget fjernes ikke', () => {
  const a = erf(['base.dybde', 25], ['details.hemmelig.type', 'side']); assert.match([...k.bygg(a).varsler].join(), /Siden er for smal til en lomme\. Gjør dybden minst 4 cm\./); assert.equal(k.hemtype(a), 'side'); assert.ok(!/hemmelige lommen/.test(k.syrekkefolge(a).join()));
  const b = erf(['base.klaff.hoyde', 45], ['details.hemmelig.type', 'klaffinn']); assert.match([...k.bygg(b).varsler].join(), /Klaffen er for kort til en hemmelig lomme/);
  const c = erf(['base.dybde', 40], ['base.klaff.vinger', 'paasatt'], ['details.sidelomme.paa', true]); assert.match([...k.bygg(c).varsler].join(), /for smal til brettede lommer/); assert.ok(felt('details.sidelomme.paa').vis(c)); assert.match(felt('details.sidelomme.paa').liten(c).true, /5 cm/);
});
test('hemmelig lomme i siden: på riktig side, fra bunnen og opp, og innenfor siden', () => {
  for (const vinger of ['integrert', 'paasatt']) for (const side of ['hoyre', 'venstre', 'begge']) {
    const s = erf(['base.dybde', 60], ['base.klaff.vinger', vinger], ['details.hemmelig.type', 'side'], ['details.hemmelig.side', side], ['details.hemmelig.lukking', 'borrelaas']), m = k.bygg(s), navn = vinger + ' ' + side;
    assert.deepEqual([...m.varsler], [], navn);
    const p = m.deler.find((d) => d.id === 'hemmelig'); assert.equal(p.antall.for, side === 'begge' ? 2 : 1, navn); assert.equal(p.antall.ytter, 0); naer(p.soem.w, vinger === 'integrert' ? 58 : 60, navn);
    const d = m.deler.find((x) => x.id === (vinger === 'integrert' ? 'hoveddel' : 'side')), l = d.symboler.filter((x) => x.hemmelig);
    assert.equal(l.length, vinger === 'integrert' && side === 'begge' ? 2 : 1, navn);
    /* høyre side på den ferdige lommeboken ligger til venstre på mønsteret */
    if (vinger === 'integrert' && side !== 'begge') assert.equal(l[0].p[0] < d.b.w / 2, side === 'hoyre', navn);
    for (const x of l) for (const y of [x.p[1], x.p[1] + k.hemMaal(s).d - 1]) for (const v of [-1, 1]) assert.ok(k.innenforPoly(d.soemPoly, x.p[0] + v * (x.w / 2 - 0.5), y), navn);
    const steg = k.syrekkefolge(s).join(' '); assert.ok(steg.indexOf('Sy på borrelåsen ved merkene, både') < steg.indexOf('Legg lommen på fôret til siden'), navn);
  }
  /* mangler den ene siden, brukes den andre */
  const s = erf(['base.dybde', 60], ['base.klaff.sider', 'hoyre'], ['base.klaff.dybde2', 0], ['details.hemmelig.type', 'side'], ['details.hemmelig.side', 'venstre']); assert.deepEqual(JSON.stringify(k.hemSider(s)), '[[0,60]]');
});
test('borrelåsen sys på før den hemmelige lommen festes i klaffen', () => {
  const x = k.syrekkefolge(erf(['details.hemmelig.type', 'klaffinn'], ['details.hemmelig.lukking', 'borrelaas'])).join(' '); assert.ok(x.indexOf('Sy på borrelåsen ved merkene') > 0 && x.indexOf('Sy på borrelåsen ved merkene') < x.indexOf('Legg stykket på fôret til klaffen'));
});
test('mindre avrunding: varselet forsvinner, og målene ellers er de samme', () => {
  const s = erf(['base.bredde', 78], ['base.klaff.radiusV', 60]), n = k.mindreRunding(s); assert.match([...k.bygg(s).varsler].join(), /Avrundingen/); assert.ok(!/Avrundingen/.test([...k.bygg(n).varsler].join())); assert.equal(n.base.bredde, 78); assert.ok(n.base.klaff.radiusV < 60 && n.base.klaff.radiusV > 30);
  assert.equal(k.mindreRunding(erf()), null);
  const g = erf(['base.type', 'glidelaas'], ['base.glidelaas.form', 'rundet'], ['base.glidelaas.radius', 150]); if (/Avrundingen/.test([...k.bygg(g).varsler].join())) assert.ok(k.mindreRunding(g));
});
test('rulleetui: lommen ligger langs sømlinjen, og de spesielle rullene er valg under Rulleetui', () => {
  const til = felt('rullvalg.til');
  for (const id of Object.keys(til.valg).filter((n) => n !== 'egne')) {
    const s = erf(['base.type', 'rull']); til.skriv(s, id); assert.equal(til.les(s), id); assert.equal(s.navnFra, id);
    assert.deepEqual(JSON.stringify(s.base.rull), JSON.stringify(k.brukMal(s, id).base.rull), id);
    const d = k.bygg(s).deler.find((x) => x.id === 'hoveddel');
    for (const x of d.symboler.filter((x) => x.poly)) { const X = x.poly.map((p) => p[0]), Y = x.poly.map((p) => p[1]); naer(Math.min(...X), d.soem.x, id); naer(Math.max(...X), d.soem.x + d.soem.w, id); naer(Math.max(...Y), d.soem.y + d.soem.h, id); }
  }
  assert.equal(til.les(erf(['base.type', 'rull'], ['base.rull.t1', { antall: 5, lengde: 100, tykk: 4 }])), 'egne');
  const alle = [...k.alleModeller()], gammel = k.brukMal(k.standardState(), 'heklerull'); assert.ok(!alle.some((m) => ['heklerull', 'pinnerull', 'verktoyrull'].includes(m.mal)));
  const lest = k.lesDesignfil(JSON.stringify(gammel)); assert.equal(lest.navnFra, 'heklerull'); assert.ok(k.erModell(lest, { type: 'rull' }, alle)); assert.equal(til.les(lest), 'heklerull');
});
