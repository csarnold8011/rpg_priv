# A kód térképe

Claude munkafájlja: ha egy modulhoz nyúlsz, itt keresd (grep), ne olvasd végig. Ha új modul vagy fontos függvény kerül be, ide egy sort kell írni (az állapot és a döntések a Claude projekt `claude/rendszerkeret-es-dontesek.md` indexében és a lépéstervekben vannak).

## Felület

Fordítás nélkül, React 18 és htm, ES modulok. Belépési pont: `index.html`. Stílus: `web/css/app.css` (csak tokenek). `web/js/sync.js` (6.4 óta `helyiModositas`), `web/js/api.js`.

### `web/js/app/`

- `main`, `belepes`
- `dm`: a DM nézetek közös adata, `useDm` (5.6 óta exportálva). A kampányoldalon 6.3 óta Jegyzetfüzet panel, 6.4 óta „Játék” gomb és Alkalmak panel, 6.5 óta Csapatkassza, 6.6 óta Boltok panel; 7.2 óta a Csapat panelen a hősök alatt „Karakter-szintű NJK-k”, a Karakterek oldal csak a hősöket mutatja, `NjkAtalakitoGomb` a karakterlap fejlécében (Hőssé alakítás vagy NJK-vá alakítás).
- `jatekos`: a kampánynézet Kampány, Anyagok, Jegyzetek és Napló fülekkel (`KampanyTartalom`, `fulGomb`); 6.5 óta a Kampány fülön Csapatkassza, 6.6 óta a fülek alatt a nyitott boltok kártyája; 7.2 óta a Csapat panelen „Velük tartó NJK-k” (csak ha a DM a játékoshoz rendelte); 7.4 óta a Dobás gomb (`DobasSav`) mind a négy fülön.
- `jatek`: kampánynézet, Dobás panel; 7.4 óta két füllel („Próba karakterrel” és „Gyorsdobás”), a választott fül eszközönként megmarad, a DM-nél a karakter-szintű NJK is dobhat.
- `jatekkozben` (7.4): `GyorsDobas` (3d6 próba, 1d6, 2d6, NdX, módosító, címke, Célérték, rejtett), `NjkProbaParbeszed` (az NJK, a karakter-szintű NJK vagy a lény próbája, „Ellenpróba a hősök ellen”), `SpontanNjkParbeszed` (7.5 óta `kezdoNev`), `JatekNjkPanel` (7.5 óta `onNyit`, `cimNelkul`), `ekezetNelkul`.
- `iranyito` (7.5): a DM irányítóközpont elemei: `ESZKOZOK`, `IranyitoSav` (pontok jelvénnyel, a kalandfa a Jelenet pont alatt, Kéznél és javaslatok, összecsukás), `useKezenel` (az alkalom adatában; alkalom nélkül az eszközön, `elokeszitettKezenel`), `Fiok` (húzható szélesség eszközönként, `useFiokMod`), `ElemNezet` (kampányelem, NJK, karakter, lény, összecsapás, kiosztott anyag olvasónézete, kapcsolatokkal, Kitűzés gombbal), `feloldo`, `keresoSorok`, `Kereso` (Ctrl+K), `KeresoGomb`.
- `dobasnaplo`; `probakeres` (6.4 óta a Próbák panel kívülről kaphat kérést: `kerendo`; `useLapok` exportálva); `bestiarium`.
- `njk`: NJK-tár lista szint- és szerepszűrővel (7.2 óta „karakter-szintű” szerep, a karakter-szintű NJK-k a lista elején a karakterlapra mutatva; „NJK-vá alakítás” párbeszéd, `NjkkaAlakitas`), Új NJK szinttel, változattal, követő- és társmintával, `kezdoMod`, az NJK lépéses szerkesztője. A statblokk szerkesztőjében `VarazslatSzerk`: a könyvek varázslatai arkánum szerint (`statblokk.varazslatok`), hiányzó arkánumfókusz gombbal.
- `njk_lepesek`: az NJK-szerkesztő lépései a könyv 5. fejezete szerint, öröklés panel, hol szerepel.
- `osszecsapas` (7.2 óta a Hozzáadás panel NJK-k fülén a karakter-szintű NJK-k, `forras.tipus: 'karakter'`); `csata` (DM csatanézet, közös támadás-, varázslat-, gyógyítás- és próbaablakok, lezárás; 7.3 óta a támadás és a varázslat `mutatvany_mp`-t és a hatással bővített mutatványneveket küld); `csatasav` (a játékos Csata sávja).
- `anyagok` (6.2): az anyag megjelenítése, levél pergamenen, szerkesztő kivágással, kiosztás párbeszéd, az elem Kiosztható anyagok panele, a DM Kiosztott anyagok panele az alanyokkal, kivetítő, a játékos Anyagok nézete és a felugró megmutatás; 6.3 óta a megnyitó `kiegeszites`, az Ismeretek `alanyJegyzetek` helye.
- `jegyzetfuzet` (6.3): `useJegyzetfuzet` (optimista horog ütközéskezeléssel), `Jegyzetfuzet`, `JegyzetSzerkeszto`, `JegyzetAblak`, `KapcsolodoJegyzetek`, `UtkozesAblak`, `useJegyzetJelveny`.
- `alkalom` (6.4): `useAlkalom` (optimista horog eseménygyűjtéssel; 7.5 óta az indításkor beolvasztja az alkalom nélkül kitűzötteket), `KampanyAlkalmakPanel`, a DM Játék nézete `JatekOldal` (7.5 óta az irányítóközpont: bal sáv, középen a jelenet és a csapat, oldalfiók az eszközökkel `eszkozTartalom`, `CsataEszkoz` „Gyors csata” gombbal, kereső; a `KalandOszlop` `csupasz` módban a sávban, a jelenetkártyán Kitűzés): alkalomsáv, kalandfa és ütemsor, jelenetkártya (6.5 óta a jutalomelemek „Kiosztom” gombbal, a kincs mellett „Zsákmány elosztása”; 6.6 óta „Boltok” szakasz; 7.4 óta a szereplők NJK-ján és lényén „Próba”), 7.4 óta a jobb hasáb tetején Gyorsdobás és NJK-k panel, csapat (6.7 óta alatta a pihenés), csapatkassza, Boltok panel, gyorsjegyzet, eseménynapló; a lezárás; a kalandnapló `KalandnaploOldal`.
- `kalandnaplo` (6.4): a játékos Napló füle és jelvénye.
- `kioszt` (6.5): `useKiosztas` (`reward.give`, `reward.undo`, a válasz a tárolt állapotba), `KiosztomGomb`, `JutalomKiosztasParbeszed`, `ZsakmanyParbeszed`, `KasszaMozgasParbeszed`, `KasszaPanel`, `JutalomElemSorok`, `KiosztasDoboz`.
- `karakter_jutalmak` (6.5): a karakterlap „Címek, tagságok, ereklyék” szakasza.
- `vasarlas` (6.6): `useBoltok` (`shop.open`, `shop.close`, `shop.buy`, `shop.undo`), `elemPillanatkep`, `BoltNyitasParbeszed`, `BoltGomb`, `BoltokPanel`, `JatekosBoltok`, `BoltAblak`.
- `pihenes` (6.7): `PihenesParbeszed`, `CsapatPihenes` (`character.rest`, `character.rest.undo`), `KarakterPihenes`, `sulyosBe`.
- `epito`: előkészítő adat horga, automatikus mentés, öröklés jele, általános elemszerkesztő lépéses móddal, kapcsolatok, világ, Sablontár; regisztrációs tárak: `SAJAT_MEZOK`, `SAJAT_LEPESEK`, `VILAG_PANELEK`, `SABLON_PANELEK`.
- `epito_keret` (fülek, kampánykeret a jutalomtérképpel és a választható szabályok kártyáival, kampányelemek, kampány dobótáblái), `epito_kaland`, `epito_jelenet`, `epito_helyszin` (üzlet és kínálat, földrajzi fa, helyszínkötés), `epito_szereplo`, `epito_jutalom` (jutalomtérkép rácsa, jutalomkötés, a bolt mágikus tételei; 6.5 óta a kiosztás doboza), `epito_isteni`, `epito_kepek` (2026. december óta PDF is: `k.pdf`, rajzolt bélyeg, nem lehet térkép; a kiosztható anyagok forrásképei közül kimarad).
- `dobotabla` (generátor, Dobótáblák oldal), `kozos` (6.5 óta `PenzBevitel`).
- `karakterlap`: 6.1 óta jegyzetek, pénz gyorssor; 6.5 óta jutalmak szakasza, ✦ jel; 6.7 óta pihenés; 7.1 óta a leltár a tételekből újraszámolva (`leltarNezet`), −1 és +1, `DarabLepteto`, Tárgy hozzáadása darabszámmal, `ElveszAblak`.
- `kezben` (8.2): `KezbenFiok` (két kézhely, viselet, kézbe vehető tárgyak, páncél csatában csak a DM-nél), `CsataKezben` (a résztvevő lenyílója, `kez` műveletet küld), `karakterKezbol`. A karakterlapon a `KezbenPanel` használja; a csatában a DM résztvevőpanelje és a játékos Csata sávja; a DM csatanézete a karakterlapon váltott kezeket a résztvevőre tükrözi (`latottKez`).
- `varazslo`, `varazslo_lepesek`, `szintlepes`, `szintlepes_lepesek`, `kockadobo` (7.4 óta más kockák: `Kockak`), `proba` (7.4 óta `ki`, `onEllenproba`), `mutatvanyvalaszto` (7.3 óta ragadós kosársáv, `--sav-margo`), `kepek` (`pdfBetoltes`, `pdfElore`, `PdfAblak`: a PDF blob URL-ként, az eszköz tárába nem kerül), `xpkiosztas`, `ikonok`.

