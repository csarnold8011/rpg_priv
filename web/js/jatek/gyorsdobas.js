// 7.4 Játék közben: gyorsdobás és spontán NJK. Tiszta függvények, böngészőben és Node-ban is futnak.
// A felület: web/js/app/jatekkozben.js. Teszt: node tools/teszt/gyorsdobas.mjs. Terv: claude/jatekkozben-terv.md, „7.4”.
import { probaKiertekel, naploDobas } from './proba.js';
import { uresNjk, njkSzornybol, njkSablonbol, FENYEGETESI_SABLONOK } from './njk.js';
import { peldany, SZEREPEK } from '../kampany/szereplo.js';
import { TULAJDONSAGOK } from '../karakter/tablak.js';

const szam = (x, alap = 0) => (x === '' || x === null || x === undefined || !Number.isFinite(Number(x)) ? alap : Number(x));
const szoveg = (x) => (x === null || x === undefined ? '' : String(x));

// ---------- Gyorsdobás ----------

export const KOCKA_OLDALAK = [4, 6, 8, 10, 12, 20, 100];
export const MAX_KOCKA = 20;

// A gyors választás csipjei. A „próba” a Fantasy AGE 3d6 dobása sárkánykockával és Mutatványponttal.
export const GYORS_KOCKAK = [
  { kulcs: 'proba', nev: '3d6 próba', db: 3, oldal: 6 },
  { kulcs: '1d6', nev: '1d6', db: 1, oldal: 6 },
  { kulcs: '2d6', nev: '2d6', db: 2, oldal: 6 },
  { kulcs: 'egyeb', nev: 'Más kocka' }
];

export const kockaJel = (db, oldal) => `${db}d${oldal}`;

// A választott kocka darabszáma és oldala, a megengedett határok közé szorítva.
export function kockaBeallitas(kulcs, egyeb = {}) {
  const gy = GYORS_KOCKAK.find((k) => k.kulcs === kulcs) || GYORS_KOCKAK[0];
  if (gy.kulcs !== 'egyeb') return { kulcs: gy.kulcs, db: gy.db, oldal: gy.oldal, proba: gy.kulcs === 'proba' };
  const db = Math.min(MAX_KOCKA, Math.max(1, Math.round(szam(egyeb.db, 1))));
  const oldal = KOCKA_OLDALAK.includes(szam(egyeb.oldal)) ? szam(egyeb.oldal) : 6;
  return { kulcs: 'egyeb', db, oldal, proba: false };
}

// A módosító beírt szövegből (a valódi mínuszjelet is érti).
export function modositoBol(x) {
  const n = parseInt(szoveg(x).replace('−', '-').trim(), 10);
  return Number.isFinite(n) ? n : 0;
}

// Egy gyorsdobás naplósora és eredménye.
// b: { kampanyId, kocka: kockaBeallitas(…), kockak, modosito, cimke, celertek, kezi, rejtett }
// Visszaad: { dobas (a roll.log adata), osszeg, eredmeny, mutatvanypont, fok, dupla }.
export function gyorsDobas(b) {
  const k = b.kocka || kockaBeallitas('proba');
  const kockak = (b.kockak || []).map((x) => szam(x));
  const modosito = szam(b.modosito);
  const cimke = szoveg(b.cimke).trim();
  const reszek = modosito ? [{ ertek: modosito, eredet: 'Módosító' }] : [];
  const osszeallitas = { bonusz: modosito, reszek };
  if (k.proba) {
    const celertek = szoveg(b.celertek).trim() === '' ? undefined : szam(b.celertek, undefined);
    const ert = probaKiertekel(kockak, modosito, { celertek });
    const dobas = naploDobas({ kampany_id: b.kampanyId, mire: cimke || 'Szabad dobás', kockak, osszeallitas, kiertekeles: ert,
      celertek, tipus: 'szabad', kezi: !!b.kezi, rejtett: !!b.rejtett });
    return { dobas, osszeg: ert.osszeg, eredmeny: ert.eredmeny, mutatvanypont: ert.mutatvanypont, fok: ert.fok, dupla: ert.dupla };
  }
  const jel = kockaJel(k.db, k.oldal);
  const osszeg = kockak.reduce((a, x) => a + x, 0) + modosito;
  const dobas = naploDobas({ kampany_id: b.kampanyId, mire: cimke ? `${cimke} (${jel})` : jel, kockak, osszeallitas,
    kiertekeles: { eredmeny: '', mutatvanypont: 0, fok: '' }, tipus: 'szabad', kezi: !!b.kezi, rejtett: !!b.rejtett,
    extra: { kocka: jel } });
  return { dobas, osszeg, eredmeny: '', mutatvanypont: 0, fok: '', dupla: false };
}

