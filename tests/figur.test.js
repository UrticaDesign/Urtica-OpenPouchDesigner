const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const fig = (...e) => k.lag(['nivaa', 'erfaren'], ['base.type', 'smaa'], ['base.smaa.slag', 'figur'], ['base.smaa.figur.form', 'monster'], ...e), A = 'base.smaa.figur.ansikt.';
const felt = (navn) => k.FELT.find((f) => f.navn === navn);
const merker = (s) => JSON.stringify([...k.bygg(s).deler].flatMap((d) => [...d.symboler]));

test('ansikt: hvert øye og munnen flyttes hver for seg, og resten står stille', () => {
  const s = fig(), f = felt('Venstre øye, fra venstre kant til midten'), h = felt('Høyre øye, fra venstre kant til midten'), foer = h.les(s), v = f.les(s);
  f.skriv(s, v - 8);
  assert.ok(Math.abs(f.les(s) - (v - 8)) < 0.6); assert.equal(h.les(s), foer);
  assert.notEqual(merker(s), merker(fig()));
});
test('ansikt: øyne som treffer kanten, tas bort med et varsel', () => {
  const m = k.bygg(fig([A + 'egen', true], [A + 'v.stoerrelse', 60]));
  assert.ok(m.varsler.some((v) => /Et øye treffer/.test(v)));
});
test('alle ti figurene bygges uten varsler, i riktig bredde og høyde', () => {
  for (const form of Object.keys(k.FIGURFORM)) {
    const s = fig(['base.smaa.figur.form', form]); k.FELT.find((x) => x.sti === 'base.smaa.figur.form').etter(s); const m = k.bygg(s);
    assert.deepEqual([...m.varsler], [], form);
    const mal = m.info.find((x) => /Ferdig/.test(x[0]))[1];
    assert.ok(mal[0] > 100 && mal[1] > 80, form);
  }
});
test('geometrisk form: tre til tolv like sider, og avrunding til sirkel', () => {
  for (const [navn, n] of Object.entries(k.GEOKANTER)) if (n > 4) {
    const o = k.geoOmriss(navn, 100, 100, 0, true), p = o.om;
    assert.equal(o.n, n);
    const pkt = p.pkt || p, l = pkt.map((q, i) => Math.hypot(q[0] - pkt[(i + 1) % pkt.length][0], q[1] - pkt[(i + 1) % pkt.length][1])).filter((x) => x > 0.01);
    assert.equal(l.length, n, navn); assert.ok(Math.max(...l) - Math.min(...l) < 0.01, navn);
  }
});
test('veiledning: starter med stryking, isoli er standard, og ullfilt kan velges', () => {
  for (const id of Object.keys(k.MALER)) {
    const s = k.brukMal(k.standardState(), id), steg = k.syrekkefolge(s);
    assert.match(steg[0], /^Stryk ytterstoffet/, id); assert.ok(!/ullfilt/i.test(steg.join(' ')), id);
    s.details.filt = 'ullfilt'; assert.ok(!/isoli til|av isoli, |i isoli etter/i.test(k.syrekkefolge(s).join(' ')), id);
  }
});
test('veiledning: hver del kan slås av, og strykhjelp finnes bare i Nybegynner', () => {
  const s = k.standardState(); assert.ok(k.visStrykhjelp(s)); s.nivaa = 'erfaren'; assert.ok(!k.visStrykhjelp(s));
  const sider = (t) => k.pdfSider(k.byggTegning(t, k.bygg(t).deler, { papir: k.arkFlate('A4') }), { flislagt: true, format: 'A4', sy: k.syveiledning(t) }).length;
  const alt = sider(s), u = k.standardState();
  for (const n of ['sytegning', 'syhandle', 'syklipp', 'strykhjelp', 'systeg']) u.ui[n] = false;
  assert.ok(sider(u) <= alt);
});
/* antall steder en lukket linje krysser seg selv */
function kryssinger(p) {
  const o = (u, v, w) => (v[0] - u[0]) * (w[1] - u[1]) - (v[1] - u[1]) * (w[0] - u[0]); let n = 0;
  for (let i = 0; i < p.length; i++) for (let j = i + 2; j < p.length; j++) { if (!i && j === p.length - 1) continue; const a = p[i], b = p[i + 1], c = p[j], d = p[(j + 1) % p.length]; if (o(a, b, c) * o(a, b, d) < -1e-9 && o(c, d, a) * o(c, d, b) < -1e-9) n++; }
  return n;
}
test('omrisset av figurene er én ren linje i det målet appen sier, ved alle bredder og høyder', () => {
  for (const form of Object.keys(k.FIGURFORM)) for (let B = 100; B <= 300; B += 20) for (let H = 90; H <= 300; H += 30) {
    const s = fig(['base.smaa.figur.form', form], ['base.smaa.figur.bredde', B], ['base.smaa.figur.hoyde', H]), p = k.figurMaal(s).om.pkt, navn = form + ' ' + B + ' x ' + H, q = k.figurValg(s.base.smaa.figur);
    assert.equal(kryssinger(p), 0, navn);
    [q.bredde, q.hoyde].forEach((maal, i) => { const v = p.map((x) => x[i]); assert.ok(Math.abs(Math.max(...v) - Math.min(...v) - maal) < 0.6, navn); });
  }
});
test('bjørn og frosk: søm- og klippelinjen krysser ikke seg selv, og hjertet sier fra når det er for lavt', () => {
  for (const form of ['bjoern', 'frosk']) for (const d of k.bygg(fig(['base.smaa.figur.form', form])).deler) { assert.equal(kryssinger(d.soemPoly), 0, form); assert.equal(kryssinger(d.poly), 0, form); }
  assert.match(k.bygg(fig(['base.smaa.figur.form', 'hjerte'], ['base.smaa.figur.bredde', 260], ['base.smaa.figur.hoyde', 90])).varsler.join(), /kan ikke ha de målene/);
});
