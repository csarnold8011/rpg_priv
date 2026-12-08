// A DM irányítóközpont tiszta függvényeinek tesztje (web/js/jatek/iranyito.js és a Kéznél lista a
// web/js/kampany/alkalom.js-ben, 7.5). Futtatás: node tools/teszt/iranyito.mjs. A minta adatok kitaláltak.
import * as I from '../../web/js/jatek/iranyito.js';
import * as A from '../../web/js/kampany/alkalom.js';

let hibak = 0;
let db = 0;
function ellenoriz(feltetel, leiras, extra) {
  db++;
  console.log((feltetel ? '✓ ' : '✗ ') + leiras + (feltetel || extra === undefined ? '' : '  ' + JSON.stringify(extra)));
  if (!feltetel) hibak++;
}

// ---------- Kereső ----------
const sorok = [
  { forras: 'njk', id: 'n1', nev: 'Szürke Hedvig', tipusNev: 'NJK', csoport: 'njk' },
  { forras: 'njk', id: 'n2', nev: 'Hedvig szolgája', tipusNev: 'NJK', csoport: 'njk', elol: true },
  { forras: 'elem', id: 'el_j', nev: 'Hedvig ajánlata', tipusNev: 'Jelenet', csoport: 'elokeszites' },
  { forras: 'elem', id: 'el_h', nev: 'Kőhíd', tipusNev: 'Helyszín', csoport: 'elokeszites' },
  { forras: 'szorny', id: 's1', nev: 'Csontváz', masNevek: ['Skeleton'], tipusNev: 'Lény', csoport: 'bestiarium' },
  { forras: 'anyag', id: 'm1', nev: 'Hedvig levele', tipusNev: 'Anyag', csoport: 'anyagok' }
].map(I.keresoSor);

ellenoriz(I.ekezetNelkul('Kőhíd Árnyék') === 'kohid arnyek', 'ékezet nélküli alak');
let r = I.keres(sorok, 'hedv');
ellenoriz(r.szamok.mind === 4 && r.szamok.njk === 2 && r.szamok.elokeszites === 1 && r.szamok.anyagok === 1 && r.szamok.bestiarium === 0,
  'a csoportok találatszáma', r.szamok);
ellenoriz(r.talalatok[0].id === 'n2' && r.talalatok[1].id === 'el_j', 'a név eleje előrébb, azon belül az „elöl” jelölt, majd ábécé', r.talalatok.map((x) => x.id));
ellenoriz(r.talalatok[3].id === 'n1', 'a szó eleje (Szürke Hedvig) a név eleje után');
ellenoriz(I.keres(sorok, 'kohid').talalatok[0].id === 'el_h', 'ékezet nélkül is talál');
ellenoriz(I.keres(sorok, 'KŐHÍD').talalatok.length === 1, 'nagybetűvel is');
ellenoriz(I.keres(sorok, 'skel').talalatok[0].id === 's1', 'a más nevében (angol) is talál');
ellenoriz(I.keres(sorok, 'hedvig levele').talalatok.map((x) => x.id).join() === 'm1', 'több szó: mind kell');
ellenoriz(I.keres(sorok, 'levele hedvig').talalatok.length === 1, 'a szavak sorrendje mindegy');
ellenoriz(I.keres(sorok, '   ').talalatok.length === 0 && I.keres(sorok, '').szamok.mind === 0, 'üres kérdés: nincs találat');
r = I.keres(sorok, 'hedv', { csoport: 'njk' });
ellenoriz(r.talalatok.length === 2 && r.szamok.mind === 4, 'csoportszűrő: a találatok szűkülnek, a számok nem');
ellenoriz(I.keres(sorok, 'csontvaz').talalatok[0].id === 's1' && I.illeszkedes(sorok[4], 'csontváz') === 0, 'pontos egyezés foka 0');
const cs = I.csoportosit(I.keres(sorok, 'hedv').talalatok);
ellenoriz(cs.map((c) => c.kulcs).join() === 'elokeszites,njk,anyagok', 'csoportosítás a csipek sorrendjében, üres csoport nélkül', cs.map((c) => c.kulcs));

