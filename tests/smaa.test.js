const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const naer = (a, b, m) => assert.ok(Math.abs(a - b) < 0.6, m + ': ' + a + ' og ' + b);
const lag = (slag, valg = {}, ...mer) => k.lag(['nivaa', 'erfaren'], ['base.type', 'smaa'], ['base.smaa.slag', slag], ...Object.entries(valg).map(([n, v]) => ['base.smaa.' + slag + '.' + n, v]), ...mer);
const slag = Object.keys(k.SMAA);

test('små modeller: alle bygges uten varsler, med tekst, figur og 3D', () => {
  assert.equal(slag.length, 19);
  for (const n of slag) {
    const s = lag(n), m = k.bygg(s);
    assert.equal(m.varsler.length, 0, n + ': ' + m.varsler);
    assert.ok(k.syrekkefolge(s).length >= 4, n);
    const tall = JSON.stringify([m.deler, k.ferdigFigur(s), k.figur3D(s, 0), k.figur3D(s, 0.5), k.figur3D(s, 1)], (a, v) => { if (typeof v === 'number' && !isFinite(v)) throw new Error(n + ' ' + a); return v; });
    assert.ok(tall.length > 1000);
  }
});

test('små modeller: ytterpunktene av hvert mål gir gyldige deler', () => {
  for (const f of k.FELT.filter((f) => f.sti.startsWith('base.smaa.') && f.sti !== 'base.smaa.slag')) {
    const n = f.sti.split('.')[2], verdier = f.valg ? Object.keys(f.valg) : f.type === 'ja' ? [true, false] : [f.min, f.maks];
    for (const v of verdier) {
      const s = lag(n); k.settSti(s, f.sti, v);
      const m = k.bygg(s); k.syrekkefolge(s); k.ferdigFigur(s); k.figur3D(s, 0);
      for (const d of m.deler) for (const p of d.poly) assert.ok(isFinite(p[0] + p[1]), f.sti + ' ' + v);
      assert.ok(m.deler.every((d) => d.soem.w > 5 && d.soem.h > 5), f.sti + ' ' + v);
    }
  }
});

test('mandelform: de to spissene ligger på samme høyde, og lommeboken er lengden bred', () => {
  const d = k.bygg(lag('mandel', { lengde: 140, opp: 28, ned: 55 })).deler[0];
  naer(d.soem.w, 140, 'bredde'); naer(d.soem.h, 83, 'høyde'); assert.equal(d.antall.ytter, 2);
});

test('parallellogram: sidene er like lange, og brettelinjene står en lommebok fra hverandre', () => {
  const m = k.bygg(lag('parallell', { bredde: 90, hoyde: 180, skraa: 70 })), d = m.deler[0];
  naer(d.soem.w, 2 * 90 + 70, 'bredde');
  naer(Math.abs(d.brettStreker[0][0][0] - d.brettStreker[1][0][0]), 90, 'bretter');
  /* trykknappene møtes midt på hver side: like langt fra bretten mellom dem */
  const x = d.symboler.filter((s) => s.type === 'knapp').map((s) => s.p[0]), b = Math.max(...d.brettStreker.map((l) => l[0][0]));
  naer(Math.abs(x[0] - b), Math.abs(x[1] - b), 'knapper');
});

test('trekkspill av én strimmel: lengden er summen av feltene, og knappen treffer motstykket', () => {
  const v = { hoyde: 95, lommer: 3, trinn: 10, klaff: 60 }, m = k.bygg(lag('strimmel', v)), d = m.deler[0];
  /* klaff + bakside + opp og ned for hver lomme: 60 + 95 + 85 + 85 + 75 + 75 + 65 */
  naer(d.soem.h, 540, 'lengde'); assert.equal(d.brettStreker.length + d.dalStreker.length, 6);
  const y = d.symboler.filter((s) => s.type === 'knapp').map((s) => s.p[1] - d.soem.y);
  /* klaffen: 60 − 13 = 47 fra overkanten. Forsiden: overkanten av lommen ligger 30 fra overkanten, og knappen 17 under den */
  naer(y[0], 13, 'klaff'); naer(540 - y[1], 47 - 30, 'forside');
});

