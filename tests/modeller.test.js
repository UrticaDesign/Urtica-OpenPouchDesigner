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
test('rulleetui med lommer hører til Nybegynner, bånd, skrå lommer og hussif til Erfaren', () => {
  for (const id of ['blyantrull', 'pinnerull', 'heklerull', 'penselrull', 'verktoyrull', 'hussif']) { const s = k.brukMal(k.standardState(), id); assert.equal(k.trengerErfaren(s), ['penselrull', 'verktoyrull', 'hussif'].includes(id), id); assert.deepEqual([...alleTing(s).varsler], [], id); }
  assert.ok(k.trengerErfaren(k.brukMal(k.standardState(), 'syskrin')));
});

test('mål en gjenstand: etuiet har plass til gjenstanden', () => {
  for (const [L, W, T] of [[150, 75, 10], [160, 60, 35], [90, 60, 3]]) for (const vei of ['lang', 'kort']) {
    const s = k.lag(['ui.ting.lengde', L], ['ui.ting.bredde', W], ['ui.ting.tykkelse', T], ['ui.ting.vei', vei]); s.nivaa = 'erfaren';
    const x = vei === 'lang' ? L : W, y = vei === 'lang' ? W : L, liste = k.etuiForslag(s);
    assert.ok(liste.length >= 3);
    for (const f of liste) {
      const n = k.brukForslag(s, f), b = n.base; assert.deepEqual(alleTing(n).varsler.filter((v) => !/^Glidelås er vanskelig/.test(v)).length, 0, f.navn);
      if (b.type === 'omslag') { const o = b.omslag; assert.ok(o.bredde >= W && o.hoyde >= L && o.tykk >= T, f.navn); }
      else if (b.type === 'boks') assert.ok(b.bredde >= L + 10 && b.hoyde >= T && b.boks.dybde >= W, f.navn);
      else if (b.dybde > 0) assert.ok(b.bredde >= x + 10 && b.hoyde >= y + 10 && b.dybde >= T, f.navn);
      /* flatt: to lag rundt gjenstanden, så tykkelsen går av bredden */
      else if (!/bunn/.test(f.navn)) assert.ok(b.bredde >= x + T + 10 && b.hoyde >= y + T + 10, f.navn);
    }
  }
});
test('mål en gjenstand: Nybegynner får bare flate etuier, og en trådrulle får syskrin i Erfaren', () => {
  const s = k.lag(['ui.ting.form', 'rund'], ['ui.ting.lengde', 55], ['ui.ting.diameter', 30]);
  assert.ok(k.etuiForslag(s).every((f) => !k.trengerErfaren(k.brukForslag(s, f))));
  s.nivaa = 'erfaren'; const [r, f] = k.etuiForslag(s); assert.equal(r.navn, 'Rundt etui med klaff'); assert.equal(k.skrinMaal(k.brukForslag(s, r)).D, 35); assert.equal(f.navn, 'Med klaff og sider'); assert.deepEqual([...f.maal], [65, 40, 35]);
});

