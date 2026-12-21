// A vázlatnyelv beolvasójának és párosításának tesztje (web/js/kampany/vazlat.js, 9.1). Futtatás: node tools/teszt/vazlat.mjs
// A minta szöveg kitalált (a könyvek szövege nem kerülhet a repóba).
import * as V from '../../web/js/kampany/vazlat.js';
import * as E from '../../web/js/kampany/elem.js';

let hibak = 0;
let db = 0;
function ellenoriz(feltetel, leiras, extra) {
  db++;
  console.log((feltetel ? '✓ ' : '✗ ') + leiras + (feltetel || extra === undefined ? '' : '  ' + JSON.stringify(extra)));
  if (!feltetel) hibak++;
}
let szamlalo = 0;
const ujId = (elotag) => elotag + '_t' + (++szamlalo);

const MINTA = `# Kaland: Minta rezidencia
horog: Meghívás a fesztivál előtti napokra
konfliktus: Egy titkos szövetség
cél: Megtalálni a hamisítót
formátum: három
jelleg: kampány
téma: árulás, kötelesség
fájl: Rezidencia DM fuzet.pdf

## Rész: Érkezés
szerep: felvonás

### Jelenet: Eligazítás [szerepjáték] @Tiszti ház !Herwyrt
> Az ajtó nyikorogva nyílik.
> A teremben csend van.
titok: A DM titka.
titok: Még egy titok.
cél: Információt szerezni
akadály: Hallgat a szolga
miért: Fél a gazdájától
megoldás: Meggyőzés
  hosszabban kifejtve
megoldás: Megvesztegetés
nehézség: könnyű
fájl: Terkep 1.png [kiosztható, térkép]

### Jelenet: Éjszakai csata [harc, felfedezés]

@@ Helyszín: Tiszti ház (hely) < Minta rezidencia helye
koncepció: Egy szűk, régi épület
szerep: titokzatos, ismerős
fájl: Tiszti ház DM füzet.pdf [12. oldal]

@@ Helyszín: Minta rezidencia helye (telepules)

!! NJK: Herwyrt
szerep: segítő
jegyzet: A szolga

kapcsolat: Herwyrt -> Tiszti ház: tagja [régóta]
// ez kimarad
`;

const b = V.beolvas(MINTA);
ellenoriz(b.hibak.length === 0, 'a minta hiba nélkül beolvasható', b.hibak);
ellenoriz(b.elemek.map((e) => e.tipus).join(',') === 'kaland,resz,jelenet,jelenet,helyszin,helyszin', 'az elemek sorrendje és típusa', b.elemek.map((e) => e.tipus));
const kaland = b.elemek[0];
ellenoriz(kaland.adat.formatum === 'harom' && kaland.adat.jelleg === 'kampany', 'a formátum és a jelleg kulccsá oldódik', kaland.adat);
ellenoriz(JSON.stringify(kaland.adat.temak) === '["árulás","kötelesség"]', 'a téma vesszős lista');
ellenoriz(b.elemek[1].szuloKulcs === kaland.kulcs && b.elemek[1].adat.szerep === 'felvonas', 'a rész a kaland alá kerül, a szerep kulcs');
const jel = b.elemek[2];
ellenoriz(jel.szuloKulcs === b.elemek[1].kulcs, 'a jelenet a rész alá kerül');
ellenoriz(JSON.stringify(jel.adat.tipusok) === '["szerepjatek"]', 'a jelenettípus feloldása ékezettel', jel.adat.tipusok);
ellenoriz(jel.helyszinNevek[0] === 'Tiszti ház' && jel.njkNevek[0] === 'Herwyrt', 'a helyszín és az NJK a jelenet sorából', [jel.helyszinNevek, jel.njkNevek]);
ellenoriz(jel.adat.felolvasando === 'Az ajtó nyikorogva nyílik.\nA teremben csend van.', 'a > sorok a felolvasandó szöveg', jel.adat.felolvasando);
ellenoriz(jel.adat.titkok === 'A DM titka.\nMég egy titok.', 'az ismételt titok sorokba fűződik', jel.adat.titkok);
ellenoriz(jel.adat.konfliktusok.length === 1 && jel.adat.konfliktusok[0].miert === 'Fél a gazdájától', 'cél, akadály, miért egy konfliktus', jel.adat.konfliktusok);
ellenoriz(jel.adat.megoldasok.length === 2 && jel.adat.megoldasok[0].szoveg === 'Meggyőzés\nhosszabban kifejtve', 'a megoldás ismételhető, a behúzott sor folytatás', jel.adat.megoldasok);
ellenoriz(jel.adat.nehezseg === 'konnyu', 'a nehézség ékezet nélkül is kulcs');
ellenoriz(JSON.stringify(b.elemek[3].adat.tipusok) === '["harc","felfedezes"]', 'több jelenettípus', b.elemek[3].adat.tipusok);
const hely = b.elemek[4];
ellenoriz(hely.adat.fajta === 'hely' && hely.szuloNev === 'Minta rezidencia helye', 'a helyszín fajtája és szülője', [hely.adat.fajta, hely.szuloNev]);
ellenoriz(JSON.stringify(hely.adat.szerepek) === '["titokzatos","ismeros"]', 'a helyszínszerepek listája', hely.adat.szerepek);
ellenoriz(b.fajlok.length === 3 && b.fajlok[1].jelolok.kioszthato && b.fajlok[1].jelolok.terkep, 'a fájl jelölői', b.fajlok.map((f) => f.jelolok));
ellenoriz(b.fajlok[2].jelolok.oldal === '12', 'az oldalszám jelölő');
ellenoriz(b.njkk.length === 1 && b.njkk[0].adat.szerep === 'segito', 'az NJK blokk szerepe', b.njkk);
ellenoriz(b.kapcsolatok.length === 1 && b.kapcsolatok[0].tipus === 'tagja' && b.kapcsolatok[0].megjegyzes === 'régóta', 'a kapcsolat sor', b.kapcsolatok);

