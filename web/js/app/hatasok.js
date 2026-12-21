// Hatások és módosítók a csatában (8.3): a résztvevő hatáslistája és szerkesztője, a feltételhez kötött módosító,
// és a támadás körülmény-csipjei. A hatás motorja: web/js/jatek/csata.js (hatasHozzaadas, hatasTorles).
// Szabály: AK 102. (körülmény-módosítók, ±1–3), a DM bármit felülírhat.
import { html, K, useState, Valaszto, Tipp, elojel } from './kozos.js';
import * as C from '../jatek/csata.js';
import * as SG from '../jatek/csatasugo.js';
import { TUL_NEV } from '../jatek/proba.js';
import { kapcsoloSzoveg } from '../karakter/talentum.js';

// Gyakori körülmények a támadódobáshoz (Alapkönyv 102.: „Attack roll modifiers”, ajánlott tartomány −3 és +3).
export const KORULMENYEK = [
  { kulcs: 'nehez_fedezek', nev: 'Nehéz fedezék', ertek: -3, leiras: 'A védekező nehéz fedezékben van (épület, kőfal): −3 a támadásra.' },
  { kulcs: 'konnyu_fedezek', nev: 'Könnyű fedezék', ertek: -2, leiras: 'A védekező könnyű fedezékben van (sövény, erdő): −2 a támadásra.' },
  { kulcs: 'gyenge_feny', nev: 'Gyenge fény, köd', ertek: -1, leiras: 'Eső, köd, füst vagy gyenge fény: −1 a támadásra.' },
  { kulcs: 'ejszaka', nev: 'Éjszaka', ertek: -2, leiras: 'Éjszakai harc: −2 a támadásra.' },
  { kulcs: 'magaslat', nev: 'Magaslat', ertek: 1, leiras: 'A támadó magasabban áll: +1 a támadásra.' },
  { kulcs: 'tulero2', nev: 'Túlerő 2:1', ertek: 1, leiras: 'A közelharci támadó és társai 2:1 arányban túlerőben vannak: +1.' },
  { kulcs: 'tulero3', nev: 'Túlerő 3:1', ertek: 2, leiras: 'A közelharci támadó és társai 3:1 arányban túlerőben vannak: +2.' },
  { kulcs: 'varatlan', nev: 'Váratlan', ertek: 3, leiras: 'A védekező nem tud a támadásról: +3 a támadásra.' }
];
export const korulmenyModositok = (kulcsok) => KORULMENYEK.filter((k) => (kulcsok || []).includes(k.kulcs)).map((k) => ({ ertek: k.ertek, eredet: k.nev }));

// A hatás egy soros leírása (csip, napló, súgó).
export function hatasSzoveg(h) {
  const cel = C.hatasCelAdat(h.cel);
  const tul = h.tul ? ` (${TUL_NEV[h.tul] || h.tul})` : '';
  const id = C.HATAS_IDOTARTAMOK.find((x) => x.kulcs === h.lejar);
  const mikor = h.lejar === 'n_kor' && h.lejar_kor ? `${h.lejar_kor}. kör elejéig` : id ? id.nev.toLowerCase() : '';
  return `${h.nev}: ${elojel(h.ertek)} ${cel ? cel.nev : h.cel}${tul}${mikor ? ', ' + mikor : ''}${h.forras ? ' · ' + h.forras : ''}`;
}

