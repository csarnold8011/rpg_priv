// Az NJK-k vázlatból való létrehozása és kitöltése (9.5, 9.6): közös mentés a kampányépítő vázlatbeillesztőjének
// és az NJK-tár „Vázlat beillesztése” ablakának. A tiszta rész: ../kampany/njk_vazlat.js.
import { html, K, useApp, useState, useMemo, useLekeres, Ikon, Uzenet, Jelolo, Parbeszed, Fragment } from './kozos.js';
import * as V from '../kampany/vazlat.js';
import * as NV from '../kampany/njk_vazlat.js';
import { uresNjk } from '../jatek/njk.js';

const lapokBol = (szabalyok) => (szabalyok && szabalyok.adat && szabalyok.adat.lapok) || {};
export const useLapok = () => lapokBol(useApp().szabalyok);

// A vázlat NJK-sorainak előnézeti terve (új NJK-ként számolva: a nevek feloldása és a figyelmeztetések ettől függetlenek).
export function njkElonezet(njkSorok, lapok) {
  return njkSorok.filter((n) => n.id).map((n) => ({ kulcs: n.kulcs, nev: n.nev, ...NV.njkLapEpit(n.nev, n.adat || {}, lapok, null, true) }))
    .filter((p) => p.valtozott.length || p.figyelmeztetesek.length);
}

// Mentés: az ismeretlen NJK-k létrejönnek (a vázlat adataival), a meglévőknél az üres mezők töltődnek (feluliras: a kitöltöttek is).
// Visszaad: { terkep: { helyőrző azonosító: valódi }, uj, frissitve }
export async function njkMent(api, vegso, lapok, { kampanyId = '', feluliras = false, jelez = () => {} } = {}) {
  const terkep = {};
  let uj = 0;
  let frissitve = 0;
  const sorok = vegso.njkSorok || [];
  for (const n of vegso.njkLetrehozando || []) {
    jelez('NJK létrehozása: ' + n.nev);
    const sor = sorok.find((x) => x.id === n.id);
    const b = sor ? NV.njkLapEpit(n.nev, sor.adat || {}, lapok, null, true) : null;
    const v = await api.hivas('npc.save', b
      ? { uj: true, nev: n.nev, fajta: b.fajta, alap_szorny: b.alap_szorny, fenyegetes: b.fenyegetes, kampanyok: kampanyId ? [kampanyId] : [], adat: b.adat }
      : { uj: true, nev: n.nev, kampanyok: kampanyId ? [kampanyId] : [], adat: uresNjk({ nev: n.nev }).adat });
    terkep[n.id] = v.njk.id;
    uj++;
  }
  for (const n of sorok) {
    if (!n.id || n.id.startsWith(V.NJK_UJ)) continue;
    const lap = NV.vanLap(n.adat);
    if (!lap && !Object.keys(n.kval || {}).length) continue;
    jelez('NJK adatai: ' + n.nev);
    const mai = (await api.hivas('npc.get', { id: n.id })).njk;
    const b = NV.njkLapEpit(n.nev, n.adat || {}, lapok, mai, feluliras);
    if (!b.valtozott.length) continue;
    await api.hivas('npc.save', { id: n.id, verzio: mai.verzio, fajta: b.fajta, alap_szorny: b.alap_szorny, fenyegetes: b.fenyegetes, adat: b.adat });
    frissitve++;
  }
  return { terkep, uj, frissitve };
}

const CIMKE = { egeszseg: 'egészség', vedekezes: 'védekezés', sebesseg: 'sebesség', pancelertek: 'páncélérték', magiapont: 'mágiapont', varazsero: 'varázserő',
  koncepcio: 'koncepció', megjelenes: 'megjelenés', motivacio: 'motiváció', nyilvanos: 'nyilvános', titkok: 'titkok', kapcsolatok: 'kapcsolatok', dm_jegyzet: 'DM-jegyzet' };
const cimke = (k) => CIMKE[k] || k;

export function NjkElonezet({ lista }) {
  if (!lista.length) return null;
  return html`<div>
    <strong className="kicsi">NJK-k</strong>
    <ul className="kicsi">${lista.map((p) => html`<li key=${p.kulcs}><strong>${p.nev}</strong>: ${p.valtozott.map(cimke).join(', ') || 'nincs mit kitölteni'}
      ${p.figyelmeztetesek.map((f, i) => html`<div key=${i} className="halvany">${f}</div>`)}</li>`)}</ul>
  </div>`;
}

const SUGO = `!! NJK: Orwyn atya
koncepció: Öreg pap.     megjelenés: …     motiváció: …     nyilvános: …     titok: …     kapcsolatok: …     dm-jegyzet: …
alap: Farkas             fenyegetés: Csekély               fajta: statblokk | rövid | követő
tulajdonságok: Harc 2, Pontosság 1, Szívósság 3, Erő −1
fókuszok: Lándzsa, Hegymászás (+3)      talentumok: Páncélviselet (haladó), Fegyver és pajzs stílus
egészség: 30    védekezés: 12    sebesség: 10    páncélérték: 2    mágiapont: 15    varázserő: 11
támadás: Lándzsa | Harc | Lándzsa | 1d6+3 | közelharc | átütő      (név | tulajdonság | fókusz | sebzés | hatótáv | átütő)
varázslatok: Szikra, Gyógyítás          képességek: Sötétlátás`;

