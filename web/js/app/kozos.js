// Közös építőelemek: htm sablon, React horgok, útválasztás, téma, kisebb felületi elemek.
// A design system komponensei a window.Kaland névtérben vannak (web/kaland/bundle.js).
import htm from '../../vendor/htm.module.js';

const React = window.React;
export const html = htm.bind(React.createElement);
export const { useState, useEffect, useRef, useMemo, useCallback, useContext, createContext, Fragment } = React;
export const K = window.Kaland;

// ---- Alkalmazás-kontextus: api, sync, szabályok, üzenetek ----
export const AppKontextus = createContext(null);
export const useApp = () => useContext(AppKontextus);

// ---- Tárolás eszközönként (privát módban csak memóriában) ----
export function tarOlvas(kulcs, alap) {
  try { const v = localStorage.getItem(kulcs); return v === null ? alap : JSON.parse(v); } catch (e) { return alap; }
}
export function tarIr(kulcs, ertek) {
  try { localStorage.setItem(kulcs, JSON.stringify(ertek)); } catch (e) { /* nem baj */ }
}

// ---- Útválasztás (hash): #/dm/kampany/c_123 -> ['dm', 'kampany', 'c_123'] ----
function utvonalReszek() {
  const h = location.hash.replace(/^#\/?/, '');
  if (!h || h.includes('=')) return [];
  return h.split('/').filter(Boolean).map(decodeURIComponent);
}
export function useUtvonal() {
  const [ut, setUt] = useState(utvonalReszek);
  useEffect(() => {
    const fn = () => { setUt(utvonalReszek()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', fn);
    return () => window.removeEventListener('hashchange', fn);
  }, []);
  return ut;
}
export function navigal(ut) {
  const uj = '#/' + ut.replace(/^\//, '');
  if (location.hash !== uj) location.hash = uj;
}

// ---- Téma: DM birodalom (pergamen / gyertyafeny), játékos birodalom (erdo / holdfeny) ----
const TEMAK = { dm: ['pergamen', 'gyertyafeny'], jatekos: ['erdo', 'holdfeny'] };
export function temaBeallitasa(birodalom) {
  const sotet = tarOlvas('fage.sotet.' + birodalom, false);
  const tema = TEMAK[birodalom][sotet ? 1 : 0];
  document.documentElement.dataset.theme = tema;
  tarIr('fage.birodalom', birodalom);
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', getComputedStyle(document.documentElement).getPropertyValue('--surface').trim());
  return sotet;
}
export function useTema(birodalom) {
  const [sotet, setSotet] = useState(() => temaBeallitasa(birodalom));
  useEffect(() => { setSotet(temaBeallitasa(birodalom)); }, [birodalom]);
  const valt = () => {
    tarIr('fage.sotet.' + birodalom, !sotet);
    setSotet(temaBeallitasa(birodalom));
  };
  return [sotet, valt];
}

export function TemaKapcsolo({ birodalom, kicsi }) {
  const [sotet, valt] = useTema(birodalom);
  return html`<${K.Button} variant="quiet" size=${kicsi ? 'sm' : 'md'} onClick=${valt}
    icon=${html`<${Ikon} nev=${sotet ? 'nap' : 'hold'} meret=${20}/>`}>${sotet ? 'Világos téma' : 'Sötét téma'}<//>`;
}

// ---- Formázás ----
export const elojel = (n) => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
export function idopont(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d)) return '';
  const ido = d.toLocaleTimeString('hu-HU', { hour: '2-digit', minute: '2-digit' });
  const ma = new Date().toDateString() === d.toDateString();
  return ma ? ido : d.toLocaleDateString('hu-HU', { month: '2-digit', day: '2-digit' }) + ' ' + ido;
}
export const SZEREP_NEV = { dm: 'DM', jatekos: 'Játékos', mester: 'Mesterjátékos' };

// ---- Eszközön tárolt adatok (felhasználónként) ----
// A listák és a kampányállapot az eszközön is megmaradnak, így megnyitáskor azonnal látszik
// az előző állapot, a friss adat a háttérben érkezik. Kilépéskor törlődnek.
export const gyorsKulcs = (felhasznaloId, kulcs) => `fage.gy.${felhasznaloId}.${kulcs}`;
export function gyorsTorles(felhasznaloId) {
  try {
    const elotag = `fage.gy.${felhasznaloId}.`;
    Object.keys(localStorage).filter((k) => k.startsWith(elotag)).forEach((k) => localStorage.removeItem(k));
  } catch (e) { /* nem baj */ }
}

// Induló adatok egy hívással. Ha a háttér még a régi verzió (nincs init művelet),
// a korábbi külön hívásokkal kéri le, így a felület az Apps Script frissítése előtt is működik.
export async function indulasLekerese(api, dm) {
  try {
    return await api.hivas('init');
  } catch (e) {
    if (e.kod !== 'ismeretlen_muvelet') throw e;
    const [k, c, f] = await Promise.all([api.hivas('campaigns.list'), api.hivas('characters.list'),
      dm ? api.hivas('users.admin', { muvelet: 'lista' }) : Promise.resolve(null)]);
    return { kampanyok: k.kampanyok, karakterek: c.karakterek, felhasznalok: f ? f.felhasznalok : undefined };
  }
}

// ---- Lekérés horog: { adat, hiba, tolt, ujra, beallit } ----
// tarKulcs esetén az utolsó eredmény az eszközön is tárolódik, és azonnal megjelenik.
// beallit: a helyi adat módosítása (például mentés után) újabb lekérés nélkül.
export function useLekeres(fn, fuggosegek, tarKulcs) {
  const { felhasznalo } = useApp();
  const kulcs = tarKulcs && felhasznalo ? gyorsKulcs(felhasznalo.id, tarKulcs) : null;
  const [allapot, setAllapot] = useState(() => ({ adat: kulcs ? tarOlvas(kulcs, null) : null, hiba: null, tolt: true }));
  const szamlalo = useRef(0);
  const ujra = useCallback(async () => {
    const sajat = ++szamlalo.current;
    setAllapot((a) => ({ ...a, tolt: true, hiba: null }));
    try {
      const adat = await fn();
      if (sajat !== szamlalo.current) return;
      if (kulcs) tarIr(kulcs, adat);
      setAllapot({ adat, hiba: null, tolt: false });
    } catch (e) {
      if (sajat !== szamlalo.current) return;
      // törölt vagy már nem elérhető elem: a tárolt példány sem mutatható tovább
      const vegleges = e.kod === 'nem_talalhato' || e.kod === 'nincs_jogosultsag';
      if (vegleges && kulcs) { try { localStorage.removeItem(kulcs); } catch (x) { /* nem baj */ } }
      setAllapot((a) => ({ adat: vegleges ? null : a.adat, hiba: e, tolt: false }));
    }
  }, fuggosegek); // eslint-disable-line
  const beallit = useCallback((valtoztatas) => {
    setAllapot((a) => {
      const adat = typeof valtoztatas === 'function' ? valtoztatas(a.adat) : valtoztatas;
      if (kulcs) tarIr(kulcs, adat);
      return { ...a, adat };
    });
  }, [kulcs]);
  useEffect(() => { ujra(); }, [ujra]);
  return { ...allapot, ujra, beallit };
}

// Gombművelet: amíg fut, a gomb tiltott; hiba esetén üzenet.
export function useMuvelet() {
  const { uzen } = useApp();
  const [fut, setFut] = useState(false);
  const indit = async (fn, sikerSzoveg) => {
    setFut(true);
    try {
      const v = await fn();
      if (sikerSzoveg) uzen(sikerSzoveg);
      return v;
    } catch (e) {
      uzen(e.message || String(e), 'danger');
      return undefined;
    } finally {
      setFut(false);
    }
  };
  return [fut, indit];
}

// ---- Kisebb felületi elemek ----
import { Ikon } from './ikonok.js';
export { Ikon };

export function Betoltes({ szoveg = 'Betöltés…' }) {
  return html`<p className="betoltes" role="status">${szoveg}</p>`;
}

export function Uzenet({ tonus = 'danger', children }) {
  const jel = { danger: '✗', warning: '⚠', success: '✓', neutral: '' }[tonus];
  return html`<div className=${'uzenet uzenet--' + tonus} role=${tonus === 'danger' ? 'alert' : 'status'}>
    ${jel ? html`<span aria-hidden="true">${jel} </span>` : null}${children}</div>`;
}

export function HibaVagyBetoltes({ lekeres, children }) {
  if (lekeres.hiba && !lekeres.adat) return html`<${Uzenet}>${lekeres.hiba.message}<//>`;
  if (!lekeres.adat) return html`<${Betoltes}/>`;
  return children(lekeres.adat);
}

// Lenyíló lista a TextField megjelenésével.
export function Valaszto({ label, hint, value, onChange, opciok, ures, disabled, id }) {
  const azon = useMemo(() => id || 'valaszto-' + Math.random().toString(36).slice(2, 8), [id]);
  return html`<div className="ka-field">
    <label className="ka-field__label" htmlFor=${azon}>${label}</label>
    <select id=${azon} className="ka-field__input valaszto" value=${value} disabled=${disabled}
      onChange=${(e) => onChange(e.target.value)} aria-describedby=${hint ? azon + '-hint' : undefined}>
      ${ures !== undefined ? html`<option value="">${ures}</option>` : null}
      ${opciok.map((o) => html`<option key=${o.value} value=${o.value}>${o.label}</option>`)}
    </select>
    ${hint ? html`<div className="ka-field__msg" id=${azon + '-hint'}>${hint}</div>` : null}
  </div>`;
}

// Súgó: kis „?” gomb, egérrel rámutatva vagy koppintásra felugrik a magyarázat. Esc vagy mellékattintás bezárja.
const egerrel = () => { try { return window.matchMedia('(hover: hover)').matches; } catch (e) { return false; } };
export function Sugo({ cim, children }) {
  const [rogzitett, setRogzitett] = useState(false);
  const [lebeg, setLebeg] = useState(false);
  const [hely, setHely] = useState(null);
  const ref = useRef(null);
  const nyitva = rogzitett || lebeg;
  useEffect(() => {
    if (!nyitva) return undefined;
    // Rögzített helyzet a gomb alatt, a képernyőn belül (görgethető táblázatban sem vágódik le).
    if (ref.current) {
      const r = ref.current.getBoundingClientRect();
      const szeles = Math.min(320, window.innerWidth - 32);
      setHely({ top: r.bottom + 6, left: Math.max(16, Math.min(r.left - 8, window.innerWidth - 16 - szeles)), width: szeles });
    }
    const bezar = () => { setRogzitett(false); setLebeg(false); };
    const kint = (e) => { if (ref.current && !ref.current.contains(e.target)) bezar(); };
    const esc = (e) => { if (e.key === 'Escape') bezar(); };
    document.addEventListener('pointerdown', kint);
    document.addEventListener('keydown', esc);
    window.addEventListener('scroll', bezar, true);
    return () => { document.removeEventListener('pointerdown', kint); document.removeEventListener('keydown', esc); window.removeEventListener('scroll', bezar, true); };
  }, [nyitva]);
  return html`<span className="sugo" ref=${ref} onMouseEnter=${() => { if (egerrel()) setLebeg(true); }} onMouseLeave=${() => setLebeg(false)}>
    <button type="button" className="sugo__gomb" aria-label=${'Mit jelent: ' + cim} aria-expanded=${nyitva}
      onClick=${(e) => { e.preventDefault(); e.stopPropagation(); setRogzitett(!rogzitett); }}><span aria-hidden="true">?</span></button>
    ${nyitva && hely ? html`<span className="sugo__doboz" role="tooltip" style=${{ top: hely.top + 'px', left: hely.left + 'px', maxWidth: hely.width + 'px' }}>
      <strong className="sugo__cim">${cim}</strong>${children}</span>` : null}
  </span>`;
}

// Gombsúgó (8.1): rövid leírás arról, mire jó a gomb. Egérrel a kurzor ráhúzására azonnal megjelenik, érintőképernyőn
// hosszú nyomásra (a nyomás ilyenkor nem kattint). Letiltott gombon is működik, mert a burkoló fogja az eseményeket.
export function Tipp({ szoveg, cim, children }) {
  const [hely, setHely] = useState(null);
  const ref = useRef(null);
  const idozito = useRef(null);
  const hosszu = useRef(false);
  const nyitva = !!hely;
  const zar = () => { clearTimeout(idozito.current); setHely(null); };
  const nyit = (erintes) => {
    if (!ref.current || !szoveg) return;
    const r = ref.current.getBoundingClientRect();
    const szeles = Math.min(320, window.innerWidth - 32);
    const left = Math.max(16, Math.min(r.left, window.innerWidth - 16 - szeles));
    // Alul nincs hely: a gomb fölé kerül.
    const alulHely = window.innerHeight - r.bottom;
    setHely(alulHely < 140 && r.top > alulHely ? { bottom: window.innerHeight - r.top + 6, left, width: szeles, erintes } : { top: r.bottom + 6, left, width: szeles, erintes });
  };
  useEffect(() => {
    if (!nyitva) return undefined;
    const bezar = () => setHely(null);
    const esc = (e) => { if (e.key === 'Escape') bezar(); };
    // Érintésnél a leírás néhány másodpercig marad, vagy a következő érintésig.
    const lejar = hely.erintes ? setTimeout(bezar, 4500) : null;
    document.addEventListener('pointerdown', bezar);
    document.addEventListener('keydown', esc);
    window.addEventListener('scroll', bezar, true);
    return () => { clearTimeout(lejar); document.removeEventListener('pointerdown', bezar); document.removeEventListener('keydown', esc); window.removeEventListener('scroll', bezar, true); };
  }, [nyitva]);
  useEffect(() => () => clearTimeout(idozito.current), []);
  if (!szoveg) return children;
  const erintesVege = () => clearTimeout(idozito.current);
  return html`<span className="tipp" ref=${ref}
    onMouseEnter=${() => { if (egerrel()) { clearTimeout(idozito.current); idozito.current = setTimeout(() => nyit(false), 120); } }}
    onMouseLeave=${() => { if (egerrel()) zar(); }}
    onPointerDown=${(e) => { if (e.pointerType === 'mouse') zar(); }}
    onTouchStart=${() => { hosszu.current = false; clearTimeout(idozito.current); idozito.current = setTimeout(() => { hosszu.current = true; nyit(true); }, 450); }}
    onTouchEnd=${erintesVege} onTouchMove=${erintesVege} onTouchCancel=${erintesVege}
    onClickCapture=${(e) => { if (hosszu.current) { hosszu.current = false; e.preventDefault(); e.stopPropagation(); } }}
    onContextMenu=${(e) => { if (hosszu.current) e.preventDefault(); }}>
    ${children}
    ${nyitva ? html`<span className="tipp__doboz" role="tooltip" style=${{ top: hely.top, bottom: hely.bottom, left: hely.left, maxWidth: hely.width + 'px' }}>
      ${cim ? html`<strong className="sugo__cim">${cim}</strong>` : null}${szoveg}</span>` : null}
  </span>`;
}

export function Jelolo({ checked, onChange, children }) {
  return html`<label className="jelolo">
    <input type="checkbox" checked=${checked} onChange=${(e) => onChange(e.target.checked)}/>
    <span>${children}</span>
  </label>`;
}

// Pénz bevitele arany, ezüst, réz mezőkkel (6.1; a karakterlap és a csapatkassza közös eleme). Az érték { a, e, r } szöveg,
// rézben a web/js/karakter/jegyzet.js penzRezben függvénye számolja.
export function PenzBevitel({ ertek, set, cimke }) {
  const mezo = (k, nev, max) => html`<${K.TextField} label=${nev} inputMode="numeric" aria-label=${cimke + ': ' + nev.toLowerCase()} value=${ertek[k] || ''}
    onChange=${(e) => set({ ...ertek, [k]: e.target.value.replace(/[^0-9]/g, '').slice(0, max) })}/>`;
  return html`<fieldset className="szakasz"><legend className="cimke">${cimke}</legend>
    <div className="penzbevitel">${mezo('a', 'Arany', 5)}${mezo('e', 'Ezüst', 6)}${mezo('r', 'Réz', 3)}</div>
  </fieldset>`;
}

// Párbeszédablak (laptopon középen, telefonon alsó lap). Esc és a háttér bezárja.
export function Parbeszed({ cim, onBezar, children, lab }) {
  const doboz = useRef(null);
  useEffect(() => {
    const elozo = document.activeElement;
    const elso = doboz.current && doboz.current.querySelector('input, select, textarea, button:not(.parbeszed__bezar)');
    if (elso) elso.focus();
    const billentyu = (e) => { if (e.key === 'Escape') onBezar(); };
    document.addEventListener('keydown', billentyu);
    document.body.classList.add('nincs-gorgetes');
    return () => {
      document.removeEventListener('keydown', billentyu);
      document.body.classList.remove('nincs-gorgetes');
      if (elozo && elozo.focus) elozo.focus();
    };
  }, []);
  return html`<div className="parbeszed-hatter" onMouseDown=${(e) => { if (e.target === e.currentTarget) onBezar(); }}>
    <div className="parbeszed" role="dialog" aria-modal="true" aria-label=${cim} ref=${doboz}>
      <header className="parbeszed__fej">
        <h2 className="parbeszed__cim">${cim}</h2>
        <button type="button" className="ikongomb parbeszed__bezar" onClick=${onBezar} aria-label="Bezárás">
          <${Ikon} nev="bezar"/>
        </button>
      </header>
      <div className="parbeszed__torzs">${children}</div>
      ${lab ? html`<footer className="parbeszed__lab">${lab}</footer>` : null}
    </div>
  </div>`;
}

// Megerősítés visszafordíthatatlan vagy fontos művelet előtt.
export function Megerosites({ cim, szoveg, gomb, veszelyes, onIgen, onMegse }) {
  return html`<${Parbeszed} cim=${cim} onBezar=${onMegse} lab=${html`
      <${K.Button} variant="quiet" onClick=${onMegse}>Mégse<//>
      <${K.Button} variant=${veszelyes ? 'danger' : 'primary'} onClick=${onIgen}>${gomb}<//>`}>
    <p className="szoveg">${szoveg}</p>
  <//>`;
}

// Élő kapcsolat állapota a fejlécben. Ha a mentések elakadnak vagy lassúak, azt is kiírja: mi vár, mióta, miért.
const MENTES_NEVEK = {
  'character.save': 'karakter', 'combat.act': 'csatalépés', 'combat.player': 'csatalépés', 'roll.log': 'dobás',
  'roll.update': 'dobás', 'test.request': 'próbakérés', 'test.close': 'próba lezárása', 'note.save': 'jegyzet',
  'note.archive': 'jegyzet', 'session.save': 'alkalom', 'world.save': 'világ', 'campaign.frame.save': 'kampánykeret',
  'link.save': 'kapcsolat', 'link.delete': 'kapcsolat'
};
const AKADAS_OKOK = {
  idotullepes: 'nem jött válasz', rossz_valasz: 'hibás szerverválasz', nincs_net: 'nem érhető el a szerver',
  foglalt: 'a szerver foglalt', folyamatban: 'a szerver még dolgozik rajta'
};
const LASSU_MP = 8;

export function SzinkronJelzo() {
  const { sync } = useApp();
  const [s, setS] = useState(sync.status());
  const [, setUtem] = useState(0);
  useEffect(() => sync.subscribe((e) => { if (e.tipus === 'statusz') setS(e.statusz); }), [sync]);
  useEffect(() => {
    if (!s.varakozo) return undefined;
    const t = setInterval(() => setUtem((x) => x + 1), 1000); // az eltelt idő frissítése
    return () => clearInterval(t);
  }, [s.varakozo > 0]);
  if (!s.kampanyId && !s.varakozo) return null;
  const varo = s.varakozo ? ` · ${s.varakozo} mentés vár` : '';
  const nev = s.elso ? MENTES_NEVEK[s.elso.action] || 'mentés' : '';
  const mp = (ido) => Math.max(0, Math.round((Date.now() - ido) / 1000));
  const kora = s.elso && s.elso.letrehozva ? mp(s.elso.letrehozva) : null;
  const miota = kora === null ? '' : (kora < 60 ? `, ${kora} mp óta` : `, ${Math.floor(kora / 60)} perce`);
  if (s.akadas) {
    return html`<span className="szinkron szinkron--rossz" role="status">⚠ ${s.varakozo} mentés vár · ${nev}: ${AKADAS_OKOK[s.akadas.ok] || 'nem ment át'}${miota} (újrapróbálom)</span>`;
  }
  if (s.online && s.kuldesKezdete && mp(s.kuldesKezdete) >= LASSU_MP) {
    return html`<span className="szinkron szinkron--rossz" role="status">… ${s.varakozo} mentés vár · lassú a szerver (${nev}, ${mp(s.kuldesKezdete)} mp)</span>`;
  }
  return s.online
    ? html`<span className="szinkron szinkron--jo" role="status">✓ Élő kapcsolat${varo}</span>`
    : html`<span className="szinkron szinkron--rossz" role="status">⚠ Nincs kapcsolat${varo}</span>`;
}
