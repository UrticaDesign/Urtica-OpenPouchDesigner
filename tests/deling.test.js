const test = require('node:test'), assert = require('node:assert/strict'), k = require('./kjerne.js');
const ren = (s) => JSON.parse(JSON.stringify(s));
const b64 = (o) => 'UPD1-j' + Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url');

test('En delt kode gir nøyaktig samme design, for alle malene', async () => {
  let lengst = 0;
  for (const id of Object.keys(k.MALER)) {
    const s = k.brukMal(k.standardState(), id); s.designNavn = 'Æøå «' + id + '» <b>'; s.egetNavn = true; s.versjon.nr = 7; s.versjon.dato = '2026-12-27';
    const kode = await k.lagKode(s), r = await k.lesKode('https://eksempel.no/app.html#d=' + kode);
    lengst = Math.max(lengst, kode.length);
    assert.match(kode, /^UPD1-z[A-Za-z0-9_-]+$/);
    assert.deepEqual(ren({ ...r, ui: 0, nivaa: 0 }), ren({ ...k.rensState(s), ui: 0, nivaa: 0 }), id);
    assert.deepEqual(ren(k.bygg(r).deler.map((d) => d.poly)), ren(k.bygg(s).deler.map((d) => d.poly)), id);
  }
  assert.ok(lengst < 3200, 'lengste kode: ' + lengst);
});

test('Skadde, fremmede og for store koder avvises', async () => {
  const kode = await k.lagKode(k.standardState());
  for (const [t, m] of [['', /ikke en designkode/], ['hei', /ikke en designkode/], ['PPG1-zabc', /ikke en designkode/], [kode.slice(0, 200), /skadet/], [b64('{"a":'), /skadet/], [b64({ app: 'noe annet' }), /skadet/],
    [b64({ app: 'urtica-openpouchdesigner', schemaVersion: 9 }), /annen versjon/], ['UPD1-z' + 'A'.repeat(70000), /for stor/]]) await assert.rejects(k.lesKode(t), m, String(t).slice(0, 20));
  const bombe = 'UPD1-z' + require('node:zlib').deflateRawSync(Buffer.alloc(20e6, 32)).toString('base64url');
  await assert.rejects(k.lesKode(bombe), /for stor/);
});

test('Ukjente felter og ugyldige verdier slipper ikke inn', async () => {
  const r = await k.lesKode(b64('{"app":"urtica-openpouchdesigner","schemaVersion":1,"__proto__":{"x":1},"base":{"type":"tull","bredde":99999,"hoyde":"<img>","ukjent":1},"details":{"motiv":{"type":"constructor"}},"skript":"x()"}'));
  assert.equal(r.base.type, 'klaff'); assert.equal(r.base.hoyde, 90); assert.ok(r.base.bredde < 1000);
  assert.equal(r.details.motiv.type, 'ingen'); assert.ok(!('skript' in r) && !('ukjent' in r.base) && r.x === undefined && ({}).x === undefined);
});

