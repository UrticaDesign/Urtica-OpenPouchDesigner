const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const T = '20261227130000';
const bro = (...e) => k.lag(['details.sashiko.motiv', 'asanoha'], ['details.metode.dekor', 'broderi'], ['details.motiv.type', 'nesle'], ['details.metode.motiv', 'broderi'], ['details.motiv.stoerrelse', 30], ['ui.broderiFormat', 'begge'], ...e);
/* egne lesere: gir alle nålestikk i tideler av en millimeter, y nedover */
function lesDST(b) {
  const v = [[2, 2, 3, 81], [1, 2, 3, 27], [0, 2, 3, 9], [1, 0, 1, 3], [0, 0, 1, 1]], w = [[2, 5, 4, 81], [1, 5, 4, 27], [0, 5, 4, 9], [1, 7, 6, 3], [0, 7, 6, 1]];
  const sum = (o, l) => l.reduce((s, [n, p, m, g]) => s + ((b[o + n] >> p) & 1) * g - ((b[o + n] >> m) & 1) * g, 0);
  let x = 0, y = 0, farger = 0, slutt = false; const ut = [];
  for (let o = 512; o < b.length; o += 3) {
    if (b[o + 2] === 0xF3) { slutt = true; break; }
    if (b[o + 2] === 0xC3) { farger++; continue; }
    x += sum(o, v); y -= sum(o, w); if (!(b[o + 2] & 0x80)) ut.push([x, y]);
  }
  return { ut, farger, slutt, x, y };
}
function lesJEF(b) {
  const i32 = (o) => b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24, s8 = (v) => (v > 127 ? v - 256 : v);
  let x = 0, y = 0, farger = 0, slutt = false; const ut = [];
  for (let o = i32(0); o < b.length; o += 2) {
    if (b[o] !== 0x80) { x += s8(b[o]); y -= s8(b[o + 1]); ut.push([x, y]); continue; }
    if (b[o + 1] === 0x10) { slutt = true; break; }
    if (b[o + 1] === 1) farger++;
    o += 2; x += s8(b[o]); y -= s8(b[o + 1]);
  }
  return { ut, farger, slutt, x, y, traader: i32(24), ramme: i32(32) };
}
const avstand = (p, l) => Math.min(...l.slice(1).map((b, i) => {
  const a = l[i], x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1)));
  return Math.hypot(p[0] - a[0] - t * x, p[1] - a[1] - t * y);
}));
const json = (x) => JSON.stringify(x);