// Hibás sorok: soronkénti jelzés, a beolvasás nem áll le
const h = V.beolvas('# Kaland: X\nismeretlenkulcs: 1\nformátum: valami\nhelytelen sor\n### Jelenet: Y [nincsilyen]\n');
ellenoriz(h.hibak.length === 4 && h.hibak.map((x) => x.sor).join(',') === '2,3,4,5', 'a hibák soronként jelennek meg', h.hibak);
ellenoriz(h.elemek.length === 2, 'a hibás sorok után a beolvasás folytatódik');
const nevtelen = V.beolvas('# Kaland: Kalandorok\n');
ellenoriz(nevtelen.elemek[0].nev === 'Kalandorok', 'a „Kaland” szóval kezdődő név nem sérül');
ellenoriz(V.beolvas('## Rész: A').hibak.length === 1, 'kaland nélküli rész jelzést kap');
ellenoriz(V.egyszerusit('  Éjszakai   CSATA ') === 'ejszakai csata', 'az összehasonlítás ékezet- és kisbetű-független');

// Párosítás a meglévőkkel
const cel = { vilag_id: '', kampany_id: 'k1' };
const meglevoHely = E.ujElem('helyszin', cel, 'h_regi', 'Tiszti ház');
meglevoHely.adat.fajta = 'hely';
meglevoHely.adat.koncepcio = 'Már megírt koncepció';
const ctx = { elemek: [meglevoHely], njkk: [{ id: 'n1', nev: 'Herwyrt' }], kapcsolatok: [], cel, ujId };
const t = V.terv(b, ctx);
const hSor = t.sorok.find((s) => s.nev === 'Tiszti ház');
ellenoriz(hSor.dontes === 'meglevo' && hSor.id === 'h_regi', 'a meglévő helyszín név szerint párosul (nem lesz másolat)');
ellenoriz(!hSor.valtozas.includes('koncepcio') && hSor.valtozas.includes('szerepek'), 'meglévő elemnél csak az üres mezők töltődnek', hSor.valtozas);
const fel = V.terv(b, ctx, {}, { feluliras: true });
ellenoriz(fel.sorok.find((s) => s.nev === 'Tiszti ház').valtozas.includes('koncepcio'), 'felülírással a meglévő mező is változik');
ellenoriz(t.sorok.filter((s) => s.dontes === 'uj').length === 5, 'az új elemek száma', t.osszegzes);
const szulo = t.mentendo.find((e) => e.nev === 'Minta rezidencia helye');
ellenoriz(!!szulo && hSor.id === 'h_regi', 'a szülő helyszín új elem, a meglévő helyszín marad');
const jelElem = t.mentendo.find((e) => e.nev === 'Eligazítás');
const reszElem = t.mentendo.find((e) => e.nev === 'Érkezés');
const kalandElem = t.mentendo.find((e) => e.tipus === 'kaland');
ellenoriz(jelElem.szulo_id === reszElem.id && reszElem.szulo_id === kalandElem.id, 'az új fa szülő-gyerek kapcsolatai', [jelElem.szulo_id, reszElem.id]);
ellenoriz(jelElem.kampany_id === 'k1' && jelElem.vilag_id === '', 'az új elem a megadott kampányé');
ellenoriz(jelElem.adat.allapot === 'vazlat', 'az új elem vázlat állapotú');
ellenoriz(t.mentendo.indexOf(kalandElem) < t.mentendo.indexOf(reszElem) && t.mentendo.indexOf(reszElem) < t.mentendo.indexOf(jelElem), 'a mentés sorrendje szülő előbb');
ellenoriz(E.ellenoriz(jelElem, E.index(t.mentendo)).length === 0, 'az új jelenet átmegy az elemellenőrzésen');
const tipusok = t.kapcsolatok.map((k) => k.tipus).sort().join(',');
ellenoriz(tipusok === 'itt_tortenik,szerepel,tagja', 'a kapcsolatok: helyszín, szereplő, explicit', tipusok);
const itt = t.kapcsolatok.find((k) => k.tipus === 'itt_tortenik');
ellenoriz(itt.honnan === jelElem.id && itt.hova === 'h_regi', 'a jelenet a meglévő helyszínhez kötődik', itt);
const sz = t.kapcsolatok.find((k) => k.tipus === 'szerepel');
ellenoriz(sz.honnan === 'n1' && sz.hova === jelElem.id, 'az NJK szerepel a jelenetben');
ellenoriz(t.kapcsolatok.every((k) => k.kampany_id === 'k1'), 'a kapcsolatok a kampányhoz tartoznak');
ellenoriz(kalandElem.adat.njkk.length === 1 && kalandElem.adat.njkk[0].njk_id === 'n1' && kalandElem.adat.njkk[0].szerep === 'segito', 'az NJK a kaland fontos NJK-i közé kerül', kalandElem.adat.njkk);
ellenoriz(t.fajlok.length === 3 && t.fajlok[0].gazdaId === kalandElem.id, 'a fájlok gazdája az elem azonosítója');