/* laget med v0.25.0. Den skal kunne åpnes i alle senere versjoner. */
const GAMMEL = 'UPD1-z3VjPk-S0Dv5XKJ3NVv8cltx2DrAUC_UKKO7qjTrtsWMH28mrZqr_d0qynaTn7VvmwIU9dduRZX3SJ9nyM-AwQANjSPojfu0HcoMfP15airpzFEBB_HihHn-nELV30GwVOD0hQgMUzhjIgYIs_jNODhr4Hvue7FeWnCFQ4HBy3wWWP2HkCeooZdEURlIwUYhPrPoZXIBmrwDH5OtXnFK4GgMN8D7IHwBuKitrniFdB4IGjMXzGRScArUtQbN9u1dw8Vf-_-03Ctrrif9uFERPffA9NNuNgimQ6whxcNp10Bw3qmhqnuvqh42Csw89NBBNQGSXXPueUtDRVCsDtnqMv0Oz29TB-_XgQx7EQcf4i8xkW1ghrzqW_-9X_z_gRDGxnVXywyiOEC1Q5n5El6CBQCnVqcexmD07g_dOo-sImjPaSIIo6pb-E3wkVzdJ2lrqOmhyBBSwCPurbCCxnrTrKEAD2iXqAgXeNwUyJtoxpeJXfU7Z3eLhwWKMVe1NgfFu8ln6GfxEwQoNt9nVlmNiObzsi-SHofq_AOep6kVew2a-m4wPCZrNTUFndUsWMbL6unevW7aUgZvrtLh_FQjS0HDYg9A0pV_T1RiqMY5XZ3X3WH260OJskTWHYtF-jvpvnlEt419G16YSYd2KE2vcdEs_IVpotkcFp9G55RuP8jcO41kHIyFntZcnH5zoMVYPQ-Z_Sj88ioIS6paMqUzYKCDXUhRgoYhIQILEIg4-p2BkeSt5wuhvCqLzgQafs856krLhWqkRHJB3q6RNApxxGnTVcvn7ziW0VspIHq9WycTsX8E3WvtuigldmwGfmNqSSWxNgGY3e6tEYfbP7shVwhshQUl_TooL9QPNqIzvBZDMBmgOi-rtTQH-OfYojtG8fndgekUTtJSrVmNPiWXZNqatbHJUII47KpgrCwsw0aHZPSxU4WDb0RgRASl0DiWODtHSyWI7W-r7aLETW-SXsa0K3tu3c73bStpI0XxQcLbaQHNkzqWgebLwYpjLA3N5KItZcMiLWc2SnEcFbt5so8DV3bhyYDASC2dzibKeOHMkAnS14uJ5MTOc2IOHmcI5n8a05v-efR1GZsuMeaJgkr8CY7WtbNT3QsETCklgoqmFOcqsTf5iZRGDkkVr5snEGk-pDMVTciTcMTWfEeKGJVBFWmaGMS3F9s7RlSYH8VtJh4OCixiRA5C2jLl-fFgWbb_d1NB-c1OQdmu5lfLtcZbbshvT_rWCh9cKHl8r-PAqwduNK1VCbSVhz1yHnmHgKNQClPR0obQ69Pkk4iNpPtJh5DPqJkmV826WXScXLkWIk32Suh-kOHOedZhPuN2tMOMTW3K1IbnTGCkNS5A5QqurQ66ou7tNy7lR6vvlyVNOgbtqUHcKlDIUmNC5sibX4XIuJcnqudaoUqy44nDiSrUc23ap9gJq9xlU5XbwL0S1_wyql3fEfwGmMdEXycCK64sjYQX2hfFwoq77IonI32dgw-rMX9v9Qmvxx4tj7R6JXFSXu0zd7kxR7otLWzJjy8DakO2erwzHci3aKThzF136jtyVyU2qm9s6OSSDIP2fKK0V1hN4_7CRU9fkw9Zq91Q6u7zm7tLkEPlbSxYUmHDt7278MiGdQ-8ZMK84k02zNrYN40Ubz1v1PunpExxCK91Q8hRCbgH3uS8dxFt5rx5DJ9gDSuDKM4KOvyZx4swFl8XY8vfleshdbMj36_ATRqOldfAy18u4rNu_ORadyK1RuYMMV_epC8i9-bPbDovb9zdVQf9tXVjDP2w-zeH8O5C2S-x7Sr4VIkd2DCPLkEDBH6O2GdgyVwIPF_FNBbd8r0Gq38XdPQVuieEJHbdOjNC3VCJR3w1k-AjN9rApA3kNkXIgLfFN1slFT9446rWam9gyOGPo5hZVwQVXrYsIkvB1aWeEIWUQk-cLOtcJqyWf0KJjh3JXp9PlZbqXdCxbc5bOPMrvFGWQH0NOhMLoU_CFLs8wYUpUU2iOsTTKS8bt3siLhqWQrdm84QaWtXEx7J7IJZS_XGvY2jfH-8QpagO1__XBvE7z5v9rfsHnf8TalzT_B5Syq3W6c2xNHuOtd648BQRsy78eTXxcP3_xxPvaH6-fAR_YYnK5Lpc0z2R7fvEQWbJa3reIEyPNp1Z-hZHVt9tf';
test('En lenke fra v0.25.0 virker fortsatt', async () => {
  const r = await k.lesKode(GAMMEL);
  assert.deepEqual([r.designNavn, r.base.type, r.base.bredde, r.base.hoyde, r.base.klaff.form, r.versjon.nr], ['Gammel lenke', 'klaff', 183, 97, 'skraa', 3]);
});
