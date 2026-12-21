// Kezek és viselet (8.2) helyi tesztje. Futtatás: node tools/teszt/kezek.mjs
import { kezNorm, kezbeVesz, kezbolEl, kezCsere, valtasFajta, kezAlkalmaz, ketKezes, targyFajta, viseltPancel, kezSzoveg } from '../../web/js/karakter/kezek.js';
import { karakterSzamol } from '../../web/js/karakter/szamol.js';
import { karakterNezet } from '../../web/js/jatek/leny.js';
import { uresKarakter, uresSzint } from '../../web/js/karakter/adat.js';
import { index } from '../../web/js/karakter/szabalyindex.js';
import { LAPOK } from './karakter_minta.mjs';

let hibak = 0;
let db = 0;
function ellenoriz(feltetel, leiras, extra) {
  db++;
  console.log((feltetel ? '✓ ' : '✗ ') + leiras + (feltetel || extra === undefined ? '' : '  ' + JSON.stringify(extra)));
  if (!feltetel) hibak++;
}
const ix = index(LAPOK);

// ---------- Fajták ----------
ellenoriz(targyFajta(ix, 'pan_medium_shield') === 'pajzs' && targyFajta(ix, 'pan_heavy_mail') === 'pancel' && targyFajta(ix, 'fgy_mace') === 'fegyver'
  && targyFajta(ix, 'fel_arcane_device') === 'arkan' && targyFajta(ix, 'fel_rope') === 'targy', 'tárgyfajták');
ellenoriz(ketKezes(ix, 'fgy_two_handed_axe') && ketKezes(ix, 'fgy_long_bow') && ketKezes(ix, 'fgy_crossbow') && ketKezes(ix, 'fgy_blunderbuss') && !ketKezes(ix, 'fgy_mace'),
  'két kéz: a kétkezes jel, az íjak és a mordály');

// ---------- Régi karakter: a felszerelt jelekből ----------
const adat = (targyak, kezben) => ({ felszereles: { targyak, ...(kezben ? { kezben } : {}) } });
let k = kezNorm(adat([{ id: 'fgy_mace', db: 1, felszerelve: true }, { id: 'pan_medium_shield', db: 1, felszerelve: true }, { id: 'fgy_long_sword', db: 1, felszerelve: true }]), ix);
ellenoriz(k.fo === 'fgy_mace' && k.mellek === 'pan_medium_shield' && !k.ket, 'régi: buzogány a főkézben, pajzs a mellékkézben, a kard elrakva', k);
k = kezNorm(adat([{ id: 'fgy_two_handed_axe', db: 1, felszerelve: true }, { id: 'pan_medium_shield', db: 1, felszerelve: true }]), ix);
ellenoriz(k.fo === null && k.mellek === 'pan_medium_shield', 'régi: kétkezes fegyver és pajzs együtt nem lehet, a pajzs marad', k);
k = kezNorm(adat([{ id: 'fgy_two_handed_axe', db: 1, felszerelve: true }, { id: 'fgy_mace', db: 1, felszerelve: true }]), ix);
ellenoriz(k.fo === 'fgy_two_handed_axe' && k.mellek === 'fgy_two_handed_axe' && k.ket, 'régi: az első felszerelt kétkezes fegyver két kézben', k);
k = kezNorm(adat([{ id: 'fgy_mace', db: 1, felszerelve: true }, { id: 'fgy_long_sword', db: 1, felszerelve: true }]), ix);
ellenoriz(k.fo === 'fgy_mace' && k.mellek === 'fgy_long_sword', 'régi: két egykezes fegyver a két kézben', k);

// ---------- Új szerkezet: érvényesítés ----------
k = kezNorm(adat([{ id: 'fgy_mace', db: 1 }], { fo: 'fgy_mace', mellek: 'fgy_mace' }), ix);
ellenoriz(k.fo === 'fgy_mace' && k.mellek === null, 'egy buzogány nem lehet két kézben', k);
k = kezNorm(adat([{ id: 'fgy_mace', db: 2 }], { fo: 'fgy_mace', mellek: 'fgy_mace' }), ix);
ellenoriz(k.fo === 'fgy_mace' && k.mellek === 'fgy_mace' && !k.ket, 'két buzogány két kézben', k);
k = kezNorm(adat([{ id: 'fgy_mace', db: 1 }], { fo: 'fgy_long_sword', mellek: null }), ix);
ellenoriz(k.fo === null, 'a már nem birtokolt tárgy kiesik a kézből', k);
k = kezNorm(adat([{ id: 'pan_medium_shield', db: 1 }], { fo: 'pan_medium_shield', mellek: null }), ix);
ellenoriz(k.fo === null && k.mellek === 'pan_medium_shield', 'a főkézbe tett pajzs a mellékkézbe kerül', k);

