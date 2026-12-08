# Helyi kipróbálás és böngészős végigpróbálás

Claude munkafájlja. Csak akkor olvasd, ha helyben futtatsz vagy böngészőben próbálsz.

## Helyi szerver

`node tools/helyi_szerver.js --szabalyok <lapok.json> --port 8090`

- Bemutató adatok: Arnold / sarkany1 (DM), Anna / anna1 (mesterjátékos), Bence / bence1 (Dorn játékosa). Kapcsolók: `--ures`, `--keses <ms>`.
- Ha a szabályadatban nincs dobótábla, kitalált bemutató táblákat tölt be.
- `--szabalyok` nélkül a karakterszámoló tesztjének minta sorai (például `fgy_mace`, `pan_heavy_leather`), árak és mutatványok nélkül. Eladáshoz és csomagokhoz a `tools/teszt/karakter_minta.mjs` `LAPOK`-jából árakkal és csomagos nevekkel („Nyílvessző (20)”, „Gyertya (2)”) bővített `lapok.json` kell a repón kívül; a mutatványválasztóhoz a valódi szabályadat; NJK-próbához elég a `LAPOK` egy-két kitalált `Szörnyek` sorral.
- Valódi szabályadat: a Szabályadatbázis xlsx exportja a Drive-ról a repón kívülre, majd `python3 -I tools/szabalyadat_json.py <xlsx> <repón kívüli lapok.json>`. Amíg egy Import még nincs betöltve, a táblái kézzel fésülhetők a `lapok.json`-ba (a `Dobótáblák` kulcs alá).
- A bemutató kampány („Az elveszett torony”) dobásnaplójában van egy 5 Mutatványpontos dobás (Dorn, Szívósság (Ivás)) „Mutatványok rögzítése” gombbal; rögzítés után újra kipróbáláshoz a szervert újra kell indítani.
- A szerver naplóját a repón kívülre irányítsd (a repóban egy régi `szerver.log` van).
- A szerver memóriája a futások között megmarad (a futó alkalom is), tiszta próbához újra kell indítani; a kampányok azonosítója indításonként más (a DM nyitóoldalán az első `#/dm/kampany/` hivatkozásból vagy a `campaigns.list` hívásból).

## Adatok előkészítése API-val

POST a `/api` címre, törzs `{ action, token, adat }`; a token a `fage.munkamenet` localStorage kulcsban vagy a `login` válaszában. Hívható a lapból, Node-ból vagy Pythonból.

A bemutató adatokban nincs világ, kaland, NJK, összecsapás és lezárt csata. Minták:

- Elem: `element.save` lapos mezőkkel (`uj: true`, `id` `el_…`, `tipus`, `nev`, `kampany_id`, `adat`, `szulo_id`); kapcsolat: `link.save` (`uj: true`, `id` `ln_…`, `honnan`, `hova`, `tipus`, `kampany_id`).
- Jutalmak (6.5): kaland, jelenet kinccsel, jutalom elemek `jutalma` kapcsolattal a jelenethez.
- Bolt (6.6): település `arszorzo`-val, alatta `fajta: 'uzlet'` helyszínek kínálattal, jelenet `itt_tortenik` kapcsolattal, pénz a hősnek `reward.give`-vel.
- Pihenés (6.7): `combat.start` a hősökkel (`resztvevok`: `forras: { tipus: 'karakter', id }`, `egeszseg`, `allapot`), majd `combat.close`; Súlyos sebek: `campaign.frame.save` `keret: { szabalyok: { sulyos_sebek: true } }`.
- Karakter-szintű NJK (7.2): `character.create` `njk: true`-val és `kampany_id`-vel; összecsapás `encounter.save`-vel.
- NJK a kampányhoz (7.4): `npc.save` `kampanyok: [<kampány id>]`-vel és statblokkal.
- Kész harcos és mágus: a varázsló tiszta függvényeivel a repón kívüli szkriptben (`varazslo.js`: `modszerBeallit`, `sorbanDob`, `fajBeallit`, `hatterBeallit`, `osztalyBeallit`, `arkanumokBeallit`, `kapottBeallit`, `felszerelesFrissit`; vagy a `karakterlap.mjs` `harcos()` mintája szerint), majd `character.create`. Íjnál a tegez és a vessző is jár. A bemutató karakterek régi szerkezetűek, nincs kész mágus és felszerelt fegyver.

## Böngészős végigpróbálás (Playwright)

- A Python `playwright` csomag a rendszer `/usr/bin/google-chrome` böngészőjével (`executable_path`, `--no-sandbox`) működik; korábban a `/opt/pw-browsers/chromium-1243/chrome-linux64/chrome` és a `/opt/npm-tools/node_modules/playwright` is.
- Belépés: előbb a `fage.api_url` localStorage kulcsba JSON szövegként az API címe (`add_init_script`), majd a belépő űrlap („Név”, „Jelszó”). A Google Fonts kérését érdemes letiltani.
- Másik felhasználóhoz új böngészőkörnyezet kell. A Dobj vagy Beírom választás eszközönként megmarad.
- Telefonnézetben a bal menü rejtett: a kampányra `goto`-val lépj.
- Párbeszédablakban a görgetett elemet húzás előtt láthatóvá kell tenni (`scrollIntoViewIfNeeded`), a lokátorokat a `.parbeszed`-re érdemes szűkíteni; a Próbák panel új kérése is párbeszédben nyílik.
- Tokentakarékosság: képernyőképet csak ott készíts és nézz meg, ahol a látvány a kérdés; a működést lokátorral és szöveggel ellenőrizd.
