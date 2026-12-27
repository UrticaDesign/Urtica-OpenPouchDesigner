const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const T = '20261227130000';
const bro = (...e) => k.lag(['details.sashiko.motiv', 'asanoha'], ['details.metode.dekor', 'broderi'], ['details.motiv.type', 'nesle'], ['details.metode.motiv', 'broderi'], ['details.motiv.stoerrelse', 30], ['ui.broderiFormat', 'begge'], ...e);
/* egne lesere: gir alle nålestikk i tideler av en millimeter, y nedover */
function lesDST(b) {
  const v = [[2, 2, 3, 81], [1, 2, 3, 27], [0, 2, 3, 9], [1, 0, 1, 3], [0, 0, 1, 1]], w = [[2, 5, 4, 81], [1, 5, 4, 27], [0, 5, 4, 9], [1, 7, 6, 3], [0, 7, 6, 1]];
  const sum = (o, l) => l.reduce((s, [n, p, m, g]) => s + ((b[o + n] >> p) & 1) * g - ((b[o + n] >> m) & 1) * g, 0);
  let x = 0, y = 0, farger = 0, slutt = false; const ut = [];
  for (let o = 512; o < b.length; o += 3) {
    if (b[o + 2] === 0xF3) { slutt = true; break; }
    if (b[o + 2] === 0xC3) { farger++; continue; }
    x += sum(o, v); y -= sum(o, w); if (!(b[o + 2] & 0x80)) ut.push([x, y]);
  }
  return { ut, farger, slutt, x, y };
}
function lesJEF(b) {
  const i32 = (o) => b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24, s8 = (v) => (v > 127 ? v - 256 : v);
  let x = 0, y = 0, farger = 0, slutt = false; const ut = [];
  for (let o = i32(0); o < b.length; o += 2) {
    if (b[o] !== 0x80) { x += s8(b[o]); y -= s8(b[o + 1]); ut.push([x, y]); continue; }
    if (b[o + 1] === 0x10) { slutt = true; break; }
    if (b[o + 1] === 1) farger++;
    o += 2; x += s8(b[o]); y -= s8(b[o + 1]);
  }
  return { ut, farger, slutt, x, y, traader: i32(24), ramme: i32(32) };
}
const avstand = (p, l) => Math.min(...l.slice(1).map((b, i) => {
  const a = l[i], x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1)));
  return Math.hypot(p[0] - a[0] - t * x, p[1] - a[1] - t * y);
}));
const json = (x) => JSON.stringify(x);

test('broderi: DST og JEF har de samme stingene, slutter i midten av rammen og holder seg innenfor den', () => {
  for (const [ramme, [w, h]] of Object.entries(k.RAMMER)) {
    const f = k.broderiFiler(bro(['details.metode.broderamme', ramme]), T);
    f.filter((x) => /dst$/.test(x.navn)).forEach((d) => {
      const a = lesDST(d.innhold), b = lesJEF(f.find((x) => x.navn === d.navn.replace('dst', 'jef')).innhold);
      assert.equal(json(a.ut), json(b.ut)); assert.ok(a.slutt && b.slutt); assert.deepEqual([a.x, a.y, b.x, b.y], [0, 0, 0, 0]);
      assert.equal(b.traader, a.farger + 1); assert.equal(b.farger, a.farger);
      assert.ok(a.ut.every(([x, y]) => Math.abs(x) <= w * 5 + 1 && Math.abs(y) <= h * 5 + 1), d.navn + ' ' + ramme);
    });
  }
});
test('broderi: stingene ligger på linjene i mønsteret, også når rammen er dreid', () => {
  let snudd = 0;
  for (const ramme of Object.keys(k.RAMMER)) {
    const s = bro(['base.bredde', 190], ['details.metode.broderamme', ramme]);
    k.bygg(s).rammer.forEach((r) => {
      if (r.snudd) snudd++;
      const linjer = r.lag.flatMap((l) => l.linjer), d = lesDST(k.lagDST(k.broderiOrdre(s, r), 'x'));
      d.ut.filter((_, i) => i % 7 === 0).forEach(([x, y]) => {
        const v = r.snudd ? [-y / 10, x / 10] : [x / 10, y / 10], p = [r.p[0] + v[0], r.p[1] + v[1]];
        assert.ok(Math.min(...linjer.map((l) => avstand(p, l))) < 0.1);
      });
    });
  }
  assert.ok(snudd > 0);
});
test('broderi: alt på mønsteret kommer med, og ingen sting er for lange', () => {
  const s = bro(), m = k.bygg(s), sum = (l) => l.reduce((n, q) => n + k.linjeLengde(q), 0);
  const plan = m.rammer.flatMap((r) => r.lag).flatMap((l) => l.linjer), del = m.deler.filter((d) => d.ytter);
  const a = sum(plan), b = del.reduce((n, d) => n + sum(d.sashiko) + sum(d.motiv), 0);
  assert.ok(Math.abs(a / b - 1) < 0.01, `${a} mot ${b}`);
  m.rammer.forEach((r) => k.broderiOrdre(s, r).forEach((o) => { if (o[0] === 'sting') assert.ok(Math.hypot(o[1], o[2]) <= 28, 'sting ' + o); }));
});
test('broderi: ingen filer uten broderimaskin, og syveiledningen sier når du klipper', () => {
  assert.equal(k.bygg(k.lag(['details.sashiko.motiv', 'asanoha'])).rammer, undefined);
  const steg = k.syrekkefolge(bro()).join('\n');
  assert.match(steg, /Vent med å klippe ut.*\n.*broderirammen.*\nKlipp delene/);
});
test('broderi: ZIP-en har riktig hode og innhold', () => {
  const f = k.broderiFiler(bro(['ui.broderiFormat', 'dst']), T), z = Buffer.from(k.lagZip(f));
  assert.equal(z.readUInt32LE(0), 0x04034b50); assert.equal(z.readUInt16LE(z.length - 12), f.length);
  assert.ok(f.every((x) => /\.(dst|txt)$/.test(x.navn))); assert.ok(z.includes(Buffer.from(f[0].innhold)));
});