test('skål: to og to knapper møtes når hjørnet klemmes sammen', () => {
  const d = k.bygg(lag('skaal', { kant: 40 })).deler[0], p = d.symboler.filter((s) => s.type === 'knapp').map((s) => [s.p[0] - d.soem.x, s.p[1] - d.soem.y]);
  assert.equal(p.length, 8); naer(p[0][0], p[1][1], 'x og y'); naer(p[0][1], p[1][0], 'y og x'); naer(p[0][0], 40, 'på brettelinjen');
});

test('uten søm: spaltene klippes ut, og er lengre enn tungen', () => {
  const m = k.bygg(lag('utensoem')), d = m.deler[0], sn = d.symboler.filter((s) => s.klipp);
  assert.equal(sn.length, 3); assert.equal(d.antall.for, 0);
  assert.ok(sn.every((s) => s.linjer.length === 1));
  naer(sn[0].linjer[0][1][1] - sn[0].linjer[0][0][1], 31, 'spalte');
});

test('pennebånd: hempen er lang nok rundt pennen, og strikken kortere enn veien rundt boken', () => {
  const m = k.penneMaal(lag('pennebaand', { penn: 11, hoyde: 210, tykk: 15, panel: 110 }));
  assert.ok(m.l > 11 * (1 + Math.PI / 2)); assert.ok(m.strikk - 20 < 2 * (210 + 15) - 110);
});

test('kurv: hjørnet som klippes ut, gir bunnen, og klaffen brettes ned', () => {
  const d = k.bygg(lag('kurv', { bredde: 160, dybde: 110, hoyde: 110, brett: 45 })).deler[0];
  naer(d.soem.w, 270, 'halve omkretsen'); naer(d.soem.h, 45 + 110 + 55, 'høyde'); assert.equal(d.dalStreker.length, 1);
});

test('etui til ringperm: varsel når stripen er lengre enn etuiet', () => {
  assert.equal(k.bygg(lag('permetui', { hull: '4', hoyde: 300 })).varsler.length, 0);
  assert.ok(k.bygg(lag('permetui', { hull: '4', hoyde: 200 })).varsler.length > 0);
});

test('små modeller finnes bare i Erfaren', () => {
  for (const n of slag) assert.ok(k.trengerErfaren(lag(n)), n);
});

test('blonde: følger kanten på klaffen, og finnes ikke med kantbånd', () => {
  const s = k.lag(['details.blonde.paa', true], ['base.klaff.form', 'rett']);
  naer(k.blondeLengde(s), 120 + 2 * 60, 'to sider og bunnen');
  assert.ok(k.syrekkefolge(s).some((t) => t.includes('blonden')));
  k.settSti(s, 'base.kant.type', 'baand'); assert.ok(!k.harBlonde(s));
});

const pkt = (l, m = 'avstand') => { let s = 0; for (let i = 1; i < l.length; i++) s += Math.hypot(l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]); return s; };
/* lengden på sømlinjen mellom de to endene av glidelåsen, målt med klokken */
const laasvei = (d) => { const v = d.laasvei[0], n = d.soemPoly.length, i0 = naermest(d.soemPoly, v.a), i1 = naermest(d.soemPoly, v.b), l = [d.soemPoly[i0]]; for (let i = i0; i !== i1;) { i = (i + 1) % n; l.push(d.soemPoly[i]); } return pkt(l); };
const naermest = (poly, p) => poly.reduce((b, q, i) => Math.hypot(q[0] - p[0], q[1] - p[1]) < Math.hypot(poly[b][0] - p[0], poly[b][1] - p[1]) ? i : b, 0);

