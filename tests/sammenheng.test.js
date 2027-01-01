const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const kopi = (o) => JSON.parse(JSON.stringify(o));
const start = k.standardState(); start.nivaa = 'erfaren';
const modell = (n) => k.modellDesign(start, k.alleModeller().find((m) => (m.mal || m.type) === n));
const felt = (sti) => k.FELT.find((f) => f.sti === sti);
const alt = (s) => JSON.stringify(k.bygg(s)) + JSON.stringify(k.syrekkefolge(s));

test('alle munner får plass på alle figurer med glidelås', () => {
  const munn = k.FELT.find((f) => /ansikt\.munn\.form$/.test(f.sti)), form = felt('base.smaa.figur.form');
  for (const n of Object.keys(form.valg)) {
    const s = modell('laasfigur'); k.feltSkriv(s, form, n); if (form.etter) form.etter(s);
    for (const v of Object.keys(munn.valg)) {
      const q = kopi(s); k.feltSkriv(q, munn, v);
      assert.ok(!k.bygg(q).varsler.some((x) => /^Munnen/.test(x)), n + ' ' + v);
    }
  }
});
test('felt om sømrom, vrengeåpning, lommer og glider vises bare der de gjør noe', () => {
  for (const sti of ['base.soemrom', 'base.vrengeaapning', 'base.vrengeplass', 'base.snorepose.lommer', 'details.laas.lukk', 'details.biter.type']) {
    const f = felt(sti);
    for (const m of k.alleModeller()) {
      const s = k.modellDesign(start, m); if (!k.feltSynes(s, f)) continue;
      const foer = alt(s), valg = f.valg ? Object.keys(f.valg).map((v) => f.tall ? Number(v) : v) : [k.feltMin(s, f), k.feltMaks(s, f), 60];
      assert.ok(valg.some((v) => { const q = kopi(s); k.settSti(q, sti, v); return alt(q) !== foer; }), sti + ' på ' + (m.mal || m.type));
    }
  }
});
test('stropper som kom med remmen, går når remmen går, men brukerens egne blir', () => {
  const rem = felt('details.stropp.type'), plass = felt('details.fester.plass'), sett = (s, f, v) => { k.feltSkriv(s, f, v); f.etter(s); };
  let s = kopi(start); sett(s, rem, 'skulder'); assert.equal(s.details.fester.plass, 'begge');
  sett(s, rem, 'haandhekte'); assert.equal(s.details.fester.plass, 'hoyre'); sett(s, rem, 'ingen'); assert.equal(s.details.fester.plass, 'ingen');
  s = kopi(start); sett(s, plass, 'venstre'); sett(s, rem, 'haandhekte'); sett(s, rem, 'ingen'); assert.equal(s.details.fester.plass, 'venstre');
});
test('uten fôr på glidelåsen følger ikke med til modeller som alltid har fôr', () => {
  const s = modell('glidelaas'); s.details.for.paa = false; k.byttBase(s, 'klaff');
  assert.equal(s.details.for.paa, true); assert.match(k.syrekkefolge(s)[0], /og fôret/);
});
test('hemmelig lomme bak en lomme krever en påsatt lomme', () => {
  const f = felt('details.hemmelig.type'), s = kopi(start);
  assert.ok(f.liten(s).bak); s.details.lomme.type = 'innerlomme'; assert.ok(!f.liten(s).bak);
});
test('motstykket til lukkingen treffer klaffen, også når forsiden er lavere enn baksiden', () => {
  for (const pst of [100, 80]) for (const type of ['magnet', 'trykknapp']) {
    const s = kopi(start); s.base.klaff.forsideProsent = pst; s.details.lukning.type = type;
    const m = k.klaffMaal(s), y = k.bygg(s).deler[0].symboler.filter((x) => x.type === 'knapp').map((x) => x.p[1]);
    assert.equal(y.length, 2); assert.ok(Math.abs((m.K - y[0]) - (m.H + m.yF - y[1])) < 0.2, type + ' ' + pst);
  }
});
test('figuren viser lukkingen, snorendene og hempene, og tabellen har tingene i rullen', () => {
  const ulik = (n, sti, a, b) => { const s = modell(n), q = kopi(s); k.settSti(s, sti, a); k.settSti(q, sti, b); assert.notEqual(JSON.stringify(k.ferdigFigur(s)), JSON.stringify(k.ferdigFigur(q)), n + ' ' + sti); };
  ulik('klaff', 'details.lukning.type', 'trykknapp', 'ingen'); ulik('konvolutt', 'details.lukning.type', 'trykknapp', 'knyte'); ulik('rull', 'details.lukning.type', 'knyte', 'spenne');
  ulik('snorepose', 'base.snorepose.ende', 'knute', 'dusk'); ulik('snorepose', 'base.snorepose.oppheng', true, false); ulik('boks', 'base.boks.hempe', true, false);
  assert.ok(k.maalfelter(modell('rull')).some((g) => g.gr === 'innhold' && g.l.length));
});
