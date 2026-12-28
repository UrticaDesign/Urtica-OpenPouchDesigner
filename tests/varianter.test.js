const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const erfaren = () => { const s = k.standardState(); s.nivaa = 'erfaren'; return s; };

test('varianter står under hovedmodellen sin, og ikke i listen over modeller', () => {
  const s = erfaren(), liste = k.AVDELINGER.flatMap((a) => a.l).map((m) => m.mal);
  Object.keys(k.VARIANTER).forEach((type) => {
    assert.equal(k.hovedmodell(k.modellDesign(s, { type })), type);
    k.VARIANTER[type].l.forEach((g) => g[1].forEach((id) => {
      assert.ok(k.MALER[id], id); assert.ok(!liste.includes(id), id); assert.equal(k.hovedmodell(k.brukMal(s, id)), type, id);
    }));
  });
  assert.equal(liste.includes('hussif'), false); assert.equal(k.RULLTIL.hussif, 'Sysaker (hussif)');
  ['konvolutt', 'boks'].forEach((type) => assert.equal(k.hovedmodell(k.modellDesign(s, { type })), ''));
});

test('Nybegynner får ingen varianter som hører til Erfaren', () => {
  const s = k.standardState();
  Object.keys(k.VARIANTER).forEach((type) => k.varianter(s, type).forEach((g) => g.l.forEach((id) => assert.ok(!k.trengerErfaren(k.brukMal(s, id)), id))));
});

test('handlelisten har stoff, lukking og tråd, men ikke mål som bare beskriver lommeboken', () => {
  const l = [...k.handleliste(k.standardState())];
  ['Ytterstoff', 'Fôr', 'Trykknapp: 1 stk', 'Sytråd'].forEach((x) => assert.ok(l.some((y) => y.startsWith(x)), x + ' mangler i ' + l));
  Object.keys(k.MALER).forEach((id) => { const h = [...k.handleliste(k.brukMal(erfaren(), id))]; assert.ok(!h.some((x) => /^(Ferdig|Utbrettet|Åpen|Bredde)|undefined|NaN/.test(x)), id + h); assert.equal(new Set(h).size, h.length, id); });
  assert.ok(k.handleliste(k.modellDesign(erfaren(), { type: 'glidelaas' })).some((x) => /^Glidelås/.test(x)));
});

test('stoffstykket er stort nok til alle delene', () => {
  Object.keys(k.MALER).forEach((id) => {
    const s = k.brukMal(erfaren(), id), g = {}; k.stoffliste(s, k.bygg(s)).forEach((r) => { (g[r.stoff] = g[r.stoff] || []).push(r); });
    Object.values(g).forEach((l) => { const [B, L] = k.stoffstykke(l); assert.ok(l.every((r) => r.maal[0] <= B && r.maal[1] <= L), id); assert.ok(B * L >= l.reduce((n, r) => n + r.antall * r.maal[0] * r.maal[1], 0), id); });
  });
});

test('nedlastingen har én syveiledning, og syplanen gjentar ikke setninger fra den', () => {
  const s = k.lag(['details.sashiko.motiv', 'asanoha']), p = k.nedlastPlan(s), sy = p.pdf[1].sy, del = (l) => [...l].flatMap((x) => x.split(/(?<=[.:]) /));
  assert.equal(p.pdf[1].mer[0][1].sy, null); assert.ok(sy.plan.steg.length > 0);
  const har = new Set(del(sy.steg)); assert.deepEqual(del(sy.plan.steg).filter((x) => har.has(x)), []);
});

test('stingene er svake på mønsteret bare når sashikoarket følger med', () => {
  const s = k.lag(['details.sashiko.motiv', 'asanoha']), farge = () => k.utskriftTegning(s).lagOppsett['layer-sashiko'].farge, svak = farge();
  s.ui.medSashiko = false; assert.notEqual(farge(), svak);
});

test('syveiledningen har kartet øverst, og alle sidene har riktig nummer', () => {
  ['liten', 'veske', 'stykkepose'].forEach((id) => {
    const s = k.brukMal(erfaren(), id), p = k.nedlastPlan(s).pdf, sider = k.pdfSider(p[0], p[1]);
    assert.match(sider[0].ops, /Slik ligger delene p/); assert.equal(sider.filter((x) => x.oversikt).length, 0);
    sider.forEach((x, i) => assert.ok(x.ops.includes('(Side ' + (i + 1) + ' av ' + sider.length + ')'), id + ' side ' + (i + 1)));
  });
});