test('broderi: DST og JEF har de samme stingene, slutter i midten av rammen og holder seg innenfor den', () => {
  for (const [ramme, [w, h]] of Object.entries(k.RAMMER)) {
    const f = k.broderiFiler(bro(['details.metode.broderamme', ramme]), T);
    f.filter((x) => /dst$/.test(x.navn)).forEach((d) => {
      const a = lesDST(d.innhold), b = lesJEF(f.find((x) => x.navn === d.navn.replace('dst', 'jef')).innhold);
      assert.equal(json(a.ut), json(b.ut)); assert.ok(a.slutt && b.slutt); assert.deepEqual([a.x, a.y, b.x, b.y], [0, 0, 0, 0]);
      assert.equal(b.traader, a.farger + 1); assert.equal(b.farger, a.farger);
      assert.ok(a.ut.every(([x, y]) => Math.abs(x) <= w * 5 + 1 && Math.abs(y) <= h * 5 + 1), d.navn + ' ' + ramme);
    });
  }
});
test('broderi: stingene ligger på linjene i mønsteret, også når rammen er dreid', () => {
  let snudd = 0;
  for (const ramme of Object.keys(k.RAMMER)) {
    const s = bro(['base.bredde', 190], ['details.metode.broderamme', ramme]);
    k.bygg(s).rammer.forEach((r) => {
      if (r.snudd) snudd++;
      const linjer = r.lag.flatMap((l) => l.linjer), d = lesDST(k.lagDST(k.broderiOrdre(s, r), 'x'));
      d.ut.filter((_, i) => i % 7 === 0).forEach(([x, y]) => {
        const v = r.snudd ? [-y / 10, x / 10] : [x / 10, y / 10], p = [r.p[0] + v[0], r.p[1] + v[1]];
        assert.ok(Math.min(...linjer.map((l) => avstand(p, l))) < 0.6); /* redwork flytter ender inntil 0,5 mm til samme node */
      });
    });
  }
  assert.ok(snudd > 0);
});
test('broderi: alt på mønsteret kommer med, og ingen sting er for lange', () => {
  const s = bro(), m = k.bygg(s), sum = (l) => l.reduce((n, q) => n + k.linjeLengde(q), 0);
  const plan = m.rammer.flatMap((r) => r.lag).flatMap((l) => l.linjer), del = m.deler.filter((d) => d.ytter);
  const a = sum(plan), b = del.reduce((n, d) => n + sum(d.sashiko) + sum(d.motiv), 0);
  assert.ok(Math.abs(a / b - 1) < 0.01, `${a} mot ${b}`);
  m.rammer.forEach((r) => k.broderiOrdre(s, r).forEach((o) => { if (o[0] === 'sting') assert.ok(Math.hypot(o[1], o[2]) <= 31, 'sting ' + o); }));
});
test('broderi: ingen filer uten broderimaskin, og syveiledningen sier når du klipper', () => {
  assert.equal(k.bygg(k.lag(['details.sashiko.motiv', 'asanoha'])).rammer, undefined);
  const steg = k.syrekkefolge(bro()).join('\n');
  assert.match(steg, /Vent med å klippe ut.*\n.*broderirammen.*\nKlipp delene/);
});
test('broderi: ZIP-en har riktig hode og innhold', () => {
  const f = k.broderiFiler(bro(['ui.broderiFormat', 'dst']), T), z = Buffer.from(k.lagZip(f));
  assert.equal(z.readUInt32LE(0), 0x04034b50); assert.equal(z.readUInt16LE(z.length - 12), f.length);
  assert.ok(f.every((x) => /\.(dst|txt)$/.test(x.navn))); assert.ok(z.includes(Buffer.from(f[0].innhold)));
});
const innst = (n, o) => Object.entries(o).map(([a, v]) => ['details.brosting.' + n + '.' + a, v]);
test('sting: beanstitch gir 3, 5 og 7 lag tråd, og gjentakelser går fram og tilbake', () => {
  const l = [[[0, 0], [20, 0]]], v = (o) => ({ type: 'loep', lengde: 2.5, toleranse: 0.2, bean: 1, gjenta: 1, ...o });
  const lengde = (o) => k.linjeLengde(k.broderiLoep(l, v(o), [0, 0])[0]);
  [[{}, 20], [{ type: 'bean' }, 60], [{ type: 'bean', bean: 2 }, 100], [{ type: 'bean', bean: 3 }, 140], [{ gjenta: 2 }, 40], [{ gjenta: 3 }, 60]].forEach(([o, ventet]) => assert.ok(Math.abs(lengde(o) - ventet) < 0.01, json(o)));
  assert.deepEqual([...k.broderiLoep(l, v({ gjenta: 2 }), [0, 0])[0].slice(-1)[0]], [0, 0]);
  assert.equal(k.broderiLoep(l, v({ lengde: 4 }), [0, 0])[0].length, 6);
});
test('sting: redwork syr hver linje nøyaktig to ganger i ett løp, og slutter der den startet', () => {
  /* et rutenett der linjene bare krysser hverandre */
  const l = [0, 10, 20].flatMap((a) => [[[a, 0], [a, 20]], [[0, a], [20, a]]]), v = { type: 'redwork', lengde: 2.5, toleranse: 0.2, bean: 0, gjenta: 1 };
  const g = k.redworkGraf(l); assert.equal(g.noder.length, 9); assert.equal(g.kanter.length, 12);
  const r = k.broderiLoep(l, v, [0, 0]); assert.equal(r.length, 1);
  assert.ok(Math.abs(k.linjeLengde(r[0]) - 240) < 0.01); assert.ok(k.lengde(r[0][0], r[0][r[0].length - 1]) < 1e-9);
  assert.ok(Math.abs(k.linjeLengde(k.broderiLoep(l, { ...v, bean: 1 }, [0, 0])[0]) - 480) < 0.01);
});
test('sting: redwork dekker hele sashikomønsteret, med langt færre trådklipp', () => {
  for (const motiv of ['asanoha', 'seigaiha', 'shippo', 'kikko']) {
    const lag = (type) => bro(['details.sashiko.motiv', motiv], ...innst('sashiko', { type })), s = lag('redwork'), r = k.bygg(s).rammer[0];
    const kanter = k.redworkGraf(r.lag[0].linjer).kanter;
    r.lag[0].linjer.map((l) => l.filter((p, i) => !i || k.lengde(p, l[i - 1]) > 1e-6)).forEach((l) => { for (let d = 0, T = k.linjeLengde(l); d < T; d += 1.5) { const p = k.linjeBit(l, d, d + 0.01)[0]; assert.ok(kanter.some((e) => avstand(p, e.p) < 0.55), `${motiv} mangler ${p}`); } });
    const klipp = (x) => k.broderiBilde(x, k.bygg(x).rammer[0]).klipp;
    assert.ok(klipp(s) <= klipp(lag('loep')), motiv);
  }
});
test('sting: ingen ugyldige tall i noen fil, for alle motiver og stingtyper', () => {
  for (const motiv of ['asanoha', 'seigaiha', 'shippo', 'kikko']) for (const type of ['loep', 'bean', 'redwork']) {
    const s = bro(['details.sashiko.motiv', motiv], ['details.pynt.type', 'boelge'], ['details.metode.pynt', 'broderi'], ...innst('sashiko', { type }), ...innst('pynt', { type }), ...innst('motiv', { type }));
    k.bygg(s).rammer.forEach((r) => k.broderiOrdre(s, r).forEach((o) => assert.ok(Number.isInteger(o[1]) && Number.isInteger(o[2]) && Math.abs(o[1]) <= 121 && Math.abs(o[2]) <= 121, `${motiv} ${type} ${o}`)));
  }
});
test('sting: innstillingene lagres og leses med designet', () => {
  const s = bro(...innst('motiv', { type: 'bean', bean: 2, lengde: 3.4 })), t = k.rensState(JSON.parse(JSON.stringify(s)));
  assert.equal(json(t.details.brosting), json(s.details.brosting));
});

