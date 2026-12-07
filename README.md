# rpg_priv

Családi Fantasy AGE webapp: DM felület és játékos felület. Saját használatra.

Ebben a repóban **csak program kód** van. Minden tartalom (szabályadatbázis, karakterek, kalandok, szabálykönyv-szövegek) a Google Drive-on van, és csak jelszavas belépéssel, az Apps Script háttéren keresztül érhető el. A szabálykönyvek szövege soha nem kerül ide.

## Szerkezet

| Mappa | Tartalom |
| --- | --- |
| `backend/` | Google Apps Script háttér (belépés, jogosultság, végpontok, első beállítás) |
| `dist/Kod.gs` | A háttér egy fájlba fűzve, az Apps Script szerkesztőbe másoláshoz (generált) |
| `schema/sema.json` | A két táblázat lapjai és oszlopai; ebből készül a `backend/Sema.gs` |
| `index.html` | A felület nyitóoldala (belépés, utána a szerep szerint DM vagy játékos nézet): https://csarnold8011.github.io/rpg_priv/ |
| `web/js/app/` | A felület: `main.js` (belépési pont), `belepes.js`, `dm.js`, `jatekos.js`, `jatek.js` (közös játékelemek), `kozos.js`, `ikonok.js`, a karakterkészítő varázsló (`varazslo.js` keret és mentés, `varazslo_lepesek.js` a tíz lépés és az élő karakterlap), a szintlépés-varázsló (`szintlepes.js` keret, `szintlepes_lepesek.js` az öt lépés), a karakterlap (`karakterlap.js`, játék és szerkesztés mód), a karakterkép (`kepek.js`: gyorsítótár, kivágás, feltöltés), az XP kiosztása (`xpkiosztas.js`) és a kockadobó (`kockadobo.js`, Dobj vagy Beírom) |
| `web/js/` | Közös modulok: `api.js` (háttérhívások), `sync.js` (szinkronréteg), `szabalyok.js` (szabályadat a böngészőben) |
| `web/js/karakter/` | A karakter adatszerkezete és számolása: `adat.js` (szerkezet, átállás a korábbiról), `szamol.js` (végértékek a döntésekből, magyarázattal), `ellenoriz.js` (figyelmeztetések), `felszereles.js` (kezdő csomag), `varazslo.js` (a varázsló lépéseinek logikája), `szintlepes.js` (a szintlépés logikája), `magia.js` (arkánumok varázslatai fokozatonként), `xp.js` (XP-küszöbök és jutalmak), `leltar.js` (játék közbeni vásárlás, eladás, pénz, tárgyak), `fegyver.js` (beépített fegyverek: ököl és rögtönzött fegyver; a fegyverek kézi DM-módosítása), `pihenes.js` (szusszanás, alvás, meditáció, Súlyos sebek), `tablak.js`, `szabalyindex.js` |
| `web/js/kampany/` | A Kampányépítő (5. lépés) tiszta függvényei: `elem.js` (típusok, szintek, öröklés), `fa.js`, `kapcsolat.js`, `keret.js` (kampánykeret a könyv 1. fejezete szerint), `kaland.js` (2. fejezet), `jelenet.js` (3. fejezet: jelenetek, típusok aránya), `helyszin.js` és `bolt.js` (4. fejezet), `szereplo.js` (5. fejezet), `jutalom.js` (6. fejezet: jutalmak, jutalomtérkép, véletlen tárgyak), `generator.js` (dobótáblák). Felület: `web/js/app/epito.js`, `epito_keret.js`, `epito_kaland.js`, `epito_jelenet.js`, `epito_helyszin.js`, `epito_szereplo.js`, `epito_jutalom.js`, `epito_kepek.js` (az elemek képei és térképei), `dobotabla.js`; háttér: `backend/Epito.gs` |
| `web/kaland/` | A design rendszer másolata (komponensek, tokenek), lásd `web/kaland/README.md` |
| `web/css/app.css` | A felület elrendezése, csak tokenekkel |
| `web/vendor/` | React 18 és htm helyben (nincs fordítási lépés) |
| `web/teszt.html` | A háttér tesztoldala (alapozás) |
| `tools/` | Generálók és a háttér helyi tesztje |
| `docs/` | Telepítési útmutató |

