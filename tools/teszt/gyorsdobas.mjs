// A gyorsdobás és a spontán NJK tiszta függvényeinek tesztje (web/js/jatek/gyorsdobas.js, 7.4).
// Futtatás: node tools/teszt/gyorsdobas.mjs. A minta lény kitalált, csak számok és azonosítók.
import * as G from '../../web/js/jatek/gyorsdobas.js';

let hibak = 0;
let db = 0;
function ellenoriz(feltetel, leiras, extra) {
  db++;
  console.log((feltetel ? '✓ ' : '✗ ') + leiras + (feltetel || extra === undefined ? '' : '  ' + JSON.stringify(extra)));
  if (!feltetel) hibak++;
}

// ---------- Kocka beállítása ----------
let k = G.kockaBeallitas('proba');
ellenoriz(k.db === 3 && k.oldal === 6 && k.proba, '3d6 próba');
k = G.kockaBeallitas('2d6');
ellenoriz(k.db === 2 && k.oldal === 6 && !k.proba, '2d6 nem próba');
k = G.kockaBeallitas('egyeb', { db: 50, oldal: 7 });
ellenoriz(k.db === G.MAX_KOCKA && k.oldal === 6, 'más kocka: a darab legfeljebb 20, ismeretlen oldal helyett d6', k);
k = G.kockaBeallitas('egyeb', { db: 0, oldal: 20 });
ellenoriz(k.db === 1 && k.oldal === 20, 'más kocka: legalább 1 darab', k);
ellenoriz(G.kockaBeallitas('ismeretlen').kulcs === 'proba', 'ismeretlen kulcs: 3d6 próba');
ellenoriz(G.modositoBol('−2') === -2 && G.modositoBol('+3') === 3 && G.modositoBol('') === 0, 'módosító szövegből (valódi mínuszjellel is)');

// ---------- Gyorsdobás ----------
let r = G.gyorsDobas({ kampanyId: 'c_1', kocka: G.kockaBeallitas('proba'), kockak: [4, 4, 6], modosito: 2, cimke: 'Észlelés', celertek: '15', rejtett: true });
ellenoriz(r.osszeg === 16 && r.eredmeny === 'siker' && r.mutatvanypont === 6, '3d6 próba: összeg, siker, dupla esetén Mutatványpont', r);
ellenoriz(r.dobas.tipus === 'szabad' && r.dobas.mire === 'Észlelés' && r.dobas.celertek === 15 && r.dobas.rejtett === true && r.dobas.kampany_id === 'c_1'
  && r.dobas.mutatvanypont === 6 && r.dobas.modosito === 2, 'a naplósor adatai', r.dobas);
ellenoriz(r.dobas.reszletek.osszetevok.length === 1 && r.dobas.reszletek.osszetevok[0].eredet === 'Módosító', 'a módosító összetevőként');
r = G.gyorsDobas({ kampanyId: 'c_1', kocka: G.kockaBeallitas('proba'), kockak: [1, 2, 2], modosito: 0, cimke: '', celertek: '' });
ellenoriz(r.eredmeny === '' && r.mutatvanypont === 2 && r.dobas.mire === 'Szabad dobás' && r.dobas.celertek === undefined, 'Célérték nélkül: nincs siker vagy kudarc, a dupla pontot ad', r);
r = G.gyorsDobas({ kampanyId: 'c_1', kocka: G.kockaBeallitas('proba'), kockak: [3, 3, 1], modosito: 0, celertek: '18' });
ellenoriz(r.eredmeny === 'kudarc' && r.mutatvanypont === 0, 'kudarcnál nincs Mutatványpont');
r = G.gyorsDobas({ kampanyId: 'c_1', kocka: G.kockaBeallitas('egyeb', { db: 2, oldal: 8 }), kockak: [7, 7], modosito: -1, cimke: 'Sebzés', celertek: '5', kezi: true });
ellenoriz(r.osszeg === 13 && r.mutatvanypont === 0 && r.eredmeny === '' && r.dobas.mire === 'Sebzés (2d8)' && r.dobas.reszletek.kocka === '2d8'
  && r.dobas.celertek === undefined && r.dobas.kezi === true, 'NdX: összeg, címke a kockával, nincs Célérték és Mutatványpont', r);
