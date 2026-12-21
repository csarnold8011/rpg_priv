// Talentumok és specializációk gépi hatásai (8.4) helyi tesztje. Futtatás: node tools/teszt/talentum.mjs
import { gepiBegyujt, feltetelIllik, fegyverBonuszok } from '../../web/js/karakter/talentum.js';
import { karakterSzamol } from '../../web/js/karakter/szamol.js';
import { karakterNezet } from '../../web/js/jatek/leny.js';
import * as C from '../../web/js/jatek/csata.js';
import { uresKarakter, uresSzint } from '../../web/js/karakter/adat.js';
import { LAPOK } from './karakter_minta.mjs';

let hibak = 0;
let db = 0;
function ellenoriz(feltetel, leiras, extra) {
  db++;
  console.log((feltetel ? '✓ ' : '✗ ') + leiras + (feltetel || extra === undefined ? '' : '  ' + JSON.stringify(extra)));
  if (!feltetel) hibak++;
}

// A mintaadatba beírjuk a gépi mezőket (a valódi adat az Import 16-ból jön).
const GEPI = {
  tal_archery_style: { passziv: [{ fok: 1, cel: 'sebzes', ertek: 1, felt: { csoport: ['fcs_bows'] }, opcionalis: '6 yardon belül' }] },
  tal_single_weapon_style: { kapcsolo: [{ id: 'egyfegyveres', nev_hu: 'Egyfegyveres állás', hatasok: [{ fok: 1, fok_max: 1, cel: 'vedekezes', ertek: 1 }, { fok: 2, cel: 'vedekezes', ertek: 2 }] }] },
  tal_weapon_and_shield_style: { passziv: [{ fok: 3, cel: 'pajzs', ertek: 1 }] },
  tal_throwing_weapon_style: { passziv: [{ fok: 1, cel: 'tamadas', ertek: 1, felt: { fegyver: ['fgy_crossbow'] } }] },
  spec_berserker: { kapcsolo: [{ id: 'berszerker_duh', nev_hu: 'Berszerker düh', hatasok: [
    { fok: 1, fok_max: 1, cel: 'sebzes', ertek: 1, felt: { tavolsagi: false } }, { fok: 2, cel: 'sebzes', ertek: 3, felt: { tavolsagi: false } },
    { fok: 1, cel: 'vedekezes', ertek: -1 }, { fok: 1, cel: 'proba', ertek: 2, tul: 'tul_willpower', fokusz: ['fok_willpower_courage'] }, { fok: 1, cel: 'proba', ertek: -1, tul: 'tul_perception' }] }] },
  spec_duelist: { kapcsolo: [{ id: 'parbajhos', nev_hu: 'Párbajhős', kizar: 'ketfegyveres', hatasok: [{ fok: 1, cel: 'tamadas', ertek: 1 }] }] },
  tal_dual_weapon_style: { kapcsolo: [{ id: 'ketfegyveres_tamadas', nev_hu: 'Kétfegyveres', kizar: 'ketfegyveres', hatasok: [{ fok: 1, cel: 'tamadas', ertek: 1 }] }] }
};
const lapok = JSON.parse(JSON.stringify(LAPOK));
['Talentumok', 'Specializációk'].forEach((l) => (lapok[l] || []).forEach((s) => { if (GEPI[s.id]) s.reszletek = { ...(s.reszletek || {}), gepi: GEPI[s.id] }; }));
['tal_throwing_weapon_style', 'tal_dual_weapon_style'].forEach((id) => { if (!lapok['Talentumok'].some((x) => x.id === id)) lapok['Talentumok'].push({ id, nev_hu: id, nev_en: id, forras: 'Alapkönyv', reszletek: { osztalyok: ['osz_warrior'], gepi: GEPI[id] } }); });
if (!lapok['Specializációk'].some((x) => x.id === 'spec_berserker')) lapok['Specializációk'].push({ id: 'spec_berserker', nev_hu: 'Berszerker', nev_en: 'Berserker', forras: 'Alapkönyv', reszletek: { osztalyok: ['osz_warrior'], gepi: GEPI.spec_berserker } });
if (!lapok['Specializációk'].some((x) => x.id === 'spec_duelist')) lapok['Specializációk'].push({ id: 'spec_duelist', nev_hu: 'Párbajhős', nev_en: 'Duelist', forras: 'Alapkönyv', reszletek: { osztalyok: ['osz_warrior'], gepi: GEPI.spec_duelist } });

