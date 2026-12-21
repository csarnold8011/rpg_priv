// Az NJK teljes lapja a vázlatból (9.6): a `!! NJK:` blokk statblokk-kulcsai, a nevek feloldása a szabályadatból,
// és az eredmény egyesítése a meglévő NJK-val. Tiszta függvények; teszt: node tools/teszt/vazlat.mjs.
// A beolvasó (vazlat.js) a nyers szövegeket az `adat.sb_*` mezőkbe teszi, innen épül a statblokk.
import { egyszerusit, njkKvalitativ, njkSzerepEgyesites } from './vazlat.js';
import { uresNjk, njkSzornybol, kepessegHozzaadas } from '../jatek/njk.js';
import { FENYEGETESEK } from '../jatek/leny.js';

const lista = (x) => (Array.isArray(x) ? x : []);
const masol = (x) => (x === undefined ? undefined : JSON.parse(JSON.stringify(x)));
const tomor = (s) => egyszerusit(s).replace(/[^a-z0-9]/g, '');

export const TUL_NEVEK = {
  tul_accuracy: ['pontossag', 'accuracy'], tul_communication: ['kommunikacio', 'communication'], tul_constitution: ['szivossag', 'constitution'],
  tul_dexterity: ['ugyesseg', 'dexterity'], tul_fighting: ['harc', 'fighting'], tul_intelligence: ['intelligencia', 'intelligence'],
  tul_perception: ['eszleles', 'perception'], tul_strength: ['ero', 'strength'], tul_willpower: ['akaratero', 'willpower']
};
const FAJTA_NEVEK = { statblokk: ['statblokk', 'statblokkos', 'teljes'], rovid: ['rovid', 'nemharcolo'], koveto: ['koveto', 'tars'] };
const FOKOZATOK = { 1: ['1', 'kezdo', 'novice'], 2: ['2', 'halado', 'journeyman'], 3: ['3', 'mester', 'master'] };
const SZAM_KULCSOK = { sb_egeszseg: 'egeszseg', sb_vedekezes: 'vedekezes', sb_sebesseg: 'sebesseg', sb_pancelertek: 'pancelertek', sb_magiapont: 'magiapont', sb_varazsero: 'varazsero' };
export const SB_MEZOK = ['sb_fajta', 'sb_fenyegetes', 'sb_alap', 'sb_tulajdonsagok', 'sb_fokuszok', 'sb_talentumok', 'sb_tamadas', 'sb_varazslatok', 'sb_kepessegek',
  ...Object.keys(SZAM_KULCSOK)];

const szoveg = (adat, k) => (adat && typeof adat[k] === 'string' ? adat[k].trim() : '');
const darabol = (s) => String(s || '').split(/[,;\n]/).map((x) => x.trim()).filter(Boolean);

// A szám a valódi mínuszjellel is érvényes (−1).
function szamErtek(s) {
  const t = String(s === undefined || s === null ? '' : s).replace(/[−–]/g, '-').replace(',', '.').trim();
  return /^[+-]?\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}

// Név és zárójeles minősítő: „Fegyver és pajzs stílus (haladó)” -> { nev, min }.
function nevMinosito(s) {
  const m = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(String(s).trim());
  return m ? { nev: m[1].trim(), min: m[2].trim() } : { nev: String(s).trim(), min: '' };
}

// Egy lap sora név szerint (magyar vagy angol név, vagy azonosító; ékezet és kis-nagybetű nélkül).
function sorNevre(lap, nev, szuro) {
  const t = tomor(nev);
  if (!t) return null;
  const talalatok = lista(lap).filter((x) => x && [x.id, x.nev_hu, x.nev_en].some((j) => j && tomor(j) === t));
  const szurt = szuro ? talalatok.filter(szuro) : talalatok;
  return (szurt.length ? szurt : talalatok)[0] || null;
}

const tulId = (s) => {
  const t = tomor(s);
  return Object.keys(TUL_NEVEK).find((id) => tomor(id) === t || TUL_NEVEK[id].includes(t)) || '';
};

