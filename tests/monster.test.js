const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const nær = (a, b, hva) => assert.ok(Math.abs(a - b) <= 0.1, `${hva}: ${a}, ventet ${b}`);
const klaff = (...e) => k.lag(['base.type', 'klaff'], ['base.klaff.form', 'rett'], ...e);
const kuvert = (...e) => k.lag(['base.type', 'konvolutt'], ['base.konvolutt.overlapp', 0], ['base.konvolutt.forlengelse', 0], ...e);
const lås = (...e) => k.lag(['base.type', 'glidelaas'], ['base.glidelaas.plass', 'kant'], ['base.bredde', 200], ['base.hoyde', 120], ...e);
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
  const m = k.bygg(lås(['base.glidelaas.firkant', 30], ['base.glidelaas.form', 'innsydd'], ['base.glidelaas.hjorner', 'klipp']));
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

test('skrå klaff kan avrundes, like eller ulike hjørner, og 0 gir skarpe hjørner', () => {
  const buer = (...e) => k.bygg(klaff(['base.klaff.form', 'skraa'], ...e)).deler[0].omriss.buer.map((b) => b.r);
  assert.deepEqual([...buer(['base.klaff.radiusV', 0])], []);
  assert.deepEqual([...buer(['base.klaff.radiusV', 20])], [20, 20]);
  assert.deepEqual([...buer(['base.klaff.symmetrisk', false], ['base.klaff.radiusV', 10], ['base.klaff.radiusH', 30])], [30, 10]); /* mønsteret er speilvendt av den ferdige klaffen */
  assert.ok(buehakk(klaff(['base.klaff.form', 'skraa'], ['base.klaff.radiusV', 20])).length >= 10);
});
test('største avrunding gir alltid et gyldig omriss', () => {
  for (const form of ['rundet', 'skraa']) for (const [b, h, K] of [[120, 90, 60], [60, 200, 150], [300, 100, 40]]) for (const [v, r] of [[350, 350], [0, 350], [350, 0]]) for (const sym of [true, false]) {
    const s = klaff(['base.klaff.form', form], ['base.bredde', b], ['base.hoyde', h], ['base.klaff.hoyde', K], ['base.klaff.radiusV', v], ['base.klaff.radiusH', r], ['base.klaff.symmetrisk', sym]);
    const d = k.bygg(s).deler[0], hva = [form, b, h, K, v, r, sym].join();
    d.poly.forEach((p) => assert.ok(k.avstandTilOmriss(p, d.soemPoly) >= 9.9, hva));
    /* omrisset snur aldri tilbake på seg selv */
    const q = d.soemPoly; let sum = 0;
    q.forEach((p, i) => { const a = q[(i + q.length - 1) % q.length], c = q[(i + 1) % q.length], t = Math.atan2(k.kryss(k.minus(p, a), k.minus(c, p)), k.prikk(k.minus(p, a), k.minus(c, p))); sum += Math.abs(t); });
    nær(sum, 2 * Math.PI, hva);
  }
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
      yield k.lag(...f, ['base.type', 'glidelaas'], ['base.glidelaas.plass', 'kant'], ['base.glidelaas.firkant', Math.max(5, dybde / 2)], ['base.glidelaas.form', form], ['base.glidelaas.hjorner', hj], ['base.glidelaas.brettIBunn', br], ['base.glidelaas.dekkbredde', dk], ['base.glidelaas.radius', 200]);
    /* sidene, bunnen og hjørnene kan blandes fritt */
    for (const plass of ['midt', 'kant']) for (const form of ['flat', 'rundet', 'innsydd']) for (const sider of ['rett', 'smal', 'bred', 'ut', 'inn']) for (const bunn of ['rett', 'ut', 'inn', 'spiss']) for (const m of [10, 150])
      if (dybde === 25 && s !== 5) yield k.lag(...f, ['base.type', 'glidelaas'], ['base.glidelaas.plass', plass], ['base.glidelaas.form', form], ['base.glidelaas.sider', sider], ['base.glidelaas.bunn', bunn], ['base.glidelaas.sideMaal', m], ['base.glidelaas.bunnMaal', m], ['base.glidelaas.radius', m], ['base.glidelaas.radiusTopp', m], ['base.glidelaas.firkant', m === 10 ? 10 : 100], ['base.glidelaas.forskyv', dybde], ['base.glidelaas.skraa', m === 150 ? dybde * 2 : 0]);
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
      const steg = Math.ceil(d.poly.length / 120); /* buene har mange punkter: ta stikkprøver */
      d.poly.filter((p, i) => i % steg === 0).forEach((p) => assert.ok(k.avstandTilOmriss(p, d.soemPoly) >= s.base.soemrom - 0.1, 'klipp for nær søm: ' + hva));
      d.soemPoly.filter((p, i) => i % steg === 0).forEach((p) => assert.ok(k.innenforPoly(d.poly, p[0], p[1]), 'søm utenfor klipp: ' + hva));
      d.symboler.forEach((q) => assert.ok(q.p.every(Number.isFinite), hva));
    }
    m.par.forEach((p) => assert.ok(Math.abs(p.a - p.b) <= 0.5 || m.varsler.length, hva));
  }
  assert.ok(n > 3000);
});
test('kortremsen brettes til riktig høyde, og hver kortlomme er 50 mm dyp', () => {
  for (let n = 1; n <= 4; n++) for (const h of [90, 120]) {
    const r = k.kortremse(n, h);
    let y = 0; const steder = r.lengder.map((l, i) => (y += i % 2 ? -l : l));
    nær(steder.at(-1), h, 'ferdig høyde');
    for (let i = 0; i < n; i++) nær(steder[2 * i] - steder[2 * i + 1], 50, 'dybde');
    nær(r.sum, r.lengder.reduce((a, b) => a + b, 0), 'lengde');
  }
});
test('kortlommebok 105 × 95 med 3 lommer og seddelrom', () => {
  const m = k.bygg(k.brukMal(k.standardState(), 'kortlommebok')), [ut, inn, kort] = m.deler;
  nær(ut.b.w, 230, 'ytter, bredde'); nær(ut.b.h, 115, 'ytter, høyde');
  nær(inn.b.h, 190, 'innerdel, høyde'); nær(kort.b.w, 120, 'kortdel, bredde');
  /* 61 + 3 × 50 + 2 × 62 + 50, pluss sømrom */
  nær(kort.b.h, 61 + 150 + 124 + 50 + 20, 'kortdel, lengde');
});
test('stropp brettes i fire, og lange remser klippes uten mønster', () => {
  const s = lås(['details.stropp.type', 'haandsoem'], ['details.fester.plass', 'begge'], ['details.stropp.bredde', 20]), d = k.bygg(s).deler;
  const st = d.find((x) => x.id === 'stropp');
  nær(st.b.w, 80, 'bredde'); nær(st.b.h, 380, 'lengde');
  assert.equal(d.find((x) => x.id === 'fane').klippTekst, 'Klipp 2x ytterstoff');
  s.details.stropp.type = 'skulder'; s.details.stropp.lengde = 1200;
  const m = k.bygg(s);
  assert.ok(!m.deler.some((x) => x.id === 'stropp'));
  assert.deepEqual([...m.remse.maal], [80, 1300]);
  assert.equal(m.remse.navn, 'Skulderrem');
});
test('endestykker gjør glidelåsen 10 mm kortere enn bredden', () => {
  const m = k.bygg(lås(['base.glidelaas.endestykker', true])), e = m.deler.find((d) => d.id === 'endestykke');
  assert.equal(m.info[1][1][0], 190); nær(e.b.w, 32, 'bredde'); nær(e.b.h, 40, 'lengde');
});
test('quiltesømmene holder avstanden og ligger innenfor sømmen', () => {
  for (const type of Object.keys(k.BASENAVN)) for (const linjer of ['ruter', 'skraa', 'loddrett', 'vannrett']) {
    const d = k.bygg(k.lag(['base.type', type], ['details.dekor.linjer', linjer])).deler[0];
    assert.ok(d.vattelinjer.length > 1, type + linjer);
    d.vattelinjer.forEach(([a, b]) => assert.ok(k.innenforPoly(d.soemPoly, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2), type + linjer));
  }
});
test('lomme og dekorfelt ligger innenfor sømmen, ellers kommer det et varsel', () => {
  let ok = 0, varslet = 0;
  for (const type of ['klaff', 'konvolutt', 'glidelaas']) for (const [b, h] of [[60, 60], [120, 90], [240, 200]]) for (const l of ['innerlomme', 'kortlommer']) for (const form of ['flat', 'rundet', 'innsydd']) {
    const m = k.bygg(k.lag(['base.type', type], ['base.bredde', b], ['base.hoyde', h], ['base.dybde', 40], ['base.glidelaas.form', form], ['details.lomme.type', l], ['details.dekor.felt', 'r100']));
    if (m.varsler.length) { varslet++; continue; }
    ok++;
    const d = m.deler[0], o = d.symboler.filter((q) => q.type === 'omriss');
    assert.equal(o.length, 2);
    o.forEach((q) => assert.ok(k.innenforPoly(d.soemPoly, q.p[0] - q.w / 2 + 1, q.p[1] + q.h / 2 - 1)));
  }
  assert.ok(ok >= 12 && varslet >= 6, `${ok} uten varsel, ${varslet} med`);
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

test('skrå klaff kan formes fritt: like lang som valgt, gyldig omriss og klipp i buene', () => {
  for (const [b, K] of [[120, 60], [60, 150], [300, 40]]) for (const lavest of [0, 30, 50, 98, 100]) for (const [v, h] of [[60, 60], [10, 100], [100, 40]])
    for (const kant of ['rett', 'ut', 'inn']) for (const bue of [40, 100]) for (const [r, sym] of [[0, true], [350, true], [350, false], [15, true]]) {
      const hva = [b, K, lavest, v, h, kant, bue, r, sym].join();
      const s = klaff(['base.klaff.form', 'skraa'], ['base.bredde', b], ['base.hoyde', 160], ['base.klaff.hoyde', K], ['base.klaff.skraaLavest', lavest], ['base.klaff.skraaV', v], ['base.klaff.skraaH', h],
        ['base.klaff.skraaKant', kant], ['base.klaff.skraaBue', bue], ['base.klaff.radiusV', r], ['base.klaff.radiusH', r], ['base.klaff.radiusL', r], ['base.klaff.symmetrisk', sym]);
      const d = k.bygg(s).deler[0], q = d.soemPoly, y = q.map((p) => p[1]), x = q.map((p) => p[0]);
      assert.ok(q.flat().every(Number.isFinite), hva);
      nær(Math.max(...x) - Math.min(...x), b, hva);
      const lengde = K + 320 - (Math.max(...y) - Math.min(...y));
      assert.ok(lengde > -0.1 && (r || lengde < 0.1), hva + ' lengde ' + lengde);
      d.poly.forEach((p) => assert.ok(k.avstandTilOmriss(p, q) >= 9.8, hva));
      /* omrisset går rundt akkurat én gang uten å krysse seg selv */
      let sum = 0; q.forEach((p, i) => { const a = q[(i + q.length - 1) % q.length], c = q[(i + 1) % q.length]; const t = Math.atan2(k.kryss(k.minus(p, a), k.minus(c, p)), k.prikk(k.minus(p, a), k.minus(c, p))); sum += t; assert.ok(Math.abs(t) < 3, hva); });
      nær(sum, 2 * Math.PI, hva);
      if (kant === 'inn' && bue === 100 && b >= 120) assert.ok(d.omriss.innover.length > 0, hva);
    }
});
test('lukkingen følger det laveste punktet på en skrå klaff', () => {
  const m = k.bygg(klaff(['base.klaff.form', 'skraa'], ['base.klaff.skraaLavest', 30])), d = m.deler[0], kn = d.symboler.filter((s) => s.type === 'knapp');
  kn.forEach((s) => nær(s.p[0] - d.soem.x, 84, 'plass'));
  assert.ok(k.avstandTilOmriss(kn[0].p, d.soemPoly) >= 11);
});
test('3D: mønsteret brettes til de ferdige målene, og klaffen er lengst på samme side som i figuren', () => {
  const ramme = (f) => [0, 1, 2].map((i) => { const v = f.flater.flatMap((x) => x.p.map((p) => p[i])); return [Math.min(...v), Math.max(...v)]; });
  let r = ramme(k.figur3D(klaff(['base.dybde', 40], ['base.bredde', 200], ['base.hoyde', 150], ['base.klaff.hoyde', 100]), 0));
  nær(r[0][1] - r[0][0], 200, 'bredde'); nær(r[1][1], 150, 'bunn'); assert.ok(r[2][0] > -0.1 && r[2][1] > 40 && r[2][1] < 45);
  r = ramme(k.figur3D(k.lag(['base.type', 'konvolutt']), 0));
  nær(r[0][1] - r[0][0], 120, 'konvolutt'); nær(r[1][1] - r[1][0], 90, 'konvolutt');
  r = ramme(k.figur3D(k.lag(['base.type', 'konvolutt']), 1)); nær(r[0][1] - r[0][0], 240, 'flat'); nær(r[2][1], 0, 'flat');
  const s = klaff(['base.klaff.form', 'skraa'], ['base.klaff.skraaLavest', 80], ['base.klaff.radiusV', 0]), dypest = (l) => l.reduce((a, b) => (b[1] > a[1] ? b : a))[0];
  nær(dypest(k.ferdigFigur(s).flater[1]), 96, 'figur'); nær(dypest(k.figur3D(s, 0).flater[2].p), 96, '3D');
  for (const mal of Object.keys(k.MALER)) for (const a of [0, 0.5, 1]) {
    const st = k.brukMal(k.standardState(), mal); k.settSti(st, 'details.sashiko.motiv', 'kikko');
    const f = k.figur3D(st, a);
    assert.ok(f.flater.length > 1 && f.linjer.some((l) => l.farge === 'sashiko' || l.farge === 'laas') || st.base.type === 'rull', mal);
    f.flater.forEach((x) => assert.ok(x.p.flat().every(Number.isFinite) && Math.abs(Math.hypot(...x.n) - 1) < 1e-6, mal));
  }
});

test('glidelås rundt to og tre sider: delene, bretten og låsens lengde', () => {
  const b = (plass, ...e) => k.bygg(k.lag(['base.type', 'glidelaas'], ['base.bredde', 200], ['base.hoyde', 110], ['base.glidelaas.plass', plass], ...e));
  /* 10 mm synlig lås: 5 mm tas av hver kant med lås */
  let m = b('tre'); assert.deepEqual([m.deler[0].b.w, m.deler[0].b.h].map(Math.round), [190 + 20, 210 + 20]);
  nær(m.info[1][1][0], Math.ceil(2 * (110 - 10 - 30) + Math.PI * 30 + 200 - 60) + 20, 'lås');
  assert.equal(m.deler[0].omriss.buer.length, 4);
  m = b('to'); assert.deepEqual([m.deler[0].b.w, m.deler[0].b.h].map(Math.round), [390 + 20, 105 + 20]);
  assert.equal(m.deler[0].omriss.buer.length, 2);
  assert.ok(b('tre', ['base.glidelaas.radiusRundt', 15]).varsler.some((v) => /krappe/.test(v)));
  for (const p of ['to', 'tre']) assert.ok(k.trengerErfaren(k.lag(['base.type', 'glidelaas'], ['base.glidelaas.plass', p])));
});
test('snorepose: løpegang, snor og bunn', () => {
  let m = k.bygg(k.lag(['base.type', 'snorepose'], ['base.bredde', 130], ['base.hoyde', 170]));
  nær(m.deler[0].b.h, 360, 'høyde'); nær(m.info[1][1][0], 560, 'snor');
  assert.deepEqual([...m.deler[0].loepStreker].slice(0, 4).map((l) => Math.round(l[0][1] - 10)), [12, 32, 308, 328]); /* 7 prosent av 170 mm, og 20 mm gang */
  assert.ok(!k.trengerErfaren(k.lag(['base.type', 'snorepose'])) && k.trengerErfaren(k.lag(['base.type', 'snorepose'], ['base.snorepose.bunn', 'firkant'])));
  m = k.bygg(k.lag(['base.type', 'snorepose'], ['base.bredde', 280], ['base.hoyde', 340], ['base.snorepose.bunn', 'firkant'], ['base.snorepose.firkant', 50]));
  assert.deepEqual([...m.info[0][1]], [280, 290, 100]);
  assert.deepEqual([...m.info[1][1]], [180, 100]);
});
test('bøylelommebok: stoffkanten er like lang som bøylen, og omrisset er gyldig', () => {
  for (const [br, bein, hj, ut] of [[85, 40, 10, 15], [165, 60, 15, 25], [100, 50, 40, 0], [200, 30, 0, 21], [60, 60, 25, 40]]) for (const [B, H] of [[100, 120], [230, 150], [400, 300]]) for (const bunn of [0, 30, 150]) {
    const hva = [br, bein, hj, ut, B, H, bunn].join(), m = k.bygg(k.lag(['base.type', 'boeyle'], ['base.bredde', B], ['base.hoyde', H], ['base.boeyle.bredde', br], ['base.boeyle.bein', bein], ['base.boeyle.hjorne', hj], ['base.boeyle.ut', ut], ['base.boeyle.bunn', bunn]));
    nær(m.par[0].a, m.par[0].b, hva);
    const q = m.deler[0].soemPoly; let sum = 0;
    q.forEach((p, i) => { const a = q[(i + q.length - 1) % q.length], c = q[(i + 1) % q.length]; sum += Math.atan2(k.kryss(k.minus(p, a), k.minus(c, p)), k.prikk(k.minus(p, a), k.minus(c, p))); });
    nær(sum, 2 * Math.PI, hva);
    m.deler[0].poly.forEach((p) => assert.ok(k.avstandTilOmriss(p, q) >= 9.8, hva));
  }
});
