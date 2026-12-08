// 7.4 Játék közben: gyorsdobás, spontán NJK, gyors próba NJK-ra (és lényre, karakter-szintű NJK-ra).
//   GyorsDobas: 3d6 próba sárkánykockával, 1d6, 2d6 vagy NdX, módosítóval és címkével, a dobásnaplóba („szabad dobás”).
//     A DM Játék nézetében panelként, a Dobás panel „Gyorsdobás” fülén (DM kampányoldal, a játékos Dobás gombja).
//   NjkProbaParbeszed: próba az NJK saját értékeivel (a Próba lap), a naplóban az NJK nevével; ellenpróbánál a
//     próbakérésbe viszi az NJK-t ellenfélként.
//   SpontanNjkParbeszed: név, minta, szerep, és az NJK a kampányhoz rendelve az NJK-tárba kerül.
//   JatekNjkPanel: a kampány NJK-i a Játék nézetben (a jelenetben szereplők elöl), Próba gombbal.
// Tiszta függvények: web/js/jatek/gyorsdobas.js. Terv: claude/jatekkozben-terv.md, „7.4”.
import { html, K, useApp, useState, useMemo, Parbeszed, Valaszto, Jelolo, Ikon, elojel, tarOlvas, tarIr, useLekeres, useMuvelet } from './kozos.js';
import { Kockadobo, Kockak } from './kockadobo.js';
import { ProbaUrlap } from './proba.js';
import { KarakterKep } from './kepek.js';
import * as G from '../jatek/gyorsdobas.js';
import { lenyNezet } from '../jatek/leny.js';
import { FENYEGETESI_SABLONOK, NJK_FAJTAK } from '../jatek/njk.js';
import { TUL_NEV } from '../jatek/proba.js';
import { njkSzint } from '../kampany/szereplo.js';
import { karakterSzamol } from '../karakter/szamol.js';
import { atallit } from '../karakter/adat.js';
import { TULAJDONSAGOK } from '../karakter/tablak.js';

const lapokBol = (szabalyok) => (szabalyok && szabalyok.adat && szabalyok.adat.lapok) || null;
// ékezet nélküli, kisbetűs összevetés a keresőkhöz
export const ekezetNelkul = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const kampanyProbahoz = (k) => (k ? { id: k.id, cim: k.cim, beallitasok: k.beallitasok } : null);

const KOCKA_KULCS = 'fage.gyorsdobas.kocka';
const REJTETT_KULCS = 'fage.gyorsdobas.rejtett';

function ModositoLepteto({ ertek, set }) {
  return html`<span className="lepteto lepteto--kicsi" role="group" aria-label="Módosító">
    <button type="button" aria-label="Módosító: eggyel kevesebb" disabled=${ertek <= -20} onClick=${() => set(ertek - 1)}>−</button>
    <span aria-live="polite">${ertek ? elojel(ertek) : '0'}</span>
    <button type="button" aria-label="Módosító: eggyel több" disabled=${ertek >= 20} onClick=${() => set(ertek + 1)}>+</button>
  </span>`;
}

// ================= Gyorsdobás =================

