// Szinkronréteg. A felületek csak ezt az interfészt látják:
//   connect(kampanyId), subscribe(fn), push(valtozas), pull(), status(), disconnect()
// Az első megvalósítás az Apps Script háttérre épül (lekérdezés pár másodpercenként).
// Később Firebase-re cserélhető ugyanezzel az interfésszel.
//
// Események (subscribe): { tipus: 'allapot', allapot }   új kampányállapot érkezett
//                        { tipus: 'statusz', statusz }   online/offline, várakozó mentések
//                        { tipus: 'utkozes', valtozas, aktualis }  a szerver újabb verziót tárol
//                        { tipus: 'hiba', valtozas, hiba }        a szerver elutasította a változást

const SOR_KULCS = 'fage.varakozo';
const KULDES_KORLAT = 30000;                    // ennyi után a sorban álló kérést megszakítja és újraküldi
const UJRA_KESLELTETES = [2000, 5000, 10000];   // egymás utáni sikertelen próbák között
// Ezeknél a mentés a sorban marad: nem ért célba, vagy a háttér még dolgozik rajta, illetve foglalt.
const UJRAPROBALHATO = ['halozat', 'foglalt', 'folyamatban'];

// Verziót láncoló műveletek: az azonos csoportú, azonos azonosítójú várakozó mentés a válasz verziójára épül
// (és az előtte várakozó létrehozás után már nem új).
const VERZIO_LANC = {
  'character.save': 'karakter', 'combat.act': 'csata',
  'element.save': 'elem', 'element.archive': 'elem', 'element.detach': 'elem', 'element.promote': 'elem',
  'world.save': 'vilag', 'campaign.frame.save': 'keret', 'note.save': 'jegyzet', 'note.archive': 'jegyzet',
  'session.save': 'alkalom'
};

function sorOlvasas() {
  try { return JSON.parse(localStorage.getItem(SOR_KULCS)) || []; } catch (e) { return []; }
}
function sorIras(sor) {
  try { localStorage.setItem(SOR_KULCS, JSON.stringify(sor)); } catch (e) { /* memóriában marad */ }
}

export class AppsScriptSync {
  constructor(api, beallitas = {}) {
    this.api = api;
    this.idokoz = beallitas.idokoz || 3000;           // ennyi ms-enként kérdez rá a változásra
    this.hatterIdokoz = beallitas.hatterIdokoz || 20000; // ha a lap a háttérben van
    this.gyorsIdokoz = beallitas.gyorsIdokoz || 1000;  // csata közben (gyors())
    this._gyors = 0;
    this.kampanyId = null;
    this.verzio = null;
    this.allapot = null;
    this.figyelok = new Set();
    this.sor = sorOlvasas();          // még fel nem küldött változások (kiesés alatt is megmaradnak)
    this.online = navigator.onLine !== false;
    this.utolsoSzinkron = null;
    this._idozito = null;
    this._kuldesFolyik = false;
    this._akadas = null;              // { ok, probalkozas }, ha a sor eleje nem ment át
    this._kuldesKezdete = null;
    this._ujraIdozito = null;
    this._futo = false;

    window.addEventListener('online', () => { this.online = true; this._statusz(); this._sorKuldese(); this._kovetkezo(0); });
    window.addEventListener('offline', () => { this.online = false; this._statusz(); });
    document.addEventListener('visibilitychange', () => { if (!document.hidden) this._kovetkezo(0); });
    if (this.sor.length && this.api.bejelentkezve) setTimeout(() => this._sorKuldese(), 0); // előző alkalomról maradt mentések
  }

  // ---- nyilvános interfész ----

  async connect(kampanyId) {
    this.disconnect();
    this.kampanyId = kampanyId;
    this.verzio = null;
    this._futo = true;
    await this.pull();
    this._sorKuldese();
    this._kovetkezo(this.idokoz);
  }

  disconnect() {
    this._futo = false;
    clearTimeout(this._idozito);
    if (this.kampanyId) { this.kampanyId = null; this._statusz(); }
  }

  subscribe(fn) {
    this.figyelok.add(fn);
    if (this.allapot) fn({ tipus: 'allapot', allapot: this.allapot });
    return () => this.figyelok.delete(fn);
  }

  async pull() {
    if (!this.kampanyId) return null;
    const v = await this.api.hivas('state.get', { kampany_id: this.kampanyId });
    this.allapot = v;
    this.verzio = v.verzio;
    this.utolsoSzinkron = new Date();
    this._kuld({ tipus: 'allapot', allapot: v });
    this._statusz();
    return v;
  }

  // A tárolt állapot helyi módosítása (például a DM alkalmának mentése után, amely nem növeli a kampány verzióját):
  // fn(állapot) az új állapotot adja (vagy null-t, ha nincs változás); a figyelők megkapják.
  helyiModositas(fn) {
    if (!this.allapot) return;
    const uj = fn(this.allapot);
    if (!uj || uj === this.allapot) return;
    this.allapot = uj;
    this._kuld({ tipus: 'allapot', allapot: uj });
  }

  // valtozas: { action: 'character.save' | 'roll.log' | ..., adat: {...} }
  // A felület előbb frissíti a képernyőt (optimista frissítés), aztán hívja ezt.
  // A visszaadott ígéret a szerver válaszával teljesül; kiesés alatt akkor, amikor végül felment.
  push(valtozas) {
    return new Promise((teljesul, elutasit) => {
      const elem = { azonosito: Date.now() + '-' + Math.random().toString(36).slice(2), letrehozva: Date.now(), ...valtozas };
      this.sor.push(elem);
      sorIras(this.sor);
      this._varok = this._varok || {};
      this._varok[elem.azonosito] = { teljesul, elutasit };
      this._statusz();
      this._sorKuldese();
    });
  }

