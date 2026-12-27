const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const naer = (a, b, m) => assert.ok(Math.abs(a - b) < 0.6, `${m || ''} ${a} skulle vært ${b}`);
const TYPER = ['innerlomme', 'ettlag', 'kortlommer', 'passpolert', 'brettet'];
function klaff(...a) { return k.lag(['base.bredde', 180], ['base.hoyde', 130], ['base.klaff.hoyde', 90], ...a); }
const del = (m, id) => m.deler.find(d => d.id === id);
const merker = (m, hvor) => m.deler.flatMap(d => d.symboler.filter(s => s.type === 'omriss' && s.lomme === hvor).map(s => ({ d, s })));

test('lommer: alle typer kan bygges, tegnes og beskrives på alle baser', () => {
  for (const type of Object.keys(k.BASENAVN)) for (const l of TYPER) for (const hvor of ['lomme', 'utelomme']) for (const flate of ['bakside', 'forside']) {
    const s = k.lag(['base.type', type], ['base.bredde', 200], ['base.hoyde', 160], [`details.${hvor}.type`, l], [`details.${hvor}.flate`, flate], [`details.${hvor}.hoyde`, 40], [`details.${hvor}.lukking`, 'glidelaas']);
    const m = k.bygg(s);
    assert.ok(k.syrekkefolge(s).every(x => x && !/undefined|NaN/.test(x)));
    k.figur3D(s, 0.5);
    k.byggTegning(s, m.deler, { papir: { w: 190, h: 277 } });
    if (k.ikkeKort(s) && l !== 'brettet') assert.ok(merker(m, hvor).length, `${type} ${l} ${hvor} ${flate}`);
    m.deler.forEach(d => d.poly.forEach(p => assert.ok(p.every(Number.isFinite))));
  }
});

test('lommer: merket flyttes mot høyre på den ferdige lommeboken, også når flaten står opp ned', () => {
  const x = (flate, side) => merker(k.bygg(klaff(['details.utelomme.type', 'innerlomme'], ['details.utelomme.flate', flate], ['details.utelomme.hoyde', 40], ['details.utelomme.side', side])), 'utelomme')[0].s;
  /* på klaffbasen ses alt fra baksiden, så høyre er til venstre på mønsteret */
  for (const f of ['bakside', 'forside', 'klaff']) naer(x(f, 20).p[0] - x(f, 0).p[0], -20, f);
  const opp = (flate) => { const s = v => merker(k.bygg(klaff(['details.utelomme.type', 'innerlomme'], ['details.utelomme.flate', flate], ['details.utelomme.hoyde', 40], ['details.utelomme.opp', v])), 'utelomme')[0].s.p[1]; return s(5) - s(0); };
  naer(opp('bakside'), -5); naer(opp('forside'), 5); naer(opp('klaff'), 5);
});

test('brettet lomme: stoffet blir 2 × høyden lengre, og foldene ligger med høyden mellom seg', () => {
  const uten = del(k.bygg(klaff()), 'hoveddel');
  for (const flate of ['bakside', 'forside', 'klaff']) for (const antall of [1, 2]) {
    const s = klaff(['details.utelomme.type', 'brettet'], ['details.utelomme.flate', flate], ['details.utelomme.hoyde', 40], ['details.utelomme.antall', antall]), m = k.bygg(s), h = del(m, 'hoveddel');
    naer(h.b.h, uten.b.h + 80 * antall, flate);
    naer(del(m, 'for').b.h, uten.b.h, 'fôret er som før');
    assert.equal(h.antall.for, 0); assert.equal(del(m, 'for').antall.for, 1);
    const fjell = h.brettStreker.map(l => l[0][1]), dal = h.dalStreker.map(l => l[0][1]);
    assert.equal(dal.length, 2 * antall);
    if (antall === 1) assert.ok(fjell.some(y => dal.every(d => Math.abs(Math.abs(d - y) - 40) < 0.1)), 'åpningen ligger midt mellom de to dalbrettene');
    assert.ok(m.varsler.length === 0, m.varsler.join());
  }
});