// dm: a rejtett dobás választható (a választás eszközönként megmarad).
export function GyorsDobas({ allapot, naploz, dm, nagy }) {
  const { felhasznalo } = useApp();
  const [kulcs, setKulcsAllapot] = useState(() => {
    const t = tarOlvas(KOCKA_KULCS, null);
    return t && G.GYORS_KOCKAK.some((k) => k.kulcs === t.kulcs) ? t.kulcs : 'proba';
  });
  const [egyeb, setEgyebAllapot] = useState(() => { const t = tarOlvas(KOCKA_KULCS, null); return (t && t.egyeb) || { db: 1, oldal: 20 }; });
  const [mod, setMod] = useState(0);
  const [cimke, setCimke] = useState('');
  const [cel, setCel] = useState('');
  const [rejtett, setRejtettAllapot] = useState(() => !!dm && tarOlvas(REJTETT_KULCS, false) === true);
  const [eredmeny, setEredmeny] = useState(null);
  const kocka = G.kockaBeallitas(kulcs, egyeb);
  const jel = G.kockaJel(kocka.db, kocka.oldal);
  const ment = (k, e) => tarIr(KOCKA_KULCS, { kulcs: k, egyeb: e });
  const setKulcs = (k) => { setKulcsAllapot(k); ment(k, egyeb); setEredmeny(null); };
  const setEgyeb = (e) => { setEgyebAllapot(e); ment(kulcs, e); setEredmeny(null); };
  const setRejtett = (x) => { setRejtettAllapot(x); tarIr(REJTETT_KULCS, x); };

  const dob = (kockak, kezi) => {
    const r = G.gyorsDobas({ kampanyId: allapot.kampany.id, kocka, kockak, modosito: mod, cimke, celertek: kocka.proba ? cel : '',
      kezi, rejtett: dm && rejtett });
    r.dobas.dobta = felhasznalo.nev;
    setEredmeny({ ...r, kockak, kocka, sorszam: (eredmeny ? eredmeny.sorszam : 0) + 1 });
    naploz(r.dobas);
  };

  return html`<div className="verem gyorsdobas">
    <div className="csipek" role="group" aria-label="Kocka">
      ${G.GYORS_KOCKAK.map((k) => html`<button key=${k.kulcs} type="button" className="csip csip--kicsi" aria-pressed=${kulcs === k.kulcs}
        onClick=${() => setKulcs(k.kulcs)}>${k.nev}</button>`)}
    </div>
    ${kulcs === 'egyeb' ? html`<div className="gyorsdobas__kocka">
      <div className="verem verem--kicsi"><span className="cimke">Darab</span>
        <span className="lepteto lepteto--kicsi">
          <button type="button" aria-label="Eggyel kevesebb kocka" disabled=${kocka.db <= 1} onClick=${() => setEgyeb({ ...egyeb, db: kocka.db - 1 })}>−</button>
          <span aria-live="polite">${kocka.db}</span>
          <button type="button" aria-label="Eggyel több kocka" disabled=${kocka.db >= G.MAX_KOCKA} onClick=${() => setEgyeb({ ...egyeb, db: kocka.db + 1 })}>+</button>
        </span></div>
      <div className="csipek" role="group" aria-label="Oldal">
        ${G.KOCKA_OLDALAK.map((o) => html`<button key=${o} type="button" className="csip csip--kicsi" aria-pressed=${kocka.oldal === o}
          onClick=${() => setEgyeb({ ...egyeb, oldal: o, db: kocka.db })}>d${o}</button>`)}
      </div>
    </div>` : null}
    <div className="gyorsdobas__mezok">
      <${K.TextField} label="Mire (nem kötelező)" placeholder=${kocka.proba ? 'például Észlelés (Keresés)' : 'például sebzés, véletlen tábla'}
        value=${cimke} onChange=${(e) => setCimke(e.target.value)}/>
      <div className="verem verem--kicsi"><span className="cimke">Módosító</span><${ModositoLepteto} ertek=${mod} set=${setMod}/></div>
      ${kocka.proba ? html`<${K.TextField} label="Célérték (ha kell)" inputMode="numeric" value=${cel}
        onChange=${(e) => setCel(e.target.value.replace(/[^0-9]/g, '').slice(0, 2))}/>` : null}
    </div>
    ${dm ? html`<${Jelolo} checked=${rejtett} onChange=${setRejtett}>Rejtett dobás (a játékosok nem látják)<//>` : null}
    <${Kockadobo} key=${jel} db=${kocka.db} oldal=${kocka.oldal} kockak=${null} kicsi=${!nagy}
      felirat=${'Dobás: ' + jel + (mod ? ' ' + elojel(mod) : '')} onDobas=${dob}/>
    ${eredmeny ? html`<div className="dobas__eredmeny friss" key=${eredmeny.sorszam} aria-live="polite">
      ${eredmeny.kocka.proba
        ? html`<${K.DiceRoll} dice=${eredmeny.kockak} bonus=${eredmeny.dobas.modosito}
            target=${eredmeny.dobas.celertek} label=${eredmeny.dobas.mire + (eredmeny.dobas.rejtett ? ' (rejtett)' : '')}/>`
        : html`<div className="verem verem--kicsi">
            <span className="ka-roll__label">${eredmeny.dobas.mire}${eredmeny.dobas.rejtett ? ' (rejtett)' : ''}</span>
            <div className="kockadobo__sor"><${Kockak} kockak=${eredmeny.kockak} nagy=${true} friss=${true}/>
              ${eredmeny.dobas.modosito ? html`<span className="naplo__mod">${elojel(eredmeny.dobas.modosito)}</span>` : null}
              <span className="gyorsdobas__osszeg">= ${eredmeny.osszeg}</span></div>
          </div>`}
      ${eredmeny.dobas.kezi ? html`<span className="kezijel">beírt</span>` : null}
    </div>` : null}
  </div>`;
}

// ================= Próba NJK-ra, lényre, karakter-szintű NJK-ra =================

// cel: { tipus: 'njk', sor } (a kampányállapot NJK-ja) | { tipus: 'karakter', karakter } (karakter-szintű NJK) |
//      { tipus: 'szorny', id } (a Bestiárium lénye). onEllenproba(urlapResz): ellenpróba kérése a hősöktől.
export function NjkProbaParbeszed({ cel, allapot, naploz, onBezar, onEllenproba }) {
  const { szabalyok } = useApp();
  const lapok = lapokBol(szabalyok);
  const adatok = useMemo(() => {
    if (!cel || !lapok) return null;
    if (cel.tipus === 'karakter') {
      const c = cel.karakter;
      return c && c.adat ? { lap: karakterSzamol(atallit(c.adat), lapok), nev: c.nev, karakter: { id: c.id, nev: c.nev } } : null;
    }
    if (cel.tipus === 'szorny') {
      const nz = lenyNezet({ tipus: 'szorny', sor: cel.id }, lapok);
      return nz ? { lap: nz, nev: cel.nev || nz.nev } : null;
    }
    const nz = lenyNezet({ tipus: 'njk', sor: cel.sor }, lapok);
    return nz ? { lap: nz, nev: cel.sor.nev, njk: { id: cel.sor.id, nev: cel.sor.nev } } : null;
  }, [cel, lapok]);
  if (!adatok) {
    return html`<${Parbeszed} cim="Próba" onBezar=${onBezar}><p className="halvany">${lapok ? 'Ennek a szereplőnek nincsenek értékei.' : 'A szabályok betöltése…'}</p><//>`;
  }
  return html`<${Parbeszed} cim=${'Próba: ' + adatok.nev} onBezar=${onBezar}>
    <${ProbaUrlap} lap=${adatok.lap} kezdet=${{ tul: 'tul_perception' }} karakter=${adatok.karakter || null} njk=${adatok.njk || null}
      ki=${adatok.nev} kampany=${kampanyProbahoz(allapot.kampany)} naploz=${naploz} rejtettLehet=${true}
      forrasok=${allapot.kampany.aktiv_forrasok} valasztasok=${{}}
      onEllenproba=${onEllenproba ? (x) => onEllenproba({ ...x, nev: adatok.nev }) : undefined}/>
  <//>`;
}

