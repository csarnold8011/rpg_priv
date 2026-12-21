// Kezek és viselet (8.2): mi van a karakter kezében (főkéz, mellékkéz, két kéz), és melyik páncélt viseli.
// Tiszta függvények, böngészőben, Node-ban is futnak. Teszt: node tools/teszt/kezek.mjs. Terv: claude/harcrendszer-terv.md.
//
// A karakter adatában: felszereles.kezben = { fo: tárgy id | null, mellek: tárgy id | null }. A kétkezes fegyver mindkét
// helyen ugyanazzal az azonosítóval áll. A pajzs a mellékkézben van. A páncél a tárgy `felszerelve` jelzője (egyszerre egy).
// A régi karakternél (kezben nélkül) a `felszerelve` jelekből áll össze (kezNorm). Mentéskor a fegyverek és a pajzs
// `felszerelve` jele a kézben lévőket követi (viseltLista), így a régi kód (bolt, varázsló) is helyes képet lát.
import { reszletek } from './szabalyindex.js';
import { alapId } from './jutalmak.js';

export const KEZ_HELYEK = ['fo', 'mellek'];
export const KEZ_NEV = { fo: 'Főkéz', mellek: 'Mellékkéz' };

// A szabályadatban nem kétkezesnek jelölt, de két kezet kívánó fegyverek (íj, számszeríj, hosszú lőfegyver).
const KET_KEZ_CSOPORT = ['fcs_bows'];
const KET_KEZ_FEGYVER = ['fgy_arquebus', 'fgy_blunderbuss', 'fgy_repeating_rifle'];
const ARKAN_ESZKOZ = /arcane_device/;

const lapNeve = (id) => { const a = alapId(id); return a.startsWith('fgy_') ? 'Fegyverek' : a.startsWith('pan_') ? 'Páncélok' : 'Felszerelés'; };
export const targyElem = (ix, id) => (ix && id ? ix.elem(lapNeve(id), alapId(id)) : null);

// A tárgy fajtája a kezek szempontjából: 'fegyver', 'pajzs', 'pancel', 'arkan' (arkán eszköz) vagy 'targy'.
export function targyFajta(ix, id) {
  const a = alapId(id);
  if (a.startsWith('fgy_')) return 'fegyver';
  if (a.startsWith('pan_')) {
    const e = targyElem(ix, id);
    const t = reszletek(e).tipus;
    if (t === 'pajzs' || (!t && /shield/.test(a))) return 'pajzs';
    return 'pancel';
  }
  if (ARKAN_ESZKOZ.test(a)) return 'arkan';
  return 'targy';
}

// Két kezet kíván-e a tárgy.
export function ketKezes(ix, id) {
  const a = alapId(id);
  if (!a.startsWith('fgy_')) return false;
  const e = targyElem(ix, id);
  if (!e) return false;
  return !!reszletek(e).ketkezes || KET_KEZ_CSOPORT.includes(e.csoport) || KET_KEZ_FEGYVER.includes(a);
}

const darab = (targyak, id) => (targyak.find((t) => t && t.id === id) || { db: 0 }).db || 0;
const van = (targyak, id) => !!id && targyak.some((t) => t && t.id === id && (t.db === undefined || t.db > 0));

// A kezek érvényes állapota a karakter adatából. Visszaad: { fo, mellek, ket } (ket: kétkezes tárgy van a kezében).
export function kezNorm(adat, ix) {
  const f = (adat && adat.felszereles) || {};
  const targyak = (f.targyak || []).filter((t) => t && t.id);
  let fo = null;
  let mellek = null;
  if (f.kezben && typeof f.kezben === 'object') {
    fo = van(targyak, f.kezben.fo) ? f.kezben.fo : null;
    mellek = van(targyak, f.kezben.mellek) ? f.kezben.mellek : null;
    // ugyanaz a tárgy két kézben: kétkezes, vagy van belőle kettő (két tőr)
    if (fo && fo === mellek && !ketKezes(ix, fo) && darab(targyak, fo) < 2) mellek = null;
    if (fo && ketKezes(ix, fo)) mellek = fo;
    else if (mellek && ketKezes(ix, mellek)) { fo = mellek; }
    if (fo && fo !== mellek && targyFajta(ix, fo) === 'pajzs') { if (!mellek || targyFajta(ix, mellek) !== 'pajzs') { const x = mellek; mellek = fo; fo = x; } else fo = null; }
  } else {
    // régi karakter: a felszerelt pajzs a mellékkézbe, a felszerelt fegyverek a kezekbe
    const jelolt = targyak.filter((t) => t.felszerelve);
    const pajzs = jelolt.find((t) => targyFajta(ix, t.id) === 'pajzs');
    const fegyverek = jelolt.filter((t) => targyFajta(ix, t.id) === 'fegyver');
    if (pajzs) {
      mellek = pajzs.id;
      const egykezes = fegyverek.find((t) => !ketKezes(ix, t.id));
      fo = egykezes ? egykezes.id : null;
    } else if (fegyverek.length) {
      fo = fegyverek[0].id;
      if (ketKezes(ix, fo)) mellek = fo;
      else {
        const masik = fegyverek.find((t, i) => i > 0 && !ketKezes(ix, t.id));
        mellek = masik ? masik.id : null;
      }
    }
  }
  return { fo, mellek, ket: !!fo && fo === mellek && ketKezes(ix, fo) };
}