// ---------- Útvonal, kereshető elem ----------
const ix = new Map([
  ['k', { id: 'k', nev: '1. kaland', szulo_id: '' }],
  ['r', { id: 'r', nev: '2. rész', szulo_id: 'k' }],
  ['j', { id: 'j', nev: 'Jelenet', szulo_id: 'r' }],
  ['x', { id: 'x', nev: 'Kör', szulo_id: 'y' }], ['y', { id: 'y', nev: 'Kör2', szulo_id: 'x' }]
]);
ellenoriz(I.utvonal(ix.get('j'), ix, (e) => e.nev) === '1. kaland › 2. rész', 'útvonal az ősökön át');
ellenoriz(I.utvonal(ix.get('x'), ix, (e) => e.nev).split(' › ').length <= 2, 'körös szülőlánc nem akad el');
ellenoriz(I.keresheto({ tipus: 'jelenet', kampany_id: 'c' }) && I.keresheto({ tipus: 'helyszin', vilag_id: 'v' })
  && !I.keresheto({ tipus: 'helyszin' }) && !I.keresheto({ tipus: 'keret', kampany_id: 'c' }) && !I.keresheto({ tipus: 'jelenet', kampany_id: 'c', aktiv: false }),
  'kereshető: kampány- és világelem, sablon, keret és archivált nem');

// ---------- Javaslatok ----------
const ismert = {
  n1: { forras: 'njk', id: 'n1', nev: 'Szürke Hedvig', tipus: 'NJK' }, s1: { forras: 'szorny', id: 's1', nev: 'Csontváz', tipus: 'Lény' },
  o1: { forras: 'osszecsapas', id: 'o1', nev: 'Őrök', tipus: 'Csata' }, el_h: { forras: 'elem', id: 'el_h', nev: 'Kripta', tipus: 'Helyszín' },
  el_ju: { forras: 'elem', id: 'el_ju', nev: 'Ezüst kehely', tipus: 'Jutalom' }, el_j2: { forras: 'elem', id: 'el_j2', nev: 'Következő', tipus: 'Jelenet' }
};
const jav = I.jelenetJavaslatai({
  jelenetId: 'el_j',
  megj: { lenyek: [{ forras: 'njk', ref_id: 'n1' }, { forras: 'szorny', ref_id: 's1' }, { forras: 'kezi', nev: 'Kocsmáros' }, { forras: 'njk', ref_id: 'n1' }], osszecsapas_id: 'o1' },
  kapcsolatok: [{ honnan: 'el_j', hova: 'el_h', tipus: 'itt_tortenik' }, { honnan: 'el_ju', hova: 'el_j', tipus: 'jutalma' },
    { honnan: 'el_j', hova: 'el_j2', tipus: 'kovetkezik' }, { honnan: 'el_j', hova: 'ismeretlen', tipus: 'egyeb' }, { honnan: 'el_j', hova: 'el_h', tipus: 'egyeb', aktiv: false }],
  kituzott: [{ forras: 'szorny', id: 's1' }],
  feloldo: (id) => ismert[id] || null
});
ellenoriz(jav.map((x) => x.id).join() === 'n1,o1,el_h,el_ju', 'javaslat: szereplők, összecsapás, kapcsolatok; a kitűzött, a következő jelenet, az ismétlés és az ismeretlen nélkül', jav.map((x) => x.id));
ellenoriz(I.jelenetJavaslatai({ jelenetId: '', megj: {}, kapcsolatok: [], feloldo: () => null }).length === 0, 'jelenet nélkül nincs javaslat');