## Fejlesztés

```bash
python3 tools/sema_general.py      # schema/sema.json -> backend/Sema.gs
python3 tools/backend_osszefuz.py  # backend/*.gs -> dist/Kod.gs (előtte a csatamotort is lefordítja: backend/Csatamotor.gs)
node tools/teszt/futtat.js         # a háttér helyi tesztje (Google szolgáltatások utánzatával, 440 ellenőrzés)
node tools/teszt/karakter.mjs      # a karakterszámoló tesztje (az Alapkönyv példakarakterével, 81 ellenőrzés)
node tools/teszt/varazslo.mjs      # a karakterkészítő varázsló logikájának tesztje (48 ellenőrzés)
node tools/teszt/szintlepes.mjs    # a szintlépés-varázsló logikájának tesztje (44 ellenőrzés)
node tools/teszt/karakterlap.mjs   # XP és a játék közbeni leltár tesztje (26 ellenőrzés)
node tools/teszt/proba.mjs         # a próbák szabályainak tesztje (30 ellenőrzés)
node tools/teszt/mutatvany.mjs     # a mutatványkezelő tesztje (34; FAGE_SZABALYOK=<lapok.json> esetén a valódi szabályadattal 38)
node tools/teszt/naplo.mjs         # a dobásnapló sorainak és szűrésének tesztje (58)
node tools/teszt/gyorsdobas.mjs    # a gyorsdobás és a spontán NJK tesztje (22, 7.4)
node tools/teszt/probakeres.mjs    # a DM próbakérés tesztje (54)
node tools/teszt/csata.mjs         # a csatamotor tesztje (67)
node tools/teszt/csatamuvelet.mjs  # a csatalépések, varázslatok, a játékos szűrt csatája és a lezárás tesztje (65; valódi szabályadattal 68)
node tools/teszt/kampany.mjs       # a Kampányépítő tiszta függvényei: öröklés, fa, kapcsolatok, kampánykeret, dobótábla-generátor, kalandok, jelenetek, helyszínek, boltok, szereplők, jutalmak (248)
node tools/teszt/alkalom.mjs       # az élő munkamenet és a kalandnapló tiszta függvényei (55)
node tools/teszt/pihenes.mjs       # a pihenés (szusszanás, alvás, meditáció, Súlyos sebek) tiszta függvényei (44)
node tools/helyi_szerver.js        # a felület kipróbálása helyben, bemutató adatokkal (--ures: üres adatbázis)
```

A helyi szerver a felületet és a háttérkódot is kiszolgálja (utánzott Google szolgáltatásokkal, csak memóriában). A szabályadat alapból a karakterteszt minta sorai; `--szabalyok <fájl.json>` kapcsolóval a valódi Szabályadatbázis exportja tölthető be (ez a fájl a szabálykönyvek szövegét tartalmazza, ezért soha nem kerülhet a repóba). Megnyitás: `http://localhost:8080/#kapcsolat=http%3A%2F%2Flocalhost%3A8080%2Fapi`, belépés: Arnold / sarkany1 (DM), Anna / anna1 (mesterjátékos), Bence / bence1.

A `backend/Csatamotor.gs` generált fájl: a `web/js/jatek/osszecsapas.js`, `csata.js` és `csatamuvelet.js` modulokból készül (`python3 tools/csatamotor_general.py`), így a háttér a játékosok csatalépéseit ugyanazzal a kóddal alkalmazza, mint a felület. Ne szerkeszd kézzel.

A felület fordítási lépés nélkül fut: a `web/js/app/` modulok böngészőben futó ES modulok, a sablonok a `htm` könyvtárral készülnek (JSX helyett), a komponensek a `window.Kaland` névtérből jönnek.

Telepítés: [docs/telepites.md](docs/telepites.md).

A tervezési döntések a Claude projektben vannak (`claude/rendszerkeret-es-dontesek.md`, `claude/alapozas-terv.md`, `claude/karakterkeszito-terv.md`).
