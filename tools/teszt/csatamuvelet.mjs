// A csatalépések (műveletek), a varázslatok, a játékosnak szűrt csata és a lezárás segédeinek tesztje
// (web/js/jatek/csatamuvelet.js). Futtatás: node tools/teszt/csatamuvelet.mjs
// A valódi szabályadattal (repón kívüli lapok.json) a varázslatok átalakítása is ellenőrződik:
//   FAGE_SZABALYOK=<lapok.json> node tools/teszt/csatamuvelet.mjs
import fs from 'fs';
import * as C from '../../web/js/jatek/csata.js';
import * as M from '../../web/js/jatek/csatamuvelet.js';
import * as O from '../../web/js/jatek/osszecsapas.js';

let hibak = 0;
let db = 0;
function ellenoriz(feltetel, leiras, extra) {
  db++;
  console.log((feltetel ? '✓ ' : '✗ ') + leiras + (feltetel || extra === undefined ? '' : '  ' + JSON.stringify(extra)));
  if (!feltetel) hibak++;
}

// ---- kiinduló csata ----
let o = O.uresOsszecsapas();
o = O.resztvevoHozzaadas(o, { tipus: 'karakter', id: 'k1', nev: 'Dorn' }, { oldal: O.CSAPAT }).o;
o = O.resztvevoHozzaadas(o, { tipus: 'karakter', id: 'k2', nev: 'Lia' }, { oldal: O.CSAPAT }).o;
o = O.resztvevoHozzaadas(o, { tipus: 'szorny', id: 'szo_ork', nev: 'Ork', db: 2 }, { oldal: O.ELLENFELEK }).o;
o = O.resztvevoHozzaadas(o, { tipus: 'njk', id: 'n_vezer', nev: 'Vezér' }, { oldal: O.ELLENFELEK, rejtett: true }).o;
const ADAT = {
  k1: { egeszseg: 25, egeszseg_max: 25, szivossag: 2, ertekek: { vedekezes: 13, pancelertek: 3 } },
  k2: { egeszseg: 18, egeszseg_max: 18, szivossag: 1, magiapont: 15, ertekek: { vedekezes: 11, pancelertek: 0, magiapont_max: 15, akaratero: 3 } },
  szo_ork: { egeszseg_max: 15, ertekek: { vedekezes: 11, pancelertek: 4 } },
  n_vezer: { egeszseg_max: 30, ertekek: { vedekezes: 12, pancelertek: 5 } }
};
let cs = C.csataOsszecsapasbol(o, (p) => ADAT[p.forras.id]);
const id = (nev) => cs.resztvevok.find((r) => r.nev === nev).id;
const D = id('Dorn'), L = id('Lia'), O1 = id('Ork 1'), O2 = id('Ork 2'), V = id('Vezér');
ellenoriz(C.resztvevo(cs, L).magiapont === 15 && C.resztvevo(cs, O1).ertekek.pancelertek === 4, 'a résztvevő Mágiapontja és csataértékei létrehozáskor');
ellenoriz(Array.isArray(cs.fuggo) && cs.fuggo.length === 0, 'üres függő próbalista');

// ---- varázslat kifejezések ----
ellenoriz(JSON.stringify(M.varazslatKifejezes('2d6+Akaraterő', 3)) === JSON.stringify({ kocka: 2, plusz: 3 }), '2d6+Akaraterő');
ellenoriz(JSON.stringify(M.varazslatKifejezes('1d6+Akaraterő', -1)) === JSON.stringify({ kocka: 1, plusz: -1 }), 'negatív Akaraterő');
ellenoriz(JSON.stringify(M.varazslatKifejezes('Akaraterő (legalább 1)', 0)) === JSON.stringify({ kocka: 0, plusz: 1 }), 'Akaraterő, legalább 1');
ellenoriz(JSON.stringify(M.varazslatKifejezes('0', 2)) === JSON.stringify({ kocka: 0, plusz: 0 }) && M.varazslatKifejezes(null) === null, '0 és hiányzó');
const villam = M.varazslatAdat({ id: 'v1', nev_hu: 'Villámcsapás', reszletek: JSON.stringify({ mp: { min: 7, max: 7, plusz: false }, celertek: { ertek: 15 },
  proba: { tulajdonsag: 'tul_constitution', fokusz: ['fok_constitution_stamina'], ellen: 'varazsero' }, ido_kod: 'fo', sebzes: '2d6+Akaraterő', sebzes_ellenallaskor: '1d6+Akaraterő', atuto: true }) }, { akarat: 3 });
ellenoriz(villam.fajta === 'fo' && villam.celertek === 15 && villam.mp.min === 7 && villam.proba.tul === 'tul_constitution' && villam.sebzes.plusz === 3 && villam.csokkentett.kocka === 1 && villam.atuto, 'varázslat adatai a sorból', villam);
const gyogy = M.varazslatAdat({ id: 'v2', nev_hu: 'Gyógyító érintés', reszletek: { mp: { min: 1, max: null, plusz: true }, celertek: { ertek: 10 }, proba: null, ido_kod: 'kis', gyogyitas: 'Mágiapontonként 1d6' } });
ellenoriz(gyogy.fajta === 'mellek' && gyogy.gyogyitas_mp && JSON.stringify(M.varazslatGyogyitasKocka(gyogy, 3)) === JSON.stringify({ kocka: 3, plusz: 0 }), 'gyógyítás Mágiapontonként, kis cselekvés');

const vm = M.varazsMutatvanyHatasok([{ id: 'mut_powerful_casting', nev: 'Erőteljes varázslás', mp: 2 }, { id: 'mut_skillful_casting', nev: 'Ügyes varázslás', mp: 2 },
  { id: 'mut_mighty_spell', nev: 'Hatalmas varázslat', mp: 2 }, { id: 'mut_magic_shield', nev: 'Mágikus védőpajzs', mp: 2 }, { id: 'mut_fast_casting', nev: 'Gyors varázslás', mp: 3 }]);
ellenoriz(vm.varazsero === 2 && vm.mp_kedvezmeny === 1 && vm.extra_kocka === 1 && vm.vedopajzs && vm.szoveges[0] === 'Gyors varázslás', 'varázslati mutatványok gépi hatása', vm);

// ---- kezdeményezés és indítás ----
const lep = (m, opciok) => { cs = M.muveletLepes(cs, m, C.ujKulcs(), opciok); return cs; };
lep({ tipus: 'kezdemenyezes', r: D, osszeg: 14, sarkany: 3, tul: 2, kockak: [4, 5, 3] }, { szerzo: 'u_anna' });
lep({ tipus: 'kezdemenyezes', r: L, osszeg: 16, sarkany: 5, tul: 2, kockak: [4, 5, 5] });
lep({ tipus: 'kezdemenyezes', r: O1, osszeg: 10, sarkany: 2, tul: 1, kockak: [3, 4, 2] });
ellenoriz(C.resztvevo(cs, O2).kezdemenyezes.osszeg === 10 && cs.sorrend[0] === L, 'kezdeményezés műveletként (a csoport együtt)');
ellenoriz(cs.visszavonas[0].szerzo === 'u_anna', 'a lépés szerzője rögzül');
cs = C.csataKezdes(cs);
ellenoriz(cs.soron === L, 'Lia kezd');

