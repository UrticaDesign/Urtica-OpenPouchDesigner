const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const koder = Object.keys(k.SPRAAKNAVN).filter((x) => x !== 'nb');
const tell = (s, tegn) => s.split(tegn).length;

test('språk: like mange tall og ord i hver oversettelse, og bare tegn som PDF-en kan vise', () => {
  assert.deepEqual(koder.sort(), ['da', 'de', 'en', 'sv']);
  const antall = Object.keys(k.ORDLISTER.da).length;
  for (const kode of koder) {
    assert.equal(Object.keys(k.ORDLISTER[kode]).length, antall, kode);
    for (const [n, v] of Object.entries(k.ORDLISTER[kode])) {
      assert.ok(tell(n, '#') === tell(v, '#') && tell(n, '{}') === tell(v, '{}'), kode + ': ' + n);
      assert.match(v, /^[\x20-\x7e\xa0-\xff€‚„…‘’“”•–—™Žž]*$/, kode + ': ' + n);
    }
  }
});
test('språk: ingen norsk tekst står igjen i skjema, syveiledning, mønster og PDF', () => {
  let x = 12345; const r = () => (x = (x * 16807) % 2147483647) / 2147483647;
  for (const kode of koder) {
    k.settSpraak(kode);
    for (const n of Object.keys(k.MANGLER)) delete k.MANGLER[n];
    Object.values(k.LOEPFORKLARING).concat(Object.values(k.SETTNAVN)).forEach((v) => k.t(v));
    Object.values(k.HEMFORKLARING).forEach((v) => k.t(v));
    for (const f of k.FELT) { k.t(f.navn); if (f.hint) k.t(f.hint); if (f.valg) Object.values(f.valg).forEach((v) => k.t(v)); }
    for (let i = 0; i < 56; i++) {
      let s = k.standardState(); s.base.type = Object.keys(k.BASENAVN)[i % Object.keys(k.BASENAVN).length]; s.nivaa = 'erfaren'; s = k.tilfeldigDesign(s, r);
      k.settSti(s, 'details.fester.plass', ['ingen', 'hoyre', 'begge'][i % 3]); k.settSti(s, 'details.stropp.type', ['ingen', 'haandsoem', 'haandhekte', 'skulder', 'hank'][i % 5]);
      k.settSti(s, 'details.sashiko.motiv', Object.keys(k.SASHIKO)[i % Object.keys(k.SASHIKO).length]); k.settSti(s, 'details.metode.dekor', ['haand', 'maskin', 'broderi'][(i >> 2) % 3]);
      k.settSti(s, 'base.kome.bunn', ['firkant', 'kryss', 'rund', 'kiler', 'sirkel', 'brettet'][i % 6]); k.settSti(s, 'base.kome.topp', i % 4 < 2 ? 'loep' : 'hemper');
      k.settSti(s, 'base.snorepose.pynt', ['ingen', 'opp', 'ned', 'kanin', 'katt', 'bjoern'][(i >> 1) % 6]);
      k.settSti(s, 'base.snorepose.bunn', ['rund', 'spiss', 'sirkel', 'fold', 'stykke', 'fisk', 'skraa', 'firkant'][(i >> 2) % 8]); k.settSti(s, 'base.snorepose.sidepynt', ['ingen', 'fugl', 'vinger', 'hval', 'finner'][i % 5]); k.settSti(s, 'base.snorepose.kurv', i % 5 === 0); k.settSti(s, 'base.snorepose.ut', i % 3 ? 'foran' : 'side'); k.settSti(s, 'base.snorepose.snorer', 1 + i % 2); k.settSti(s, 'base.snorepose.ende', ['knute', 'perle', 'dusk', 'kule'][(i >> 2) % 4]);
      if (i % 3 === 0) { k.settSti(s, 'details.biter.type', 'antall'); k.settSti(s, 'details.biter.oppsett', i % 2 ? 'ruter' : 'forskjoevet'); k.settSti(s, 'details.biter.stoffer', 1 + i % 4); k.settSti(s, 'details.sashiko.skjoet', i % 2 === 0); }
      k.settSti(s, 'base.snorepose.oppheng', i % 3 === 1); k.settSti(s, 'details.motiv.applikasjon', i % 2 === 1); if (i % 7 === 2) { k.settSti(s, 'details.utelomme.type', 'innerlomme'); k.settSti(s, 'details.utelomme.form', 'skraa'); k.settSti(s, 'details.utelomme.passpoal', true); }
      k.settSti(s, 'details.hemmelig.type', ['ingen', 'bak', 'soem', 'klaff', 'klaffinn', 'bunn', 'glidelaas'][i % 7]); k.settSti(s, 'details.hemmelig.lukking', ['ingen', 'trykknapp', 'borrelaas'][i % 3]); k.t(k.hemRaad(s));
      s = k.rensState(s); s.designNavn = 'X';
      const m = k.bygg(s), g = k.byggTegning(s, m.deler, { papir: { w: 190, h: 277 }, kontrollrute: true });
      m.varsler.forEach((v) => k.t(v)); m.info.forEach((v) => k.t(v[0]));
      k.genererPDF(g, { flislagt: true, format: 'A4', oversiktskart: true, raad: k.utskriftRaad(s), sy: k.syveiledning(s) });
      for (const speil of [false, true]) k.genererPDF(k.sashikoTegning(s, { papir: k.arkFlate('A4'), format: 'A4', speil }), { flislagt: true, format: 'A4', sy: k.sashikoPlan(s, speil) });
    }
    /* alle malene, og alle lukkinger, løpeganger og ender på snoren */
    const d = (...e) => k.lag(['nivaa', 'erfaren'], ...e), start = d(), valg = (sti) => Object.keys(k.FELT.find((f) => f.sti === sti).valg);
    const ekstra = Object.keys(k.MALER).map((m) => k.brukMal(start, m)).concat(valg('details.lukning.type').map((v) => d(['details.lukning.type', v], ['details.lukning.antall', 2])),
      valg('base.snorepose.loep').map((v, i) => d(['base.type', 'snorepose'], ['base.snorepose.loep', v], ['base.snorepose.vindu', i % 2 === 0], ['base.snorepose.snorer', 1 + i % 2])), valg('base.snorepose.ende').map((v) => d(['base.type', 'snorepose'], ['base.snorepose.ende', v])),
      valg('base.kome.bunn').map((v) => d(['base.type', 'kome'], ['base.kome.bunn', v], ['base.bredde', 60], ['base.hoyde', 110])));
    /* glidelåsen: typer, plasseringer, føtter, drag og lengder */
    const L = (...e) => ekstra.push(d(['base.type', 'glidelaas'], ['base.bredde', 160], ...e)), fot = valg('details.laas.fot'), drag = valg('details.laas.drag'), merke = valg('details.laas.maskin'); let nr = 0;
    for (const plass of ['midt', 'kant', 'to', 'tre']) for (const type of valg('details.laas.type')) for (const ender of [false, true]) {
      nr++; L(['base.glidelaas.plass', plass], ['details.laas.type', type], ['base.glidelaas.endestykker', ender], ['details.laas.endeform', nr % 4 < 2 ? 'brett' : 'sydd'], ['details.laas.fot', fot[nr % fot.length]], ['details.laas.drag', drag[nr % drag.length]], ['details.laas.maskin', merke[nr % merke.length]]);
      L(['base.glidelaas.plass', plass], ['details.laas.type', type], ['base.glidelaas.endestykker', ender], ['base.glidelaas.ettStykke', false], ['details.laas.fot', fot[(nr + 2) % fot.length]], ['details.laas.egen', true], ['details.laas.egenLengde', [80, 120, 180, 300][nr % 4]], ['details.metode.sammen', nr % 3 ? 'maskin' : 'haand'], ['enhet', nr % 2 ? 'cm' : 'mm']);
    }
    for (const f of fot) for (const m of merke) for (const type of ['spiral', 'usynlig']) L(['details.laas.fot', f], ['details.laas.maskin', m], ['details.laas.type', type], ['base.glidelaas.plass', f === 'standard' ? 'to' : 'midt']);
    for (const enhet of ['cm', 'mm']) for (const type of ['spiral', 'metall']) { L(['enhet', enhet], ['details.laas.type', type], ['details.laas.nr', '8']); L(['enhet', enhet], ['details.laas.meter', true], ['details.laas.type', type], ['base.glidelaas.endestykker', true]); L(['enhet', enhet], ['details.laas.type', type], ['details.laas.egen', true], ['details.laas.egenLengde', 60], ['base.glidelaas.plass', 'to']); }
    for (const type of ['spiral', 'metall']) for (const f of fot) ekstra.push(d(['base.type', 'boks'], ['details.laas.type', type], ['details.laas.fot', f]));
    /* små modeller: ytterpunktene og alle valg, så også varslene er med */
    for (const f of k.FELT.filter((f) => /^base\.smaa\.\w+\./.test(f.sti))) for (const v of f.type === 'valg' ? Object.keys(f.valg) : f.type === 'ja' ? [true, false] : [f.min, f.maks]) ekstra.push(d(['base.type', 'smaa'], ['base.smaa.slag', f.sti.split('.')[2]], [f.sti, v]));
    ekstra.push(d(['details.blonde.paa', true]));
    /* broderirammen med glidelås */
    const ithl = [[], [['details.for.paa', false], ['details.laas.meter', true]], [['details.fester.plass', 'begge'], ['details.fester.ring', 'dring'], ['details.merke.side', 'hoyre']], [['details.metode.dekor', 'broderi'], ['details.sashiko.motiv', 'kikko'], ['details.bro.farger', true], ['details.bro.hakk', true]], [['base.bredde', 400]], [['details.hemmelig.type', 'soem']], [['details.ith.stropp', false], ['details.fester.plass', 'hoyre'], ['details.stropp.type', 'haandsoem']]].map((e) => d(['base.type', 'glidelaas'], ['details.ith.paa', true], ...e));
    ekstra.push(...ithl);
    for (const s of ithl) { k.broderiFiler(s, '20261227120000'); k.FELT.forEach((f) => { if (f.varsel && (!f.vis || f.vis(s))) k.t(f.varsel(s)); }); for (const r of k.bygg(s).rammer) { k.t(r.del.navn); k.broderiSteg(s, r).stopp.forEach((q) => { k.t(q.tekst); q.legg.forEach((l) => k.t(l.navn)); }); } }
    for (const s of ekstra) {
      for (const f of k.FELT) if (f.varsel && f.gr === 'laas' && (!f.vis || f.vis(s))) k.t(f.varsel(s));
      s.designNavn = 'X'; const m = k.bygg(s); m.varsler.forEach((v) => k.t(v)); m.info.forEach((v) => k.t(v[0]));
      k.genererPDF(k.byggTegning(s, m.deler, { papir: { w: 190, h: 277 }, kontrollrute: true }), { flislagt: true, format: 'A4', sy: k.syveiledning(s) });
    }
    /* valg det ikke er plass til, og hemmelig lomme i siden, i begge enheter */
    const smaa = ['cm', 'mm'].flatMap((enhet) => [[['base.bredde', 80], ['base.hoyde', 60], ['base.dybde', 30], ['base.klaff.hoyde', 40]], [['base.dybde', 25], ['base.klaff.vinger', 'paasatt'], ['details.sidelomme.paa', true], ['details.hemmelig.type', 'side']],
      [['base.dybde', 45], ['base.klaff.vinger', 'paasatt'], ['details.hemmelig.type', 'side'], ['details.hemmelig.lukking', 'trykknapp']], [['base.dybde', 60], ['details.hemmelig.type', 'side'], ['details.hemmelig.lukking', 'borrelaas']],
      [['base.klaff.hoyde', 40], ['details.hemmelig.type', 'klaffinn']], [['base.dybde', 20], ['details.hemmelig.type', 'bunn']], [['base.type', 'snorepose'], ['base.bredde', 90], ['base.hoyde', 90]], [['base.type', 'glidelaas'], ['base.bredde', 110], ['base.hoyde', 70]]].map((l) => d(['enhet', enhet], ...l)));
    for (const s of smaa) {
      const m = k.bygg(s); m.varsler.forEach((v) => k.t(v)); m.deler.forEach((q) => { k.t(q.navn); q.symboler.forEach((x) => x.tekst && k.t(x.tekst)); }); k.syrekkefolge(s).forEach((x) => k.t(x)); k.t(k.hemRaad(s));
      for (const f of k.FELT) if ((f.valg || f.liten) && /^(base|details)\./.test(f.sti) && f.sti !== 'details.motiv.type' && (!f.vis || f.vis(s))) { const j = k.plassSjekk(s, f); while (!j.steg()); Object.values(j.svar).forEach((v) => k.t(v)); }
    }
    for (const x of ['Høyden på motivet er satt til 3,5 cm, så det får plass.', 'Høyden på motivet er satt til 35 mm, så det får plass.', 'Lommen er gjort mindre, så den får plass.', 'Ikke stor nok', 'grå valg', 'Behold den mindre avrundingen']) k.t(x);
    /* deler som er større enn arket til penplotter og vinylkutter */
    for (const ut of ['plotter', 'kutter']) { const s = d(['ui.utskrift', ut]); k.flett(s.base, k.MALER.veske.base); k.limRaad(s).split(/(?<=[.:]) /).forEach((x) => k.t(x)); k.byggTegning(s, k.bygg(s).deler, { papir: k.arkFlate(k.valgtArk(s)) }); }
    for (const x of ['begge arkene', 'Større enn arket, og derfor delt i biter:', 'Er et valg grått, står det hva som må endres.', 'En del deles bare når den er større enn arket.', 'Du fortsetter der du var.', 'Et nytt design starter du under Mine design.']) k.t(x);
    /* halve deler, sashiko per del, Måneposen og samlet nedlasting */
    const nye = ['cm', 'mm'].flatMap((enhet) => [[0, 2], [3, 0], [8, 6]].flatMap(([bind, tampong], i) => { const s = k.brukMal(d(['enhet', enhet]), 'maanepose'); Object.assign(s.details.maane, { bind, tampong }); k.settMaane(s); k.settMaanePynt(s, ['maane', 'draape', 'stjerne'][i]); const l = JSON.parse(JSON.stringify(s)); l.base.bredde -= 10; return [s, l]; }));
    nye.push(d(['details.halve', true]), d(['details.halve', true], ['details.sashiko.motiv', 'asanoha'], ['details.metode.dekor', 'maskin']), d(['details.halve', true], ['details.biter.type', 'rutenett']));
    for (const m of Object.keys(k.SASHIKOPAA).filter((v) => v !== 'samme' && v !== 'nei')) nye.push(d(['details.sashiko.motiv', 'asanoha'], ['details.sashiko.flate', 'valgte'], ['details.sashiko.paa.klaff', m]));
    for (const s of nye) { k.syrekkefolge(s).forEach((x) => k.t(x)); if (k.harSashiko(s)) k.sashikoPlan(s, false).steg.forEach((x) => k.t(x)); k.t(k.halvRaad(s)); if (s.details.maane.paa) k.t(k.maaneRaad(s)); k.stoffliste(s, k.bygg(s)).forEach((r) => { k.t(r.del); k.t(r.stoff); }); }
    for (const ut of ['skriver', 'projektor', 'plotter', 'kutter']) k.samletNedlasting(d(['ui.utskrift', ut], ['details.halve', true], ['details.sashiko.motiv', 'asanoha']), '20261228000000');
    /* handleliste, varianter og avdelinger */
    for (const v of Object.keys(k.LUKKENAVN)) k.handleliste(d(['details.lukning.type', v]), true);
    k.handleliste(d(['details.sashiko.motiv', 'asanoha'], ['details.metode.dekor', 'broderi']));
    Object.values(k.VARIANTER).forEach((v) => { k.t(v.navn); v.l.forEach((g) => k.t(g[0])); }); k.AVDELINGER.forEach((a) => k.t(a.navn));
    const mangler = Object.keys(k.MANGLER);
    k.settSpraak('nb');
    assert.deepEqual(mangler, [], kode);
  }
});
test('versjon: øker én gang etter nedlasting når mønsteret endres, og står i filnavn, mønster og syveiledning', () => {
  const s = k.standardState(); s.designNavn = 'Brilleetui på tur, ø';
  assert.equal(k.filstamme(s, 32), 'brilleetui-pa-tur-o-v1');
  k.sjekkVersjon(s, '2026-12-27'); k.merkVersjon(s); k.sjekkVersjon(s, '2026-12-28'); assert.equal(s.versjon.dato, '2026-12-27'); s.enhet = 'mm'; s.ui.rutenett = false; k.sjekkVersjon(s, '2026-12-28');
  assert.equal(s.versjon.nr, 1);
  s.base.bredde = 150; k.sjekkVersjon(s, '2026-12-28'); s.base.bredde = 160; k.sjekkVersjon(s, '2026-12-28');
  assert.equal(s.versjon.nr, 2);
  assert.equal(k.lesDesignfil(JSON.stringify(s)).versjon.nr, 2);
  assert.ok(k.syveiledning(s).tittel.includes('Brilleetui på tur, ø v2 · 28.12.2026'));
  assert.ok(k.byggTegning(s, k.bygg(s).deler, { papir: null }).tekster.some((x) => x.str.includes('ø v2 ·')));
  s.versjon.auto = false; k.merkVersjon(s); s.base.bredde = 170; k.sjekkVersjon(s, '2026-12-28');
  assert.equal(s.versjon.nr, 2);
  k.settSti(s, 'details.sashiko.motiv', 'kikko'); s.details.metode.dekor = 'broderi';
  for (const f of k.broderiFiler(s, '20261227120000')) assert.match(f.navn, /^(brilleet-v2-2026-12-28-\d\d-[a-z-]+\.dst|LES-MEG\.txt)$/);
});