// ---------- Tiszta függvények ----------
ellenoriz(feltetelIllik(null, {}) && feltetelIllik({ csoport: ['fcs_bows'] }, { csoport: 'fcs_bows' }) && !feltetelIllik({ csoport: ['fcs_bows'] }, { csoport: 'fcs_axes' })
  && feltetelIllik({ tavolsagi: false }, { tavolsagi: false }) && !feltetelIllik({ tavolsagi: false }, { tavolsagi: true }) && feltetelIllik({ fegyver: ['fgy_x'] }, { id: 'fgy_x~k_1' }), 'fegyverfeltétel');
const elem = (id, db, g) => ({ id, db, nev_hu: id, elem: { reszletek: { gepi: g } } });
let g = gepiBegyujt([elem('t', 1, { passziv: [{ fok: 2, cel: 'tamadas', ertek: 1 }, { fok: 1, cel: 'sebzes', ertek: 1 }] })], (e) => e.reszletek);
ellenoriz(g.passziv.length === 1 && g.passziv[0].cel === 'sebzes', 'a fokozat szűri a passzív bónuszt', g);
g = gepiBegyujt([elem('t', 2, GEPI.spec_berserker)], (e) => e.reszletek);
ellenoriz(g.kapcsolok.length === 1 && g.kapcsolok[0].hatasok.filter((h) => h.cel === 'sebzes').map((h) => h.ertek).join() === '3', 'Berszerker Haladó fokon: a sebzés +3, nem +1', g.kapcsolok);
g = gepiBegyujt([elem('t', 1, GEPI.spec_berserker)], (e) => e.reszletek);
ellenoriz(g.kapcsolok[0].hatasok.filter((h) => h.cel === 'sebzes').map((h) => h.ertek).join() === '1', 'Berszerker Kezdő fokon: a sebzés +1');

// ---------- Karakter ----------
function harcos(targyak, kezben, kapott) {
  const c = uresKarakter({ nev: 'Teszt', forrasok: ['Alapkönyv', 'Companion'] });
  c.faj = 'faj_human'; c.osztaly = 'osz_warrior';
  c.tulajdonsag_alap = { tul_accuracy: 1, tul_communication: 0, tul_constitution: 2, tul_dexterity: 1, tul_fighting: 2, tul_intelligence: 0, tul_perception: 2, tul_strength: 3, tul_willpower: 2 };
  c.osztaly_dontes = { fegyvercsoportok: ['fcs_axes', 'fcs_bludgeons', 'fcs_bows'] };
  c.szintek = [{ ...uresSzint(1), egeszseg_dobas: 4, kapott }];
  c.felszereles = { targyak, kezben, penz_rez: 0 };
  c.keszites.allapot = 'kesz';
  return c;
}
const T = (id) => ({ tipus: 'talentum', id });
const S = (id) => ({ tipus: 'specializacio', id });
const kincs = [{ id: 'fgy_mace', db: 1 }, { id: 'fgy_long_bow', db: 1 }, { id: 'fgy_crossbow', db: 1 }, { id: 'pan_medium_shield', db: 1 }];
const alap = karakterSzamol(harcos(kincs, { fo: 'fgy_long_bow', mellek: 'fgy_long_bow' }, []), lapok);
const ij = (l) => l.fegyverek.find((w) => w.id === 'fgy_long_bow');
let lap = karakterSzamol(harcos(kincs, { fo: 'fgy_long_bow', mellek: 'fgy_long_bow' }, [T('tal_archery_style')]), lapok);
ellenoriz(ij(lap).sebzes === ij(alap).sebzes && ij(lap).bonuszok.length === 1 && ij(lap).bonuszok[0].ertek === 1 && ij(lap).bonuszok[0].szoveg === '6 yardon belül',
  'Íjász stílus: az opcionális sebzésbónusz csip, nem része az alapsebzésnek', ij(lap));