// ---- ellenőrzés ----
const ell = (m, iranyitott, extra) => M.muveletEllenorzes(cs, m, { iranyitott, ...extra });
ellenoriz(ell({ tipus: 'cselekves', r: L, kulcs: 'vedekezes' }, [D]) !== null, 'más résztvevőért nem cselekedhet');
ellenoriz(ell({ tipus: 'cselekves', r: D, kulcs: 'vedekezes' }, [D]) !== null, 'nem a saját körében nem cselekedhet');
ellenoriz(ell({ tipus: 'cselekves', r: L, kulcs: 'vedekezes' }, [L]) === null, 'a saját körében cselekedhet');
ellenoriz(ell({ tipus: 'tamadas', r: L, cel: V, cselekves: 'tamadas' }, [L]) !== null, 'rejtett célpont nem támadható');
ellenoriz(ell({ tipus: 'kezdemenyezes', r: L }, [L]) !== null, 'a futó csatában a játékos nem írja át a kezdeményezést');
ellenoriz(ell({ tipus: 'varazslat', r: L, mp: 20, celok: [O1] }, [L]) === 'Nincs elég Mágiapont.', 'nincs elég Mágiapont');
ellenoriz(ell({ tipus: 'cselekves', r: D, kulcs: 'vedekezes' }, [], { dm: true }) === null, 'a DM bármit megtehet');
ellenoriz(ell({ tipus: 'repules', r: L }, [L]) !== null, 'ismeretlen művelet');

// ---- varázslat célpont próbával, függő próba ----
lep({ tipus: 'varazslat', r: L, varazslat: { id: 'v1', nev: 'Villámcsapás' }, fajta: 'fo', mp: 7, siker: true, osszeg: 16, celok: [O1, O2],
  proba: { tul: 'tul_constitution', fokuszok: ['fok_constitution_stamina'], celertek: 14, nev: 'Szívósság (Állóképesség)' },
  sebzes: { teljes: 11, csokkentett: 5, atuto: true }, extra: { cel: O1, sebzes: 3 }, hatasok: { vedopajzs: true }, mutatvanyok: ['Hatalmas varázslat', 'Mágikus védőpajzs'] }, { szerzo: 'u_bence' });
ellenoriz(C.resztvevo(cs, L).magiapont === 8 && cs.fuggo.length === 2, 'a Mágiapont fogy, két függő célpont-próba');
ellenoriz(cs.fuggo.find((f) => f.cel === O1).teljes === 14 && cs.fuggo.find((f) => f.cel === O1).csokkentett === 8, 'a Hatalmas varázslat egy célpontnál emeli a sebzést');
ellenoriz(C.hatasOsszeg(C.resztvevo(cs, L), 'vedekezes') === 2, 'Mágikus védőpajzs: +2 Védekezés');
ellenoriz(ell({ tipus: 'celpont_proba', proba_id: cs.fuggo[0].id, osszeg: 10 }, [L]) !== null, 'a célpont próbáját csak az irányítója dobja');
const f1 = cs.fuggo.find((f) => f.cel === O1);
lep({ tipus: 'celpont_proba', proba_id: f1.id, osszeg: 9, kockak: [2, 3, 1] });
ellenoriz(C.resztvevo(cs, O1).egeszseg === 1 && cs.fuggo.length === 1, 'nem állt ellen: teljes, átütő sebzés (15 − 14)');
const f2 = cs.fuggo[0];
ellenoriz(cs.naplo.some((n) => n.szoveg.includes('nem állt ellen')), 'a célpont próbája a naplóban');
lep({ tipus: 'celpont_proba', proba_id: f2.id, osszeg: 15, kockak: [5, 5, 3] });
ellenoriz(C.resztvevo(cs, O2).egeszseg === 10 && !cs.fuggo.length, 'ellenállt: csökkentett sebzés (15 − 5)');
cs = C.visszavon(cs);
ellenoriz(cs.fuggo.length === 1 && C.resztvevo(cs, O2).egeszseg === 15, 'a célpont próbájának visszavonása a függő próbát is visszahozza');
lep({ tipus: 'celpont_proba', proba_id: f2.id, osszeg: 15, kockak: [5, 5, 3] });

// ---- támadás a háttér értékeivel ----
lep({ tipus: 'kovetkezo', r: L });
ellenoriz(cs.soron === D, 'Dorn következik');
let e = M.tamadasEredmeny(cs, { cel: O2, osszeg: 11, sebzes: 9, talalat: false });
ellenoriz(e.talalat && e.v1 === 5, 'a találatot és a páncélt a célpont csataértékei döntik (a kliens találata nem számít)', e);
e = M.tamadasEredmeny(cs, { cel: O2, osszeg: 10, sebzes: 9, talalat: true });
ellenoriz(!e.talalat, 'nem éri el a Védekezést: nem talált');
lep({ tipus: 'tamadas', r: D, cel: O2, cselekves: 'mindent_bele', tamadas: { nev: 'Pallos' }, osszeg: 13, sebzes: 9, kegyelem: false,
  masodik: { cel: O1, sebzes: 6 }, hatasok: { fekszik: true, villam: 1 }, mutatvanyok: ['Kettős csapás', 'Földre döntés', 'Villámtámadás'] });
ellenoriz(C.resztvevo(cs, O2).egeszseg === 5 && C.resztvevo(cs, O1).allapot === 'kiesett', 'támadás: sebzés, Kettős csapás a második célpontra');
ellenoriz(C.resztvevo(cs, O2).feltetelek.some((f) => f.kulcs === 'fekszik') && C.resztvevo(cs, D).cselekves.plusz === 1, 'Földre döntés és Villámtámadás');
ellenoriz(C.hatasOsszeg(C.resztvevo(cs, D), 'vedekezes') === -1, 'Mindent bele: −1 Védekezés');

// ---- gyógyítás ----
lep({ tipus: 'gyogyitas', r: D, cel: O2, mennyi: 3 });
ellenoriz(C.resztvevo(cs, O2).egeszseg === 8 && C.resztvevo(cs, O2).gyogyithato === false, 'Gyógyítás, a célpont addig nem kaphat újat');
ellenoriz(M.muveletEllenorzes(cs, { tipus: 'gyogyitas', r: D, cel: O2, mennyi: 2 }, { iranyitott: [D] }) !== null, 'újabb Gyógyítás tiltva');

// ---- szűrt nézet ----
cs = C.lepes(cs, 'Titkos jel', (x) => x, C.ujKulcs(), { dm: true });
const n = M.jatekosNezet(cs, { beallitas: { csata_egeszseg: 'leiro' }, iranyitott: [D], szerzo: 'u_x' });
ellenoriz(!n.resztvevok.some((r) => r.id === V) && !n.sorrend.includes(V), 'a rejtett résztvevő kimarad');
const nO2 = n.resztvevok.find((r) => r.id === O2);
ellenoriz(nO2.egeszseg === null && nO2.egeszseg_szoveg === 'sérült' && nO2.ertekek.vedekezes === 11, 'más oldal: leíró Egészség, a Védekezés megmarad', nO2);
ellenoriz(n.resztvevok.find((r) => r.id === L).egeszseg === 18 && n.resztvevok.find((r) => r.id === D).iranyithato, 'a saját oldal pontos, az irányított jelölve');
ellenoriz(!n.naplo.some((x) => x.szoveg === 'Titkos jel') && !n.visszavonas && n.utolso_lepes && !n.utolso_lepes.sajat, 'a DM naplósora és a visszavonás nem megy ki');
ellenoriz(n.vedekezes_rejtett === true && M.jatekosNezet(cs, { beallitas: { celertek_rejtett: false } }).vedekezes_rejtett === false, 'a Védekezés megjelenítése a Célérték beállítása szerint');
ellenoriz(M.jatekosNezet(cs, { beallitas: { csata_egeszseg: 'rejtett' }, iranyitott: [D] }).resztvevok.find((r) => r.id === O2).egeszseg_szoveg === '?', 'rejtett Egészség');
// optimista alkalmazás a szűrt nézeten: az ismeretlen Egészségű célpont nem változik
const n2 = M.muveletLepes(n, { tipus: 'tamadas', r: D, cel: O2, cselekves: 'tamadas', tamadas: { nev: 'Pallos' }, osszeg: 18, sebzes: 9 }, C.ujKulcs());
ellenoriz(n2.resztvevok.find((r) => r.id === O2).egeszseg === null && n2.resztvevok.find((r) => r.id === O2).allapot === 'aktiv', 'a szűrt nézeten az ismeretlen Egészség érintetlen');

