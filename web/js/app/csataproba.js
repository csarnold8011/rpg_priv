// Próbák csatán belül (8.6): a DM kiír egy egyéni, szembenálló vagy csoportos próbát; minden résztvevő a saját
// tulajdonságával és fókuszával dob (a karakterét a játékosa is a telefonján, az NJK-ét a DM); a lezáráskor a DM
// gyorsgombos következményt köthet az érintettekre (feltétel, hatás, sebzés). A szabályok és a műveletek:
// web/js/jatek/csatamuvelet.js (proba_kiir, proba_dobas, proba_lezar). Terv: claude/harcrendszer-terv.md (8.6).
import { html, K, useState, Parbeszed, Valaszto, Jelolo, Tipp, elojel } from './kozos.js';
import { Kockadobo } from './kockadobo.js';
import { Kapcsolo } from './varazslo_lepesek.js';
import * as SG from '../jatek/csatasugo.js';
import * as C from '../jatek/csata.js';
import * as M from '../jatek/csatamuvelet.js';
import * as P from '../jatek/proba.js';

const TULAJDONSAGOK = Object.keys(P.TUL_NEV);
const szamMezo = (v) => String(v).replace('−', '-').replace(/[^0-9-]/g, '').slice(0, 3);
const egeszMezo = (v, n = 2) => String(v).replace(/[^0-9]/g, '').slice(0, n);
const szamBol = (s) => { const n = parseInt(String(s).replace('−', '-'), 10); return Number.isFinite(n) ? n : 0; };
const fokuszNev = (lapok, id) => ((lapok && lapok['Fókuszok'] || []).find((f) => f.id === id) || {}).nev_hu || id;
// A próba neve: „Észlelés (Keresés)”.
export const probaSorNev = (lapok, tul, fokusz) => P.TUL_NEV[tul] + (fokusz ? ` (${fokuszNev(lapok, fokusz)})` : '');

// Egy sor bónusza a résztvevő nézetéből: tulajdonság, fókusz (ha megvan neki), a csata hatásai és a DM módosítója.
export function probaSorOssz(sor, nz, r) {
  const modositok = C.probaBonuszok(r, sor.tul, sor.fokusz || undefined).concat(sor.mod ? [{ ertek: sor.mod, eredet: 'DM módosító' }] : []);
  if (nz) return P.probaOsszeallit(nz, { tul: sor.tul, fokusz: sor.fokusz || undefined, modositok });
  return { bonusz: modositok.reduce((a, x) => a + x.ertek, 0), reszek: modositok, tulajdonsag_ertek: 0 };
}

// ---------------- A kiíró ablak (DM) ----------------

const UJ_FEL = (r) => ({ r, tul: 'tul_strength', fokusz: '', mod: '0' });

