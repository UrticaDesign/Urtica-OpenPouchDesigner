const test = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path'), k = require('./kjerne.js');
const svg = (inni, a) => `<svg xmlns="http://www.w3.org/2000/svg" ${a || 'width="100mm" height="100mm" viewBox="0 0 100 100"'}>${inni}</svg>`;
const punkter = (s) => JSON.parse(JSON.stringify(k.lesSVG(s).streker.map((q) => q.p)));
/* tegningen er laget med Urtica OpenPlot (generatoren leafVeins, frø 5) */
const ekte = fs.readFileSync(path.join(__dirname, 'data', 'openplot-bladnerver.svg'), 'utf8');
function med(tekst, ...e) { const s = k.lag(['base.bredde', 190], ['base.hoyde', 120], ['details.motiv.type', 'tegning'], ['details.motiv.flate', 'bakside'], ...e); s.details.tegning = k.hentTegning('blad.svg', tekst).tegning; return s; }

test('SVG: baner, former, grupper og omforminger blir til streker', () => {
  assert.deepEqual(punkter(svg('<path d="M10 10h5v5l-5 0z"/>')), [[[10, 10], [15, 10], [15, 15], [10, 15], [10, 10]]]);
  assert.deepEqual(punkter(svg('<g transform="translate(10,20) scale(2)"><line x1="0" y1="0" x2="1" y2="3"/></g>')), [[[10, 20], [12, 26]]]);
  assert.deepEqual(punkter(svg('<polygon points="0,0 4,0 4,4"/>')), [[[0, 0], [4, 0], [4, 4], [0, 0]]]);
  const c = punkter(svg('<circle cx="50" cy="50" r="10"/>'))[0], bue = punkter(svg('<path d="M40 50a10 10 0 0110 10"/>'))[0];
  c.forEach((p) => assert.ok(Math.abs(Math.hypot(p[0] - 50, p[1] - 50) - 10) < 1e-9));
  assert.deepEqual(bue[bue.length - 1], [50, 60]);
  bue.forEach((p) => assert.ok(Math.abs(Math.hypot(p[0] - 40, p[1] - 60) - 10) < 1e-6 || Math.abs(Math.hypot(p[0] - 50, p[1] - 50) - 10) < 1e-6));
  assert.equal(punkter(svg('<g style="display:none"><path d="M0 0L9 9"/></g><path d="M0 0L5 5"/>')).length, 1);
});

test('SVG: script, tekst, bilder og innebygd HTML slipper aldri inn', () => {
  const farlig = svg('<script>alert(1)</script><style>@import "https://x.example"</style><foreignObject><div onclick="x()"><path d="M0 0L1 1"/></div></foreignObject><image href="https://x.example/a.png"/><text>hei</text><a href="javascript:x()"><path onclick="x()" id="&quot;&gt;" d="M0 0L50 50"/></a>');
  const r = k.hentTegning('"><img src=x>.svg', farlig).tegning;
  assert.equal(r.strek.length, 1);
  assert.deepEqual(Object.keys(r.strek[0]).sort(), ['g', 'p', 's']);
  assert.ok(r.strek[0].p.every(Number.isInteger));
  assert.ok(!/script|x\.example|onclick/.test(JSON.stringify(r)));
  assert.throws(() => k.hentTegning('a', 'hei'), /ikke en SVG/);
  assert.throws(() => k.hentTegning('a', svg('<text>hei</text>')), /bare tekst/);
  assert.throws(() => k.hentTegning('a', svg('')), /ingen streker/);
});

test('En ekte tegning fra Urtica OpenPlot kan sys, plottes og lagres', () => {
  const s = med(ekte, ['details.metode.motiv', 'broderi']), d = s.details.tegning, m = k.bygg(s);
  assert.deepEqual([...d.lag].map((l) => l.navn), ['Omriss og hovednerver', 'Sidenerver', 'Fint nett']);
  assert.ok(d.strek.length > 300);
  const l = m.deler[0].motiv, y = l.flat().map((p) => p[1]);
  assert.ok(Math.abs(Math.max(...y) - Math.min(...y) - s.details.motiv.stoerrelse) < 0.5);
  const st = k.broderiSteg(s, m.rammer[0]);
  assert.ok(st.sting > 500 && st.klipp < l.length / 2);
  const igjen = k.lesDesignfil(JSON.stringify(s));
  assert.deepEqual(JSON.parse(JSON.stringify(igjen.details.tegning)), JSON.parse(JSON.stringify(d)));
  d.lag[2].av = true;
  assert.ok(k.bygg(s).deler[0].motiv.length < l.length / 2);
});

test('Store tegninger forenkles til grensene', () => {
  let p = ''; for (let i = 0; i < 3000; i++) p += `<path d="M${i % 60} ${Math.floor(i / 60)}l.${1 + i % 9} .3 .2 .4 .1 -.3 .3 .1 -.2 .3"/>`;
  const r = k.hentTegning('stor', svg(p));
  assert.ok(r.tegning.strek.length <= 1200 && r.kortet > 0);
  assert.ok(r.tegning.strek.reduce((n, s) => n + s.p.length / 2, 0) <= 12000);
});