  // Kilépéskor: a még fel nem küldött változások eldobása, hogy a következő belépő
  // felhasználó nevében ne menjenek fel.
  elvetes() {
    const varok = this._varok || {};
    this.sor.forEach(elem => { if (varok[elem.azonosito]) varok[elem.azonosito].elutasit(new Error('A mentés kilépés miatt elmaradt.')); });
    this.sor = [];
    this._varok = {};
    this._akadas = null;
    clearTimeout(this._ujraIdozito);
    sorIras(this.sor);
    this._statusz();
  }

  status() {
    return {
      kampanyId: this.kampanyId,
      online: this.online,
      varakozo: this.sor.length,
      elso: this.sor.length ? { action: this.sor[0].action, letrehozva: this.sor[0].letrehozva || null } : null,
      akadas: this.sor.length ? this._akadas : null,
      kuldesKezdete: this._kuldesKezdete,
      verzio: this.verzio,
      utolsoSzinkron: this.utolsoSzinkron
    };
  }

  // ---- belső működés ----

  _kuld(esemeny) { this.figyelok.forEach(fn => { try { fn(esemeny); } catch (e) { console.error(e); } }); }
  _statusz() { this._kuld({ tipus: 'statusz', statusz: this.status() }); }

  _kovetkezo(ms) {
    clearTimeout(this._idozito);
    if (!this._futo) return;
    this._idozito = setTimeout(() => this._figyeles(), ms);
  }

  async _figyeles() {
    if (!this._futo || this._figyelFolyik) return;
    this._figyelFolyik = true;
    try {
      const kampanyId = this.kampanyId;
      const v = await this.api.hivas('state.poll', { kampany_id: kampanyId, ismert: this.verzio, teljes: true });
      this.online = true;
      if (v.allapot && kampanyId === this.kampanyId) {
        // a változás egy hívással megérkezett
        this.allapot = v.allapot;
        this.verzio = v.allapot.verzio;
        this.utolsoSzinkron = new Date();
        this._kuld({ tipus: 'allapot', allapot: v.allapot });
        this._statusz();
      } else if (v.verzio !== this.verzio) await this.pull();
    } catch (e) {
      if (e.kod === 'halozat') { this.online = false; this._statusz(); }
    } finally {
      this._figyelFolyik = false;
    }
    this._kovetkezo(document.hidden ? this.hatterIdokoz : (this._gyors > 0 ? this.gyorsIdokoz : this.idokoz));
  }

  // Gyors figyelés (például amíg csata fut és látszik): be/ki, számlálóval, hogy több nézet is kérhesse.
  gyors(be) {
    this._gyors = Math.max(0, (this._gyors || 0) + (be ? 1 : -1));
    if (be && this._futo) this._kovetkezo(0);
  }

  async _sorKuldese() {
    if (this._kuldesFolyik) return;
    this._kuldesFolyik = true;
    clearTimeout(this._ujraIdozito);
    try {
      while (this.sor.length) {
        const elem = this.sor[0];
        let valasz = null, hiba = null;
        try {
          this._kuldesKezdete = Date.now();
          this._statusz();
          valasz = await this.api.hivas(elem.action, elem.adat, { keres_id: elem.azonosito, korlat: KULDES_KORLAT });
          this.online = true;
        } catch (e) {
          if (UJRAPROBALHATO.includes(e.kod)) { // marad a sorban, később újra
            if (e.kod === 'halozat') this.online = false;
            this._akadas = { ok: e.ok || e.kod, probalkozas: (this._akadas ? this._akadas.probalkozas : 0) + 1 };
            break;
          }
          hiba = e;
        }
        if (this.sor[0] !== elem) continue; // közben eldobták (kilépés)
        this._akadas = null;
        this._kuldesKezdete = null;
        this.sor.shift();
        sorIras(this.sor);
        const var_ = this._varok && this._varok[elem.azonosito];
        if (hiba) {
          if (hiba.kod === 'utkozes') this._kuld({ tipus: 'utkozes', valtozas: elem, aktualis: hiba.valasz && hiba.valasz.aktualis });
          else this._kuld({ tipus: 'hiba', valtozas: elem, hiba });
          if (var_) var_.elutasit(hiba);
        } else {
          // ugyanannak az elemnek a következő, még várakozó mentése már az új verzióra épül
          const lanc = VERZIO_LANC[elem.action];
          if (lanc && valasz && valasz.verzio !== undefined) {
            this.sor.filter(x => VERZIO_LANC[x.action] === lanc && x.adat.id === elem.adat.id)
              .forEach(x => { if (x.adat.verzio !== undefined || x.action === elem.action) x.adat.verzio = valasz.verzio; x.adat.uj = undefined; });
            sorIras(this.sor);
          }
          if (var_) var_.teljesul(valasz);
        }
        if (var_) delete this._varok[elem.azonosito];
        this._statusz();
      }
    } finally {
      this._kuldesFolyik = false;
      this._kuldesKezdete = null;
    }
    if (this.sor.length) {
      const n = this._akadas ? this._akadas.probalkozas : 1;
      this._ujraIdozito = setTimeout(() => this._sorKuldese(), UJRA_KESLELTETES[Math.min(n, UJRA_KESLELTETES.length) - 1]);
      this._statusz();
    }
  }
}
