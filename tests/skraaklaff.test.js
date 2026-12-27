const { test } = require('node:test');
const assert = require('node:assert/strict');
const k = require('./kjerne.js');

const skraa = (form, ...e) => { const s = k.lag(['base.type', 'klaff'], ['base.klaff.form', 'skraa'], ...e); if (form) k.settSkraaForm(s, form); return s; };
/* merkene på delen, målt fra sømlinjen */
const merke = (s) => { const d = k.bygg(s).deler[0]; return d.symboler[0].p.map((v, i) => v + d.start[i]); };
const naer = (a, b, m) => assert.ok(Math.abs(a - b) < 0.01, `${m || ''} ${a} mot ${b}`);

test('Alle ferdige former kan sys uten varsler, og blir kjent igjen', () => {
  for (const form of Object.keys(k.SKRAAFORM)) for (const [b, h, K] of [[120, 90, 60], [190, 110, 80], [240, 160, 100]]) for (const speil of [false, true]) {
    const s = skraa(null, ['base.bredde', b], ['base.hoyde', h], ['base.klaff.hoyde', K]);
    k.settSkraaForm(s, form); if (speil) k.speilKlaff(s);
    assert.equal(k.skraaForm(s), form);
    assert.equal(k.bygg(s).varsler.join(), '', `${form} ${b}`);
  }
});

test('Bølgen er jevn midt på og svinger én gang hver vei', () => {
  const s = skraa('boelge', ['base.bredde', 200], ['base.klaff.radiusV', 0]), p = k.klaffPunkter(s);
  assert.equal(p.length, 5);
  const v = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
  naer(v(p[1].p, p[2].p), v(p[2].p, p[3].p), 'samme retning i midten');
});

test('Å speilvende to ganger gir samme klaff, og én gang gir speilbildet', () => {
  for (const form of Object.keys(k.SKRAAFORM)) {
    const s = skraa(form, ['base.klaff.symmetrisk', false], ['base.klaff.radiusV', 5], ['base.klaff.radiusH', 12]), foer = JSON.stringify(s.base.klaff), a = k.klaffPunkter(s), w = s.base.bredde;
    k.speilKlaff(s);
    const b = k.klaffPunkter(s).reverse();
    a.forEach((q, i) => { naer(q.p[0], w - b[i].p[0], form); naer(q.p[1], b[i].p[1], form); });
    k.speilKlaff(s); assert.equal(JSON.stringify(s.base.klaff), foer);
  }
});

test('Sidene settes i mm, og den andre siden står stille', () => {
  for (const form of Object.keys(k.SKRAAFORM)) for (const mm of [20, 45, 75, 110]) {
    const s = skraa(form, ['base.hoyde', 200]), h = k.skraaSide(s, 'H');
    k.settSkraaSide(s, 'V', mm);
    naer(k.skraaSide(s, 'V'), mm, form + ' V'); naer(k.skraaSide(s, 'H'), h, form + ' H');
  }
});

test('Punktene ligger på den siden av mønsteret som blir venstre når klaffen er brettet', () => {
  const s = skraa('diagonal'), l = k.klaffHaandtak(s), V = l.find((h) => h.id === 'V'), H = l.find((h) => h.id === 'H');
  assert.equal(V.p[0], s.base.bredde); assert.equal(H.p[0], 0);
  assert.ok(V.p[1] > H.p[1], 'den korte siden ligger nærmest bretten');
  const foer = { ...s.base.klaff }; k.draKlaff(s, 'V', foer, 10, 0); naer(k.skraaSide(s, 'V'), 25);
  k.draKlaff(s, 'V', foer, 0, 0); assert.deepEqual({ ...s.base.klaff }, foer);
});

test('Lukkingen sitter i spissen med god avstand til kanten', () => {
  for (const form of Object.keys(k.SKRAAFORM)) for (const type of ['trykknapp', 'knapp', 'borrelaas', 'magnet']) {
    const s = skraa(form, ['base.bredde', 160], ['base.klaff.hoyde', 70], ['details.lukning.type', type]), p = merke(s), x = p[0];
    assert.ok(x < s.base.bredde / 2, `${form} ${type} ${x}`); /* høyre side på den ferdige er venstre på mønsteret */
    if (type === 'trykknapp') assert.ok(k.avstandTilOmriss(p, k.lagOmriss([[0, 200], ...k.klaffTopp(s, k.klaffPunkter(s)), [s.base.bredde, 200]]).pkt.map((q) => [s.base.bredde - q[0], q[1]])) >= 10.9, form);
  }
});

test('Design fra før v0.17 beholder både formen og lukkingen midt på', () => {
  const gammel = JSON.parse(JSON.stringify(k.standardState()));
  Object.assign(gammel.base.klaff, { form: 'skraa', skraaV: 54, skraaH: 27, skraaLavest: 30, skraaKant: 'rett' }); delete gammel.base.klaff.skraaLukk;
  const s = k.rensState(gammel);
  assert.equal(s.base.klaff.skraaLukk, 'midt');
  assert.deepEqual([s.base.klaff.skraaV, s.base.klaff.skraaH, s.base.klaff.skraaLavest], [54, 27, 30]);
  naer(merke(s)[0], 120 * 0.7);
  gammel.base.klaff.skraaLavest = 100;
  naer(merke(k.rensState(gammel))[0], 60);
});