test('brettet lomme på klaffen: formen speiles, så folden er like bred som klaffen under', () => {
  const s = klaff(['base.klaff.radiusV', 80], ['base.klaff.radiusH', 80], ['details.utelomme.type', 'brettet'], ['details.utelomme.flate', 'klaff'], ['details.utelomme.hoyde', 40], ['details.utelomme.opp', -30]);
  const h = del(k.bygg(s), 'hoveddel'), li = k.brettListe(s, 'utelomme').alle[0], topp = h.soem.y + li.p + li.h;
  for (const d of [5, 15, 30]) { const a = k.breddeVed(h.soemPoly, topp - d), b = k.breddeVed(h.soemPoly, topp + d); naer(a[0], b[0], 'venstre ' + d); naer(a[1], b[1], 'høyre ' + d); }
});

test('brettet lomme: vrengeåpningen ligger utenfor foldene, på samme sted i ytterstoff og fôr', () => {
  const m = k.bygg(klaff(['details.utelomme.type', 'brettet'], ['details.utelomme.flate', 'forside'], ['details.utelomme.hoyde', 60])), a = del(m, 'hoveddel'), b = del(m, 'for');
  assert.ok(a.vreng && b.vreng); naer(a.vreng.l, b.vreng.l);
  const streker = a.brettStreker.concat(a.dalStreker).map(l => l[0][1]);
  assert.ok(streker.every(y => Math.abs(y - a.vreng.midt[1]) > a.vreng.l / 2));
});

test('brettet lomme finnes ikke der baksiden har vinger, og ITH er slått av', () => {
  assert.equal(k.lommetype(klaff(['base.dybde', 40], ['details.utelomme.type', 'brettet']), 'utelomme'), 'ingen');
  assert.equal(k.harIth(klaff(['details.ith.paa', true])), true);
  assert.equal(k.harIth(klaff(['details.ith.paa', true], ['details.lomme.type', 'brettet'])), false);
});

test('påsatt lomme: dobbelt stoff er to ganger høyden, og ett lag har 20 mm til åpningskanten', () => {
  const m = t => del(k.bygg(klaff(['details.utelomme.type', t], ['details.utelomme.bredde', 90], ['details.utelomme.hoyde', 50])), 'utelomme');
  naer(m('innerlomme').b.h, 2 * 50 + 20); naer(m('innerlomme').b.w, 110);
  naer(m('ettlag').b.h, 50 + 20 + 10);
  assert.equal(m('ettlag').antall.ytter, 1);
});

test('skillevegger: høyst to, i dalbrettene på trekkspillsiden, og aldri høyere enn sidene', () => {
  for (const form of ['rett', 'ut', 'inn']) for (const vifte of [0, 30]) for (const pst of [100, 70]) {
    const s = klaff(['base.dybde', 60], ['base.klaff.vinger', 'trekkspill'], ['base.klaff.vifte', vifte], ['base.klaff.forsideProsent', pst], ['base.klaff.hoyde', 60], ['details.vegg.antall', 2], ['details.vegg.form', form]), m = k.bygg(s), v = m.deler.filter(d => d.id === 'vegg');
    assert.equal(v.reduce((n, d) => n + d.antall.for, 0), 4, 'to vegger med to lag hver');
    v.forEach(d => assert.ok(d.soem.h <= 130 && d.soem.w <= 180));
    const side = del(m, 'side');
    assert.equal(side.dalStreker.length, 2);
    side.dalStreker.concat(side.brettStreker).forEach(l => naer(side.soem.y + side.soem.h - l[1][1], 10, 'brettene stopper 1 cm over bunnen'));
    assert.ok(!m.varsler.some(x => /like lange/.test(x)));
  }
  assert.equal(k.bygg(klaff(['details.vegg.antall', 2])).deler.some(d => d.id === 'vegg'), false);
});

test('vifteform: kantene er like lange som før, så de passer til baksiden og forsiden', () => {
  const s = klaff(['base.dybde', 60], ['base.klaff.vinger', 'trekkspill'], ['base.klaff.vifte', 40]), q = k.sideMaal(s).hj;
  naer(k.lengde(q[0], q[3]), 130); naer(k.lengde(q[1], q[2]), 130); naer(q[1][0] - q[0][0], 100);
});

