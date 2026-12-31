const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const koder = Object.keys(k.SPRAAKNAVN).filter((x) => x !== 'nb');
const tell = (s, tegn) => s.split(tegn).length;

test('språk: like mange tall og ord i hver oversettelse, og bare tegn som PDF-en kan vise', () => {
  assert.deepEqual(koder.sort(), ['da', 'de', 'en', 'sv']);
  const antall = Object.keys(k.ORDLISTER.da).length;
  for (const kode of koder) {
    assert.equal(Object.keys(k.ORDLISTER[kode]).length, antall, kode);
    for (const [n, v] of Object.entries(k.ORDLISTER[kode])) {
      assert.ok(tell(n, '#') === tell(v, '#') && tell(n, '{}') === tell(v, '{}'), kode + ': ' + n);
      assert.match(v, /^[\x20-\x7e\xa0-\xff€‚„…‘’“”•–—™Žž]*$/, kode + ': ' + n);
    }
  }
});
test('versjon: øker én gang etter nedlasting når mønsteret endres, og står i filnavn, mønster og syveiledning', () => {
  const s = k.standardState(); s.designNavn = 'Brilleetui på tur, ø';
  assert.equal(k.filstamme(s, 32), 'brilleetui-pa-tur-o-v1');
  k.sjekkVersjon(s, '2026-12-27'); k.merkVersjon(s); k.sjekkVersjon(s, '2026-12-28'); assert.equal(s.versjon.dato, '2026-12-27'); s.enhet = 'mm'; s.ui.rutenett = false; k.sjekkVersjon(s, '2026-12-28');
  assert.equal(s.versjon.nr, 1);
  s.base.bredde = 150; k.sjekkVersjon(s, '2026-12-28'); s.base.bredde = 160; k.sjekkVersjon(s, '2026-12-28');
  assert.equal(s.versjon.nr, 2);
  assert.equal(k.lesDesignfil(JSON.stringify(s)).versjon.nr, 2);
  assert.ok(k.syveiledning(s).tittel.includes('Brilleetui på tur, ø v2 · 28.12.2026'));
  assert.ok(k.byggTegning(s, k.bygg(s).deler, { papir: null }).tekster.some((x) => x.str.includes('ø v2 ·')));
  s.versjon.auto = false; k.merkVersjon(s); s.base.bredde = 170; k.sjekkVersjon(s, '2026-12-28');
  assert.equal(s.versjon.nr, 2);
  k.settSti(s, 'details.sashiko.motiv', 'kikko'); s.details.metode.dekor = 'broderi';
  for (const f of k.broderiFiler(s, '20261227120000')) assert.match(f.navn, /^(brilleet-v2-2026-12-28-\d\d-[a-z-]+\.dst|LES-MEG\.txt)$/);
});
