const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), k = require('./kjerne.js');
const les = (n) => fs.readFileSync(path.join(__dirname, '..', n), 'utf8');

test('appen heter UrticaOpenPouch overalt der brukeren ser navnet', () => {
  assert.equal(k.APPNAVN, 'UrticaOpenPouch'); assert.match(les('UrticaOpenPouch.html'), /<title>UrticaOpenPouch<\/title>/);
  for (const n of ['UrticaOpenPouch.html', 'index.html', 'last-ned.html', 'README.md', 'wiki/Home.md']) assert.doesNotMatch(les(n), /Urtica OpenPouchDesigner/, n);
  const g = k.utskriftTegning(k.standardState()), pdf = k.genererPDF(g, { flislagt: true, format: 'A4', sy: k.syveiledning(k.standardState()) });
  assert.match(k.genererSVGFraTegning(g, {}), /UrticaOpenPouch/); assert.doesNotMatch(pdf + k.genererSVGFraTegning(g, {}) + k.genererDXF(g, {}), /Urtica OpenPouchDesigner/);
});

test('designfiler og nettleserlageret har fortsatt det gamle navnet, så gamle design åpnes', () => {
  assert.equal(k.APP_ID, 'urtica-openpouchdesigner'); assert.match(les('UrticaOpenPouch.html'), /LAGER = 'urtica-openpouchdesigner-design'/);
});

test('siden med det gamle filnavnet sender videre med alt som står etter adressen', () => {
  assert.match(les('Urtica_OpenPouchDesigner.html'), /location\.replace\("UrticaOpenPouch\.html" \+ location\.search \+ location\.hash\)/);
});
