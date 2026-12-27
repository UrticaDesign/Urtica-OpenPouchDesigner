const test = require('node:test');
const assert = require('node:assert/strict');
const k = require('./kjerne.js');

const ith = (...e) => k.lag(['details.ith.paa', true], ...e);
const typer = (s) => [...k.bygg(s).rammer[0].lag.map((l) => l.type)];
const farger = (s) => k.broderiOrdre(s, k.bygg(s).rammer[0]).filter((o) => o[0] === 'farge').length;

test('ITH: lagene kommer i riktig rekkefølge, med stopp der stoff skal legges på', () => {
  const s = ith(['details.stivhet.type', 'vattering'], ['details.motiv.type', 'nesle'], ['details.metode.motiv', 'broderi'], ['details.bro.hakk', true]);
  assert.deepEqual(typer(s), ['plass', 'mellomlegg', 'feste', 'merker', 'motiv', 'slutt', 'kantmerker']);
  assert.deepEqual([...k.bygg(s).rammer[0].lag.map((l) => l.stopp)], [false, true, true, false, false, true, false]);
  assert.equal(farger(s), 3);
  assert.deepEqual(typer(ith()), ['plass', 'feste', 'slutt', 'kantmerker']);
  assert.deepEqual(typer(ith(['details.ith.hakk', false])), ['plass', 'feste', 'slutt']);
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
  assert.deepEqual(typer(ith(['details.ith.plass', false])), ['feste', 'slutt', 'kantmerker']);
  assert.deepEqual(typer(ith(['details.ith.feste', false])), ['plass', 'slutt', 'kantmerker']);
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
    assert.match(f[f.length - 1].innhold, /Behold den samme tråden/);
  }
});
test('JEF: alle slags sømmer har en trådkode, og naboer i ITH har ulik kode', () => {
  for (const n of Object.keys(k.BRODERINAVN)) assert.ok(Number.isInteger(k.JEF_TRAAD[n]), n);
  const s = ith(['details.stivhet.type', 'vattering'], ['details.bro.farger', true], ['details.bro.hakk', true], ['details.sashiko.motiv', 'asanoha'], ['details.metode.dekor', 'broderi']);
  const kode = k.bygg(s).rammer[0].lag.map((l) => k.JEF_TRAAD[l.type]);
  kode.forEach((c, i) => i && assert.notEqual(c, kode[i - 1], kode.join()));
});
test('ITH: rekkefølgen er dekor, merker til stroppen, stroppen, fôret, sømmen rundt og klippemerkene', () => {
  const s = ith(['details.sashiko.motiv', 'linjer'], ['details.metode.dekor', 'broderi'], ['details.fester.plass', 'hoyre'], ['details.merke.side', 'venstre'], ['details.bro.klippelinje', true]), m = k.bygg(s), r = m.rammer[0], d = m.deler[0];
  assert.deepEqual([...r.lag.map((l) => l.type + (l.stopp ? '!' : ''))], ['plass', 'feste!', 'sashiko', 'stroppmerke', 'stroppfeste!', 'slutt!', 'kantmerker', 'klippelinje']);
  const lag = Object.fromEntries(r.lag.map((l) => [l.type, l]));
  /* merkene, festesømmen og klippemerkene ligger i sømrommet, så de ikke synes når lommeboken er vendt */
  for (const n of ['stroppmerke', 'stroppfeste', 'kantmerker']) for (const p of lag[n].linjer.flat()) { assert.ok(k.avstandTilOmriss(p, d.soemPoly) < 0.05 || !k.innenforPoly(d.soemPoly, p[0], p[1]), n); }
  for (const n of ['stroppmerke', 'stroppfeste']) for (const p of lag[n].linjer.flat()) assert.ok(k.avstandTilOmriss(p, d.soemPoly) >= 0.95 && k.innenforPoly(d.poly, p[0], p[1]), n);
  assert.equal(lag.stroppmerke.linjer.length, 4); assert.equal(lag.stroppfeste.linjer.length, 2);
  /* strekene står på hver side av stroppen */
  const y = lag.stroppmerke.linjer.map((l) => l[0][1]).sort((a, b) => a - b); assert.ok(y.some((v, i) => i && Math.abs(v - y[i - 1] - s.details.fester.bredde - 2) < 0.01));
  const steg = k.syrekkefolge(s).join(' '); assert.match(steg, /Lag stroppen.*Legg den mellom strekene.*Legg fôret oppå.*klippemerkene i sømrommet.*Ta arbeidet ut.*Vend gjennom.*Stikk rundt kanten hvis du vil.*Brett forsiden opp/);
  assert.ok(!typer(ith(['details.fester.plass', 'hoyre'], ['details.ith.stropp', false])).includes('stroppfeste'));
  assert.equal(k.broderiVurdering(s, m).grad, 0);
});
test('ITH: for stor lommebok får beskjed med målene, og at sømmen rundt ikke går i én omgang', () => {
  const v = k.bygg(ith(['base.bredde', 300])).varsler.find((x) => /broderirammen/.test(x)); assert.match(v, /største rammen du har valgt/); assert.match(v, /i én omgang/);
});
test('teknisk fargeskift: bare der noe skal gjøres, og likt i veiledningen, simuleringen, DST og JEF', () => {
  const grunn = [['details.sashiko.motiv', 'linjer'], ['details.metode.dekor', 'broderi'], ['details.bro.hakk', true], ['details.bro.klippelinje', true]];
  for (const mer of [[], [['details.fester.plass', 'begge'], ['details.merke.side', 'venstre']], [['details.fester.plass', 'hoyre'], ['details.bro.farger', true]]]) {
    const s = ith(...grunn, ...mer), r = k.bygg(s).rammer[0], d = k.broderiSteg(s, r), tekn = d.stopp.filter((x) => x.slag === 'teknisk');
    /* veiledningen: ett punkt per stopp, i tillegg til det du gjør før start */
    const steg = k.ithSteg(r); assert.equal(steg.length - 1, tekn.length);
    steg.slice(1).forEach((x, i) => assert.ok(x.startsWith('Teknisk fargeskift ' + (i + 1) + '. ')));
    assert.deepEqual(tekn.map((x) => x.nr), tekn.map((x, i) => i + 1));
    /* hvert stopp har noe å gjøre, og viser hva som skal legges på */
    for (const x of tekn) assert.ok(x.legg.length > 0 && x.tekst.length > 20);
    const traad = d.stopp.filter((x) => x.slag === 'traad'); if (!s.details.bro.farger) assert.equal(traad.length, 0);
    const ordre = k.broderiOrdre(s, r), dst = k.lagDST(ordre, 'a'), jef = k.lagJEF(ordre, k.fargetyper(s, r.lag), '20260101000000');
    /* DST: kode C3, på samme sted i rekkefølgen som i simuleringen (et trådklipp er tre poster) */
    const plass = []; let post = 0; for (let i = 512; i < dst.length; i += 3) { if (dst[i + 2] === 0xC3) plass.push(post); post++; }
    let n = 0; const vent = []; ordre.forEach((o) => { if (o[0] === 'farge') vent.push(n); n += o[0] === 'klipp' ? 3 : 1; });
    assert.deepEqual(plass, vent); assert.equal(plass.length, tekn.length + traad.length);
    assert.equal(Number(String.fromCharCode(...dst.slice(0, 80)).match(/CO:\s*(\d+)/)[1]), plass.length);
    /* JEF: kode 80 01, og ulik farge på hver side av et stopp, ellers kan de bli slått sammen */
    const v = new DataView(jef.buffer), farger = v.getInt32(24, true), start = v.getInt32(0, true); assert.equal(farger, plass.length + 1);
    let j = 0; for (let i = start; i < jef.length; ) { if (jef[i] === 0x80) { if (jef[i + 1] === 1) j++; if (jef[i + 1] === 0x10) break; i += 4; } else i += 2; } assert.equal(j, plass.length);
    for (let i = 1; i < farger; i++) assert.notEqual(v.getInt32(116 + 4 * i, true), v.getInt32(112 + 4 * i, true));
  }
});
