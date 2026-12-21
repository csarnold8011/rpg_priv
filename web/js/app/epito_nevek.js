// Kampányépítő (9.2): névkiegészítés a szöveges mezőkben. A „@” után a helyszínek, a „!” után az NJK-k nevei kínálkoznak;
// a választás a nevet írja a szövegbe, és a szerkesztett elemhez kapcsolatot ad (helyszíne: itt_tortenik, szereplő:
// szerepel). Ismeretlen névre vázlat állapotú üres helyszín (vagy üres NJK az NJK-tárban) jön létre. A névkeresés és a
// javaslatok tiszta függvényei: web/js/kampany/vazlat.js (tokenKeres, javaslatok), ugyanaz, mint a vázlat beillesztésnél.
import { html, useApp, useState, useLekeres } from './kozos.js';
import * as E from '../kampany/elem.js';
import * as KP from '../kampany/kapcsolat.js';
import * as V from '../kampany/vazlat.js';
import { ujAzon } from './epito.js';

// Azokon az elemtípusokon él, amelyeknek van helyszínük vagy szereplőik.
export const KIEGESZITHETO = ['kaland', 'resz', 'jelenet', 'helyszin'];

// children: a szövegmező (TextField). ertek: a mező mostani szövege, onSzoveg(uj): a szöveg átírása. pk: { prep, cel }.
export function NevKiegeszites({ elem, ertek, onSzoveg, pk, children }) {
  const { api, uzen } = useApp();
  const { prep, cel } = pk;
  const njkk = useLekeres(async () => (await api.hivas('npc.list', {})).njkk, [], 'njkk');
  const [tok, setTok] = useState(null);
  const [fut, setFut] = useState(false);

  const frissit = (e) => {
    const t = e.target;
    if (!t || t.tagName !== 'TEXTAREA') return;
    setTok(V.tokenKeres(t.value, t.selectionStart));
  };
  const jav = tok && prep.adat ? V.javaslatok(tok.jel, tok.szuro, { elemek: prep.adat.elemek, njkk: njkk.adat || [] }) : null;
  const ujLehet = !!tok && !!tok.szuro.trim() && jav && !jav.pontos;

  const kapcsol = (jel, masikId) => {
    if (jel === '@' && elem.tipus === 'helyszin') return; // a helyszínnek nincs „helyszíne”, csak a név kerül a szövegbe
    const k = jel === '@' ? { honnan: elem.id, hova: masikId, tipus: 'itt_tortenik' } : { honnan: masikId, hova: elem.id, tipus: 'szerepel' };
    const teljes = { id: ujAzon('ln'), ...k, megjegyzes: '', vilag_id: cel.szint === 'vilag' ? cel.vilag_id : '', kampany_id: cel.szint === 'kampany' ? cel.kampany_id : '' };
    if (KP.ellenoriz(teljes, prep.adat.kapcsolatok || []).length) return; // már megvan
    prep.kapcsolatMent(teljes).catch(() => {});
  };
  const beir = (nev) => {
    const veg = tok.kezdet + 1 + tok.szuro.length;
    onSzoveg(ertek.slice(0, tok.kezdet) + nev + ertek.slice(veg));
    setTok(null);
  };
  const valaszt = (j) => { const jel = tok.jel; beir(j.nev); kapcsol(jel, j.id); };
  const ujat = async () => {
    const jel = tok.jel;
    const nev = tok.szuro.trim();
    setFut(true);
    try {
      let id;
      if (jel === '@') {
        id = ujAzon('el');
        const e = E.ujElem('helyszin', { vilag_id: cel.szint === 'vilag' ? cel.vilag_id : '', kampany_id: cel.szint === 'kampany' ? cel.kampany_id : '', szulo_id: '', sorrend: 0 }, id, nev);
        e.adat.fajta = 'hely';
        await prep.elemMent(e);
        uzen('Új helyszín vázlat: ' + nev + '.');
      } else {
        const v = await api.hivas('npc.save', { uj: true, nev, kampanyok: cel.szint === 'kampany' ? [cel.kampany_id] : [] });
        id = v.njk.id;
        njkk.ujra();
        uzen('Új, üres NJK az NJK-tárban: ' + nev + '. Ott tölthető ki.');
      }
      beir(nev);
      kapcsol(jel, id);
    } catch (err) {
      uzen('A létrehozás nem sikerült: ' + (err && err.message ? err.message : err), 'danger');
    } finally { setFut(false); }
  };

  const gomb = (felirat, onClick, kulcs) => html`<li key=${kulcs} className="sorlista__sor">
    <button type="button" className="szoveggomb" disabled=${fut} onMouseDown=${(e) => e.preventDefault()} onClick=${onClick}>${felirat}</button></li>`;
  return html`<div onKeyUp=${frissit} onClick=${frissit} onKeyDown=${(e) => { if (e.key === 'Escape' && tok) { setTok(null); e.stopPropagation(); } }}>
    ${children}
    ${jav && (jav.lista.length || ujLehet) ? html`<ul className="sorlista nevkieg" role="listbox" aria-label=${tok.jel === '@' ? 'Helyszínek' : 'NJK-k'}>
      ${jav.lista.map((j) => gomb(j.nev, () => valaszt(j), j.id))}
      ${ujLehet ? gomb('+ Új ' + (tok.jel === '@' ? 'helyszín' : 'NJK') + ': ' + tok.szuro.trim(), ujat, 'uj') : null}
    </ul>` : null}
  </div>`;
}
