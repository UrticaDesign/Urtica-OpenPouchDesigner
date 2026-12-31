const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');

test('vrengeåpningen flyttes langs kanten, holder lengden og blir liggende på sømlinjen, i alle maler', () => {
  for (const m of Object.keys(k.MALER)) {
    const start = k.standardState(); start.nivaa = 'erfaren';
    const s = k.brukMal(start, m), foer = k.bygg(s);
    for (const plass of [0, 30, 100]) {
      s.base.vrengeplass = plass; const etter = k.bygg(s);
      assert.equal(etter.varsler.length, foer.varsler.length, m);
      etter.deler.forEach((d, i) => {
        if (!d.vreng) return;
        assert.ok(Math.abs(d.vreng.l - foer.deler[i].vreng.l) < 0.01, m);
        const p = d.soemPoly, a = Math.min(...p.map((q, j) => { const r = p[(j + 1) % p.length], x = r[0] - q[0], y = r[1] - q[1], t = Math.max(0, Math.min(1, ((d.vreng.midt[0] - q[0]) * x + (d.vreng.midt[1] - q[1]) * y) / (x * x + y * y || 1))); return Math.hypot(q[0] + t * x - d.vreng.midt[0], q[1] + t * y - d.vreng.midt[1]); }));
        assert.ok(a < 0.6, m + ' ' + a);
      });
    }
  }
});
test('klaff: åpningen kan ligge på begge sidene av forsiden, og 0 er øverst', () => {
  const med = (plass, langs) => { const s = k.lag(['base.klaff.vrengplass', plass], ['base.vrengeplass', langs]); return k.bygg(s).deler[0]; };
  const a = med('side', 50), b = med('andre', 50);
  assert.ok(Math.abs(a.vreng.midt[0] - a.soem.x - a.soem.w) < 0.1 && Math.abs(b.vreng.midt[0] - b.soem.x) < 0.1);
  for (const x of ['side', 'andre']) assert.ok(med(x, 0).vreng.midt[1] < med(x, 50).vreng.midt[1] && med(x, 50).vreng.midt[1] < med(x, 100).vreng.midt[1]);
});
test('skål: åpningen kan ligge på hver av de fire kantene', () => {
  const v = (r) => { const d = k.bygg(k.lag(['nivaa', 'erfaren'], ['base.type', 'smaa'], ['base.smaa.slag', 'skaal'], ['base.vrengkant', r])).deler[0]; return [d.vreng.midt[0] - d.soem.x, d.vreng.midt[1] - d.soem.y, d.soem.w, d.soem.h]; };
  assert.ok(v('oppe')[1] < 0.1); assert.ok(v('venstre')[0] < 0.1); let x = v('hoyre'); assert.ok(Math.abs(x[0] - x[2]) < 0.1); x = v('nede'); assert.ok(Math.abs(x[1] - x[3]) < 0.1);
});