test('ramme: MC550E er standard, og den minste rammen med færrest flyttinger velges', () => {
  const s = bro(), m = k.bygg(s);
  assert.equal(s.details.metode.rammemerke, 'janome'); assert.equal(s.ui.broderiFormat === 'begge' && k.standardState().ui.broderiFormat, 'dst');
  assert.deepEqual([...m.ramme], [200, 360]); assert.equal(m.rammer.length, 1);
  const liten = k.bygg(k.lag(['details.motiv.type', 'nesle'], ['details.metode.motiv', 'broderi'], ['details.motiv.stoerrelse', 30]));
  assert.deepEqual([...liten.ramme], [140, 140]);
  assert.deepEqual([...k.bygg(bro(['details.metode.rammemerke', 'egen'], ['details.metode.rammeB', 120], ['details.metode.rammeH', 150])).ramme], [120, 150]);
});
test('brytere: hver av dem endrer filen, og alt kan slås av', () => {
  const les = (...e) => { const f = k.broderiFiler(bro(['ui.broderiFormat', 'dst'], ...e), T); return { f, d: lesDST(f[0].innhold) }; }, std = les();
  assert.equal(std.d.farger, 0); assert.ok(les(['details.bro.farger', true]).d.farger > 0);
  assert.ok(les(['details.bro.fest', false]).d.ut.length < std.d.ut.length);
  assert.ok(les(['details.bro.klipp', false]).f[0].innhold.length < std.f[0].innhold.length);
  const uten = k.lag(['details.bro.hakk', true]), m = k.bygg(uten), d = m.deler[0];
  assert.equal(m.rammer.length, 1); assert.equal(m.rammer[0].lag[0].type, 'merker');
  assert.ok(d.hakk.every((h) => m.rammer[0].lag[0].linjer.some((l) => json(l) === json(h))));
  assert.equal(k.bygg(k.lag(['details.bro.klippelinje', true])).rammer[0].lag[0].type, 'klippelinje');
  assert.equal(k.bygg(k.standardState()).rammer, undefined);
});
test('passmerker: ligger på samme sted på stoffet i begge filene, og innenfor rammen', () => {
  const s = bro(['details.metode.broderamme', 'jSQ14'], ['details.bro.pass', true]), r = k.bygg(s).rammer.filter((x) => x.lag[0].type === 'pass');
  assert.ok(r.length > 1);
  const kryss = r.map((x) => x.lag[0].linjer.filter((_, i) => i % 2 === 0).map((l) => [(l[0][0] + l[1][0]) / 2, (l[0][1] + l[1][1]) / 2]));
  kryss[0].forEach((p) => assert.ok(kryss.slice(1).flat().some((q) => k.lengde(p, q) < 0.01)));
  r.forEach((x) => { assert.ok(x.w <= 140.01 && x.h <= 140.01, `${x.w} × ${x.h}`); });
});