// Ismeretlen NJK és helyszín: figyelmeztetés, semmi nem törik
const ismeretlen = V.terv(V.beolvas('# Kaland: Z\n## Rész: R\n### Jelenet: J @Nincs !Senki\n'), { ...ctx, njkk: [], elemek: [] });
ellenoriz(ismeretlen.kapcsolatok.length === 0 && ismeretlen.figyelmeztetesek.length === 2, 'ismeretlen helyszín és NJK figyelmeztetés, kapcsolat nélkül', ismeretlen.figyelmeztetesek);

// Újrabeolvasás: ugyanaz a vázlat a már mentett elemekre nem hoz létre másolatot
const mentett = t.mentendo.map((e) => ({ ...e, verzio: 1 }));
const masodik = V.terv(b, { ...ctx, elemek: mentett.concat([meglevoHely]), kapcsolatok: t.kapcsolatok });
ellenoriz(masodik.sorok.every((s) => s.dontes === 'meglevo'), 'másodszori beolvasáskor minden elem meglévő', masodik.sorok.map((s) => s.dontes));
ellenoriz(masodik.mentendo.length === 0 && masodik.kapcsolatok.length === 0, 'másodszorra nincs mentendő elem és kapcsolat', [masodik.mentendo.length, masodik.kapcsolatok.length]);
const jelDontes = V.terv(b, ctx, { [b.elemek[1].kulcs]: 'kihagy' });
ellenoriz(!jelDontes.mentendo.some((e) => e.tipus === 'jelenet'), 'kihagyott rész alól a jelenetek is kimaradnak');