r = G.gyorsDobas({ kampanyId: 'c_1', kocka: G.kockaBeallitas('1d6'), kockak: [5] });
ellenoriz(r.dobas.mire === '1d6' && r.osszeg === 5, '1d6 címke nélkül');

// ---------- Spontán NJK ----------
const farkas = { id: 'szo_farkas', nev_hu: 'Farkas', nev_en: 'Wolf', fenyegetes: 'Csekély',
  reszletek: JSON.stringify({ tulajdonsagok: { tul_perception: 2 }, egeszseg: 15, vedekezes: 12, tamadasok: [] }) };
let n = G.spontanNjk({ nev: 'Bodri', minta: 'tulajdonsag', szerep: 'barat', tulajdonsagok: { tul_communication: '2', tul_perception: '−1', tul_strength: '' }, kampanyId: 'c_1', jegyzet: 'A révész.' });
ellenoriz(n.nev === 'Bodri' && n.fajta === 'rovid' && n.kampanyok.join() === 'c_1', 'csak tulajdonságok: rövid NJK a kampányban', n);
ellenoriz(n.adat.statblokk.tulajdonsagok.tul_communication === 2 && n.adat.statblokk.tulajdonsagok.tul_perception === -1
  && n.adat.statblokk.tulajdonsagok.tul_strength === 0, 'a beírt tulajdonságok, az üres 0 marad', n.adat.statblokk.tulajdonsagok);
ellenoriz(n.adat.szereplo.szerepek.join() === 'barat' && n.adat.szerep.koncepcio === 'A révész.', 'szerep (barát) és az egy mondat a koncepcióba');
n = G.spontanNjk({ nev: '', minta: 'szorny', szorny: farkas, szerep: 'ellenfel', kampanyId: 'c_1' });
ellenoriz(n.nev === 'Farkas' && n.alap_szorny === 'szo_farkas' && n.adat.statblokk.egeszseg === 15 && n.adat.szereplo.szerepek.join() === 'csatlos',
  'bestiáriumi lény: név a lényből, statblokk, az ellenfél csatlós', n);
n = G.spontanNjk({ nev: 'Kapitány', minta: 'fenyegetes', fenyegetes: 'Mérsékelt', szerep: 'semleges', tulajdonsagok: { tul_fighting: 20 }, kampanyId: 'c_1' });
ellenoriz(n.fenyegetes === 'Mérsékelt' && n.adat.statblokk.egeszseg === 50 && n.adat.statblokk.tulajdonsagok.tul_fighting === 12
  && n.adat.szereplo.szerepek.join() === 'szemlelo', 'fenyegetési szint: a sablon Egészsége, a tulajdonság legfeljebb 12, semleges szemlélő', n);
const alap = { id: 'n_sablon', nev: 'Városőr', fajta: 'statblokk', fenyegetes: 'Csekély', adat: { sablon: true, statblokk: { egeszseg: 30 }, szerep: { koncepcio: 'Őr' } } };
n = G.spontanNjk({ nev: 'Gáspár', minta: 'sablon', alap, szerep: 'semleges', kampanyId: 'c_1' });
ellenoriz(n.alap_id === 'n_sablon' && n.nev === 'Gáspár' && !n.sablon && n.kampanyok.join() === 'c_1' && n.adat.statblokk.egeszseg === 30
  && n.adat.felulirt.includes('nev'), 'NJK-sablon: a sablonra épül, a neve saját', n);
let hiba = '';
try { G.spontanNjk({ nev: '', minta: 'tulajdonsag' }); } catch (e) { hiba = e.message; }
ellenoriz(/nevet/.test(hiba), 'név nélkül hiba');
hiba = '';
try { G.spontanNjk({ nev: 'X', minta: 'szorny' }); } catch (e) { hiba = e.message; }
ellenoriz(/Bestiárium/.test(hiba), 'lény nélkül hiba');
ellenoriz(G.spontanNjk({ nev: 'Y', minta: 'furcsa', szerep: 'nincs' }).fajta === 'rovid', 'ismeretlen minta: rövid NJK, szerep nélkül');

console.log(`\n${db - hibak}/${db} rendben${hibak ? `, ${hibak} hiba` : ''}.`);
process.exit(hibak ? 1 : 0);
