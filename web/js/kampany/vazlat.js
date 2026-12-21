// Kampányépítő, 9.1: vázlat beillesztése. A vázlatnyelv egyszerű, telefonon is írható szöveg, amelyből az app elemeket,
// kapcsolatokat és fájllistát készít (AI nélkül). Tiszta függvények, a felület (app/epito_vazlat.js) és a teszt
// (tools/teszt/vazlat.mjs) is használja. Terv: claude/konnyitett-epites-terv.md.
//
// Sor eleji jelek:
//   # Kaland: Név            ## Rész: Név            ### Jelenet: Név [típus, típus] @Helyszín !NJK !NJK
//   @@ Helyszín: Név (fajta) < Szülő helyszín          !! NJK: Név
//   > felolvasandó szöveg (több sor is lehet)
//   kulcs: érték            (a kulcsok a típusonként lent; az ékezet és a kis-nagybetű nem számít)
//     behúzott sor          (az előző érték folytatása)
//   fájl: név.pdf [kiosztható, térkép, 12. oldal]
//   kapcsolat: Név -> Név: típus [megjegyzés]
//   // megjegyzés (kimarad)
// Az elemek név és típus szerint párosulnak a meglévőkkel; az NJK-k csak meglévők lehetnek (az NJK-t az NJK-tár hozza létre).
import { ujElem, mezoBeallit, megjelenitett, nev as elemNev, ellenoriz as elemEllenoriz, index, szint } from './elem.js';
import { KAPCSOLAT_TIPUSOK, ellenoriz as kapcsolatEllenoriz } from './kapcsolat.js';
import { FORMATUMOK, JELLEGEK, RESZ_SZEREPEK, NJK_SZEREPEK } from './kaland.js';
import { JELENET_TIPUSOK, NEHEZSEGEK } from './jelenet.js';
import { FAJTAK, SZEREPEK as HELY_SZEREPEK, FOKUSZOK } from './helyszin.js';

const lista = (x) => (Array.isArray(x) ? x : []);
const ures = (x) => x === undefined || x === null || x === '' || (Array.isArray(x) && !x.length);