// ---- játékos visszavonása ----
cs = M.muveletLepes(cs, { tipus: 'cselekves', r: D, szabad: { nev: 'Ital', fajta: 'szabad' } }, C.ujKulcs(), { szerzo: 'u_dorn' });
ellenoriz(M.muveletEllenorzes(cs, { tipus: 'visszavonas' }, { szerzo: 'u_dorn' }) === null && M.muveletEllenorzes(cs, { tipus: 'visszavonas' }, { szerzo: 'u_lia' }) !== null, 'csak a saját utolsó lépés vonható vissza');

// ---- mutatványpróbák és feltételek ----
{
  let m = C.csataOsszecsapasbol(o, (p) => ADAT[p.forras.id]);
  const iD = (nev) => m.resztvevok.find((r) => r.nev === nev).id;
  const [d, l, o1] = [iD('Dorn'), iD('Lia'), iD('Ork 1')];
  m.resztvevok.forEach((r) => { if (!r.rejtett) r.kezdemenyezes = { osszeg: r.id === d ? 20 : r.id === o1 ? 15 : r.id === l ? 12 : 5, sarkany: 1, tul: 1 }; });
  m.sorrend = C.sorrendSzamol(m).sorrend;
  m = C.csataKezdes(m);
  const l2 = (mm, opc) => { m = M.muveletLepes(m, mm, C.ujKulcs(), opc); return m; };
  ellenoriz(m.soron === d, 'Dorn kezd (mutatványpróbák)');
  l2({ tipus: 'tamadas', r: d, cel: o1, cselekves: 'tamadas', tamadas: { nev: 'Pallos' }, osszeg: 14, sebzes: 5, mutatvanyok: ['Éberség', 'Fenyegetés', 'Gúnyolódás'],
    mutatvany_probak: M.mutatvanyProbak([{ id: 'mut_stay_aware', nev: 'Éberség' }, { id: 'mut_threaten', nev: 'Fenyegetés' }, { id: 'mut_taunt', nev: 'Gúnyolódás' }, { id: 'mut_mighty_blow', nev: 'Hatalmas csapás' }]) });
  ellenoriz(m.fuggo.length === 3 && m.fuggo.every((f) => f.fajta === 'mutatvany'), 'a próbát kérő mutatványok függő próbát kapnak (a Hatalmas csapás nem)');
  ellenoriz(M.muveletLeiras(m, { tipus: 'tamadas', r: d, cel: o1, osszeg: 14, talalat: true, sebzes: 5, mutatvanyok: ['Hatalmas csapás (+1d6 sebzés)', 'Kibillentés'], mutatvany_mp: 3 })
    .endsWith(' · Mutatványok (3 MP): Hatalmas csapás (+1d6 sebzés), Kibillentés'), 'a támadás sorában az elköltött mutatványok összeggel (7.3)');
  ellenoriz(M.muveletLeiras(m, { tipus: 'tamadas', r: d, cel: o1, osszeg: 14, talalat: true, sebzes: 5, mutatvanyok: ['Éberség'] }).endsWith(' (Éberség)'), 'régi lépés: a nevek zárójelben');
  const eb = m.fuggo.find((f) => f.mutatvany === 'mut_stay_aware');
  const fe = m.fuggo.find((f) => f.mutatvany === 'mut_threaten');
  const gu = m.fuggo.find((f) => f.mutatvany === 'mut_taunt');
  ellenoriz(M.muveletEllenorzes(m, { tipus: 'mutatvany_proba', proba_id: fe.id, fel: 'cel', osszeg: 10 }, { iranyitott: [d] }) !== null, 'a célpont oldalát a támadó nem dobhatja');
  ellenoriz(M.muveletEllenorzes(m, { tipus: 'mutatvany_proba', proba_id: eb.id, fel: 'cel', osszeg: 10 }, { dm: true }) !== null, 'saját próbánál nincs célpont-oldal');
  l2({ tipus: 'mutatvany_proba', proba_id: eb.id, fel: 'tamado', osszeg: 12, sarkany: 4, tul: 2 });
  ellenoriz(C.probaBonuszok(C.resztvevo(m, d))[0].ertek === 1 && !m.fuggo.some((f) => f.id === eb.id), 'Éberség siker: +1 a következő próbára');
  l2({ tipus: 'mutatvany_proba', proba_id: fe.id, fel: 'tamado', osszeg: 13, sarkany: 3, tul: 2 });
  ellenoriz(!C.probaBonuszok(C.resztvevo(m, d)).length, 'a +1 a következő próbánál elfogy');
  ellenoriz(m.fuggo.some((f) => f.id === fe.id) && m.naplo[m.naplo.length - 1].szoveg.includes('vár'), 'az ellenpróba a másik fél dobására vár');
  l2({ tipus: 'mutatvany_proba', proba_id: fe.id, fel: 'cel', osszeg: 10, sarkany: 2, tul: 1 });
  const orkF = C.resztvevo(m, o1).feltetelek;
  ellenoriz(orkF.some((f) => f.kulcs === 'megfelemlitve' && f.forras === d && f.lejar === 'sajat_kor_vege'), 'Fenyegetés nyert: Megfélemlítve, a fenyegetővel');
  l2({ tipus: 'mutatvany_proba', proba_id: gu.id, fel: 'tamado', osszeg: 11, sarkany: 3, tul: 1 });
  l2({ tipus: 'mutatvany_proba', proba_id: gu.id, fel: 'cel', osszeg: 11, sarkany: 3, tul: 1 });
  ellenoriz(m.fuggo.some((f) => f.id === gu.id && !f.eredmeny.tamado && !f.eredmeny.cel), 'teljes holtverseny: újradobás');
  l2({ tipus: 'mutatvany_proba', proba_id: gu.id, fel: 'tamado', osszeg: 12, sarkany: 3, tul: 1 });
  l2({ tipus: 'mutatvany_proba', proba_id: gu.id, fel: 'cel', osszeg: 11, sarkany: 6, tul: 1 });
  ellenoriz(C.vanFeltetel(C.resztvevo(m, o1), 'gunyolva'), 'Gúnyolódás nyert: Gúnyolva');
  l2({ tipus: 'kovetkezo', r: d });
  ellenoriz(m.soron === o1 && C.resztvevo(m, o1).feltetelek.every((f) => f.elkezdve), 'a megfélemlített köre: a feltételek élnek');
  const mod = C.tamadasModositok(C.resztvevo(m, o1), C.resztvevo(m, d));
  ellenoriz(mod.some((x) => x.eredet === 'Gúnyolva' && x.ertek === -1), 'Gúnyolva: −1 a támadásra');
  l2({ tipus: 'kovetkezo', r: o1 });
  ellenoriz(!C.resztvevo(m, o1).feltetelek.length, 'a köre végén lejár a Megfélemlítve és a Gúnyolva');
  // Fekszik: nem futhat, a Mozgás felállítja; Lefegyverezve: az Előkészítés leveszi
  m = C.feltetelHozzaadas(m, m.soron, { kulcs: 'fekszik' });
  m = C.feltetelHozzaadas(m, m.soron, { kulcs: 'lefegyverezve' });
  const s0 = m.soron;
  ellenoriz(M.muveletEllenorzes(m, { tipus: 'cselekves', r: s0, kulcs: 'futas' }, { iranyitott: [s0] }) !== null, 'fekve nem lehet futni');
  l2({ tipus: 'cselekves', r: s0, kulcs: 'mozgas' });
  ellenoriz(!C.vanFeltetel(C.resztvevo(m, s0), 'fekszik') && m.naplo[m.naplo.length - 1].szoveg.includes('feláll'), 'a Mozgás felállít');
  l2({ tipus: 'cselekves', r: s0, kulcs: 'keszenlet' });
  ellenoriz(!C.vanFeltetel(C.resztvevo(m, s0), 'lefegyverezve'), 'az Előkészítés leveszi a Lefegyverezve feltételt');
}