/* En enkel, treg telling, uavhengig av rutenettet i kjernen */
const tell = (o) => { let x = 0, y = 0; const p = []; o.forEach((q) => { x += q[1]; y += q[2]; if (q[0] === 'sting') p.push([x, y]); }); return p.map((a) => p.filter((b) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= 5).length - 1); };
test('tetthet: teller stikk innen 0,5 mm, og grensen følger stoffet', () => {
  for (const type of ['loep', 'bean', 'redwork']) for (const [stoff, grense] of [['tynt', 4], ['vanlig', 6], ['kraftig', 9]]) {
    const s = bro(['details.bro.stoff', stoff], ['details.sashiko.motiv', 'kikko'], ...innst('motiv', { type, bean: 2 })), o = k.broderiOrdre(s, k.bygg(s).rammer[0]), t = k.broderiTetthet(s, o), n = tell(o);
    assert.equal(t.rod.length, n.filter((x) => x >= grense).length); assert.equal(t.mest, Math.max(...n));
  }
});
test('tetthet: standardvalgene for hvert motiv er broderiklare på 40 mm', () => {
  for (const type of Object.keys(k.MOTIV)) { const s = k.lag(['details.motiv.type', type], ['details.metode.motiv', 'broderi'], ['details.motiv.stoerrelse', 40]); assert.equal(k.broderiVurdering(s).grad, 0, type); }
});
test('forslag: blir bedre, holder grensen og rører aldri målene på lommeboken', () => {
  for (const type of Object.keys(k.MOTIV)) for (const balanse of [0, 1, 2]) {
    const s = k.lag(['details.motiv.type', type], ['details.metode.motiv', 'broderi'], ['details.motiv.stoerrelse', 20], ['details.bro.balanse', balanse], ['details.bro.stoff', 'tynt'], ...innst('motiv', { type: 'bean', bean: 3, lengde: 1.5 }));
    const foer = json(s), f = k.broderiForslag(s), a = JSON.parse(foer), b = JSON.parse(json(f.state));
    assert.equal(json(s), foer); assert.ok(f.etter.poeng < f.foer.poeng && f.etter.grad <= f.foer.grad, type);
    assert.ok(b.details.motiv.stoerrelse <= 20 * [1, 1.25, 1.6][balanse]);
    for (const x of [a, b]) { delete x.details.brosting; delete x.details.motiv.stoerrelse; }
    assert.deepEqual(b, a);
    assert.equal(json(k.bygg(f.state).deler.map((d) => d.klipp)), json(k.bygg(s).deler.map((d) => d.klipp)));
  }
});

