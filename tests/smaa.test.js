const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const naer = (a, b, m) => assert.ok(Math.abs(a - b) < 0.6, m + ': ' + a + ' og ' + b);
const lag = (slag, valg = {}, ...mer) => k.lag(['nivaa', 'erfaren'], ['base.type', 'smaa'], ['base.smaa.slag', slag], ...Object.entries(valg).map(([n, v]) => ['base.smaa.' + slag + '.' + n, v]), ...mer);
const slag = Object.keys(k.SMAA);

test('små modeller: alle bygges uten varsler, med tekst, figur og 3D', () => {
  assert.equal(slag.length, 13);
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
    const n = f.sti.split('.')[2], verdier = f.type === 'valg' ? Object.keys(f.valg) : f.type === 'ja' ? [true, false] : [f.min, f.maks];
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