// ---- lezárás ----
const nj = M.njkAllapotok({ resztvevok: [{ forras: { tipus: 'njk', id: 'n1' }, nev: 'A', egeszseg: 3, allapot: 'aktiv', feltetelek: [{ nev: 'Fekszik' }] }, { forras: { tipus: 'szorny', id: 's' } }] });
ellenoriz(nj.length === 1 && nj[0].egeszseg === 3 && nj[0].feltetelek[0] === 'Fekszik', 'az NJK állapota a lezáráshoz');
ellenoriz(M.csataKarakterei(cs).map((c) => c.id).join() === 'k1,k2', 'a csata karakterei az XP-hez');
const oc = M.osszecsapasCsatabol(cs);
ellenoriz(oc.resztvevok.length === cs.resztvevok.length && oc.resztvevok.every((r) => r.db === 1), 'a csata összecsapás-alakja a nehézséghez');
ellenoriz(M.XP_BESOROLAS['Átlagos'] === 'kozepes' && M.XP_BESOROLAS['Nagyon nehéz'] === 'nehez', 'XP-besorolás a nehézségből');
ellenoriz(JSON.stringify(cs).length < 48000, 'a csata állapota elfér egy cellában');

// ---- valódi szabályadat ----
if (process.env.FAGE_SZABALYOK) {
  const lapok = JSON.parse(fs.readFileSync(process.env.FAGE_SZABALYOK, 'utf8'));
  const vs = lapok['Varázslatok'].map((v) => M.varazslatAdat(v, { akarat: 2 }));
  ellenoriz(vs.every((v) => v && v.nev && Number.isFinite(v.mp.min)), 'minden varázslat átalakul');
  const sebzo = lapok['Varázslatok'].filter((v) => { const r = typeof v.reszletek === 'string' ? JSON.parse(v.reszletek) : v.reszletek; return r && r.sebzes; });
  ellenoriz(sebzo.every((v) => M.varazslatAdat(v, { akarat: 2 }).sebzes), 'minden sebző varázslat sebzése értelmezhető', sebzo.filter((v) => !M.varazslatAdat(v, { akarat: 2 }).sebzes).map((v) => v.nev_hu));
  const gy = lapok['Varázslatok'].filter((v) => { const r = typeof v.reszletek === 'string' ? JSON.parse(v.reszletek) : v.reszletek; return r && r.gyogyitas; });
  ellenoriz(gy.every((v) => { const a = M.varazslatAdat(v); return a.gyogyitas || a.gyogyitas_mp; }), 'a gyógyító varázslatok értelmezhetők');
}

// ---- Mágiapontba kerülő támadás (Erős lövés) ----
{
  let c = C.csataOsszecsapasbol(o, (p) => ADAT[p.forras.id]);
  const rid = (nev) => c.resztvevok.find((r) => r.nev === nev).id;
  const l = rid('Lia'), o1 = rid('Ork 1');
  [[l, 20], [rid('Dorn'), 12], [o1, 8]].forEach(([r, osszeg]) => { c = M.muveletLepes(c, { tipus: 'kezdemenyezes', r, osszeg, sarkany: 1, tul: 1, kockak: [1, 1, 1] }, C.ujKulcs()); });
  c = C.csataKezdes(c);
  const e = (m, ir) => M.muveletEllenorzes(c, m, { iranyitott: ir });
  const mp0 = C.resztvevo(c, l).magiapont;
  ellenoriz(c.soron === l, 'Lia van soron');
  ellenoriz(e({ tipus: 'tamadas', r: l, cel: o1, cselekves: 'tamadas', mp: 99 }, [l]) === 'Nincs elég Mágiapont.', 'a támadás Mágiapont-költsége ellenőrzött');
  ellenoriz(e({ tipus: 'tamadas', r: l, cel: o1, cselekves: 'tamadas', mp: -1 }, [l]) === 'Hibás Mágiapont.', 'negatív Mágiapont nem fogadható el');
  ellenoriz(e({ tipus: 'tamadas', r: l, cel: o1, cselekves: 'tamadas', mp: 2 }, [l]) === null, 'a fedezett Mágiapont elfogadott');
  const mt = { tipus: 'tamadas', r: l, cel: o1, cselekves: 'tamadas', tamadas: { nev: 'Arkánlövés' }, osszeg: 8, talalat: false, sebzes: 0, mp: 2 };
  const leir = M.muveletLeiras(c, mt);
  const c2 = M.muveletLepes(JSON.parse(JSON.stringify(c)), mt, C.ujKulcs());
  ellenoriz(C.resztvevo(c2, l).magiapont === mp0 - 2, 'a mellé ment Erős lövés is elviszi a 2 Mágiapontot', C.resztvevo(c2, l).magiapont);
  ellenoriz(/2 MP/.test(leir), 'a napló jelzi a Mágiapontot', leir);
  const c3 = M.muveletLepes(JSON.parse(JSON.stringify(c)), { ...mt, osszeg: 15, talalat: true, sebzes: 9 }, C.ujKulcs());
  ellenoriz(C.resztvevo(c3, l).magiapont === mp0 - 2 && C.resztvevo(c3, o1).egeszseg < C.resztvevo(c, o1).egeszseg, 'találatnál a sebzés és a Mágiapont is érvényesül');
  const c4 = C.visszavon(JSON.parse(JSON.stringify(c3)), c3.visszavonas[c3.visszavonas.length - 1].kulcs);
  ellenoriz(C.resztvevo(c4, l).magiapont === mp0, 'visszavonásnál a Mágiapont visszajár');
}

