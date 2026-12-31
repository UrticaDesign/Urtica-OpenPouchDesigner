const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const lag = (...e) => k.lag(['nivaa', 'erfaren'], ['base.type', 'glidelaas'], ['details.laas.type', 'bukse'], ...e), finn = (s, re) => k.bygg(s).info.find((i) => re.test(i[0]));

test('bukseglidelås: brukerens lengde styrer, og låsen står ikke på handlelisten når den passer', () => {
  const s = lag(['details.laas.egenLengde', 400], ['details.laas.tenner', 'spiral']);
  assert.ok(k.laasEgen(s)); assert.equal(k.laastype(s), 'spiral'); assert.equal(JSON.stringify(finn(s, /glidelås/i)), '["Din glidelås",[400]]');
  assert.ok(!k.handleliste(s, false).some((x) => /glidelås/i.test(x))); assert.match(k.laasRaad(s), /skal kortes med/);
  assert.ok(k.laasSteg(s)[0] && k.laasSteg(s).some((x) => /Sprett glidelåsen/.test(x)));
  const m = lag(['details.laas.egenLengde', 400]); assert.equal(k.laastype(m), 'metall'); assert.ok(k.laasStiv(m)); assert.equal(finn(m, /glidelås/i)[0], 'Din glidelås, lengde på tennene');
});
test('bukseglidelås: er den for kort, forlenges den med stoffender når det går', () => {
  const s = lag(['base.bredde', 200], ['details.laas.egenLengde', 140]); assert.match(k.laasRaad(s), /for kort.*stoffender/);
  k.settSti(s, 'base.glidelaas.endestykker', true); const m = k.laasTall(s); assert.match(k.laasRaad(s), /forlenges med stoffender/); assert.ok(m.maal <= 140 && m.synlig + 2 * m.ende === m.aapning);
});
test('bukseglidelås finnes ikke der den ikke kan sys', () => {
  const ith = k.FELT.find((f) => f.sti === 'details.laas.type'); assert.ok(!ith.skjulValg(lag()).includes('bukse'));
  assert.ok(k.laasUtelukket(k.lag(['nivaa', 'erfaren'], ['base.type', 'klaff'])).includes('bukse'));
});
test('stoffender: fire måter, den letteste er standard, og alle dekker like mye av låsen', () => {
  assert.equal(k.standardState().details.laas.endeform, 'brett');
  for (const form of Object.keys(k.ENDEFORM)) {
    const s = lag(['base.bredde', 200], ['details.laas.egenLengde', 140], ['base.glidelaas.endestykker', true], ['details.laas.endeform', form], ['details.laas.baandbredde', 28]), m = k.bygg(s), d = m.deler.find((x) => x.id === 'endestykke'), e = k.laasEnde(s);
    assert.equal(m.varsler.length, 0, form + m.varsler); assert.equal(!!d, form !== 'baand'); assert.ok(k.laasSteg(s).join(' ').length > 100);
    if (d) assert.equal(d.soem.w, 28); else assert.equal(m.info.find((i) => /^Bånd til endene/.test(i[0]))[1][0], 2 * (e + s.base.soemrom));
    /* foldet rundt: halve stykket når fra sidekanten til 5 mm inn på låsen, med kanten brettet inn */
    if (form === 'rundt') { assert.equal(d.soem.h / 2, e + s.base.soemrom); assert.equal(d.b.h, d.soem.h + 10); }
  }
});
test('målene på glidelåsen: brede tenner og smalt bånd gir råd', () => {
  assert.match(k.laasTrangTekst(lag(['details.laas.tannbredde', 8])), /minst 1,2 cm/); assert.match(k.laasSmalTekst(lag(['details.laas.baandbredde', 18])), /for smalt/); assert.equal(k.laasSmalTekst(lag()), '');
  for (const f of k.FELT.filter((x) => x.tegning)) { assert.ok(f.forklar); f.tegning().hel.flat().forEach((p) => assert.ok(isFinite(p[0] + p[1]))); }
});
