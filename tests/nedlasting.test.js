const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const TID = '20261228000000', slutt = (s) => Array.from(k.samletNedlasting(s, TID), (f) => f.slutt || f.navn);
const mal = (id) => { const s = k.standardState(); s.nivaa = 'erfaren'; return k.brukMal(s, id); };
const tekst = (f) => Buffer.from(f.innhold).toString('latin1');

test('printer og projektor gir én PDF, også med sashiko for hånd', () => {
  const s = k.lag(['details.sashiko.motiv', 'asanoha']);
  const uten = k.lag(), sider = (x) => (tekst(k.samletNedlasting(x, TID)[0]).match(/\/Type \/Page\b/g) || []).length;
  ['skriver', 'projektor'].forEach((ut) => { s.ui.utskrift = ut; assert.equal(slutt(s).length, 1, ut); });
  s.ui.utskrift = 'skriver';
  assert.ok(sider(s) > sider(uten), 'sashikoarket følger med');
  const med = sider(s); s.ui.medSashiko = false; assert.ok(sider(s) < med); s.ui.syveiledning = false; assert.ok(sider(s) < med - 1);
});

test('plotter og kutter gir SVG og én PDF med syveiledning og sashikoark', () => {
  ['plotter', 'kutter'].forEach((ut) => {
    const s = k.lag(['details.sashiko.motiv', 'asanoha']); s.ui.utskrift = ut;
    const l = slutt(s); assert.ok(l.some((n) => /\.svg$/.test(n)), ut); assert.equal(l.filter((n) => /\.pdf$/.test(n)).length, 1, ut);
    s.ui.syveiledning = false; s.ui.medSashiko = false; assert.ok(slutt(s).every((n) => /\.svg$/.test(n)), ut);
  });
});

test('broderifiler følger bare med når noe skal broderes og valget er på', () => {
  assert.ok(!slutt(k.lag()).some((n) => /^broderi\//.test(n)));
  const s = k.lag(['details.metode.dekor', 'broderi'], ['details.sashiko.motiv', 'asanoha']);
  assert.ok(slutt(s).some((n) => /^broderi\/.*\.dst$/i.test(n)), slutt(s).join());
  s.ui.medBroderi = false; assert.ok(!slutt(s).some((n) => /^broderi\//.test(n)));
});

test('halve deler: standard er hele, og alle maler tåler valget', () => {
  assert.equal(k.standardState().details.halve, false);
  let halve = 0;
  Object.keys(k.MALER).forEach((id) => {
    const s = mal(id), hele = k.bygg(s); s.details.halve = true;
    const m = k.bygg(s); assert.equal(m.deler.length, hele.deler.length, id);
    m.deler.forEach((d, i) => {
      if (k.halvGrunn(s, d)) return;
      halve++; const h = k.halvDel(s, d);
      assert.ok(Math.abs(h.b.w * 2 - hele.deler[i].b.w) < 0.6, id + ' ' + d.navn + ': ' + h.b.w + ' av ' + hele.deler[i].b.w);
      assert.ok(Math.abs(h.b.h - hele.deler[i].b.h) < 0.6, id + ' ' + d.navn);
    });
    ['skriver', 'kutter'].forEach((ut) => { s.ui.utskrift = ut; assert.ok(!/NaN|undefined/.test(k.genererSVGFraTegning(k.utskriftTegning(s), {})), id); });
  });
  assert.ok(halve > 50, String(halve));
});

test('halve deler forklares i syveiledningen', () => {
  const s = k.lag(), har = () => k.syveiledning(s).steg.some((x) => /Mot stoffbretten/.test(x));
  assert.equal(har(), false); s.details.halve = true; assert.equal(har(), true);
});

test('sashiko per del: samme på alt gir samme mønster som før, og hver del kan slås av', () => {
  const s = k.lag(['details.sashiko.motiv', 'asanoha'], ['details.sashiko.flate', 'alt']); s.nivaa = 'erfaren';
  const ant = () => k.bygg(s).deler.reduce((n, d) => n + d.sashiko.length, 0), alt = ant();
  s.details.sashiko.flate = 'valgte'; assert.equal(ant(), alt);
  s.details.sashiko.paa.klaff = 'nei'; const uten = ant(); assert.ok(uten > 0 && uten < alt);
  s.details.sashiko.paa.klaff = 'seigaiha'; assert.deepEqual(Array.from(k.sashikoMotiver(s)).sort(), ['asanoha', 'seigaiha']);
  k.sashikoPlasser(s).forEach((p) => { s.details.sashiko.paa[p] = 'nei'; }); assert.equal(ant(), 0);
});

test('en designfil uten de nye feltene åpnes med samme mønster', async () => {
  const s = k.lag(['details.sashiko.motiv', 'asanoha']), foer = k.genererSVGFraTegning(k.byggTegning(s, k.bygg(s).deler), {});
  const g = JSON.parse(JSON.stringify(s)); delete g.details.sashiko.paa; delete g.details.halve; delete g.details.maane; delete g.details.lomme.rom; delete g.ui.medSashiko;
  const ny = await k.lesKode('UPD1-j' + Buffer.from(JSON.stringify(Object.assign({ app: 'urtica-openpouchdesigner', schemaVersion: 1 }, g))).toString('base64url'));
  assert.equal(k.genererSVGFraTegning(k.byggTegning(ny, k.bygg(ny).deler), {}), foer);
});