test('boks med glidelås: endene, firkantene og målene passer sammen', () => {
  for (const [L, H, D] of [[200, 50, 60], [240, 90, 120], [100, 60, 40]]) {
    const s = k.lag(['nivaa', 'erfaren'], ['base.type', 'boks'], ['base.bredde', L], ['base.hoyde', H], ['base.boks.dybde', D]), m = alleTing(s), p = m.deler[0], v = s.base.glidelaas.synligBredde;
    assert.deepEqual([...m.varsler], []);
    nær(p.soem.w, L + H, 'lengden'); nær(p.soem.h, D + H - v / 2, 'høyden');
    /* rundt boksen: to stykker og den synlige glidelåsen er topp, bunn og to sider */
    nær(2 * p.soem.h + v, 2 * D + 2 * H, 'rundt');
    /* endesømmen: over og under firkanten, og halve låsen, er til sammen dybden */
    const x0 = p.soem.x, kant = p.soemPoly.filter((q) => Math.abs(q[0] - x0) < 0.01).map((q) => q[1]).sort((a, b) => a - b);
    assert.equal(kant.length, 4);
    nær(kant[1] - kant[0] + v / 2, D / 2, 'over firkanten'); nær(kant[2] - kant[1], H, 'firkanten'); nær(kant[3] - kant[2], D / 2, 'under firkanten');
    nær(Math.min(...p.soemPoly.filter((q) => q[0] > x0 + 0.01).map((q) => q[0])) - x0, H / 2, 'dybden på firkanten');
  }
  assert.match(k.bygg(k.lag(['base.type', 'boks'], ['base.hoyde', 20], ['base.boks.dybde', 30])).varsler.join(' '), /for smal.*for lav/);
});
test('komebukuro: fire sider, firkantet bunn og snor rundt hele', () => {
  /* kontroll mot Utah State University Extension: 6 tommer sider med 1/4 tomme sømrom gir 24,5 tommer rundt og 1 yard snor */
  const s = k.lag(['nivaa', 'erfaren'], ['base.type', 'kome'], ['base.bredde', 152.4], ['base.hoyde', 190], ['base.soemrom', 6.35]), m = alleTing(s);
  assert.deepEqual([...m.varsler], []);
  assert.deepEqual([...m.deler].map((d) => [d.id, d.antall.ytter, d.antall.for].join()), ['side,4,4', 'bunn,1,1', 'hempe,4,0']);
  nær(m.deler[1].b.w, 165.1, 'bunnen'); nær(m.info[1][1][0], 914, 'snoren', 10);
  for (const [n, h] of [[4, 4], [8, 8]]) assert.equal(k.bygg(k.lag(['base.type', 'kome'], ['base.kome.hemper', n])).deler[2].antall.ytter, h);
});
test('etui til pass, bok og papirlommetørklær: det er plass til innholdet', () => {
  let s = k.lag(['base.type', 'omslag']), m = alleTing(s), p = m.deler[0];
  assert.ok(k.trengerErfaren(s) && !k.trengerErfaren(k.brukMal(k.standardState(), 'lommetoerkle'))); assert.deepEqual([...m.varsler], []);
  assert.ok(p.soem.w >= 2 * 88 + 6 && p.soem.h - 6 >= 125); /* passet er 88 × 125 mm, og omslaget stikkes 3 mm fra kanten */
  nær(m.deler[1].soem.w, 2 * s.base.omslag.flik, 'lommen er dobbel'); nær(m.deler[1].soem.h, p.soem.h, 'lommen er like høy');
  s = k.lag(['base.type', 'omslag'], ['base.omslag.slag', 'lommetoerkle']); m = alleTing(s); p = m.deler[0];
  assert.deepEqual([...m.varsler], []);
  const y = p.brettStreker.map((l) => l[0][1] - p.soem.y).sort((a, b) => a - b), H = y[1] - y[0];
  assert.ok(p.soem.w >= 110 + 25 && H >= 55 + 25);
  nær(y[0] + p.soem.h - y[1] - H, s.base.omslag.overlapp, 'kantene over hverandre');
});
test('navnet på designet følger modellen og malen, men et eget navn beholdes', () => {
  let s = k.standardState();
  assert.equal(s.designNavn, 'Brettet lommebok med klaff');
  s.versjon = { nr: 4, auto: true, avtrykk: 'x', dato: '2026-12-27' };
  s = k.brukMal(s, 'pennal'); assert.equal(s.designNavn, 'Pennal med glidelås'); assert.equal(s.versjon.nr, 1);
  assert.match(k.filstamme(s, 40), /^pennal-med-glidelas-v1/);
  s.versjon.nr = 3; assert.equal(k.brukMal(s, 'pennal').versjon.nr, 3); /* samme navn: nummeret fortsetter */
  /* byttes basen, passer ikke malnavnet lenger */
  s.base.type = 'kome'; k.oppdaterNavn(s); assert.equal(s.designNavn, 'Komebukuro');
  assert.match(k.tilfeldigDesign(s).designNavn, /^Tilfeldig komebukuro$/);
  k.settSpraak('en'); k.oppdaterNavn(s); s.navnFra = 'base'; assert.equal(k.brukMal(s, 'pennal').designNavn, 'Pencil case with zipper'); k.settSpraak('nb');
  /* eget navn */
  s.egetNavn = true; s.designNavn = 'Til mormor'; s.versjon.nr = 5;
  for (const n of [k.brukMal(s, 'pass'), k.tilfeldigDesign(s), k.brukForslag(s, k.etuiForslag(s)[0])]) { assert.equal(n.designNavn, 'Til mormor'); assert.equal(n.versjon.nr, 5); }
  assert.equal(k.rensState(JSON.parse(JSON.stringify(s))).designNavn, 'Til mormor');
  s.egetNavn = false; k.oppdaterNavn(s); assert.equal(s.designNavn, 'Komebukuro');
});
test('navn i lagrede design fra eldre versjoner: standardnavn følger modellen, egne navn beholdes', () => {
  const gammel = (navn, ...p) => { const s = JSON.parse(JSON.stringify(k.lag(...p))); delete s.egetNavn; delete s.navnFra; s.designNavn = navn; return k.rensState(s); };
  assert.equal(gammel('Min lommebok', ['base.type', 'snorepose']).designNavn, 'Snorepose');
  assert.equal(gammel(k.ORDLISTER.de['Min lommebok'], ['base.type', 'rull']).designNavn, 'Rulleetui');
  assert.equal(gammel('Brilleetui').navnFra, 'briller');
  const s = gammel('Til mormor'); assert.ok(s.egetNavn); assert.equal(s.designNavn, 'Til mormor');
});
test('ingen modell starter med varsler: bytte mellom alle baser, maler og nivåer', () => {
  const typer = Object.keys(k.BASENAVN);
  for (const nivaa of ['nybegynner', 'erfaren']) for (const a of typer) for (const b of typer) {
    if (nivaa === 'nybegynner' && (a === 'omslag' || b === 'omslag')) continue; /* passetuiet er i Erfaren */
    if (nivaa === 'nybegynner' && (k.ERFARENBASER.includes(a) || k.ERFARENBASER.includes(b))) continue;
    const s = k.standardState(); s.nivaa = nivaa;
    if (a !== s.base.type) assert.equal(k.byttBase(s, a), false);
    assert.deepEqual([...k.bygg(s).varsler], [], nivaa + ' ' + a);
    if (a !== b) k.byttBase(s, b);
    assert.deepEqual([...k.bygg(s).varsler], [], `${nivaa} ${a} til ${b}`);
    if (k.BASEMAAL[b]) assert.deepEqual([s.base.bredde, s.base.hoyde], [...k.BASEMAAL[b]]);
    if (nivaa === 'nybegynner') assert.ok(!k.trengerErfaren(s), b);
  }
  for (const id of Object.keys(k.MALER)) {
    const s = k.brukMal(k.standardState(), id); assert.deepEqual([...k.bygg(s).varsler], [], id);
    for (const b of typer) { const n = JSON.parse(JSON.stringify(s)); n.nivaa = 'erfaren'; if (n.base.type !== b) k.byttBase(n, b); assert.deepEqual([...k.bygg(n).varsler], [], id + ' til ' + b); }
  }
});
test('egne mål følger med når modellen byttes, så lenge de passer', () => {
  let s = k.standardState(); s.base.bredde = 173; s.base.hoyde = 212;
  assert.equal(k.byttBase(s, 'snorepose'), false); assert.deepEqual([s.base.bredde, s.base.hoyde], [173, 212]);
  s = k.standardState(); s.base.bredde = 117; s.base.hoyde = 71;
  assert.equal(k.byttBase(s, 'snorepose'), true); assert.deepEqual([s.base.bredde, s.base.hoyde], [150, 200]);
});
test('for små mål: forslaget gir et mønster uten varsler', () => {
  for (const p of [[['base.type', 'snorepose'], ['base.hoyde', 70]], [['base.type', 'boks'], ['base.hoyde', 20]], [['base.type', 'kome'], ['base.hoyde', 60]]]) {
    const s = k.lag(...p), r = k.rettForslag(s); assert.ok(k.bygg(s).varsler.length && r, String(p));
    k.settSti(s, r.sti, r.verdi); assert.deepEqual([...k.bygg(s).varsler], []);
  }
});
test('snorepose: løpegangen følger høyden, kan ligge øverst eller i eget stoff', () => {
  const pose = (...p) => k.lag(['base.type', 'snorepose'], ['base.bredde', 150], ['base.hoyde', 200], ...p);
  for (const [h, kant] of [[90, 10], [200, 14], [350, 25]]) assert.equal(k.poseLoep(pose(['base.hoyde', h])).y1, kant);
  assert.equal(k.poseLoep(pose(['base.snorepose.toppAuto', false], ['base.snorepose.topp', 40])).y1, 40);
  let m = alleTing(pose()); assert.equal(m.deler.length, 1);
  /* fire sømmer, og et merke i hver sidekant foran og bak */
  assert.equal(m.deler[0].loepStreker.length, 4 + 4 * 3); assert.equal(m.deler[0].soemStreker.length, 0);
  m = alleTing(pose(['base.snorepose.loep', 'topp'])); assert.equal(m.deler[0].loepStreker.length, 2 + 4 * 3);
  /* kontrollmål: pose på 13 × 14 cm med 2 cm kanal og 1 cm sømrom gir 6 cm høyt kanalstoff. Kanalen er 2 cm smalere enn posen. */
  m = alleTing(pose(['base.bredde', 130], ['base.hoyde', 140], ['base.snorepose.loep', 'kanal']));
  const d = m.deler.find((x) => x.id === 'kanal'); assert.deepEqual([Math.round(d.b.w), Math.round(d.b.h), d.antall.ytter, d.antall.for], [130, 60, 2, 0]);
  assert.equal(m.deler[0].loepStreker.length, 4); /* merker for endene av kanalen */
  assert.equal(k.rensState({ base: { type: 'snorepose', snorepose: { topp: 35 } }, details: {} }).base.snorepose.toppAuto, false);
});

