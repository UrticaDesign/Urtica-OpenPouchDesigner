const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const kopi = (o) => JSON.parse(JSON.stringify(o));

test('ingen modell eller mal starter med sashiko, pyntesøm eller broderimotiv, bortsett fra ansiktene', () => {
  const uten = (s, navn) => { assert.equal(s.details.sashiko.motiv, 'ingen', navn); assert.equal(s.details.sashiko.lomme, 'ingen', navn); assert.equal(s.details.pynt.type, 'ingen', navn); };
  uten(k.standardState(), 'standard'); assert.equal(k.harPynting(k.standardState()), false);
  Object.keys(k.MALER).forEach((id) => { const s = k.standardState(); s.nivaa = 'erfaren'; const ny = k.brukMal(s, id); uten(ny && ny.details ? ny : s, id); });
});

test('utenPynt tar bort pynten, men ikke mål, lommer, lukking eller quilting', () => {
  const s = k.standardState(); s.nivaa = 'erfaren';
  s.details.sashiko.motiv = 'asanoha'; s.details.pynt.type = Object.keys(k.PYNT)[0]; s.details.motiv.type = 'tegning'; s.details.dekor.linjer = 'ruter';
  const foer = kopi(s), ny = k.utenPynt(s);
  assert.equal(k.harPynting(s), true); assert.equal(k.harPynting(ny), false);
  assert.equal(JSON.stringify(s), JSON.stringify(foer), 'designet som sendes inn, endres ikke');
  ['sashiko', 'pynt', 'motiv'].forEach((n) => { delete foer.details[n]; delete ny.details[n]; });
  assert.equal(JSON.stringify(ny), JSON.stringify(foer));
});

test('tegningen til skjermen har de samme delene uten ark og kontrollrute, og utskriften er uendret', () => {
  Object.keys(k.MALER).forEach((id) => {
    let s = k.standardState(); s.nivaa = 'erfaren'; const r = k.brukMal(s, id); if (r && r.details) s = r;
    const trykk = () => k.genererSVGFraTegning(k.byggTegning(s, k.bygg(s).deler, { papir: k.PAPIR.A4 }), {}), foer = trykk();
    const deler = k.bygg(s).deler, t = k.byggTegning(s, deler, { skjerm: { w: 350, h: 220 }, kontrollrute: false });
    assert.equal(t.fliser.length, 0, id); assert.ok(!t.kontroll, id); assert.equal(t.deler.length, deler.length, id);
    t.deler.forEach((a, i) => t.deler.slice(i + 1).forEach((b) => assert.ok(a.pos.x + a.b.w + 10 < b.pos.x || b.pos.x + b.b.w + 10 < a.pos.x || a.pos.y + a.b.h + 10 < b.pos.y || b.pos.y + b.b.h + 10 < a.pos.y, id + ': delene ligger oppå hverandre')));
    assert.equal(trykk(), foer, id);
  });
});

test('arkgrensene er skjult til brukeren velger dem', () => { assert.equal(k.standardState().ui.vislag.ark, false); });

test('alle designene kan lagres i én fil og hentes igjen, og et enkelt design er ikke en samling', () => {
  const a = k.standardState(), b = k.standardState(); a.base.bredde = 150; b.designNavn = 'Snorepose til garn'; b.egetNavn = true;
  const fil = k.lagSamling([{ tid: 5, design: a }, { tid: 7, design: b }]), l = k.lesSamling(fil);
  assert.equal(l.length, 2); assert.equal(l[0].design.base.bredde, 150); assert.equal(l[1].tid, 7); assert.equal(l[1].design.designNavn, 'Snorepose til garn');
  assert.equal(k.lesSamling(JSON.stringify(a)), null);
  const oedelagt = JSON.parse(fil); oedelagt.design[0].design = { app: 'noe annet' }; assert.equal(k.lesSamling(JSON.stringify(oedelagt)).length, 1);
});
test('Base har bare det som må velges, og det som kan velges bort, ligger i Detaljer', () => {
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'UrticaOpenPouch.html'), 'utf8'), side1 = html.slice(html.indexOf('id="side1"'), html.indexOf('id="fane2"')), side2 = html.slice(html.indexOf('id="side2"'), html.indexOf('id="fane3"'));
  for (const g of ['finform', 'lukking', 'tillegg', 'posepynt', 'plass', 'laas', 'dekor']) { assert.ok(side2.includes('id="gr-' + g + '"'), g); assert.ok(!side1.includes('id="gr-' + g + '"'), g); }
  const base = k.FELT.filter((f) => ['maal', 'form', 'maane', 'innhold'].includes(f.gr)).map((f) => f.sti);
  assert.equal(base.filter((s) => /pynt|lukking$|lukk$|naaleblad|naalepute|vindu|kurv(hoyde)?$|oppheng|seddelrom|toppform|strikk$/i.test(s) && !/pennebaand/.test(s)).join(), '');
  for (const f of k.FELT) assert.ok(html.includes('id="gr-' + f.gr + '"') || ['topp'].includes(f.gr), f.gr + ' ' + f.sti);
});
