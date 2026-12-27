const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const nær = (a, b, hva) => assert.ok(Math.abs(a - b) <= 0.1, `${hva}: ${a}, ventet ${b}`);
const klaff = (...e) => k.lag(['base.type', 'klaff'], ['base.klaff.form', 'rett'], ...e);
const kuvert = (...e) => k.lag(['base.type', 'konvolutt'], ['base.konvolutt.overlapp', 0], ['base.konvolutt.forlengelse', 0], ...e);
const lås = (...e) => k.lag(['base.type', 'glidelaas'], ['base.bredde', 200], ['base.hoyde', 120], ...e);
const buehakk = (s) => { const d = k.bygg(s).deler[0]; return k.hakkSteder(s, d.omriss, s.base.bredde); };

test('klaff: 120 × 90 med klaff 60 klippes i 140 × 260', () => {
  const d = k.bygg(klaff()).deler[0];
  nær(d.b.w, 140, 'bredde'); nær(d.b.h, 260, 'lengde');
});
test('klaff med dybde 30: 323 lang og 200 bred over sidene', () => {
  const m = k.bygg(klaff(['base.dybde', 30]));
  nær(m.deler[0].b.w, 200, 'bredde'); nær(m.deler[0].b.h, 323, 'lengde');
  const p = k.bygg(klaff(['base.dybde', 30], ['base.klaff.vinger', 'paasatt']));
  nær(p.deler[1].b.w, 50, 'side, bredde'); nær(p.deler[1].b.h, 110, 'side, høyde');
});
test('hakk: 5 per hjørne ved radius 20, 33 på en halvsirkel', () => {
  assert.equal(buehakk(klaff(['base.klaff.form', 'rundet'], ['base.klaff.radiusV', 20])).length, 10);
  assert.equal(buehakk(klaff(['base.klaff.form', 'rundet'], ['base.klaff.radiusV', 60])).length, 33);
});
test('hakk: egen avstand følges, og hakket stopper før sømmen', () => {
  const s = klaff(['base.klaff.form', 'rundet'], ['base.klaff.radiusV', 60], ['details.hakk.auto', false], ['details.hakk.avstand', 20]);
  assert.equal(buehakk(s).length, 11);
  for (const vev of ['tett', 'loes']) {
    s.details.hakk.vev = vev;
    const d = k.bygg(s).deler[0];
    d.hakk.filter((l) => l.length === 3).forEach((l) => nær(k.avstandTilOmriss(l[1], d.soemPoly), vev === 'tett' ? 2 : 3, 'luft'));
  }
});
test('konvolutt 100 × 100: søm 141,4 og klipp 161,4', () => {
  const d = k.bygg(kuvert(['base.bredde', 100], ['base.hoyde', 100])).deler[0];
  nær(k.lengde(d.omriss.pkt[0], d.omriss.pkt[1]), 70.7, 'halv søm');
  nær(k.lengde([0, 0], [d.soem.w / 2, d.soem.h / 2]), 141.4, 'søm');
  const uten = k.utvid(k.lagOmriss([[100, 0], [200, 100], [100, 200], [0, 100]]).pkt, 10);
  nær(k.lengde(uten[0], uten[1]), 161.4, 'klipp');
});
test('konvolutt 110 × 80: 220 × 160, og kantene som sys er like', () => {
  const m = k.bygg(kuvert(['base.bredde', 110], ['base.hoyde', 80]));
  nær(m.deler[0].soem.w, 220, 'bredde'); nær(m.deler[0].soem.h, 160, 'høyde');
  nær(m.par[0].a, 68, 'bunnklaff'); nær(m.par[0].b, 68, 'side');
});
test('glidelås 200 × 120: stykker på 220 × 135, og låsen minst 220', () => {
  const m = k.bygg(lås());
  nær(m.deler[0].b.w, 220, 'bredde'); nær(m.deler[0].b.h, 135, 'høyde');
  assert.equal(m.info.find((i) => i[0].startsWith('Glidelås'))[1][0], 220);
  assert.match(m.deler[0].klippTekst, /2x ytterstoff \+ 2x fôr/);
});
test('glidelås med dybde 60: utklipp 30 × 30, bunn 140 × 60, høyde 90', () => {
  const m = k.bygg(lås(['base.dybde', 60], ['base.glidelaas.form', 'innsydd'], ['base.glidelaas.hjorner', 'klipp']));
  assert.equal(m.utklipp, 30);
  assert.deepEqual([...m.info.find((i) => i[0] === 'Bunnen')[1]], [140, 60]);
  assert.deepEqual([...m.info[0][1]], [200, 90, 60]);
  /* klippekanten ligger D/2 fra klippehjørnet, som i planen */
  const d = m.deler[0];
  assert.ok(d.poly.some((p) => Math.abs(p[0] - (d.b.w - 30)) < 0.1 && Math.abs(p[1] - (d.b.h - 30)) < 0.1));
});
test('dekkant: bare baksiden forlenges, med to ganger bredden', () => {
  const m = k.bygg(lås(['base.glidelaas.dekkbredde', 12]));
  nær(m.deler[0].b.h - m.deler[1].b.h, 24, 'forlengelse');
});

