const test = require('node:test');
const assert = require('node:assert/strict');
const k = require('./kjerne.js');

const med = k.lag;
const sider = (pdf) => pdf.match(/\/Type \/Page /g).length;
const tegn = (s, opts) => k.byggTegning(s, k.bygg(s).deler, { papir: null, kontrollrute: true, maalSjekk: true, ...opts });

test('syveiledningen kan tas med eller slås av, i alle maler', () => {
  for (const mal of Object.keys(k.MALER)) {
    const s = k.brukMal(k.standardState(), mal), sy = k.syveiledning(s), g = tegn(s);
    assert.ok(sy.steg.length > 2 && sy.deler.length > 0, mal);
    assert.ok(!/undefined|NaN/.test(JSON.stringify(sy)), mal);
    assert.equal(sider(k.genererPDF(g, { flislagt: false })), 1);
    assert.equal(sider(k.genererPDF(g, { flislagt: false, sy })), 2);
  }
});

test('projektorfilen har svart bakgrunn, rutenett på 50 mm og valgt linjetykkelse', () => {
  const g = tegn(med(), { mork: true, strek: 2, grid: 50 }), svg = k.genererSVGFraTegning(g, { grid: true });
  assert.match(svg, /fill="#000000"/);
  assert.match(svg, /stroke-width="2"/);
  const x = g.lagLinjer['layer-grid'].filter((l) => l.p[0][0] === l.p[1][0]).map((l) => l.p[0][0]);
  assert.ok(x.length > 1);
  x.slice(1).forEach((v, i) => assert.ok(Math.abs(v - x[i] - 50) < 1e-9));
});

test('firkanten i hjørnene er like bred som høy, og styrer dybden', () => {
  for (const c of [10, 25, 40]) {
    const s = med(['base.type', 'glidelaas'], ['base.glidelaas.plass', 'kant'], ['base.bredde', 200], ['base.hoyde', 150], ['base.glidelaas.form', 'innsydd'], ['base.glidelaas.firkant', c]);
    const m = k.bygg(s);
    assert.equal(m.utklipp, c);
    assert.deepEqual([...m.info.find((i) => i[0] === 'Bunnen')[1]], [200 - 2 * c, 2 * c]);
  }
  const gammel = JSON.parse(JSON.stringify(med(['base.type', 'glidelaas'], ['base.glidelaas.plass', 'kant'], ['base.dybde', 60], ['base.glidelaas.form', 'innsydd'])));
  delete gammel.base.glidelaas.firkant; delete gammel.base.glidelaas.plass;
  assert.equal(k.rensState(gammel).base.glidelaas.firkant, 30);
  assert.equal(k.rensState(gammel).base.glidelaas.plass, 'kant');
});

test('glidelås midt på: ett stykke, eller forside i to deler som passer baksiden', () => {
  const s = med(['base.type', 'glidelaas'], ['base.bredde', 200], ['base.hoyde', 120]);
  let d = k.bygg(s).deler;
  assert.equal(d.length, 1);
  assert.deepEqual([d[0].b.w, d[0].b.h], [220, 250]); /* 2 x 120 - 10 synlig glidelås + 2 x 10 sømrom */
  s.base.glidelaas.ettStykke = false;
  d = k.bygg(s).deler;
  assert.deepEqual(d.map((x) => x.soem.h).join(), '120,55,55');
});
test('glidelåsen kan flyttes mot langsiden, og stopper 35 mm fra kanten', () => {
  const s = med(['base.type', 'glidelaas'], ['base.hoyde', 160], ['base.glidelaas.ettStykke', false], ['base.glidelaas.forskyv', 200]);
  const m = k.bygg(s);
  assert.equal(m.info.find((i) => i[0].startsWith('Fra overkanten'))[1][0], 35);
  assert.deepEqual(m.deler.map((x) => x.soem.h).join(), '160,115,35');
});
test('hjørnene med firkant har like lange kanter også når sidene og bunnen er skrå eller buet', () => {
  for (const sider of ['rett', 'smal', 'bred', 'ut', 'inn']) for (const bunn of ['rett', 'ut', 'inn', 'spiss']) {
    const m = k.glidelaasMaal(med(['base.type', 'glidelaas'], ['base.glidelaas.plass', 'kant'], ['base.bredde', 240], ['base.hoyde', 200], ['base.glidelaas.form', 'innsydd'], ['base.glidelaas.firkant', 30], ['base.glidelaas.sider', sider], ['base.glidelaas.bunn', bunn]));
    const [a, , b] = [m.kropp.kanter[1].at(-1), 0, m.kropp.kanter[2][0]], i = m.kropp.omriss.pkt.find((p) => Math.abs(k.lengde(p, a) - 30) < 0.01 && Math.abs(k.lengde(p, b) - 30) < 0.01);
    assert.ok(i, sider + bunn);
  }
});

