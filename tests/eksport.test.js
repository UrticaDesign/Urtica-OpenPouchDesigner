const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const typer = Object.keys(k.BASENAVN);
const tegn = (s, format) => k.byggTegning(s, k.bygg(s).deler, { papir: k.arkFlate(format) });

test('appen er én fil uten nettkall og uten eval', () => {
  assert.doesNotMatch(k.html, /<script[^>]+src=|<link(?! rel="(?:icon|apple-touch-icon)"[^>]* href="data:image\/png;base64,)|@import|fetch\(|XMLHttpRequest|WebSocket|sendBeacon|\beval\(|new Function|\.innerHTML/);
  const adresser = [...k.html.matchAll(/https?:\/\/[^"' )]+/g)].map((m) => m[0]).filter((a) => !/w3\.org|inkscape\.org/.test(a) && !k.html.includes(`<a href="${a}"`));
  /* adressen i delingslenker. Den åpnes av mottakeren, ikke av appen */
  assert.deepEqual(adresser, ['https://urticadesign.github.io/Urtica-OpenPouchDesigner/Urtica_OpenPouchDesigner.html']);
});
test('norsk tekst bruker aldri det forbudte ordet', () => {
  /* i fagordboken og de danske oversettelsene er ordet riktig dansk, så der sjekkes bare den norske kolonnen */
  const [foerOrd, etterOrd] = k.html.split('\nORDLISTER = {'), alt = foerOrd + etterOrd.slice(etterOrd.indexOf('\n};')), [foer, resten] = alt.split('var FAGORDBOK = '), slutt = resten.indexOf(']]') + 1;
  assert.doesNotMatch(foer + resten.slice(slutt), /\bpung/i);
  assert.ok(alt.length < k.html.length - 1e5);
  for (const l of Object.values(k.ORDLISTER)) for (const n of Object.keys(l)) assert.doesNotMatch(n, /\bpung/i);
  JSON.parse(resten.slice(0, slutt + 1)).forEach((o) => { assert.ok(o.length === 1 || o.length === 5); assert.doesNotMatch(o[0], /pung/i); });
});
for (const type of typer) for (const format of ['A4', 'A3', 'A2', null]) test(`${type} på ${format || 'hel side'}: SVG, PDF og DXF`, () => {
  const s = k.lag(['base.type', type], ['designNavn', 'Rød <b> & (blå)']), g = tegn(s, format);
  const svg = k.genererSVGFraTegning(g, {});
  assert.ok(!/NaN|undefined|<b>/.test(svg));
  assert.match(svg, /&lt;b&gt; &amp;/);
  const pdf = k.genererPDF(g, { flislagt: !!format, format });
  assert.ok(!/NaN|undefined/.test(pdf));
  /* hver adresse i xref peker på riktig objekt */
  pdf.split('xref\n')[1].split('\n').filter((l) => / n $/.test(l)).forEach((l, i) => assert.ok(pdf.startsWith(`${i + 1} 0 obj`, Number(l.slice(0, 10)))));
  if (format) assert.equal(pdf.match(/\/Type \/Page /g).length, g.fliser.length + (g.fliser.length > 1 ? 1 : 0) + (g.kontroll ? 0 : 1));
  const dxf = k.genererDXF(g, {});
  assert.ok(!/NaN|undefined/.test(dxf) && /AC1009/.test(dxf) && /EOF$/.test(dxf));
});
test('kontrollruten ligger ved siden av delene når det er plass, uten å røre noe annet eller koste et ark', () => {
  let ute = 0, ikkePlass = 0;
  for (const id of Object.keys(k.MALER)) for (const format of ['A4', 'A3']) {
    const g = tegn(k.brukMal(k.standardState(), id), format), q = g.kontroll, hva = `${id} ${format}`;
    assert.equal(q.s, 50);
    assert.ok(g.fliser.some((f) => q.x >= f.x && q.y >= f.y && q.x + 50 <= f.x + f.w && q.y + 50 <= f.y + f.h), hva);
    const inne = g.deler.map((d) => [[0, 0], [50, 0], [50, 50], [0, 50]].filter(([x, y]) => k.innenforPoly(d.soemPoly, q.x + x - d.pos.x, q.y + y - d.pos.y - g.tittelHoyde)).length);
    assert.ok(inne.every((n) => n === 0) || inne.includes(4), hva); /* helt utenfor, eller helt inne i én del */
    if (inne.includes(4)) ikkePlass++; else ute++;
    const uten = k.byggTegning(k.brukMal(k.standardState(), id), k.bygg(k.brukMal(k.standardState(), id)).deler, { papir: k.arkFlate(format), kontrollrute: false });
    assert.equal(g.fliser.length, uten.fliser.length, hva);
    for (const lag of ['layer-cut', 'layer-seam', 'layer-fold', 'layer-valley', 'layer-notches', 'layer-decoration']) for (const l of g.lagLinjer[lag])
      l.p.forEach((a, i) => { const b = l.p[(i + 1) % l.p.length]; if (l.lukket || i < l.p.length - 1) assert.ok(!k.klippSegment(a[0], a[1], b[0], b[1], q.x, q.y, 50, 50), hva + ' ' + lag); });
    g.tekster.filter((t) => t.lag !== 'layer-control').map(k.tekstRute).forEach((r) => assert.ok(r.x >= q.x + 50 || r.x + r.w <= q.x || r.y >= q.y + 50 || r.y + r.h <= q.y, hva + ' tekst'));
  }
  assert.ok(ute > ikkePlass);
});
test('kontrollruten får eget ark bare når den ikke har plass', () => {
  const sider = (g) => k.genererPDF(g, { flislagt: true, format: 'A4' }).match(/\/Type \/Page /g).length - g.fliser.length;
  assert.equal(sider(tegn(k.standardState(), 'A4')), 0); /* ett ark trenger ikke oversiktskart */
  const g = tegn(k.standardState(), 'A4');
  g.kontroll = null;
  assert.equal(sider(g), 1);
  const av = k.byggTegning(k.standardState(), k.bygg(k.standardState()).deler, { papir: k.arkFlate('A4'), kontrollrute: false });
  assert.equal(sider(av), 0);
});
test('lagret design gir samme mønster når det åpnes', () => {
  for (const id of Object.keys(k.MALER)) {
    const s = k.brukMal(k.standardState(), id);
    if (k.trengerErfaren(s)) s.nivaa = 'erfaren';
    const igjen = k.lesDesignfil(JSON.stringify(s));
    assert.equal(JSON.stringify(igjen), JSON.stringify(s));
    assert.equal(JSON.stringify(k.bygg(igjen)), JSON.stringify(k.bygg(s)));
  }
});
test('designfiler kontrolleres før de brukes', () => {
  assert.throws(() => k.lesDesignfil('{'), (e) => e.name === 'SyntaxError');
  assert.throws(() => k.lesDesignfil('{"app":"noe annet"}'), /ikke et design/);
  const s = k.standardState();
  s.base.bredde = 1e9; s.base.soemrom = 'x'; s.base.type = 'constructor'; s.ukjent = 1; s.details = null;
  const r = k.lesDesignfil(JSON.stringify(s));
  assert.equal(r.base.bredde, 400); assert.equal(r.base.soemrom, 10); assert.equal(r.base.type, 'klaff'); assert.ok(!('ukjent' in r));
});
test('design med dybde åpnes på nivået Erfaren', () => {
  const nivaa = (...e) => k.lesDesignfil(JSON.stringify(k.lag(...e))).nivaa;
  assert.equal(nivaa(['base.type', 'klaff']), 'nybegynner'); assert.equal(nivaa(['base.type', 'glidelaas']), 'erfaren');
  for (const form of ['innsydd', 'tetraeder']) assert.equal(nivaa(['base.type', 'glidelaas'], ['base.glidelaas.plass', 'kant'], ['base.glidelaas.form', form]), 'erfaren');
  assert.equal(nivaa(['base.type', 'glidelaas'], ['base.glidelaas.plass', 'kant']), 'erfaren');
  assert.equal(nivaa(['base.dybde', 30]), 'erfaren');
  assert.equal(nivaa(['base.type', 'konvolutt']), 'erfaren');
  assert.equal(k.FELT.find((f) => f.sti === 'base.dybde').avansert, true);
});
test('logoen er med på hvert ark og i hver tegning, i margen eller i sitt eget lag', () => {
  const s = k.standardState(), tegn2 = (o) => k.byggTegning(s, k.bygg(s).deler, o), g = tegn2({ papir: k.arkFlate('A4') }), logo = k.margLogoOps(210, 297);
  const pdf = k.genererPDF(g, { flislagt: true, format: 'A4', sy: k.syveiledning(s) });
  assert.equal(pdf.split(logo).length - 1, pdf.match(/\/Type \/Page /g).length);
  assert.equal(k.genererPDF(null, { sy: k.syveiledning(s) }).split(logo).length - 1, k.genererPDF(null, { sy: k.syveiledning(s) }).match(/\/Type \/Page /g).length);
  const m = k.margLogo(210, 297, 10); assert.ok(m.y >= 287 && m.y + m.h <= 293 && m.x > 150 && m.x + m.h * k.URTICA_LOGO.w / 100 <= 200);
  assert.equal(g.lagLinjer['layer-branding'].length, 0);
  const plotter = k.flisTegning(g, 'A4', g.fliser[0]); assert.equal(plotter.lagLinjer['layer-branding'].length, k.URTICA_LOGO.polys.length);
  const hel = tegn2({ papir: null }); assert.equal(hel.lagLinjer['layer-branding'].length, k.URTICA_LOGO.polys.length);
  assert.ok(/layer-branding/.test(k.genererDXF(hel, {}).split('ENTITIES')[1]));
  /* vinylkutter: bare klippelinjen, og navnet i filinfoen, så logoen ikke skjæres */
  const kutt = k.flisTegning(g, 'A4', g.fliser[0], 6.5, true); assert.equal(kutt.lagLinjer['layer-branding'].length, 0);
  assert.ok(k.genererSVGFraTegning(kutt, {}).includes('<title>Urtica design'));
});