/* Alle former ved ytterpunktene */
function* alle() {
  const maal = [[40, 40], [400, 350], [40, 350], [400, 40], [120, 90]];
  for (const [b, h] of maal) for (const s of [5, 10, 20]) for (const dybde of [0, 25, 150]) {
    const f = [['base.bredde', b], ['base.hoyde', h], ['base.soemrom', s], ['base.dybde', dybde]];
    for (const form of ['rett', 'rundet', 'spiss', 'skraa']) for (const K of [0, 10, 60, 350]) for (const v of ['integrert', 'paasatt'])
      yield k.lag(...f, ['base.klaff.form', form], ['base.klaff.hoyde', K], ['base.klaff.vinger', v], ['base.klaff.forsideProsent', v === 'integrert' ? 100 : 60]);
    for (const e of [0, 25, 80]) for (const o of [0, 10, 40]) for (const tf of ['spiss', 'rundet', 'avkortet']) for (const sa of [0, 40])
      yield k.lag(...f, ['base.type', 'konvolutt'], ['base.konvolutt.forlengelse', e], ['base.konvolutt.overlapp', o], ['base.konvolutt.toppform', tf], ['base.konvolutt.sideAvkort', sa]);
    for (const form of ['flat', 'rundet', 'innsydd', 'tetraeder']) for (const hj of ['strek', 'klipp']) for (const br of [true, false]) for (const dk of [0, 12])
      yield k.lag(...f, ['base.type', 'glidelaas'], ['base.glidelaas.form', form], ['base.glidelaas.hjorner', hj], ['base.glidelaas.brettIBunn', br], ['base.glidelaas.dekkbredde', dk], ['base.glidelaas.radius', 200]);
  }
}
test('klippelinjen ligger alltid utenfor sømlinjen med riktig sømrom', () => {
  let n = 0;
  for (const s of alle()) {
    const m = k.bygg(s), hva = JSON.stringify(s.base);
    for (const d of m.deler) {
      n++;
      assert.ok(d.poly.flat().concat(d.soemPoly.flat()).every(Number.isFinite), hva);
      if (m.varsler.length) continue; /* umulige mål varsles til brukeren */
      d.poly.forEach((p) => assert.ok(k.avstandTilOmriss(p, d.soemPoly) >= s.base.soemrom - 0.1, 'klipp for nær søm: ' + hva));
      d.soemPoly.forEach((p) => assert.ok(k.innenforPoly(d.poly, p[0], p[1]), 'søm utenfor klipp: ' + hva));
      d.symboler.forEach((q) => assert.ok(q.p.every(Number.isFinite), hva));
    }
    m.par.forEach((p) => assert.ok(Math.abs(p.a - p.b) <= 0.5 || m.varsler.length, hva));
  }
  assert.ok(n > 3000);
});
test('malene gir ingen varsler', () => {
  for (const id of Object.keys(k.MALER)) assert.deepEqual([...k.bygg(k.brukMal(k.standardState(), id)).varsler].filter((v) => !/Glidelås er vanskelig/.test(v)), [], id);
});
test('lukkingen på klaffen treffer motstykket når lommeboken lukkes', () => {
  for (const F of [100, 80]) {
    const s = klaff(['base.dybde', 20], ['base.klaff.forsideProsent', F], ['base.klaff.vinger', 'paasatt']), m = k.klaffMaal(s), d = k.bygg(s).deler[0];
    const [a, b] = d.symboler.filter((q) => q.type === 'knapp').map((q) => q.p[1] - d.soem.y);
    /* avstand fra toppen av lommeboken, målt på klaffen og på forsiden */
    nær(m.K - a, (m.H - m.F) + (m.yE - b), 'lukking');
  }
});