A kampányoldali modulok (`alkalom`, `csata`, `osszecsapas`, `kioszt`, `pihenes`, `vasarlas`, `epito_jelenet`) saját `aktivKarakter` szűrője 7.2 óta a karakter-szintű NJK-t kihagyja; a `probakeres` nem.

### Szabályok tiszta függvényei

- `web/js/karakter/`: adat (a régi szerkezetű karakter átállítása megőrzi az XP-t, a jutalmakat, a felszerelést, a pihenési naplót és az utolsó csatát), `karakterSzamol` (mágikus tárgy azonosítója `alap~ko_…` és `alap~vb_…`), ellenőrzés, varázsló (7.1 óta `csomagMeret`, `tetelDarab`, `felszerelesFrissit` darabban), szintlépés, mágia, leltár (7.1 óta `darabban: true`, `alapDarab`, `sajatAzonosito`), XP, `jegyzet.js`, `jutalmak.js`, `pihenes.js`, `kezek.js` (8.2: `felszereles.kezben` = { fo, mellek }, `kezNorm` a régi `felszerelve` jelekből is, `kezbeVesz`, `kezbolEl`, `kezCsere`, `ketKezes` (íj, számszeríj, hosszú lőfegyver is), `targyFajta`, `viseltPancel`, `viseltLista`, `kezAlkalmaz`, `valtasFajta`). A számoló a pajzst csak a mellékkézben, a fegyvert csak kézben veszi felszereltnek; képzetlen páncélos Védekezése is csökken; `lap.kezben`, `lap.atuto_ellen` ('fel' a Páncélviselet Mesterénél).
- `web/js/jatek/`: `iranyito.js` (7.5: `keresoSor`, `illeszkedes`, `keres`, `csoportosit`, `CSOPORTOK`, `utvonal`, `keresheto`, `jelenetJavaslatai`, `FIOK`, `fiokSzelesseg`, `fiokMod`, `fiokLep`, `fiokVissza`), `proba.js`, `mutatvany.js` (7.3: `koltesSzoveg`, `koltesElemek`, `koltesOsszeg`, `mutatvanyTipp`), `naplo.js` (7.4 óta `sarkany`, `kockaJel`, a név a `ki` mezőből), `gyorsdobas.js` (7.4: `GYORS_KOCKAK`, `KOCKA_OLDALAK`, `kockaBeallitas`, `modositoBol`, `gyorsDobas`, `SPONTAN_SZEREPEK`, `SPONTAN_MINTAK`, `tulajdonsagokBol`, `spontanNjk`), `probakeres.js`, `leny.js` (8.1: `ARKANLOVES`, `EROS_LOVES_MP`, arkánlövés a támadások közt), `csatasugo.js` (8.3: `hatasHozzaadSugo`; 8.1: súgószövegek a csatagombokhoz, `Tipp` a `web/js/app/kozos.js`-ben), `njk.js`, `osszecsapas.js`, `csata.js` (8.3: `HATAS_CELOK`, `HATAS_IDOTARTAMOK`, `hatasCelAdat`, `hatasHozzaadas` (korok, forras, tul), `hatasTorles`, `hatasReszek`, `feltetelModositok`, `feltetelHozzaadas` `modositok` mezővel, `probaBonuszok(r, tul)`; 8.2: `atutoEllen`, `kezValtasFajta`, `kezNormal`, `kezBeallitas`, `kezKarakterbe`, a `karakterValtozasok` a `kezben`-t is visszaírja, a háttér `csataKarakterek_` beírja; 8.1: `sebzesOsztasTerv`, `sebzesOsztas`, `sebzesOsztasSzoveg`, `felreAllitas`, `visszaHozas`, `inaktiv` állapot), `csatamuvelet.js` (8.3: `egyszeriMod`, a támadás `ved_mod` és `pancel_mod` mezője (csak DM), a célpont Páncélérték hatása; 8.2: `kez` művelet, `elotte` mezővel; támadásnál `mp`; 7.3 óta `muveletLeiras` a „Mutatványok (N MP)” sorral).
- `web/js/kampany/`: `elem.js` (típusok, szintek, öröklés, `anyagok`), `fa.js`, `kapcsolat.js`, `keret.js` (`keretAlmufajai`, `szabalyAjanlott`, `ajanlottSzabalyok`), `kaland.js`, `jelenet.js`, `helyszin.js`, `bolt.js`, `szereplo.js` (`OROKOLHETO`), `jutalom.js`, `isteni.js`, `generator.js` (a dobótáblák formátuma a fejében; a soronkénti `ertek` mezőt a hívó modul értelmezi; `kocka: 'lista'` választható lista), `anyag.js`, `jegyzetfuzet.js`, `alkalom.js` (7.5 óta `kezenel`: `kezenelNorm`, `kituz`, `levesz`, `kezenelUrites`, `kezenelOsszefesul`, az `atvitel` örökíti), `alkalom_ido.js`, `kioszt.js`, `vasarlas.js`.

