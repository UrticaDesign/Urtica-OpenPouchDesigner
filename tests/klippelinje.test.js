const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const mi = (a, b) => [a[0] - b[0], a[1] - b[1]], kr = (a, b) => a[0] * b[1] - a[1] * b[0];
function selvkryss(p) {
  let n = 0;
  for (let i = 0; i < p.length; i++) for (let j = i + 2; j < p.length; j++) {
    if (i === 0 && j === p.length - 1) continue;
    const u = mi(p[i + 1], p[i]), v = mi(p[(j + 1) % p.length], p[j]), q = kr(u, v), w = mi(p[j], p[i]);
    if (Math.abs(q) < 1e-9) continue;
    const t = kr(w, v) / q, r = kr(w, u) / q;
    if (t > 1e-6 && t < 1 - 1e-6 && r > 1e-6 && r < 1 - 1e-6) n++;
  }
  return n;
}
function avstand(p, a, b) { const e = mi(b, a), l = e[0] ** 2 + e[1] ** 2, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * e[0] + (p[1] - a[1]) * e[1]) / l)) : 0; return Math.hypot(p[0] - a[0] - t * e[0], p[1] - a[1] - t * e[1]); }
/* minste avstand fra klippelinjen til sømlinjen, målt for hver millimeter */
function minst(p, soem) {
  let m = 1e9;
  p.forEach((a, i) => { const b = p[(i + 1) % p.length], n = Math.max(1, Math.ceil(Math.hypot(...mi(b, a)))); for (let t = 0; t < n; t++) { const x = [a[0] + (b[0] - a[0]) * t / n, a[1] + (b[1] - a[1]) * t / n]; soem.forEach((c, j) => { m = Math.min(m, avstand(x, c, soem[(j + 1) % soem.length])); }); } });
  return m;
}
/* remser klippes med sømrom bare langs noen av kantene */
const REMSE = /hempe|kurvhank|stropp|fane|belegg|oere|loekke|endestykke/;
function sjekk(s, navn) {
  const r = s.base.soemrom;
  for (const d of k.bygg(s).deler) {
    if (d.kantet || (!d.antall.for && REMSE.test(d.id))) continue;
    assert.equal(selvkryss(d.poly), 0, navn + ' ' + d.id + ' krysser seg selv');
    const m = minst(d.poly, d.soemPoly); assert.ok(m > r - 0.25, navn + ' ' + d.id + ': ' + m.toFixed(2) + ' av ' + r);
  }
}

test('klippelinjen krysser aldri seg selv og ligger aldri nærmere sømlinjen enn sømrommet, i alle maler', () => {
  for (const id of Object.keys(k.MALER)) for (const r of [5, 10, 15]) {
    const s = k.lag(['nivaa', 'erfaren']), m = k.MALER[id]; k.flett(s.base, m.base); if (m.details) k.flett(s.details, m.details); s.base.soemrom = r;
    sjekk(s, id + ' ' + r);
  }
});

test('klippelinjen er hel i alle former på snoreposen og i alle små modeller, også ytterst i målene', () => {
  for (const bunn of Object.keys(k.FELT.find((f) => f.sti === 'base.snorepose.bunn').valg)) for (const [b, h] of [[200, 150], [100, 120], [150, 200]]) sjekk(k.lag(['nivaa', 'erfaren'], ['base.type', 'snorepose'], ['base.snorepose.bunn', bunn], ['base.bredde', b], ['base.hoyde', h]), bunn + b);
  for (const f of k.FELT.filter((f) => /^base\.smaa\..+\./.test(f.sti) && f.type === 'mm')) for (const v of [f.min, f.maks]) sjekk(k.lag(['nivaa', 'erfaren'], ['base.type', 'smaa'], ['base.smaa.slag', f.sti.split('.')[2]], [f.sti, v]), f.sti + v);
});