// Fájlok párosítása
const p = V.fajlParosit(b.fajlok, [{ name: 'rezidencia dm fuzet.PDF' }, { name: 'Terkep 1.jpg' }, { name: 'Felesleg.png' }]);
ellenoriz(p.parok.length === 2 && p.hianyzo.length === 1 && p.felesleges.length === 1, 'a fájlok név szerint párosulnak, kiterjesztés és kisbetű nélkül is', [p.parok.length, p.hianyzo.length, p.felesleges.length]);
ellenoriz(p.hianyzo[0].nev === 'Tiszti ház DM füzet.pdf', 'a hiányzó fájl neve');
const kep = V.kepBejegyzes(b.fajlok[2], { kep: 'a', belyeg: 'b' }, true);
ellenoriz(kep.pdf === true && kep.terkep === false && kep.cim === 'Tiszti ház DM füzet (12. oldal)', 'a PDF bejegyzése címmel és oldallal', kep);
ellenoriz(V.kepBejegyzes(b.fajlok[1], { kep: 'a', belyeg: 'b' }, false, { szel: 10, mag: 5 }).terkep === true, 'a térkép jelölő a képen érvényes');

// 9.2: ismeretlen helyszín és NJK létrehozása vázlatként
const ujV = V.beolvas('# Kaland: Z\n## Rész: R\n### Jelenet: J @Új torony !Új Mira\n### Jelenet: K @új torony !Új Mira\nkapcsolat: Új Mira -> Új torony: tagja\n');
const lt = V.terv(ujV, { ...ctx, njkk: [], elemek: [] }, {}, { letrehoz: true });
const torony = lt.mentendo.filter((e) => e.tipus === 'helyszin');
ellenoriz(torony.length === 1 && torony[0].adat.fajta === 'hely' && torony[0].adat.allapot === 'vazlat', 'az ismeretlen helyszín egyszer, vázlatként jön létre', torony.map((e) => e.nev));
ellenoriz(lt.njkLetrehozando.length === 1 && lt.njkLetrehozando[0].nev === 'Új Mira', 'az ismeretlen NJK egyszer kerül a létrehozandók közé', lt.njkLetrehozando);
ellenoriz(lt.kapcsolatok.length === 5 && lt.figyelmeztetesek.length === 0, 'két jelenet: helyszín és szereplő kapcsolat, plusz a megadott', [lt.kapcsolatok.length, lt.figyelmeztetesek.length]);
ellenoriz(lt.sorok.some((s) => s.auto && s.nev === 'Új torony'), 'az automatikus helyszín az előnézetben is sorként látszik');
const csere = V.njkAzonositoCsere(lt, { [lt.njkLetrehozando[0].id]: 'n_valodi' });
ellenoriz(csere.kapcsolatok.every((k) => !String(k.honnan + k.hova).includes(V.NJK_UJ)) && csere.kapcsolatok.some((k) => k.honnan === 'n_valodi'), 'a helyőrző NJK azonosítók cserélődnek a kapcsolatokban');
const kalNjk = V.terv(V.beolvas('# Kaland: Q\n!! NJK: Új Mira\nszerep: ellenfél\n'), { ...ctx, njkk: [], elemek: [] }, {}, { letrehoz: true });
const kalCsere = V.njkAzonositoCsere(kalNjk, { [kalNjk.njkLetrehozando[0].id]: 'n_x' });
ellenoriz(kalCsere.mentendo[0].adat.njkk[0].njk_id === 'n_x' && kalCsere.mentendo[0].adat.njkk[0].szerep === 'ellenfel', 'a kaland NJK-listájában is cserélődik az azonosító', kalCsere.mentendo[0].adat.njkk);
ellenoriz(V.terv(ujV, { ...ctx, njkk: [], elemek: [] }).mentendo.every((e) => e.tipus !== 'helyszin'), 'létrehozás nélkül az ismeretlen helyszín nem jön létre');

// 9.2: névkiegészítés a szövegmezőkben
ellenoriz(JSON.stringify(V.tokenKeres('A teremben @Tis', 15)) === '{"jel":"@","kezdet":11,"szuro":"Tis"}', 'a @ szó felismerése a kurzor előtt', V.tokenKeres('A teremben @Tis', 15));
ellenoriz(V.tokenKeres('Írj a pista@példa.hu címre', 20) === null, 'e-mail cím nem indít kiegészítést');
ellenoriz(V.tokenKeres('Hé! Ez más', 10) === null, 'a mondat végi felkiáltójel nem indít kiegészítést');
ellenoriz(V.tokenKeres('Itt van !Her', 12).jel === '!', 'a ! szó felismerése');
ellenoriz(V.tokenKeres('szöveg @', 8).szuro === '', 'üres szűrővel az összes javaslat jön');
const jv = V.javaslatok('@', 'tiszt', { elemek: [meglevoHely, E.ujElem('helyszin', cel, 'h2', 'Régi tiszti lak'), E.ujElem('jelenet', cel, 'j1', 'Tiszti vacsora')] });
ellenoriz(jv.lista.length === 2 && jv.lista[0].nev === 'Tiszti ház', 'helyszín javaslatok: csak helyszín, a névkezdet előre', jv.lista.map((x) => x.nev));
ellenoriz(V.javaslatok('!', 'her', { njkk: [{ id: 'n1', nev: 'Herwyrt' }, { id: 'n2', nev: 'Mira' }] }).lista.length === 1, 'NJK javaslatok név szerint szűrve');
ellenoriz(V.javaslatok('!', 'herwyrt', { njkk: [{ id: 'n1', nev: 'Herwyrt' }] }).pontos === true, 'pontos egyezésnél nem kínálunk újat');