### Design rendszer másolata

`web/kaland/` (`bundle.js`, `bundle.css`, `tokenek.css`). DM: pergamen vagy gyertyafény, játékos: erdő vagy holdfény. A `dragon` arany kizárólag a sárkánykockáé, a Mutatványponté, a Legendás fenyegetésé, az erősítés jelvényéé, a kivágás keretéé és a mutatványkosár szegélyéé. Betűk: Cinzel, Alegreya, Alegreya Sans, Caveat (kézírás). A `K.DiceRoll` csak 3d6-ot rajzol; más kockához a `kockadobo.js` `Kockak` eleme.

## Háttér

`backend/*.gs`: `Main` (útválasztó), `Adat`, `Belepes`, `Jogosultsag`, `Karakterek` (`njk` jelző, `character.npc`), `Njk` (szintek, öröklés, `NJK_OROKOLHETO`, `npc.detach`), `Osszecsapasok`, `Csatak` (a lezárás az utolsó csatát a karakterekbe írja), `Kampanyok` (`kassza`, `boltok`, `valasztott_szabalyok`; a karakter-szintű NJK szűrése), `Dobasok` (benne `share.send`; a `roll.log` bármennyi kockát és a `reszletek` objektumot tárolja), `Anyagok` (`share.update`, `share.seen`, `share.image.add`), `Jegyzetek` (`note.save`, `note.archive`), `Alkalmak` (`session.save`, `session.get`, `session.delete`), `Jutalmak` (`reward.give`, `reward.undo`, `kasszaNezet_`), `Boltok` (`shop.open`, `shop.close`, `shop.buy`, `shop.undo`), `Pihenes` (`character.rest`, `character.rest.undo`, `csataUtolsoBeirasa_`), `Szabalyok`, `Import`, `Beallitas`, `Verzio` (változásfigyelés), `Epito` (Kampányépítő, képek; `element.image.add` `pdf` mezővel PDF-et is fogad, %PDF fejléccel, legfeljebb kb. 10 MB).