// ---------- Kézbe vétel, elejtés, csere ----------
let v = kezbeVesz({ fo: 'fgy_mace', mellek: 'pan_medium_shield', ket: false }, ix, 'fgy_long_bow');
ellenoriz(v.kezben.fo === 'fgy_long_bow' && v.kezben.mellek === 'fgy_long_bow' && v.eltett.join() === 'fgy_mace,pan_medium_shield', 'íj elővétele: két kéz, a buzogány és a pajzs elkerül', v);
v = kezbeVesz({ fo: 'fgy_long_bow', mellek: 'fgy_long_bow', ket: true }, ix, 'pan_medium_shield', 'fo');
ellenoriz(v.kezben.fo === null && v.kezben.mellek === 'pan_medium_shield' && v.eltett.join() === 'fgy_long_bow', 'pajzs fel íj mellé: az íj elkerül, a pajzs a mellékkézbe', v);
v = kezbeVesz({ fo: 'fgy_mace', mellek: null, ket: false }, ix, 'fel_torch', 'mellek');
ellenoriz(v.kezben.fo === 'fgy_mace' && v.kezben.mellek === 'fel_torch' && !v.eltett.length, 'fáklya a mellékkézbe', v);
ellenoriz(JSON.stringify(kezbolEl({ fo: 'fgy_mace', mellek: 'fel_torch', ket: false }, 'mellek')) === '{"fo":"fgy_mace","mellek":null,"ket":false}', 'elejtés a mellékkézből');
ellenoriz(JSON.stringify(kezbolEl({ fo: 'fgy_long_bow', mellek: 'fgy_long_bow', ket: true }, 'fo')) === '{"fo":null,"mellek":null,"ket":false}', 'a kétkezes tárgy elejtése mindkét kezet üríti');
ellenoriz(JSON.stringify(kezCsere({ fo: 'fgy_mace', mellek: 'fel_torch', ket: false }, ix)) === '{"fo":"fel_torch","mellek":"fgy_mace","ket":false}'
  && kezCsere({ fo: 'fgy_mace', mellek: 'pan_medium_shield' }, ix).mellek === 'pan_medium_shield', 'kézcsere (a pajzs marad)');
ellenoriz(valtasFajta({ fo: 'fgy_mace', mellek: null }, { fo: 'fgy_long_bow', mellek: 'fgy_long_bow', ket: true }) === 'mellek'
  && valtasFajta({ fo: 'fgy_long_bow', mellek: 'fgy_long_bow', ket: true }, { fo: 'fgy_long_bow', mellek: null }) === 'szabad'
  && valtasFajta({ fo: 'fgy_mace', mellek: 'fel_torch' }, { fo: 'fgy_mace', mellek: null }) === 'szabad'
  && valtasFajta({ fo: 'fgy_mace', mellek: null }, { fo: 'fgy_mace', mellek: 'fgy_mace' }) === 'mellek', 'elővétel mellék cselekvés, elejtés szabad (két buzogány is)');
ellenoriz(kezSzoveg({ fo: 'a', mellek: 'a', ket: true }, (x) => x.toUpperCase()) === 'A (két kézben)' && kezSzoveg({ fo: null, mellek: null }, String) === 'üres kéz', 'szöveg');

// ---------- Beírás a karakterbe ----------
const a = adat([{ id: 'fgy_mace', db: 1, felszerelve: true }, { id: 'pan_medium_shield', db: 1, felszerelve: true }, { id: 'fgy_long_bow', db: 1 }, { id: 'pan_heavy_mail', db: 1, felszerelve: true }, { id: 'pan_light_leather', db: 1 }]);
kezAlkalmaz(a, ix, { fo: 'fgy_long_bow', mellek: 'fgy_long_bow' });
ellenoriz(JSON.stringify(a.felszereles.kezben) === '{"fo":"fgy_long_bow","mellek":"fgy_long_bow"}'
  && a.felszereles.targyak.filter((t) => t.felszerelve).map((t) => t.id).join() === 'fgy_long_bow,pan_heavy_mail', 'kezek beírása: a felszerelt jel a kezet és a páncélt követi', a.felszereles.targyak);
kezAlkalmaz(a, ix, { fo: 'fgy_long_bow', mellek: 'fgy_long_bow' }, 'pan_light_leather');
ellenoriz(viseltPancel(a, ix) === 'pan_light_leather' && a.felszereles.targyak.filter((t) => t.felszerelve).length === 2, 'páncélcsere: egyszerre egy páncél');
kezAlkalmaz(a, ix, { fo: null, mellek: null }, null);
ellenoriz(viseltPancel(a, ix) === null && !a.felszereles.targyak.some((t) => t.felszerelve), 'páncél le, kéz üres');