test('skrå glidelås: delene blir skrå firkanter, låsen følger linjen, og fôret speilvendes', () => {
  const s = med(['base.type', 'glidelaas'], ['base.bredde', 200], ['base.hoyde', 200], ['base.glidelaas.skraa', 80], ['base.glidelaas.ettStykke', false]), m = k.bygg(s);
  const topp = m.deler[2].omriss.pkt.map((p) => p[1]).sort((a, b) => a - b);
  assert.ok(Math.abs(topp[3] - topp[2] - 80) < 0.01);
  assert.equal(m.info.find((i) => i[0].startsWith('Glidelås'))[1][0], Math.ceil(Math.hypot(200, 80)) + 20);
  assert.match(m.deler[1].klippTillegg, /speilvendt/);
  assert.equal(m.deler[0].klippTillegg, '');
  s.base.glidelaas.ettStykke = true;
  const d = k.bygg(s).deler[0].omriss.pkt;
  assert.equal(d.length, 4);
  assert.ok(Math.abs(k.lengde(d[0], d[3]) - k.lengde(d[1], d[2])) < 1e-9);
});
test('dalbrett og fjellbrett: kortlommene og trekkspillsidene veksler', () => {
  const kort = k.bygg(med(['base.type', 'kort'], ['base.kort.spor', 3])).deler.find((d) => d.id === 'kortdel');
  assert.deepEqual([kort.dalStreker.length, kort.brettStreker.length], [3, 3]);
  const side = k.bygg(med(['base.dybde', 40], ['base.klaff.vinger', 'trekkspill'])).deler.find((d) => d.id === 'side');
  assert.deepEqual([side.dalStreker.length, side.brettStreker.length], [2, 1]);
  const g = tegn(med(['base.type', 'kort']));
  assert.notEqual(g.lagOppsett['layer-fold'].stil, g.lagOppsett['layer-valley'].stil);
});
test('tilfeldig design: riktig base og nivå, og aldri varsler', () => {
  let n = 7; const tall = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (const nivaa of ['nybegynner', 'erfaren']) for (const type of Object.keys(k.BASENAVN)) {
    if (nivaa === 'nybegynner' && k.ERFARENBASER.includes(type)) continue; /* finnes bare i Erfaren */
    const ulike = new Set();
    for (let i = 0; i < 60; i++) {
      const s = k.tilfeldigDesign(med(['base.type', type], ['nivaa', nivaa]), tall), m = k.bygg(s);
      assert.equal(s.base.type, type); assert.equal(s.nivaa, nivaa);
      assert.deepEqual([...m.varsler], []);
      if (nivaa === 'nybegynner') assert.ok(!k.trengerErfaren(s));
      ulike.add(JSON.stringify(s.base));
    }
    assert.ok(ulike.size > 20, `${type} ${nivaa}: ${ulike.size}`);
  }
});
test('quilting: delene grovklippes større, og mønsteret er det samme', () => {
  const uten = k.bygg(med()).deler[0], s = med(['details.dekor.linjer', 'ruter'], ['details.stivhet.type', 'vattering']), d = k.bygg(s).deler[0];
  assert.deepEqual([...d.grov], [170, 300]); /* 140 × 1,03 + 25 og 263 × 1,03 + 25, rundet opp til 5 */
  assert.match(d.klippTekst, /mellomlegg/);
  assert.match(d.klippTillegg, /Grovklipp til quilting: 17 × 30 cm/);
  assert.equal(uten.grov, null);
  s.details.dekor.avstand = 40; assert.equal(k.krympProsent(s), 1.5);
  s.details.stivhet.type = 'vattykt'; assert.equal(k.krympProsent(s), 2.25);
  s.details.dekor.naar = 'stykke'; assert.equal(k.bygg(s).deler[0].grov, null);
});

