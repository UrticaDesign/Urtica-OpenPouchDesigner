const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const naer = (a, b, m) => assert.ok(Math.abs(a - b) < 0.6, (m || '') + ' ' + a + ' ≠ ' + b);
const pose = (...l) => k.lag(['nivaa', 'erfaren'], ['base.type', 'snorepose'], ['base.bredde', 190], ['base.hoyde', 200], ...l);
test('snorepose: alle bunner med alle løpeganger og snorvalg gir et mønster uten varsler', () => {
  for (const bunn of ['rund', 'spiss', 'sirkel', 'stykke', 'flat', 'fold', 'firkant']) for (const loep of Object.keys(k.LOEP)) for (const ut of ['side', 'foran']) for (const snorer of [1, 2]) {
    const s = pose(['base.snorepose.bunn', bunn], ['base.snorepose.loep', loep], ['base.snorepose.ut', ut], ['base.snorepose.snorer', snorer], ['details.fester.plass', 'begge'], ['details.merke.side', 'hoyre'], ['details.nokkel.side', 'auto']);
    const m = k.bygg(s), navn = [bunn, loep, ut, snorer].join(' '), to = ['rund', 'spiss', 'sirkel', 'stykke'].includes(bunn), alle = m.deler.flatMap((d) => d.symboler);
    assert.equal(m.varsler.length, 0, navn + m.varsler); for (const p of m.par) naer(p.a, p.b, navn);
    assert.equal(m.deler.filter((d) => d.ytter && d.flater.length).length, to ? 2 : 1, navn); assert.equal(m.deler.filter((d) => d.vreng && d.antall.for).length, 1, navn);
    assert.equal(alle.filter((x) => x.type === 'felt' && x.feste && /D-ring/.test(x.tekst)).length, 2, navn);
    if (loep === 'under') assert.equal(alle.filter((x) => x.type === 'hull').length, ut === 'foran' ? 2 * snorer : bunn === 'stykke' ? snorer : 0, navn);
    for (const a of [0, 1]) { const f = k.figur3D(s, a); for (const l of f.flater.concat(f.linjer)) for (const p of l.p) for (const v of p) assert.ok(Number.isFinite(v), navn); }
    assert.ok(k.ferdigFigur(s, false).flater.every((l) => l.every((p) => p.every(Number.isFinite))), navn);
  }
});
test('snorepose: løpegang og merker ligger like langt fra overkanten foran og bak', () => {
  for (const loep of ['under', 'baand', 'hull', 'bue', 'inni']) {
    const m = k.bygg(pose(['base.snorepose.bunn', 'rund'], ['base.snorepose.loep', loep])), [f, b] = m.deler, y = (d) => d.loepStreker.flat().map((p) => Math.round((p[1] - d.soem.y) * 10)).filter((v, i, l) => l.indexOf(v) === i).sort((a, c) => a - c).join(), hull = (d) => d.symboler.filter((x) => x.type === 'hull').map((x) => Math.round(x.p[1] - d.soem.y)).join();
    assert.equal(y(f), y(b), loep); assert.equal(hull(f), hull(b), loep); assert.equal(f.navn, 'Forside'); assert.equal(b.navn, 'Bakside');
  }
});
test('snorepose: rund bunnplate passer rundt posen, og avrundingen og spissen holder seg innenfor', () => {
  const s = pose(['base.snorepose.bunn', 'sirkel']), b = k.bygg(s).deler.find((d) => d.id === 'bunn'); naer(Math.PI * b.soem.w, 380);
  for (const bunn of ['rund', 'spiss']) for (const v of [10, 60, 200]) { const m = k.bygg(pose(['base.snorepose.bunn', bunn], ['base.snorepose.' + (bunn === 'rund' ? 'runding' : 'spiss'), v])); assert.equal(m.varsler.length, 0, bunn + v); naer(m.deler[0].soem.w, 190); }
  const h = k.bygg(pose(['base.hoyde', 260], ['base.snorepose.bunn', 'rund'], ['base.snorepose.runding', 95])).deler[0]; naer(h.soem.h, 260);
});
test('snorepose: kule, perle og dusk er med i stofflisten, tingene og stegene, og Nybegynner får de enkle valgene', () => {
  const s = pose(['base.snorepose.ende', 'kule'], ['base.snorepose.ut', 'foran'], ['base.snorepose.bunn', 'spiss']), m = k.bygg(s); assert.equal(m.deler.find((d) => d.id === 'kule').antall.ytter, 2);
  assert.match(k.syrekkefolge(s).join(' '), /Kulen: sy forsting/); assert.match(k.syrekkefolge(s).join(' '), /inn gjennom det ene hullet foran/);
  for (const e of ['perle', 'dusk']) assert.match(JSON.stringify(k.bygg(pose(['base.snorepose.ende', e])).info), e === 'perle' ? /Perler/ : /Dusker/);
  for (const x of k.forNybegynner(s)) k.settSti(s, x[0], x[1]); assert.equal(s.base.snorepose.bunn, 'flat'); assert.equal(s.base.snorepose.ut, 'side'); assert.equal(s.base.snorepose.ende, 'knute');
});
test('pose av ett kryss: 42 × 42 cm med armer på 14 cm, og naboarmene får like merker i sømmen', () => {
  const s = k.brukMal(k.lag(['nivaa', 'erfaren']), 'krysspose'), m = k.bygg(s), d = m.deler[0];
  assert.equal(m.varsler.length, 0); naer(d.soem.w, 420); naer(d.soem.h, 420); assert.equal(d.brettStreker.length, 4);
  const arm = k.kryssarm(140, 140), til = (p) => p.map((v) => Math.round(v * 10) / 10).join();
  for (let i = 0; i < 4; i++) assert.equal(til(arm(i, [140, 140])), til(arm((i + 1) % 4, [0, 140])), 'hjørne ' + i);
  assert.match(k.syrekkefolge(s).join(' '), /La det være åpent mellom strekene i to sømmer/);
});
test('pose med firkantet bunn: kryss og løse deler, hemper og løpegang gir et mønster uten varsler', () => {
  for (const bunn of ['firkant', 'kryss', 'rund']) for (const topp of ['hemper', 'loep']) for (const hemper of [4, 8]) for (const mot of ['ingen', 'seigaiha']) {
    const s = k.lag(['nivaa', 'erfaren'], ['base.type', 'kome'], ['base.bredde', 150], ['base.hoyde', 165], ['base.kome.bunn', bunn], ['base.kome.topp', topp], ['base.kome.hemper', bunn === 'rund' ? 8 : hemper], ['details.sashiko.motiv', mot]), m = k.bygg(s), navn = [bunn, topp, hemper, mot].join(' ');
    assert.equal(m.varsler.length, 0, navn + m.varsler); assert.equal(m.deler.some((d) => d.id === 'hempe'), topp === 'hemper' || bunn === 'rund', navn);
    const f = k.figur3D(s, 0); for (const l of f.flater.concat(f.linjer)) for (const p of l.p) for (const v of p) assert.ok(Number.isFinite(v), navn);
    if (mot !== 'ingen') assert.ok(f.linjer.some((l) => l.farge === 'sashiko'), navn);
  }
});
test('snorepose med buet sidestykke: sidestykket er like langt som kanten det sys til', () => {
  for (const r of [10, 40, 80]) for (const h of [150, 260]) { const s = pose(['base.hoyde', h], ['base.snorepose.bunn', 'stykke'], ['base.snorepose.runding', r]), m = k.bygg(s), d = m.deler.find((x) => x.id === 'sidestykke'); assert.equal(m.varsler.length, 0); naer(d.soem.h, m.par[0].b); naer(d.soem.w, 60); }
  assert.equal(k.bygg(pose(['base.snorepose.bunn', 'stykke'], ['base.snorepose.loep', 'hemper'])).deler.some((d) => d.id === 'sidestykke'), false);
});
test('pose med kiler: kilene går helt rundt posen, og sidene er like lange som halvkulen tilsier', () => {
  for (const n of [4, 6, 8]) {
    const s = k.brukMal(k.lag(['nivaa', 'erfaren']), 'kilepose'); s.base.kome.kiler = n; const m = k.bygg(s), d = m.deler[0];
    assert.equal(m.varsler.length, 0, n + ' ' + m.varsler); assert.equal(d.antall.ytter, n); naer(d.soem.w * n, Math.PI * 130); naer(d.soem.h, 125 + Math.PI * 65 / 2);
    /* halvveis ned i halvkulen er kilen så bred som omkretsen der delt på antallet */
    const M = k.kileMaal(s), q = M.bue[30]; naer(M.w * q.x / M.R * n, 2 * Math.PI * 65 * Math.SQRT1_2); naer(q.l, Math.PI * 65 / 4);
  }
});
test('pose av en rynket sirkel: diameteren er bunnen og to sider, og hullene ligger i løpegangen', () => {
  const s = k.brukMal(k.lag(['nivaa', 'erfaren']), 'sirkelpose'), m = k.bygg(s), d = m.deler[0]; assert.equal(m.varsler.length, 0); naer(d.soem.w, 310); naer(d.soem.h, 310);
  const lg = k.komeLoep(s), hull = d.symboler.filter((x) => x.type === 'hull').map((x) => x.p[0] - d.soem.x); assert.equal(hull.length, 2); naer(hull[0], (lg.y1 + lg.y2) / 2); naer(hull[1], 310 - (lg.y1 + lg.y2) / 2);
  for (const id of ['kilepose', 'sirkelpose']) { const x = k.brukMal(k.lag(['nivaa', 'erfaren']), id), f = k.figur3D(x, 0); for (const l of f.flater.concat(f.linjer)) for (const p of l.p) for (const v of p) assert.ok(Number.isFinite(v), id); }
});
test('pose av en brettet firkant: brettene møtes midt på sidene, og avstanden mellom dem er bunnen og to sider', () => {
  const s = k.brukMal(k.lag(['nivaa', 'erfaren']), 'brettetpose'), m = k.bygg(s), d = m.deler[0]; assert.equal(m.varsler.length, 0); naer(d.soem.w, 270 * Math.SQRT2);
  const l = d.brettStreker; assert.equal(l.length, 4); naer(Math.hypot(l[0][0][0] - l[0][1][0], l[0][0][1] - l[0][1][1]), 270);
});
test('blader og ører: like brede som plassen, merkene er med på riktig side, og Nybegynner får dem ikke', () => {
  for (const pynt of ['opp', 'ned', 'kanin', 'katt', 'bjoern']) for (const bunn of ['flat', 'rund', 'sirkel', 'stykke', 'firkant']) {
    const s = pose(['base.snorepose.bunn', bunn], ['base.snorepose.pynt', pynt], ['base.snorepose.blader', 4], ['base.snorepose.pynthoyde', 60]), m = k.bygg(s), py = k.posepynt(s), d = m.deler.find((x) => x.id === 'pynt'), navn = pynt + ' ' + bunn;
    assert.equal(m.varsler.length, 0, navn + m.varsler); assert.equal(d.antall.ytter, py.oere ? 2 : 8, navn); assert.ok(d.soem.h <= py.h + 0.1 && d.soem.h > py.h - 6, navn + d.soem.h); if (!py.oere) naer(d.soem.w * 4, 190, navn);
    if (bunn === 'rund') { const n = (x) => x.loepStreker.filter((l) => l.length === 2 && Math.abs(l[0][0] - l[1][0]) < 0.01 && Math.max(l[0][1], l[1][1]) < x.soem.y + 0.1).length; assert.equal(n(m.deler[0]) > 0, !py.oere, navn); assert.ok(n(m.deler[1]) > 0, navn); }
    assert.match(k.syrekkefolge(s).join(' '), py.oere ? /Legg ørene/ : /Legg bladene/); for (const x of k.forNybegynner(s)) k.settSti(s, x[0], x[1]); assert.equal(k.posepynt(s), null);
  }
  for (const loep of ['kanal', 'fjaer', 'hemper', 'bue']) assert.equal(k.posepynt(pose(['base.snorepose.loep', loep], ['base.snorepose.pynt', 'opp'])), null);
});
test('figurposene har ansikt på forsiden og starter uten varsler', () => {
  for (const id of ['kaninpose', 'kattepose', 'bjoernepose', 'jordbaerpose', 'gulrotpose', 'kakipose', 'blomsterpose']) { const s = k.brukMal(k.lag(['nivaa', 'erfaren']), id), m = k.bygg(s); assert.equal(m.varsler.length, 0, id + m.varsler); if (/kanin|katte|bjoern/.test(id)) assert.ok(m.deler[0].motiv.length > 5, id); }
});
test('figurer med eget omriss: de når ned til den valgte høyden, er like på begge sider og starter uten varsler', () => {
  for (const id of ['sitronpose', 'appelsinpose', 'onigiripose', 'hvalpose', 'fiskepose', 'fuglepose', 'kyllingpose', 'kurvpose']) {
    const s = k.brukMal(k.lag(['nivaa', 'erfaren']), id), m = k.bygg(s), d = m.deler[0]; assert.equal(m.varsler.length, 0, id + m.varsler);
    if (id !== 'kurvpose') { assert.ok(Math.abs(d.soem.h - s.base.hoyde) < 0.5, id + d.soem.h); const xs = d.soemPoly.map((p) => p[0]); naer((Math.min(...xs) + Math.max(...xs)) / 2, d.soem.x + d.soem.w / 2); }
    if (s.details.motiv.type !== 'ingen') assert.ok(m.deler[0].motiv.length > 2, id);
    for (const l of k.figur3D(s, 0).flater.concat(k.figur3D(s, 0).linjer)) for (const p of l.p) for (const v of p) assert.ok(Number.isFinite(v), id);
  }
});
test('pynt i sidene: foten er like bred som avstanden mellom merkene, og ligger på den rette delen under stroppen', () => {
  for (const slag of ['vinger', 'finner', 'fugl', 'hval']) for (const bunn of ['flat', 'firkant', 'rund', 'spiss', 'fisk', 'sitron']) for (const plass of ['ingen', 'begge']) {
    const s = pose(['base.hoyde', 260], ['base.snorepose.bunn', bunn], ['base.snorepose.sidepynt', slag], ['details.fester.plass', plass]), sp = k.sidepynt(s), m = k.bygg(s), navn = [slag, bunn, plass].join(' ');
    assert.equal(m.varsler.length, 0, navn + m.varsler); assert.equal(sp.reduce((a, d) => a + d.sider.length, 0), m.deler.filter((d) => /^sidepynt/.test(d.id)).reduce((a, d) => a + d.antall.ytter, 0), navn);
    for (const d of sp) { assert.ok(d.y > k.poseLoep(s).y2 && d.y + d.b <= 260 - k.poseNede(s) + 0.1, navn); if (plass === 'begge') assert.ok(d.y > k.poseLoep(s).y2 + s.details.fester.fra + s.details.fester.bredde, navn); }
    assert.match(k.syrekkefolge(s).join(' '), /Pynten i sidene/); for (const x of k.forNybegynner(s)) k.settSti(s, x[0], x[1]); assert.equal(k.sidepynt(s), null, navn);
  }
  for (const bunn of ['stykke', 'skraa']) assert.equal(k.sidepynt(pose(['base.snorepose.bunn', bunn], ['base.snorepose.sidepynt', 'vinger'])), null);
});
test('kurv med pose inni: kurven er 4 mm bredere enn posen, og bunnen følger etter', () => {
  const s = k.brukMal(k.lag(['nivaa', 'erfaren']), 'kurvpose'), m = k.bygg(s), d = m.deler.find((x) => x.id === 'kurv'), M = k.kurvMaal(s);
  naer(d.soem.w, 184); naer(d.soem.h, 240); naer(M.c, 42); naer(M.w - 2 * M.c, 100); assert.ok(m.deler.some((x) => x.id === 'kurvhank')); assert.match(k.syrekkefolge(s).join(' '), /Sett posen ned i kurven/);
  for (const bunn of ['fold', 'rund', 'sirkel', 'skraa']) { s.base.snorepose.bunn = bunn; assert.equal(k.harKurv(s), false, bunn); }
});
test('syeske med seks sider: armene er like brede som kantene i bunnen, og platene går inn', () => {
  for (const [B, H] of [[90, 60], [110, 70], [180, 120]]) {
    const s = k.lag(['nivaa', 'erfaren'], ['base.type', 'kome'], ['base.kome.bunn', 'seks'], ['base.bredde', B], ['base.hoyde', H]), m = k.bygg(s), d = m.deler[0], a = B / Math.sqrt(3);
    assert.equal(m.varsler.length, 0); assert.equal(d.brettStreker.length, 6); d.brettStreker.forEach((l) => naer(Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]), a));
    naer(d.soem.h, B + 2 * H); assert.equal(m.deler[1].antall.ytter, 6);
    const areal = Math.abs(d.soemPoly.reduce((n, p, i, l) => { const q = l[(i + 1) % l.length]; return n + p[0] * q[1] - q[0] * p[1]; }, 0)) / 2;
    assert.ok(Math.abs(areal - (6 * a * H + Math.sqrt(3) / 2 * B * B)) < 1, 'sekskanten og seks armer');
    assert.ok(B / 2 < a, 'den halve bunnplaten går inn gjennom en arm');
  }
});
test('pose uten søm: ett lag uten sømrom, og alle hullene er med på vinylkutteren', () => {
  const s = k.brukMal(k.lag(['nivaa', 'erfaren']), 'filtpose'), m = k.bygg(s), d = m.deler[0];
  naer(d.b.w, 240); naer(d.soem.w, d.b.w); assert.equal(d.antall.for, 0);
  const hull = d.symboler.filter((x) => x.klipp).length; assert.equal(hull % 4, 0);
  assert.equal(k.byggTegning(s, m.deler, { papir: null }).lagLinjer['layer-cut'].length, 1 + hull);
});
test('heklet bunn: stoffet er like langt som omkretsen, og maskene følger av prøven', () => {
  const s = k.lag(['nivaa', 'erfaren'], ['base.type', 'kome'], ['base.kome.bunn', 'heklet'], ['base.bredde', 100], ['base.hoyde', 200], ['base.kome.hekle', 50], ['base.kome.masker', 20]), d = k.bygg(s).deler[0];
  naer(2 * d.soem.w, Math.PI * 100); naer(d.soem.h, 150); assert.match(k.syrekkefolge(s).join(' '), /omtrent 63 masker/);
});
test('rulletopp: uten snor, tre rullinger på 2,5 cm og én stropp i hver side', () => {
  const s = k.brukMal(k.lag(['nivaa', 'erfaren']), 'rullepose'), m = k.bygg(s);
  assert.ok(!m.info.some((v) => /Snor/.test(v[0]))); assert.ok(!/snoren/i.test(k.syrekkefolge(s).join(' '))); assert.equal(m.deler.find((d) => d.id === 'klikkstropp').antall.ytter, 2);
  naer(m.info.find((v) => /rullet ned/.test(v[0]))[1][0], m.info[0][1][1] - 75);
  assert.ok(k.trengerErfaren(s));
});
test('vindu av netting: ligger mellom løpegangen og bunnen, og finnes ikke når noe annet er på forsiden', () => {
  for (const bunn of ['flat', 'firkant', 'rund', 'sirkel', 'stykke', 'fold']) for (const loep of Object.keys(k.LOEP)) {
    const s = pose(['base.snorepose.bunn', bunn], ['base.snorepose.loep', loep], ['base.snorepose.vindu', true], ['base.snorepose.vinduhoyde', 300], ['base.snorepose.vindubredde', 300]), m = k.bygg(s), v = m.deler[0].symboler.find((x) => x.vindu), y = v.p[1] - m.deler[0].soem.y - (loep === 'bue' ? k.posebue(s).h : 0), l = k.poseLoep(s);
    assert.ok(y - v.h / 2 >= l.y2 + 14 && y + v.h / 2 <= 200 - 14, bunn + loep); assert.ok(v.w <= 160);
    const b = m.deler.find((d) => d.id === 'belegg'); naer(b.b.w, v.w + 50); naer(b.b.h, v.h + 50);
  }
  assert.equal(k.vinduMaal(pose(['base.snorepose.vindu', true], ['base.snorepose.kurv', true])), null);
  assert.equal(k.vinduMaal(pose(['base.snorepose.vindu', true], ['details.utelomme.type', 'innerlomme'], ['details.utelomme.flate', 'forside'])), null);
});
test('pinne som lukking: løkken ligger rett under midten av knapphullet når klaffen er lukket', () => {
  for (const n of [1, 2]) {
    const s = k.lag(['nivaa', 'erfaren'], ['details.lukning.type', 'pinne'], ['details.lukning.antall', n]), m = k.bygg(s), d = m.deler[0], hull = d.symboler.filter((x) => x.type === 'knapphull'), loekke = d.symboler.filter((x) => x.type === 'kryss' && x.lukking);
    assert.equal(m.varsler.length, 0); assert.equal(hull.length, n); assert.equal(loekke.length, n);
    const kl = d.brettStreker.map((l) => l[0][1]).sort((a, b) => a - b);
    naer(kl[0] - (hull[0].p[1] + 8), d.soem.y + d.soem.h - loekke[0].p[1], 'avstand fra overkanten');
  }
});
