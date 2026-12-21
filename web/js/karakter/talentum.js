// 8.4: a talentumok és specializációk gépi hatásai. Az adat a szabályadat `reszletek.gepi` mezőjében van:
//   gepi.passziv: [{ fok, fok_max?, cel, ertek, felt?, opcionalis? }]
//     cel: 'tamadas' | 'sebzes' (fegyverre), 'vedekezes' | 'pancelertek' | 'sebesseg' (a karakterre), 'pajzs' (a pajzs bónusza)
//     felt: a fegyverre szűkít { fegyver: [id], csoport: [id], tavolsagi: true|false }
//     opcionalis: szöveg; a bónusz csak akkor jár, ha a körülmény fennáll (a támadás ablakában csip)
//   gepi.kapcsolo: [{ id, nev_hu, leiras, kizar?, hatasok: [{ fok, fok_max?, cel, ertek, felt?, tul?, fokusz? }] }]
//     aktiválható állapot; a csatában kapcsolóként a résztvevőn, a 8.3 hatásmotorra épül.
// A fok a talentum vagy a specializáció megszerzett fokozata (1 Kezdő, 2 Haladó, 3 Mester).

const szam = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
const alap = (id) => String(id || '').split('~')[0];

const fokban = (x, db) => db >= szam(x.fok, 1) && (x.fok_max === undefined || db <= szam(x.fok_max));

// Illeszkedik-e a feltétel a fegyverre ({ id, csoport, tavolsagi }); feltétel nélkül mindig.
export function feltetelIllik(felt, w) {
  if (!felt) return true;
  const f = w || {};
  if (felt.fegyver && !felt.fegyver.includes(alap(f.id))) return false;
  if (felt.csoport && !felt.csoport.includes(f.csoport)) return false;
  if (felt.tavolsagi !== undefined && !!f.tavolsagi !== !!felt.tavolsagi) return false;
  return true;
}

// A megszerzett talentumokból és specializációkból (karakterszámoló: { elem, db, nev_hu, id }) a gépi hatások.
// reszletekFn: az elem `reszletek` mezője objektumként.
export function gepiBegyujt(elemek, reszletekFn) {
  const passziv = [];
  const kapcsolok = [];
  (elemek || []).forEach((t) => {
    const g = (reszletekFn(t.elem) || {}).gepi;
    if (!g) return;
    (g.passziv || []).filter((p) => fokban(p, t.db)).forEach((p) => {
      passziv.push({ cel: p.cel, ertek: szam(p.ertek), felt: p.felt || null, opcionalis: p.opcionalis || '', eredet: t.nev_hu });
    });
    (g.kapcsolo || []).forEach((k) => {
      const hatasok = (k.hatasok || []).filter((h) => fokban(h, t.db)).map((h) => ({ cel: h.cel, ertek: szam(h.ertek), felt: h.felt || null, tul: h.tul || '', fokusz: h.fokusz || null }));
      if (!hatasok.length) return;
      kapcsolok.push({ id: k.id, forras: t.id, forras_nev: t.nev_hu, nev_hu: k.nev_hu || t.nev_hu, leiras: k.leiras || '', kizar: k.kizar || '', hatasok });
    });
  });
  return { passziv, kapcsolok };
}

// Egy fegyverre feltétel nélkül vagy illeszkedő passzív bónuszok a célhoz: [{ ertek, eredet, opcionalis }]
export function fegyverBonuszok(passziv, cel, w) {
  return (passziv || []).filter((p) => p.cel === cel && feltetelIllik(p.felt, w));
}

export const kapcsoloSzoveg = (k) => (k.hatasok || []).map((h) => `${h.ertek >= 0 ? '+' : '−'}${Math.abs(h.ertek)} ${CEL_NEV[h.cel] || h.cel}${h.felt && h.felt.tavolsagi === false ? ' (közelharc)' : ''}`).join(', ');
const CEL_NEV = { tamadas: 'támadás', sebzes: 'sebzés', vedekezes: 'Védekezés', pancelertek: 'Páncélérték', sebesseg: 'Sebesség', proba: 'próba' };
