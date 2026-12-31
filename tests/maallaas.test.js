const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const kopi = (s) => JSON.parse(JSON.stringify(s)), smaa = Object.keys(k.standardState().base.smaa).filter((x) => x !== 'slag');
const modeller = Object.keys(k.BASENAVN).filter((t) => t !== 'smaa').map((t) => k.lag(['nivaa', 'erfaren'], ['base.type', t])).concat(smaa.map((x) => k.lag(['nivaa', 'erfaren'], ['base.type', 'smaa'], ['base.smaa.slag', x])));
modeller.push(k.lag(['nivaa', 'erfaren'], ['base.type', 'omslag'], ['base.omslag.slag', 'lommetoerkle']), k.lag(['nivaa', 'erfaren'], ['base.type', 'omslag'], ['base.omslag.slag', 'naalebok']));
const navn = (s) => s.base.type + ' ' + (s.base.type === 'smaa' ? s.base.smaa.slag : ''), laas = (s) => { const q = kopi(s); q.ui.laasMaal = true; return q; };
const lik = (a, b, t) => assert.ok(Math.abs(a - b) < 1e-6 * Math.max(1, Math.abs(b)), t + ': ' + a + ' og ' + b);

test('låsen holder forholdet på alle modeller, også etter mange endringer', () => {
  let n = 0;
  for (const s of modeller) {
    const par = k.laasPar(s); if (par.length < 2) continue; n++;
    const q = laas(s), start = par.map((f) => k.feltLes(q, f));
    for (let i = 0; i < 60; i++) { const f = par[i % par.length], mn = k.feltMin(q, f), mx = k.feltMaks(q, f); assert.ok(mn <= mx, navn(s)); k.feltSkriv(q, f, mn + (mx - mn) * ((i * 37) % 101) / 100); }
    const f0 = k.feltLes(q, par[0]) / start[0];
    par.forEach((f, i) => { const v = k.feltLes(q, f); lik(v / start[i], f0, navn(s) + f.sti); assert.ok(v >= f.min - 1e-6 && v <= f.maks + 1e-6, navn(s) + f.sti + v); });
    assert.equal(k.FELT.filter((f) => /^(ui\.laasMaal|laasvalg\.)/.test(f.sti) && k.feltSynes(s, f)).length, 1, navn(s));
  }
  assert.ok(n > 18, String(n));
});
test('uten lås endres bare målet som blir endret', () => {
  for (const s of modeller) for (const f of k.laasPar(s)) {
    const q = kopi(s), v = k.feltLes(s, f), ny = v + 5 > k.feltMaks(s, f) ? v - 5 : v + 5; k.feltSkriv(q, f, ny); assert.equal(k.feltLes(q, f), ny);
    k.laasPar(s).filter((x) => x !== f).forEach((x) => assert.equal(k.feltLes(q, x), k.feltLes(s, x), navn(s) + x.sti));
  }
});
test('punktene å dra i holder forholdet når målene er låst', () => {
  for (const s of modeller) { const q0 = laas(s), par = k.laasPar(s); if (par.length < 2) continue;
    for (const g of k.grepPunkter(q0).filter((x) => /^G[bh]$/.test(x.id) && par.includes(x.felt[0].f))) { const q = kopi(q0), d = g.felt[0].d; assert.ok(k.draGrep(q, g, q0, [d[0] * 6, d[1] * 6]), navn(s) + g.id);
      const r = par.map((f) => k.feltLes(q, f) / k.feltLes(q0, f)); assert.ok(r[0] > 1.001, navn(s) + g.id); r.forEach((x) => lik(x, r[0], navn(s) + g.id)); } }
});
test('bredde og høyde gir ferdig mål som bedt om, med og uten lås', () => {
  for (const type of ['klaff', 'konvolutt', 'glidelaas', 'kort', 'snorepose', 'kryss']) for (const paa of [false, true]) {
    const s = k.lag(['nivaa', 'erfaren'], ['base.type', type]); s.ui.laasMaal = paa; const fb = k.FELT.find((f) => f.sti === 'base.bredde'), h0 = s.base.hoyde, b0 = s.base.bredde;
    k.feltSkriv(s, fb, b0 * 1.2); const m = k.bygg(s).info.find((i) => i[0] === 'Ferdig mål'); if (!m) continue;
    lik(m[1][0], b0 * 1.2, type); lik(m[1][1], paa ? h0 * 1.2 : h0, type);
  }
});
