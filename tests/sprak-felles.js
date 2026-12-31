const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');

/* Går gjennom skjema, syveiledning, mønster og PDF på ett språk. Hvert språk har sin egen testfil, så de kjøres samtidig. */
module.exports = (kode) => test('språk: ingen norsk tekst står igjen i skjema, syveiledning, mønster og PDF (' + kode + ')', () => {
  let x = 12345; const r = () => (x = (x * 16807) % 2147483647) / 2147483647;
  {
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
    for (const f of k.FELT.filter((f) => /^base\.smaa\.\w+\./.test(f.sti))) for (const v of f.valg ? Object.keys(f.valg) : f.type === 'ja' ? [true, false] : [f.min, f.maks]) ekstra.push(d(['base.type', 'smaa'], ['base.smaa.slag', f.sti.split('.')[2]], [f.sti, v]));
    ekstra.push(d(['details.blonde.paa', true]));
    /* plass til pynt, på alle flater og med alt den kan være til, også der den ikke får plass */
    for (const p of ['plass', 'plass2']) { const f = (n) => 'details.' + p + '.' + n; for (const til of valg(f('til'))) ekstra.push(d([f('til'), til]), d([f('til'), til], [f('side'), 200])); for (const flate of valg(f('flate'))) for (const t of ['klaff', 'boks', 'kome', 'kort']) ekstra.push(d(['base.type', t], [f('til'), 'merke'], [f('flate'), flate], [f('form'), 'rund'])); }
    ekstra.push(d(['base.type', 'smaa'], ['base.smaa.slag', 'origami'], ['details.plass.til', 'htv']));
    /* lukkinger på kryssende klaffer, rund, skrin, nålebok, bokomslag, kort og rulleetui, også flyttet for langt */
    for (const [sti, ...e] of [['base.kryss.lukking', ['base.type', 'kryss']], ['base.rund.lukking', ['base.type', 'rund']], ['base.rund.lukking', ['base.type', 'rund'], ['base.kant.type', 'baand']], ['base.skrin.lukking', ['base.type', 'skrin']], ['base.kort.lukk', ['base.type', 'kort']], ['base.omslag.nlukk', ['base.type', 'omslag'], ['base.omslag.slag', 'naalebok']], ['base.omslag.blukk', ['base.type', 'omslag'], ['base.omslag.slag', 'bok']]])
      for (const v of valg(sti)) for (const x of [[], ['details.lukning.inn', 60], ['details.lukning.side', 150]]) ekstra.push(d(...e, [sti, v], ...(x.length ? [x] : [])));
    ekstra.push(d(['base.type', 'rull'], ['details.lukning.side', 150]));
    /* mål som formen ikke tåler */
    for (const enhet of ['cm', 'mm']) { ekstra.push(d(['enhet', enhet], ['base.type', 'smaa'], ['base.smaa.slag', 'figur'], ['base.smaa.figur.form', 'hjerte'], ['base.smaa.figur.bredde', 260], ['base.smaa.figur.hoyde', 90])); ekstra.push(d(['enhet', enhet], ['base.type', 'boeyle'], ['base.bredde', 60])); }
    ekstra.push(d(['base.type', 'snorepose'], ['base.snorepose.bunn', 'sitron'], ['base.bredde', 45]));
    /* komebukuro i alle former, i to deler og i ett stykke */
    for (const form of Object.keys(k.GEOFORM)) for (const [bunn, topp] of [['firkant', 'hemper'], ['kryss', 'loep']]) ekstra.push(d(['base.type', 'kome'], ['base.kome.form', form], ['base.kome.bunn', bunn], ['base.kome.topp', topp], ['base.kome.runding', form === 'femkant' ? 50 : 0], ['base.bredde', form === 'tolvkant' ? 60 : 150]));
    /* skålen klemt sammen med hver lukking, i hjørner og rundt en sirkel, og lukkinger som er flyttet for langt */
    for (const lukk of valg('base.smaa.skaal.lukk')) for (const form of ['rektangel', 'femkant', 'sirkel']) ekstra.push(d(['base.type', 'smaa'], ['base.smaa.slag', 'skaal'], ['base.smaa.skaal.form', form], ['base.smaa.skaal.lukk', lukk]));
    for (const [a, v] of [['radius', 120], ['kant', 20], ['flytt', 60]]) ekstra.push(d(['base.type', 'smaa'], ['base.smaa.slag', 'skaal'], ['base.smaa.skaal.form', 'tolvkant'], ['base.smaa.skaal.' + a, v], ['details.lukning.inn', a === 'kant' ? 40 : 0]));
    for (const t of ['klaff', 'konvolutt', 'smaa']) for (const [a, v] of [['inn', 60], ['side', 150], ['side', -150], ['spenn', 150]]) for (const lukk of ['trykknapp', 'knapp', 'stoffhempe']) ekstra.push(d(['base.type', t], ['base.smaa.slag', 'permetui'], ['base.smaa.permetui.lukk', lukk], ['details.lukning.type', lukk], ['details.lukning.antall', 3], ['details.lukning.' + a, v]));
    /* ansikter: hver form på øyne, munn og ører, ullfilt i stedet for isoli, og øyne og munn der de ikke får plass */
    const fig = (...e) => ekstra.push(d(['base.type', 'smaa'], ['base.smaa.slag', 'figur'], ...e)), A = 'base.smaa.figur.ansikt.';
    for (const form of Object.keys(k.FIGURFORM)) fig(['base.smaa.figur.form', form]);
    for (const geo of Object.keys(k.GEOFORM)) fig(['base.smaa.figur.form', 'geo'], ['base.smaa.figur.geo', geo], ['base.smaa.figur.runding', 60]);
    for (const [hva, valg] of [['v', k.OYEFORM], ['h', k.OYEFORM], ['munn', k.MUNNFORM], ['ore', k.OREFORM]]) for (const f of Object.keys(valg)) for (const filt of /oval|snute|smil/.test(f) ? ['isoli', 'ullfilt'] : ['isoli']) fig(['base.smaa.figur.form', 'monster'], [A + 'egen', true], [A + hva + '.form', f], ['details.filt', filt]);
    fig(['base.smaa.figur.form', 'monster'], [A + 'egen', true], [A + 'v.stoerrelse', 60], [A + 'munn.hoyde', 90]);
    for (const m of ['naalebok']) { const s = k.brukMal(start, m); s.details.filt = 'ullfilt'; ekstra.push(s); }
    k.STRYKHJELP.forEach((x) => k.t(x));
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
    /* tabellen med målene og punktene å dra i */
    k.MAALGRUPPER.forEach((g) => k.t(g[1]));
    for (const e of [['base.type', 'klaff'], ['base.type', 'kome'], ['base.type', 'snorepose']]) k.grepPunkter(d(e)).forEach((g) => k.t(g.navn));
    for (const slag of ['figur', 'skaal']) k.grepPunkter(d(['base.type', 'smaa'], ['base.smaa.slag', slag])).forEach((g) => k.t(g.navn));
    for (const x of ['Dra for å endre målet', 'Appen regner ut', 'Endre målene her eller i verktøyboksene. Mønsteret og 3D-modellen følger med.', 'Du kan også dra i de grønne punktene på mønsteret.']) k.t(x);
    /* bukseglidelås: passer, for kort og forlenget */
    for (const tenner of ['metall', 'spiral']) for (const [L, ende] of [[600, false], [600, true], [120, false], [120, true]]) { const s = d(['base.type', 'glidelaas'], ['details.laas.type', 'bukse'], ['details.laas.tenner', tenner], ['details.laas.egenLengde', L], ['base.glidelaas.endestykker', ende]); k.syrekkefolge(s).forEach((x) => k.t(x)); k.t(k.laasRaad(s)); k.t(k.laasRegning(s)); k.bygg(s).info.forEach((v) => k.t(v[0])); }
    k.t(k.LAASFORKLARING.bukse); Object.values(k.ENDEFORKLARING).forEach((x) => k.t(x)); k.FELT.forEach((f) => f.forklar && k.t(f.forklar));
    for (const form of Object.keys(k.ENDEFORM)) { const s = d(['base.type', 'glidelaas'], ['details.laas.type', 'bukse'], ['details.laas.egenLengde', 90], ['base.glidelaas.endestykker', true], ['details.laas.endeform', form]); k.syrekkefolge(s).forEach((x) => k.t(x)); k.bygg(s).info.forEach((v) => k.t(v[0])); }
    for (const enhet of ['cm', 'mm']) for (const [b, tann] of [[18, 3], [14, 10]]) k.t(k.laasSmalTekst(d(['enhet', enhet], ['base.type', 'glidelaas'], ['details.laas.type', 'bukse'], ['details.laas.baandbredde', b], ['details.laas.tannbredde', tann])));
    const mangler = Object.keys(k.MANGLER);
    k.settSpraak('nb');
    assert.deepEqual(mangler, [], kode);
  }
});