// ---- kezek és viselet (8.2) ----
{
  let m = C.csataOsszecsapasbol(o, (p) => ADAT[p.forras.id]);
  const iD = (nev) => m.resztvevok.find((r) => r.nev === nev).id;
  const [d, l] = [iD('Dorn'), iD('Lia')];
  m.resztvevok.forEach((r) => { if (!r.rejtett) r.kezdemenyezes = { osszeg: r.id === d ? 20 : r.id === l ? 15 : 5, sarkany: 1, tul: 1 }; });
  m.sorrend = C.sorrendSzamol(m).sorrend;
  m = C.csataKezdes(m);
  m = C.kezBeallitas(m, d, { fo: 'fgy_mace', mellek: 'pan_medium_shield', viselt: ['fgy_mace', 'pan_medium_shield', 'pan_heavy_mail'] });
  m = C.kezBeallitas(m, l, { fo: 'fgy_staff', mellek: null, viselt: ['fgy_staff'] });
  m = C.feltetelHozzaadas(m, d, { kulcs: 'lefegyverezve' });
  const ijjal = { tipus: 'kez', r: d, kezben: { fo: 'fgy_long_bow', mellek: 'fgy_long_bow', ket: true, viselt: ['fgy_long_bow', 'pan_heavy_mail'] }, szoveg: 'Hosszú íj elő (két kézben)' };
  ellenoriz(M.muveletEllenorzes(m, ijjal, { iranyitott: [d] }) === null, 'a játékos a saját körében előveheti az íjat');
  ellenoriz(M.muveletEllenorzes(m, { ...ijjal, r: l }, { iranyitott: [l] }) === 'Nem te következel.', 'elővétel más körében nem');
  ellenoriz(M.muveletEllenorzes(m, { tipus: 'kez', r: l, kezben: { fo: null, mellek: null, viselt: [] }, szoveg: 'Bot elejtése' }, { iranyitott: [l] }) === null, 'elejtés bármikor (szabad)');
  ellenoriz(M.muveletEllenorzes(m, { ...ijjal, pancel: true }, { iranyitott: [d] }) !== null && M.muveletEllenorzes(m, { ...ijjal, pancel: true }, { dm: true }) === null, 'páncél csatában csak a DM-nél');
  const elotte = m;
  m = M.muveletLepes(m, ijjal, C.ujKulcs());
  const dr = C.resztvevo(m, d);
  ellenoriz(dr.kezben.fo === 'fgy_long_bow' && dr.kezben.ket && dr.cselekves.mellek === 1 && !C.vanFeltetel(dr, 'lefegyverezve'), 'az íj kézben, mellék cselekvés fogyott, a Lefegyverezve lekerült', dr.cselekves);
  ellenoriz(/Hosszú íj elő \(két kézben\) \(Előkészítés\)/.test(m.naplo[m.naplo.length - 1].szoveg || JSON.stringify(m.naplo[m.naplo.length - 1])), 'naplósor', m.naplo[m.naplo.length - 1]);
  const kv = C.karakterValtozasok(elotte, m);
  ellenoriz(kv.k1 && kv.k1.kezben && kv.k1.kezben.fo === 'fgy_long_bow' && !kv.k2, 'a kézváltás a karakterbe íródik', kv);
  const kar = { felszereles: { targyak: [{ id: 'fgy_mace', db: 1, felszerelve: true }, { id: 'fgy_long_bow', db: 1 }, { id: 'pan_medium_shield', db: 1, felszerelve: true }, { id: 'pan_heavy_mail', db: 1, felszerelve: true }] } };
  ellenoriz(C.kezKarakterbe(kar, kv.k1.kezben) && kar.felszereles.kezben.fo === 'fgy_long_bow'
    && kar.felszereles.targyak.filter((t) => t.felszerelve).map((t) => t.id).join() === 'fgy_long_bow,pan_heavy_mail' && !C.kezKarakterbe(kar, kv.k1.kezben), 'beírás a karakterbe (másodszor már nem változik)', kar);
  const vissza = C.visszavon(m, C.ujKulcs());
  const kv2 = C.karakterValtozasok(m, vissza);
  ellenoriz(kv2.k1 && kv2.k1.kezben.fo === 'fgy_mace', 'visszavonáskor a régi kéz íródik vissza', kv2);
  const eldob = { tipus: 'kez', r: d, kezben: { fo: null, mellek: null, ket: false, viselt: ['pan_heavy_mail'] }, szoveg: 'Hosszú íj elejtése' };
  m = M.muveletLepes(m, eldob, C.ujKulcs());
  ellenoriz(C.resztvevo(m, d).cselekves.mellek === 1 && C.resztvevo(m, d).kezben.fo === null, 'elejtés: nem fogy cselekvés');
  ellenoriz(C.sebzesSzamol({ osszeg: 10, pancelertek: 7, atuto: true, atuto_ellen: 'fel' }).vegso === 7 && C.sebzesSzamol({ osszeg: 10, pancelertek: 7, atuto: true }).vegso === 10
    && C.sebzesSzamol({ osszeg: 10, pancelertek: 7, atuto: false, atuto_ellen: 'fel' }).vegso === 3, 'Páncélviselet Mester: átütő ellen a Páncélérték fele');
}

// ---- 8.3: egyszeri módosítók és Páncélérték hatás a támadásban ----
{
  const c0 = JSON.parse(JSON.stringify(cs));
  // Ork 2: Védekezés 11, Páncélérték 4. Az összeg 11 talál; −1 célpont-Védekezés módosítóval 11 sem talál (12 kell)
  let e83 = M.tamadasEredmeny(c0, { cel: O2, osszeg: 11, sebzes: 9 });
  ellenoriz(e83.talalat && e83.v1 === 5, 'alap: 11 talál, 9 − 4 Páncélérték = 5', e83);
  e83 = M.tamadasEredmeny(c0, { cel: O2, osszeg: 11, sebzes: 9, ved_mod: 1 });
  ellenoriz(!e83.talalat && e83.ved === 12, 'célpont Védekezése +1 erre a támadásra: 11 nem talál', e83);
  e83 = M.tamadasEredmeny(c0, { cel: O2, osszeg: 10, sebzes: 9, ved_mod: -1 });
  ellenoriz(e83.talalat, 'célpont Védekezése −1: 10 talál', e83);
  e83 = M.tamadasEredmeny(c0, { cel: O2, osszeg: 11, sebzes: 9, pancel_mod: -2 });
  ellenoriz(e83.v1 === 7, 'Páncélérték −2 erre a támadásra: 9 − 2 = 7', e83);
  e83 = M.tamadasEredmeny(c0, { cel: O2, osszeg: 11, sebzes: 3, pancel_mod: 5 });
  ellenoriz(e83.talalat && e83.v1 === 0, 'a sebzés nem megy nulla alá', e83);
  e83 = M.tamadasEredmeny(c0, { cel: O2, osszeg: 11, sebzes: 9, ved_mod: 99 });
  ellenoriz(e83.ved === 16, 'a kézi módosító ±5-re korlátozott', e83);
  // tartós hatás a célponton: Páncélérték +2 és Védekezés +1
  let h83 = C.hatasHozzaadas(JSON.parse(JSON.stringify(cs)), O2, { nev: 'Kőbőr', cel: 'pancelertek', ertek: 2, lejar: 'csata' });
  h83 = C.hatasHozzaadas(h83, O2, { nev: 'Védő', cel: 'vedekezes', ertek: 1, lejar: 'csata' });
  e83 = M.tamadasEredmeny(h83, { cel: O2, osszeg: 12, sebzes: 9 });
  ellenoriz(e83.talalat && e83.ved === 12 && e83.v1 === 3, 'a célpont hatásai: Védekezés 12, Páncélérték 6', e83);
  // a feltétel módosítója a célpont értékén
  let f83 = C.feltetelHozzaadas(JSON.parse(JSON.stringify(cs)), O2, { kulcs: 'kabult', modositok: [{ cel: 'vedekezes', ertek: -2 }, { cel: 'pancelertek', ertek: -1 }] });
  e83 = M.tamadasEredmeny(f83, { cel: O2, osszeg: 9, sebzes: 9 });
  ellenoriz(e83.talalat && e83.ved === 9 && e83.v1 === 6, 'Kábult −2 Védekezés, −1 Páncélérték: 9 talál, 9 − 3 = 6', e83);
  // játékos nem adhat célpont-módosítót
  let cj = JSON.parse(JSON.stringify(cs));
  const hibaJ = M.muveletEllenorzes(cj, { tipus: 'tamadas', r: D, cel: O2, cselekves: 'tamadas', osszeg: 14, sebzes: 5, ved_mod: -3 }, { iranyitott: [D], dm: false });
  ellenoriz(typeof hibaJ === 'string' && /DM/.test(hibaJ), 'játékos nem módosíthatja a célpont értékeit', hibaJ);
}


