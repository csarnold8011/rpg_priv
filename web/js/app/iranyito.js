// 7.5 DM irányítóközpont a Játék nézetben (A elrendezés): bal sáv az eszközpontokkal, a kalandfával és a „Kéznél” listával,
// jobbra az oldalfiók (az eszköz vagy az elem olvasónézete a jelenet mellett, keskeny képernyőn fölötte, 1024 px alatt
// alsó lapként), és a kereső (Ctrl+K). A Játék nézet összerakása: web/js/app/alkalom.js (JatekTartalom).
// Tiszta függvények: web/js/jatek/iranyito.js; a Kéznél lista az alkalom adatában (web/js/kampany/alkalom.js, kezenel).
// Terv: claude/jatekkozben-terv.md, „7.5”.
import { html, K, useApp, useState, useEffect, useRef, useMemo, Ikon, tarOlvas, tarIr, navigal } from './kozos.js';
import { Statblokk } from './bestiarium.js';
import { OsszecsapasbaParbeszed } from './osszecsapas.js';
import { CsataInditasParbeszed, csataUt } from './csata.js';
import { AnyagNezet, Kivetito } from './anyagok.js';
import { KiosztomGomb } from './kioszt.js';
import { BoltGomb } from './vasarlas.js';
import { KarakterKep, useKep, PdfAblak } from './kepek.js';
import { useLapok } from './probakeres.js';
import { elemUt } from './epito.js';
import * as I from '../jatek/iranyito.js';
import * as A from '../kampany/alkalom.js';
import * as E from '../kampany/elem.js';
import * as KP from '../kampany/kapcsolat.js';
import * as HS from '../kampany/helyszin.js';
import * as B6 from '../kampany/bolt.js';
import * as JL from '../kampany/jelenet.js';
import * as AN from '../kampany/anyag.js';
import { SZEREPEK } from '../kampany/szereplo.js';
import { lenyNezet } from '../jatek/leny.js';
import { NJK_FAJTAK } from '../jatek/njk.js';

const lapokBol = (szabalyok) => (szabalyok && szabalyok.adat && szabalyok.adat.lapok) || null;
const van = (x) => !!String(x === null || x === undefined ? '' : x).trim();
const njkAdat = (n) => {
  const a = n && n.adat;
  if (typeof a === 'string') { try { return JSON.parse(a); } catch (e) { return {}; } }
  return a || {};
};

// ================= Eszközpontok =================

export const ESZKOZOK = [
  { kulcs: 'jelenet', nev: 'Jelenet', ikon: 'konyv' },
  { kulcs: 'csapat', nev: 'Csapat', ikon: 'felhasznalo' },
  { kulcs: 'njk', nev: 'NJK-k', ikon: 'csuklya' },
  { kulcs: 'dobas', nev: 'Dobás', ikon: 'sarkanykocka' },
  { kulcs: 'probak', nev: 'Próbák', ikon: 'kocka' },
  { kulcs: 'csata', nev: 'Csata', ikon: 'kard' },
  { kulcs: 'boltok', nev: 'Boltok', ikon: 'bolt' },
  { kulcs: 'kassza', nev: 'Kassza', ikon: 'erszeny' },
  { kulcs: 'jegyzet', nev: 'Jegyzet', ikon: 'toll' },
  { kulcs: 'naplo', nev: 'Napló', ikon: 'tekercs' }
];
export const eszkozNev = (kulcs) => (ESZKOZOK.find((e) => e.kulcs === kulcs) || {}).nev || kulcs;

// ================= A „Kéznél” lista =================

const ELOKESZITES_KULCS = (kampanyId) => 'fage.kezenel.' + kampanyId;
// Alkalom nélkül (az első alkalom előtt) az eszközön tárolódik; az alkalom indításakor beolvad (useAlkalom, indit).
export const elokeszitettKezenel = (kampanyId) => A.kezenelNorm(tarOlvas(ELOKESZITES_KULCS(kampanyId), []));
export const elokeszitettTorles = (kampanyId) => tarIr(ELOKESZITES_KULCS(kampanyId), []);

export function useKezenel(alk, kampanyId) {
  const [helyi, setHelyi] = useState(() => elokeszitettKezenel(kampanyId));
  const vanAlkalom = !!alk.a;
  const lista = vanAlkalom ? alk.a.adat.kezenel || [] : helyi;
  const helyiIr = (fn) => { const uj = A.kezenelNorm(fn({ kezenel: helyi }).kezenel); setHelyi(uj); tarIr(ELOKESZITES_KULCS(kampanyId), uj); };
  const valt = (fn) => (vanAlkalom ? alk.ment((x) => ({ ...x, adat: fn(x.adat) })) : helyiIr(fn));
  return {
    lista,
    vanE: (t) => lista.some((x) => A.kezenelKulcs(x) === A.kezenelKulcs(t)),
    kituz: (t) => valt((d) => A.kituz(d, t)),
    levesz: (kulcs) => valt((d) => A.levesz(d, kulcs)),
    urites: () => valt((d) => A.kezenelUrites(d))
  };
}

// ================= Feloldás: forrás és azonosító → megjelenítendő adat =================

export function elemTipusNev(e, ix) {
  if (!e) return 'Elem';
  if (e.tipus === 'helyszin' && HS.fajtaOf(E.megjelenitett(e, ix)) === 'uzlet') return 'Bolt';
  if (e.tipus === 'istenseg') return 'Istenség';
  return (E.ELEMTIPUSOK[e.tipus] || {}).nev || 'Elem';
}
const szornyek = (lapok) => (lapok && lapok['Szörnyek']) || [];