test('En designfil med ødelagt tegning gir ikke feil', () => {
  for (const t of [null, 5, {}, { strek: [], lag: [] }, { lag: [{ navn: 'a' }], strek: [{ g: 0, p: [1, 2, 'x', 4] }, { g: 7, p: [0, 0, 1, 1] }, { g: 0, p: [0, 0, 99999, 1] }, null] }]) {
    const s = k.lag(['details.motiv.type', 'tegning']); s.details.tegning = t;
    const r = k.lesDesignfil(JSON.stringify(s));
    assert.equal(r.details.tegning.strek.length, 0);
    assert.equal(k.bygg(r).deler[0].motiv.length, 0);
  }
});

const tre = svg('<path d="M0 0L100 0"/><path d="M100 10L0 10"/><path d="M0 50L50 100L0 100Z"/>');
const p = (d) => JSON.parse(JSON.stringify(d.strek.map((s) => s.p)));
test('Redigering: slette, slå sammen, dele, snu, flytte og velge start', () => {
  const ny = () => k.hentTegning('t', tre).tegning, G = k.TEGNGREP;
  let d = ny(), foer = p(d);
  G.slett(d, [1]); assert.deepEqual(p(d), [foer[0], foer[2]]);
  d = ny(); G.snu(d, [1]); assert.deepEqual(p(d)[1], Array.from({ length: foer[1].length / 2 }, (_, i) => foer[1].slice(foer[1].length - 2 * i - 2, foer[1].length - 2 * i)).flat());
  assert.equal(d.egen, true);
  d = ny(); assert.deepEqual([...G.sist(d, [0])], [2]); assert.deepEqual(p(d), [foer[1], foer[2], foer[0]]);
  assert.deepEqual([...G.tidligere(d, [2])], [1]); assert.deepEqual(p(d), [foer[1], foer[0], foer[2]]);
  d = ny(); const linjer = d.strek.map((s, i) => i).filter((i) => d.strek[i].p.length === 4), trekant = d.strek.findIndex((s) => s.p.length === 8);
  G.sammen(d, linjer); assert.equal(d.strek.length, 2); assert.ok(d.strek.some((s) => s.p.length === 8 && !k.erLukket(s.p)));
  d = ny(); G.start(d, [trekant], [5000, 10000]); assert.deepEqual(p(d)[trekant].slice(0, 2), [5000, 10000]); assert.ok(k.erLukket(d.strek[trekant].p));
  d = ny(); G.del(d, [linjer[0]], [5000, d.strek[linjer[0]].p[1]]); assert.equal(d.strek.length, 4);
});

test('Rekkefølge, retning og sting brukeren har valgt, følger med til broderifilen', () => {
  const s = med(svg('<path d="M0 0L100 0"/><path d="M0 40L100 40"/><path d="M0 100L100 100"/>'), ['details.metode.motiv', 'broderi'], ['details.bro.fest', false], ['details.bro.klipp', false]);
  const d = s.details.tegning, foer = k.bygg(s), n = k.broderiSteg(s, foer.rammer[0]).sting;
  k.TEGNGREP.sist(d, [0]); k.TEGNGREP.snu(d, [1]);
  const m = k.bygg(s), steg = k.broderiSteg(s, m.rammer[0]).steg, r = m.rammer[0];
  const starter = steg.filter((q, i) => q.hva === 'hopp' && (steg[i + 1] || {}).hva === 'sting').map((q) => [q.x, q.y]);
  m.deler[0].motiv.forEach((l, i) => { const v = [l[0][0] - r.p[0], l[0][1] - r.p[1]], e = r.snudd ? [v[1], -v[0]] : v; assert.ok(Math.hypot(starter[i][0] - e[0], starter[i][1] - e[1]) < 0.2); });
  k.TEGNGREP.sting(d, [0], 'bean');
  const etter = k.broderiSteg(s, k.bygg(s).rammer[0]).sting;
  assert.ok(etter > n * 1.5, etter + ' mot ' + n);
});

test('Dreid og speilet motiv, og bare lukkede former til vinylkutteren', () => {
  const s = med(tre, ['details.motiv.stoerrelse', 60]);
  s.details.motiv.snu = 90; const a = k.motivForm(s); assert.ok(Math.abs(a.w - 60) < 0.01);
  s.details.motiv.snu = 0; const x = k.motivForm(s).linjer[0][0][0]; s.details.motiv.speil = true;
  assert.ok(Math.abs(k.motivForm(s).linjer[0][0][0] + x) < 0.01);
  const v = k.motivTilKutter(s, true);
  assert.equal(v.former, 1); assert.equal(v.aapne, 2);
  assert.match(v.svg, /width="[\d.]+mm"/); assert.equal((v.svg.match(/<path/g) || []).length, 1);
});

test('Et stort motiv koster ikke et eget ark til kontrollruten', () => {
  for (const h of [40, 60, 80]) {
    const s = k.lag(['details.motiv.type', 'tegning'], ['details.motiv.flate', 'bakside'], ['details.motiv.stoerrelse', h]);
    s.details.tegning = k.hentTegning('blad', ekte).tegning;
    const g = k.byggTegning(s, k.bygg(s).deler, { papir: k.arkFlate('A4'), kontrollrute: true, maalSjekk: true });
    assert.ok(g.kontroll, 'plass til kontrollruten ved ' + h);
  }
});