// ---- 8.5: a varázslat gépi hatásai ----
{
  const gepiV = M.varazslatAdat({ id: 'vh', nev_hu: 'Hős pajzsa', reszletek: { mp: { min: 6, max: 6, plusz: false }, celertek: { ertek: 12 }, proba: null, ido_kod: 'fo',
    gepi: { hatasok: [{ cel: 'vedekezes', ertek: 1, lejar: 'csata', kire: 'cel' }, { cel: 'pancelertek', ertek: 'akarat', lejar: 'n_kor', korok: 3, kire: 'varazslo' }, { cel: 'sebzes', ertek: 'akarat', lejar: 'csata' }] } } });
  const terv = M.varazsHatasTerv(gepiV, { akarat: 2 });
  ellenoriz(terv && terv.siker.length === 3 && terv.siker[1].ertek === 2 && terv.siker[1].korok === 3, 'a gépi terv feloldja az Akaraterőt', terv);
  ellenoriz(M.varazsHatasTerv(gepiV, { akarat: 0 }).siker.length === 1, 'nulla értékű hatás kimarad');
  ellenoriz(M.varazsHatasTerv(M.varazslatAdat({ id: 'x', reszletek: { mp: { min: 1 } } })) === null, 'gépi adat nélkül nincs terv');
  ellenoriz(M.varazsHatasSzoveg(terv.siker[0]) === '+1 Védekezés (a csata végéig)', 'hatás szövege', M.varazsHatasSzoveg(terv.siker[0]));
  let c5 = JSON.parse(JSON.stringify(cs));
  c5 = M.muveletAlkalmazas(c5, { tipus: 'varazslat', r: L, varazslat: { id: 'vh', nev: 'Hős pajzsa' }, fajta: 'fo', mp: 6, siker: true, osszeg: 14, celok: [D, L], hatas_terv: terv });
  ellenoriz(C.hatasOsszeg(C.resztvevo(c5, D), 'vedekezes') === C.hatasOsszeg(C.resztvevo(cs, D), 'vedekezes') + 1 && C.hatasOsszeg(C.resztvevo(c5, L), 'pancelertek') === 2 && C.hatasOsszeg(C.resztvevo(c5, D), 'pancelertek') === 0,
    'a hatás a célpontokra, a varázslón élő hatás a varázslóra kerül', C.resztvevo(c5, D).hatasok);
  ellenoriz((C.resztvevo(c5, D).hatasok.find((h) => h.cel === 'vedekezes' && h.nev === 'Hős pajzsa') || {}).forras === 'Hős pajzsa', 'a hatás forrása a varázslat neve');
  // kudarc: nem ellenálló célpont feltételt és hatást kap
  const tilt = M.varazslatAdat({ id: 'vt', nev_hu: 'Zavarás', reszletek: { mp: { min: 4, max: 4 }, celertek: { ertek: 11 }, ido_kod: 'fo', proba: { tulajdonsag: 'tul_willpower', fokusz: [], ellen: 'varazsero' },
    gepi: { kudarc: { feltetelek: [{ kulcs: 'fekszik' }], hatasok: [{ cel: 'proba', ertek: -2, lejar: 'n_kor', korok: 'akarat' }] } } } });
  const tt = M.varazsHatasTerv(tilt, { akarat: 2 });
  ellenoriz(tt && tt.siker.length === 0 && tt.kudarc.feltetelek.length === 1 && tt.kudarc.hatasok[0].korok === 2, 'kudarc terv', tt);
  let c6 = JSON.parse(JSON.stringify(cs));
  c6 = M.muveletAlkalmazas(c6, { tipus: 'varazslat', r: L, varazslat: { id: 'vt', nev: 'Zavarás' }, fajta: 'fo', mp: 4, siker: true, osszeg: 13, celok: [O1], proba: { tul: 'tul_willpower', fokuszok: [], celertek: 13, nev: 'Akaraterő' }, hatas_terv: tt });
  const fg = c6.fuggo.find((f) => f.cel === O1);
  ellenoriz(fg && fg.kudarc && fg.kudarc.feltetelek.length === 1, 'a függő próba viszi a kudarc hatását');
  let c7 = M.muveletAlkalmazas(JSON.parse(JSON.stringify(c6)), { tipus: 'celpont_proba', proba_id: fg.id, osszeg: 20 });
  ellenoriz(!C.vanFeltetel(C.resztvevo(c7, O1), 'fekszik') && C.hatasOsszeg(C.resztvevo(c7, O1), 'proba') === 0, 'ellenálló célpont nem kap semmit');
  c7 = M.muveletAlkalmazas(JSON.parse(JSON.stringify(c6)), { tipus: 'celpont_proba', proba_id: fg.id, osszeg: 5 });
  ellenoriz(C.vanFeltetel(C.resztvevo(c7, O1), 'fekszik') && C.probaBonuszok(C.resztvevo(c7, O1), 'tul_willpower').some((b) => b.ertek === -2), 'a nem ellenálló célpont Fekszik és −2 próba hatást kap');
  // sikertelen varázslat nem tesz hatást
  let c8 = M.muveletAlkalmazas(JSON.parse(JSON.stringify(cs)), { tipus: 'varazslat', r: L, varazslat: { id: 'vh', nev: 'Hős pajzsa' }, fajta: 'fo', mp: 6, siker: false, osszeg: 5, celok: [], hatas_terv: null });
  ellenoriz(C.hatasOsszeg(C.resztvevo(c8, D), 'vedekezes') === C.hatasOsszeg(C.resztvevo(cs, D), 'vedekezes'), 'a sikertelen varázslat nem ad hatást');
}

