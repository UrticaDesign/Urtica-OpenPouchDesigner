const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const sa = (me, motiv, ...e) => k.lag(['details.metode.dekor', me], ['details.sashiko.motiv', motiv], ...e);
const avst = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const total = (l) => l.reduce((n, x) => n + k.linjeLengde(x), 0);

test('hånd: stingene treffer hjørnene, og møtes ikke der linjer krysser', () => {
  const kryss = k.haandSting([[[0, 0], [100, 0]], [[50, -40], [50, 40]]], 5);
  for (const s of kryss) for (const p of [s[0], s.at(-1)]) assert.ok(avst(p, [50, 0]) > 1.5);
  const hjoerne = k.haandSting([[[0, 0], [60, 0], [60, 40]]], 5);
  assert.ok(hjoerne.some((s) => avst(s.at(-1), [60, 0]) < 0.01) && hjoerne.some((s) => avst(s[0], [60, 0]) < 0.01));
});
test('symaskin: alle linjer sys én gang, i sammenhengende løp og med få starter', () => {
  for (const motiv of Object.keys(k.SASHIKO)) {
    const d = k.bygg(sa('maskin', motiv)).deler[0], graf = k.redworkGraf(d.sashiko);
    const odde = graf.noder.filter((n) => n.k.length % 2).length;
    assert.ok(Math.abs(total(d.sashikoSoem) - total(graf.kanter.map((e) => e.p))) < 1, motiv);
    const ringer = d.sashikoSoem.filter((l) => avst(l[0], l.at(-1)) < 0.01).length;
    assert.ok(d.sashikoSoem.length - ringer <= odde / 2 + 6, motiv + ' ' + d.sashikoSoem.length + ' av ' + odde);
    for (const l of d.sashikoSoem) for (let i = 1; i < l.length; i++) assert.ok(avst(l[i], l[i - 1]) < 60, motiv);
  }
});
test('tidspunkt: hånd etter vending, symaskin og broderimaskin på flatt ytterstoff', () => {
  const nr = (s, ord) => k.syrekkefolge(s).findIndex((x) => x.includes(ord));
  let s = sa('haand', 'asanoha');
  assert.ok(nr(s, 'Sy sashiko for hånd') >= 0 && nr(s, 'Sy sashiko for hånd') < nr(s, 'rett mot rett'));
  s = sa('haand', 'asanoha', ['details.sashiko.naarHaand', 'etter']);
  assert.ok(nr(s, 'Vend gjennom') < nr(s, 'sashiko for hånd') && nr(s, 'sashiko for hånd') < nr(s, 'Brett forsiden'));
  s = sa('maskin', 'asanoha');
  assert.ok(nr(s, 'Sy sashikolinjene') < nr(s, 'rett mot rett'));
  assert.ok(nr(s, 'Klipp ytterstoffet grovt') < nr(s, 'Sy sashikolinjene') && k.stoffliste(s, k.bygg(s))[0].maal[0] === 160);
  s = sa('broderi', 'asanoha');
  assert.ok(nr(s, 'sashikoen') < nr(s, 'rett mot rett'));
  /* en lomme på fôret ville blitt sydd igjen */
  assert.equal(k.sashikoEtter(sa('haand', 'asanoha', ['details.lomme.type', 'innerlomme'])), false);
  assert.equal(k.sashikoEtter(sa('haand', 'asanoha', ['base.type', 'glidelaas'])), false);
  const ith = k.lag(['details.ith.paa', true], ['details.metode.dekor', 'broderi'], ['details.sashiko.motiv', 'asanoha']), lag = k.bygg(ith).rammer[0].lag.map((l) => l.type);
  assert.ok(lag.indexOf('feste') < lag.indexOf('sashiko') && lag.indexOf('sashiko') < lag.indexOf('slutt'));
});
test('De største designene med tett sashiko lages uten feil, også med broderimaskin', () => {
  const s = k.lag(['nivaa', 'erfaren'], ['base.type', 'azuma'], ['details.sashiko.motiv', 'seigaiha'], ['details.sashiko.stoerrelse', 15], ['details.metode.dekor', 'broderi']);
  for (const f of k.FELT) if (/^base\.azuma\./.test(f.sti) && f.maks) k.settSti(s, f.sti, f.maks);
  assert.ok(k.bygg(s).deler[0].sashiko.reduce((n, l) => n + l.length, 0) > 5000);
  const lang = Array.from({ length: 300000 }, (_, i) => i); assert.deepEqual([k.minstAv(lang), k.storstAv(lang)], [0, 299999]);
});
test('Sashiko går 4 mm forbi sømlinjen, men aldri ut til klippekanten', () => {
  for (const [rom, vent] of [[10, 4], [7, 4], [5, 3]]) for (const flate of ['alt', 'forside']) for (const motiv of Object.keys(k.SASHIKO)) {
    const s = sa('haand', motiv, ['base.soemrom', rom], ['details.sashiko.flate', flate]), d = k.bygg(s).deler[0];
    const ute = d.sashiko.flat().filter((p) => !k.innenforPoly(d.soemPoly, p[0], p[1])).map((p) => k.avstandTilOmriss(p, d.soemPoly));
    assert.equal(k.sashikoForbi(s), vent);
    assert.ok(ute.length > 5 && Math.max(...ute) > vent - 0.6 && Math.max(...ute) < vent + 0.1, [rom, flate, motiv, Math.max(...ute)].join());
    d.sashiko.flat().forEach((p) => assert.ok(k.innenforPoly(d.poly, p[0], p[1]) && k.avstandTilOmriss(p, d.poly) > 0.9));
  }
  for (const e of [['details.pynt.type', 'rett'], ['details.sashiko.naarHaand', 'etter'], ['base.type', 'boeyle'], ['details.sashiko.kant', 'stopp']]) {
    const s = sa('haand', 'asanoha', e); assert.equal(k.sashikoForbi(s), 0);
    k.bygg(s).deler.forEach((d) => d.sashiko.flat().forEach((p) => assert.ok(k.innenforPoly(d.soemPoly, p[0], p[1]), e.join())));
  }
});
test('Sashiko holder seg unna knapp og glidelås, og kan slås over dem', () => {
  const naer = (s) => { const d = k.bygg(s).deler[0], b = d.symboler.filter((x) => x.type === 'knapp'); assert.ok(b.length > 1); return Math.min(...d.sashiko.flatMap((l) => l.flatMap((p, i) => i ? [0, 0.5, 1].map((t) => [l[i - 1][0] + (p[0] - l[i - 1][0]) * t, l[i - 1][1] + (p[1] - l[i - 1][1]) * t]) : [p])).flatMap((p) => b.map((x) => avst(p, x.p)))); };
  for (const motiv of Object.keys(k.SASHIKO)) assert.ok(naer(sa('haand', motiv)) > 8.8, motiv);
  assert.ok(naer(sa('haand', 'asanoha', ['details.sashiko.rundt', false])) < 8);
  const d = k.bygg(sa('haand', 'shippo', ['base.type', 'boks'])).deler[0], y = d.sashiko.flat().map((p) => p[1] - d.soem.y);
  assert.ok(Math.min(...y) > 4.9 && Math.max(...y) > d.soem.h + 3);
});
test('Lagrede design med sashiko beholder utstrekningen', () => {
  const gml = JSON.parse(JSON.stringify(sa('haand', 'asanoha', ['details.sashiko.naarHaand', 'etter']))); for (const n of ['kant', 'forbi', 'rundt']) delete gml.details.sashiko[n];
  let r = k.rensState(gml).details.sashiko; assert.deepEqual([r.kant, r.rundt, r.naarHaand], ['stopp', false, 'etter']);
  gml.details.sashiko.motiv = 'ingen'; r = k.rensState(gml).details.sashiko; assert.deepEqual([r.kant, r.rundt, r.naarHaand], ['forbi', true, 'foer']);
});
test('Kontrollruten koster ikke et ark når lommeboken har sashiko', () => {
  for (const me of ['haand', 'broderi']) for (const type of Object.keys(k.BASENAVN)) for (const motiv of Object.keys(k.SASHIKO)) {
    const s = k.modellDesign(Object.assign(k.standardState(), { nivaa: 'erfaren' }), { type }); s.details.sashiko.motiv = motiv; s.details.metode.dekor = me;
    assert.ok(k.byggTegning(s, k.bygg(s).deler, { papir: k.arkFlate('A4'), kontrollrute: true }).kontroll, [me, type, motiv].join());
  }
});
test('Sashikoark: samme sting som på mønsteret, i full størrelse og uten noe annet oppå', () => {
  for (const type of ['klaff', 'boks', 'konvolutt', 'snorepose']) for (const speil of [false, true]) {
    const s = sa('haand', 'asanoha', ['base.type', type]), m = k.bygg(s).deler.filter((d) => d.sashikoSoem.length), g = k.sashikoTegning(s, { papir: k.arkFlate('A4'), format: 'A4', speil });
    const x = (l) => l.map((p) => Math.round(1000 * k.linjeLengde(p.p || p))).sort((a, b) => a - b);
    assert.deepEqual([...x(g.lagLinjer['layer-sashiko'])], [...x(m.flatMap((d) => d.sashikoSoem))], type);
    for (const id of ['layer-cut', 'layer-fold', 'layer-decoration', 'layer-dimension', 'layer-instructions']) assert.equal(g.lagLinjer[id].length, 0, id);
    assert.equal(g.lagLinjer['layer-seam'].length, m.length); assert.equal(g.lagLinjer['layer-notches'].length, 4 * m.length); assert.ok(g.kontroll, type);
    /* navn og passmerker ligger utenfor stingene */
    const sting = g.lagLinjer['layer-sashiko'].flatMap((l) => l.p);
    for (const q of g.tekster.filter((q) => q.lag === 'layer-text').map(k.tekstRute)) assert.ok(!sting.some((p) => p[0] > q.x && p[0] < q.x + q.w && p[1] > q.y && p[1] < q.y + q.h), type + speil);
  }
  const s = sa('haand', 'seigaiha'), [a, b] = [false, true].map((speil) => k.sashikoDeler(s, speil)[0]);
  a.sashikoSoem.forEach((l, i) => l.forEach((p, j) => assert.ok(Math.abs(p[0] + b.sashikoSoem[i][j][0] - a.b.w) < 1e-9 && p[1] === b.sashikoSoem[i][j][1])));
  const bare = k.genererSVGFraTegning(k.sashikoTegning(s, { bareSting: true }), {});
  assert.ok(!/<text/.test(bare) && bare.match(/<path/g).length === a.sashikoSoem.length);
  const plan = k.sashikoPlan(s, true); assert.match(plan.steg[0], /speilvendt/); assert.match(plan.deler[0], /\d+ sting og \d+ m tråd/);
});
test('Linjer: retning, avstand, grupper og tilfeldig fordeling', () => {
  const ln = (o, ...e) => sa('haand', 'linjer', ...Object.entries(Object.assign({ form: 'rett' }, o)).map(([n, v]) => ['details.sashiko.linjer.' + n, v]), ['base.bredde', 200], ['details.sashiko.rundt', false], ...e);
  const rader = (s) => [...new Set(k.bygg(s).deler[0].sashiko.map((l) => Math.round(l[0][1] * 100) / 100))].sort((a, b) => a - b), mellom = (l) => l.slice(1).map((v, i) => Math.round((v - l[i]) * 10) / 10);
  assert.ok(mellom(rader(ln({ avstand: 14 }))).every((v) => v === 14));
  assert.deepEqual([...new Set(mellom(rader(ln({ avstand: 14, gruppe: 2, tett: 3 }))))].sort((a, b) => a - b), [3, 14]);
  const ulik = ln({ fordeling: 'tilfeldig', avstand: 12 }), a = rader(ulik);
  assert.ok(new Set(mellom(a)).size > 5 && Math.min(...mellom(a)) > 4.5);
  assert.deepEqual(rader(k.rensState(JSON.parse(JSON.stringify(ulik)))), a);
  assert.notDeepEqual(rader(ln({ fordeling: 'tilfeldig', avstand: 12, froe: 2 })), a);
  const oek = mellom(rader(ln({ fordeling: 'oekende' }))); assert.ok(oek.at(-1) > oek[0] * 1.8 && oek.every((v, i) => !i || v >= oek[i - 1] - 0.11));
  for (const l of k.bygg(ln({ retning: 90 })).deler[0].sashiko) assert.ok(Math.abs(l[0][0] - l.at(-1)[0]) < 0.01);
  /* forskjøvne sting: naboradene begynner en halv lengde fra hverandre */
  const st = k.bygg(ln({ forskyv: true })).deler[0].sashikoSoem, x = (y) => st.filter((l) => Math.abs(l[0][1] - y) < 0.01).map((l) => l[0][0])[4], r = [...new Set(st.map((l) => l[0][1]))].sort((p, q) => p - q);
  const P = 25 / 3, f = ((((x(r[20]) - x(r[21])) % P) + P) % P); assert.ok(Math.abs(f - P / 2) < 0.1, f);
});
test('Hitomezashi: hvert punkt inne på delen har ett vannrett og ett loddrett sting', () => {
  for (const n of Object.keys(k.HITOFERDIG)) {
    const l = k.hitoSting(Object.assign({ rute: 6 }, k.HITOFERDIG[n]), 60, 60), ant = {};
    l.forEach((q) => q.forEach((p) => { const v = p.join(), h = q[0][1] === q[1][1] ? 0 : 1; (ant[v] = ant[v] || [0, 0])[h]++; }));
    Object.entries(ant).filter(([p]) => p.split(',').every((v) => Math.abs(v) < 60)).forEach(([p, a]) => assert.deepEqual(a, [1, 1], n + p));
  }
  assert.equal(k.rensState({ details: { sashiko: { hito: { rader: 'abc', kolonner: '000011110000' } } } }).details.sashiko.hito.kolonner, '000011110000');
  assert.equal(k.rensState({ details: { sashiko: { hito: { rader: 'abc' } } } }).details.sashiko.hito.rader.length, 12);
});
test('broderi: parallelle sashikolinjer bindes sammen i sømrommet, så det blir få trådklipp', () => {
  for (const navn of Object.keys(k.LINJEFERDIG)) {
    const s = k.lag(['details.sashiko.motiv', 'linjer'], ['details.metode.dekor', 'broderi']); Object.assign(s.details.sashiko.linjer, k.LINJEFERDIG[navn]);
    const m = k.bygg(s), r = m.rammer[0], d = m.deler[0]; let x = 0, y = 0, klipp = 0;
    assert.ok(k.broderiVurdering(s, m).klipp <= 12, navn);
    /* ingen sting på lommeboken utenom linjene: hvert stikk er nær en linje eller ute i sømrommet */
    const linjer = d.sashiko;
    for (const o of k.broderiOrdre(s, r)) {
      x += o[1]; y += o[2]; if (o[0] !== 'sting') continue;
      const v = [x / 10, y / 10], p = r.snudd ? [r.p[0] - v[1], r.p[1] + v[0]] : [r.p[0] + v[0], r.p[1] + v[1]];
      if (!k.innenforPoly(d.soemPoly, p[0], p[1])) continue;
      const nær = Math.min(...linjer.map((l) => { let b = 1e9; for (let i = 1; i < l.length; i++) { const e = [l[i][0] - l[i - 1][0], l[i][1] - l[i - 1][1]], n = e[0] ** 2 + e[1] ** 2 || 1, t = Math.max(0, Math.min(1, ((p[0] - l[i - 1][0]) * e[0] + (p[1] - l[i - 1][1]) * e[1]) / n)); b = Math.min(b, Math.hypot(p[0] - l[i - 1][0] - t * e[0], p[1] - l[i - 1][1] - t * e[1])); } return b; }));
      assert.ok(nær < 1.2, navn + ' ' + nær);
    }
  }
});
test('sashiko og brettet lomme er aldri på samme side, men påsatte lommer kan ha egen sashiko', () => {
  for (const flate of ['bakside', 'forside', 'klaff']) for (const motiv of ['asanoha', 'linjer', 'hitomezashi', 'seigaiha']) {
    const s = k.lag(['nivaa', 'erfaren'], ['base.hoyde', 120], ['base.klaff.hoyde', 80], ['details.utelomme.type', 'brettet'], ['details.utelomme.flate', flate], ['details.utelomme.hoyde', 50], ['details.sashiko.motiv', motiv]), m = k.bygg(s), d = m.deler.find((x) => x.ytter);
    assert.ok(m.varsler.some((v) => /samme side/.test(v)), flate); assert.ok(d.sashiko.length > 3);
    const r = d.flater.find((f) => f.n.includes(flate)).r;
    for (const l of d.sashiko) for (const p of l) assert.ok(p[1] <= r[1] + 1 || p[1] >= r[3] - 1, flate + motiv);
    /* på en annen side er det ingen kollisjon */
    const annen = flate === 'bakside' ? 'forside' : 'bakside'; k.settSti(s, 'details.sashiko.flate', annen); assert.equal(k.sashikoKrasj(s).length, 0);
    k.settSti(s, 'details.sashiko.flate', 'alt'); k.tilPaasatt(s); assert.ok(!k.bygg(s).varsler.some((v) => /samme side/.test(v)));
  }
  /* brettet lomme i fôret er ikke på samme side som sashikoen */
  assert.equal(k.sashikoKrasj(k.lag(['details.lomme.type', 'brettet'], ['details.sashiko.motiv', 'asanoha'])).length, 0);
  for (const type of ['innerlomme', 'ettlag']) for (const flate of ['alt', 'lomme']) for (const me of ['haand', 'maskin', 'broderi']) {
    const s = k.lag(['nivaa', 'erfaren'], ['details.utelomme.type', type], ['details.sashiko.motiv', 'asanoha'], ['details.sashiko.flate', flate], ['details.sashiko.lomme', 'seigaiha'], ['details.metode.dekor', me]), m = k.bygg(s), l = m.deler.find((x) => x.id === 'utelomme'), h = m.deler.find((x) => x.ytter);
    assert.ok(l.sashiko.length > 0 && l.sashikoSoem.length > 0, type); assert.equal(h.sashiko.length > 0, flate === 'alt');
    for (const q of l.sashiko) for (const p of q) assert.ok(k.innenforPoly(l.poly, p[0], p[1]));
    if (me === 'broderi') assert.ok(m.rammer.some((r) => r.del === l));
    assert.match(k.syrekkefolge(s).join(' '), /Sashikoen på lommen sys på samme måte|Broder sashikoen på lommen/);
  }
  const gammel = k.standardState(); delete gammel.details.sashiko.lomme; assert.equal(k.lesDesignfil(JSON.stringify(gammel)).details.sashiko.lomme, 'ingen');
});