test('kurven får aldri negativt mål: en pose som er for lav, får et varsel og ingen kurv', () => {
  for (const [b, h] of [[154, 58], [80, 40], [180, 220]]) {
    const s = k.lag(['nivaa', 'erfaren'], ['base.type', 'snorepose'], ['base.snorepose.bunn', 'firkant'], ['base.snorepose.kurv', true], ['base.bredde', b], ['base.hoyde', h], ['base.snorepose.kurvhoyde', 50]), m = k.bygg(s), i = m.info.find((x) => x[0] === 'Kurven, bredde og høyde');
    if (h > 100) assert.ok(i && i[1][1] > 0); else { assert.ok(!i && !m.deler.some((d) => d.id === 'kurv')); assert.ok(m.varsler.some((v) => /for lav til en kurv/.test(v))); }
  }
});

test('bretten i bunnen stopper ved de utklipte firkantene', () => {
  const s = k.lag(['nivaa', 'erfaren'], ['base.type', 'snorepose'], ['base.snorepose.bunn', 'firkant'], ['base.bredde', 150], ['base.hoyde', 200], ['base.snorepose.firkant', 30]), d = k.bygg(s).deler[0], l = d.brettStreker[0];
  assert.ok(Math.abs(Math.abs(l[0][0] - l[1][0]) - 90) < 0.1);
});

test('klippemerkene ved brettene holder seg innenfor klippelinjen', () => {
  for (const r of [5, 10]) { const d = { hakk: [], brettStreker: [[[0, 0], [100, 0]]], dalStreker: [] }, l = k.broderiKantmerker(d, Math.min(6, r - 1)); assert.equal(l.length, 2); assert.ok(Math.abs(l[0][1][0]) <= r - 1 + 1e-6); }
});

test('hakk begynner på klippelinjen og krysser ikke hverandre, og hjørner som går innover, har ett rett klipp', () => {
  const side = (a, b, c) => kr(mi(b, a), mi(c, a)), krysser = (a, b, c, d) => side(a, b, c) * side(a, b, d) < -1e-6 && side(c, d, a) * side(c, d, b) < -1e-6;
  const kant = (p, l) => Math.min(...l.map((a, i) => avstand(p, a, l[(i + 1) % l.length]))), lag = k.hakkStreker;
  let navn = '';
  k.hakkStreker = function (state, om, s, bredde, klipp) {
    const ut = lag(state, om, s, bredde, klipp), n = om.pkt.length;
    ut.forEach((h, i) => {
      assert.ok(kant(h[0], klipp) < 0.35 && (h.length < 3 || kant(h[2], klipp) < 0.35), navn + ': et hakk ligger løst');
      for (let j = i + 1; j < ut.length; j++) for (let a = 1; a < h.length; a++) for (let b = 1; b < ut[j].length; b++) assert.ok(!krysser(h[a - 1], h[a], ut[j][b - 1], ut[j][b]), navn + ': to hakk krysser hverandre');
    });
    if (s > 3) om.pkt.forEach((p, i) => {
      const e = mi(p, om.pkt[(i + n - 1) % n]), f = mi(om.pkt[(i + 1) % n], p);
      if (Math.atan2(kr(e, f), e[0] * f[0] + e[1] * f[1]) < -0.35) assert.equal(ut.filter(h => h.length === 2 && Math.abs(Math.hypot(...mi(h[1], p)) - 2) < 1.1).length, 1, navn + ': hjørnet mangler klippet');
    });
    return ut;
  };
  try {
    for (const id of Object.keys(k.MALER)) for (const r of [6, 10]) {
      const s = k.lag(['nivaa', 'erfaren']), m = k.MALER[id]; k.flett(s.base, m.base); if (m.details) k.flett(s.details, m.details); s.base.soemrom = r; navn = id + ' ' + r; k.bygg(s);
    }
    /* målene fra den runde myntlommeboken der hakkene krysset hverandre i hjørnet ved klaffen */
    const s = k.lag(['nivaa', 'erfaren']); k.flett(s.base, k.MALER.rundmynt.base); Object.assign(s.base.rund, { diameter: 139, utsnitt: 11, bredde: 77, lengde: 75, radius: 33 }); navn = 'rund myntlommebok'; k.bygg(s);
  } finally { k.hakkStreker = lag; }
});
