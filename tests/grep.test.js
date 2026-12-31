const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const kopi = (s) => JSON.parse(JSON.stringify(s)), smaa = Object.keys(k.standardState().base.smaa).filter((x) => x !== 'slag');
const modeller = Object.keys(k.BASENAVN).filter((t) => t !== 'smaa').map((t) => k.lag(['nivaa', 'erfaren'], ['base.type', t])).concat(smaa.map((x) => k.lag(['nivaa', 'erfaren'], ['base.type', 'smaa'], ['base.smaa.slag', x])));
const navn = (s) => s.base.type + ' ' + (s.base.type === 'smaa' ? s.base.smaa.slag : '');

test('punktene å dra i følger fingeren på alle modeller', () => {
  let n = 0;
  for (const s of modeller) for (const g of k.grepPunkter(s)) {
    /* fire trinn på hvert felt, og punktet skal ligge der det ble dratt */
    const D = [0, 0]; g.felt.forEach((f) => { const v = k.feltLes(s, f.f), ned = v + 4 > k.feltMaks(s, f.f) ? -4 : 4; D[0] += f.d[0] * ned; D[1] += f.d[1] * ned; });
    const q = kopi(s), ok = k.draGrep(q, g, s, D), etter = k.grepSteder(q, k.bygg(q)).find((x) => x.id === g.id); n++;
    assert.ok(ok && etter, navn(s) + g.id);
    const flyttet = [etter.p[0] - g.p[0], etter.p[1] - g.p[1]], akse = g.vei === 'x' ? [0] : g.vei === 'y' ? [1] : [0, 1];
    for (const a of akse) assert.ok(Math.abs(flyttet[a] - D[a]) < 0.35 * Math.hypot(D[0], D[1]) + 1.5, navn(s) + ' ' + g.id + ' ' + flyttet + ' bedt ' + D);
  }
  assert.ok(n > 80, String(n));
});
test('et øye som dras inn i glidelåsen, blir stående', () => {
  const s = k.lag(['nivaa', 'erfaren'], ['base.type', 'smaa'], ['base.smaa.slag', 'figur']), g = k.grepPunkter(s).find((x) => x.id === 'Ov'), q = kopi(s);
  assert.equal(k.draGrep(q, g, s, [0, 45]), false); assert.equal(JSON.stringify(q.base), JSON.stringify(s.base));
});
test('tabellen har alle målene som kan endres i verktøyboksene, og bare dem som gjelder', () => {
  for (const s of modeller) {
    const l = k.maalfelter(s).flatMap((g) => g.l); assert.ok(l.length > 1, navn(s));
    for (const f of l) { const v = k.feltLes(s, f); assert.ok(isFinite(v), navn(s) + f.sti); assert.ok(!f.vis || f.vis(s)); }
    for (const f of k.FELT.filter((x) => ['maal', 'form', 'lukking', 'ansikt'].includes(x.gr) && (x.type === 'mm' || x.type === 'tall') && (!x.vis || x.vis(s)))) assert.ok(l.includes(f), navn(s) + f.sti);
  }
});
