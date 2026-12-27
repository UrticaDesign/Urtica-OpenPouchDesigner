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
    assert.ok(d.sashikoSoem.length <= odde / 2 + 3, motiv + ' ' + d.sashikoSoem.length + ' av ' + odde);
    for (const l of d.sashikoSoem) for (let i = 1; i < l.length; i++) assert.ok(avst(l[i], l[i - 1]) < 60, motiv);
  }
});
test('tidspunkt: hånd etter vending, symaskin og broderimaskin på flatt ytterstoff', () => {
  const nr = (s, ord) => k.syrekkefolge(s).findIndex((x) => x.includes(ord));
  let s = sa('haand', 'asanoha');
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