export function NjkVazlatGomb({ kampanyId = '', onKesz }) {
  const [nyitva, setNyitva] = useState(false);
  return html`<${Fragment}>
    <${K.Button} variant="secondary" onClick=${() => setNyitva(true)} icon=${html`<${Ikon} nev="plusz" meret=${20}/>`}>Vázlat beillesztése<//>
    ${nyitva ? html`<${NjkVazlatParbeszed} kampanyId=${kampanyId} onBezar=${() => setNyitva(false)} onKesz=${onKesz}/>` : null}
  <//>`;
}

function NjkVazlatParbeszed({ kampanyId, onBezar, onKesz }) {
  const { api, uzen } = useApp();
  const lapok = useLapok();
  const [szoveg, setSzoveg] = useState('');
  const [beolvasott, setBeolvasott] = useState(null);
  const [feluliras, setFeluliras] = useState(false);
  const [fut, setFut] = useState('');
  const [hiba, setHiba] = useState('');
  const njkk = useLekeres(async () => (await api.hivas('npc.list', {})).njkk, [], 'njkk');

  // az NJK-tár csak NJK-blokkokat fogad; a nevek a meglévő NJK-khoz párosulnak
  const t = useMemo(() => {
    if (!beolvasott) return null;
    const sorok = beolvasott.njkk.map((n) => {
      const van = (njkk.adat || []).find((x) => V.egyszerusit(x.nev) === V.egyszerusit(n.nev));
      return { kulcs: n.kulcs, nev: n.nev, sor: n.sor, id: van ? van.id : V.NJK_UJ + V.egyszerusit(n.nev), adat: n.adat, kval: V.njkKvalitativ(n.adat), van: !!van };
    });
    const ujak = sorok.filter((s) => !s.van).map((s) => ({ id: s.id, nev: s.nev }));
    return { njkSorok: sorok, njkLetrehozando: ujak };
  }, [beolvasott, njkk.adat]);
  const elonezet = useMemo(() => (t ? njkElonezet(t.njkSorok, lapok) : []), [t, lapok]);

  const beolvas = () => { setHiba(''); setBeolvasott(V.beolvas(szoveg)); };
  const mentes = async () => {
    if (!t || fut) return;
    setHiba('');
    try {
      const v = await njkMent(api, t, lapok, { kampanyId, feluliras, jelez: setFut });
      uzen('NJK-k beillesztve: ' + v.uj + ' új, ' + v.frissitve + ' frissített.');
      if (onKesz) onKesz();
      onBezar();
    } catch (err) {
      setHiba('A beillesztés megszakadt: ' + (err && err.message ? err.message : err) + ' A már mentett NJK-k megmaradtak; a vázlat újra beolvasható.');
      setFut('');
    }
  };
  const hibak = beolvasott ? beolvasott.hibak : [];
  const maskent = beolvasott && (beolvasott.elemek.length || beolvasott.kapcsolatok.length || beolvasott.fajlok.length);
  return html`<${Parbeszed} cim="NJK-k beillesztése vázlatból" onBezar=${onBezar} lab=${beolvasott
    ? html`<${K.Button} variant="quiet" disabled=${!!fut} onClick=${() => setBeolvasott(null)}>Vissza a szöveghez<//>
      <${K.Button} variant="primary" disabled=${!!fut || !t || !t.njkSorok.length} onClick=${mentes}>${fut || ('Mentés: ' + (t ? t.njkSorok.length : 0) + ' NJK')}<//>`
    : html`<${K.Button} variant="quiet" onClick=${onBezar}>Mégse<//>
      <${K.Button} variant="primary" disabled=${!szoveg.trim()} onClick=${beolvas}>Beolvasás és előnézet<//>`}>
    <div className="verem">
      ${!beolvasott ? html`<${Fragment}>
        <pre className="kicsi halvany" style=${{ whiteSpace: 'pre-wrap', margin: 0 }}>${SUGO}</pre>
        <textarea className="ka-field__input" rows="14" value=${szoveg} aria-label="NJK vázlat" onChange=${(e) => setSzoveg(e.target.value)}
          placeholder="!! NJK: Név ..."/>
      <//>` : html`<${Fragment}>
        ${hibak.map((h, i) => html`<${Uzenet} key=${i} tonus="warning">${h.sor}. sor: ${h.szoveg}<//>`)}
        ${maskent ? html`<${Uzenet} tonus="warning">Itt csak a „!! NJK:” blokkok kerülnek be; a kaland, jelenet és helyszín sorokat a kampányépítő „Vázlat beillesztése” gombjával töltsd be.<//>` : null}
        ${t && t.njkSorok.length ? html`<ul className="sorlista">${t.njkSorok.map((s) => html`<li key=${s.kulcs} className="sorlista__sor"><div>
          <span className="sorlista__nev">${s.nev}</span>
          <div className="halvany kicsi">${s.van ? 'meglévő NJK, csak az üres mezők töltődnek' : 'új NJK'}</div></div></li>`)}</ul>` : html`<${Uzenet}>Nincs „!! NJK:” blokk a szövegben.<//>`}
        <${NjkElonezet} lista=${elonezet}/>
        <${Jelolo} checked=${feluliras} onChange=${setFeluliras}>A meglévő NJK-k már kitöltött mezőit és statblokkját is felülírja<//>
      <//>`}
      ${hiba ? html`<${Uzenet}>${hiba}<//>` : null}
    </div>
  <//>`;
}