// ================= Spontán NJK =================

function TulajdonsagRacs({ ertek, set }) {
  return html`<div className="tulracs">${TULAJDONSAGOK.map((t) => html`<label key=${t} className="tulracs__mezo">
    <span>${TUL_NEV[t]}</span>
    <input inputMode="numeric" value=${ertek[t] === undefined ? '' : ertek[t]} placeholder="0"
      onChange=${(e) => set({ ...ertek, [t]: e.target.value.replace(/[^0-9−-]/g, '').slice(0, 3) })}/>
  </label>`)}</div>`;
}

// onKesz(njk): a létrejött NJK (a hívó a fontos szereplők közé veszi).
export function SpontanNjkParbeszed({ allapot, onBezar, onKesz, kezdoNev = '' }) {
  const { api, szabalyok, sync } = useApp();
  const lapok = lapokBol(szabalyok) || {};
  const [nev, setNev] = useState(kezdoNev);
  const [szerep, setSzerep] = useState('semleges');
  const [minta, setMinta] = useState('tulajdonsag');
  const [tul, setTul] = useState({});
  const [keres, setKeres] = useState('');
  const [szornyId, setSzornyId] = useState('');
  const [alapId, setAlapId] = useState('');
  const [fenyegetes, setFenyegetes] = useState('Csekély');
  const [jegyzet, setJegyzet] = useState('');
  const [fut, indit] = useMuvelet();
  const njkk = useLekeres(async () => (await api.hivas('npc.list', { archivaltak: true })).njkk, [], 'njkk');
  const sablonok = (njkk.adat || []).filter((n) => njkSzint(n) === 'sablon' && n.aktiv !== false)
    .sort((a, b) => String(a.nev).localeCompare(String(b.nev), 'hu'));
  const szornyek = (lapok['Szörnyek'] || []).filter((s) => s.aktiv !== false);
  const k = ekezetNelkul(keres.trim());
  const szornyLista = (k ? szornyek.filter((s) => ekezetNelkul([s.nev_hu, s.nev_en].join(' ')).includes(k)) : szornyek)
    .slice().sort((a, b) => String(a.nev_hu).localeCompare(String(b.nev_hu), 'hu')).slice(0, 150);
  const szorny = szornyek.find((s) => s.id === szornyId) || null;

  const letrehoz = () => indit(async () => {
    let alap = null;
    if (minta === 'sablon') {
      if (!alapId) throw new Error('Válassz NJK-sablont.');
      alap = (await api.hivas('npc.get', { id: alapId })).njk;
    }
    const n = G.spontanNjk({ nev, minta, szorny, alap, fenyegetes, szerep, tulajdonsagok: tul, kampanyId: allapot.kampany.id, jegyzet });
    const v = await api.hivas('npc.save', n);
    sync.pull().catch(() => {});
    onKesz(v.njk);
  });

  return html`<${Parbeszed} cim="Spontán NJK" onBezar=${onBezar} lab=${html`
    <${K.Button} variant="quiet" onClick=${onBezar}>Mégse<//>
    <${K.Button} variant="primary" disabled=${fut} onClick=${letrehoz}>Létrehozás<//>`}>
    <div className="verem">
      <${K.TextField} label="Név" autoFocus=${true} autoCapitalize="words" value=${nev} onChange=${(e) => setNev(e.target.value)}
        placeholder=${minta === 'szorny' && szorny ? szorny.nev_hu : 'például Bodri, a révész'}
        onKeyDown=${(e) => { if (e.key === 'Enter' && !fut) letrehoz(); }}/>
      <div className="verem verem--kicsi"><span className="cimke">Szerep</span>
        <div className="kapcsolo kapcsolo--teljes" role="group" aria-label="Szerep">
          ${Object.entries(G.SPONTAN_SZEREPEK).map(([kod, s]) => html`<button key=${kod} type="button" aria-pressed=${szerep === kod} onClick=${() => setSzerep(kod)}>${s.nev}</button>`)}
        </div></div>
      <div className="verem verem--kicsi"><span className="cimke">Minta</span>
        <div className="csipek" role="group" aria-label="Minta">
          ${Object.entries(G.SPONTAN_MINTAK).map(([kod, m]) => html`<button key=${kod} type="button" className="csip csip--kicsi" aria-pressed=${minta === kod}
            onClick=${() => setMinta(kod)}>${m.nev}</button>`)}
        </div>
        <p className="sugo">${G.SPONTAN_MINTAK[minta].leiras}</p></div>
      ${minta === 'szorny' ? html`<div className="verem verem--kicsi">
        <${K.TextField} label="Keresés a Bestiáriumban" value=${keres} placeholder="például farkas, bandita" onChange=${(e) => {
          setKeres(e.target.value);
          // egyetlen találatnál rögtön kiválasztja
          const q = ekezetNelkul(e.target.value.trim());
          const t = q ? szornyek.filter((x) => ekezetNelkul([x.nev_hu, x.nev_en].join(' ')).includes(q)) : [];
          if (t.length === 1) setSzornyId(t[0].id);
        }}/>
        <${Valaszto} label="Lény" value=${szornyId} onChange=${setSzornyId} ures=${szornyLista.length ? 'Válassz…' : 'Nincs találat'}
          opciok=${szornyLista.map((s) => ({ value: s.id, label: `${s.nev_hu} (${s.fenyegetes || 'fenyegetés nélkül'})` }))}/>
      </div>` : null}
      ${minta === 'sablon' ? html`<${Valaszto} label="NJK-sablon" value=${alapId} onChange=${setAlapId}
        ures=${njkk.adat ? (sablonok.length ? 'Válassz…' : 'Még nincs sablon (Sablontár)') : 'Betöltés…'}
        opciok=${sablonok.map((n) => ({ value: n.id, label: n.nev + (n.fenyegetes ? ' (' + n.fenyegetes + ')' : '') }))}/>` : null}
      ${minta === 'fenyegetes' ? html`<${Valaszto} label="Fenyegetés" value=${fenyegetes} onChange=${setFenyegetes}
        opciok=${FENYEGETESI_SABLONOK.map((s) => ({ value: s.nev, label: `${s.nev} (Egészség ${s.egeszseg[0]}, ${s.pont} pont a tulajdonságokra)` }))}/>` : null}
      ${minta === 'tulajdonsag' || minta === 'fenyegetes' ? html`<details className="lenyilo" open=${minta === 'tulajdonsag'}>
        <summary>Tulajdonságok (nem kötelező)</summary>
        <${TulajdonsagRacs} ertek=${tul} set=${setTul}/>
      </details>` : null}
      <${K.TextField} label="Egy mondat róla (nem kötelező)" value=${jegyzet} onChange=${(e) => setJegyzet(e.target.value)}
        placeholder="Ki ő, mit akar?"/>
      <p className="halvany kicsi">Az NJK-tárba kerül, ehhez a kampányhoz rendelve; futó alkalomban a fontos szereplők közé is. A részletek később
        az NJK-szerkesztőben pótolhatók.</p>
    </div>
  <//>`;
}