test('vinylkutter: 12 × 12 inch, margen holdes, og hele deler er én lukket linje', () => {
  const s = med(['base.type', 'glidelaas'], ['base.glidelaas.ettStykke', false], ['ui.utskrift', 'kutter']), f = k.valgtArk(s);
  for (const marg of [0, 6.5, 20]) {
    const g = k.byggTegning(s, k.bygg(s).deler, { papir: k.arkFlate(f, marg), tett: true, maalSjekk: true, kontrollrute: true });
    let hele = 0;
    for (const fl of g.fliser) {
      const a = k.flisTegning(g, f, fl, marg, true);
      assert.deepEqual([a.arkW, a.arkH], [304.8, 304.8]);
      const linjer = Object.values(a.lagLinjer).flat();
      assert.equal(linjer.length, a.lagLinjer['layer-cut'].length);
      linjer.forEach((l) => { hele += l.lukket; l.p.flat().forEach((v) => assert.ok(v >= marg - 1e-6 && v <= 304.8 - marg + 1e-6)); });
      assert.ok(!/<text/.test(k.genererSVGFraTegning(a, {})));
    }
    assert.ok(hele > 0);
  }
});
const sash = (type, motiv, ...e) => med(['base.type', type], ['base.bredde', 180], ['base.hoyde', 140], ['details.sashiko.motiv', motiv], ...e);
test('sashiko holder avstanden til sømlinjen, på alle baser og med alle motiver', () => {
  for (const type of Object.keys(k.BASENAVN)) for (const motiv of Object.keys(k.SASHIKO)) for (const flate of ['alt', 'bakside', 'forside']) {
    const m = k.bygg(sash(type, motiv, ['details.sashiko.kant', 'stopp'], ['details.sashiko.flate', flate], ['base.glidelaas.form', 'rundet'])), hva = [type, motiv, flate].join();
    assert.ok(m.deler.some((d) => d.sashiko.length > 3), hva);
    for (const d of m.deler) d.sashiko.forEach((l) => l.filter((p, i) => i % 5 === 0).forEach((p) => {
      assert.ok(k.innenforPoly(d.soemPoly, p[0], p[1]) && k.avstandTilOmriss(p, d.soemPoly) > 4.7, hva);
    }));
  }
});
test('sashiko går opp i bredden, og står riktig vei på klaffen', () => {
  const d = k.bygg(sash('klaff', 'asanoha', ['details.sashiko.ramme', false], ['details.sashiko.stoerrelse', 33])).deler[0], x = d.sashiko.flat().map((p) => p[0]);
  assert.ok(Math.abs(Math.min(...x) + Math.max(...x) - 2 * d.soem.x - d.soem.w) < 0.1);
  /* bølgetoppene peker opp på baksiden og ned på klaffen */
  for (const [flate, opp] of [['bakside', 1], ['klaff', -1], ['forside', -1]]) {
    const b = k.bygg(sash('klaff', 'seigaiha', ['details.sashiko.ramme', false], ['details.sashiko.flate', flate], ['base.klaff.form', 'rett'])).deler[0].sashiko;
    const topp = b.filter((l) => l.length > 9 && Math.abs(l[0][1] - l.at(-1)[1]) < 0.01).map((l) => Math.sign(l[0][1] - l[l.length >> 1][1]));
    assert.ok(topp.length > 2 && topp.every((v) => v === opp), flate);
  }
});
test('sting: et sting i hvert hjørne, og 3 : 2 mellom sting og mellomrom', () => {
  const st = k.stingLangs([[0, 0], [100, 0], [100, 50]], 5);
  assert.ok(st.some((l) => k.lengde(l.at(-1), [100, 0]) < 1e-6) && st.some((l) => k.lengde(l[0], [100, 0]) < 1e-6));
  const a = k.linjeLengde(st[0]), m = k.lengde(st[0].at(-1), st[1][0]);
  assert.ok(Math.abs(a / m - 1.5) < 1e-6 && Math.abs(a - 5) < 0.6);
});
test('syveiledningen følger symetoden', () => {
  const steg = (dekor, sammen) => k.syrekkefolge(sash('klaff', 'shippo', ['details.metode.dekor', dekor], ['details.metode.sammen', sammen], ['details.metode.broderamme', 'jRE10'])).join(' ');
  assert.match(steg('haand', 'maskin'), /forsting/);
  assert.match(steg('maskin', 'haand'), /med symaskin og rettsøm.*attersting/);
  assert.match(steg('broderi', 'maskin'), /broderirammen.*plasseringer/);
});
const UT_FLATER = ['alt', 'bakside', 'forside', 'klaff'];
test('pyntesøm holder avstanden til kanten, på alle baser', () => {
  for (const type of Object.keys(k.BASENAVN)) for (const pynt of ['rett', 'dobbel', 'sikksakk', 'boelge']) for (const flate of UT_FLATER) {
    const hva = [type, pynt, flate].join(), m = k.bygg(med(['base.type', type], ['base.bredde', 180], ['base.hoyde', 140], ['base.glidelaas.form', 'rundet'], ['details.pynt.type', pynt], ['details.pynt.flate', flate]));
    assert.ok(m.deler.some((d) => d.pynt.length), hva);
    for (const d of m.deler) d.pynt.flat().forEach((p) => {
      assert.ok(k.innenforPoly(d.soemPoly, p[0], p[1]), hva);
      const a = k.avstandTilOmriss(p, d.soemPoly);
      /* i hjørner som går innover, er hjørnet av sømmen lenger unna (roten av to) */
      assert.ok(a > 3.4 && a < (type === 'boks' || type === 'rund' ? 7.6 * Math.SQRT2 : 7.6), hva + ' ' + a);
    });
  }
});
test('broderimotiv: riktig høyde, inne på flaten, unna lukkingen og med sashikoen rundt', () => {
  for (const type of Object.keys(k.BASENAVN)) for (const motiv of Object.keys(k.MOTIV)) for (const flate of UT_FLATER.slice(1)) {
    const hva = [type, motiv, flate].join(), m = k.bygg(sash(type, 'kikko', ['details.motiv.type', motiv], ['details.motiv.stoerrelse', 25], ['details.motiv.flate', flate]));
    const med1 = m.deler.filter((d) => d.motiv.length);
    /* ansiktene er brede og laget til figurposene. Der de ikke får plass, skal det komme et varsel */
    if (/^ansikt/.test(motiv) && type !== 'snorepose' && !med1.length) { assert.ok(m.varsler.some((v) => /Broderimotivet får ikke plass/.test(v)), hva); continue; }
    assert.equal(med1.length, 1, hva);
    const d = med1[0], p = d.motiv.flat(), y = p.map((q) => q[1]), x = p.map((q) => q[0]);
    assert.ok(Math.abs(Math.max(...y) - Math.min(...y) - 25) < 1e-6, hva);
    p.forEach((q) => assert.ok(k.innenforPoly(d.soemPoly, q[0], q[1]) && k.avstandTilOmriss(q, d.soemPoly) > 3.9, hva));
    d.symboler.filter((s) => s.type === 'knapp').forEach((s) => p.forEach((q) => assert.ok(k.lengde(s.p, q) > 8, hva)));
    d.sashiko.flat().forEach((q) => assert.ok(!(q[0] > Math.min(...x) && q[0] < Math.max(...x) && q[1] > Math.min(...y) && q[1] < Math.max(...y)), hva));
  }
});
test('broderimotiv som ikke får plass, gir et varsel', () => {
  const m = k.bygg(med(['details.motiv.type', 'hjerte'], ['details.motiv.stoerrelse', 180]));
  assert.ok(m.varsler.some((v) => /Broderimotivet får ikke plass/.test(v)) && m.deler.every((d) => !d.motiv.length));
});
test('stofflisten gir minste stykke til hver del, med sømrom, grovklipp og skrå plassering', () => {
  const liste = (...e) => { const s = med(...e); return k.stoffliste(s, k.bygg(s)); };
  const maal = (r) => [...r.maal].join('x');
  let l = liste(['base.type', 'glidelaas'], ['base.bredde', 120], ['base.hoyde', 90], ['details.stivhet.type', 'vattering']);
  const d = k.bygg(med(['base.type', 'glidelaas'], ['base.bredde', 120], ['base.hoyde', 90])).deler[0];
  assert.deepEqual([...l.map((r) => r.stoff)].slice(0, 3), ['Ytterstoff', 'Fôr', 'Mellomlegg']);
  assert.equal(maal(l[0]), [Math.ceil(d.b.w - 0.01), Math.ceil(d.b.h - 0.01)].join('x'));
  assert.equal(maal(l[2]), [l[0].maal[0] - 20, l[0].maal[1] - 20].join('x')); /* mellomlegget klippes uten sømrom */
  l = liste(['base.type', 'glidelaas'], ['details.dekor.linjer', 'ruter']);
  assert.ok(l[0].maal[0] > l[1].maal[0] + 20 && l[0].maal[1] > l[1].maal[1] + 20);
  /* konvolutten er en firkant på spissen, så den får plass på et mindre stykke på skrå */
  l = liste(['base.type', 'konvolutt']);
  assert.ok(l[0].skraa && l[0].skraa[0] * l[0].skraa[1] < 0.9 * l[0].maal[0] * l[0].maal[1]);
  assert.deepEqual([...k.minsteRamme([[0, 0], [10, 10], [0, 20], [-10, 10]])].map((v) => Math.round(v * 100) / 100), [14.14, 14.14]);
  assert.ok(liste(['details.stropp.type', 'skulder'], ['details.stropp.lengde', 1200]).some((r) => r.del === 'Skulderrem' && r.maal[1] === 1300));
});
test('syveiledningen deles på flere sider når den er lang, og ingen linje faller utenfor', () => {
  for (const mal of Object.keys(k.MALER)) {
    const s = k.brukMal(k.standardState(), mal);
    for (const [sti, v] of [['details.sashiko.motiv', 'kikko'], ['details.pynt.type', 'rett'], ['details.motiv.type', 'hjerte'], ['details.dekor.linjer', 'ruter'], ['details.stivhet.type', 'vattering'], ['details.stropp.type', 'skulder'], ['details.lomme.type', 'kortlommer']]) k.settSti(s, sti, v);
    const blokk = k.syBlokk(k.syveiledning(s), 180), sider = k.sySider(blokk, 269);
    assert.equal(sider.flatMap((x) => [...x.linjer]).length, blokk.linjer.length, mal);
    for (const x of sider) for (const l of x.linjer) assert.ok(l.y > 0 && l.y <= 269.01, mal);
    assert.ok(sider.length <= 2, mal);
  }
});

