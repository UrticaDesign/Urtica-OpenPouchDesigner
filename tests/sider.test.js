const test = require('node:test'), assert = require('node:assert'), k = require('./kjerne.js');
const naer = (a, b, m) => assert.ok(Math.abs(a - b) < 0.6, (m || '') + ' ' + a + ' ≠ ' + b);
test('side bare på den ene siden, og to ulike sider', () => {
  for (const vinger of ['integrert', 'paasatt', 'trekkspill']) for (const side of ['hoyre', 'venstre']) for (const smal of [0, 25]) for (const forside of [100, 75]) {
    const s = k.lag(['nivaa', 'erfaren'], ['base.bredde', 160], ['base.dybde', 40], ['base.vrengeaapning', 40], ['base.klaff.hoyde', 50], ['base.klaff.vinger', vinger], ['base.klaff.sider', side], ['base.klaff.dybde2', smal], ['base.klaff.forsideProsent', forside]);
    const m = k.bygg(s), navn = [vinger, side, smal, forside].join(' '), h = m.deler[0];
    assert.equal(m.varsler.length, 0, navn + m.varsler);
    for (const p of m.par) naer(p.a, p.b, navn + p.navn);
    const sider = m.deler.filter((d) => /^(Side|Trekkspillside)/.test(d.navn));
    if (vinger === 'integrert') { assert.equal(sider.length, 0); naer(h.soem.w, 160 + 40 + smal, navn); }
    else {
      assert.equal(sider.length, smal ? 2 : 1, navn); naer(h.soem.w, 160, navn);
      const bred = sider.find((d) => d.navn.includes(side === 'hoyre' ? 'høyre' : 'venstre')); naer(bred.soem.w, 40, navn);
      if (smal) naer(sider.find((d) => d !== bred).soem.w, 25, navn);
      for (const d of sider) { assert.equal(d.antall.ytter, 1); assert.equal(d.antall.for, 1); }
    }
    /* klaffen går over midten av dybden, og bunnen har full dybde */
    const kl = k.klaffMaal(s); naer(kl.yB, 50 + kl.t + (40 + smal) / 2); naer(kl.yF - kl.yBu, 40);
    const kryss = h.symboler.filter((x) => x.type === 'kryss'); assert.equal(kryss.length, 2); naer(Math.abs(kryss[0].p[1] - kryss[1].p[1]), 40 - smal);
    /* høyre på den ferdige lommeboken er venstre på mønsteret */
    const midt = (h.soem.x + h.soem.w / 2); if (vinger !== 'integrert') assert.equal(kryss[0].p[0] < midt, side === 'venstre', navn);
    const steg = k.syrekkefolge(s).join(' '); assert.match(steg, /kryssene møtes/); assert.equal(/Der det ikke er noen side/.test(steg), smal === 0);
    for (const a of [0, 0.5, 1]) for (const f of k.figur3D(s, a).flater) for (const p of f.p) for (const v of p) assert.ok(Number.isFinite(v), navn);
  }
});
test('like sider er som før, og stroppen sitter i sømmen der siden mangler', () => {
  const s = k.lag(['nivaa', 'erfaren'], ['base.dybde', 40], ['base.klaff.vinger', 'paasatt']); assert.equal(k.bygg(s).deler.find((d) => d.id === 'side').antall.ytter, 2);
  k.settSti(s, 'base.klaff.sider', 'hoyre'); k.settSti(s, 'details.fester.plass', 'begge');
  const m = k.bygg(s); assert.equal(m.deler[0].symboler.filter((x) => x.feste).length, 1); assert.equal(m.deler.find((d) => d.id === 'side').symboler.filter((x) => x.feste).length, 1);
  const gammel = k.standardState(); delete gammel.base.klaff.sider; delete gammel.base.klaff.dybde2; assert.equal(k.lesDesignfil(JSON.stringify(gammel)).base.klaff.sider, 'like');
});
