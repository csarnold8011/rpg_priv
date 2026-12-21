// A közös lény-nézet tesztje (web/js/jatek/leny.js). Futtatás: node tools/teszt/leny.mjs
// A minta szörny kitalált, csak számok és azonosítók (szabálykönyvszöveg nem kerülhet a repóba).
import * as LN from '../../web/js/jatek/leny.js';
import * as F from '../../web/js/karakter/fegyver.js';
import * as P from '../../web/js/jatek/proba.js';
import { uresKarakter, uresSzint } from '../../web/js/karakter/adat.js';
import { felszerelesFrissit } from '../../web/js/karakter/varazslo.js';
import { LAPOK as ALAP } from './karakter_minta.mjs';

let hibak = 0;
let db = 0;
function ellenoriz(feltetel, leiras, extra) {
  db++;
  console.log((feltetel ? '✓ ' : '✗ ') + leiras + (feltetel || extra === undefined ? '' : '  ' + JSON.stringify(extra)));
  if (!feltetel) hibak++;
}

const minta = {
  tulajdonsagok: { tul_accuracy: 2, tul_communication: -1, tul_constitution: 4, tul_dexterity: 2, tul_fighting: 3, tul_intelligence: -1, tul_perception: 2, tul_strength: 4, tul_willpower: 1 },
  fokuszok: ['fok_accuracy_bite', 'fok_fighting_claws', 'fok_perception_searching'],
  fokusz_bonusz: { fok_perception_searching: 3 },
  sebesseg: 12, mozgas: [{ tipus: 'repülés', ertek: 15 }], egeszseg: 40, vedekezes: 12, pancelertek: 3,
  tamadasok: [
    { nev_en: 'Bite', nev_hu: 'Harapás', bonusz: 4, sebzes: '2d6+4', tul: 'tul_accuracy', fokusz: 'fok_accuracy_bite' },
    { nev_en: 'Claws', nev_hu: 'Karmok', bonusz: 5, sebzes: '1d6+4', tul: 'tul_fighting', fokusz: 'fok_fighting_claws' },
    { nev_en: 'Spit', nev_hu: 'Köpés', bonusz: 2, sebzes: '1d6', tul: 'tul_accuracy', hatotav: '10 yard', atuto: true }
  ],
  kepessegek: [
    { nev_hu: 'Sötétlátás', tipus: 'passzív', leiras: 'x', gepi: { sotetlatas: true } },
    { nev_hu: 'Páncélos', tipus: 'passzív', leiras: 'x', gepi: { pancel_atuto_ellen: true } },
    { nev_hu: 'Hosszú nyak', tipus: 'passzív', leiras: 'x', gepi: { kozelharc_tav: 3 } }
  ],
  sajat_mutatvanyok: [{ kulcs: 'tail', nev_hu: 'Farok', nev_en: 'Tail', mp: 2, leiras: 'x' }],
  kedvelt_mutatvanyok: [{ id: 'mut_mighty_blow', mp: 1 }, { sajat: 'tail' }],
  mutatvany_ar_modositok: [
    { mutatvanyok: ['mut_knock_prone', 'mut_skirmish'], mod: 1, kinek: 'ellene', feltetel: 'ellene (Nagy termet)' },
    { mutatvanyok: ['mut_mighty_blow'], mod: -1, kinek: 'sajat', feltetel: 'a lény maga' },
    { mutatvanyok: ['*'], mod: -1, kinek: 'sajat', feltetel: 'falkában' }
  ],
  magiapont: 20, varazsero: 12, csoport: 'szörnyeteg'
};
const LAPOK = {
  ...ALAP,
  'Fókuszok': [...ALAP['Fókuszok'], { id: 'fok_accuracy_bite', nev_hu: 'Harapás', tulajdonsag: 'tul_accuracy', reszletek: { csak_ellenfel: true } }],
  'Mutatványok': [{ id: 'mut_mighty_blow', nev_hu: 'Hatalmas csapás', nev_en: 'Mighty Blow', mutatvanypont: '2' }, { id: 'mut_knock_prone', nev_hu: 'Földre döntés', mutatvanypont: '2' }],
  'Szörnyek': [
    { id: 'szo_minta', nev_hu: 'Mintalény', nev_en: 'Sample', forras: 'Bestiárium', oldal: 1, fenyegetes: 'Mérsékelt', tipus: 'szörny', aktiv: true, reszletek: JSON.stringify(minta) },
    { id: 'szo_kicsi', nev_hu: 'Apró rém', nev_en: 'Tiny', forras: 'Alapkönyv', oldal: 2, fenyegetes: 'Csekély', tipus: 'állat', aktiv: true, reszletek: { csoport: 'állat', mas_nevek: 'Kisördög' } },
    { id: 'szo_rejtett', nev_hu: 'Rejtett', forras: 'Alapkönyv', fenyegetes: 'Csekély', aktiv: false, reszletek: {} }
  ]
};