test('figur med glidelås: forsiden i to deler og låsen er like høy som baksiden, i alle former', () => {
  for (const form of Object.keys(k.FIGURFORM)) {
    const [bredde, hoyde, laas] = k.FIGURSTART[form], s = lag('figur', { form, bredde, hoyde, laas }), m = k.bygg(s), [o, n, b] = m.deler;
    assert.equal(m.varsler.length, 0, form + m.varsler);
    naer(o.soem.h + n.soem.h + k.laasBredde(s), b.soem.h, form); naer(b.soem.w, bredde, form); naer(b.soem.h, hoyde, form);
    assert.ok(m.deler.every((d, i) => i > 2 || (d.antall.ytter === 1 && d.antall.for === 1)));
    assert.ok(k.laasAapning(s) > 100 && k.laasAapning(s) <= bredde + 1, form);
  }
});

test('hjerte: de to buene går over i rette kanter, og hakket ligger midt på', () => {
  const p = k.figurOmriss('hjerte', 160, 145).pkt, y = (x) => Math.min(...p.filter((q) => Math.abs(q[0] - x) < 3).map((q) => q[1]));
  naer(y(0.265 * 160), 0, 'toppen av buen'); assert.ok(y(80) > 15); naer(Math.max(...p.map((q) => q[1])), 145, 'spiss');
  naer(Math.min(...p.map((q) => q[0])), 0, 'venstre'); naer(Math.max(...p.map((q) => q[0])), 160, 'høyre');
});

test('glidelås rundt hjørnet: låsen er to rette stykker og en kvart sirkel, og delene ligger like langt fra den', () => {
  const s = lag('hjoerne', { bredde: 210, hoyde: 140, kant: 35, radius: 30 }), [y, i] = k.bygg(s).deler, l = 145 + 75 + Math.PI * 15, v = k.laasBredde(s) / 2;
  assert.equal(k.laasAapning(s), Math.ceil(l)); 
  naer(laasvei(y), l + Math.PI / 2 * v + 0, 'ytre'); naer(laasvei(i), l - Math.PI / 2 * v, 'indre');
});

test('glidelås i spiral: arealet er røret uten glidelåsen, og endene går rundt posen', () => {
  for (const runder of [1, 3, 6]) {
    const W = 100, H = 200, s = lag('spiral', { bredde: W, hoyde: H, runder }), d = k.bygg(s).deler[0], L = Math.hypot(runder * 2 * W, H);
    assert.equal(k.laasAapning(s), Math.ceil(L));
    let a = 0; d.soemPoly.forEach((p, i) => { const q = d.soemPoly[(i + 1) % d.soemPoly.length]; a += (p[0] * q[1] - q[0] * p[1]) / 2; });
    assert.ok(Math.abs(Math.abs(a) + L * k.laasBredde(s) - 2 * W * H) < 5, 'areal ' + a);
    /* skråkanten og glidelåsen fyller til sammen en runde */
    const ende = d.soem.h * Math.hypot(L, 0) / H; naer(ende + k.laasBredde(s) * L / H, 2 * W, 'ende');
  }
});

test('halvkule: fire kiler og glidelåsen fyller kanten rundt bunnen, og låsen går over toppen', () => {
  for (const D of [80, 130, 260]) {
    const s = lag('halvkule', { diameter: D }), m = k.bygg(s), d = m.deler[0], v = k.laasBredde(s), y = Math.max(...d.soemPoly.map((p) => p[1])), xs = d.soemPoly.filter((p) => Math.abs(p[1] - y) < 0.01).map((p) => p[0]);
    naer(4 * (Math.max(...xs) - Math.min(...xs)) + 2 * v, Math.PI * D, 'kanten'); assert.equal(d.antall.ytter, 4);
    assert.ok(k.laasAapning(s) > Math.PI * D / 2, 'lengre enn buen, for kanten av kilen er buet'); assert.ok(m.deler[1].soem.w - D < 0.1);
  }
});

test('modeller med glidelås: buede låser kan ikke være plast eller usynlige, og merkene ligger på delene', () => {
  assert.equal(k.laasUtelukket(lag('hjoerne')).length, 2); assert.equal(k.laasUtelukket(lag('figur')).length, 1);
  for (const [n, antall] of [['figur', 2], ['hjoerne', 2], ['spiral', 1], ['halvkule', 1]]) assert.equal(k.bygg(lag(n)).deler.filter((d) => d.laas && d.laas.length).length, antall, n);
});

