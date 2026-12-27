const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const typer = Object.keys(k.BASENAVN);
const tegn = (s, format) => k.byggTegning(s, k.bygg(s).deler, { papir: k.arkFlate(format) });

test('appen er én fil uten nettkall og uten eval', () => {
  assert.doesNotMatch(k.html, /<script[^>]+src=|<link|@import|fetch\(|XMLHttpRequest|WebSocket|sendBeacon|\beval\(|new Function|\.innerHTML/);
  const adresser = [...k.html.matchAll(/https?:\/\/[^"' )]+/g)].map((m) => m[0]).filter((a) => !/w3\.org|inkscape\.org/.test(a));
  assert.deepEqual(adresser, []);
});
test('norsk tekst bruker aldri det forbudte ordet', () => {
  /* i fagordboken er ordet riktig dansk, så der sjekkes bare den norske kolonnen */
  const [foer, resten] = k.html.split('var FAGORDBOK = '), slutt = resten.indexOf('\n];');
  assert.doesNotMatch(foer + resten.slice(slutt), /\bpung/i);
  JSON.parse(resten.slice(0, slutt + 2)).forEach((o) => { assert.ok(o.length === 1 || o.length === 5); assert.doesNotMatch(o[0], /pung/i); });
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
  if (format) assert.equal(pdf.match(/\/Type \/Page /g).length, g.fliser.length + 2);
  const dxf = k.genererDXF(g, {});
  assert.ok(!/NaN|undefined/.test(dxf) && /AC1009/.test(dxf) && /EOF$/.test(dxf));
});
test('kontrollruten er 50 × 50 mm og ligger på et ark som skrives ut', () => {
  for (const id of Object.keys(k.MALER)) {
    const g = tegn(k.brukMal(k.standardState(), id), 'A4'), q = g.kontroll;
    assert.equal(q.s, 50);
    assert.ok(g.fliser.some((f) => q.x >= f.x && q.y >= f.y && q.x + 50 <= f.x + f.w && q.y + 50 <= f.y + f.h), id);
  }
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
test('design med dybde eller glidelås åpnes på nivået Erfaren', () => {
  const nivaa = (...e) => k.lesDesignfil(JSON.stringify(k.lag(...e))).nivaa;
  assert.equal(nivaa(['base.type', 'glidelaas']), 'erfaren');
  assert.equal(nivaa(['base.dybde', 30]), 'erfaren');
  assert.equal(nivaa(['base.type', 'konvolutt']), 'nybegynner');
  assert.equal(k.FELT.find((f) => f.sti === 'base.dybde').avansert, true);
});