// ---------- Szörny a bestiáriumból ----------
const n = LN.lenyNezet({ tipus: 'szorny', sor: 'szo_minta' }, LAPOK);
ellenoriz(n && n.nev === 'Mintalény' && n.csoport === 'szörnyeteg' && n.fenyegetes === 'Mérsékelt', 'szörny azonosító alapján, a csoport a részletekből', n && n.csoport);
ellenoriz(n.tulajdonsagok.tul_strength.ertek === 4 && n.egeszseg.ertek === 40 && n.egeszseg.aktualis === 40, 'tulajdonság és Egészség');
ellenoriz(n.fokuszok.fok_accuracy_bite.bonusz === 2 && n.fokuszok.fok_perception_searching.bonusz === 3, 'fókuszok (a +3 is)');
ellenoriz(n.sebesseg.ertek === 12 && n.sebesseg.mozgas[0].ertek === 15 && n.vedekezes.ertek === 12 && n.pancelertek.ertek === 3, 'harci értékek');
ellenoriz(n.sotetlatas && n.pancelertek.atuto_ellen && n.kozelharc_tav === 3, 'gépi képességek: sötétlátás, páncél átütő ellen, elérés');
ellenoriz(n.tamadasok.length === 3 && n.tamadasok[0].tamadas === 4 && n.tamadasok[2].tavolsagi && n.tamadasok[2].atuto, 'támadások', n.tamadasok);
ellenoriz(n.kedvelt_mutatvanyok[0].nev_hu === 'Hatalmas csapás' && n.kedvelt_mutatvanyok[0].mp === 1 && n.kedvelt_mutatvanyok[1].sajat && n.kedvelt_mutatvanyok[1].mp === 2, 'kedvelt mutatványok feloldása', n.kedvelt_mutatvanyok);
ellenoriz(n.magiapont.ertek === 20 && n.varazsero.ertek === 12, 'Mágiapont és Varázserő');

// A próbamotor változtatás nélkül dolgozik vele
const pr = P.probaOsszeallit(n, { tul: 'tul_perception', fokusz: 'fok_perception_searching' });
ellenoriz(pr.bonusz === 5 && pr.van_fokusz, 'probaOsszeallit a nézettel (Észlelés 2 + 3)', pr);
ellenoriz(P.probaOsszeallit(n, { tul: 'tul_dexterity' }).bonusz === 2, 'nincs páncélbüntetés a statblokknál');

// ---------- Mutatvány ár-módosítók ----------
let m = LN.mutatvanyArModositas(n, 'mut_knock_prone', 'ellene');
ellenoriz(m.mod === 1 && !m.immunis, 'ellene a Földre döntés +1 MP', m);
m = LN.mutatvanyArModositas(n, 'mut_mighty_blow', 'sajat');
ellenoriz(m.mod === -2 && m.reszek.length === 2, 'saját Hatalmas csapás −1, és a falka −1 (minden mutatványra)', m);
ellenoriz(LN.mutatvanyArModositas(n, 'mut_knock_prone', 'sajat').mod === -1, 'a „*” módosító a saját mutatványokra');
ellenoriz(LN.mutatvanyArModositas({ mutatvany_ar_modositok: [{ mutatvanyok: ['mut_skirmish'], mod: 'immunis' }] }, 'mut_skirmish', 'ellene').immunis, 'immunitás (kinek nélkül: ellene)');