// A Kéznél tétel ({ forras, id, nev, tipus }) egy azonosítóhoz; tipus: 'njk' | 'szorny' | 'osszecsapas' | '' (keresés mindenhol).
export function feloldo(ctx) {
  const { allapot, prep, lapok } = ctx;
  const ix = prep.ix;
  return (id, tipus = '') => {
    if (!id) return null;
    if (!tipus || tipus === 'elem') {
      const e = ix.get(id);
      if (e && I.keresheto(e)) return { forras: 'elem', id, nev: E.nev(e, ix), tipus: elemTipusNev(e, ix) };
    }
    if (!tipus || tipus === 'njk') {
      const n = (allapot.njkk || []).find((x) => x.id === id);
      if (n) return { forras: 'njk', id, nev: n.nev, tipus: 'NJK' };
    }
    if (!tipus || tipus === 'karakter') {
      const c = (allapot.karakterek || []).find((x) => x.id === id);
      if (c) return { forras: 'karakter', id, nev: c.nev, tipus: c.njk ? 'NJK' : 'Hős' };
    }
    if (!tipus || tipus === 'szorny') {
      const s = szornyek(lapok).find((x) => x.id === id);
      if (s) return { forras: 'szorny', id, nev: s.nev_hu, tipus: 'Lény' };
    }
    if (!tipus || tipus === 'osszecsapas') {
      const o = (allapot.osszecsapasok || []).find((x) => x.id === id);
      if (o) return { forras: 'osszecsapas', id, nev: o.cim, tipus: 'Csata' };
    }
    return null;
  };
}

// A kereső sorai a Játék nézet adataiból.
export function keresoSorok(ctx) {
  const { allapot, prep, lapok, mutatott, jelenetNjk } = ctx;
  const ix = prep.ix;
  const sorok = [];
  ((prep.adat && prep.adat.elemek) || []).filter(I.keresheto).forEach((e) => {
    const m = E.megjelenitett(e, ix);
    sorok.push({ forras: 'elem', id: e.id, nev: E.nev(e, ix), tipusNev: elemTipusNev(e, ix), csoport: 'elokeszites', elol: e.id === mutatott,
      alcim: I.utvonal(e, ix, (x) => E.nev(x, ix)) || String(m.osszefoglalo || '').slice(0, 80), jelenet: e.tipus === 'jelenet' });
  });
  (allapot.njkk || []).forEach((n) => {
    const sz = (njkAdat(n).szereplo || {}).szerepek || [];
    sorok.push({ forras: 'njk', id: n.id, nev: n.nev, tipusNev: 'NJK', csoport: 'njk', elol: jelenetNjk.has(n.id),
      alcim: [sz.map((x) => (SZEREPEK[x] || {}).nev).filter(Boolean).join(', ') || (NJK_FAJTAK[n.fajta] || NJK_FAJTAK.statblokk).nev,
        jelenetNjk.has(n.id) ? 'a jelenetben' : ''].filter(Boolean).join(' · ') });
  });
  (allapot.karakterek || []).forEach((c) => {
    if (c.njk) sorok.push({ forras: 'karakter', id: c.id, nev: c.nev, tipusNev: 'NJK', csoport: 'njk', alcim: 'Karakter-szintű NJK' });
    else sorok.push({ forras: 'karakter', id: c.id, nev: c.nev, tipusNev: 'Hős', csoport: 'hosok', alcim: (Number(c.szint) || 1) + '. szint' });
  });
  szornyek(lapok).forEach((s) => sorok.push({ forras: 'szorny', id: s.id, nev: s.nev_hu, masNevek: [s.nev_en], tipusNev: 'Lény', csoport: 'bestiarium',
    alcim: [s.tipus, s.fenyegetes ? 'fenyegetés: ' + s.fenyegetes : ''].filter(Boolean).join(' · ') }));
  (allapot.osszecsapasok || []).forEach((o) => sorok.push({ forras: 'osszecsapas', id: o.id, nev: o.cim, tipusNev: 'Csata', csoport: 'hosok', alcim: 'Összecsapás' }));
  (allapot.megosztasok || []).filter((m) => m.tipus === 'anyag' && !AN.visszavontE(m)).forEach((m) => sorok.push({ forras: 'anyag', id: m.id,
    nev: AN.anyagCim(m), tipusNev: 'Anyag', csoport: 'anyagok', alcim: 'Kiosztva: ' + (m.cimzett === 'mindenki' ? 'mindenki' : m.cimzett_nev || 'egy játékos') }));
  return sorok.map(I.keresoSor);
}

// ================= Bal sáv =================

export function IranyitoSav({ aktiv, jelenetNyitva, kalandResz, jelvenyek, kezenel, javaslatok, osszecsukva, onPont, onElem, onOsszecsuk }) {
  return html`<aside className=${'irsav' + (osszecsukva ? ' irsav--csukva' : '')} aria-label="Irányítóközpont">
    <nav className="irsav__pontok" aria-label="Eszközök">
      ${ESZKOZOK.map((p) => {
        const j = jelvenyek[p.kulcs];
        const nyitva = p.kulcs === 'jelenet' ? jelenetNyitva : aktiv === p.kulcs;
        return html`<div key=${p.kulcs} className="irsav__pontresz">
          <button type="button" className=${'irsav__pont' + (nyitva ? ' irsav__pont--aktiv' : '')} onClick=${() => onPont(p.kulcs)}
            aria-pressed=${p.kulcs === 'csapat' ? undefined : nyitva} aria-expanded=${p.kulcs === 'jelenet' ? jelenetNyitva : undefined}
            title=${osszecsukva ? p.nev + (j ? ' (' + j.szoveg + ')' : '') : undefined}>
            <${Ikon} nev=${p.ikon} meret=${20}/>
            <span className="irsav__felirat">${p.nev}</span>
            ${p.kulcs === 'jelenet' && !osszecsukva ? html`<span className="irsav__nyil" aria-hidden="true">${jelenetNyitva ? '▾' : '▸'}</span>` : null}
            ${j ? html`<span className=${'irsav__jelveny' + (j.figyel ? ' irsav__jelveny--figyel' : '')}>${osszecsukva ? j.rovid || j.szoveg : j.szoveg}</span>` : null}
          </button>
          ${p.kulcs === 'jelenet' && jelenetNyitva && !osszecsukva ? html`<div className="irsav__fa">${kalandResz}</div>` : null}
        </div>`;
      })}
    </nav>
    ${osszecsukva ? null : html`<${KezenelLista} kezenel=${kezenel} javaslatok=${javaslatok} onElem=${onElem}/>`}
    <button type="button" className="irsav__csuk szoveggomb" onClick=${onOsszecsuk} aria-label=${osszecsukva ? 'A sáv kinyitása' : 'A sáv összecsukása'}>
      ${osszecsukva ? '»' : '« Sáv összecsukása'}</button>
  </aside>`;
}