// ================= A Játék nézet NJK panele =================

const MUTATOTT = 6;

// jelenetben: a megnézett jelenet NJK-azonosítói (elöl, jellel). onProba(cel), onUj(): a szülő nyitja a párbeszédeket.
export function JatekNjkPanel({ allapot, jelenetben, onProba, onUj, onNyit, cimNelkul }) {
  const { szabalyok } = useApp();
  const lapok = lapokBol(szabalyok);
  const [mind, setMind] = useState(false);
  const [keres, setKeres] = useState('');
  const bent = jelenetben || new Set();
  const sorok = (allapot.njkk || []).map((n) => ({ kulcs: 'n:' + n.id, id: n.id, nev: n.nev, kep: n.kep, cel: { tipus: 'njk', sor: n },
    href: '#/dm/njk/' + n.id, fajta: (NJK_FAJTAK[n.fajta] || NJK_FAJTAK.statblokk).nev, n }))
    .concat((allapot.karakterek || []).filter((c) => c.njk && c.adat).map((c) => ({ kulcs: 'k:' + c.id, id: c.id, nev: c.nev, kep: c.kep,
      cel: { tipus: 'karakter', karakter: c }, href: '#/dm/karakter/' + c.id, fajta: 'Karakter-szintű' })))
    .sort((a, b) => (bent.has(b.id) ? 1 : 0) - (bent.has(a.id) ? 1 : 0) || String(a.nev).localeCompare(String(b.nev), 'hu'));
  const k = ekezetNelkul(keres.trim());
  const szurt = k ? sorok.filter((s) => ekezetNelkul(s.nev).includes(k)) : sorok;
  const latszo = mind || k ? szurt : szurt.slice(0, Math.max(MUTATOTT, sorok.filter((s) => bent.has(s.id)).length));
  const egeszseg = (s) => {
    if (!s.n || !lapok || s.n.fajta === 'rovid') return '';
    const nz = lenyNezet({ tipus: 'njk', sor: s.n }, lapok);
    return nz ? `Egészség ${nz.egeszseg.aktualis}/${nz.egeszseg.ertek}` : '';
  };
  return html`<${K.Panel} title=${cimNelkul ? undefined : 'NJK-k'} actions=${html`<${K.Button} size="sm" variant="secondary" onClick=${onUj}
      icon=${html`<${Ikon} nev="plusz" meret=${18}/>`}>Spontán NJK<//>`}>
    <div className="verem verem--kicsi">
      ${sorok.length > MUTATOTT ? html`<${K.TextField} label="Keresés" value=${keres} onChange=${(e) => setKeres(e.target.value)} placeholder="NJK neve"/>` : null}
      ${latszo.length ? html`<ul className="sorlista njklista">${latszo.map((s) => html`<li key=${s.kulcs} className="sorlista__sor">
        <div className="nevsor">
          <${KarakterKep} kep=${s.kep} nev=${s.nev}/>
          <div>
            ${onNyit ? html`<button type="button" className="szoveggomb sorlista__nev" onClick=${() => onNyit(s)}>${s.nev}</button>`
              : html`<a className="sorlista__nev" href=${s.href}>${s.nev}</a>`}
            ${bent.has(s.id) ? html` <${K.Badge} tone="accent">a jelenetben<//>` : null}
            <div className="halvany kicsi">${[s.fajta, egeszseg(s)].filter(Boolean).join(' · ')}</div>
          </div>
        </div>
        <${K.Button} size="sm" onClick=${() => onProba(s.cel)}>Próba<//>
      </li>`)}</ul>` : html`<p className="halvany kicsi">${sorok.length ? 'Nincs ilyen nevű NJK.' : 'Még nincs NJK a kampányban. A „Spontán NJK” gombbal egy pillanat alatt készíthetsz.'}</p>`}
      ${!k && szurt.length > latszo.length ? html`<button type="button" className="szoveggomb" onClick=${() => setMind(true)}>Mind (${szurt.length})</button>` : null}
      ${mind && !k && szurt.length > MUTATOTT ? html`<button type="button" className="szoveggomb" onClick=${() => setMind(false)}>Kevesebb</button>` : null}
    </div>
  <//>`;
}