// ---------- Számoló és csatanézet ----------
function harcos(targyak, kezben, talentumok = [{ tipus: 'talentum', id: 'tal_armor_training' }]) {
  const c = uresKarakter({ nev: 'Teszt', forrasok: ['Alapkönyv', 'Companion'] });
  c.faj = 'faj_human';
  c.osztaly = 'osz_warrior';
  c.tulajdonsag_alap = { tul_accuracy: 1, tul_communication: 0, tul_constitution: 2, tul_dexterity: 1, tul_fighting: 2, tul_intelligence: 0, tul_perception: 2, tul_strength: 3, tul_willpower: 2 };
  c.osztaly_dontes = { fegyvercsoportok: ['fcs_axes', 'fcs_bludgeons', 'fcs_bows'] };
  c.szintek = [{ ...uresSzint(1), egeszseg_dobas: 4, kapott: talentumok }];
  c.felszereles = { targyak, ...(kezben ? { kezben } : {}), penz_rez: 0 };
  c.keszites.allapot = 'kesz';
  return c;
}
const kincs = [{ id: 'fgy_mace', db: 1 }, { id: 'fgy_long_bow', db: 1 }, { id: 'pan_medium_shield', db: 1 }, { id: 'pan_heavy_mail', db: 1, felszerelve: true }];
let lap = karakterSzamol(harcos(kincs, { fo: 'fgy_mace', mellek: 'pan_medium_shield' }), LAPOK);
const pajzsos = lap.vedekezes.ertek;
ellenoriz(lap.pajzs && lap.pajzs.id === 'pan_medium_shield' && lap.fegyverek.find((w) => w.id === 'fgy_mace').felszerelve && !lap.fegyverek.find((w) => w.id === 'fgy_long_bow').felszerelve,
  'buzogány és pajzs kézben: a pajzs számít, az íj nincs kézben', lap.pajzs);
ellenoriz(lap.kezben.fo === 'fgy_mace' && lap.kezben.nevek.pan_medium_shield === 'Közepes pajzs' && lap.kezben.fajtak.pan_medium_shield === 'pajzs', 'a lap kezben mezője névvel és fajtával');
lap = karakterSzamol(harcos(kincs, { fo: 'fgy_long_bow', mellek: 'fgy_long_bow' }), LAPOK);
ellenoriz(!lap.pajzs && lap.vedekezes.ertek === pajzsos - 1 && lap.fegyverek.find((w) => w.id === 'fgy_long_bow').ket_kez, 'íj két kézben: a pajzs nem számít a Védekezésbe', lap.vedekezes);
let nz = karakterNezet(harcos(kincs, { fo: 'fgy_long_bow', mellek: 'fgy_long_bow' }), LAPOK);
ellenoriz(nz.tamadasok.some((t) => t.kulcs === 'fgy_long_bow') && !nz.tamadasok.some((t) => t.kulcs === 'fgy_mace') && nz.tamadasok.some((t) => t.beepitett),
  'csatában a kézben lévő fegyverek és az ököl a támadások', nz.tamadasok.map((t) => t.kulcs));
lap = karakterSzamol(harcos(kincs, { fo: 'fgy_mace', mellek: null }, []), LAPOK);
ellenoriz(lap.pancel.ugyesseg_buntetes === 3 && lap.vedekezes.reszek.some((r) => r.ertek === -3), 'képzetlen páncélos: a büntetés a Védekezésből is levonódik', lap.vedekezes.reszek);
lap = karakterSzamol(harcos(kincs, { fo: 'fgy_mace' }, [{ tipus: 'talentum', id: 'tal_armor_training' }, { tipus: 'talentum', id: 'tal_armor_training' }, { tipus: 'talentum', id: 'tal_armor_training' }]), LAPOK);
nz = karakterNezet(harcos(kincs, { fo: 'fgy_mace' }, [{ tipus: 'talentum', id: 'tal_armor_training' }, { tipus: 'talentum', id: 'tal_armor_training' }, { tipus: 'talentum', id: 'tal_armor_training' }]), LAPOK);
ellenoriz(lap.atuto_ellen === 'fel' && nz.pancelertek.atuto_ellen === 'fel', 'Páncélviselet Mester: átütő ellen a Páncélérték fele', { a: lap.atuto_ellen, t: lap.talentumok.map((t) => t.id + t.db) });

console.log(`\n${db - hibak}/${db} ellenőrzés rendben.`);
if (hibak) { console.log(hibak + ' hiba.'); process.exit(1); }