Generált fájlok: `backend/Sema.gs` (`python3 tools/sema_general.py`, forrás: `schema/sema.json`), `backend/Csatamotor.gs` (`tools/csatamotor_general.py`, a `web/js/jatek/osszecsapas.js`, `csata.js`, `csatamuvelet.js` modulokból), `dist/Kod.gs` (`python3 tools/backend_osszefuz.py`, ez a Csatamotort is elkészíti).

Azonosítók: karakter `k_…`, kiosztás `ko_…`, vásárlás `vb_…`, pihenés `pi_…`, elem `el_…`, kapcsolat `ln_…`.

## Útvonalak (hash alapú)

- `#/dm/...`, `#/jatekos/...`
- Varázslók: `#/<birodalom>/karakter/<id>/keszites/<lépés>` és `.../szintlepes/<lépés>`
- Bestiárium: `#/dm/bestiarium/<szörny id>`; NJK-tár: `#/dm/njk/<NJK id>` (a karakter-szintű NJK a `#/dm/karakter/<id>` lapon)
- Összecsapás: `#/dm/kampany/<k>/osszecsapas/<id>`; csata: `#/dm/kampany/<k>/csata/<id>`
- Játék nézet: `#/dm/kampany/<id>/jatek` (7.5 óta teljes szélességű, a DM menü a fejléc gombjával nyílik, `dm--teljes`); kalandnapló: `#/dm/kampany/<id>/naplo[/<alkalom id>]`
- Kampányépítő: `#/dm/kampany/<id>/epito[/keret | /kalandok | /helyszinek | /szereplok | /jutalmak | /isteni | /elemek | /elem/<id> | /dobotablak]`, `#/dm/vilag[/<id>[/elem/<id>]]`, `#/dm/sablonok[/<id>]`, `#/dm/dobotablak`
- Játékos: `#/jatekos/kampany/<id>` (`/anyagok`, `/jegyzetek`, `/naplo`); karakterlap `#/jatekos/karakter/<id>` és `#/dm/karakter/<id>`

