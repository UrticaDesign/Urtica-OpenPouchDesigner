const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const d = (...e) => k.lag(['nivaa', 'erfaren'], ...e), valg = (sti) => Object.keys(k.FELT.find((f) => f.sti === sti).valg);
const skaal = (...e) => d(['base.type', 'smaa'], ['base.smaa.slag', 'skaal'], ...e.map(([a, b]) => ['base.smaa.skaal.' + a, b]));
const avstand = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const tall = (s, type) => k.handleliste(s).filter((x) => x.startsWith(type + ': ')).join();

test('skålen: alle former gir ett par i hvert hjørne, og parene ligger like langt fra hjørnet', () => {
  for (const [form, n] of Object.entries({ rektangel: 4, kvadrat: 4, trekant: 3, femkant: 5, sekskant: 6, sjukant: 7, aattekant: 8, nikant: 9, tikant: 10, ellevekant: 11, tolvkant: 12, sirkel: 6 })) {
    const s = skaal(['form', form], ['lengde', 180]), m = k.skaalMaal(s);
    assert.equal(m.par.length, n, form); assert.equal(m.varsler.length, 0, form);
    const l = m.par.map(([a, b]) => avstand(a.p, b.p));
    assert.ok(Math.max(...l) - Math.min(...l) < 0.01, form);
    if (form === 'sirkel') continue;
    /* begge punktene ligger like langt fra hjørnet i bunnen, så de møtes når sidene står rett opp */
    m.par.forEach(([a, b], i) => assert.ok(Math.abs(avstand(a.p, m.sider[i].a) - avstand(b.p, m.sider[i].a)) < 0.01, form));
  }
});
test('skålen: bunnen beholder målet når kanten klemmes sammen rundt en sirkel', () => {
  for (const klem of [4, 6, 8]) for (const flytt of [0, 5]) {
    const s = skaal(['form', 'sirkel'], ['klem', klem], ['flytt', flytt], ['lengde', 180]), m = k.skaalMaal(s), R = 90, r = R + s.base.smaa.skaal.kant - m.e, c = [m.W / 2, m.L / 2];
    let bort = 0; m.par.forEach(([a, b]) => { const v = 2 * Math.asin(avstand(a.p, b.p) / 2 / r); assert.ok(Math.abs(avstand(a.p, c) - r) < 0.01); bort += v * r; });
    assert.ok(Math.abs(2 * Math.PI * r - bort - (2 * Math.PI * R - 2 * klem * flytt)) < 0.1, klem + ' ' + flytt);
  }
});
test('skålen: avrundingen kan ikke gå inn i knappene, og endrer omrisset', () => {
  for (const form of ['rektangel', 'trekant', 'aattekant', 'tolvkant']) { const s = skaal(['form', form], ['lengde', 160]); k.settSti(s, 'base.smaa.skaal.radius', k.skaalMaksRadius(s)); assert.equal(k.skaalMaal(s).varsler.length, 0, form); }
  assert.notDeepEqual(k.bygg(skaal(['radius', 40])).deler[0].poly, k.bygg(skaal(['radius', 0])).deler[0].poly);
  for (const f of ['rektangel', 'femkant', 'sirkel']) for (const lukket of [0, 0.5, 1]) for (const q of k.figur3D(skaal(['form', f]), lukket).flater) q.p.forEach((p) => assert.ok(p.every(isFinite)));
});
test('handlelisten teller alle knappene', () => {
  assert.equal(tall(skaal(['form', 'femkant'], ['lukk', 'stoffhempe']), 'Knapp'), 'Knapp: 5 stk');
  assert.equal(tall(skaal(), 'Trykknapp'), 'Trykknapp: 4 stk');
  assert.equal(tall(d(['details.lukning.type', 'trykknapp'], ['details.lukning.antall', 2]), 'Trykknapp'), 'Trykknapp: 2 stk');
});
test('lukkingen kan flyttes, og motstykket følger med', () => {
  const finn = (s, id) => k.bygg(s).deler.find((x) => x.id === id).symboler;
  for (const lukk of valg('base.smaa.permetui.lukk').filter((v) => v !== 'ingen')) {
    const p = (...e) => finn(d(['base.type', 'smaa'], ['base.smaa.slag', 'permetui'], ['base.smaa.permetui.lukk', lukk], ...e), 'hoveddel').filter((y) => /^(Trykknapp|Motstykke|Knapp|Knapphull|Hempe|Magnetlås|Borrelås|Borrelås, motstykke|Knytebånd)$/.test(y.tekst));
    const a = p(), b = p(['details.lukning.side', 20]), c = p(['details.lukning.inn', 8]);
    assert.equal(a.length, 2, lukk); a.forEach((y, i) => assert.ok(Math.abs(b[i].p[0] - y.p[0] + 20) < 0.01, lukk)); assert.ok(c[1].p[1] !== a[1].p[1], lukk);
  }
  const x = (v) => finn(d(['details.lukning.side', v]), 'hoveddel').filter((y) => y.lukking).map((y) => y.p[0]);
  assert.ok(x(15).every((v, i) => Math.abs(Math.abs(v - x(0)[i]) - 15) < 0.01));
  assert.ok(k.bygg(d(['details.lukning.type', 'stoffhempe'], ['details.lukning.side', 150])).varsler.some((v) => /utenfor kanten/.test(v)));
});
test('valgt lukking står i syveiledningen på alle små modeller som kan ha den', () => {
  const ord = { trykknapp: /rykknapp/, knapp: /knapphull/i, stoffhempe: /hempe/i, snorhempe: /snor.*løkke|hempe/i, magnet: /agnetlås/, borrelaas: /borrelås(en|ene)/, knyte: /nytebånd/ };
  for (const f of k.FELT.filter((q) => /^base\.smaa\.\w+\.lukk$/.test(q.sti))) for (const v of Object.keys(f.valg)) {
    const s = d(['base.type', 'smaa'], ['base.smaa.slag', f.sti.split('.')[2]], [f.sti, v]), steg = k.syrekkefolge(s).slice(0, -1).join(' ');
    if (v !== 'ingen') assert.match(steg, ord[v], f.sti + ' ' + v); else assert.doesNotMatch(steg, /trykknapp|knapphull|hempe|magnetlås|knytebånd/i, f.sti);
  }
});
const EGNE = [['base.kryss.lukking', ['base.type', 'kryss']], ['base.rund.lukking', ['base.type', 'rund']], ['base.skrin.lukking', ['base.type', 'skrin']], ['base.kort.lukk', ['base.type', 'kort']], ['base.omslag.nlukk', ['base.type', 'omslag'], ['base.omslag.slag', 'naalebok']], ['base.omslag.blukk', ['base.type', 'omslag'], ['base.omslag.slag', 'bok']]];
test('kryssende klaffer, rund, skrin, nålebok, bokomslag og kortlommebok: valgt lukking står i veiledningen og på handlelisten, uten varsler', () => {
  const ord = { trykknapp: /rykknapp/, knapp: /knapphull/i, stoffhempe: /hempe/i, loekke: /hempe|strikken/i, snorhempe: /snor/i, magnet: /agnetlås/, borrelaas: /borrelås/, knyte: /nytebånd/, stropp: /stropp.*trykknapp/i };
  for (const [sti, ...e] of EGNE) for (const v of valg(sti)) {
    const s = d(...e, [sti, v]), steg = k.syrekkefolge(s).slice(0, -1).join(' '), navn = sti + ' ' + v;
    assert.deepEqual([...k.bygg(s).varsler], [], navn);
    if (v === 'ingen') assert.doesNotMatch(steg, /trykknapp|knapphull|hempe|magnetlås|knytebånd|Sy knappen/i, navn); else assert.match(steg, ord[v], navn);
    if (/hempe|loekke|^knapp$/.test(v)) assert.equal(tall(s, 'Knapp'), 'Knapp: ' + (sti.includes('kryss') ? 2 : 1) + ' stk', navn);
    for (const l of [0, 1]) for (const f of k.figur3D(s, l).linjer) f.p.forEach((p) => assert.ok(p.every(isFinite), navn));
  }
});
test('lukkingen kan flyttes på de samme modellene og på rulleetuiet, og sier fra når den kommer utenfor', () => {
  const plass = (s) => JSON.stringify(k.bygg(s).deler.map((x) => [...x.symboler].filter((y) => y.grep === 'lukk' || /^(Knapp|Motstykke|Knytebånd|Trykknapp)$/.test(y.tekst)).map((y) => y.p)));
  for (const [sti, ...e] of [...EGNE, ['details.lukning.type', ['base.type', 'rull']]]) for (const v of valg(sti).filter((x) => x !== 'ingen')) {
    if (sti === 'details.lukning.type' && !['knyte', 'strikk', 'pinneknapp', 'spenne'].includes(v)) continue;
    for (const [m, u] of [['details.lukning.inn', 5], ['details.lukning.side', 8]]) {
      const s = d(...e, [sti, v]), t = d(...e, [sti, v], [m, u]);
      if (k.FELT.some((f) => (f.sti === m || (m.endsWith('side') && f.sti === 'lukkvalg.langs')) && f.vis(s))) assert.notEqual(plass(s), plass(t), sti + v + m);
    }
  }
  for (const e of [[['base.type', 'rund']], [['base.type', 'kort'], ['base.kort.lukk', 'loekke']], [['base.type', 'rull']]]) assert.match(k.bygg(d(...e, ['details.lukning.side', 150])).varsler.join(), /utenfor kanten/);
});
test('gamle design med løkke på syskrinet får hempe', () => { assert.equal(k.egenLukk(d(['base.type', 'skrin'], ['base.skrin.lukking', 'loekke'])), 'stoffhempe'); });
