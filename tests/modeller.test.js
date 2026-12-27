const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const nær = (a, b, hva, t = 0.6) => assert.ok(Math.abs(a - b) <= t, `${hva}: ${a} er ikke ${b}`);
const alleTing = (s) => { const m = k.bygg(s); k.byggTegning(s, m.deler, { papir: { w: 190, h: 277 } }); k.figur3D(s, 0); k.figur3D(s, 1); k.ferdigFigur(s); assert.ok(k.syrekkefolge(s).every((x) => x && !/undefined|NaN/.test(x))); m.deler.forEach((d) => d.poly.forEach((p) => assert.ok(p.every(Number.isFinite)))); return m; };

test('lukkinger: alle kan bygges på alle baser der de kan velges, og motstykket treffer', () => {
  for (const [type, ...e] of [['klaff'], ['klaff', ['base.dybde', 40]], ['klaff', ['base.klaff.hoyde', 0]], ['konvolutt'], ['rull']]) {
    const felt = k.FELT.find((f) => f.sti === 'details.lukning.type'), s0 = k.lag(['base.type', type], ['base.bredde', 200], ['base.hoyde', 130], ...e); s0.nivaa = 'erfaren';
    for (const l of Object.keys(k.LUKKENAVN).filter((x) => !felt.skjulValg(s0).includes(x))) {
      const s = k.lag(['base.type', type], ['base.bredde', 200], ['base.hoyde', 130], ['details.lukning.type', l], ...e);
      const m = alleTing(s);
      assert.equal(k.lukketype(s), l);
      /* vridelåsen er 38 mm bred og krever en lang spiss på konvolutten */
      if (type !== 'rull' && !(type === 'konvolutt' && l === 'vridelaas')) assert.deepEqual([...m.varsler], [], type + ' ' + l);
    }
  }
});
test('lukkinger: klaffen brettes ned på motstykket, og løkker får knappen nedenfor klaffen', () => {
  const merker = (l) => { const m = k.bygg(k.lag(['base.bredde', 200], ['base.hoyde', 120], ['base.klaff.hoyde', 60], ['details.lukning.type', l])); return m.deler[0].symboler.filter((x) => x.lukking).map((x) => x.p[1] + m.deler[0].start[1]); };
  /* klaffbretten er 60, bunnen 180 og åpningen 300. Punktet y på klaffen treffer 300 - (60 - y) */
  let [a, b] = merker('magnet'); nær(b, 240 + a, 'magnet'); assert.ok(a >= 16);
  [a, b] = merker('pinneknapp'); nær(a, 0, 'løkken'); nær(b, 240 - 20, 'knappen');
  [a, b] = merker('hekter'); nær(b, 240 + a, 'hekte');
});
test('lukkinger: klaffen må være lang nok til å stikkes inn, og kort nok til en knapp nedenfor', () => {
  const v = (l, h) => k.bygg(k.lag(['base.hoyde', 100], ['base.klaff.hoyde', h], ['details.lukning.type', l])).varsler.join(' ');
  assert.match(v('innstikk', 35), /for kort til å stikkes inn. Gjør den minst 4,5 cm/);
  assert.equal(v('innstikk', 45), '');
  assert.match(v('pinneknapp', 85), /nedenfor klaffen/);
});
test('lukkinger: Nybegynner viser ikke dem som hører til Erfaren, og valget faller tilbake når basen byttes', () => {
  const s = k.standardState(), skjul = k.FELT.find((f) => f.sti === 'details.lukning.type').skjulValg;
  assert.ok(skjul(s).includes('kohaze') && !skjul(s).includes('knyte'));
  s.nivaa = 'erfaren'; assert.ok(!skjul(s).includes('kohaze'));
  s.details.lukning.type = 'vridelaas'; s.base.type = 'rull'; assert.equal(k.lukketype(s), 'knyte');
});

test('rulleetui: kanalene følger tykkelsen, og klaffen dekker det som stikker opp', () => {
  const s = k.lag(['base.type', 'rull'], ['base.rull.t1.antall', 5], ['base.rull.t1.lengde', 200], ['base.rull.t1.tykk', 10]), m = k.rullMaal(s);
  assert.equal(m.kol.length, 5); assert.equal(m.kol[0].w, Math.ceil(Math.PI * 5 + 4));
  assert.equal(m.B, 5 * 20 + 30); assert.equal(m.H, 215); assert.equal(m.hv, 110); assert.equal(m.klaff, 105);
  const b = alleTing(s); nær(b.deler[0].soem.w, 130, 'bredde'); nær(b.deler[0].soem.h, 320, 'høyde');
  nær(k.hempelengde(20, 0.001), 2 * Math.PI * 10, 'hempe rundt en ting', 0.1);
});
test('rulleetui: gardinbånd bruker avstanden mellom hempene, og sier fra når tingen er for tykk', () => {
  const lag = (tykk) => k.lag(['base.type', 'rull'], ['base.rull.hold', 'baand'], ['base.rull.baand', 'gardin'], ['base.rull.hempe', 15], ['base.rull.hempeavstand', 25], ['base.rull.t1.tykk', tykk]);
  assert.ok(k.rullMaal(lag(7)).kol.every((x) => x.w === 25));
  assert.ok(!k.rullMaal(lag(9)).trang); assert.match(alleTing(lag(10)).varsler.join(), /for tykke til hempene/);
});
test('rulleetui og hussif hører til Nybegynner', () => {
  for (const id of ['blyantrull', 'pinnerull', 'heklerull', 'penselrull', 'verktoyrull', 'hussif']) { const s = k.brukMal(k.standardState(), id); assert.ok(!k.trengerErfaren(s)); assert.deepEqual([...alleTing(s).varsler], [], id); }
  assert.ok(k.trengerErfaren(k.brukMal(k.standardState(), 'syskrin')));
});

test('mål en gjenstand: etuiet har plass til gjenstanden', () => {
  for (const [L, W, T] of [[150, 75, 10], [160, 60, 35], [90, 60, 3]]) for (const vei of ['lang', 'kort']) {
    const s = k.lag(['ui.ting.lengde', L], ['ui.ting.bredde', W], ['ui.ting.tykkelse', T], ['ui.ting.vei', vei]); s.nivaa = 'erfaren';
    const x = vei === 'lang' ? L : W, y = vei === 'lang' ? W : L, liste = k.etuiForslag(s);
    assert.ok(liste.length >= 3);
    for (const f of liste) {
      const n = k.brukForslag(s, f), b = n.base; assert.deepEqual(alleTing(n).varsler.filter((v) => !/^Glidelås er vanskelig/.test(v)).length, 0, f.navn);
      if (b.dybde > 0) assert.ok(b.bredde >= x + 10 && b.hoyde >= y + 10 && b.dybde >= T, f.navn);
      /* flatt: to lag rundt gjenstanden, så tykkelsen går av bredden */
      else if (!/bunn/.test(f.navn)) assert.ok(b.bredde >= x + T + 10 && b.hoyde >= y + T + 10, f.navn);
    }
  }
});
test('mål en gjenstand: Nybegynner får bare flate etuier, og en trådrulle får syskrin i Erfaren', () => {
  const s = k.lag(['ui.ting.form', 'rund'], ['ui.ting.lengde', 55], ['ui.ting.diameter', 30]);
  assert.ok(k.etuiForslag(s).every((f) => !k.trengerErfaren(k.brukForslag(s, f))));
  s.nivaa = 'erfaren'; const f = k.etuiForslag(s)[0]; assert.equal(f.navn, 'Med klaff og sider'); assert.deepEqual([...f.maal], [65, 40, 35]);
});
