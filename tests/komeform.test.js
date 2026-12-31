const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const d = (...e) => k.lag(['nivaa', 'erfaren'], ['base.type', 'kome'], ['base.bredde', 150], ['base.hoyde', 165], ...e.map(([a, b]) => ['base.kome.' + a, b]));
const n = { kvadrat: 4, rektangel: 4, trekant: 3, femkant: 5, sekskant: 6, sjukant: 7, aattekant: 8, nikant: 9, tikant: 10, ellevekant: 11, tolvkant: 12, sirkel: 4 };

test('komebukuro: sidene er like lange som omrisset av bunnen i alle former og avrundinger', () => {
  for (const form of Object.keys(n)) for (const runding of [0, 35, 100]) {
    const s = d(['form', form], ['runding', runding]), m = k.bygg(s), par = m.par[0];
    assert.ok(Math.abs(par.a * (m.info[1][0] === 'Rundt bunnen' ? 1 : 4) - k.komeGeoMaal(s).rundt) < 0.05, form); assert.ok(Math.abs(par.a - par.b) < 0.1, form + runding + ' ' + par.a + ' ' + par.b);
    assert.equal(m.deler.filter((x) => /side/.test(x.id)).reduce((a, x) => a + x.antall.ytter, 0), n[form], form);
    const f = k.ferdigFigur(s); f.flater.concat(f.hel, f.stiplet).flat().forEach((p) => assert.ok(isFinite(p[0] + p[1]), form)); k.figur3D(s, 0).flater.forEach((q) => q.p.forEach((p) => assert.ok(p.every(isFinite), form)));
  }
});
test('kvadratet er samme pose som før, og sirkelen er like lang rundt som en rund bunn', () => {
  const m = k.bygg(d()); assert.equal(m.deler.map((x) => x.id).join(), 'side,bunn,hempe'); assert.equal(m.deler[2].antall.ytter, 4);
  assert.ok(Math.abs(k.komeGeoMaal(d(['form', 'sirkel'])).rundt - Math.PI * 150) < 0.1);
});
test('posen i ett stykke: armene er like høye og like brede som siden av bunnen, og bunnen har rett mål', () => {
  for (const form of Object.keys(n)) for (const topp of ['hemper', 'loep']) {
    const s = d(['bunn', 'kryss'], ['form', form], ['topp', topp]), m = k.bygg(s), x = m.deler[0];
    if (form === 'kvadrat' || form === 'sirkel') { assert.equal(x.brettStreker.length, 4); continue; }
    assert.equal(x.brettStreker.length, n[form], form); assert.equal(x.hjorner ? x.hjorner.length : n[form] * 3, n[form] * 3);
    const g = k.komeGeoMaal(s); x.brettStreker.forEach((l, i) => assert.ok(Math.abs(Math.hypot(l[0][0] - l[1][0], l[0][1] - l[1][1]) - g.sider[i].l) < 0.01));
    if (topp === 'loep') assert.equal(x.loepStreker.length, 2 * n[form] + 12, form); /* to linjer på hver arm, og to åpninger med tre streker på hver side */
  }
});