// 9.4: kiosztható jelölő
import * as AN from '../../web/js/kampany/anyag.js';
import * as JL from '../../web/js/kampany/jelenet.js';
const kk = V.kepBejegyzes({ nev: 'level.png', jelolok: { kioszthato: true, terkep: false, oldal: '' } }, { kep: 'k1', belyeg: 'b1' }, false, { szel: 10, mag: 5 });
ellenoriz(kk.kioszthato === true, 'a kiosztható jelölő a képen érvényes', kk);
ellenoriz(!('kioszthato' in V.kepBejegyzes({ nev: 'x.pdf', jelolok: { kioszthato: true, terkep: false, oldal: '' } }, { kep: 'a', belyeg: 'b' }, true)), 'PDF-en a jelölő nem hat');
ellenoriz(JL.kepekNorm([kk, { kep: 'p', pdf: true, kioszthato: true }]).map((k) => !!k.kioszthato).join() === 'true,false', 'a kepekNorm megtartja a jelölőt, PDF-nél eldobja');
const ka = AN.kepAnyagok([kk, { kep: 'k2', belyeg: 'b2', cim: 'Másik' }]);
ellenoriz(ka.length === 1 && ka[0].fajta === 'kep' && ka[0].id === 'k_k1' && ka[0].kepek[0].kep === 'k1' && AN.anyagHibak(ka[0]).length === 0, 'a kiosztható kép kép-anyagként, hibák nélkül', ka);

// 9.5: az NJK kvalitatív blokkja
const nb = V.beolvas(`# Kaland: K
!! NJK: Orwyn atya
szerep: segítő
jegyzet: a kalandban
koncepció: Öreg pap.
megjelenés: Szürke szakáll,
  kopott köpeny.
titok: Hamisít.
titok: Fél a tűztől.
dm-jegyzet: Ne öld meg.
`);
ellenoriz(nb.hibak.length === 0, 'az NJK kvalitatív kulcsai ismertek', nb.hibak);
const kv = V.njkKvalitativ(nb.njkk[0].adat);
ellenoriz(kv.koncepcio === 'Öreg pap.' && kv.megjelenes === 'Szürke szakáll,\nkopott köpeny.' && kv.titkok === 'Hamisít.\nFél a tűztől.', 'a mezők és az ismételt titok', kv);
ellenoriz(!('szerep' in kv) && nb.njkk[0].adat.szerep === 'segito', 'a kaland szerepe külön marad');
const eg = V.njkSzerepEgyesites({ koncepcio: 'Régi', nyilvanos: '' }, { koncepcio: 'Új', nyilvanos: 'Ismert pap', titkok: 'T' }, false);
ellenoriz(eg.szerep.koncepcio === 'Régi' && eg.szerep.nyilvanos === 'Ismert pap' && eg.szerep.titkok === 'T' && eg.valtozott.join() === 'nyilvanos,titkok', 'meglévő NJK: csak az üres mezők', eg);
ellenoriz(V.njkSzerepEgyesites({ koncepcio: 'Régi' }, { koncepcio: 'Új' }, true).szerep.koncepcio === 'Új', 'felülírással a kitöltött is cserélődik');
ellenoriz(V.njkSzerepEgyesites({ koncepcio: 'Ugyanaz' }, { koncepcio: 'Ugyanaz' }, true).valtozott.length === 0, 'azonos érték nem változás');

console.log(hibak ? `\n${hibak} HIBA (${db} ellenőrzésből)` : `\nMind a ${db} ellenőrzés sikeres.`);
process.exit(hibak ? 1 : 0);