// ---- 8.6: próbák csatán belül ----
{
  const lp = (m, mit) => M.muveletLepes(mit, m, 'k' + Math.random());
  const sor = (r, tul, extra = {}) => ({ r, tul, proba_nev: tul, ...extra });
  // egyéni próba Célértékkel
  let p = lp({ tipus: 'proba_kiir', mod: 'egyeni', cim: 'Éberség', celertek: 11, sorok: [sor(L, 'tul_perception', { proba_nev: 'Észlelés (Keresés)' })] }, cs);
  let f = p.fuggo.find((x) => x.fajta === 'proba');
  ellenoriz(f && f.mod === 'egyeni' && f.celertek === 11 && f.sorok.length === 1 && f.sorok[0].nev === 'Lia', 'egyéni próba kiírva', f);
  ellenoriz(/Éberség/.test(p.naplo[p.naplo.length - 1].szoveg) && /Célérték 11/.test(p.naplo[p.naplo.length - 1].szoveg), 'a kiírás a naplóban Célértékkel', p.naplo[p.naplo.length - 1]);
  ellenoriz(M.muveletEllenorzes(p, { tipus: 'proba_kiir', mod: 'egyeni', sorok: [sor(D, 'tul_strength')] }, { iranyitott: [D] }) !== null, 'játékos nem írhat ki próbát');
  ellenoriz(M.muveletEllenorzes(p, { tipus: 'proba_kiir', mod: 'szembe', sorok: [sor(D, 'tul_strength')] }, { dm: true }) !== null, 'szembenálló próbához két résztvevő kell');
  ellenoriz(M.muveletEllenorzes(p, { tipus: 'proba_kiir', mod: 'egyeni', sorok: [sor('nincs', 'tul_strength')] }, { dm: true }) !== null, 'ismeretlen résztvevővel nincs próba');
  ellenoriz(M.muveletEllenorzes(p, { tipus: 'proba_dobas', proba_id: f.id, kinek: L, osszeg: 12, sarkany: 4, tul: 2 }, { iranyitott: [D] }) !== null, 'más résztvevő próbáját a játékos nem dobhatja');
  ellenoriz(M.muveletEllenorzes(p, { tipus: 'proba_dobas', proba_id: f.id, kinek: L, osszeg: 12, sarkany: 4, tul: 2 }, { iranyitott: [L] }) === null, 'a saját próbát a játékos dobhatja');
  ellenoriz(M.muveletEllenorzes(p, { tipus: 'proba_dobas', proba_id: f.id, kinek: D, osszeg: 12 }, { dm: true }) !== null, 'aki nincs a próbában, nem dobhat');
  // a dobás siker: a bónusz-hatás ('kovetkezo_proba') elfogy, a napló kiírja az eredményt
  p = C.hatasHozzaadas(p, L, { nev: 'Áldás', cel: 'proba', ertek: 1, lejar: 'kovetkezo_proba' }) && p;
  const p1 = lp({ tipus: 'proba_dobas', proba_id: f.id, kinek: L, osszeg: 12, sarkany: 4, tul: 2 }, p);
  ellenoriz(C.hatasOsszeg(C.resztvevo(p1, L), 'proba') === 0, 'a következő próbáig tartó hatás elfogy a dobással');
  ellenoriz(/siker/.test(p1.naplo[p1.naplo.length - 1].szoveg) && /12 vs 11: siker$/.test(p1.naplo[p1.naplo.length - 1].szoveg), 'egyéni próba eredménye a naplóban, a Célérték egyszer', p1.naplo[p1.naplo.length - 1]);
  ellenoriz(M.probaAllas(p1.fuggo[0]).sikeres.length === 1, 'a Célérték elérése siker');
  ellenoriz(M.muveletEllenorzes(p1, { tipus: 'proba_dobas', proba_id: f.id, kinek: L, osszeg: 5 }, { dm: true }) !== null, 'egy oldalt kétszer nem lehet dobni');
  // lezárás következmény nélkül, aztán következménnyel
  const z0 = lp({ tipus: 'proba_lezar', proba_id: f.id }, p1);
  ellenoriz(!(z0.fuggo || []).length, 'a lezárt próba kikerül a függők közül');
  const pk = lp({ tipus: 'proba_dobas', proba_id: f.id, kinek: L, osszeg: 6, sarkany: 1, tul: 2 }, p);
  const z1 = lp({ tipus: 'proba_lezar', proba_id: f.id, kovetkezmeny: { kire: 'sikertelen', feltetel: { kulcs: 'fekszik' }, hatas: { cel: 'vedekezes', ertek: -1, lejar: 'n_kor', korok: 2 }, sebzes: { mennyi: 4, mod: 'atuto' } } }, pk);
  const lz = C.resztvevo(z1, L);
  ellenoriz(C.vanFeltetel(lz, 'fekszik') && C.hatasOsszeg(lz, 'vedekezes') === C.hatasOsszeg(C.resztvevo(pk, L), 'vedekezes') - 1 && lz.egeszseg === 14, 'a következmény: feltétel, hatás, átütő sebzés a sikertelenre', { f: lz.feltetelek, h: lz.hatasok, e: lz.egeszseg });
  ellenoriz(/Fekszik|Fekve/.test(z1.naplo[z1.naplo.length - 1].szoveg) || /sebzés/.test(z1.naplo[z1.naplo.length - 1].szoveg), 'a következmény a naplóban', z1.naplo[z1.naplo.length - 1]);
  const z2 = lp({ tipus: 'proba_lezar', proba_id: f.id, kovetkezmeny: { kire: 'sikertelen', feltetel: { kulcs: 'fekszik' } } }, p1);
  ellenoriz(!C.vanFeltetel(C.resztvevo(z2, L), 'fekszik'), 'a sikeres résztvevő nem kapja a sikertelennek szánt következményt');
  const z3 = lp({ tipus: 'proba_lezar', proba_id: f.id, megsem: true, kovetkezmeny: { kire: 'mind', sebzes: { mennyi: 9 } } }, pk);
  ellenoriz(C.resztvevo(z3, L).egeszseg === 18 && !(z3.fuggo || []).length, 'az elvetett próba semmit nem tesz');
  ellenoriz(M.muveletEllenorzes(p1, { tipus: 'proba_lezar', proba_id: f.id }, { iranyitott: [L] }) !== null, 'a próbát csak a DM zárhatja le');
  // páncéllal: a Páncélérték levonódik
  const zp = lp({ tipus: 'proba_lezar', proba_id: f.id, kovetkezmeny: { kire: 'mind', sebzes: { mennyi: 5, mod: 'pancellal' } } }, p);
  ellenoriz(C.resztvevo(zp, L).egeszseg === 13, 'páncél nélküli résztvevőnél a teljes sebzés', C.resztvevo(zp, L).egeszseg);
  // szembenálló próba
  let s = lp({ tipus: 'proba_kiir', mod: 'szembe', cim: 'Birkózás', sorok: [sor(D, 'tul_strength', { proba_nev: 'Erő (Birkózás)' }), sor(O1, 'tul_strength', { mod: 1 })] }, cs);
  const fs = s.fuggo.find((x) => x.fajta === 'proba');
  ellenoriz(fs.mod === 'szembe' && fs.sorok.length === 2 && fs.celertek === null, 'szembenálló próba két sorral, Célérték nélkül');
  s = lp({ tipus: 'proba_dobas', proba_id: fs.id, kinek: D, osszeg: 14, sarkany: 3, tul: 3 }, s);
  ellenoriz(!M.probaAllas(s.fuggo[0]).kesz && /1\/2/.test(s.naplo[s.naplo.length - 1].szoveg), 'az első dobás után a másikra vár', s.naplo[s.naplo.length - 1]);
  const s2 = lp({ tipus: 'proba_dobas', proba_id: fs.id, kinek: O1, osszeg: 12, sarkany: 6, tul: 1 }, s);
  const a2 = M.probaAllas(s2.fuggo[0]);
  ellenoriz(a2.kesz && a2.nyert === D && a2.vesztes === O1 && /Dorn nyert/.test(s2.naplo[s2.naplo.length - 1].szoveg), 'a nagyobb összeg nyer', a2);
  const s3 = lp({ tipus: 'proba_dobas', proba_id: fs.id, kinek: O1, osszeg: 14, sarkany: 5, tul: 1 }, s);
  ellenoriz(M.probaAllas(s3.fuggo[0]).nyert === O1, 'azonos összegnél a sárkánykocka dönt');
  const s4 = lp({ tipus: 'proba_dobas', proba_id: fs.id, kinek: O1, osszeg: 14, sarkany: 3, tul: 5 }, s);
  ellenoriz(M.probaAllas(s4.fuggo[0]).nyert === O1, 'azonos sárkánykockánál a nagyobb tulajdonság dönt');
  const s5 = lp({ tipus: 'proba_dobas', proba_id: fs.id, kinek: O1, osszeg: 14, sarkany: 3, tul: 3 }, s);
  ellenoriz(s5.fuggo[0].sorok.every((x) => x.eredmeny === null) && /holtverseny/.test(s5.naplo[s5.naplo.length - 1].szoveg), 'teljes holtversenynél újra kell dobni', s5.naplo[s5.naplo.length - 1]);
  const sz = lp({ tipus: 'proba_lezar', proba_id: fs.id, kovetkezmeny: { kire: 'vesztes', feltetel: { kulcs: 'fekszik' } } }, s2);
  ellenoriz(C.vanFeltetel(C.resztvevo(sz, O1), 'fekszik') && !C.vanFeltetel(C.resztvevo(sz, D), 'fekszik'), 'a vesztes kapja a következményt');
  const sn = lp({ tipus: 'proba_lezar', proba_id: fs.id, kovetkezmeny: { kire: 'nyertes', hatas: { cel: 'tamadas', ertek: 1, lejar: 'kovetkezo_tamadas' } } }, s2);
  ellenoriz(C.hatasOsszeg(C.resztvevo(sn, D), 'tamadas') === 1 && C.hatasOsszeg(C.resztvevo(sn, O1), 'tamadas') === 0, 'a nyertes kapja a hatást');
  // csoportos próba
  let g = lp({ tipus: 'proba_kiir', mod: 'csoport', cim: 'Bátorság', celertek: 13, celertek_rejtett: true, sorok: [sor(D, 'tul_willpower', { proba_nev: 'Akaraterő (Bátorság)' }), sor(L, 'tul_willpower'), sor(L, 'tul_willpower'), sor(O1, 'tul_willpower')] }, cs);
  const fg2 = g.fuggo.find((x) => x.fajta === 'proba');
  ellenoriz(fg2.sorok.length === 3 && fg2.celertek === 13 && fg2.celertek_rejtett, 'csoportos próba, az ismétlődő sor kimarad');
  ellenoriz(!/13/.test(g.naplo[g.naplo.length - 1].szoveg), 'a rejtett Célérték nem kerül a naplóba', g.naplo[g.naplo.length - 1].szoveg);
  g = lp({ tipus: 'proba_dobas', proba_id: fg2.id, kinek: D, osszeg: 15, sarkany: 2, tul: 3 }, g);
  g = lp({ tipus: 'proba_dobas', proba_id: fg2.id, kinek: L, osszeg: 9, sarkany: 2, tul: 3 }, g);
  ellenoriz(!M.probaAllas(g.fuggo[0]).kesz && /2\/3/.test(g.naplo[g.naplo.length - 1].szoveg), 'csoportos próba: még nem mindenki dobott');
  g = lp({ tipus: 'proba_dobas', proba_id: fg2.id, kinek: O1, osszeg: 13, sarkany: 1, tul: 0 }, g);
  const ag = M.probaAllas(g.fuggo[0]);
  ellenoriz(ag.kesz && ag.sikeres.length === 2 && ag.sikertelen.length === 1 && ag.sikertelen[0] === L, 'a Célértéket elérők sikeresek', ag);
  ellenoriz(!/Célérték|vs 13/.test(g.naplo[g.naplo.length - 1].szoveg), 'a kész csoportos próba naplója sem mutatja a rejtett Célértéket', g.naplo[g.naplo.length - 1].szoveg);
  const gz = lp({ tipus: 'proba_lezar', proba_id: fg2.id, kovetkezmeny: { kire: 'sikertelen', feltetel: { kulcs: 'fekszik' }, hatas: { cel: 'proba', ertek: -2, lejar: 'n_kor', korok: 2, tul: 'tul_willpower' } } }, g);
  ellenoriz(C.vanFeltetel(C.resztvevo(gz, L), 'fekszik') && C.probaBonuszok(C.resztvevo(gz, L), 'tul_willpower').some((b) => b.ertek === -2) && !C.vanFeltetel(C.resztvevo(gz, D), 'fekszik'), 'csoportos következmény csak a sikertelenre');
  const gt = lp({ tipus: 'proba_lezar', proba_id: fg2.id, kovetkezmeny: { kire: [D, O1, 'idegen'], sebzes: { mennyi: 2, mod: 'atuto' } } }, g);
  ellenoriz(C.resztvevo(gt, D).egeszseg === 23 && C.resztvevo(gt, L).egeszseg === 18, 'kézzel kijelölt érintettek (csak a próba résztvevői közül)');
  // Célérték nélküli csoportos próba: a DM dönt
  const gd = lp({ tipus: 'proba_kiir', mod: 'csoport', cim: 'Hangos kiáltás', sorok: [sor(D, 'tul_communication'), sor(L, 'tul_communication')] }, cs);
  const fd = gd.fuggo.find((x) => x.fajta === 'proba');
  const gd2 = lp({ tipus: 'proba_dobas', proba_id: fd.id, kinek: L, osszeg: 10, sarkany: 1, tul: 1 }, lp({ tipus: 'proba_dobas', proba_id: fd.id, kinek: D, osszeg: 7, sarkany: 1, tul: 1 }, gd));
  ellenoriz(M.probaAllas(gd2.fuggo[0]).dontes && M.probaErintettek(gd2.fuggo[0], 'sikertelen').length === 0 && M.probaErintettek(gd2.fuggo[0], 'mind').length === 2, 'Célérték nélkül a DM dönt, a „mind” és a kézi lista működik');
  // a játékos nézetében a rejtett résztvevő sora nem látszik
  const rej = lp({ tipus: 'proba_kiir', mod: 'csoport', cim: 'Hang', sorok: [sor(D, 'tul_perception'), sor(V, 'tul_perception')] }, cs);
  const jn = M.jatekosNezet(rej, { beallitas: {}, iranyitott: [D], szerzo: 'u1' });
  const jf = jn.fuggo.find((x) => x.fajta === 'proba');
  ellenoriz(jf && jf.sorok.length === 1 && jf.sorok[0].r === D, 'a játékos nem látja a rejtett résztvevő sorát', jf);
  const csakRejtett = lp({ tipus: 'proba_kiir', mod: 'egyeni', cim: 'Titok', sorok: [sor(V, 'tul_perception')] }, cs);
  ellenoriz(!M.jatekosNezet(csakRejtett, { iranyitott: [D] }).fuggo.length, 'csak rejtett résztvevős próba nem látszik a játékosnak');
  // visszavonás
  const vv = M.muveletLepes(p, { tipus: 'visszavonas' }, 'vv1');
  ellenoriz(!(vv.fuggo || []).length, 'a kiírt próba kiírása visszavonható');
  const vl = C.visszavon(z1, 'vv2');
  ellenoriz((vl.fuggo || []).some((x) => x.fajta === 'proba') && C.resztvevo(vl, L).egeszseg === 18, 'a lezárás következményestől visszavonható');
}

console.log(hibak ? `\n${hibak} hiba (${db} ellenőrzésből).` : `\nMind a ${db} ellenőrzés sikeres.`);
process.exit(hibak ? 1 : 0);
