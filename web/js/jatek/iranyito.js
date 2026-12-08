// 7.5 DM irányítóközpont: a kereső (Ctrl+K), az oldalfiók elrendezése és a jelenetből javasolt elemek. Tiszta függvények,
// a felület (web/js/app/iranyito.js) és a teszt (tools/teszt/iranyito.mjs) használja. A „Kéznél” lista az alkalom adatában
// él (web/js/kampany/alkalom.js, kezenel). Terv: claude/jatekkozben-terv.md, „7.5”.

const obj = (x) => (x && typeof x === 'object' && !Array.isArray(x) ? x : {});
const lista = (x) => (Array.isArray(x) ? x : []);
const szoveg = (x) => (x === null || x === undefined ? '' : String(x));

// Ékezet és kis-nagybetű nélküli alak (a keresés és az összevetés).
export const ekezetNelkul = (s) => szoveg(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// ---------- Kereső ----------

// A találatok csoportjai a felugró ablak csipjein, ebben a sorrendben.
export const CSOPORTOK = [
  { kulcs: 'elokeszites', nev: 'Előkészítés' },
  { kulcs: 'njk', nev: 'NJK-tár' },
  { kulcs: 'bestiarium', nev: 'Bestiárium' },
  { kulcs: 'hosok', nev: 'Hősök és összecsapások' },
  { kulcs: 'anyagok', nev: 'Anyagok' }
];

// Egy keresősor: { forras, id, nev, tipusNev, alcim, csoport, elol? } és a keresés kulcsa. elol: a jelenetben szereplő,
// az aktuális jelenet stb., azonos illeszkedésnél előrébb kerül. masNevek: például a lény angol neve.
export function keresoSor(s) {
  const o = obj(s);
  return { ...o, kulcs: o.forras + ':' + o.id, kereso: ekezetNelkul(o.nev), masKereso: lista(o.masNevek).map(ekezetNelkul) };
}

// Az illeszkedés foka (kisebb a jobb), vagy −1, ha nem illik. Minden szónak benne kell lennie a névben (vagy egy másik
// nevében); a fok az egész kérdésből: 0 pontos egyezés, 1 a név eleje, 2 egy szó eleje, 3 bárhol, 4 csak más névben.
export function illeszkedes(sor, kerdes) {
  const k = ekezetNelkul(kerdes).trim().replace(/\s+/g, ' ');
  if (!k) return -1;
  const szavak = k.split(' ');
  const nev = sor.kereso || '';
  const mind = (t) => szavak.every((w) => t.includes(w));
  if (mind(nev)) {
    if (nev === k) return 0;
    if (nev.startsWith(k)) return 1;
    if ((' ' + nev).includes(' ' + szavak[0])) return 2;
    return 3;
  }
  return (sor.masKereso || []).some(mind) ? 4 : -1;
}

// Keresés a sorokban. csoport: csak ebben a csoportban ('' vagy 'mind': mindben). Visszaad: { talalatok (rendezve, legfeljebb
// max), szamok: { mind, <csoport>: n } }.
export function keres(sorok, kerdes, { csoport = '', max = 60 } = {}) {
  const szamok = { mind: 0 };
  CSOPORTOK.forEach((c) => { szamok[c.kulcs] = 0; });
  const illo = [];
  lista(sorok).forEach((s, i) => {
    const f = illeszkedes(s, kerdes);
    if (f < 0) return;
    szamok.mind++;
    szamok[s.csoport] = (szamok[s.csoport] || 0) + 1;
    if (!csoport || csoport === 'mind' || s.csoport === csoport) illo.push({ s, f, i });
  });
  illo.sort((a, b) => a.f - b.f || (b.s.elol ? 1 : 0) - (a.s.elol ? 1 : 0) || szoveg(a.s.nev).localeCompare(szoveg(b.s.nev), 'hu') || a.i - b.i);
  return { talalatok: illo.slice(0, max).map((x) => x.s), szamok };
}

// A találatok csoportonként (a CSOPORTOK sorrendjében), csoporton belül a keres() sorrendjében.
export function csoportosit(talalatok) {
  return CSOPORTOK.map((c) => ({ ...c, sorok: lista(talalatok).filter((s) => s.csoport === c.kulcs) })).filter((c) => c.sorok.length);
}

// Az elem útvonala az ősein át („1. kaland › 2. rész”), az elem neve nélkül. nev: (elem) => név.
export function utvonal(e, ix, nev, max = 6) {
  const ki = [];
  let x = e && e.szulo_id ? ix.get(e.szulo_id) : null;
  const latott = new Set();
  while (x && ki.length < max && !latott.has(x.id)) {
    latott.add(x.id);
    ki.unshift(nev(x));
    x = x.szulo_id ? ix.get(x.szulo_id) : null;
  }
  return ki.join(' › ');
}

// A keresőben és a fiókban mutatott elemek: kampány- és világelemek (a sablon csak alap, a kampánykeret külön oldal).
export const keresheto = (e) => !!e && e.aktiv !== false && e.tipus !== 'keret' && !!(e.kampany_id || e.vilag_id);

// ---------- A jelenetből javasolt elemek ----------

// A jelenet szereplői (NJK, lény), összecsapása és kapcsolatai (helyszín, jutalom, szereplő), a már kitűzöttek nélkül.
// feloldo(id, tipus): { forras, id, nev, tipus } vagy null (tipus: 'njk' | 'szorny' | 'osszecsapas' | '' az ismeretlen
// azonosítóhoz). Legfeljebb max elem, a megadott sorrendben, ismétlés nélkül.
export function jelenetJavaslatai({ jelenetId, megj, kapcsolatok, kituzott = [], feloldo, max = 8 }) {
  if (!jelenetId) return [];
  const m = obj(megj);
  const jeloltek = [];
  lista(m.lenyek).forEach((l) => { if (l && l.ref_id && (l.forras === 'njk' || l.forras === 'szorny')) jeloltek.push([l.ref_id, l.forras]); });
  if (m.osszecsapas_id) jeloltek.push([m.osszecsapas_id, 'osszecsapas']);
  lista(kapcsolatok).forEach((k) => {
    if (!k || k.aktiv === false) return;
    if (k.honnan === jelenetId && k.tipus !== 'kovetkezik') jeloltek.push([k.hova, '']);
    else if (k.hova === jelenetId && k.tipus !== 'kovetkezik' && k.tipus !== 'feltetele') jeloltek.push([k.honnan, '']);
  });
  const kint = new Set(lista(kituzott).map((t) => t.forras + ':' + t.id));
  const ki = [];
  const latott = new Set();
  for (const [id, tipus] of jeloltek) {
    if (ki.length >= max) break;
    const t = feloldo(id, tipus);
    if (!t) continue;
    const k = t.forras + ':' + t.id;
    if (latott.has(k) || kint.has(k)) continue;
    latott.add(k);
    ki.push(t);
  }
  return ki;
}

// ---------- Az oldalfiók ----------

export const FIOK = { alap: 420, min: 320, max: 640, jelenetMin: 560, tablet: 1024, res: 24 };

// A fiók szélessége a korlátok közt (ismeretlen értéknél az alap).
export function fiokSzelesseg(x) {
  const n = Number(x);
  if (!Number.isFinite(n) || n <= 0) return FIOK.alap;
  return Math.round(Math.min(FIOK.max, Math.max(FIOK.min, n)));
}

// Hogyan nyílik a fiók: 'lap' (1024 px alatt teljes szélességű alsó lap), 'mellette' (ha a sáv, a jelenet legalább 560 px-e
// és a fiók elfér), különben 'folotte' (a középső terület fölé, árnyékkal). ablak: az ablak szélessége, terulet: a rács
// szélessége, sav: a bal sáv szélessége.
export function fiokMod({ ablak, terulet, sav, szel }) {
  if (Number(ablak) < FIOK.tablet) return 'lap';
  return Number(terulet) >= Number(sav) + FIOK.jelenetMin + fiokSzelesseg(szel) + 2 * FIOK.res ? 'mellette' : 'folotte';
}

// A fiók előzménye: a verem tetején a látszó nézet. Egy nézet: { tipus: 'eszkoz', kulcs } vagy { tipus: 'elem', forras, id }.
export const nezetKulcs = (n) => (obj(n).tipus === 'eszkoz' ? 'eszkoz:' + n.kulcs : 'elem:' + obj(n).forras + ':' + obj(n).id);
export function fiokLep(verem, nezet, { uj = false } = {}) {
  const v = uj ? [] : lista(verem);
  if (v.length && nezetKulcs(v[v.length - 1]) === nezetKulcs(nezet)) return v;
  return v.concat([nezet]).slice(-20);
}
export const fiokVissza = (verem) => lista(verem).slice(0, -1);