// A fenyegetési szint neve (magyar vagy angol) a szabványos névre.
export const fenyegetesNev = (s) => { const t = tomor(s); const f = FENYEGETESEK.find((x) => tomor(x.nev) === t || tomor(x.en) === t); return f ? f.nev : ''; };

function fajtaNev(s) {
  const t = tomor(s);
  return Object.keys(FAJTA_NEVEK).find((k) => FAJTA_NEVEK[k].includes(t)) || '';
}

// A statblokk-kulcsok jelenléte a beolvasott NJK adatában.
export const vanLap = (adat) => SB_MEZOK.some((k) => szoveg(adat, k));

// Üres-e a meglévő NJK statblokkja (a nyers, még be nem állított lap).
export function statblokkUres(adat) {
  const sb = (adat && adat.statblokk) || {};
  const tul = Object.values(sb.tulajdonsagok || {}).some((x) => Number(x) !== 0 && x !== undefined && x !== null);
  return !tul && !lista(sb.fokuszok).length && !lista(sb.talentumok).length && !lista(sb.tamadasok).length && !lista(sb.kepessegek).length && !lista(sb.varazslatok).length;
}

// A beolvasott NJK-blokkból az NJK mentendő adata.
//   adat: a beolvasó eredménye (adat.sb_*, adat.nk_*), lapok: a szabályadat lapjai,
//   regi: a meglévő NJK teljes rekordja (npc.get) vagy null, feluliras: a kitöltött értékek cseréje.
// Visszaad: { uj, nev, fajta, fenyegetes, alap_szorny, adat, valtozott: [mit], figyelmeztetesek: [szöveg], kihagyott }
export function njkLapEpit(nev, adat, lapok, regi, feluliras = false) {
  const fig = [];
  const valtozott = [];
  const L = lapok || {};
  const fajtaSzoveg = szoveg(adat, 'sb_fajta');
  let fajta = fajtaNev(fajtaSzoveg);
  if (fajtaSzoveg && !fajta) fig.push('Ismeretlen NJK-fajta: ' + fajtaSzoveg + ' (statblokkos, rövid vagy követő lehet).');
  const alapNev = szoveg(adat, 'sb_alap');
  const szornyek = L['Szörnyek'] || [];
  const alap = alapNev ? sorNevre(szornyek, alapNev) : null;
  if (alapNev && !alap) fig.push('Nincs ilyen lény a Bestiáriumban: ' + alapNev + '.');
  const fenySzoveg = szoveg(adat, 'sb_fenyegetes');
  let feny = fenySzoveg ? fenyegetesNev(fenySzoveg) : '';
  if (fenySzoveg && !feny) fig.push('Ismeretlen fenyegetési szint: ' + fenySzoveg + '.');

  const uj = !regi;
  let n;
  const lapKulcs = vanLap(adat);
  const regiUres = regi ? statblokkUres(regi.adat) : true;
  const lapAlkalmazhato = uj || regiUres || feluliras;
  if (!uj && lapKulcs && !lapAlkalmazhato) fig.push('A meglévő NJK statblokkja már ki van töltve, a lap kimarad (a felülírás jelölőnégyzettel cserélhető).');
  if (uj) {
    n = alap ? njkSzornybol(alap, { nev, fajta: fajta || 'statblokk' }) : uresNjk({ nev, fajta: fajta || 'statblokk' });
    if (feny) n.fenyegetes = feny;
  } else {
    n = masol({ nev: regi.nev, fajta: regi.fajta, alap_szorny: regi.alap_szorny, fenyegetes: regi.fenyegetes, adat: regi.adat || {} });
    if (lapAlkalmazhato) {
      if (fajta) n.fajta = fajta;
      if (feny) n.fenyegetes = feny;
      if (alap) n.alap_szorny = alap.id;
    }
  }
  n.adat = n.adat || {};
  n.adat.statblokk = n.adat.statblokk || uresNjk({ nev, fajta: n.fajta }).adat.statblokk;
  const sb = n.adat.statblokk;
  // a meglévő NJK-nál az alap szörny statblokkját nem másoljuk, csak megjegyezzük a hivatkozást; az üres lapot kitölti a vázlat
  if (lapAlkalmazhato && !uj && alap) {
    const m = njkSzornybol(alap, { nev, fajta: n.fajta });
    n.adat.statblokk = Object.assign(sb, masol(m.adat.statblokk));
    valtozott.push('alap lény');
  }
  const sb2 = n.adat.statblokk;

  if (lapAlkalmazhato) {
    // tulajdonságok: „Harc 2, Pontosság 1”
    const tulSz = szoveg(adat, 'sb_tulajdonsagok');
    if (tulSz) {
      sb2.tulajdonsagok = { ...(sb2.tulajdonsagok || {}) };
      darabol(tulSz).forEach((d) => {
        const m = /^(.*?)\s*([+\-−–]?\s*\d+)\s*$/.exec(d);
        const id = m ? tulId(m[1]) : '';
        const v = m ? szamErtek(m[2].replace(/\s+/g, '')) : null;
        if (!id || v === null) { fig.push('A tulajdonság nem érthető: ' + d + ' (alak: Harc 2).'); return; }
        sb2.tulajdonsagok[id] = v;
      });
      valtozott.push('tulajdonságok');
    }
    // számok
    Object.entries(SZAM_KULCSOK).forEach(([kulcs, mezo]) => {
      const s = szoveg(adat, kulcs);
      if (!s) return;
      const v = szamErtek(s);
      if (v === null) { fig.push('Nem szám: ' + s + ' (' + mezo + ').'); return; }
      sb2[mezo] = v;
      valtozott.push(mezo);
    });
    // fókuszok: „Lándzsa, Harc (Lándzsa), Hegymászás (+3)”
    const fokLap = L['Fókuszok'] || [];
    const fokNevre = (d) => {
      const teljes = sorNevre(fokLap, d);
      if (teljes) return teljes;
      const { nev: fn, min } = nevMinosito(d);
      const tid = min ? tulId(min) : '';
      return sorNevre(fokLap, fn, tid ? (x) => x.tulajdonsag === tid : null);
    };
    const fokUjak = darabol(szoveg(adat, 'sb_fokuszok'));
    if (fokUjak.length) {
      sb2.fokuszok = lista(sb2.fokuszok).slice();
      sb2.fokusz_bonusz = { ...(sb2.fokusz_bonusz || {}) };
      fokUjak.forEach((d0) => {
        const m3 = /^(.*?)\s*\(?\s*\+3\s*\)?\s*$/.exec(d0);
        const plusz3 = !!m3 && !!m3[1];
        const d = plusz3 ? m3[1] : d0;
        const sor = fokNevre(d);
        if (!sor) { fig.push('Nincs ilyen fókusz: ' + d0 + '.'); return; }
        if (!sb2.fokuszok.includes(sor.id)) sb2.fokuszok.push(sor.id);
        if (plusz3) sb2.fokusz_bonusz[sor.id] = 3;
      });
      valtozott.push('fókuszok');
    }
    // talentumok: „Páncélviselet (haladó), Fegyver és pajzs stílus”
    const talLap = L['Talentumok'] || [];
    const talSz = darabol(szoveg(adat, 'sb_talentumok'));
    if (talSz.length) {
      sb2.talentumok = lista(sb2.talentumok).slice();
      talSz.forEach((d) => {
        let sor = sorNevre(talLap, d);
        let fok = 1;
        if (!sor) {
          const { nev: tn, min } = nevMinosito(d);
          sor = sorNevre(talLap, tn);
          const t = tomor(min);
          const f = Object.keys(FOKOZATOK).find((k) => FOKOZATOK[k].includes(t));
          if (min && !f) { fig.push('A talentum fokozata nem érthető: ' + d + ' (kezdő, haladó vagy mester).'); }
          if (f) fok = Number(f);
        }
        if (!sor) { fig.push('Nincs ilyen talentum: ' + d + '.'); return; }
        const i = sb2.talentumok.findIndex((x) => x.id === sor.id);
        if (i >= 0) sb2.talentumok[i] = { ...sb2.talentumok[i], fok }; else sb2.talentumok.push({ id: sor.id, fok });
      });
      valtozott.push('talentumok');
    }
    // támadások: „Lándzsa | Harc | Lándzsa | 1d6+3 | közelharc | átütő” soronként (név | tulajdonság | fókusz | sebzés | hatótáv | átütő)
    const tamSz = szoveg(adat, 'sb_tamadas').split('\n').map((x) => x.trim()).filter(Boolean);
    if (tamSz.length) {
      sb2.tamadasok = lista(sb2.tamadasok).slice();
      tamSz.forEach((sor) => {
        const r = sor.split('|').map((x) => x.trim());
        if (r.length < 4 || !r[0]) { fig.push('A támadás alakja: név | tulajdonság | fókusz | sebzés | hatótáv | átütő. Sor: ' + sor); return; }
        const tid = tulId(r[1]);
        if (!tid) { fig.push('A támadás tulajdonsága nem érthető: ' + r[1] + '.'); return; }
        let fokusz = '';
        if (r[2] && !/^[-–—]$/.test(r[2])) {
          const f = sorNevre(fokLap, r[2], (x) => x.tulajdonsag === tid);
          if (!f) fig.push('Nincs ilyen fókusz a támadásnál: ' + r[2] + '.'); else fokusz = f.id;
        }
        const t = { nev_hu: r[0], nev_en: '', tul: tid, fokusz, sebzes: r[3] || '1d6', szamolt: true };
        if (r[4] && !/^[-–—]$/.test(r[4])) t.hatotav = r[4];
        if (r[5] && /^(atuto|atutosebzes|igen|x)$/.test(tomor(r[5]))) t.atuto = true;
        const i = sb2.tamadasok.findIndex((x) => tomor(x.nev_hu) === tomor(t.nev_hu));
        if (i >= 0) sb2.tamadasok[i] = t; else sb2.tamadasok.push(t);
      });
      valtozott.push('támadások');
    }
    // varázslatok
    const varLap = L['Varázslatok'] || [];
    const varSz = darabol(szoveg(adat, 'sb_varazslatok'));
    if (varSz.length) {
      sb2.varazslatok = lista(sb2.varazslatok).slice();
      varSz.forEach((d) => {
        const sor = sorNevre(varLap, d) || sorNevre(varLap, nevMinosito(d).nev);
        if (!sor) { fig.push('Nincs ilyen varázslat: ' + d + '.'); return; }
        if (!sb2.varazslatok.some((x) => x.id === sor.id)) sb2.varazslatok.push({ id: sor.id, nev_en: sor.nev_en || '' });
      });
      valtozott.push('varázslatok');
      if (sb2.magiapont === undefined || sb2.magiapont === null) fig.push('A varázslatokhoz add meg a Mágiapontot is (magiapont:), különben a csata nem vonja le az árukat.');
    }
    // különleges képességek
    const kepLap = L['Különleges képességek'] || [];
    darabol(szoveg(adat, 'sb_kepessegek')).forEach((d) => {
      const sor = sorNevre(kepLap, d);
      if (!sor) { fig.push('Nincs ilyen különleges képesség: ' + d + '.'); return; }
      n.adat = kepessegHozzaadas(n.adat, sor, L);
      if (!valtozott.includes('képességek')) valtozott.push('képességek');
    });
  }

  // kvalitatív blokk: a meglévő NJK-nál csak az üres mezők
  const kval = njkKvalitativ(adat);
  const e = njkSzerepEgyesites(n.adat.szerep, kval, feluliras || uj);
  if (e.valtozott.length) { n.adat.szerep = e.szerep; e.valtozott.forEach((k) => valtozott.push(k)); }
  if (uj && !valtozott.length && !lapKulcs) valtozott.push('új üres NJK');

  return { uj, nev, fajta: n.fajta, fenyegetes: n.fenyegetes || '', alap_szorny: n.alap_szorny || '', adat: n.adat, valtozott, figyelmeztetesek: fig, kihagyott: !uj && lapKulcs && !lapAlkalmazhato };
}
