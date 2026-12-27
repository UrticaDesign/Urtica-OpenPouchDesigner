/* Henter kjernen ut av HTML-filen og kjører den uten nettleser */
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const html = fs.readFileSync(path.join(__dirname, '..', 'Urtica_OpenPouchDesigner.html'), 'utf8');
const kode = html.split('/* KJERNE START */')[1].split('/* KJERNE SLUTT */')[0];
const k = vm.createContext({ TextEncoder, TextDecoder, Blob, CompressionStream, DecompressionStream, Uint8Array, atob, btoa });
vm.runInContext(kode, k);
k.html = html;
/* lag([sti, verdi], …) gir et design med disse endringene */
k.lag = function () { const s = k.standardState(); for (const [sti, v] of arguments) k.settSti(s, sti, v); return s; };
module.exports = k;