// Tárgy kézbe vétele. hely: 'fo' | 'mellek' (a pajzs mindig a mellékkézbe, a kétkezes tárgy mindkettőbe).
// Visszaad: { kezben: { fo, mellek }, eltett: [tárgy id] } (ami a kézből kikerült).
export function kezbeVesz(kez, ix, id, hely = 'fo') {
  const elotte = [kez.fo, kez.mellek].filter(Boolean);
  let fo = kez.fo;
  let mellek = kez.mellek;
  if (ketKezes(ix, id)) { fo = id; mellek = id; }
  else {
    const h = targyFajta(ix, id) === 'pajzs' ? 'mellek' : hely;
    if (kez.ket) { fo = null; mellek = null; }
    if (h === 'fo') fo = id; else mellek = id;
  }
  const utana = [fo, mellek];
  const eltett = [...new Set(elotte)].filter((x) => !utana.includes(x));
  return { kezben: { fo, mellek, ket: !!fo && fo === mellek && ketKezes(ix, fo) }, eltett };
}

// Kézből el (elejtés vagy eltevés). hely: 'fo' | 'mellek' | 'mind'.
export function kezbolEl(kez, hely) {
  if (hely === 'mind' || kez.ket) return { fo: null, mellek: null, ket: false };
  return { fo: hely === 'fo' ? null : kez.fo, mellek: hely === 'mellek' ? null : kez.mellek, ket: false };
}

// Kézcsere: a két kéz tartalma helyet cserél (kétkezesnél és pajzsnál nincs értelme).
export function kezCsere(kez, ix) {
  if (kez.ket || (kez.mellek && targyFajta(ix, kez.mellek) === 'pajzs')) return { fo: kez.fo, mellek: kez.mellek, ket: !!kez.ket };
  return { fo: kez.mellek, mellek: kez.fo, ket: false };
}

// A viselt páncél azonosítója (az első felszerelt páncél, pajzs nem).
export function viseltPancel(adat, ix) {
  const targyak = ((adat && adat.felszereles && adat.felszereles.targyak) || []).filter((t) => t && t.id);
  const p = targyak.find((t) => t.felszerelve && alapId(t.id).startsWith('pan_') && targyFajta(ix, t.id) === 'pancel');
  return p ? p.id : null;
}

// A `felszerelve` jelzőt kapó tárgyak: a kézben lévők és a viselt páncél. pancel: id | null | undefined (marad).
export function viseltLista(adat, ix, kezben, pancel) {
  const p = pancel === undefined ? viseltPancel(adat, ix) : pancel;
  return [...new Set([kezben.fo, kezben.mellek, p].filter(Boolean))];
}

// A kezek és a viselet beírása a karakter adatába (helyben módosítja). pancel: id | null | undefined (nem változik).
export function kezAlkalmaz(adat, ix, kezben, pancel) {
  const viselt = viseltLista(adat, ix, kezben, pancel);
  adat.felszereles = adat.felszereles || {};
  adat.felszereles.kezben = { fo: kezben.fo || null, mellek: kezben.mellek || null };
  (adat.felszereles.targyak || []).forEach((t) => { if (t && t.id) t.felszerelve = viselt.includes(t.id); });
  return adat;
}

// A kéz szöveges leírása: „Hosszú kard és Közepes pajzs”, „Kétkezes kard (két kézben)”, „üres kéz”.
export function kezSzoveg(kez, nevOf) {
  if (kez.ket) return `${nevOf(kez.fo)} (két kézben)`;
  const l = [kez.fo, kez.mellek].filter(Boolean).map(nevOf);
  return l.length ? l.join(' és ') : 'üres kéz';
}

// A csatabeli kézváltás cselekvése: elővétel vagy felvétel Előkészítés (mellék cselekvés), elejtés és eltevés nélkül
// újonnan kézbe kerülő tárgy szabad. Visszaad: 'mellek' | 'szabad'.
export function valtasFajta(elotte, utana) {
  // darabra számolva (két tőr), a kétkezes tárgy (ket) egynek számít
  const szamol = (k) => { const m = {}; (k.ket ? [k.fo] : [k.fo, k.mellek]).filter(Boolean).forEach((x) => { m[x] = (m[x] || 0) + 1; }); return m; };
  const regi = szamol(elotte);
  const uj = szamol(utana);
  return Object.keys(uj).some((x) => uj[x] > (regi[x] || 0)) ? 'mellek' : 'szabad';
}