// ---------- Erősítés ----------
const er = { fok: 'elit', tulajdonsagok: { tul_strength: 1, tul_dexterity: 1, tul_accuracy: 1 }, fokuszok: ['fok_dexterity_stealth', 'fok_accuracy_brawling'] };
const e = LN.lenyNezet({ tipus: 'szorny', sor: 'szo_minta' }, LAPOK, { erosites: er });
ellenoriz(e.egeszseg.ertek === 45 && e.erosites.nev === 'Elit', 'elit: +5 Egészség');
ellenoriz(e.tulajdonsagok.tul_strength.ertek === 5 && e.tulajdonsagok.tul_strength.reszek.length === 2, 'elit: +1 Erő, összetevőkkel');
ellenoriz(e.vedekezes.ertek === 13 && e.sebesseg.ertek === 13, 'az Ügyesség növelése a Védekezést és a Sebességet is emeli');
ellenoriz(e.tamadasok[0].tamadas === 5 && e.tamadasok[0].sebzes === '2d6+5', 'a harapás bónusza és sebzése követi a Pontosságot és az Erőt', e.tamadasok[0]);
ellenoriz(e.fokuszok.fok_dexterity_stealth && e.fokuszok.fok_dexterity_stealth.bonusz === 2, 'elit: új fókusz');
const ep = LN.lenyNezet({ tipus: 'szorny', sor: 'szo_minta' }, LAPOK, { erosites: { fok: 'epikus', tulajdonsagok: {} } });
ellenoriz(ep.pancelertek.ertek === 6 && ep.egeszseg.ertek === 60, 'epikus: +3 Páncélérték, +20 Egészség');
let a = LN.erositesAllas(er);
ellenoriz(!a.hibak.length && a.maradek.fokusz === 0 && a.maradek.tul[0].db === 0 && a.maradek.talentum === 1, 'elit kiosztás rendben, egy talentumfokozat maradt', a);
a = LN.erositesAllas({ fok: 'hosi', tulajdonsagok: { tul_strength: 2, tul_fighting: 2, tul_willpower: 2, tul_accuracy: 3 }, fokuszok: [] });
ellenoriz(a.hibak.length === 2 && a.maradek.fokusz === 4, 'hősi: túl sok +2 és nem illő +3 jelzés', a);
const kz = LN.lenyNezet({ tipus: 'szorny', sor: 'szo_minta' }, LAPOK, { kezi: [{ cel: 'egeszseg_max', ertek: 10 }, { cel: 'fok_strength_might', ertek: 0 }], allapot: { egeszseg: 12, magiapont: 5 } });
ellenoriz(kz.egeszseg.ertek === 50 && kz.egeszseg.aktualis === 12 && kz.magiapont.aktualis === 5 && kz.fokuszok.fok_strength_might, 'kézi módosítás és megmaradó állapot');

// ---------- NJK (2. ütemhez előkészítve) ----------
const njk = LN.lenyNezet({ tipus: 'njk', sor: { id: 'njk_1', nev: 'Falkavezér', adat: JSON.stringify({ statblokk: minta, erosites: er }) } }, LAPOK);
ellenoriz(njk.nev === 'Falkavezér' && njk.egeszseg.ertek === 45 && njk.forras.tipus === 'njk', 'NJK statblokk erősítéssel');
{
  // Ököl az NJK-szerkesztőből: Pontosság (Verekedés), 1d3 + Erő; az erősítés (+1 Pontosság, +1 Erő, Verekedés fókusz) követi
  const okol = F.statblokkBeepitett('fgy_fist', minta);
  const sb = { ...minta, tamadasok: (minta.tamadasok || []).concat([okol]) };
  ellenoriz(okol.sebzes === F.statblokkBeepitett('fgy_fist', { tulajdonsagok: { tul_strength: minta.tulajdonsagok.tul_strength } }).sebzes && okol.fegyver === 'fgy_fist' && okol.szamolt,
    'NJK-szerkesztő: ököl a statblokk Erejével', okol);
  const nz = LN.lenyNezet({ tipus: 'njk', sor: { id: 'njk_2', nev: 'Kocsmai verekedő', adat: { statblokk: sb, erosites: er } } }, LAPOK);
  const t = nz.tamadasok.find((x) => x.kulcs === 'fgy_fist');
  const ero = nz.tulajdonsagok.tul_strength.ertek;
  ellenoriz(t && t.beepitett && t.tamadas === nz.tulajdonsagok.tul_accuracy.ertek + 2 && t.sebzes === '1d3' + (ero ? (ero > 0 ? '+' : '') + ero : ''),
    'NJK nézet: az ököl bónusza és sebzése az erősített értékekből', t);
  ellenoriz(F.vanBeepitett('fgy_fist', nz.tamadasok) && !F.vanBeepitett('fgy_improvised_weapon', nz.tamadasok) && F.vanBeepitett('fgy_fist', [{ nev_en: 'Fist', kulcs: 'tamadas_2' }]),
    'van-e már ököl (azonosító vagy név szerint, a bestiárium „Fist” sora is)');
  ellenoriz(F.statblokkBeepitett('fgy_fist', { tulajdonsagok: { tul_strength: 2 }, talentumok: [{ id: 'tal_unarmed_style', fok: 1 }] }).sebzes === '1d6+2', 'NJK Fegyvertelen harcmodorral: ököl 1d6');
  // csata közben egy szörnynek
  const sz = LN.lenyNezet({ tipus: 'szorny', sor: 'szo_minta' }, LAPOK);
  const rt = F.nezetBeepitett('fgy_improvised_weapon', sz);
  const sz2 = LN.nezetKezivel(sz, { fgy_improvised_weapon: { sebzes: '2d6' } }, [rt]);
  const rt2 = sz2.tamadasok.find((x) => x.kulcs === 'fgy_improvised_weapon');
  ellenoriz(rt2 && rt2.csatara && rt2.sebzes === '2d6' && rt2.eredeti.sebzes === rt.sebzes && sz.tamadasok.length + 1 === sz2.tamadasok.length,
    'csata közben felvett rögtönzött fegyver egy szörnynek, kézi módosítással', rt2);
  const kepzetlen = F.nezetBeepitett('fgy_fist', { ...sz, fegyvercsoportok: ['fcs_axes'] });
  ellenoriz(kepzetlen.tamadas === F.nezetBeepitett('fgy_fist', sz).tamadas - 2 && /\/ 2$/.test(kepzetlen.sebzes), 'képzetlen Verekedés: −2 és fél sebzés', kepzetlen);
}