test('syskrin til trådrulle: stripen er like lang som kanten den sys til, og lukkingen møter motstykket', () => {
  for (const d of [20, 30, 60, 100]) for (const aapning of [20, 30, 45]) for (const over of [24, 40]) for (const lukking of ['trykknapp', 'loekke']) {
    const s = k.lag(['nivaa', 'erfaren'], ['base.type', 'skrin'], ['base.skrin.diameter', d], ['base.skrin.aapning', aapning], ['base.skrin.over', over], ['base.skrin.lukking', lukking]), q = k.skrinMaal(s), m = k.bygg(s), hva = [d, aapning, over].join(), h = m.deler[0], e = m.deler[1];
    /* rundt endestykket: den sydde delen og åpningen er hele omkretsen */
    nær(q.arc + q.gap, Math.PI * (d + 5), hva); assert.ok(Math.abs(m.par[0].a - m.par[0].b) < 0.3, hva + ' søm');
    nær(h.soem.h, q.arc + q.gap + q.over, hva); nær(e.soem.w, d + 5, hva); assert.equal(e.antall.ytter, 2);
    if (lukking === 'trykknapp') {
      const [a, b] = h.symboler.filter((x) => x.type === 'knapp').map((x) => x.p[1] - h.soem.y);
      /* fra klaffens tupp til knappen er like langt som fra stedet tuppen når på stripen */
      nær(a, b - (q.T - q.over), hva);
      assert.ok(q.T - b >= 11, 'motstykket er klar av kanten');
    }
    assert.ok(!m.varsler.some((v) => /like lange/.test(v)));
  }
  assert.equal(k.trengerErfaren(k.brukMal(k.standardState(), 'syskrin')), true);
});
test('Nybegynner: ingen glidelås, og bare de enkleste modellene', () => {
  const s = k.standardState(), vist = [...k.avdelinger(s)].flatMap((a) => [...a.l].map((m) => m.mal || m.type));
  assert.deepEqual([...vist], ['klaff', 'snorepose', 'lommetoerkle', 'rull', 'naalebok', 'heklerull', 'pinnerull']);
  for (const m of k.avdelinger(s).flatMap((a) => a.l)) { const d = k.modellDesign(s, m); assert.ok(!/glidelås/i.test(k.syrekkefolge(d).join(' ') + JSON.stringify(k.bygg(d).info))); }
  for (const id of Object.keys(k.MALER)) if (!k.trengerErfaren(k.brukMal(s, id))) assert.ok(!/glidelås/i.test(k.syrekkefolge(k.brukMal(s, id)).join(' ')), id);
  for (const [L, W, T] of [[160, 80, 10], [200, 100, 40], [90, 60, 5]]) { Object.assign(s.ui.ting, { lengde: L, bredde: W, tykkelse: T }); assert.ok(k.etuiForslag(s).every((f) => !/glidelås/i.test(f.navn))); }
  const skjult = (sti) => k.FELT.find((f) => f.sti === sti).skjulValg(s);
  assert.ok(skjult('details.lomme.lukking').includes('glidelaas') && skjult('details.lomme.type').includes('kortlommer') && skjult('base.klaff.form').includes('skraa'));
  /* én enkel lomme er greit, to er for Erfaren */
  const en = k.lag(['details.lomme.type', 'innerlomme']); assert.ok(!k.trengerErfaren(en));
  assert.ok(!k.FELT.find((f) => f.sti === 'details.utelomme.type').vis(en));
  const to = k.lag(['details.lomme.type', 'innerlomme'], ['details.utelomme.type', 'innerlomme'], ['base.dybde', 30]), e = k.forNybegynner(to);
  assert.equal(e.length, 2); e.forEach(([sti, v]) => k.settSti(to, sti, v)); assert.ok(!k.trengerErfaren(to));
});
test('avdelingene har alle modellene, og hver mal finnes', () => {
  const s = k.standardState(); s.nivaa = 'erfaren';
  const alle = k.AVDELINGER.flatMap((a) => a.l);
  for (const type of Object.keys(k.BASENAVN)) assert.ok(alle.some((m) => m.type === type || (type === 'smaa' && m.mal)), type);
  for (const slag of Object.keys(k.SMAA)) assert.ok(alle.some((m) => m.mal && (k.MALER[m.mal].base.smaa || {}).slag === slag), slag);
  for (const m of alle) { const d = k.modellDesign(s, m); assert.deepEqual([...k.bygg(d).varsler], [], m.mal || m.type); }
  assert.equal(k.avdelinger(s).at(-1).navn, 'Japanske modeller');
});
test('nålebok: arkene ligger innenfor omslaget, og vrengeåpningen står på baksiden', () => {
  for (const ark of [1, 2, 3]) for (const nlukk of ['ingen', 'loekke', 'knyte']) {
    const s = k.brukMal(k.standardState(), 'naalebok'); s.base.omslag.ark = ark; s.base.omslag.nlukk = nlukk;
    const m = k.bygg(s), d = m.deler[0], i = m.info.find((x) => /ullfilt/.test(x[0]))[1];
    assert.equal(d.soem.w, 160 + 2 + 2 * ark); assert.equal(d.soem.h, 100); assert.equal(i[0], d.soem.w - 20); assert.equal(i[1], 80);
    assert.equal(k.syrekkefolge(s).some((x) => /knappen/.test(x)), nlukk === 'loekke');
  }
});
test('azuma-bukuro: stripen er 1:3, og posen fra Kokka blir 51 cm', () => {
  const s = k.brukMal(k.standardState(), 'azumastor'), m = k.bygg(s), d = m.deler[0];
  assert.equal(d.soem.w, 3 * d.soem.h); assert.ok(Math.abs(m.info[0][1][0] - 510) < 2);
  /* de seks trekantene i 3D dekker hele stripen på begge sider av bunnen */
  const f = k.figur3D(s, 0).flater, areal = f.reduce((sum, x) => { const [a, b, c] = x.p, u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]); return sum + Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2; }, 0);
  assert.equal(f.length, 6); assert.ok(Math.abs(areal / (3 * 360 * 360) - 1) < 0.01);
});
test('løpegang: kanaler og bånd får alltid plass, med likt mellomrom hele veien rundt', () => {
  for (const loep of ['kanal', 'baand']) for (const W of [60, 100, 150, 300]) for (const n of [1, 2, 3, 4]) for (const b of [0, 25, 90, 390]) for (const snorer of [1, 2]) {
    const s = k.lag(['nivaa', 'erfaren'], ['base.type', 'snorepose'], ['base.bredde', W], ['base.hoyde', 200], ['base.snorepose.loep', loep], ['base.snorepose.kanalAntall', n], ['base.snorepose.kanalAuto', !b], ['base.snorepose.kanalBredde', b || 130], ['base.snorepose.snorer', snorer]);
    const q = k.kanalMaal(s), m = k.bygg(s), hva = [loep, W, n, b].join();
    assert.ok(q.x[0][0] >= 3.99 && Math.abs(q.x[0][0] - (W - q.x.at(-1)[1])) < 1e-9, hva);
    q.x.forEach((x, i) => { if (i) assert.ok(Math.abs(x[0] - q.x[i - 1][1] - 2 * q.x[0][0]) < 1e-9 && q.luft >= 8 - 1e-9, hva); });
    if (loep === 'kanal') { const d = m.deler.find((x) => x.id === 'kanal'); assert.equal(d.antall.ytter, 2 * q.n); assert.ok(Math.abs(d.soem.w - q.b) < 1e-6, hva); }
    else { const i = m.info.find((x) => /^Bånd til/.test(x[0])); assert.equal(i[0], `Bånd til løpegangen, ${2 * q.n} stk`); assert.equal(i[1][0], q.b + 20); assert.equal(m.deler.length, 1); }
    assert.equal(k.ferdigFigur(s).flater.length, 1 + q.n, hva);
    m.deler[0].symboler.forEach((y) => assert.ok(y.p.every(Number.isFinite) && typeof y.tekst === 'string', hva));
  }
  const s = k.lag(['base.type', 'snorepose'], ['base.snorepose.loep', 'kanal']); assert.ok(k.trengerErfaren(s));
  s.base.snorepose.loep = 'baand'; assert.ok(!k.trengerErfaren(s));
});