function KezenelLista({ kezenel, javaslatok, onElem }) {
  const lista = kezenel.lista;
  return html`<section className="kezenel" aria-label="Kéznél">
    <div className="kezenel__fej"><span className="irsav__cim">Kéznél</span>
      ${lista.length ? html`<button type="button" className="szoveggomb kicsi" onClick=${kezenel.urites}>Ürítés</button>` : null}</div>
    ${lista.length ? html`<ul className="kezenel__lista">${lista.map((t) => html`<li key=${A.kezenelKulcs(t)} className="kezenel__sor">
      <button type="button" className="kezenel__gomb" onClick=${() => onElem(t, 'Kéznél')}>
        <span className="kezenel__tipus">${t.tipus}</span><span className="kezenel__nev">${t.nev || t.id}</span></button>
      <button type="button" className="kisgomb" aria-label=${'Levétel: ' + t.nev} title="Levétel" onClick=${() => kezenel.levesz(A.kezenelKulcs(t))}>×</button>
    </li>`)}</ul>` : html`<p className="halvany kicsi kezenel__ures">A kitűzött elemek (Kitűzés gomb, vagy Ctrl+Enter a keresőben) ide kerülnek, és a következő alkalom is látja őket.</p>`}
    ${javaslatok.length ? html`<div className="kezenel__javaslat">
      <span className="irsav__cim">A jelenetből javasolt</span>
      <ul className="kezenel__lista">${javaslatok.map((t) => html`<li key=${A.kezenelKulcs(t)} className="kezenel__sor kezenel__sor--javaslat">
        <button type="button" className="kezenel__gomb" onClick=${() => onElem(t, 'Jelenet')}>
          <span className="kezenel__tipus">${t.tipus}</span><span className="kezenel__nev">${t.nev}</span></button>
        <button type="button" className="kisgomb" aria-label=${'Kitűzés: ' + t.nev} title="Kitűzés" onClick=${() => kezenel.kituz(t)}>+</button>
      </li>`)}</ul>
    </div>` : null}
  </section>`;
}

// ================= Oldalfiók =================

const SZEL_KULCS = (k) => 'fage.iranyito.fiok.' + k;
export const fiokSzelOlvas = (kulcs) => I.fiokSzelesseg(tarOlvas(SZEL_KULCS(kulcs), I.FIOK.alap));