// ---------- Karakter ----------
const k = uresKarakter({ nev: 'Brigitte', forrasok: ['Alapkönyv', 'Companion'] });
Object.assign(k, { faj: 'faj_human', osztaly: 'osz_warrior' });
k.tulajdonsag_alap = { tul_accuracy: 1, tul_communication: 0, tul_constitution: 2, tul_dexterity: 1, tul_fighting: 2, tul_intelligence: 0, tul_perception: 2, tul_strength: 3, tul_willpower: 2 };
k.hatter = { rendszer: 'alap', id: 'hat_soldier', mod: 'dobas', osztaly_dobas: 2, hatter_dobas: 5, fokusz: 'fok_communication_gambling' };
k.faj_dontes = { fokusz: 'fok_dexterity_riding', elonyok: [{ dobas: 5 }, { dobas: 7 }] };
k.szintek = [{ ...uresSzint(1), egeszseg_dobas: 4, kapott: [{ tipus: 'talentum', id: 'tal_armor_training' }] }];
k.felszereles = { targyak: [], kezdo_fegyverek: ['fgy_two_handed_axe'], vasarolt: [], penz_dobas: 12 };
k.keszites.allapot = 'kesz';
felszerelesFrissit(k, LAPOK);
const kn = LN.lenyNezet({ tipus: 'karakter', adat: k, id: 'k1' }, LAPOK);
ellenoriz(kn.tipus === 'karakter' && kn.nev === 'Brigitte' && kn.egeszseg.ertek === kn.lap.egeszseg.ertek && kn.vedekezes.ertek === kn.lap.vedekezes.ertek, 'karakter: a számoló értékei');
ellenoriz(kn.tamadasok.length === kn.lap.fegyverek.filter((w) => w.felszerelve !== false).length && kn.tamadasok.every((t) => t.tamadas !== undefined), 'karakter: a fegyverekből támadások', kn.tamadasok);
{
  const okol = kn.tamadasok.find((t) => t.kulcs === 'fgy_fist');
  ellenoriz(okol && okol.beepitett && okol.fegyver === 'fgy_fist' && okol.fegyvercsoport === 'fcs_brawling' && kn.tamadasok.some((t) => t.kulcs === 'fgy_improvised_weapon'),
    'karakter: az ököl és a rögtönzött fegyver támadásként is ott van (a mutatványok feltételéhez a fegyverrel)', okol);
  const kk = LN.nezetKezivel(kn, { fgy_fist: { tamadas: 9, sebzes: '1d6+9', megjegyzes: 'csata' } });
  const ok2 = kk.tamadasok.find((t) => t.kulcs === 'fgy_fist');
  ellenoriz(ok2.tamadas === 9 && ok2.sebzes === '1d6+9' && ok2.kezi && ok2.eredeti.tamadas === okol.tamadas && kn.tamadasok.find((t) => t.kulcs === 'fgy_fist').tamadas === okol.tamadas,
    'a csata kézi fegyvermódosítása a nézeten (az eredeti nézet érintetlen)', ok2);
  ellenoriz(LN.nezetKezivel(kn, undefined) === kn, 'módosítás nélkül ugyanaz a nézet');
}