test('rådet om 100 % og kontrollruten står på første side og i syveiledningen, bare for printer', () => {
  const s = k.standardState(), raad = 'Skriv ut i 100 %, og mål kontrollruten (5 × 5 cm) før du klipper.';
  assert.equal(k.syveiledning(s).utskrift, raad);
  assert.match(k.utskriftRaad(k.lag(['ui.kontrollrute', false])), /mållinjene/);
  for (const ut of ['projektor', 'plotter', 'kutter']) assert.equal(k.utskriftRaad(k.lag(['ui.utskrift', ut])), '');
  const g = k.byggTegning(s, k.bygg(s).deler, { papir: { w: 190, h: 277 }, kontrollrute: true });
  for (const oversiktskart of [true, false]) {
    const sider = k.byggPDFSider(g, { flislagt: true, format: 'A4', oversiktskart, raad });
    assert.deepEqual([...sider.map((p) => p.ops.includes('Skriv ut i 100 %, og m'))], [...sider.map((_, i) => i === 0)]);
  }
});
test('arkene: delene ligger samlet uten tomme ark imellom, og uten å overlappe', () => {
  for (const mal of Object.keys(k.MALER)) for (const f of ['A4', 'A3']) {
    const s = k.brukMal(k.standardState(), mal), g = k.byggTegning(s, k.bygg(s).deler, { papir: k.arkFlate(f), maalSjekk: true, kontrollrute: true });
    const kol = Math.max(...g.fliser.map((x) => x.c)) + 1, rad = Math.max(...g.fliser.map((x) => x.r)) + 1;
    assert.ok(kol * rad <= g.fliser.length + 2, mal + ' ' + f + ' ' + g.fliser.map((x) => x.merke).join(' '));
    g.deler.forEach((a, i) => g.deler.forEach((b, j) => { if (i < j) assert.ok(a.pos.x >= b.pos.x + b.b.w || b.pos.x >= a.pos.x + a.b.w || a.pos.y >= b.pos.y + b.b.h || b.pos.y >= a.pos.y + a.b.h, mal + ' ' + f); }));
  }
});

