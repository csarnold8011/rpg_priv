// A csatagombok súgószövege (8.1): egy helyen, tiszta függvényekben, hogy a DM és a játékos felülete ugyanazt mondja.
// Teszt: node tools/teszt/csatasugo.mjs
import { cselekvesAdat, FELTETELEK, hatasCelAdat, HATAS_IDOTARTAMOK } from './csata.js';

const elojel = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
const FAJTA = { fo: 'Fő cselekvés.', mellek: 'Mellék cselekvés.', szabad: 'Szabad cselekvés.' };
// Cselekvések, amelyek hatását a felület részben vagy egészben alkalmazza (a többi csak jelölés).
const RESZBEN_GEPI = ['mozgas', 'keszenlet'];

export function cselekvesSugo(kulcs) {
  const a = typeof kulcs === 'string' ? cselekvesAdat(kulcs) : kulcs;
  if (!a) return '';
  const reszek = [FAJTA[a.fajta] || '', a.leiras || a.en || ''];
  if (a.gepi) reszek.push('A felület alkalmazza a hatását.');
  else if (!a.tamadas && !RESZBEN_GEPI.includes(a.kulcs)) reszek.push('Csak jelölés: a hatása a mesélésben dől el.');
  return reszek.filter(Boolean).join(' ');
}

export function tamadasSugo(t) {
  if (!t) return '';
  const reszek = [`Támadás: ${t.tamadas === null || t.tamadas === undefined ? '?' : elojel(t.tamadas)}, sebzés ${t.sebzes || '?'}${t.hatotav ? ', hatótáv ' + t.hatotav : ''}.`, 'Fő cselekvés.'];
  if (t.atuto) reszek.push('Átütő: a Páncélérték nem számít.');
  if (t.megjegyzes) reszek.push(t.megjegyzes);
  return reszek.join(' ');
}

export function feltetelSugo(kulcs) {
  const f = FELTETELEK.find((x) => x.kulcs === kulcs);
  if (!f) return 'Egyedi feltétel: a hatását a DM dönti el.';
  return f.leiras || 'A hatását a DM dönti el.';
}

// Hatás hozzáadása (8.3): a kiválasztott cél és időtartam leírása.
export function hatasHozzaadSugo(cel, lejar) {
  const c = hatasCelAdat(cel);
  const i = HATAS_IDOTARTAMOK.find((x) => x.kulcs === lejar);
  return `Hatás felvétele a résztvevőre. ${c ? c.leiras : ''} ${i ? i.leiras : ''} A DM bármikor leveheti a × gombbal.`.replace(/\s+/g, ' ').trim();
}

export const SUGO = {
  varazslat: 'Varázslat vetése: Intelligencia + az arkánum fókusza próba a Célérték ellen, a Mágiapont a próba sikerétől függetlenül fizetendő. A varázslat ideje szerint fő vagy mellék cselekvés.',
  kovetkezo: 'Lezárja a soron lévő köre, és a sorrendben következő kerül sorra. A lejáró hatások és feltételek ilyenkor törlődnek.',
  kor_vege: 'A saját köröd vége: a sorrendben következő kerül sorra.',
  cselekves_dm: 'A DM egy további cselekvést ad ennek a résztvevőnek ebben a körben (például Villámtámadáshoz vagy különleges képességhez).',
  sorrend_elere: 'A résztvevő a sorrend elejére kerül, és azonnal sorra kerül.',
  sebzes_kezi: 'Levonja a beírt számot az Egészségből a Páncélérték figyelembevétele nélkül.',
  gyogyulas_kezi: 'Hozzáadja a beírt számot az Egészséghez (a maximumig).',
  mp_levon: 'Levonja a beírt számot a Mágiapontból.',
  dm_sebzes_pancellal: 'Levonja a célpont Páncélértékét (átütő sebzésnél az nem számít), a maradék az Egészségéből megy. A bejelölt további célpontok mindegyike külön Páncélértékkel kapja.',
  dm_sebzes_atuto: 'A teljes beírt sebzés levonódik az Egészségből, a Páncélérték nem számít. Területi hatáshoz vagy kézi döntéshez.',
  dm_harcol: 'Újra harcol: a résztvevő cselekedhet.',
  dm_haldoklik: 'Haldoklik: nem cselekszik, és a számláló lejárta után meghal.',
  dm_kiesett: 'Kiesett: nem cselekszik, de nem haldoklik.',
  dm_halott: 'Meghalt: kikerül a célpontok és a sorrend közül.',
  dm_felreallit: 'Inaktívvá teszi: a csatában marad (kezdeményezés, Egészség megmarad), de nem cselekszik és nem célpont. Egy gombbal visszahozható.',
  dm_visszahoz: 'Visszahozza a félreállított résztvevőt az előző állapotával.',
  dm_eltavolit: 'Kiveszi a résztvevőt a csatából. Megerősítést kér.',
  mp_vissza: 'Visszaad a beírt számú Mágiapontot (a maximumig).',
  feltetel_hozzaad: 'Felveszi a kiválasztott feltételt. A körök száma után automatikusan lejár; üresen marad, amíg le nem veszik.',
  feltetel_levesz: 'Leveszi ezt a feltételt a résztvevőről.',
  statblokk: 'Megnyitja a lény teljes statblokkját (értékek, támadások, képességek).',
  karakterlap: 'Megnyitja a karakter teljes lapját.',
  proba_kiir: 'Próbát ír ki a résztvevőnek: egyéni (Célértékkel), szembenálló (két résztvevő, a nagyobb összeg nyer) vagy csoportos (kijelölt résztvevők, közös Célérték). A karakterét a játékosa is dobhatja a telefonján, az NJK-ét te.',
  proba_alkalmaz: 'Alkalmazza a kiválasztott következményt az érintettekre (feltétel, hatás, sebzés), és lezárja a próbát. Visszavonható.',
  proba_lezar: 'Lezárja a próbát következmény nélkül. Az eredmények a csata naplójában maradnak.',
  proba_elvet: 'Elveti a próbát: semmit nem alkalmaz. A már megtörtént dobások a naplóban maradnak.',
  rogzites: 'Rögzíti a beírt szabad cselekvést a kiválasztott fajtával; elfogyasztja a hozzá tartozó cselekvést ebben a körben.'
};