// ---------- Arkánlövés a mágus csatanézetében ----------
{
  const mg = uresKarakter({ nev: 'Lucy' });
  mg.faj = 'faj_human'; mg.osztaly = 'osz_mage'; mg.keszites.modszer = 'vasarlas'; mg.keszites.allapot = 'kesz';
  mg.tulajdonsag_alap = { tul_accuracy: 2, tul_communication: 0, tul_constitution: 1, tul_dexterity: 1, tul_fighting: 0, tul_intelligence: 3, tul_perception: 1, tul_strength: 0, tul_willpower: 3 };
  mg.szintek = [{ ...uresSzint(1), egeszseg_dobas: 3, mp_dobas: 5, kapott: [] }];
  const lapM = LN.lenyNezet({ tipus: 'karakter', adat: mg }, LAPOK);
  const ark = lapM.tamadasok.find((t) => t.kulcs === LN.ARKANLOVES);
  ellenoriz(!!ark && ark.tavolsagi && ark.tulajdonsag === 'tul_accuracy' && ark.tamadas === 2, 'a mágusnak van Arkánlövés támadása a csatanézetben', ark);
  ellenoriz(ark && ark.sebzes === '1d6+3' && ark.hatotav === '16 yard', 'Arkánlövés: 1d6 + Akaraterő, 16 yard', ark);
  ellenoriz(ark && !ark.eros_loves && !ark.varazsloves, 'az Erős lövés és a Varázslövés még nincs meg (alacsony szint)');
  ellenoriz(lapM.tamadasok[0].kulcs === LN.ARKANLOVES, 'az Arkánlövés a támadások élén áll');
  const harcos = LN.lenyNezet({ tipus: 'karakter', adat: uresKarakter({ nev: 'Nincs' }) }, LAPOK);
  ellenoriz(!harcos.tamadasok.some((t) => t.kulcs === LN.ARKANLOVES), 'az Arkánlövés nélküli karakternek nincs');
  const kezi = LN.nezetKezivel(lapM, { [LN.ARKANLOVES]: { sebzes: '1d6+5' } });
  ellenoriz(kezi.tamadasok.find((t) => t.kulcs === LN.ARKANLOVES).sebzes === '1d6+5', 'a DM felülírhatja az Arkánlövés sebzését csatára');
}

// ---------- Lista és szűrés ----------
let l = LN.szornySzures(LAPOK['Szörnyek']);
ellenoriz(l.length === 2 && l[0].id === 'szo_kicsi', 'az inaktív kimarad, a Csekély előbb');
ellenoriz(LN.szornySzures(LAPOK['Szörnyek'], { szoveg: 'kisördög' }).length === 1, 'keresés a más nevekben is');
ellenoriz(LN.szornySzures(LAPOK['Szörnyek'], { csoport: ['szörnyeteg'] })[0].id === 'szo_minta', 'szűrés csoportra (a részletekből)');
ellenoriz(LN.szornySzures(LAPOK['Szörnyek'], { fenyegetes: ['Csekély'], forras: ['Bestiárium'] }).length === 0, 'fenyegetés és forrás együtt');
ellenoriz(LN.fenyegetesSorszam('Súlyos') === 3 && LN.fenyegetesSorszam('Major') === 2, 'fenyegetés sorszáma magyar és angol névvel');
const kiv = LN.lenyKivonat(n);
ellenoriz(kiv.egeszseg === 40 && kiv.legjobb_tamadas === 5, 'kivonat a kártyához', kiv);

// ---------- 8.7: a képességek gépi kapcsolói ----------
const dh = { ...minta, kepessegek: [{ nev_hu: 'Dühöngő', tipus: 'aktiválás', leiras: 'x', kepesseg_id: 'kep_berserker', gepi: { kapcsolo: [{ id: 'kep_berserker', nev_hu: 'Dühroham', hatasok: [{ cel: 'tamadas', ertek: 2 }, { cel: 'sebzes', ertek: 3 }] }] } }, { nev_hu: 'Sötétlátó', tipus: 'passzív', gepi: { sotetlatas: true } }] };
const dn = LN.lenyNezet({ tipus: 'szorny', sor: { id: 'szo_dh', nev_hu: 'Dühös', fenyegetes: 'Csekély', reszletek: JSON.stringify(dh) } }, LAPOK);
ellenoriz(dn.kapcsolok.length === 1 && dn.kapcsolok[0].id === 'kep_berserker' && dn.kapcsolok[0].hatasok.length === 2, 'a képesség gépi kapcsolója a nézetben', dn.kapcsolok);
ellenoriz(dn.kapcsolok[0].forras_nev === 'Dühöngő' && dn.kapcsolok[0].hatasok[1].ertek === 3 && dn.sotetlatas, 'a kapcsoló forrása és értéke, a többi gépi kulcs változatlan');
ellenoriz(n.kapcsolok.length === 0, 'gépi kapcsoló nélküli lénynek üres a lista');

console.log(hibak ? `\n${hibak} HIBA (${db} ellenőrzés)` : `\nMind a ${db} ellenőrzés sikeres.`);
process.exit(hibak ? 1 : 0);
