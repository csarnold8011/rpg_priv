// Beépített fegyverek és a fegyverek kézi (DM) módosítása.
// Tiszta függvények, böngészőben és Node-ban is futnak. Teszt: node tools/teszt/karakter.mjs, leny.mjs.
//
// Beépített fegyver: ami mindig a karakter kezében van, nem tárgy (nem vehető, nem adható el, nem vész el,
// a Lefegyverezve feltétel sem veszi el). Alapkönyv, Verekedés csoport (57. o.): ököl 1d3, rögtönzött fegyver 1d6−1.
// A Fegyvertelen harcmodor (Unarmed Style) Kezdő fokon az ököl sebzése 1d6 (Alapkönyv, talentumok).
//
// Kézi módosítás: { [fegyver vagy támadás azonosítója]: { nev_hu?, tamadas?, sebzes?, hatotav?, tavolsagi?, ketkezes?,
//   atuto?, megjegyzes? } }. Minden megadott mező a végső értéket írja felül (a sebzés a teljes kifejezés, például
//   „1d6+3”, a támadás a teljes bónusz); a meg nem adott mező a számolt értéken marad. A karakter tartós módosítása
//   a karakter `fegyver_kezi` mezőjében él (karakterlap), a csatára szóló a résztvevő `fegyver_kezi` mezőjében.

export const BEEPITETT_FEGYVEREK = [
  { id: 'fgy_fist', nev_en: 'Fist', nev_hu: 'Ököl', csoport: 'fcs_brawling', sebzes: '1d3' },
  { id: 'fgy_improvised_weapon', nev_en: 'Improvised Weapon', nev_hu: 'Rögtönzött fegyver', csoport: 'fcs_brawling', sebzes: '1d6-1' }
];
export const FEGYVERTELEN_TALENTUM = 'tal_unarmed_style';
export const OKOL_TALENTUMMAL = '1d6';

// A szerkesztő mezői (a felület ebből építi az űrlapot).
export const KEZI_MEZOK = [
  { kulcs: 'nev_hu', nev: 'Név', tipus: 'szoveg' },
  { kulcs: 'tamadas', nev: 'Támadás (teljes bónusz)', tipus: 'szam' },
  { kulcs: 'sebzes', nev: 'Sebzés (teljes, például 1d6+3)', tipus: 'szoveg' },
  { kulcs: 'hatotav', nev: 'Hatótáv', tipus: 'szoveg' },
  { kulcs: 'tavolsagi', nev: 'Távolsági', tipus: 'jelolo' },
  { kulcs: 'ketkezes', nev: 'Kétkezes', tipus: 'jelolo' },
  { kulcs: 'atuto', nev: 'Átütő (a Páncélérték nem számít)', tipus: 'jelolo' }
];
const MEZO_KULCSOK = KEZI_MEZOK.map((m) => m.kulcs);

const szamE = (x) => x !== '' && x !== null && x !== undefined && Number.isFinite(Number(String(x).replace(/[−–]/g, '-')));

// Egy módosítás tisztítása: csak az ismert mezők, a szám számként; üres eredmény: null.
export function keziTisztit(k) {
  if (!k || typeof k !== 'object') return null;
  const ki = {};
  KEZI_MEZOK.forEach((m) => {
    const v = k[m.kulcs];
    if (v === undefined || v === null || v === '') return;
    if (m.tipus === 'szam') { if (szamE(v)) ki[m.kulcs] = Number(String(v).replace(/[−–]/g, '-')); }
    else if (m.tipus === 'jelolo') ki[m.kulcs] = !!v;
    else ki[m.kulcs] = String(v).trim().slice(0, 80);
  });
  if (k.megjegyzes && String(k.megjegyzes).trim()) ki.megjegyzes = String(k.megjegyzes).trim().slice(0, 200);
  return Object.keys(ki).length ? ki : null;
}

// A módosítás alkalmazása egy fegyverre vagy támadásra (azonos mezőnevek). Az eredeti értékek az `eredeti` mezőbe
// kerülnek, hogy a felület megmutathassa és visszaállíthassa őket.
export function keziAlkalmaz(w, kezi) {
  const k = keziTisztit(kezi);
  if (!w || !k) return w;
  const eredeti = {};
  MEZO_KULCSOK.forEach((m) => { eredeti[m] = w[m] === undefined ? null : w[m]; });
  const ki = { ...w, eredeti, kezi: true, kezi_megjegyzes: k.megjegyzes || '' };
  MEZO_KULCSOK.forEach((m) => { if (k[m] !== undefined) ki[m] = k[m]; });
  return ki;
}

// Egy egész lista (karakter fegyverei vagy egy lény támadásai) a kulcs szerinti módosításokkal.
export function listaKezivel(lista, kezik, kulcsMezo = 'id') {
  if (!kezik || typeof kezik !== 'object' || !Object.keys(kezik).length) return lista || [];
  return (lista || []).map((w) => (kezik[w[kulcsMezo]] ? keziAlkalmaz(w, kezik[w[kulcsMezo]]) : w));
}

// A szerkesztő mentése: a csak az eredetivel azonos mezőket nem tárolja. Visszaad: tisztított módosítás vagy null.
export function keziKulonbseg(eredeti, uj) {
  const k = keziTisztit(uj);
  if (!k) return null;
  const ki = {};
  Object.keys(k).forEach((m) => {
    if (m === 'megjegyzes') { ki[m] = k[m]; return; }
    const e = eredeti ? eredeti[m] : undefined;
    const azonos = typeof k[m] === 'boolean' ? !!e === k[m] : String(e === null || e === undefined ? '' : e) === String(k[m]);
    if (!azonos) ki[m] = k[m];
  });
  return Object.keys(ki).filter((m) => m !== 'megjegyzes').length ? ki : null;
}