// ---------- Fiók ----------
ellenoriz(I.fiokSzelesseg(undefined) === 420 && I.fiokSzelesseg('abc') === 420, 'alap szélesség 420');
ellenoriz(I.fiokSzelesseg(100) === 320 && I.fiokSzelesseg(999) === 640 && I.fiokSzelesseg(500.4) === 500, 'szélesség 320 és 640 között');
ellenoriz(I.fiokMod({ ablak: 900, terulet: 900, sav: 0, szel: 420 }) === 'lap', '1024 px alatt alsó lap');
ellenoriz(I.fiokMod({ ablak: 1600, terulet: 1560, sav: 248, szel: 420 }) === 'mellette', 'széles képernyőn a jelenet mellett');
ellenoriz(I.fiokMod({ ablak: 1280, terulet: 1232, sav: 248, szel: 420 }) === 'folotte', 'ha a jelenetnek nem maradna 560 px, fölötte');
ellenoriz(I.fiokMod({ ablak: 1280, terulet: 1232, sav: 64, szel: 320 }) === 'mellette', 'összecsukott sávval és keskeny fiókkal elfér');
let v = I.fiokLep([], { tipus: 'eszkoz', kulcs: 'dobas' });
v = I.fiokLep(v, { tipus: 'elem', forras: 'njk', id: 'n1' });
v = I.fiokLep(v, { tipus: 'elem', forras: 'njk', id: 'n1' });
ellenoriz(v.length === 2, 'a fiók előzménye: ugyanaz a nézet nem ismétlődik');
ellenoriz(I.fiokVissza(v).length === 1 && I.fiokLep(v, { tipus: 'eszkoz', kulcs: 'naplo' }, { uj: true }).length === 1, 'vissza és új kezdés');

// ---------- Kéznél lista (alkalom adata) ----------
let d = A.adatNorm({});
ellenoriz(Array.isArray(d.kezenel) && d.kezenel.length === 0, 'üres alkalomban üres lista');
d = A.kituz(d, { forras: 'njk', id: 'n1', nev: 'Szürke Hedvig', tipus: 'NJK' });
d = A.kituz(d, { forras: 'elem', id: 'el_h', nev: 'Kripta', tipus: 'Helyszín' });
d = A.kituz(d, { forras: 'njk', id: 'n1', nev: 'Hedvig (új név)', tipus: 'NJK' });
ellenoriz(d.kezenel.length === 2 && d.kezenel[0].nev === 'Hedvig (új név)', 'kitűzés: ismétlés nélkül, a név frissül', d.kezenel);
ellenoriz(A.kezenelVanE(d, { forras: 'elem', id: 'el_h' }) && !A.kezenelVanE(d, { forras: 'elem', id: 'x' }), 'kitűzve-e');
ellenoriz(A.kituz(d, { forras: 'ismeretlen', id: 'q' }).kezenel.length === 2 && A.kituz(d, { forras: 'njk', id: '' }).kezenel.length === 2, 'hibás tétel nem kerül fel');
d = A.levesz(d, 'njk:n1');
ellenoriz(d.kezenel.length === 1 && d.kezenel[0].id === 'el_h', 'levétel');
ellenoriz(A.kezenelUrites(d).kezenel.length === 0, 'ürítés');
const atv = A.atvitel({ ...d, naplo: [{ id: 'e1', fajta: 'egyeb', szoveg: 'x' }] });
ellenoriz(atv.kezenel.length === 1 && atv.naplo.length === 0, 'a következő alkalom örökli (a napló nem)');
const sok = Array.from({ length: 60 }, (_, i) => ({ forras: 'elem', id: 'e' + i }));
ellenoriz(A.kezenelNorm(sok).length === A.MAX_KEZENEL, 'legfeljebb 40 tétel');
ellenoriz(A.kezenelOsszefesul([{ forras: 'njk', id: 'a' }], [{ forras: 'njk', id: 'a' }, { forras: 'szorny', id: 'b' }]).map((t) => t.id).join() === 'a,b', 'összefésülés');

console.log(`\n${db} ellenőrzés, ${hibak ? hibak + ' HIBA' : 'mind sikeres'}.`);
process.exit(hibak ? 1 : 0);