test('Snorepose: hemper, hull, bue, kanal på innsiden, hullbånd og trådhemper', () => {
  for (const loep of ['hemper', 'hull', 'bue', 'inni', 'hullbaand', 'traad']) for (const B of [90, 150, 280]) for (const bunn of ['flat', 'firkant']) {
    const s = k.lag(['nivaa', 'erfaren'], ['base.type', 'snorepose'], ['base.bredde', B], ['base.hoyde', 200], ['base.snorepose.loep', loep], ['base.snorepose.bunn', bunn]), m = k.bygg(s), d = m.deler[0], hva = [loep, B, bunn].join();
    assert.deepEqual([...m.varsler], [], hva);
    d.symboler.forEach((y) => assert.ok(y.p.every(Number.isFinite), hva));
    assert.ok(k.syrekkefolge(s).length > 5 && k.figur3D(s, 0).flater.length > 1, hva);
    if (['hemper', 'hull', 'traad'].includes(loep)) {
      const x = [...k.snorpunkter(s)], a = B / x.length;
      x.slice(1).forEach((v, i) => assert.ok(Math.abs(v - x[i] - a) < 1e-9, hva)); /* likt også over sidesømmen */
      assert.ok(Math.abs(2 * x[0] - a) < 1e-9);
      if (loep === 'hull') assert.equal(x.length % 2, 0);
      if (loep === 'hemper') assert.equal(m.deler[1].antall.ytter, 2 * x.length);
    }
    if (loep === 'inni') { assert.equal(m.deler[1].antall.for, 2); assert.equal(m.deler[1].antall.ytter, 0); }
    /* i Nybegynner går den tilbake til vanlig løpegang */
    assert.ok([...k.forNybegynner(s)].some((e) => e[0] === 'base.snorepose.loep' && e[1] === 'under'), hva);
  }
  const s = k.lag(['base.type', 'snorepose'], ['base.bredde', 160], ['base.hoyde', 200], ['base.snorepose.loep', 'bue'], ['base.snorepose.bue', 20]), y = k.bygg(s).deler[0].soemPoly.map((p) => p[1]);
  assert.ok(Math.abs(Math.max(...y) - Math.min(...y) - 440) < 0.2); /* to ganger høyden og buen */
});