// 8.4: a talentumok és specializációk aktiválható állapotai (Berszerker düh, Kétfegyveres stílus, Egyfegyveres stílus,
// Orgyilkos jel és a többi): kapcsolók a résztvevőn. A hatásuk a 8.3 hatásmotorban él, a csata végéig tart.
export function Kapcsolok({ r, nz, lep }) {
  const lista = (nz && nz.kapcsolok) || [];
  if (!lista.length) return null;
  const valt = (k, be) => lep(`${r.nev}: ${k.nev_hu} ${be ? 'be' : 'ki'}`, (x) => C.kapcsoloValtas(x, r.id, k, be, { kizarok: lista }));
  return html`<div>
    <p className="cimke" style=${{ margin: 0 }}>Aktiválás (talentumok, képességek)</p>
    <div className="csipek">${lista.map((k) => {
      const be = C.kapcsoloBe(r, k.id);
      return html`<${Tipp} key=${k.id} cim=${k.nev_hu} szoveg=${(k.leiras ? k.leiras + ' ' : '') + kapcsoloSzoveg(k) + '. ' + k.forras_nev + '. Koppintásra be- és kikapcsol.'}>
        <button type="button" className="csip" aria-pressed=${be} onClick=${() => valt(k, !be)}>${k.nev_hu}</button><//>`;
    })}</div>
  </div>`;
}

const szamMezo = (v) => String(v).replace('−', '-').replace(/[^0-9-]/g, '').slice(0, 3);

export function Hatasok({ r, lep }) {
  const [nev, setNev] = useState('');
  const [cel, setCel] = useState('vedekezes');
  const [ertek, setErtek] = useState('1');
  const [lejar, setLejar] = useState('sajat_kor_vege');
  const [korok, setKorok] = useState('2');
  const [tul, setTul] = useState('');
  const [forras, setForras] = useState('');
  const n = parseInt(ertek, 10);
  const idok = C.HATAS_IDOTARTAMOK.filter((x) => x.kulcs !== 'kovetkezo_proba' || cel === 'proba');
  const lejarOk = idok.some((x) => x.kulcs === lejar) ? lejar : 'sajat_kor_vege';
  const hozzaad = () => {
    const adat = { nev: nev.trim(), cel, ertek: n, lejar: lejarOk, korok: parseInt(korok, 10) || 1, forras, tul: cel === 'proba' ? tul : '' };
    lep(`${r.nev}: ${adat.nev || (C.hatasCelAdat(cel) || {}).nev} ${elojel(n)}`, (x) => C.hatasHozzaadas(x, r.id, adat));
    setNev(''); setForras('');
  };
  return html`<div>
    <p className="cimke" style=${{ margin: 0 }}>Hatások, módosítók</p>
    <div className="csipek">${r.hatasok.map((h) => html`<${Tipp} key=${h.id} cim=${h.nev} szoveg=${hatasSzoveg(h) + '. A × leveszi.'}><span className="csip">${h.nev} ${elojel(h.ertek)}
      <button type="button" className="csip__gomb" aria-label=${h.nev + ' levétele'} onClick=${() => lep(`${r.nev}: ${h.nev} lekerült`, (x) => C.hatasTorles(x, r.id, h.id))}>×</button></span><//>`)}
      ${!r.hatasok.length ? html`<span className="halvany kicsi">Nincs.</span>` : null}</div>
    <div className="sorban">
      <${K.TextField} label="Neve" hint="Üresen a cél neve" value=${nev} onChange=${(e) => setNev(e.target.value.slice(0, 60))}/>
      <${Valaszto} label="Mire hat" value=${cel} onChange=${setCel} opciok=${C.HATAS_CELOK.map((c) => ({ value: c.kulcs, label: c.nev }))}/>
      ${cel === 'proba' ? html`<${Valaszto} label="Tulajdonság" value=${tul} onChange=${setTul} ures="mind"
        opciok=${Object.keys(TUL_NEV).map((k) => ({ value: k, label: TUL_NEV[k] }))}/>` : null}
      <${K.TextField} label="Érték" hint="±" inputMode="numeric" value=${ertek} onChange=${(e) => setErtek(szamMezo(e.target.value))}/>
    </div>
    <div className="sorban">
      <${Valaszto} label="Meddig" value=${lejarOk} onChange=${setLejar} opciok=${idok.map((x) => ({ value: x.kulcs, label: x.nev }))}/>
      ${lejarOk === 'n_kor' ? html`<${K.TextField} label="Körök" inputMode="numeric" value=${korok} onChange=${(e) => setKorok(e.target.value.replace(/[^0-9]/g, '').slice(0, 2))}/>` : null}
      <${K.TextField} label="Forrás" hint="Mi okozza" value=${forras} onChange=${(e) => setForras(e.target.value.slice(0, 60))}/>
      <${Tipp} szoveg=${SG.hatasHozzaadSugo(cel, lejarOk)}><${K.Button} disabled=${!Number.isFinite(n) || n === 0} onClick=${hozzaad}>Hozzáadás<//><//>
    </div>
  </div>`;
}

// A feltétel felvételekor megadható, opcionális módosító (például Kábult: −2 Védekezés). Üres érték: nincs.
export function FeltetelModosito({ modosito, onChange }) {
  const m = modosito || { cel: 'vedekezes', ertek: '' };
  return html`<${Valaszto} label="Módosító célja" value=${m.cel} onChange=${(c) => onChange({ ...m, cel: c })} opciok=${C.HATAS_CELOK.filter((c) => c.kulcs !== 'mp_koltseg').map((c) => ({ value: c.kulcs, label: c.nev }))}/>
    <${K.TextField} label="Módosító" hint="Üresen nincs" inputMode="numeric" value=${m.ertek} onChange=${(e) => onChange({ ...m, ertek: szamMezo(e.target.value) })}/>`;
}
export const feltetelModositoAdat = (m) => {
  const n = m ? parseInt(m.ertek, 10) : 0;
  return Number.isFinite(n) && n !== 0 ? [{ cel: m.cel, ertek: n }] : undefined;
};
