// Hívások az Apps Script háttérhez. Minden kérés text/plain POST, így a böngésző
// nem küld előzetes CORS-kérést (azt az Apps Script nem tudná kezelni).

const TAROLO_KULCS = 'fage.munkamenet';
const URL_KULCS = 'fage.api_url';

// Időkorlátok (ms). Válasz nélkül lógó kérés nélkülük örökre feltartaná a mentési sort.
const KORLAT_ALAP = 60000;
const KORLAT_FIGYELES = 20000;
const KORLAT_NAGY = 120000;       // képfeltöltés és más nagy törzs
const NAGY_TORZS = 200000;        // karakter

function olvas(kulcs) {
  try { return JSON.parse(localStorage.getItem(kulcs)); } catch (e) { return null; }
}
function ir(kulcs, ertek) {
  try {
    if (ertek === null) localStorage.removeItem(kulcs);
    else localStorage.setItem(kulcs, JSON.stringify(ertek));
  } catch (e) { /* privát mód: csak memóriában marad */ }
}

export class ApiHiba extends Error {
  constructor(kod, uzenet, valasz) {
    super(uzenet || kod);
    this.kod = kod;          // pl. 'utkozes', 'nincs_jogosultsag', 'halozat'
    this.valasz = valasz || null;
  }
}

export class Api {
  constructor(url) {
    this.url = url || olvas(URL_KULCS) || window.FAGE_API_URL || '';
    this.munkamenet = olvas(TAROLO_KULCS); // { token, felhasznalo }
    this.kijelentkezesFigyelok = [];
  }

  beallitUrl(url) { this.url = url; ir(URL_KULCS, url); }
  get felhasznalo() { return this.munkamenet ? this.munkamenet.felhasznalo : null; }
  get bejelentkezve() { return !!(this.munkamenet && this.munkamenet.token); }

  // opciok: { keres_id: az ismételt küldést ezzel ismeri fel a háttér, korlat: időkorlát ms-ban }
  async hivas(action, adat, opciok = {}) {
    if (!this.url) throw new ApiHiba('nincs_url', 'Nincs megadva a háttérszolgáltatás címe.');
    const torzs = JSON.stringify({ action, token: this.munkamenet && this.munkamenet.token, adat: adat || {}, keres_id: opciok.keres_id });
    const korlat = torzs.length > NAGY_TORZS ? KORLAT_NAGY
      : opciok.korlat || (action === 'state.poll' ? KORLAT_FIGYELES : KORLAT_ALAP);
    const megszakito = new AbortController();
    const idozito = setTimeout(() => megszakito.abort(), korlat);
    let valasz, megjott = false;
    try {
      const v = await fetch(this.url, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: torzs,
        signal: megszakito.signal
      });
      megjott = true;
      valasz = await v.json();
    } catch (e) {
      // A kód mindhárom esetben 'halozat' (a mentés sorban marad), az ok mondja meg, mi történt.
      const ok = megszakito.signal.aborted ? 'idotullepes' : (megjott ? 'rossz_valasz' : 'nincs_net');
      const uzenet = ok === 'idotullepes' ? 'A szerver nem válaszolt időben. Mielőtt megismétled, nézd meg, nem történt-e már meg.'
        : (ok === 'rossz_valasz' ? 'A szerver hibás választ küldött.' : 'Nincs kapcsolat a szerverrel.');
      const hiba = new ApiHiba('halozat', uzenet);
      hiba.ok = ok;
      throw hiba;
    } finally {
      clearTimeout(idozito);
    }
    if (!valasz.ok) {
      if (valasz.hiba === 'nincs_bejelentkezve' || valasz.hiba === 'lejart') this.kijelentkezes();
      throw new ApiHiba(valasz.hiba, valasz.uzenet, valasz);
    }
    return valasz;
  }

  async belepes(nev, jelszo) {
    const v = await this.hivas('login', { nev, jelszo });
    this.munkamenet = { token: v.token, felhasznalo: v.felhasznalo };
    ir(TAROLO_KULCS, this.munkamenet);
    return v;
  }

  kijelentkezes() {
    this.munkamenet = null;
    ir(TAROLO_KULCS, null);
    this.kijelentkezesFigyelok.forEach(fn => fn());
  }

  onKijelentkezes(fn) { this.kijelentkezesFigyelok.push(fn); }
}