test('snorepose: firkanter i bunnen er standard i Erfaren, og flat i Nybegynner', () => {
  for (const [n, v] of [['erfaren', 'firkant'], ['nybegynner', 'flat']]) { const s = k.lag(['base.type', 'snorepose']); s.nivaa = n; k.standardBunn(s); assert.equal(s.base.snorepose.bunn, v); }
});

test('lommer på flere flater: hver flate har sin egen, og to lommer havner aldri på samme flate', () => {
  for (const st of ['lomme', 'utelomme']) for (const a of ['bakside', 'forside', 'klaff']) for (const b of ['bakside', 'forside', 'klaff']) {
    const s = klaff([`details.${st}.type`, 'innerlomme'], [`details.${st}.flate`, a], [`details.${st}2.type`, 'kortlommer'], [`details.${st}2.flate`, b], [`details.${st}3.type`, 'ettlag']);
    const f = [st, st + '2', st + '3'].map((x) => k.lommeflate(s, x));
    assert.equal(new Set(f).size, 3, f.join()); assert.equal(f[0], a); if (a !== b) assert.equal(f[1], b);
    assert.equal(k.lommefigurer(s).length, 3);
  }
  /* uten klaff er det bare to flater */
  const s = k.lag(['base.type', 'glidelaas'], ['base.bredde', 200], ['base.hoyde', 160], ['details.lomme.type', 'innerlomme'], ['details.lomme2.type', 'innerlomme'], ['details.lomme3.type', 'innerlomme']);
  assert.equal(k.lommetype(s, 'lomme3'), 'ingen');
});

test('brettede lommer på flere flater: stoffet blir 2 × høyden lengre for hver, og åpningene vender opp', () => {
  const g = (...e) => k.bygg(k.lag(['base.bredde', 200], ['base.hoyde', 180], ['base.klaff.hoyde', 130], ...e)), L = del(g(), 'hoveddel').b.h;
  for (const [st, id] of [['lomme', 'for'], ['utelomme', 'hoveddel']]) {
    const e = [['', 40], ['2', 50], ['3', 30]].flatMap(([n, h]) => [[`details.${st}${n}.type`, 'brettet'], [`details.${st}${n}.hoyde`, h]]), m = g(...e), d = del(m, id);
    naer(d.b.h, L + 2 * (40 + 50 + 30), st);
    assert.equal(m.varsler.length, 0, m.varsler.join());
    assert.equal(d.symboler.filter((x) => /Åpning/.test(x.tekst)).length, 3);
    /* vrengeåpningen går klar av alle foldene */
    const s = k.lag(['base.bredde', 200], ['base.hoyde', 180], ['base.klaff.hoyde', 130], ...e), v = k.brettVreng(s);
    if (!k.vrengOeverst(s)) k.brettListe(s, st).alle.forEach((q) => { const [x, y] = q.snu ? [q.p, q.p + q.h] : [q.p - q.h, q.p]; assert.ok(v[1] <= x || v[0] >= y); });
  }
});

test('brettet lomme på siden: bare ytterstoffet blir lengre, og bare når siden er bred nok', () => {
  const g = (D, ...e) => k.lag(['base.bredde', 200], ['base.hoyde', 180], ['base.dybde', D], ['base.klaff.vinger', 'paasatt'], ['base.klaff.hoyde', 100], ['details.sidelomme.paa', true], ...e);
  assert.equal(k.harSidelomme(g(40)), false);
  for (const h of [40, 90, 300]) for (const pst of [100, 80]) {
    const s = g(70, ['details.sidelomme.hoyde', h], ['base.klaff.forsideProsent', pst]), m = k.bygg(s), a = del(m, 'side'), b = del(m, 'side-for');
    naer(a.b.h, b.b.h + 2 * Math.min(h, k.sidelommeH(s))); naer(a.b.w, b.b.w); assert.equal(m.varsler.length, 0, m.varsler.join());
    assert.equal(a.dalStreker.length, 2); assert.ok(k.syrekkefolge(s).some((x) => /^Sidelommene/.test(x))); k.figur3D(s, 0.5);
  }
});

test('der brettede lommer ikke går, sier appen hvorfor', () => {
  for (const type of Object.keys(k.BASENAVN)) { const s = k.lag(['base.type', type]); assert.equal(!k.brettGrunn(s), type === 'klaff'); }
});