test('Simuleringen viser nøyaktig stingene og stoppene i DST-filen', () => {
  const ith = k.lag(['details.ith.paa', true], ['details.sashiko.motiv', 'asanoha'], ['details.metode.dekor', 'broderi']);
  const farger = bro(['details.bro.farger', true]);
  for (const s of [bro(), farger, ith]) {
    const plan = k.bygg(s).rammer;
    assert.ok(plan.length > 0);
    for (const r of plan) {
      const d = k.broderiSteg(s, r), fil = lesDST(k.lagDST(k.broderiOrdre(s, r), 'test'));
      const sting = d.steg.filter((q) => q.hva === 'sting').map((q) => [Math.round(q.x * 10), Math.round(q.y * 10)]);
      assert.deepEqual([...sting].map((p) => [p[0] + 0, p[1] + 0]), fil.ut.map((p) => [p[0] + 0, p[1] + 0]));
      assert.equal(d.sting, sting.length);
      assert.equal(d.stopp.filter((q) => q.i > 0).length, fil.farger);
      d.stopp.forEach((q) => assert.ok(q.tekst.length > 3));
    }
  }
});
test('Pyntesømmer langs kanten: går opp, holder avstanden og er broderiklare med startbredden', () => {
  for (const n of Object.keys(k.PYNT)) {
    const s = k.lag(['nivaa', 'erfaren'], ['details.pynt.type', n]); k.velgPynt(s); s.details.metode.pynt = 'broderi';
    const m = k.bygg(s), d = m.deler[0], v = k.broderiVurdering(s, m); assert.ok(v.grad <= (n === 'motiv' ? 1 : 0), n + JSON.stringify(v.funn)); /* motiver på rad har mange hopp */ assert.deepEqual(Array.from(m.varsler), [], n);
    d.pynt.flat().forEach((p) => assert.ok(p.every(Number.isFinite) && k.innenforPoly(d.soemPoly, p[0], p[1]) && k.avstandTilOmriss(p, d.soemPoly) > 3.4, n));
    /* bare motiver på rad har mange løp, resten sys i ett til tre løp rundt kanten */
    if (n !== 'motiv') { assert.ok(d.pynt.length <= 3 && v.klipp <= 3, n); d.pynt.forEach((l) => assert.ok(k.lengde(l[0], l.at(-1)) < 0.05, n + ' lukket')); }
    assert.ok(k.bygg(k.rensState(JSON.parse(JSON.stringify(s)))).deler[0].pynt.length === d.pynt.length);
  }
});
test('Pyntesømmer: snudd, linjer langs mønsteret og alle flater på alle baser', () => {
  for (const type of Object.keys(k.BASENAVN)) for (const n of ['tunger', 'sateng', 'blomster', 'motiv', 'hampbord']) for (const flate of ['alt', 'klaff', 'forside']) {
    const s = k.modellDesign(Object.assign(k.standardState(), { nivaa: 'erfaren' }), { type }); s.details.pynt.type = n; k.velgPynt(s); Object.assign(s.details.pynt, { flate, snu: true, foelge: 'begge', bredde: 6 });
    const m = k.bygg(s); for (const d of m.deler) d.pynt.flat().forEach((p) => assert.ok(p.every(Number.isFinite) && k.innenforPoly(d.soemPoly, p[0], p[1]), [type, n, flate].join()));
  }
  const s = k.lag(['details.pynt.type', 'kors']), a = k.pyntPlass(s); s.details.pynt.foelge = 'begge'; assert.equal(k.pyntPlass(s), a + 4);
});
test('Satengsøm: ingen sting over 7 mm, og underlaget kommer først', () => {
  const s = k.lag(['details.pynt.type', 'sateng'], ['details.pynt.bredde', 12], ['details.metode.pynt', 'broderi']), m = k.bygg(s), l = k.broderiHele(m.deler[0].pynt[0]);
  l.forEach((p, i) => assert.ok(!i || k.lengde(p, l[i - 1]) <= 7.01 + (i < 600 ? 3 : 0)));
  const ordre = k.broderiOrdre(s, m.rammer[0]); assert.ok(Math.max(...ordre.filter((o) => o[0] === 'sting').map((o) => Math.hypot(o[1], o[2]))) < 122);
});
test('Mønstre symaskinen ikke kan følge, går til broderimaskin', () => {
  const s = k.lag(['details.pynt.type', 'blomster']); k.velgPynt(s); assert.equal(s.details.metode.pynt, 'broderi');
  s.details.metode.pynt = 'haand'; s.details.pynt.type = 'ranke'; k.velgPynt(s); assert.equal(s.details.metode.pynt, 'haand');
  s.details.metode.pynt = 'maskin'; s.details.pynt.type = 'tunger'; k.velgPynt(s); assert.equal(s.details.metode.pynt, 'maskin');
});

