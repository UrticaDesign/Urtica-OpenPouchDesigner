const test = require('node:test');
const assert = require('node:assert/strict');
const k = require('./kjerne.js');

const ith = (...e) => k.lag(['details.ith.paa', true], ...e);
const typer = (s) => [...k.bygg(s).rammer[0].lag.map((l) => l.type)];
const farger = (s) => k.broderiOrdre(s, k.bygg(s).rammer[0]).filter((o) => o[0] === 'farge').length;

test('ITH: lagene kommer i riktig rekkefølge, med stopp der stoff skal legges på', () => {
  const s = ith(['details.stivhet.type', 'vattering'], ['details.motiv.type', 'nesle'], ['details.metode.motiv', 'broderi'], ['details.bro.hakk', true]);
  assert.deepEqual(typer(s), ['plass', 'mellomlegg', 'feste', 'merker', 'motiv', 'slutt']);
  assert.deepEqual([...k.bygg(s).rammer[0].lag.map((l) => l.stopp)], [false, true, true, false, false, true]);
  assert.equal(farger(s), 3);
  assert.deepEqual(typer(ith()), ['plass', 'feste', 'slutt']);
  assert.equal(k.bygg(k.standardState()).rammer, undefined);
});
test('ITH: sluttsømmen følger sømlinjen og lar vrengeåpningen stå', () => {
  for (const e of [[], [['base.klaff.form', 'skraa']], [['base.klaff.form', 'spiss']], [['base.klaff.sidesoem', 'vrangen']], [['base.bredde', 100], ['base.hoyde', 70]]]) {
    const s = ith(...e), d = k.bygg(s).deler[0], l = k.sluttsoem(d), hel = k.linjeLengde(d.soemPoly.concat([d.soemPoly[0]]));
    assert.ok(Math.abs(hel - k.linjeLengde(l) - d.vreng.l) < 0.01, `${hel} ${k.linjeLengde(l)} ${d.vreng.l}`);
    assert.ok(Math.abs(k.lengde(l[0], l[l.length - 1]) - d.vreng.l) < 0.01);
  }
});
test('ITH: festesømmen ligger mellom sømlinjen og klippelinjen, også med smalt sømrom', () => {
  for (const rom of [6, 10, 15]) {
    const s = ith(['base.soemrom', rom], ['details.stivhet.type', 'vattering']), m = k.bygg(s), d = m.deler[0], a = (p) => Math.abs(k.polyAreal(p));
    const l = Object.fromEntries(m.rammer[0].lag.map((x) => [x.type, x.linjer[0]]));
    assert.ok(a(d.soemPoly) < a(l.mellomlegg) && a(l.mellomlegg) < a(l.feste) && a(l.feste) < a(l.plass));
  }
});
test('ITH: hver søm kan slås av, og syveiledningen følger etter', () => {
  assert.deepEqual(typer(ith(['details.ith.plass', false])), ['feste', 'slutt']);
  assert.deepEqual(typer(ith(['details.ith.feste', false])), ['plass', 'slutt']);
  assert.deepEqual(typer(ith(['details.ith.slutt', false])), ['plass', 'feste']);
  const med = k.syrekkefolge(ith()).join('\n'), uten = k.syrekkefolge(ith(['details.ith.slutt', false])).join('\n');
  assert.match(med, /fôret oppå med retten ned.*sluttsømmen/); assert.doesNotMatch(med, /Legg ytterstoff og fôr rett mot rett/);
  assert.match(uten, /Legg ytterstoff og fôr rett mot rett/); assert.doesNotMatch(uten, /sluttsømmen/);
  assert.equal(k.bygg(ith(['details.ith.plass', false], ['details.ith.feste', false], ['details.ith.slutt', false])).varsler.length, 0);
});
test('ITH: får lommeboken ikke plass i rammen, sier appen fra', () => {
  for (const e of [['base.bredde', 300], ['details.metode.broderamme', 'jSQ14']]) {
    const s = ith(e), m = k.bygg(s);
    assert.ok(m.varsler.some((v) => /ikke plass i broderirammen/.test(v))); assert.equal(m.rammer.length, 0); assert.equal(k.broderiVurdering(s, m).grad, 2);
    assert.match(k.syrekkefolge(s).join('\n'), /Legg ytterstoff og fôr rett mot rett/);
  }
});
test('ITH: bare for den flate lommeboken med klaff', () => {
  for (const e of [['base.type', 'konvolutt'], ['base.type', 'kort'], ['base.dybde', 30]]) assert.equal(k.harIth(ith(e)), false);
});
test('ITH: standardmålene er broderiklare, og filene får like mange stopp i DST og JEF', () => {
  for (const soem of ['bean', 'dobbel', 'enkel']) {
    const s = ith(['details.ith.soem', soem], ['ui.broderiFormat', 'begge']);
    assert.equal(k.broderiVurdering(s).grad, 0, soem);
    const f = k.broderiFiler(s, '20261227120000');
    assert.match(Buffer.from(f[0].innhold).toString('latin1').slice(0, 200), /CO:\s*2/);
    assert.match(f[f.length - 1].innhold, /behold den samme tråden/);
  }
});
test('JEF: alle slags sømmer har en trådkode, og naboer i ITH har ulik kode', () => {
  for (const n of Object.keys(k.BRODERINAVN)) assert.ok(Number.isInteger(k.JEF_TRAAD[n]), n);
  const s = ith(['details.stivhet.type', 'vattering'], ['details.bro.farger', true], ['details.bro.hakk', true], ['details.sashiko.motiv', 'asanoha'], ['details.metode.dekor', 'broderi']);
  const kode = k.bygg(s).rammer[0].lag.map((l) => k.JEF_TRAAD[l.type]);
  kode.forEach((c, i) => i && assert.notEqual(c, kode[i - 1], kode.join()));
});