// Az összehasonlításhoz: kisbetű, ékezet nélkül, felesleges szóközök nélkül.
export function egyszerusit(s) {
  return String(s === undefined || s === null ? '' : s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
}
const tomor = (s) => egyszerusit(s).replace(/[^a-z0-9]/g, '');

// Felsorolás értékének feloldása: kulcs, megnevezés vagy a megnevezés első szava szerint. Üres, ha nincs találat.
function felold(ertek, tabla, nevek) {
  const t = tomor(ertek);
  if (!t) return '';
  for (const [kulcs, x] of Object.entries(tabla)) {
    const jeloltek = [kulcs, ...(nevek ? nevek(x) : [x && x.nev ? x.nev : typeof x === 'string' ? x : ''])];
    if (jeloltek.some((j) => j && (tomor(j) === t || tomor(String(j).split(/[\s(]+/)[0]) === t))) return kulcs;
  }
  return '';
}
const szamosz = (s) => String(s || '').split(/[,;]/).map((x) => x.trim()).filter(Boolean);

// ---------- A kulcsok típusonként ----------
// mod: 'szoveg' (ismételve összefűzve), 'lista' (vesszővel), 'enum' (tabla), 'enumlista', 'konfliktus' (cel, akadaly, miert), 'megoldas' (ismételhető)
const KOZOS = {
  osszefoglalo: { mezo: 'osszefoglalo' }, leiras: { mezo: 'leiras' }, felolvasando: { mezo: 'felolvasando' },
  titok: { mezo: 'titkok' }, titkok: { mezo: 'titkok' }, cimke: { mezo: 'cimkek', mod: 'lista' }, cimkek: { mezo: 'cimkek', mod: 'lista' },
  forras: { mezo: 'forras' }, oldal: { mezo: 'oldal' }, allapot: { mezo: 'allapot', mod: 'allapot' }
};
const MEZOK = {
  kaland: {
    ...KOZOS,
    horog: { mezo: 'horog' }, konfliktus: { mezo: 'konfliktus' }, cel: { mezo: 'cel' }, megoldas: { mezo: 'megoldas' }, hangulat: { mezo: 'hangulat' },
    tema: { mezo: 'temak', mod: 'lista' }, temak: { mezo: 'temak', mod: 'lista' },
    formatum: { mezo: 'formatum', mod: 'enum', tabla: FORMATUMOK }, jelleg: { mezo: 'jelleg', mod: 'enum', tabla: JELLEGEK },
    jatekosok: { mezo: 'jatekosok' }, befolyas: { mezo: 'befolyas' }, letere: { mezo: 'letere' }, jutalmak: { mezo: 'jutalmak' }
  },
  resz: { ...KOZOS, szerep: { mezo: 'szerep', mod: 'enum', tabla: RESZ_SZEREPEK } },
  jelenet: {
    ...KOZOS,
    tet: { mezo: 'tet' }, tortenetben: { mezo: 'tortenetben' },
    cel: { mezo: 'konfliktusok', mod: 'konfliktus', resz: 'cel' }, akadaly: { mezo: 'konfliktusok', mod: 'konfliktus', resz: 'akadaly' },
    miert: { mezo: 'konfliktusok', mod: 'konfliktus', resz: 'miert' },
    megoldas: { mezo: 'megoldasok', mod: 'megoldas' }, siker: { mezo: 'siker' }, kudarc: { mezo: 'kudarc' },
    nehezseg: { mezo: 'nehezseg', mod: 'enum', tabla: NEHEZSEGEK }, kincs: { mezo: 'kincs' }, targyak: { mezo: 'targyak' },
    reszletek: { mezo: 'fontos_reszletek' }, fontos_reszletek: { mezo: 'fontos_reszletek' }
  },
  helyszin: {
    ...KOZOS,
    koncepcio: { mezo: 'koncepcio' }, eredeti_cel: { mezo: 'eredeti_cel' }, mai_allapot: { mezo: 'mai_allapot' }, vezetes: { mezo: 'vezetes' },
    friss_esemenyek: { mezo: 'friss_esemenyek' }, fizikai: { mezo: 'fizikai' }, elhelyezes: { mezo: 'elhelyezes' }, meret: { mezo: 'meret' },
    terep: { mezo: 'terep' }, szokasok: { mezo: 'szokasok' },
    szerep: { mezo: 'szerepek', mod: 'enumlista', tabla: HELY_SZEREPEK }, fokusz: { mezo: 'fokusz', mod: 'enumlista', tabla: FOKUSZOK }
  },
  njk: {
    szerep: { mezo: 'szerep', mod: 'enum', tabla: NJK_SZEREPEK, nevek: (x) => [x.egyes, x.nev] }, jegyzet: { mezo: 'jegyzet' },
    // az NJK saját, kvalitatív adatai (9.5): az NJK-tár „szerep” blokkjába kerülnek (adat.szerep.*)
    koncepcio: { mezo: 'nk_koncepcio' }, megjelenes: { mezo: 'nk_megjelenes' }, motivacio: { mezo: 'nk_motivacio' },
    nyilvanos: { mezo: 'nk_nyilvanos' }, titkok: { mezo: 'nk_titkok' }, titok: { mezo: 'nk_titkok' },
    kapcsolatok: { mezo: 'nk_kapcsolatok' },
    // a teljes NJK-lap kulcsai (9.6): a nyers szöveg az adat.sb_* mezőkben marad, az `njk_vazlat.js` építi belőle a statblokkot
    fajta: { mezo: 'sb_fajta' }, fenyegetes: { mezo: 'sb_fenyegetes' }, alap: { mezo: 'sb_alap' }, tulajdonsagok: { mezo: 'sb_tulajdonsagok' },
    fokuszok: { mezo: 'sb_fokuszok' }, talentumok: { mezo: 'sb_talentumok' }, tamadas: { mezo: 'sb_tamadas' }, tamadasok: { mezo: 'sb_tamadas' },
    varazslatok: { mezo: 'sb_varazslatok' }, kepessegek: { mezo: 'sb_kepessegek' }, egeszseg: { mezo: 'sb_egeszseg' }, vedekezes: { mezo: 'sb_vedekezes' },
    sebesseg: { mezo: 'sb_sebesseg' }, pancelertek: { mezo: 'sb_pancelertek' }, magiapont: { mezo: 'sb_magiapont' }, varazsero: { mezo: 'sb_varazsero' }, dm_jegyzet: { mezo: 'nk_dm_jegyzet' }, dm: { mezo: 'nk_dm_jegyzet' }, 'dm-jegyzet': { mezo: 'nk_dm_jegyzet' }
  }
};
export const NJK_KVAL = ['koncepcio', 'megjelenes', 'motivacio', 'nyilvanos', 'titkok', 'kapcsolatok', 'dm_jegyzet'];
// Az NJK kvalitatív mezői a beolvasott adatból: csak a kitöltöttek.
export function njkKvalitativ(adat) {
  const ki = {};
  NJK_KVAL.forEach((k) => { const v = adat && typeof adat['nk_' + k] === 'string' ? adat['nk_' + k].trim() : ''; if (v) ki[k] = v; });
  return ki;
}
// A meglévő NJK szerep blokkja és a vázlat mezői: csak az üres mezők töltődnek (feluliras: a kitöltöttek is).
// Visszaad: { szerep, valtozott: [kulcsok] }; a szerep új objektum.
export function njkSzerepEgyesites(regi, kval, feluliras = false) {
  const szerep = { ...(regi && typeof regi === 'object' ? regi : {}) };
  const valtozott = [];
  Object.keys(kval || {}).forEach((k) => {
    const mai = typeof szerep[k] === 'string' ? szerep[k].trim() : '';
    if (mai && !feluliras) return;
    if (mai === kval[k]) return;
    szerep[k] = kval[k];
    valtozott.push(k);
  });
  return { szerep, valtozott };
}
const kulcsNev = (k) => egyszerusit(k).replace(/ /g, '_');

// Helyes írású kulcslista a hibaüzenethez.
export const KULCSOK = Object.fromEntries(Object.entries(MEZOK).map(([t, m]) => [t, Object.keys(m)]));

// ---------- Beolvasás ----------
// Visszaad: { elemek: [{ kulcs, tipus, nev, adat, szuloKulcs, sor, ...}], njkk: [...], kapcsolatok: [...], fajlok: [...], hibak: [{ sor, szoveg }] }
export function beolvas(szoveg) {
  const ki = { elemek: [], njkk: [], kapcsolatok: [], fajlok: [], hibak: [] };
  const sorok = String(szoveg || '').replace(/\r\n?/g, '\n').split('\n');
  let db = 0;
  let kaland = null; let resz = null; let aktualis = null; let utolso = null; // utolso: { cel, kulcs } a behúzott folytatáshoz
  const hiba = (sor, t) => ki.hibak.push({ sor, szoveg: t });

  // A „Típus:” előtag opcionális, de csak kettősponttal törlődik (a „Kalandorok” nevű kaland nem veszti el a nevét).
  const nevSzoveg = (s, elotag) => {
    const re = new RegExp('^\\s*(?:' + elotag + ')\\s*:\\s*', 'i');
    return String(s).replace(re, '').trim();
  };
  const uj = (tipus, nev, sor, extra) => {
    const e = { kulcs: 'v' + (++db), tipus, nev, adat: { nev }, szuloKulcs: '', sor, ...extra };
    if (tipus === 'njk') { e.adat = {}; ki.njkk.push(e); } else ki.elemek.push(e);
    return e;
  };

  sorok.forEach((nyers, i) => {
    const sor = i + 1;
    if (!nyers.trim()) { utolso = null; return; }
    const s = nyers.trim();
    if (s.startsWith('//')) return;

    // behúzott folytatás
    if (/^\s/.test(nyers) && utolso && !s.startsWith('>')) {
      utolso.ertek = utolso.ertek + '\n' + s;
      utolso.alkalmaz();
      return;
    }
    utolso = null;

    let m;
    if ((m = /^###\s*(.*)$/.exec(s))) {
      let fej = nevSzoveg(m[1], 'jelenet');
      const tipusok = [];
      const helyek = []; const nj = [];
      // [típusok] @Helyszín !NJK (a név a jelek előtt)
      fej = fej.replace(/\[([^\]]*)\]/g, (_, t) => { szamosz(t).forEach((x) => tipusok.push(x)); return ''; });
      const reszek = fej.split(/(?=\s[@!])/);
      const nevRes = reszek.shift().trim();
      reszek.forEach((r) => { const t = r.trim(); if (t[0] === '@') helyek.push(t.slice(1).trim()); else if (t[0] === '!') nj.push(t.slice(1).trim()); });
      if (!nevRes) { hiba(sor, 'A jelenetnek nincs neve.'); return; }
      const szulo = resz || kaland;
      if (!szulo) hiba(sor, 'A jelenet előtt kell egy „# Kaland” vagy „## Rész” sor, ezért kaland nélkül marad.');
      const e = uj('jelenet', nevRes, sor, { szuloKulcs: szulo ? szulo.kulcs : '', helyszinNevek: helyek.filter(Boolean), njkNevek: nj.filter(Boolean) });
      const feloldott = [];
      tipusok.forEach((t) => { const k = felold(t, JELENET_TIPUSOK); if (k) feloldott.push(k); else hiba(sor, 'Ismeretlen jelenettípus: ' + t + '.'); });
      if (feloldott.length) e.adat.tipusok = Array.from(new Set(feloldott));
      aktualis = e;
      return;
    }
    if ((m = /^##\s*(.*)$/.exec(s))) {
      const n = nevSzoveg(m[1], 'rész|resz');
      if (!n) { hiba(sor, 'A résznek nincs neve.'); return; }
      if (!kaland) hiba(sor, 'A rész előtt kell egy „# Kaland” sor, ezért kaland nélkül marad.');
      resz = uj('resz', n, sor, { szuloKulcs: kaland ? kaland.kulcs : '' });
      aktualis = resz;
      return;
    }
    if ((m = /^#\s*(.*)$/.exec(s))) {
      const n = nevSzoveg(m[1], 'kaland');
      if (!n) { hiba(sor, 'A kalandnak nincs neve.'); return; }
      kaland = uj('kaland', n, sor);
      resz = null;
      aktualis = kaland;
      return;
    }
    if ((m = /^@@\s*(.*)$/.exec(s))) {
      let fej = nevSzoveg(m[1], 'helyszín|helyszin');
      let szulo = '';
      const kisebb = fej.indexOf('<');
      if (kisebb >= 0) { szulo = fej.slice(kisebb + 1).trim(); fej = fej.slice(0, kisebb).trim(); }
      let fajta = '';
      const fm = /\(([^)]*)\)\s*$/.exec(fej);
      if (fm) {
        fajta = felold(fm[1], FAJTAK);
        if (fajta) fej = fej.slice(0, fm.index).trim(); // ismeretlen fajtánál a zárójel a név része marad
      }
      if (!fej) { hiba(sor, 'A helyszínnek nincs neve.'); return; }
      const e = uj('helyszin', fej, sor, { szuloNev: szulo });
      if (fajta) e.adat.fajta = fajta;
      aktualis = e;
      return;
    }
    if ((m = /^!!\s*(.*)$/.exec(s))) {
      const n = nevSzoveg(m[1], 'njk');
      if (!n) { hiba(sor, 'Az NJK-nak nincs neve.'); return; }
      aktualis = uj('njk', n, sor, { kalandKulcs: kaland ? kaland.kulcs : '' });
      return;
    }
    if (s.startsWith('>')) {
      if (!aktualis || aktualis.tipus === 'njk') { hiba(sor, 'A felolvasandó szöveg (>) elé kell egy elem.'); return; }
      const t = s.replace(/^>\s?/, '');
      aktualis.adat.felolvasando = aktualis.adat.felolvasando === undefined ? t : aktualis.adat.felolvasando + '\n' + t;
      return;
    }

    // kulcs: érték
    m = /^([^:]{1,40}?)\s*:\s*(.*)$/.exec(s);
    if (!m) { hiba(sor, 'Ismeretlen sor, nem „kulcs: érték” alakú.'); return; }
    const kulcs = kulcsNev(m[1]);
    const ertek = m[2];
    if (kulcs === 'fajl') {
      if (!aktualis || aktualis.tipus === 'njk') { hiba(sor, 'A fájl sor elé kell egy elem (kaland, rész, jelenet vagy helyszín).'); return; }
      const jm = /^(.*?)\s*\[([^\]]*)\]\s*$/.exec(ertek);
      const fnev = (jm ? jm[1] : ertek).trim();
      if (!fnev) { hiba(sor, 'A fájl sorban nincs fájlnév.'); return; }
      const jelolok = { kioszthato: false, terkep: false, oldal: '' };
      szamosz(jm ? jm[2] : '').forEach((j) => {
        const t = tomor(j);
        if (t === 'kiosztható' || t === 'kioszthato') jelolok.kioszthato = true;
        else if (t === 'terkep') jelolok.terkep = true;
        else if (/^\d+/.test(t)) jelolok.oldal = (/\d+/.exec(t) || [''])[0];
        else hiba(sor, 'Ismeretlen fájljelölő: ' + j + '.');
      });
      ki.fajlok.push({ nev: fnev, jelolok, gazdaKulcs: aktualis.kulcs, sor });
      return;
    }
    if (kulcs === 'kapcsolat') {
      const km = /^(.+?)\s*->\s*(.+?)\s*:\s*([^\[]+?)\s*(?:\[([^\]]*)\])?\s*$/.exec(ertek);
      if (!km) { hiba(sor, 'A kapcsolat alakja: „kapcsolat: Név -> Név: típus”.'); return; }
      const tipus = felold(km[3], KAPCSOLAT_TIPUSOK, (x) => [x.nev, x.forditott]);
      if (!tipus) { hiba(sor, 'Ismeretlen kapcsolattípus: ' + km[3].trim() + '.'); return; }
      ki.kapcsolatok.push({ honnanNev: km[1].trim(), hovaNev: km[2].trim(), tipus, megjegyzes: (km[4] || '').trim(), sor });
      return;
    }
    if (!aktualis) { hiba(sor, 'Az érték előtt kell egy elem (#, ##, ###, @@ vagy !! sor).'); return; }
    const def = (MEZOK[aktualis.tipus] || {})[kulcs];
    if (!def) { hiba(sor, 'Ismeretlen kulcs ennél a típusnál (' + aktualis.tipus + '): ' + m[1].trim() + '.'); return; }
    const cel = aktualis;
    const allit = { ertek, alkalmaz: null };
    allit.alkalmaz = () => alkalmaz(cel, def, allit, sor, hiba);
    allit.alkalmaz();
    utolso = allit;
  });
  return ki;
}

// Egy kulcs értékének beírása az elem adatába. A behúzott folytatás újra lefuttatja (nem halmoz, mert az értéket újraszámolja).
function alkalmaz(e, def, allit, sor, hiba) {
  const ertek = allit.ertek;
  const mezo = def.mezo;
  if (def.mod === 'enum') {
    const k = felold(ertek, def.tabla, def.nevek);
    if (!k) { hiba(sor, 'Ismeretlen érték: ' + ertek.trim() + '.'); return; }
    e.adat[mezo] = k;
  } else if (def.mod === 'enumlista') {
    const ok = [];
    szamosz(ertek).forEach((x) => { const k = felold(x, def.tabla); if (k) ok.push(k); else hiba(sor, 'Ismeretlen érték: ' + x + '.'); });
    if (ok.length) e.adat[mezo] = Array.from(new Set(ok));
  } else if (def.mod === 'lista') {
    e.adat[mezo] = szamosz(ertek);
  } else if (def.mod === 'allapot') {
    const t = tomor(ertek);
    if (t !== 'vazlat' && t !== 'kesz') { hiba(sor, 'Az állapot „vázlat” vagy „kész” lehet.'); return; }
    e.adat[mezo] = t;
  } else if (def.mod === 'konfliktus') {
    const k = lista(e.adat.konfliktusok)[0] || { id: 'kf1', cel: '', akadaly: '', miert: '' };
    k[def.resz] = ertek.trim();
    e.adat.konfliktusok = [k];
  } else if (def.mod === 'megoldas') {
    const l = lista(e.adat.megoldasok).slice();
    // ismételhető kulcs: új sor új megoldás; a behúzott folytatás az utolsót frissíti
    if (allit.index === undefined) { allit.index = l.length; l.push({ id: 'mo' + (l.length + 1), mod: '', szoveg: '', konfliktus_id: '' }); }
    l[allit.index] = { ...l[allit.index], szoveg: ertek.trim() };
    e.adat.megoldasok = l;
    // a megoldás a folytatást is elfogadja
    allit.folytat = true;
  } else {
    // szöveges mező: az ismételt kulcs új sorban fűződik hozzá (titok: kétszer), a folytatás az utolsó sort frissíti
    if (allit.elozo === undefined) allit.elozo = e.adat[mezo] === undefined ? '' : e.adat[mezo];
    const uj_ = ertek.trim();
    e.adat[mezo] = allit.elozo ? allit.elozo + '\n' + uj_ : uj_;
  }
}

// ---------- Párosítás és terv ----------
export const NJK_UJ = 'njk_uj:';
const kulcsOf = (tipus, nev) => tipus + '|' + egyszerusit(nev);

// ctx: { elemek (minden ismert elem), njkk: [{ id, nev }], kapcsolatok, cel: { vilag_id, kampany_id }, ujId(elotag) }
// dontesek: { [kulcs]: 'uj' | 'meglevo' | 'kihagy' } (alapból: meglévő, ha van); opciok: { feluliras }.
export function terv(beolvasott, ctx, dontesek, opciok) {
  let d = dontesek || {};
  const o = opciok || {};
  const cel = { vilag_id: (ctx.cel && ctx.cel.vilag_id) || '', kampany_id: (ctx.cel && ctx.cel.kampany_id) || '' };
  const szintCel = cel.kampany_id ? 'kampany' : cel.vilag_id ? 'vilag' : 'sablon';
  const mind = lista(ctx.elemek);
  const sajat = mind.filter((e) => e.aktiv !== false && szint(e) === szintCel
    && (szintCel === 'kampany' ? e.kampany_id === cel.kampany_id : szintCel === 'vilag' ? e.vilag_id === cel.vilag_id : true));
  const ixMind = index(mind);
  const figyelmeztetesek = [];
  const hibak = beolvasott.hibak.map((h) => ({ ...h }));
  const sorok = [];
  const dontott = new Map(); // kulcs -> { id, elem, meglevo, tipus, nev }
  const utolsoSorrend = new Map(); // szülő azonosító -> az utolsó kiosztott sorrend

  const sorrendSzulohoz = (szuloId) => {
    if (!utolsoSorrend.has(szuloId)) {
      const max = sajat.concat(mind).filter((x) => (x.szulo_id || '') === szuloId).reduce((m, x) => Math.max(m, Number(x.sorrend) || 0), 0);
      utolsoSorrend.set(szuloId, max);
    }
    const kov = utolsoSorrend.get(szuloId) + 10;
    utolsoSorrend.set(szuloId, kov);
    return kov;
  };

  // a szülő helyszín neve szerint a már döntött helyszínek közül vagy a meglévők közül
  const helyszinNevre = (nev) => {
    const t = egyszerusit(nev);
    for (const x of dontott.values()) if (x.tipus === 'helyszin' && egyszerusit(x.nev) === t && x.id) return x;
    const m = sajat.find((x) => x.tipus === 'helyszin' && egyszerusit(elemNev(x, ixMind)) === t);
    return m ? { id: m.id, tipus: 'helyszin', nev: elemNev(m, ixMind), elem: m, meglevo: true } : null;
  };

  const mentendok = []; // a mentendő elemek sorrendben (szülő előbb)
  // Ismeretlen @Helyszín: vázlat állapotú üres helyszín (opciok.letrehoz). Az azonos nevek egy elemet kapnak.
  const autoHelyek = new Map();
  const autoHelyszin = (nev, sor) => {
    const k = egyszerusit(nev);
    if (autoHelyek.has(k)) return autoHelyek.get(k);
    const id = ctx.ujId('el');
    const n = ujElem('helyszin', { ...cel, szulo_id: '', sorrend: sorrendSzulohoz('') }, id, nev);
    n.adat = { ...n.adat, fajta: 'hely' };
    const x = { id, tipus: 'helyszin', nev, elem: n, meglevo: false };
    dontott.set('auto:' + k, x);
    autoHelyek.set(k, x);
    mentendok.push(n);
    sorok.push({ kulcs: 'auto:' + k, tipus: 'helyszin', nev, sor, szuloKulcs: '', dontes: 'uj', van_meglevo: false, tobb: false, valtozas: ['vázlat'], hiba: '', elem: n, id, auto: true });
    return x;
  };
  // A beolvasási sorrend már szülő-előbbi (a ## a # után, a ### a ## után), a helyszínek egymás közt a szülő nevével oldódnak: két menet
  const sorrendben = beolvasott.elemek.slice();
  const kesz = new Set();
  const feldolgoz = (e) => {
    if (kesz.has(e.kulcs)) return;
    kesz.add(e.kulcs);
    const szuloDontes = e.szuloKulcs ? dontott.get(e.szuloKulcs) : null;
    const szuloId = szuloDontes ? szuloDontes.id : '';
    if (szuloDontes && szuloDontes.kihagyva) d = { ...d, [e.kulcs]: 'kihagy' }; // kihagyott szülő alól a gyerekek is kimaradnak
    if (e.tipus === 'helyszin' && e.szuloNev) {
      const szuloElem = sorrendben.find((x) => x.tipus === 'helyszin' && x.kulcs !== e.kulcs && egyszerusit(x.nev) === egyszerusit(e.szuloNev));
      if (szuloElem) feldolgoz(szuloElem);
    }
    let szuloIdVegleges = szuloId;
    if (e.tipus === 'helyszin' && e.szuloNev) {
      const sz = helyszinNevre(e.szuloNev);
      if (sz) szuloIdVegleges = sz.id; else figyelmeztetesek.push({ sor: e.sor, szoveg: 'A szülő helyszín nem található: ' + e.szuloNev + '. A helyszín a fa gyökerébe kerül.' });
    }
    // meglévő jelöltek
    let jeloltek = sajat.filter((x) => x.tipus === e.tipus && egyszerusit(elemNev(x, ixMind)) === egyszerusit(e.nev));
    if (e.tipus === 'resz' || e.tipus === 'jelenet') jeloltek = jeloltek.filter((x) => szuloIdVegleges && x.szulo_id === szuloIdVegleges);
    else if (jeloltek.length > 1 && szuloIdVegleges) { const sz = jeloltek.filter((x) => x.szulo_id === szuloIdVegleges); if (sz.length) jeloltek = sz; }
    const meglevo = jeloltek[0] || null;
    const tobb = jeloltek.length > 1;
    const dontes = d[e.kulcs] || (meglevo ? 'meglevo' : 'uj');
    const sorLeiro = { kulcs: e.kulcs, tipus: e.tipus, nev: e.nev, sor: e.sor, szuloKulcs: e.szuloKulcs, dontes, van_meglevo: !!meglevo, tobb, valtozas: [], hiba: '', elem: null, id: '' };
    sorok.push(sorLeiro);
    if (dontes === 'kihagy') { dontott.set(e.kulcs, { id: '', tipus: e.tipus, nev: e.nev, kihagyva: true }); return; }
    if (dontes === 'meglevo' && meglevo) {
      const ix = index(mind);
      let x = meglevo;
      const mai = megjelenitett(x, ix);
      Object.entries(e.adat).forEach(([mezo, ertek]) => {
        if (mezo === 'nev') return;
        if (!o.feluliras && !ures(mai[mezo])) return;
        const reg = JSON.stringify(mai[mezo] === undefined ? null : mai[mezo]);
        if (reg === JSON.stringify(ertek)) return;
        x = mezoBeallit(x, mezo, ertek, ix);
        sorLeiro.valtozas.push(mezo);
      });
      sorLeiro.id = x.id;
      sorLeiro.elem = sorLeiro.valtozas.length ? x : null;
      sorLeiro.meglevo = meglevo;
      dontott.set(e.kulcs, { id: x.id, tipus: e.tipus, nev: e.nev, elem: x, meglevo: true });
      if (sorLeiro.elem) mentendok.push(x);
      return;
    }
    // új elem
    const id = ctx.ujId('el');
    const n = ujElem(e.tipus, { ...cel, szulo_id: szuloIdVegleges, sorrend: sorrendSzulohoz(szuloIdVegleges) }, id, e.nev);
    n.adat = { ...n.adat, ...e.adat, nev: e.nev };
    if (!n.adat.allapot) n.adat.allapot = 'vazlat';
    sorLeiro.id = id;
    sorLeiro.elem = n;
    sorLeiro.valtozas = Object.keys(e.adat).filter((k) => k !== 'nev');
    dontott.set(e.kulcs, { id, tipus: e.tipus, nev: e.nev, elem: n, meglevo: false });
    mentendok.push(n);
  };
  sorrendben.forEach(feldolgoz);

  // NJK-k (csak meglévők) és a kaland NJK-listája
  const njkNevre = (nev) => lista(ctx.njkk).find((n) => egyszerusit(n.nev) === egyszerusit(nev)) || null;
  // Ismeretlen NJK (opciok.letrehoz): üres NJK jön létre az NJK-tárban; addig helyőrző azonosító jelzi (NJK_UJ előtag).
  const njkUjak = new Map();
  const njkVagyUj = (nev) => {
    const t = njkNevre(nev);
    if (t || !o.letrehoz) return t;
    const k = egyszerusit(nev);
    if (!njkUjak.has(k)) njkUjak.set(k, { id: NJK_UJ + k, nev: String(nev).trim() });
    return njkUjak.get(k);
  };
  const njkSorok = beolvasott.njkk.map((n) => {
    const t = njkVagyUj(n.nev);
    if (!t) figyelmeztetesek.push({ sor: n.sor, szoveg: 'Nincs ilyen NJK az NJK-tárban: ' + n.nev + '. Előbb hozd létre; a sora és a kapcsolatai kimaradnak.' });
    return { kulcs: n.kulcs, nev: n.nev, sor: n.sor, id: t ? t.id : '', szerep: n.adat.szerep || '', jegyzet: n.adat.jegyzet || '', kalandKulcs: n.kalandKulcs, kval: njkKvalitativ(n.adat), adat: n.adat };
  });
  njkSorok.forEach((n) => {
    if (!n.id || !n.kalandKulcs) return;
    const kd = dontott.get(n.kalandKulcs);
    if (!kd || !kd.elem) return;
    const adat = kd.elem.adat || {};
    if (lista(adat.njkk).some((x) => x && x.njk_id === n.id)) return;
    const lis = lista(adat.njkk).concat([{ id: 'nj' + (lista(adat.njkk).length + 1), szerep: n.szerep || 'segito', nev: n.nev, njk_id: n.id, jegyzet: n.jegyzet }]);
    const x = { ...kd.elem, adat: { ...adat, njkk: lis } };
    kd.elem = x;
    const s = sorok.find((q) => q.kulcs === n.kalandKulcs);
    if (s) { s.elem = x; if (!s.valtozas.includes('njkk')) s.valtozas.push('njkk'); }
    const hely = mentendok.findIndex((m) => m.id === x.id);
    if (hely >= 0) mentendok[hely] = x; else mentendok.push(x);
  });

  // Kapcsolatok
  const feloldNev = (nev, kontextus) => {
    const t = egyszerusit(nev);
    const parosak = [];
    for (const x of dontott.values()) if (x.id && egyszerusit(x.nev) === t) parosak.push(x.id);
    if (parosak.length) return { id: parosak[0], tobb: parosak.length > 1 };
    const el = sajat.filter((x) => egyszerusit(elemNev(x, ixMind)) === t);
    if (el.length) return { id: el[0].id, tobb: el.length > 1 };
    const nj = njkNevre(nev) || njkUjak.get(t);
    if (nj) return { id: nj.id, tobb: false };
    return { id: '', tobb: false, kontextus };
  };
  const kapcsolatok = [];
  const meglevoKapcs = lista(ctx.kapcsolatok).slice();
  const kapcsolatotKeszit = (honnanNev, hovaNev, tipus, megj, sor, honnanId, hovaId) => {
    const h = honnanId ? { id: honnanId } : feloldNev(honnanNev);
    const v = hovaId ? { id: hovaId } : feloldNev(hovaNev);
    if (!h.id || !v.id) { figyelmeztetesek.push({ sor, szoveg: 'A kapcsolat kimarad, mert nem találom: ' + (!h.id ? honnanNev : hovaNev) + '.' }); return; }
    if (h.tobb || v.tobb) figyelmeztetesek.push({ sor, szoveg: 'Több azonos nevű elem van, az elsőt használom: ' + (h.tobb ? honnanNev : hovaNev) + '.' });
    const k = { id: ctx.ujId('ln'), honnan: h.id, hova: v.id, tipus, megjegyzes: megj || '', vilag_id: szintCel === 'sablon' ? '' : cel.vilag_id, kampany_id: szintCel === 'sablon' ? '' : cel.kampany_id };
    const hh = kapcsolatEllenoriz(k, meglevoKapcs.concat(kapcsolatok));
    if (hh.length) { if (hh[0] !== 'Ez a kapcsolat már megvan.') figyelmeztetesek.push({ sor, szoveg: 'A kapcsolat kimarad: ' + hh[0] }); return; }
    kapcsolatok.push({ ...k, sor });
  };
  // a jelenetek helyszínei és szereplői előbb létrejönnek, hogy a kapcsolat sorok is hivatkozhassanak rájuk
  beolvasott.elemek.forEach((e) => {
    lista(e.njkNevek).forEach((n) => njkVagyUj(n));
    if (o.letrehoz) lista(e.helyszinNevek).forEach((h) => { if (!helyszinNevre(h)) autoHelyszin(h, e.sor); });
  });
  beolvasott.kapcsolatok.forEach((k) => kapcsolatotKeszit(k.honnanNev, k.hovaNev, k.tipus, k.megjegyzes, k.sor));
  beolvasott.elemek.filter((e) => e.tipus === 'jelenet').forEach((e) => {
    const sajatId = (dontott.get(e.kulcs) || {}).id;
    if (!sajatId) return;
    lista(e.helyszinNevek).forEach((h) => {
      const t = helyszinNevre(h) || (o.letrehoz ? autoHelyszin(h, e.sor) : null);
      if (!t) { figyelmeztetesek.push({ sor: e.sor, szoveg: 'A jelenet helyszíne nem található, a kapcsolat kimarad: ' + h + '.' }); return; }
      kapcsolatotKeszit(e.nev, h, 'itt_tortenik', '', e.sor, sajatId, t.id);
    });
    lista(e.njkNevek).forEach((n) => {
      const t = njkVagyUj(n);
      if (!t) { figyelmeztetesek.push({ sor: e.sor, szoveg: 'Nincs ilyen NJK az NJK-tárban, a jelenet szereplője kimarad: ' + n + '.' }); return; }
      kapcsolatotKeszit(n, e.nev, 'szerepel', '', e.sor, t.id, sajatId);
    });
  });

  // Ellenőrzés mentés előtt
  const ixUj = index(mind.filter((x) => !mentendok.some((m) => m.id === x.id)).concat(mentendok));
  mentendok.forEach((e) => {
    const h = elemEllenoriz(e, ixUj);
    if (h.length) {
      const s = sorok.find((q) => q.id === e.id);
      if (s) { s.hiba = h[0]; s.elem = null; }
      const i = mentendok.indexOf(e);
      mentendok[i] = null;
    }
  });
  const mentendo = mentendok.filter(Boolean);

  const fajlokGazdaval = beolvasott.fajlok.map((f) => ({ ...f, gazdaId: (dontott.get(f.gazdaKulcs) || {}).id || '' })).filter((f) => f.gazdaId);
  return {
    sorok, mentendo, kapcsolatok, fajlok: fajlokGazdaval, njkSorok, njkLetrehozando: Array.from(njkUjak.values()), figyelmeztetesek, hibak,
    osszegzes: {
      uj: sorok.filter((s) => s.elem && !s.meglevo && s.dontes !== 'kihagy').length,
      frissul: sorok.filter((s) => s.elem && s.meglevo).length,
      valtozatlan: sorok.filter((s) => s.dontes === 'meglevo' && s.meglevo && !s.elem).length,
      kihagy: sorok.filter((s) => s.dontes === 'kihagy').length,
      kapcsolat: kapcsolatok.length
    }
  };
}

// ---------- Fájlok párosítása ----------
// feltoltott: [{ name }] (a böngésző fájljai). Visszaad: { parok: [{ fajl, feltoltott }], hianyzo: [fajl], felesleges: [feltoltott] }.
export function fajlParosit(fajlok, feltoltott) {
  const alap = (n) => egyszerusit(n).replace(/\.[a-z0-9]{1,5}$/, '');
  const hasznalt = new Set();
  const parok = []; const hianyzo = [];
  lista(fajlok).forEach((f) => {
    const pontos = lista(feltoltott).findIndex((u, i) => !hasznalt.has(i) && egyszerusit(u.name) === egyszerusit(f.nev));
    const i = pontos >= 0 ? pontos : lista(feltoltott).findIndex((u, j) => !hasznalt.has(j) && alap(u.name) === alap(f.nev));
    if (i >= 0) { hasznalt.add(i); parok.push({ fajl: f, feltoltott: feltoltott[i] }); } else hianyzo.push(f);
  });
  const felesleges = lista(feltoltott).filter((_, i) => !hasznalt.has(i));
  return { parok, hianyzo, felesleges };
}

// A feltöltött fájl bejegyzése az elem képei közé (a kepekNorm alakja). feltoltes: { kep, belyeg }, pdf: igaz-e.
export function kepBejegyzes(fajl, feltoltes, pdf, meret) {
  const cim = String(fajl.nev).replace(/\.[a-z0-9]+$/i, '').slice(0, 70) + (fajl.jelolok && fajl.jelolok.oldal ? ' (' + fajl.jelolok.oldal + '. oldal)' : '');
  return { kep: feltoltes.kep, belyeg: feltoltes.belyeg, cim, terkep: !pdf && !!(fajl.jelolok && fajl.jelolok.terkep), pdf: !!pdf,
    ...(!pdf && fajl.jelolok && fajl.jelolok.kioszthato ? { kioszthato: true } : {}),
    szel: (meret && meret.szel) || 0, mag: (meret && meret.mag) || 0 };
}

// A létrehozott NJK-k valódi azonosítóival kicseréli a helyőrzőket a mentendő elemekben és kapcsolatokban.
// terkep: { [helyőrző azonosító]: valódi azonosító }. Visszaad: { mentendo, kapcsolatok } (új példányok).
export function njkAzonositoCsere(vegso, terkep) {
  const csere = (id) => (terkep && terkep[id]) || id;
  const mentendo = vegso.mentendo.map((e) => {
    const njkk = lista(e.adat && e.adat.njkk);
    if (!njkk.some((x) => x && terkep && terkep[x.njk_id])) return e;
    return { ...e, adat: { ...e.adat, njkk: njkk.map((x) => (x && terkep[x.njk_id] ? { ...x, njk_id: terkep[x.njk_id] } : x)) } };
  });
  const kapcsolatok = vegso.kapcsolatok.map((k) => ({ ...k, honnan: csere(k.honnan), hova: csere(k.hova) }));
  return { mentendo, kapcsolatok };
}

// ---------- Névkiegészítés a szövegmezőkben (9.2) ----------
// A kurzor előtti „@név” (helyszín) vagy „!név” (NJK) szó. Szóköz vagy sor eleje után áll, hogy az e-mail cím ne zavarjon.
// Visszaad: { jel, kezdet, szuro } vagy null; a kezdet a jel helye a szövegben.
export function tokenKeres(szoveg, poz) {
  const elol = String(szoveg || '').slice(0, poz === undefined ? undefined : poz);
  const m = /(^|[\s(])([@!])((?:[^\s@!][^\n@!]{0,39})?)$/.exec(elol);
  if (!m) return null;
  return { jel: m[2], kezdet: elol.length - m[3].length - 1, szuro: m[3] };
}

// Javaslatok a szűrő szerint. jel '@': helyszínek, '!': NJK-k. ctx: { elemek, njkk: [{ id, nev }] }.
// Visszaad: { lista: [{ id, nev, ut? }], pontos: igaz, ha van pontosan ilyen nevű (ekkor nem kínálunk újat) }.
export function javaslatok(jel, szuro, ctx, max) {
  const t = egyszerusit(szuro);
  const ix = index(lista(ctx.elemek));
  const jeloltek = jel === '@'
    ? lista(ctx.elemek).filter((e) => e.tipus === 'helyszin' && e.aktiv !== false).map((e) => ({ id: e.id, nev: elemNev(e, ix) }))
    : lista(ctx.njkk).filter((n) => n.aktiv !== false).map((n) => ({ id: n.id, nev: n.nev }));
  const talalt = jeloltek.filter((j) => !t || egyszerusit(j.nev).includes(t));
  const elol = (j) => (egyszerusit(j.nev).startsWith(t) ? 0 : 1);
  talalt.sort((a, b) => elol(a) - elol(b) || a.nev.localeCompare(b.nev, 'hu'));
  return { lista: talalt.slice(0, max || 8), pontos: !!t && jeloltek.some((j) => egyszerusit(j.nev) === t) };
}