/* Små lesere for hvert format. De gir stingene som punkter fra midten, med 'C' der maskinen stopper. */
const i8 = (v) => v > 127 ? v - 256 : v;
function lesEXP(b) { let x = 0, y = 0; const ut = []; for (let i = 0; i < b.length; i += 2) { if (b[i] !== 0x80) { x += i8(b[i]); y -= i8(b[i + 1]); ut.push([x, y]); continue; } const kode = b[i + 1]; i += 2; if (kode === 1) ut.push('C'); else if (kode === 4) { x += i8(b[i]); y -= i8(b[i + 1]); } } return ut; }
function lesPES(b) {
  const v = new DataView(b.buffer, b.byteOffset), pec = v.getUint32(8, true), antall = b[pec + 48] + 1, blokk = pec + 512, slutt = blokk + b[blokk + 2] + b[blokk + 3] * 256 + b[blokk + 4] * 65536, ut = [];
  assert.equal(Buffer.from(b.slice(0, 8)).toString(), '#PES0001'); assert.equal(Buffer.from(b.slice(pec, pec + 3)).toString(), 'LA:');
  assert.equal(b.length, slutt + 228 * (antall + 1));
  let i = blokk + 16, x = 0, y = 0;
  const tall = () => { if (!(b[i] & 0x80)) { const q = b[i++]; return [q > 63 ? q - 128 : q, false]; } const q = ((b[i] & 15) << 8) | b[i + 1], hopp = (b[i] & 0x30) > 0; i += 2; return [q > 2047 ? q - 4096 : q, hopp]; };
  while (b[i] !== 0xFF) { if (b[i] === 0xFE) { ut.push('C'); i += 3; continue; } const [dx, h1] = tall(), [dy] = tall(); x += dx; y += dy; if (!h1) ut.push([x, y]); }
  assert.equal(i + 1, slutt);
  return { sting: ut, farger: [...b.slice(pec + 49, pec + 49 + antall)] };
}
function lesVP3(b) {
  const v = new DataView(b.buffer, b.byteOffset), ut = []; let i = 6;
  const hopp = () => { i += 2 + v.getUint16(i); };
  hopp(); i += 7; hopp(); i += 32; const cx = v.getInt32(i) / 100, cy = -v.getInt32(i + 4) / 100; i += 35; hopp(); i += 24; hopp();
  const antall = v.getUint16(i); i += 2;
  for (let n = 0; n < antall; n++) {
    const slutt = i + 7 + v.getUint32(i + 3); let x = Math.round(v.getInt32(i + 7) / 100 + cx), y = Math.round(cy - v.getInt32(i + 11) / 100);
    if (n) ut.push('C');
    i += 25; hopp(); hopp(); hopp(); i += 18;
    while (i < slutt - 1) { if (b[i] !== 0x80) { x += i8(b[i]); y += i8(b[i + 1]); i += 2; } else if (b[i + 1] === 1) { x += v.getInt16(i + 2); y += v.getInt16(i + 4); i += 8; } else { i += 2; continue; } ut.push([x, y]); }
    assert.equal(i, slutt - 1); i = slutt;
  }
  assert.equal(i, b.length);
  return ut;
}
test('PES, VP3 og EXP har de samme stingene og stoppene som ordren', () => {
  const uten = (l) => l.filter((p, i) => p === 'C' || !i || String(p) !== String(l[i - 1]));
  for (const s of [bro(), bro(['details.bro.farger', true], ['details.bro.klippelinje', true], ['details.bro.hakk', true]), bro(['details.bro.klipp', false]), k.lag(['details.ith.paa', true]), k.lag(['base.type', 'glidelaas'], ['details.ith.paa', true], ['base.bredde', 170], ['base.hoyde', 150])]) for (const r of k.bygg(s).rammer) {
    const ordre = k.broderiOrdre(s, r), farger = [...k.fargetyper(s, r.lag)], fasit = []; let x = 0, y = 0;
    ordre.forEach((o) => { x += o[1]; y += o[2]; if (o[0] === 'sting') fasit.push([x, y]); if (o[0] === 'farge') fasit.push('C'); });
    const pes = lesPES(k.lagPES(ordre, farger, '01-dekor')), vil = JSON.stringify(uten(fasit));
    assert.equal(JSON.stringify(uten(pes.sting)), vil); assert.equal(JSON.stringify(uten(lesVP3(k.lagVP3(ordre, farger)))), vil); assert.equal(JSON.stringify(uten(lesEXP(k.lagEXP(ordre)))), vil);
    assert.equal(pes.farger.length, farger.length); pes.farger.forEach((f, i) => assert.ok(!i || f !== pes.farger[i - 1])); /* like naboer kan bli slått sammen, og da stopper ikke maskinen */
  }
});
test('filformat: alle fem kan lastes ned, og det gamle valget «begge» gir fortsatt DST og JEF', () => {
  const typer = (f) => [...new Set(k.broderiFiler(bro(['ui.broderiFormat', f]), T).map((x) => x.navn.split('.').pop()))];
  assert.deepEqual(typer('alle'), ['dst', 'jef', 'pes', 'vp3', 'exp', 'txt']); assert.deepEqual(typer('begge'), ['dst', 'jef', 'txt']);
  for (const f of ['dst', 'jef', 'pes', 'vp3', 'exp']) assert.deepEqual(typer(f), [f, 'txt']);
  for (const l of [k.PEC_TRAAD, k.JEF_TRAAD]) for (const n of Object.keys(k.BRODERINAVN)) assert.ok(l[n], n);
});