test('shingen-bukuro: sidene går rundt bunnen, og hempene står jevnt', () => {
  for (const hemper of [6, 8]) {
    const s = k.lag(['base.type', 'kome'], ['base.bredde', 190], ['base.hoyde', 180], ['base.kome.bunn', 'rund'], ['base.kome.hemper', hemper]);
    s.nivaa = 'erfaren';
    const m = alleTing(s), side = m.deler.find((d) => d.id === 'side'), bunn = m.deler.find((d) => d.id === 'bunn');
    nær(2 * (side.b.w - 20), k.polyLengde ? k.polyLengde(bunn.soemPoly) : Math.PI * 190, 'rundt bunnen', 1);
    nær(bunn.b.w - 20, 190, 'diameteren');
    const x = side.symboler.filter((q) => q.type === 'kryss').map((q) => q.p[0]);
    assert.equal(x.length, hemper / 2);
    nær(x[1] - x[0], 2 * (x[0] - 10), 'avstanden over sidesømmen er den samme', 0.01);
    assert.equal(m.deler.find((d) => d.id === 'hempe').antall.ytter, hemper);
    assert.equal(m.varsler.length, 0);
  }
});
test('hakoseko: innsiden får plass bak forsiden, og båndet når rundt', () => {
  const s = k.lag(['base.type', 'hakoseko']); s.nivaa = 'erfaren';
  const m = alleTing(s), h = m.deler.find((d) => d.id === 'hoveddel'), b = m.deler.find((d) => d.id === 'baand');
  nær(h.b.h - 20, 70 + 23 + 70 + 20 + 66, 'lengden på stripen');
  assert.ok(b.b.w - 20 > 2 * (120 + 20 + 2 * 1.5), 'båndet er lengre enn omkretsen');
  assert.equal(m.deler.length, 2);
  assert.equal(m.varsler.length, 0);
});
test('kryssende klaffer: lukkingen på klaffen treffer motstykket på forsiden, og den andre klaffen dekker det ikke', () => {
  for (const [B, H] of [[100, 80], [125, 85], [180, 120], [250, 160]]) for (const over of [20, 60, 100]) for (const lukking of ['trykknapp', 'knapp']) {
    const s = k.lag(['nivaa', 'erfaren'], ['base.type', 'kryss'], ['base.bredde', B], ['base.hoyde', H], ['base.kryss.overlapp', Math.min(over, B - 40)], ['base.kryss.lukking', lukking]), q = k.kryssMaal(s), m = k.bygg(s), hva = [B, H, over, lukking].join();
    const [x, y] = [q.luft + q.lukk[0], q.lukk[1] - q.vend], h = m.deler.find((d) => d.id === 'hoveddel');
    assert.ok(k.avstandTilOmriss(q.lukk, q.om) >= 12, hva);
    /* forsiden er snudd på hodet på mønsteret: (x, y) sett forfra er (B - x, 2H - y) */
    const paa = h.symboler.filter((z) => z.type === 'knapp').map((z) => [z.p[0] + h.start[0], z.p[1] + h.start[1]]);
    const tekst = (l) => l.map((p) => p.map((v) => v.toFixed(3)).join()).join(' ');
    assert.equal(tekst(paa), tekst([[B - x, 2 * H - y], [x, 2 * H - y]]), hva);
    assert.equal(m.varsler.some((v) => /over hverandre/.test(v)), k.innenforPoly(q.hoyre, x, y) || k.avstandTilOmriss([x, y], q.hoyre) < 8, hva);
    const klaff = m.deler.find((d) => d.id === 'klaff'); assert.match(klaff.klippTillegg, /speilvendt/); assert.equal(klaff.antall.ytter, 2);
  }
});
test('rund myntlommebok: buene er like lange, og klaffens lukking treffer forsiden når klaffen brettes ned', () => {
  for (const D of [70, 90, 110, 160, 250]) for (const c of [10, 18]) {
    const s = k.lag(['nivaa', 'erfaren'], ['base.type', 'rund'], ['base.rund.diameter', D], ['base.rund.utsnitt', c]), q = k.rundMaal(s), m = k.bygg(s), [bak, foran] = m.deler, hva = [D, c].join();
    assert.deepEqual([...m.varsler], [], hva); assert.ok(Math.abs(m.par[0].a - m.par[0].b) < 0.5, hva);
    assert.ok(Math.abs(bak.soem.w - D) < 0.1 && Math.abs(foran.soem.h - (D - c)) < 0.1, hva);
    const p = bak.symboler.find((z) => z.type === 'knapp'), f = foran.symboler.find((z) => z.type === 'knapp');
    const over = q.yb - (p.p[1] + bak.start[1]); /* fra bretten til trykknappen på klaffen */
    assert.ok(Math.abs(f.p[1] + foran.start[1] - (q.yb + over - q.vend)) < 1e-6, hva);
  }
  const s = k.brukMal(Object.assign(k.standardState(), { nivaa: 'erfaren' }), 'rundring'), m = k.bygg(s);
  assert.ok(m.deler.some((d) => d.id === 'fane')); assert.ok(k.syrekkefolge(s).some((x) => /Tre stroppen rundt/.test(x)));
});
test('små lommebøker: nye maler starter uten varsler, og hanken kan ikke velges', () => {
  for (const id of ['kryss', 'kryssbred', 'rundmynt', 'rundring', 'rundkant', 'miniboks']) { const s = k.brukMal(Object.assign(k.standardState(), { nivaa: 'erfaren' }), id); assert.deepEqual([...k.bygg(s).varsler], [], id); assert.ok(k.trengerErfaren(s), id); }
  for (const type of ['kryss', 'rund']) { const s = k.lag(['nivaa', 'erfaren'], ['base.type', type], ['details.stropp.type', 'hank']); assert.ok(!k.harStropp(s)); assert.ok(!k.syrekkefolge(s).some((x) => /anken/.test(x))); }
});
test('merkelapp og nøkkelstropp: riktig side, inne på delen, og stroppen til nøkler unngår vrengeåpningen', () => {
  let antall = 0;
  for (const type of Object.keys(k.BASENAVN)) for (const side of ['hoyre', 'venstre']) {
    const uten = k.lag(['nivaa', 'erfaren'], ['base.type', type], ['details.merke.side', side], ['details.nokkel.side', 'auto']);
    if (!k.kanMerkes(uten)) { assert.ok(!k.bygg(uten).deler.some((d) => d.id === 'merkelapp' || d.id === 'nokkel'), type); continue; }
    antall++;
    const foer = k.bygg(k.lag(['nivaa', 'erfaren'], ['base.type', type])).varsler, m = k.bygg(uten);
    assert.deepEqual([...m.varsler], [...foer], type + side);
    const d = m.deler.find((x) => x.symboler.some((y) => y.tekst === 'Merkelapp')), q = d.symboler.find((y) => y.tekst === 'Merkelapp');
    assert.ok(k.innenforPoly(d.poly, q.p[0], q.p[1])); assert.ok(m.deler.some((x) => x.id === 'nokkel') && m.deler.some((x) => x.id === 'merkelapp'));
    /* samme side som stroppen med ring, som brukeren alt kan velge */
    const s = k.bygg(k.lag(['nivaa', 'erfaren'], ['base.type', type], ['details.fester.plass', side])), f = s.deler.map((x) => x.symboler.find((y) => y.feste)).find(Boolean), fd = s.deler.find((x) => x.symboler.includes(f));
    const paaBak = (del, y) => del.flater.find((r) => y >= r.r[1] && y <= r.r[3]).n.includes('bakside');
    const venstre = (del, z) => (z.p[0] < del.b.w / 2) === paaBak(del, z.p[1]);
    if (fd.b.w === d.b.w) assert.equal(venstre(fd, f), venstre(d, q), type + side);
  }
  assert.equal(antall, 10);
  const kl = k.lag(['nivaa', 'erfaren'], ['details.fester.plass', 'hoyre'], ['details.merke.side', 'hoyre'], ['details.merke.fra', 10]); assert.ok(k.bygg(kl).varsler.some((v) => /oppå stroppen/.test(v)));
});
test('kantbånd: delene klippes på kanten, uten vrengeåpning og hakk, og båndet er langt nok', () => {
  for (const type of ['klaff', 'rund']) {
    const a = k.bygg(k.lag(['nivaa', 'erfaren'], ['base.type', type])), s = k.lag(['nivaa', 'erfaren'], ['base.type', type], ['base.kant.type', 'baand'], ['details.sashiko.motiv', 'seigaiha'], ['details.pynt.type', 'rett']), b = k.bygg(s);
    b.deler.forEach((d, i) => { assert.ok(Math.abs(d.b.w - a.deler[i].soem.w) < 0.01 && Math.abs(d.b.h - a.deler[i].soem.h) < 0.01); assert.equal(d.hakk.length, 0); assert.equal(d.vreng, null);
      d.pynt.flat().forEach((p) => assert.ok(k.avstandTilOmriss(p, d.soemPoly) > 8)); });
    const steg = k.syrekkefolge(s).join(' '); assert.doesNotMatch(steg, /vrengeåpning|Vend gjennom/); assert.match(steg, /kantbånd/);
    assert.deepEqual([...b.varsler], []); assert.ok(!k.kanIth(s));
  }
  /* 12 × 9 cm med 6 cm klaff: to sider på 9 cm, klaffen rundt og forsiden øverst */
  const i = k.bygg(k.lag(['nivaa', 'erfaren'], ['base.kant.type', 'baand'])).info.find((x) => x[0] === 'Kantbånd, lengde')[1][0];
  const rund = 2 * 20 * (2 - Math.PI / 2); assert.equal(i, Math.ceil((120 + 2 * 90 + 2 * 60 + 120 - rund + 80) / 10) * 10);
  assert.ok(!k.harKantbaand(k.lag(['base.type', 'konvolutt'], ['base.kant.type', 'baand'])));
});
test('Overrask meg: aldri varsler, og bare modeller som hører til nivået', () => {
  let x = 7; const r = () => (x = (x * 16807) % 2147483647) / 2147483647;
  for (const nivaa of ['nybegynner', 'erfaren']) { const s = k.standardState(), sett = new Set(); s.nivaa = nivaa; for (let i = 0; i < 40; i++) { const q = k.overraskDesign(s, r); assert.equal(k.bygg(q).varsler.length, 0, q.navnFra); assert.equal(q.nivaa, nivaa); if (nivaa === 'nybegynner') assert.ok(!k.trengerErfaren(q)); sett.add(q.base.type); } assert.ok(sett.size >= 4, nivaa); }
});
test('passpoal: strimmelen er like lang som den skrå åpningen, og finnes bare på skrå lommer', () => {
  const s = k.lag(['nivaa', 'erfaren'], ['base.bredde', 150], ['details.utelomme.type', 'innerlomme'], ['details.utelomme.form', 'skraa'], ['details.utelomme.passpoal', true]), m = k.bygg(s), d = m.deler.find((q) => q.id === 'utelomme-passpoalsnor'), S = k.lommeHjorner(s, 'utelomme', k.lommeMaal(s, 'utelomme'));
  assert.ok(Math.abs(d.soem.w - Math.hypot(S[1][0] - S[0][0], S[1][1] - S[0][1])) < 0.01); assert.ok(Math.abs(d.soem.h - 3 * Math.PI) < 0.01); assert.match(k.syrekkefolge(s).join(' '), /rundt snoren/);
  s.details.utelomme.form = 'rett'; assert.ok(!k.bygg(s).deler.some((q) => /passpoalsnor/.test(q.id)));
});