lap = karakterSzamol(harcos(kincs, { fo: 'fgy_mace', mellek: 'fgy_crossbow' }, [T('tal_throwing_weapon_style')]), lapok);
const ssz = karakterSzamol(harcos(kincs, { fo: 'fgy_crossbow', mellek: 'fgy_crossbow' }, [T('tal_throwing_weapon_style')]), lapok);
const ssz0 = karakterSzamol(harcos(kincs, { fo: 'fgy_crossbow', mellek: 'fgy_crossbow' }, []), lapok);
ellenoriz(ssz.fegyverek.find((w) => w.id === 'fgy_crossbow').tamadas === ssz0.fegyverek.find((w) => w.id === 'fgy_crossbow').tamadas + 1, 'feltétel nélküli fegyverbónusz: a támadás +1 a megnevezett fegyverre');
const pj0 = karakterSzamol(harcos(kincs, { fo: 'fgy_mace', mellek: 'pan_medium_shield' }, [T('tal_weapon_and_shield_style')]), lapok);
const pj3 = karakterSzamol(harcos(kincs, { fo: 'fgy_mace', mellek: 'pan_medium_shield' }, [T('tal_weapon_and_shield_style'), T('tal_weapon_and_shield_style'), T('tal_weapon_and_shield_style')]), lapok);
ellenoriz(pj3.vedekezes.ertek === pj0.vedekezes.ertek + 1, 'Fegyver és pajzs Mester: a pajzs bónusza +1', [pj0.vedekezes.ertek, pj3.vedekezes.ertek]);
lap = karakterSzamol(harcos(kincs, { fo: 'fgy_mace' }, [T('tal_single_weapon_style'), S('spec_berserker')]), lapok);
ellenoriz(lap.kapcsolok.map((k) => k.id).sort().join() === 'berszerker_duh,egyfegyveres', 'a lap kapcsolói a talentumokból és specializációkból', lap.kapcsolok.map((k) => k.id));
const nz = karakterNezet(harcos(kincs, { fo: 'fgy_mace' }, [T('tal_single_weapon_style'), S('spec_berserker')]), lapok);
ellenoriz(nz.kapcsolok.length === 2 && nz.tamadasok.every((t) => Array.isArray(t.bonuszok)), 'a csatanézet átveszi a kapcsolókat és a támadások bónuszait');

// ---------- Csata: kapcsolók ----------
const cs = { kor: 1, resztvevok: [{ id: 'r1', nev: 'Teszt', hatasok: [], feltetelek: [] }] };
const berserker = nz.kapcsolok.find((k) => k.id === 'berszerker_duh');
C.kapcsoloValtas(cs, 'r1', berserker, true);
const r = cs.resztvevok[0];
ellenoriz(C.kapcsoloBe(r, 'berszerker_duh') && r.hatasok.length === 4, 'a Berszerker düh négy hatást vesz fel (sebzés, Védekezés, két próba)', r.hatasok.map((h) => h.cel + (h.tul || '')));
ellenoriz(C.hatasOsszeg(r, 'vedekezes') === -1, 'a düh −1 Védekezés');
ellenoriz(C.hatasReszek(r, 'sebzes', { id: 'fgy_mace', csoport: 'fcs_bludgeons', tavolsagi: false }).length === 1 && C.hatasReszek(r, 'sebzes', { id: 'fgy_long_bow', csoport: 'fcs_bows', tavolsagi: true }).length === 0,
  'a közelharci sebzésbónusz a távolsági fegyvernél nem számít');
ellenoriz(C.probaBonuszok(r, 'tul_willpower', 'fok_willpower_courage').length === 1 && C.probaBonuszok(r, 'tul_willpower', 'fok_willpower_faith').length === 0 && C.probaBonuszok(r, 'tul_willpower').length === 0,
  'az Akaraterő bónusz csak a Bátorság fókuszú próbán számít');
ellenoriz(C.probaBonuszok(r, 'tul_perception').length === 1 && C.probaBonuszok(r, 'tul_perception')[0].ertek === -1, 'az Észlelés −1 minden Észlelés próbán');
ellenoriz(C.tamadasModositok(r, null, { tavolsagi: false }).length === 0, 'a támadás módosítói közé nem kerül a próbahatás');
C.kapcsoloValtas(cs, 'r1', berserker, false);
ellenoriz(!C.kapcsoloBe(r, 'berszerker_duh') && r.hatasok.length === 0, 'kikapcsolás: minden hatása eltűnik');
// kizáró kapcsolók
const ketf = { id: 'ketfegyveres_tamadas', nev_hu: 'Kétfegyveres', forras_nev: 'x', kizar: 'ketfegyveres', hatasok: [{ cel: 'tamadas', ertek: 1 }] };
const parb = { id: 'parbajhos', nev_hu: 'Párbajhős', forras_nev: 'y', kizar: 'ketfegyveres', hatasok: [{ cel: 'tamadas', ertek: 1 }] };
C.kapcsoloValtas(cs, 'r1', ketf, true, { kizarok: [ketf, parb] });
C.kapcsoloValtas(cs, 'r1', parb, true, { kizarok: [ketf, parb] });
ellenoriz(!C.kapcsoloBe(r, 'ketfegyveres_tamadas') && C.kapcsoloBe(r, 'parbajhos'), 'azonos kizáró csoportból egyszerre egy kapcsoló lehet');

console.log(`\n${db - hibak}/${db} ellenőrzés rendben.`);
if (hibak) { console.log(hibak + ' hiba.'); process.exit(1); }
