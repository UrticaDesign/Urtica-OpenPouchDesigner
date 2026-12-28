const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const ny = () => { const s = k.standardState(); s.nivaa = 'erfaren'; return k.brukMal(s, 'maanepose'); };

test('Måneposen starter ferdig utregnet, uten pynt og varsler', () => {
  const s = ny(), foer = JSON.stringify(s.base); assert.equal(k.erMaanepose(s), true); assert.equal(s.details.motiv.type, 'ingen');
  assert.equal(k.bygg(s).varsler.length, 0); k.settMaane(s); assert.equal(JSON.stringify(s.base), foer);
});

test('alt som kan velges oppi, får plass', () => {
  for (const st of ['vanlig', 'natt']) for (let b = 0; b <= 8; b++) for (let t = 0; t <= 6; t++) for (const hylse of [true, false]) {
    const s = ny(), m = s.details.maane; if (!b && !t) continue; Object.assign(m, { bind: b, tampong: t, hylse, stoerrelse: st }); k.settMaane(s);
    const navn = [st, b, t, hylse].join(), l = s.details.lomme;
    assert.deepEqual(Array.from(k.bygg(s).varsler, (v) => v.tekst || v), [], navn);
    if (t) { assert.equal(l.rom, t, navn); assert.ok(l.bredde / t >= 25, navn + ': hver tampong er opptil 17 mm tykk'); assert.ok(s.base.hoyde >= (hylse ? 127 : 0), navn); }
  }
});

test('måne, rød dråpe og rød stjerne kan velges på klaffen', () => {
  ['maane', 'draape', 'stjerne'].forEach((p) => {
    const s = ny(); k.settMaanePynt(s, p); assert.equal(k.bygg(s).deler.reduce((n, d) => n + d.motiv.length, 0) > 0, true, p); assert.equal(k.bygg(s).varsler.length, 0, p);
  });
});

test('en påsatt lomme kan deles i rom, og bare den', () => {
  const s = k.lag(['details.lomme.type', 'innerlomme']); s.nivaa = 'erfaren'; const L = () => k.romlinjer(s, 'lomme', k.lommeMaal(s, 'lomme'));
  assert.equal(L().length, 0); s.details.lomme.rom = 3; const l = L(); assert.equal(l.length, 2); assert.ok(Math.abs(l[0] + l[1]) < 1e-9);
  assert.ok(k.syveiledning(s).steg.some((x) => /delt i 3 rom/.test(x)));
  s.details.lomme.type = 'kort'; assert.equal(k.kanDeles(s, 'lomme'), false);
});