test('tulipanpose: fire like blader, og snoren er lang nok til at posen kan ligge flat', () => {
  const m = k.bygg(lag('tulipan', { bunn: 80, blad: 150 })), d = m.deler[0], h = d.symboler.filter((s) => s.type === 'hull').map((s) => s.p);
  naer(d.soem.w, 380, 'bredde'); naer(d.soem.h, 380, 'høyde'); assert.equal(h.length, 8);
  const c = [d.soem.x + 190, d.soem.y + 190]; h.sort((a, b) => Math.atan2(a[1] - c[1], a[0] - c[0]) - Math.atan2(b[1] - c[1], b[0] - c[0]));
  assert.ok(m.info[2][1][0] >= pkt([...h, h[0]]) + 250); h.forEach((p) => naer(Math.hypot(p[0] - c[0], p[1] - c[1]), Math.hypot(h[0][0] - c[0], h[0][1] - c[1]), 'like langt ut'));
});

test('origami: hjørnet lander på kanten i høyde med bretten, og knappen treffer motstykket', () => {
  const s = lag('origami', { bredde: 170 }), m = k.origamiMaal(s), D = m.D, t = m.t, sp = (p, a, b) => { const e = [b[0] - a[0], b[1] - a[1]], l = e[0] ** 2 + e[1] ** 2, u = ((p[0] - a[0]) * e[0] + (p[1] - a[1]) * e[1]) / l; return [2 * (a[0] + u * e[0]) - p[0], 2 * (a[1] + u * e[1]) - p[1]]; };
  naer(m.S, D / Math.SQRT2, 'side'); naer(D - 2 * t, 170, 'overkant');
  const q = sp([D, 0], [m.x, 0], [D - t, t]); naer(q[0], t, 'x'); naer(q[1], t, 'h');
  const d = k.bygg(s).deler[0], til = (p) => { const x = p[0] - d.soem.x, y = p[1] - d.soem.y; return [(x + m.S - y) / Math.SQRT2, (m.S - x - y) / Math.SQRT2]; };
  const [a, b] = d.symboler.filter((x) => x.type === 'knapp').map((x) => til(x.p)), ned = [a[0], 2 * t - a[1]], treff = sp(b, [m.x, 0], [D - t, t]);
  naer(ned[0], treff[0], 'knapp x'); naer(ned[1], treff[1], 'knapp h');
});
test('ferdig mål er det delene måler, og 3D av skålen er ikke større enn stoffet', () => {
  const g = (...e) => k.lag(['nivaa', 'erfaren'], ...e), bredde = (s) => { const x = k.bygg(s).deler[0].soemPoly.map((p) => p[0]); return Math.max(...x) - Math.min(...x); };
  for (const ned of [40, 90, 130]) { const s = g(['base.type', 'smaa'], ['base.smaa.slag', 'mandel'], ['base.smaa.mandel.ned', ned]); assert.ok(Math.abs(k.bygg(s).info[0][1][0] - bredde(s)) < 0.1, String(ned)); }
  for (const b of [40, 105]) assert.match(k.bygg(g(['base.type', 'boeyle'], ['base.bredde', b])).varsler.join(), /smalere enn bøylen/);
  for (const form of ['rektangel', 'trekant', 'sirkel']) for (const flytt of [0, 30, 60]) {
    const s = g(['base.type', 'smaa'], ['base.smaa.slag', 'skaal'], ['base.smaa.skaal.form', form], ['base.smaa.skaal.flytt', flytt]), m = k.skaalMaal(s), x = k.figur3D(s, 0).flater.flatMap((f) => [...f.p]).map((p) => p[0]);
    assert.ok(Math.max(...x) - Math.min(...x) <= m.W + 0.6, form + flytt);
  }
});