// mod: 'mellette' | 'folotte' | 'lap'. szelKulcs: a szélesség tárolásának kulcsa (eszközönként). utvonal: a morzsák.
export function Fiok({ mod, szelKulcs, utvonal, vissza, onVissza, onBezar, children }) {
  const [szel, setSzel] = useState(() => fiokSzelOlvas(szelKulcs));
  const doboz = useRef(null);
  useEffect(() => { setSzel(fiokSzelOlvas(szelKulcs)); }, [szelKulcs]);
  useEffect(() => {
    const esc = (e) => {
      if (e.key !== 'Escape' || document.querySelector('.parbeszed-hatter, .kereso-hatter')) return;
      if (doboz.current && doboz.current.contains(document.activeElement)) onBezar();
    };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [onBezar]);
  const huz = (e) => {
    if (mod === 'lap') return;
    e.preventDefault();
    const x0 = e.clientX;
    const sz0 = szel;
    let utolso = sz0;
    const mozog = (ev) => { utolso = I.fiokSzelesseg(sz0 + (x0 - ev.clientX)); setSzel(utolso); };
    const vege = () => {
      window.removeEventListener('pointermove', mozog);
      window.removeEventListener('pointerup', vege);
      document.body.classList.remove('fiok-huzas');
      tarIr(SZEL_KULCS(szelKulcs), utolso);
    };
    document.body.classList.add('fiok-huzas');
    window.addEventListener('pointermove', mozog);
    window.addEventListener('pointerup', vege);
  };
  const billentyu = (e) => {
    const d = e.key === 'ArrowLeft' ? 16 : e.key === 'ArrowRight' ? -16 : 0;
    if (!d) return;
    e.preventDefault();
    const uj = I.fiokSzelesseg(szel + d);
    setSzel(uj);
    tarIr(SZEL_KULCS(szelKulcs), uj);
  };
  return html`<aside ref=${doboz} className=${'fiok fiok--' + mod} style=${{ '--fiok-szel': szel + 'px' }} aria-label=${utvonal[utvonal.length - 1] || 'Fiók'}>
    ${mod !== 'lap' ? html`<div className="fiok__fogo" role="separator" aria-orientation="vertical" aria-label="A fiók szélessége" tabIndex="0"
      aria-valuemin=${I.FIOK.min} aria-valuemax=${I.FIOK.max} aria-valuenow=${szel} onPointerDown=${huz} onKeyDown=${billentyu}
      title="Húzd a szélesség állításához"></div>` : null}
    <header className="fiok__fej">
      ${vissza ? html`<button type="button" className="szoveggomb fiok__vissza" onClick=${onVissza}>‹ Vissza</button>` : null}
      <p className="fiok__ut" title=${utvonal.join(' › ')}>${utvonal.join(' › ')}</p>
      <button type="button" className="ikongomb" aria-label="A fiók bezárása" onClick=${onBezar}><${Ikon} nev="bezar" meret=${20}/></button>
    </header>
    <div className="fiok__torzs">${children}</div>
  </aside>`;
}

// A fiók módja: a rács és az ablak szélességéből (I.fiokMod).
export function useFiokMod(racsRef, savRef, szelKulcs, nyitva) {
  const [mod, setMod] = useState('mellette');
  useEffect(() => {
    if (!nyitva) return undefined;
    const szamol = () => {
      const r = racsRef.current;
      if (!r) return;
      setMod(I.fiokMod({ ablak: window.innerWidth, terulet: r.clientWidth, sav: savRef.current ? savRef.current.offsetWidth : 0, szel: fiokSzelOlvas(szelKulcs) }));
    };
    szamol();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(szamol) : null;
    if (ro && racsRef.current) ro.observe(racsRef.current);
    window.addEventListener('resize', szamol);
    window.addEventListener('storage', szamol);
    const idozito = setInterval(szamol, 1500); // a húzás után a tárolt szélesség szerint
    return () => { if (ro) ro.disconnect(); window.removeEventListener('resize', szamol); window.removeEventListener('storage', szamol); clearInterval(idozito); };
  }, [nyitva, szelKulcs]);
  return mod;
}

// ================= Az elem olvasónézete a fiókban =================

// ctx: { allapot, prep, lapok, cel, kezenel, mutatott, aktualis, fut, jelenetNjk, naploz, nyit(nezet), proba(cel), nez(id),
//        legyenAktualis(id), uzen, api, sync }
export function ElemNezet({ nezet, ctx }) {
  const f = nezet.forras;
  if (f === 'elem') return html`<${KampanyElemNezet} id=${nezet.id} ctx=${ctx}/>`;
  if (f === 'njk') return html`<${NjkNezet} id=${nezet.id} ctx=${ctx}/>`;
  if (f === 'karakter') return html`<${KarakterNezet} id=${nezet.id} ctx=${ctx}/>`;
  if (f === 'szorny') return html`<${SzornyNezet} id=${nezet.id} ctx=${ctx}/>`;
  if (f === 'osszecsapas') return html`<${OsszecsapasNezet} id=${nezet.id} ctx=${ctx}/>`;
  if (f === 'anyag') return html`<${AnyagFiokNezet} id=${nezet.id} ctx=${ctx}/>`;
  return html`<p className="halvany">Ismeretlen elem.</p>`;
}

function Torolt() { return html`<p className="halvany">Ez az elem már nem érhető el (törölték, vagy kikerült a kampányból). A Kéznél listáról levehető.</p>`; }

function FiokCim({ tipus, nev, jelvenyek, t, ctx, muveletek }) {
  const kint = ctx.kezenel.vanE(t);
  return html`<div className="fiokcim">
    <p className="cimke">${tipus}</p>
    <h2 className="fiokcim__nev">${nev}</h2>
    ${jelvenyek ? html`<div className="cimkek">${jelvenyek}</div>` : null}
    <div className="gombsor gombsor--szoros fiokcim__gombok">
      ${muveletek}
      <${K.Button} size="sm" variant=${kint ? 'secondary' : 'quiet'} onClick=${() => (kint ? ctx.kezenel.levesz(A.kezenelKulcs(t)) : ctx.kezenel.kituz(t))}
        icon=${html`<${Ikon} nev="tu" meret=${16}/>`}>${kint ? 'Kitűzve' : 'Kitűzés'}<//>
    </div>
  </div>`;
}

const ujLapon = (href, szoveg = 'Szerkesztés ↗') => html`<a className="ka-btn ka-btn--quiet ka-btn--sm fiok__link" href=${href} target="_blank" rel="noopener">${szoveg}</a>`;

// Kapcsolatok: kattintásra a fiókban lép tovább.
function Kapcsolatok({ id, ctx }) {
  const kapcs = KP.elemKapcsolatai(id, (ctx.prep.adat && ctx.prep.adat.kapcsolatok) || []);
  const fel = feloldo(ctx);
  const sorok = kapcs.map((k) => ({ k, t: fel(k.masik) })).filter((x) => x.t);
  if (!sorok.length) return null;
  return html`<section className="fiokresz"><p className="cimke">Kapcsolatok</p>
    <ul className="fiok__kapcsolatok">${sorok.map(({ k, t }) => html`<li key=${k.kapcsolat.id || k.masik + k.felirat}>
      <span className="halvany kicsi">${k.felirat.charAt(0).toUpperCase() + k.felirat.slice(1)} ›</span>
      <button type="button" className="szoveggomb" onClick=${() => ctx.nyit({ tipus: 'elem', forras: t.forras, id: t.id, cim: t.nev })}>${t.nev}</button>
    </li>`)}</ul></section>`;
}

function Titok({ szoveg }) {
  if (!van(szoveg)) return null;
  return html`<div className="dmtitok"><p className="cimke">Titok (csak a DM)</p><p className="szoveg tordelt">${szoveg}</p></div>`;
}

function ElemKep({ k, onKivetit }) {
  const url = useKep(k.belyeg || k.kep);
  const [pdf, setPdf] = useState(false);
  return html`<li className="fiokkep">
    ${url ? html`<img src=${url} alt=${k.cim || 'Kép'}/>` : html`<span className="halvany kicsi">a kép betöltése…</span>`}
    <div className="fiokkep__lab"><span className="kicsi">${k.cim || (k.pdf ? 'Dokumentum' : k.terkep ? 'Térkép' : 'Kép')}</span>
      ${k.pdf ? html`<${K.Button} size="sm" variant="quiet" onClick=${() => setPdf(true)}>Megnyitás<//>`
        : html`<${K.Button} size="sm" variant="quiet" onClick=${onKivetit}>Kivetítés<//>`}</div>
    ${pdf ? html`<${PdfAblak} k=${k} onBezar=${() => setPdf(false)}/>` : null}
  </li>`;
}

function KampanyElemNezet({ id, ctx }) {
  const { prep, allapot, cel } = ctx;
  const ix = prep.ix;
  const e = ix.get(id);
  const [kivetit, setKivetit] = useState(null);
  if (!e) return html`<${Torolt}/>`;
  const m = E.megjelenitett(e, ix);
  const tipus = elemTipusNev(e, ix);
  const t = { forras: 'elem', id, nev: E.nev(e, ix), tipus };
  const jelenet = e.tipus === 'jelenet';
  const bolt = e.tipus === 'helyszin' && HS.fajtaOf(m) === 'uzlet';
  const kepek = JL.kepekNorm(m.kepek);
  const ut = I.utvonal(e, ix, (x) => E.nev(x, ix));
  const muveletek = html`
    ${jelenet && ctx.fut && id !== ctx.aktualis ? html`<${K.Button} size="sm" variant="primary" onClick=${() => ctx.legyenAktualis(id)}>Ez az aktuális<//>` : null}
    ${jelenet && id !== ctx.mutatott ? html`<${K.Button} size="sm" variant="secondary" onClick=${() => ctx.nez(id)}>Megnézem középen<//>` : null}
    ${bolt ? html`<${BoltGomb} allapot=${allapot} elem=${e} ix=${ix} prep=${prep}/>` : null}
    ${e.tipus === 'jutalom' ? html`<${KiosztomGomb} allapot=${allapot} jutalom=${e} ix=${ix}/>` : null}
    ${ujLapon(elemUt(cel, id))}`;
  return html`<div className="verem">
    <${FiokCim} tipus=${tipus + (ut ? ' · ' + ut : '')} nev=${t.nev} t=${t} ctx=${ctx} muveletek=${muveletek}
      jelvenyek=${jelenet ? html`${id === ctx.aktualis ? html`<${K.Badge} tone="success">aktuális<//>` : null}
        <span className="kicsi">${A.JELENET_ALLAPOTOK[A.jelenetAllapot(ctx.adat, id)].nev}</span>` : null}/>
    ${van(m.felolvasando) ? html`<section aria-label="Felolvasandó szöveg"><p className="cimke">Felolvasandó</p><div className="felolvasando">${m.felolvasando}</div></section>` : null}
    ${van(m.osszefoglalo) ? html`<p className="szoveg">${m.osszefoglalo}</p>` : null}
    ${jelenet && van(m.fontos_reszletek) ? html`<section className="fiokresz"><p className="cimke">A DM-nek</p><p className="szoveg tordelt">${m.fontos_reszletek}</p></section>` : null}
    ${van(m.leiras) ? html`<section className="fiokresz"><p className="cimke">Leírás</p><p className="szoveg tordelt">${m.leiras}</p></section>` : null}
    ${bolt ? html`<p className="halvany kicsi">${B6.osszefoglalo(m)}</p>` : null}
    ${kepek.length ? html`<section className="fiokresz"><p className="cimke">Képek</p>
      <ul className="fiokkepek">${kepek.map((k) => html`<${ElemKep} key=${k.kep} k=${k} onKivetit=${() => setKivetit(k)}/>`)}</ul></section>` : null}
    <${Kapcsolatok} id=${id} ctx=${ctx}/>
    <${Titok} szoveg=${m.titkok}/>
    ${kivetit ? html`<${Kivetito} a=${{ fajta: 'kep', cim: kivetit.cim || t.nev, kepek: [kivetit] }} onBezar=${() => setKivetit(null)}/>` : null}
  </div>`;
}

function NjkNezet({ id, ctx }) {
  const { allapot, lapok, api, sync, uzen } = ctx;
  const [csataba, setCsataba] = useState(false);
  const [fut, setFut] = useState(false);
  const n = (allapot.njkk || []).find((x) => x.id === id);
  const nezet = useMemo(() => (n && lapok ? lenyNezet({ tipus: 'njk', sor: n }, lapok) : null), [n, lapok]);
  if (!n) return html`<${Torolt}/>`;
  const adat = njkAdat(n);
  const szerep = adat.szerep || {};
  const szerepek = ((adat.szereplo || {}).szerepek || []).map((x) => (SZEREPEK[x] || {}).nev).filter(Boolean);
  const t = { forras: 'njk', id, nev: n.nev, tipus: 'NJK' };
  const kampany = allapot.kampany;
  const megosztva = (allapot.megosztasok || []).some((m) => m.tipus === 'njk' && m.hivatkozas === id && m.allapot !== 'visszavont');
  const kioszt = async () => {
    setFut(true);
    try {
      const regi = (allapot.megosztasok || []).filter((m) => m.tipus === 'njk' && m.hivatkozas === id).slice(-1)[0];
      if (regi) await api.hivas('share.update', { id: regi.id, allapot: 'aktiv' });
      else await api.hivas('share.send', { kampany_id: kampany.id, cimzett: 'mindenki', tipus: 'njk', cim: n.nev, hivatkozas: n.id });
      sync.pull().catch(() => {});
      uzen(n.nev + ': a játékosok látják a nevét, képét és nyilvános leírását.');
    } catch (e) { uzen('A kiosztás nem sikerült: ' + e.message, 'danger'); } finally { setFut(false); }
  };
  const muveletek = html`
    <${K.Button} size="sm" variant="primary" onClick=${() => ctx.proba({ tipus: 'njk', sor: n })}>Próba<//>
    ${n.fajta !== 'rovid' ? html`<${K.Button} size="sm" variant="secondary" onClick=${() => setCsataba(true)}>Csatába<//>` : null}
    <${K.Button} size="sm" variant="quiet" disabled=${fut || megosztva} onClick=${kioszt}>${megosztva ? 'Kiosztva' : 'Kiosztás'}<//>
    ${ujLapon('#/dm/njk/' + id)}`;
  return html`<div className="verem">
    <${FiokCim} tipus=${['NJK'].concat(szerepek.length ? [szerepek.join(', ')] : [(NJK_FAJTAK[n.fajta] || NJK_FAJTAK.statblokk).nev]).join(' · ')}
      nev=${n.nev} t=${t} ctx=${ctx} muveletek=${muveletek}
      jelvenyek=${ctx.jelenetNjk.has(id) ? html`<${K.Badge} tone="accent">a jelenetben<//>` : null}/>
    ${van(szerep.koncepcio) || van(szerep.nyilvanos) ? html`<p className="szoveg">${[szerep.koncepcio, szerep.nyilvanos].filter(van).join(' ')}</p>` : null}
    ${van(szerep.megjelenes) ? html`<p className="szoveg kicsi halvany">${szerep.megjelenes}</p>` : null}
    ${nezet ? html`<${Statblokk} nezet=${nezet} r=${adat.statblokk || {}} lapok=${lapok} cimNelkul=${true}
      naplo=${{ kampany: { id: kampany.id, cim: kampany.cim, beallitasok: kampany.beallitasok }, njk: { id, nev: n.nev }, naploz: ctx.naploz, rejtettLehet: true }}/>` : null}
    ${van((adat.szereplo || {}).szerep_jegyzet) ? html`<section className="fiokresz"><p className="cimke">Mire kell a történetben</p><p className="szoveg tordelt">${adat.szereplo.szerep_jegyzet}</p></section>` : null}
    <${Kapcsolatok} id=${id} ctx=${ctx}/>
    <${Titok} szoveg=${szerep.titkok}/>
    ${csataba ? html`<${OsszecsapasbaParbeszed} elem=${{ tipus: 'njk', id, nev: n.nev }} kampanyok=${[kampany]} kampanyId=${kampany.id}
      onBezar=${() => { setCsataba(false); sync.pull().catch(() => {}); }}/>` : null}
  </div>`;
}

function KarakterNezet({ id, ctx }) {
  const c = (ctx.allapot.karakterek || []).find((x) => x.id === id);
  const lapok = useLapok(c ? [c] : []);
  if (!c) return html`<${Torolt}/>`;
  const lap = lapok[c.id];
  const t = { forras: 'karakter', id, nev: c.nev, tipus: c.njk ? 'NJK' : 'Hős' };
  return html`<div className="verem">
    <${FiokCim} tipus=${c.njk ? 'Karakter-szintű NJK' : 'Hős · ' + (Number(c.szint) || 1) + '. szint'} nev=${c.nev} t=${t} ctx=${ctx}
      muveletek=${html`${c.adat ? html`<${K.Button} size="sm" variant="primary" onClick=${() => ctx.proba({ tipus: 'karakter', karakter: c })}>Próba<//>` : null}
        ${ujLapon('#/dm/karakter/' + id, 'Karakterlap ↗')}`}/>
    <div className="nevsor"><${KarakterKep} kep=${c.kep} nev=${c.nev} meret="kozep"/></div>
    ${lap && lap.egeszseg && lap.egeszseg.ertek ? html`<${K.ResourceBar} kind="health" value=${lap.egeszseg.aktualis} max=${lap.egeszseg.ertek}/>` : null}
    ${lap && lap.magiapont && lap.magiapont.ertek ? html`<${K.ResourceBar} kind="magic" value=${lap.magiapont.aktualis} max=${lap.magiapont.ertek}/>` : null}
    ${lap && lap.vedekezes ? html`<p className="kicsi">Védekezés ${lap.vedekezes.ertek}</p>` : null}
    <${Kapcsolatok} id=${id} ctx=${ctx}/>
  </div>`;
}

function SzornyNezet({ id, ctx }) {
  const { lapok, allapot } = ctx;
  const [csataba, setCsataba] = useState(false);
  const sor = szornyek(lapok).find((x) => x.id === id);
  if (!sor) return html`<${Torolt}/>`;
  const t = { forras: 'szorny', id, nev: sor.nev_hu, tipus: 'Lény' };
  return html`<div className="verem">
    <${FiokCim} tipus=${['Lény', sor.tipus, sor.fenyegetes ? 'fenyegetés: ' + sor.fenyegetes : ''].filter(Boolean).join(' · ')} nev=${sor.nev_hu} t=${t} ctx=${ctx}
      muveletek=${html`<${K.Button} size="sm" variant="primary" onClick=${() => ctx.proba({ tipus: 'szorny', id, nev: sor.nev_hu })}>Próba<//>
        <${K.Button} size="sm" variant="secondary" onClick=${() => setCsataba(true)}>Csatába<//>
        ${ujLapon('#/dm/bestiarium/' + id, 'Bestiárium ↗')}`}/>
    <${Statblokk} sor=${sor} lapok=${lapok} cimNelkul=${true}/>
    ${csataba ? html`<${OsszecsapasbaParbeszed} elem=${{ tipus: 'szorny', id, nev: sor.nev_hu }} kampanyok=${[allapot.kampany]} kampanyId=${allapot.kampany.id}
      onBezar=${() => { setCsataba(false); ctx.sync.pull().catch(() => {}); }}/>` : null}
  </div>`;
}

function OsszecsapasNezet({ id, ctx }) {
  const { allapot } = ctx;
  const [indit, setIndit] = useState(false);
  const o = (allapot.osszecsapasok || []).find((x) => x.id === id);
  if (!o) return html`<${Torolt}/>`;
  const futo = (allapot.csatak || []).find((c) => c.allapot !== 'lezart' && c.osszecsapas_id === id);
  const t = { forras: 'osszecsapas', id, nev: o.cim, tipus: 'Csata' };
  const resztvevok = ((o.adat && o.adat.resztvevok) || []);
  const oldalNev = (id) => (((o.adat && o.adat.oldalak) || []).find((x) => x.id === id) || {}).nev || '';
  return html`<div className="verem">
    <${FiokCim} tipus="Összecsapás" nev=${o.cim} t=${t} ctx=${ctx}
      muveletek=${html`${futo ? html`<${K.Button} size="sm" variant="primary" onClick=${() => navigal(csataUt(allapot.kampany.id, futo.id))}>Csata folytatása<//>`
        : html`<${K.Button} size="sm" variant="primary" onClick=${() => setIndit(true)}>Csata indítása<//>`}
        ${ujLapon('#/dm/kampany/' + allapot.kampany.id + '/osszecsapas/' + id)}`}
      jelvenyek=${futo ? html`<${K.Badge} tone="warning">${futo.allapot === 'kezdemenyezes' ? 'kezdeményezés' : futo.kor + '. kör'}<//>` : null}/>
    ${resztvevok.length ? html`<ul className="sorlista">${resztvevok.map((r, i) => html`<li key=${r.id || i} className="sorlista__sor">
      <span>${r.nev || 'résztvevő'}${r.db > 1 ? ' ×' + r.db : ''}</span>
      <span className="halvany kicsi">${oldalNev(r.oldal)}</span></li>`)}</ul>` : null}
    ${indit ? html`<${CsataInditasParbeszed} allapot=${allapot} osszecsapas=${o} onBezar=${() => setIndit(false)}
      onKesz=${(cs) => { setIndit(false); navigal(csataUt(allapot.kampany.id, cs.id)); }}/>` : null}
  </div>`;
}

function AnyagFiokNezet({ id, ctx }) {
  const m = (ctx.allapot.megosztasok || []).find((x) => x.id === id);
  const [kivetit, setKivetit] = useState(false);
  if (!m) return html`<${Torolt}/>`;
  const t = { forras: 'anyag', id, nev: AN.anyagCim(m), tipus: 'Anyag' };
  return html`<div className="verem">
    <${FiokCim} tipus=${'Anyag · ' + (AN.FAJTAK[(m.adat || {}).fajta] || AN.FAJTAK.nyom).nev} nev=${t.nev} t=${t} ctx=${ctx}
      jelvenyek=${AN.visszavontE(m) ? html`<${K.Badge} tone="warning">visszavonva<//>` : html`<${K.Badge} tone="success">kiosztva<//>`}
      muveletek=${html`<${K.Button} size="sm" variant="secondary" onClick=${() => ctx.megmutat(m)}>Megmutatás<//>
        <${K.Button} size="sm" variant="quiet" onClick=${() => setKivetit(true)}>Kivetítés<//>`}/>
    <${AnyagNezet} a=${m}/>
    ${kivetit ? html`<${Kivetito} a=${m} onBezar=${() => setKivetit(false)}/>` : null}
  </div>`;
}

// ================= Kereső (Ctrl+K) =================

const GYORS = {
  elem: (s, ctx) => (s.jelenet && ctx.fut && s.id !== ctx.aktualis ? [{ nev: 'Ez az aktuális', fn: () => ctx.legyenAktualis(s.id) }] : []),
  njk: (s, ctx) => {
    const n = (ctx.allapot.njkk || []).find((x) => x.id === s.id);
    return n ? [{ nev: 'Próba', fn: () => ctx.proba({ tipus: 'njk', sor: n }) }].concat(n.fajta !== 'rovid' ? [{ nev: 'Csatába', fn: () => ctx.csataba({ tipus: 'njk', id: n.id, nev: n.nev }) }] : []) : [];
  },
  karakter: (s, ctx) => {
    const c = (ctx.allapot.karakterek || []).find((x) => x.id === s.id);
    return c && c.adat ? [{ nev: 'Próba', fn: () => ctx.proba({ tipus: 'karakter', karakter: c }) }] : [];
  },
  szorny: (s, ctx) => [{ nev: 'Próba', fn: () => ctx.proba({ tipus: 'szorny', id: s.id, nev: s.nev }) }, { nev: 'Csatába', fn: () => ctx.csataba({ tipus: 'szorny', id: s.id, nev: s.nev }) }],
  osszecsapas: () => [],
  anyag: (s, ctx) => {
    const m = (ctx.allapot.megosztasok || []).find((x) => x.id === s.id);
    return m ? [{ nev: 'Megmutatás', fn: () => ctx.megmutat(m) }] : [];
  }
};

export function Kereso({ ctx, onBezar, onMegnyit, onSpontan }) {
  const [kerdes, setKerdes] = useState('');
  const [csoport, setCsoport] = useState('mind');
  const [kijelolt, setKijelolt] = useState(0);
  const input = useRef(null);
  const lista = useRef(null);
  const sorok = useMemo(() => keresoSorok(ctx), [ctx.allapot, ctx.prep.adat, ctx.lapok]);
  const { talalatok, szamok } = useMemo(() => I.keres(sorok, kerdes, { csoport }), [sorok, kerdes, csoport]);
  const csoportok = I.csoportosit(talalatok);
  const sorrend = csoportok.flatMap((c) => c.sorok);
  useEffect(() => { setKijelolt(0); }, [kerdes, csoport]);
  useEffect(() => {
    const elozo = document.activeElement;
    if (input.current) input.current.focus();
    document.body.classList.add('nincs-gorgetes');
    return () => { document.body.classList.remove('nincs-gorgetes'); if (elozo && elozo.focus) elozo.focus(); };
  }, []);
  useEffect(() => {
    const el = lista.current && lista.current.querySelector('[data-kijelolt="true"]');
    if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' });
  }, [kijelolt]);
  const kituz = (s) => { ctx.kezenel.kituz({ forras: s.forras, id: s.id, nev: s.nev, tipus: s.tipusNev }); ctx.uzen(s.nev + ' a Kéznél listára került.'); };
  const megnyit = (s) => { onBezar(); onMegnyit(s); };
  const futtat = (fn) => { onBezar(); fn(); };
  const billentyu = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); onBezar(); return; }
    if (e.key === 'ArrowDown') { e.preventDefault(); setKijelolt((k) => Math.min(sorrend.length - 1, k + 1)); return; }
    if (e.key === 'ArrowUp') { e.preventDefault(); setKijelolt((k) => Math.max(0, k - 1)); return; }
    if (e.key === 'Enter') {
      e.preventDefault();
      const s = sorrend[kijelolt];
      if (!s) { if (kerdes.trim()) futtat(() => onSpontan(kerdes.trim())); return; }
      if (e.ctrlKey || e.metaKey) kituz(s); else megnyit(s);
    }
  };
  let sorszam = -1;
  return html`<div className="kereso-hatter" onMouseDown=${(e) => { if (e.target === e.currentTarget) onBezar(); }}>
    <div className="kereso" role="dialog" aria-modal="true" aria-label="Kereső">
      <div className="kereso__fej">
        <${Ikon} nev="kereses" meret=${20}/>
        <input ref=${input} className="kereso__mezo" type="search" value=${kerdes} placeholder="Jelenet, NJK, lény, anyag…" aria-label="Keresés"
          role="combobox" aria-expanded="true" aria-controls="kereso-talalatok" aria-activedescendant=${sorrend[kijelolt] ? 'kt-' + kijelolt : undefined}
          onChange=${(e) => setKerdes(e.target.value)} onKeyDown=${billentyu}/>
        <button type="button" className="kereso__esc" onClick=${onBezar} aria-label="Bezárás">Esc</button>
      </div>
      <div className="kereso__csipek" role="group" aria-label="Forrás">
        <button type="button" className="csip" aria-pressed=${csoport === 'mind'} onClick=${() => setCsoport('mind')}>Mind${kerdes.trim() ? ' (' + szamok.mind + ')' : ''}</button>
        ${I.CSOPORTOK.map((c) => html`<button key=${c.kulcs} type="button" className="csip" aria-pressed=${csoport === c.kulcs}
          onClick=${() => setCsoport(c.kulcs)}>${c.nev}${kerdes.trim() ? ' (' + (szamok[c.kulcs] || 0) + ')' : ''}</button>`)}
      </div>
      <div className="kereso__talalatok" id="kereso-talalatok" role="listbox" ref=${lista}>
        ${!kerdes.trim() ? html`<p className="halvany kicsi kereso__sugo">Ékezet nélkül is talál. ↑ ↓ lépked, Enter: megnyitás a fiókban, Ctrl+Enter: kitűzés a Kéznél listára.</p>`
          : csoportok.map((c) => html`<section key=${c.kulcs} className="kereso__csoport"><p className="irsav__cim">${c.nev}</p>
            ${c.sorok.map((s) => {
              sorszam++;
              const i = sorszam;
              const kint = ctx.kezenel.vanE(s);
              return html`<div key=${s.kulcs} id=${'kt-' + i} role="option" aria-selected=${i === kijelolt} data-kijelolt=${i === kijelolt ? 'true' : 'false'}
                className=${'kereso__sor' + (i === kijelolt ? ' kereso__sor--kijelolt' : '')} onMouseEnter=${() => setKijelolt(i)}>
                <button type="button" className="kereso__fo" onClick=${() => megnyit(s)}>
                  <span className="kezenel__tipus">${s.tipusNev}</span>
                  <span className="kereso__nev">${s.nev}</span>
                  ${s.alcim ? html`<span className="halvany kicsi kereso__alcim">${s.alcim}</span>` : null}
                </button>
                <div className="kereso__muveletek">
                  ${GYORS[s.forras](s, ctx).map((g) => html`<${K.Button} key=${g.nev} size="sm" variant="quiet" onClick=${() => futtat(g.fn)}>${g.nev}<//>`)}
                  <${K.Button} size="sm" variant="quiet" disabled=${kint} onClick=${() => kituz(s)}>${kint ? 'Kitűzve' : 'Kitűzés'}<//>
                </div>
              </div>`;
            })}
          </section>`)}
        ${kerdes.trim() ? html`<div className="kereso__spontan">
          <span className="halvany kicsi">${sorrend.length ? 'Nincs, amit keresel?' : 'Nincs találat.'}</span>
          <${K.Button} size="sm" variant="secondary" onClick=${() => futtat(() => onSpontan(kerdes.trim()))}
            icon=${html`<${Ikon} nev="plusz" meret=${16}/>`}>Spontán NJK „${kerdes.trim()}” néven<//>
        </div>` : null}
      </div>
    </div>
  </div>`;
}

// A fejléc keresőmezője (gombként nyitja a keresőt).
export function KeresoGomb({ onClick }) {
  return html`<button type="button" className="keresogomb" onClick=${onClick} aria-keyshortcuts="Control+K">
    <${Ikon} nev="kereses" meret=${18}/><span className="keresogomb__szoveg">Keresés: jelenet, NJK, lény, anyag…</span><kbd>Ctrl K</kbd>
  </button>`;
}