export function ProbaKiirasAblak({ cs, nezetek, lapok, vegrehajt, kezdoR, onBezar }) {
  const elerheto = cs.resztvevok.filter((r) => r.allapot !== 'halott');
  const elso = (C.resztvevo(cs, kezdoR) || elerheto[0] || {}).id;
  const masodik = (elerheto.find((r) => r.id !== elso) || {}).id || elso;
  const [mod, setMod] = useState('egyeni');
  const [cim, setCim] = useState('');
  const [tul, setTul] = useState('tul_perception');
  const [fokusz, setFokusz] = useState('');
  const [celertek, setCelertek] = useState('11');
  const [rejtett, setRejtett] = useState(false);
  const [kozosMod, setKozosMod] = useState('0');
  const [ids, setIds] = useState([elso]);
  const [felek, setFelek] = useState([UJ_FEL(elso), UJ_FEL(masodik)]);
  const fokuszok = (t) => (lapok && lapok['Fókuszok'] || []).filter((f) => f.tulajdonsag === t).slice().sort((a, b) => String(a.nev_hu).localeCompare(String(b.nev_hu), 'hu'));
  const fokOpciok = (t) => fokuszok(t).map((f) => ({ value: f.id, label: f.nev_hu }));
  const setFel = (i, adat) => setFelek(felek.map((f, j) => (j === i ? { ...f, ...adat } : f)));
  const oldalak = cs.oldalak || [];

  const sorok = mod === 'szembe'
    ? felek.map((f) => ({ r: f.r, tul: f.tul, fokusz: f.fokusz, proba_nev: probaSorNev(lapok, f.tul, f.fokusz), mod: szamBol(f.mod) }))
    : ids.map((id) => ({ r: id, tul, fokusz, proba_nev: probaSorNev(lapok, tul, fokusz), mod: szamBol(kozosMod) }));
  const celSzam = celertek === '' ? null : parseInt(celertek, 10);
  const ervenyes = mod === 'szembe' ? felek[0].r !== felek[1].r : ids.length > 0;
  const alapCim = mod === 'szembe' ? 'Szembenálló próba' : probaSorNev(lapok, tul, fokusz);

  const kiir = () => {
    vegrehajt({ tipus: 'proba_kiir', r: sorok[0].r, mod, cim: cim.trim() || alapCim, celertek: mod === 'szembe' ? null : celSzam, celertek_rejtett: rejtett && mod !== 'szembe', sorok });
    onBezar();
  };
  const valt = (m) => { setMod(m); if (m === 'egyeni' && ids.length > 1) setIds(ids.slice(0, 1)); };
  const jelol = (id, be) => setIds(mod === 'egyeni' ? [id] : (be ? ids.concat([id]) : ids.filter((x) => x !== id)));
  const csoportGomb = (nev, lista) => html`<${K.Button} size="sm" variant="quiet" onClick=${() => setIds(lista)}>${nev}<//>`;

  return html`<${Parbeszed} cim="Próba kiírása" onBezar=${onBezar} lab=${html`<${K.Button} variant="primary" disabled=${!ervenyes} onClick=${kiir}>Kiírás<//>`}>
    <div className="verem">
      <${Kapcsolo} teljes=${true} cimke="Fajta" ertek=${mod} onValt=${valt}
        opciok=${[{ value: 'egyeni', label: 'Egyéni' }, { value: 'szembe', label: 'Szembenálló' }, { value: 'csoport', label: 'Csoportos' }]}/>
      <p className="halvany kicsi" style=${{ margin: 0 }}>${{
        egyeni: 'Egy résztvevő dob, a Célérték ellen.',
        szembe: 'Két résztvevő dob egymás ellen: a nagyobb összeg nyer, döntetlennél a sárkánykocka, aztán a tulajdonság.',
        csoport: 'Minden kijelölt résztvevő dob, ugyanaz a tulajdonság és Célérték. A DM kiválasztja, kire hat a következmény.'
      }[mod]}</p>
      <${K.TextField} label="Mire szól" hint=${`Üresen: ${alapCim}`} value=${cim} onChange=${(e) => setCim(e.target.value.slice(0, 80))}/>

      ${mod === 'szembe' ? html`<div className="verem">${felek.map((f, i) => html`<div key=${i} className="probakartya">
        <p className="cimke" style=${{ margin: 0 }}>${i === 0 ? 'Első fél' : 'Második fél'}</p>
        <${Valaszto} label="Résztvevő" value=${f.r} onChange=${(v) => setFel(i, { r: v })} opciok=${elerheto.map((r) => ({ value: r.id, label: r.nev }))}/>
        <div className="sorban">
          <${Valaszto} label="Tulajdonság" value=${f.tul} onChange=${(v) => setFel(i, { tul: v, fokusz: '' })} opciok=${TULAJDONSAGOK.map((t) => ({ value: t, label: P.TUL_NEV[t] }))}/>
          <${Valaszto} label="Fókusz" value=${f.fokusz} onChange=${(v) => setFel(i, { fokusz: v })} ures="nincs fókusz" opciok=${fokOpciok(f.tul)}/>
          <${K.TextField} label="Módosító" hint="±" inputMode="numeric" value=${f.mod} onChange=${(e) => setFel(i, { mod: szamMezo(e.target.value) })}/>
        </div>
      </div>`)}
        ${!ervenyes ? html`<p className="halvany kicsi" style=${{ margin: 0 }}>A két fél legyen más résztvevő.</p>` : null}
      </div>` : html`<div className="verem">
        <div className="sorban">
          <${Valaszto} label="Tulajdonság" value=${tul} onChange=${(v) => { setTul(v); setFokusz(''); }} opciok=${TULAJDONSAGOK.map((t) => ({ value: t, label: P.TUL_NEV[t] }))}/>
          <${Valaszto} label="Fókusz" hint="Csak annak számít, akinek megvan" value=${fokusz} onChange=${setFokusz} ures="nincs fókusz" opciok=${fokOpciok(tul)}/>
        </div>
        <div className="sorban">
          <${K.TextField} label="Célérték" hint=${P.celertekNev(celertek) || 'Átlagos 11, Kihívó 13, Nehéz 15; üresen a DM dönt'} inputMode="numeric" value=${celertek} onChange=${(e) => setCelertek(egeszMezo(e.target.value))}/>
          <${K.TextField} label="Módosító mindenkinek" hint="±" inputMode="numeric" value=${kozosMod} onChange=${(e) => setKozosMod(szamMezo(e.target.value))}/>
        </div>
        <${Jelolo} checked=${rejtett} onChange=${setRejtett}>A Célérték rejtett a játékosok előtt (nem látszik a kártyán és a naplóban)<//>
        <div>
          <p className="cimke" style=${{ margin: 0 }}>${mod === 'egyeni' ? 'Ki dob' : 'Kik dobnak'}</p>
          ${mod === 'csoport' ? html`<div className="gombsor gombsor--szoros">
            ${csoportGomb('Mindenki', elerheto.map((r) => r.id))}
            ${oldalak.map((o) => csoportGomb(o.nev, elerheto.filter((r) => r.oldal === o.id).map((r) => r.id)))}
            ${csoportGomb('Senki', [])}
          </div>` : null}
          <div className="csipek">${elerheto.map((r) => html`<${Jelolo} key=${r.id} checked=${ids.includes(r.id)} onChange=${(b) => jelol(r.id, b)}>${r.nev}<//>`)}</div>
        </div>
      </div>`}

      <p className="kicsi" style=${{ margin: 0 }}>${sorok.map((s) => {
        const r = C.resztvevo(cs, s.r);
        const nz = nezetek[s.r];
        const o = r ? probaSorOssz(s, nz, r) : null;
        return o ? `${r.nev} ${elojel(o.bonusz)}` : '';
      }).filter(Boolean).join(' · ')}</p>
    </div>
  <//>`;
}

// ---------------- A függő próba kártyái ----------------

// Egy még nem dobott sor kártyája: az irányítója (és a DM) dobja.
export function ProbaDobasKartya({ f, sor, cs, nz, vegrehajt, dobasNaplo, nagy, dm }) {
  const r = C.resztvevo(cs, sor.r);
  const ossz = probaSorOssz(sor, nz, r);
  const cel = f.mod !== 'szembe' && f.celertek !== null && f.celertek !== undefined ? f.celertek : undefined;
  const mutatCel = cel !== undefined && (dm || !f.celertek_rejtett);
  const dob = (kockak, kezi) => {
    const ert = P.probaKiertekel(kockak, ossz.bonusz, { celertek: cel, mutatvany_tiltva: f.mod === 'szembe' });
    dobasNaplo({ r, mire: `${r ? r.nev : '?'}: ${sor.proba_nev || P.TUL_NEV[sor.tul]} (${f.cim}${f.mod === 'szembe' ? ', ellenpróba' : ''})`, kockak, osszeallitas: ossz, ert,
      celertek: f.celertek_rejtett ? undefined : cel, tipus: f.mod === 'szembe' ? 'ellen' : 'alap', kezi });
    vegrehajt({ tipus: 'proba_dobas', r: sor.r, proba_id: f.id, kinek: sor.r, osszeg: ert.osszeg, sarkany: kockak[2], tul: ossz.tulajdonsag_ertek, kockak, kezi });
  };
  const masok = f.sorok.filter((s) => s.r !== sor.r);
  return html`<div className="probakartya">
    <div className="probakartya__fej"><span className="probakartya__szoveg">
      <strong className="probakartya__cim">${f.cim}: ${r ? r.nev : '?'} dob</strong>
      <span className="kicsi halvany">${M.PROBA_MOD_NEV[f.mod]} · ${sor.proba_nev || P.TUL_NEV[sor.tul]}${mutatCel ? ` · Célérték ${f.celertek}` : (cel !== undefined ? ' · a Célértéket a DM tudja' : '')}
        ${f.mod === 'szembe' && masok[0] ? ` · ellenfél: ${masok[0].nev}${masok[0].eredmeny ? ' (már dobott)' : ''}` : ''}</span>
    </span></div>
    ${nz || ossz.reszek.length ? html`<div className="osszegsor"><span>3d6 ${ossz.reszek.map((x, i) => html`<span key=${i}> ${elojel(x.ertek)} (${x.eredet})</span>`)}</span><span className="osszegsor__ertek">${elojel(ossz.bonusz)}${mutatCel ? ` vs ${f.celertek}` : ''}</span></div>`
      : html`<p className="halvany kicsi">A résztvevő adatai nem érhetők el: a beírt kockákhoz a bónuszt a DM adja hozzá.</p>`}
    <${Kockadobo} db=${3} kicsi=${!nagy} kockak=${null} felirat=${`${f.cim}: 3d6`} onDobas=${dob}
      eredmeny=${(o) => html`<span className="halvany">${elojel(ossz.bonusz)} → ${o + ossz.bonusz}</span>`}/>
  </div>`;
}

const KIRE_NEV = { sikertelen: 'Akinek nem sikerült', sikeres: 'Akinek sikerült', vesztes: 'A vesztes', nyertes: 'A nyertes', mind: 'Mindenki', _kezi: 'Kijelöltek' };
const KIRE_MODOK = { egyeni: ['sikertelen', 'sikeres', 'mind'], szembe: ['vesztes', 'nyertes', 'mind'], csoport: ['sikertelen', 'sikeres', 'mind', '_kezi'] };
const HATAS_IDOK = ['sajat', 'sajat_kor_vege', 'kor', 'n_kor', 'csata'];

// A DM összesítő kártyája: az állás és a következmény gyorsgombjai. Lezárás előtt a próba a függők közt marad.
export function ProbaAllasKartya({ f, cs, vegrehajt }) {
  const allas = M.probaAllas(f);
  const [kire, setKire] = useState(KIRE_MODOK[f.mod][0]);
  const [feltetel, setFeltetel] = useState('');
  const [fKorok, setFKorok] = useState('');
  const [sebzes, setSebzes] = useState('');
  const [sebzesMod, setSebzesMod] = useState('pancellal');
  const [hCel, setHCel] = useState('vedekezes');
  const [hErtek, setHErtek] = useState('');
  const [hLejar, setHLejar] = useState('sajat_kor_vege');
  const [hKorok, setHKorok] = useState('2');
  const [kezi, setKezi] = useState([]);
  const hatasN = parseInt(String(hErtek).replace('−', '-'), 10);
  const adat = {
    kire: kire === '_kezi' ? kezi : kire,
    feltetel: feltetel ? { kulcs: feltetel, korok: parseInt(fKorok, 10) || 0 } : null,
    hatas: Number.isFinite(hatasN) && hatasN !== 0 ? { cel: hCel, ertek: hatasN, lejar: hLejar, korok: parseInt(hKorok, 10) || 1, nev: f.cim } : null,
    sebzes: parseInt(sebzes, 10) > 0 ? { mennyi: parseInt(sebzes, 10), mod: sebzesMod } : null
  };
  const k = M.probaKovetkezmeny(adat);
  const erintettek = M.probaErintettek(f, adat.kire);
  const lezar = (extra) => vegrehajt({ tipus: 'proba_lezar', r: f.sorok[0].r, proba_id: f.id, ...extra });
  const allasSzoveg = !allas.kesz ? `${f.sorok.filter((s) => s.eredmeny).length}/${f.sorok.length} dobott`
    : f.mod === 'szembe' ? (allas.holtverseny ? 'teljes holtverseny' : `${(C.resztvevo(cs, allas.nyert) || {}).nev} nyert`)
    : allas.dontes ? 'a DM dönt' : `${allas.sikeres.length} sikeres, ${allas.sikertelen.length} sikertelen`;
  const idok = C.HATAS_IDOTARTAMOK.filter((x) => HATAS_IDOK.includes(x.kulcs));
  const lehet = allas.kesz || kire === 'mind' || kire === '_kezi';
  return html`<div className="probakartya probakartya--kiemelt">
    <div className="sorban sorban--szet">
      <strong>${f.cim}</strong>
      <span className="cimkek"><${K.Badge}>${M.PROBA_MOD_NEV[f.mod]}<//><${K.Badge} tone=${allas.kesz ? 'accent' : undefined}>${allasSzoveg}<//></span>
    </div>
    ${f.mod !== 'szembe' && f.celertek !== null && f.celertek !== undefined ? html`<p className="kicsi halvany" style=${{ margin: 0 }}>Célérték ${f.celertek}${f.celertek_rejtett ? ' (rejtett a játékosok előtt)' : ''}</p>` : null}
    <ul className="sorlista">${f.sorok.map((s) => {
      const siker = s.eredmeny && f.mod !== 'szembe' && !allas.dontes && f.celertek !== null && f.celertek !== undefined ? s.eredmeny.osszeg >= f.celertek : null;
      const nyert = f.mod === 'szembe' && allas.kesz && !allas.holtverseny ? allas.nyert === s.r : null;
      return html`<li key=${s.r} className="sorlista__sor">
        <span>${s.nev} <span className="halvany kicsi">${s.proba_nev}${s.mod ? ` (${elojel(s.mod)})` : ''}</span></span>
        <span>${s.eredmeny ? html`<strong>${s.eredmeny.osszeg}</strong>${siker === null ? '' : html` <${K.Badge} tone=${siker ? 'success' : 'warning'}>${siker ? 'siker' : 'kudarc'}<//>`}${nyert === null ? '' : html` <${K.Badge} tone=${nyert ? 'success' : undefined}>${nyert ? 'nyert' : 'alulmaradt'}<//>`}` : html`<span className="halvany kicsi">vár a dobásra</span>`}</span>
      </li>`;
    })}</ul>
    <details className="lenyilo" open=${allas.kesz}>
      <summary>Következmény</summary>
      <div className="verem">
        <${Valaszto} label="Kire hat" value=${kire} onChange=${setKire} opciok=${KIRE_MODOK[f.mod].map((x) => ({ value: x, label: KIRE_NEV[x] }))}/>
        ${kire === '_kezi' ? html`<div className="csipek">${f.sorok.map((s) => html`<${Jelolo} key=${s.r} checked=${kezi.includes(s.r)}
          onChange=${(b) => setKezi(b ? kezi.concat([s.r]) : kezi.filter((x) => x !== s.r))}>${s.nev}<//>`)}</div>` : null}
        ${allas.dontes && (kire === 'sikertelen' || kire === 'sikeres') ? html`<p className="halvany kicsi" style=${{ margin: 0 }}>Célérték nélkül nincs automatikus eredmény: válaszd a Mindenki vagy a Kijelöltek lehetőséget.</p>` : null}
        <div className="sorban">
          <${Valaszto} label="Feltétel" value=${feltetel} onChange=${setFeltetel} ures="nincs" opciok=${C.FELTETELEK.map((x) => ({ value: x.kulcs, label: x.nev }))}/>
          ${feltetel ? html`<${K.TextField} label="Körök" hint="Üresen: amíg le nem veszed" inputMode="numeric" value=${fKorok} onChange=${(e) => setFKorok(egeszMezo(e.target.value))}/>` : null}
        </div>
        <div className="sorban">
          <${K.TextField} label="Sebzés" inputMode="numeric" value=${sebzes} onChange=${(e) => setSebzes(egeszMezo(e.target.value, 3))}/>
          <${Valaszto} label="Páncél" value=${sebzesMod} onChange=${setSebzesMod} opciok=${[{ value: 'pancellal', label: 'Páncéllal' }, { value: 'atuto', label: 'Páncél nélkül (átütő)' }]}/>
        </div>
        <div className="sorban">
          <${Valaszto} label="Hatás" value=${hCel} onChange=${setHCel} opciok=${C.HATAS_CELOK.map((x) => ({ value: x.kulcs, label: x.nev }))}/>
          <${K.TextField} label="Érték" hint="± (üresen nincs hatás)" inputMode="numeric" value=${hErtek} onChange=${(e) => setHErtek(szamMezo(e.target.value))}/>
          <${Valaszto} label="Meddig" value=${hLejar} onChange=${setHLejar} opciok=${idok.map((x) => ({ value: x.kulcs, label: x.nev }))}/>
          ${hLejar === 'n_kor' ? html`<${K.TextField} label="Körök" inputMode="numeric" value=${hKorok} onChange=${(e) => setHKorok(egeszMezo(e.target.value))}/>` : null}
        </div>
        ${k ? html`<p className="kicsi" style=${{ margin: 0 }}>${erintettek.length ? M.probaKovetkezmenySzoveg(cs, f, k) : 'Most senki nem érintett.'}</p>` : null}
      </div>
    </details>
    <div className="gombsor">
      <${Tipp} szoveg=${SG.SUGO.proba_alkalmaz}><${K.Button} variant="primary" disabled=${!k || !lehet || !erintettek.length} onClick=${() => lezar({ kovetkezmeny: adat })}>Alkalmaz és lezár<//><//>
      <${Tipp} szoveg=${SG.SUGO.proba_lezar}><${K.Button} variant="secondary" disabled=${!allas.kesz} onClick=${() => lezar({})}>Lezárás<//><//>
      <${Tipp} szoveg=${SG.SUGO.proba_elvet}><${K.Button} variant="quiet" onClick=${() => lezar({ megsem: true })}>Elvetés<//><//>
    </div>
  </div>`;
}