// ---------- Spontán NJK ----------

// A három gyors szerep a könyv szerepeire (Kampányépítő 59–60.) képezve.
export const SPONTAN_SZEREPEK = {
  barat: { nev: 'Barát', szerep: 'barat' },
  ellenfel: { nev: 'Ellenfél', szerep: 'csatlos' },
  semleges: { nev: 'Semleges', szerep: 'szemlelo' }
};

export const SPONTAN_MINTAK = {
  tulajdonsag: { nev: 'Csak tulajdonságok', leiras: 'Rövid NJK (Alapkönyv 105.): néhány tulajdonság, a többi 0. A fókuszok később pótolhatók.' },
  szorny: { nev: 'Bestiáriumi lény', leiras: 'A lény statblokkjának másolata, rögtön harcképes.' },
  sablon: { nev: 'NJK-sablon', leiras: 'A Sablontár egy NJK-jára épül (örökli, amit nem írsz át).' },
  fenyegetes: { nev: 'Fenyegetési szint', leiras: 'A Companion NJK-mintája (104.): a szint Egészségével, a tulajdonságokat te adod meg.' }
};

// A beírt tulajdonságok (csak a számok, −5 és 12 között).
export function tulajdonsagokBol(t) {
  const ki = {};
  TULAJDONSAGOK.forEach((id) => {
    const x = t && t[id];
    if (x === '' || x === null || x === undefined) return;
    const n = modositoBol(x);
    ki[id] = Math.max(-5, Math.min(12, n));
  });
  return ki;
}

// Az új NJK (az npc.save adata). b: { nev, minta, szorny (a Szörnyek sora), alap (a sablon NJK teljes sora), fenyegetes,
// szerep: 'barat' | 'ellenfel' | 'semleges', tulajdonsagok: { tul_…: szám vagy szöveg }, kampanyId, jegyzet }
export function spontanNjk(b) {
  const minta = SPONTAN_MINTAK[b.minta] ? b.minta : 'tulajdonsag';
  const nev = szoveg(b.nev).trim() || (minta === 'szorny' && b.szorny ? szoveg(b.szorny.nev_hu) : '') || (minta === 'sablon' && b.alap ? szoveg(b.alap.nev) : '');
  if (!nev) throw new Error('Adj nevet az NJK-nak.');
  let n;
  if (minta === 'szorny') {
    if (!b.szorny) throw new Error('Válassz lényt a Bestiáriumból.');
    n = njkSzornybol(b.szorny, { nev, fajta: 'statblokk' });
  } else if (minta === 'sablon') {
    if (!b.alap) throw new Error('Válassz NJK-sablont.');
    n = peldany(b.alap, { nev, kampanyok: b.kampanyId ? [b.kampanyId] : [] });
  } else if (minta === 'fenyegetes') {
    const f = FENYEGETESI_SABLONOK.some((s) => s.nev === b.fenyegetes) ? b.fenyegetes : 'Csekély';
    n = njkSablonbol(f, nev);
  } else n = uresNjk({ nev, fajta: 'rovid' });
  if (minta === 'tulajdonsag' || minta === 'fenyegetes') {
    const t = tulajdonsagokBol(b.tulajdonsagok);
    n.adat.statblokk.tulajdonsagok = { ...n.adat.statblokk.tulajdonsagok, ...t };
  }
  n.kampanyok = b.kampanyId ? [b.kampanyId] : [];
  const sz = SPONTAN_SZEREPEK[b.szerep];
  if (sz && SZEREPEK[sz.szerep]) n.adat = { ...n.adat, szereplo: { ...((n.adat && n.adat.szereplo) || {}), szerepek: [sz.szerep] } };
  const jegyzet = szoveg(b.jegyzet).trim();
  if (jegyzet) n.adat = { ...n.adat, szerep: { ...((n.adat && n.adat.szerep) || {}), koncepcio: jegyzet } };
  return n;
}
