const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const B = k.MOTIVBIBLIOTEK, ider = Object.keys(B);
/* måler et motiv alene i en ramme, med appens egen broderikode */
function maal(id, h, type) {
  const m = k.motivLinjer(id, h), s = k.lag(['details.motiv.type', id], ['details.metode.motiv', 'broderi'], ['details.brosting.motiv', k.brosting(type)]);
  const r = { p: [0, 0], w: m.w, h: m.h, snudd: false, lag: [{ type: 'motiv', linjer: m.linjer }] }, v = k.broderiVurdering(s, { rammer: [r] });
  return { grad: v.grad, klipp: v.klipp, ok: k.broderiOrdre(s, r).every((o) => Number.isInteger(o[1]) && Number.isInteger(o[2])) };
}
test('Motivbiblioteket: gruppe, navn, og gyldige tall', () => {
  assert.ok(ider.length > 150 && Object.keys(k.MOTIV).every((n) => !B[n]));
  for (const id of ider) {
    const m = B[id]; assert.ok(k.MOTIVGRUPPER[m.gruppe] && m.navn && k.motivGruppe(id), id); assert.doesNotMatch(m.navn, /pung/i);
    for (const hva of ['strek', 'loep']) for (const l of k.bibliotekLinjer(id, hva)) assert.ok(l.length > 1 && l.flat().every((v) => Number.isInteger(v)), id);
  }
});
test('Motivbiblioteket: broderiklart fra minste høyde, med få hopp', () => {
  for (const id of ider) {
    const v = k.versal(id); for (const h of [B[id].minst, 40, 60].filter((x) => x >= B[id].minst)) { const t = maal(id, h / v, 'loep'); assert.ok(t.grad === 0 && t.klipp <= 12 && t.ok, id + ' ' + h + JSON.stringify(t)); }
    for (const type of ['bean', 'redwork']) assert.ok(maal(id, 40, type).ok, id + type);
  }
});
test('Motiv fra biblioteket: på mønsteret, langs kanten, til vinylkutter og i delt design', async () => {
  for (const id of ['brennesle', 'katt', 'bokstav-aa', 'sakura']) {
    const s = k.lag(['nivaa', 'erfaren'], ['base.type', 'konvolutt'], ['base.bredde', 200], ['details.motiv.type', id], ['details.motiv.flate', 'bakside'], ['details.motiv.stoerrelse', 40]), m = k.bygg(s), d = m.deler.find((x) => x.motiv.length);
    assert.ok(d, id); const y = d.motiv.flat().map((p) => p[1]); assert.ok(Math.abs(Math.max(...y) - Math.min(...y) - 40 * k.versal(id)) < 0.01, id);
    assert.ok(k.motivTilKutter(s, false).former > 0, id);
    assert.equal(k.rensState(JSON.parse(JSON.stringify(s))).details.motiv.type, id);
    const r = k.lag(['nivaa', 'erfaren'], ['details.pynt.type', 'motiv'], ['details.pynt.motiv', id], ['details.pynt.bredde', 20]), q = k.bygg(r).deler[0]; assert.ok(q.pynt.length > 5, id);
    q.pynt.flat().forEach((p) => assert.ok(k.innenforPoly(q.soemPoly, p[0], p[1]) && k.avstandTilOmriss(p, q.soemPoly) > 3, id));
  }
});
test('Motiver: Nybegynner har et lite utvalg, og rådet om høyde kommer under minste mål', () => {
  const f = k.FELT.find((x) => x.sti === 'details.motiv.type'), s = k.standardState(), vist = () => Object.keys(f.valg).filter((n) => !f.skjulValg(s).includes(n)).length;
  s.nivaa = 'nybegynner'; const faa = vist(); s.nivaa = 'erfaren'; assert.ok(faa < 26 && vist() > 160);
  s.details.metode.motiv = 'broderi'; s.details.motiv.type = 'ekorn'; s.details.motiv.stoerrelse = 30; const h = k.FELT.find((x) => x.sti === 'details.motiv.stoerrelse');
  assert.match(h.varsel(s), /4,5 cm/); f.etter(s); assert.equal(s.details.motiv.stoerrelse, 45); assert.equal(h.varsel(s), '');
});