## Tesztek

Mind zöld. A kimenetből elég az összesítő sor (például `| tail -3`).

`node tools/teszt/futtat.js` (háttér, 450; a `dist/Kod.gs`-t teszteli, háttérváltozás után előbb `python3 tools/backend_osszefuz.py`). A `tools/teszt/` alatt: `karakter.mjs` (81), `varazslo.mjs` (48), `szintlepes.mjs` (44), `karakterlap.mjs` (38), `jegyzet.mjs` (14), `proba.mjs` (30), `mutatvany.mjs` (52; `FAGE_SZABALYOK=<lapok.json>` esetén több), `naplo.mjs` (58), `gyorsdobas.mjs` (22), `iranyito.mjs` (35), `probakeres.mjs` (54), `leny.mjs` (47), `csatasugo.mjs` (10), `njk.mjs` (40), `osszecsapas.mjs` (47), `csata.mjs` (82), `csatamuvelet.mjs` (75; valódi szabályadattal több), `kampany.mjs` (297; valódi szabályadattal 300), `anyag.mjs` (44), `jegyzetfuzet.mjs` (31), `alkalom.mjs` (55), `kioszt.mjs` (46), `vasarlas.mjs` (29), `pihenes.mjs` (44).
- `web/js/app/hatasok.js` (8.3): `KORULMENYEK`, `korulmenyModositok`, `hatasSzoveg`, `Hatasok` (a résztvevő hatáslistája és felvevője), `FeltetelModosito`, `feltetelModositoAdat`. A `TamadasAblak` `dm` jelzője mutatja az egyszeri módosítókat; a Varázslat ablak a Varázserőt és az MP-költséget a hatásokból módosítja.