test('forbeholdet om manglende testing står i syveiledningen, i LES-MEG og i appen', () => {
  const s = k.standardState();
  assert.match(k.syveiledning(s).forbehold, /ikke prøvesydd/);
  assert.doesNotMatch(k.syveiledning(s).forbehold, /Broderifilene/);
  const b = k.lag(['details.metode.motiv', 'broderi'], ['details.motiv.type', 'hjerte']);
  assert.match(k.syveiledning(b).forbehold, /Broderifilene er ikke prøvd i maskin/);
  assert.match(k.broderiFiler(b, '20261228120000').at(-1).innhold, /Broderifilene er ikke prøvd i maskin/);
  assert.ok(k.syBlokk(k.syveiledning(s), 180).linjer.some((l) => l.str.includes('ikke prøvesydd')));
  const html = require('node:fs').readFileSync(require('node:path').join(__dirname, '..', 'Urtica_OpenPouchDesigner.html'), 'utf8');
  assert.match(html, /id="raadForbehold"/);
  for (const navn of ['README.md', 'wiki/Home.md', 'last-ned.html']) assert.match(require('node:fs').readFileSync(require('node:path').join(__dirname, '..', navn), 'utf8'), /ikke prøvesydd[\s\S]*ikke prøvd i maskin/);
});
