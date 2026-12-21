// Kampányépítő (9.3): gyors vázlat mód. A kaland egy képernyőn (név, horog, konfliktus, cél, formátum), alatta a jelenetek
// sorlistája (név, típus, helyszín, NJK-k, rész); a helyszín is egy képernyőn (név, fajta, szülő, koncepció, titok, fájlok).
// Az adat ugyanaz, mint a lépéses („Részletes”) szerkesztőben, csak a nézet egyszerűbb. Terv: claude/konnyitett-epites-terv.md.
import { html, K, useApp, useState, useEffect, useRef, useLekeres, Valaszto, Ikon } from './kozos.js';
import * as E from '../kampany/elem.js';
import * as F from '../kampany/fa.js';
import * as KL from '../kampany/kaland.js';
import * as JL from '../kampany/jelenet.js';
import * as HS from '../kampany/helyszin.js';
import * as KP from '../kampany/kapcsolat.js';
import { ElemMezo, GYORS_NEZET, ujAzon, elemUt } from './epito.js';
import { HelyUtvonal } from './epito_helyszin.js';
import { KepekPanel } from './epito_kepek.js';

const hatokor = (cel, elem) => ({ vilag_id: elem.vilag_id || '', kampany_id: elem.kampany_id || '' });
const kisGomb = (felirat, cim, onClick, disabled) => html`<button type="button" className="kisgomb" aria-label=${cim} title=${cim}
  disabled=${disabled} onClick=${onClick}>${felirat}</button>`;

function JelenetSor({ j, ix, prep, cel, kaland, reszek, helyek, njkk, fokusz, elso, utolso, onEnter, onMozgat }) {
  const a = E.megjelenitett(j, ix);
  const tipusok = JL.tipusokOf(a);
  const [nev, setNev] = useState(E.nev(j, ix));
  const input = useRef(null);
  useEffect(() => { setNev(E.nev(j, ix)); }, [j.id, j.verzio]);
  useEffect(() => { if (fokusz === j.id && input.current) input.current.focus(); }, [fokusz]);
  const elemek = prep.adat.elemek;
  const kapcs = prep.adat.kapcsolatok || [];
  const kotesek = HS.helyszineiOf(j.id, kapcs);
  const szereplok = kapcs.filter((k) => k.aktiv !== false && k.tipus === 'szerepel' && k.hova === j.id);
  const nevek = new Map((njkk || []).map((n) => [n.id, n.nev]));
  const ment = (uj) => prep.elemMent(uj).catch(() => {});
  const nevMent = () => { if (nev.trim() && nev.trim() !== E.nev(j, ix)) ment(E.mezoBeallit(j, 'nev', nev.trim(), ix)); };
  const ujKapcs = (tipus, honnan, hova) => {
    const k = { id: ujAzon('ln'), honnan, hova, tipus, megjegyzes: '', ...hatokor(cel, j) };
    if (cel.szint === 'sablon') { k.vilag_id = ''; k.kampany_id = ''; }
    if (!KP.ellenoriz(k, kapcs).length) prep.kapcsolatMent(k).catch(() => {});
  };
  const tipusValt = (v) => ment(E.mezoBeallit(j, 'tipusok', v ? [v].concat(tipusok.slice(1)) : tipusok.slice(1), ix));
  const helyValt = (v) => {
    if (kotesek[0]) prep.kapcsolatTorol(kotesek[0].id).catch(() => {});
    if (v) ujKapcs('itt_tortenik', j.id, v);
  };
  const szabadNjk = (njkk || []).filter((n) => !szereplok.some((k) => k.honnan === n.id));
  return html`<li className="sorlista__sor" style=${{ display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
    <input ref=${input} className="ka-field__input" style=${{ flex: '2 1 200px' }} value=${nev} aria-label="A jelenet neve" placeholder="Jelenet neve"
      onChange=${(e) => setNev(e.target.value)} onBlur=${nevMent}
      onKeyDown=${(e) => { if (e.key === 'Enter') { e.preventDefault(); nevMent(); onEnter(j); } }}/>
    <${Valaszto} label="" value=${tipusok[0] || ''} onChange=${tipusValt} ures="típus"
      opciok=${Object.entries(JL.JELENET_TIPUSOK).map(([value, t]) => ({ value, label: t.nev }))}/>
    <${Valaszto} label="" value=${kotesek[0] ? kotesek[0].hova : ''} onChange=${helyValt} ures="helyszín"
      opciok=${helyek.map((h) => ({ value: h.id, label: HelyUtvonal(h, ix) }))}/>
    ${reszek.length ? html`<${Valaszto} label="" value=${j.szulo_id || kaland.id} ures=${null}
      onChange=${(v) => ment({ ...j, szulo_id: v, sorrend: F.kovetkezoSorrend(elemek, v) })}
      opciok=${[{ value: kaland.id, label: 'nincs rész' }].concat(reszek.map((r) => ({ value: r.id, label: E.nev(r, ix) })))}/>` : null}
    ${szereplok.map((k) => html`<span key=${k.id} className="csip csip--statikus">${nevek.get(k.honnan) || 'NJK'}
      <button type="button" className="csip__gomb" aria-label="Szereplő törlése" onClick=${() => prep.kapcsolatTorol(k.id).catch(() => {})}>×</button></span>`)}
    ${szabadNjk.length ? html`<${Valaszto} label="" value="" ures="+ NJK" onChange=${(v) => v && ujKapcs('szerepel', v, j.id)}
      opciok=${szabadNjk.map((n) => ({ value: n.id, label: n.nev }))}/>` : null}
    <span className="sorban">
      ${kisGomb('↑', 'Feljebb', () => onMozgat(j, -1), elso)}${kisGomb('↓', 'Lejjebb', () => onMozgat(j, 1), utolso)}
      <a className="szoveggomb" href=${elemUt(cel, j.id)}>Megnyitás</a>
    </span>
  </li>`;
}

function GyorsKaland({ elem, ix, valt, prep, cel }) {
  const { api } = useApp();
  const njkk = useLekeres(async () => (await api.hivas('npc.list', {})).njkk, [], 'njkk');
  const [fokusz, setFokusz] = useState('');
  const [ujNev, setUjNev] = useState('');
  const [ujResz, setUjResz] = useState('');
  const elemek = prep.adat.elemek;
  const a = E.megjelenitett(elem, ix);
  const jelenetek = KL.kalandJelenetei(elem, elemek, ix);
  const reszek = F.gyerekek(elemek, elem.id, ix).filter((x) => x.tipus === 'resz' && x.aktiv !== false);
  const helyek = elemek.filter((x) => x.tipus === 'helyszin' && x.aktiv !== false);
  const formatum = KL.formatumOf(a);
  const kiinduloReszek = formatum && !reszek.length ? KL.FORMATUMOK[formatum].reszek.length : 0;
  const hat = hatokor(cel, elem);

  const ujJelenet = (nev, szuloId, sorrend) => {
    const id = ujAzon('el');
    const e = E.ujElem('jelenet', { ...hat, szulo_id: szuloId, sorrend }, id, nev.trim());
    prep.elemMent(e).then(() => setFokusz(id)).catch(() => {});
  };
  const enter = (j) => {
    const sorrend = (Number(j.sorrend) || 0) + 1;
    ujJelenet('Új jelenet', j.szulo_id || elem.id, sorrend);
  };
  const mozgat = (j, irany) => {
    const testverek = F.gyerekek(elemek, j.szulo_id || elem.id, ix).filter((x) => x.aktiv !== false);
    KL.sorrendCsere(testverek, j.id, irany).forEach((x) => prep.elemMent(x).catch(() => {}));
  };
  const alulrol = () => {
    if (!ujNev.trim()) return;
    const utolso = jelenetek[jelenetek.length - 1];
    const szulo = utolso ? (utolso.szulo_id || elem.id) : (reszek[reszek.length - 1] ? reszek[reszek.length - 1].id : elem.id);
    ujJelenet(ujNev, szulo, F.kovetkezoSorrend(elemek, szulo));
    setUjNev('');
  };
  const reszFelvesz = () => {
    if (!ujResz.trim()) return;
    const e = E.ujElem('resz', { ...hat, szulo_id: elem.id, sorrend: F.kovetkezoSorrend(elemek, elem.id) }, ujAzon('el'), ujResz.trim());
    prep.elemMent(e).catch(() => {});
    setUjResz('');
  };
  const kiindulo = () => KL.formatumReszek(elem, formatum, elemek, () => ujAzon('el')).forEach((r) => prep.elemMent(r).catch(() => {}));

  return html`<div className="verem">
    <${K.Panel} title="A kaland egy képernyőn">
      <div className="verem">
        <${ElemMezo} elem=${elem} ix=${ix} mezo="nev" label="Név" onValt=${valt}/>
        <${ElemMezo} elem=${elem} ix=${ix} mezo="horog" label="Horog" multiline=${true} rows=${2} onValt=${valt}
          hint="Mi viszi a hősöket a kalandba? A @ után helyszín, a ! után NJK kínálkozik."/>
        <${ElemMezo} elem=${elem} ix=${ix} mezo="konfliktus" label="Központi konfliktus" multiline=${true} rows=${3} onValt=${valt}/>
        <${ElemMezo} elem=${elem} ix=${ix} mezo="cel" label="Cél" multiline=${true} rows=${2} onValt=${valt}/>
        <div className="sorban sorban--kozep">
          <${Valaszto} label="Formátum" value=${formatum} ures="nincs"
            onChange=${(v) => valt(E.mezoBeallit(elem, 'formatum', v, ix))}
            opciok=${Object.entries(KL.FORMATUMOK).map(([value, f]) => ({ value, label: f.nev }))}/>
          ${kiinduloReszek ? html`<${K.Button} size="sm" variant="secondary" onClick=${kiindulo}>Kiinduló részek létrehozása (${kiinduloReszek})<//>` : null}
        </div>
      </div>
    <//>
    <${K.Panel} title=${'Jelenetek (' + jelenetek.length + ')'}>
      <div className="verem">
        <p className="halvany kicsi">Enter a névben új sort nyit alatta. A részekre bontás nem kötelező.</p>
        ${jelenetek.length ? html`<ul className="sorlista">${jelenetek.map((j, i) => html`<${JelenetSor} key=${j.id} j=${j} ix=${ix} prep=${prep} cel=${cel} kaland=${elem}
          reszek=${reszek} helyek=${helyek} njkk=${njkk.adat || []} fokusz=${fokusz} elso=${i === 0} utolso=${i === jelenetek.length - 1}
          onEnter=${enter} onMozgat=${mozgat}/>`)}</ul>` : null}
        <div className="sorban sorban--kozep">
          <input className="ka-field__input" style=${{ flex: '1 1 240px' }} value=${ujNev} aria-label="Új jelenet neve" placeholder="Új jelenet neve, Enter"
            onChange=${(e) => setUjNev(e.target.value)} onKeyDown=${(e) => { if (e.key === 'Enter') { e.preventDefault(); alulrol(); } }}/>
          <${K.Button} size="sm" variant="secondary" disabled=${!ujNev.trim()} onClick=${alulrol} icon=${html`<${Ikon} nev="plusz" meret=${18}/>`}>Jelenet<//>
        </div>
        <div className="sorban sorban--kozep">
          <input className="ka-field__input" style=${{ flex: '1 1 240px' }} value=${ujResz} aria-label="Új rész neve" placeholder="Új rész neve (nem kötelező)"
            onChange=${(e) => setUjResz(e.target.value)} onKeyDown=${(e) => { if (e.key === 'Enter') { e.preventDefault(); reszFelvesz(); } }}/>
          <${K.Button} size="sm" variant="quiet" disabled=${!ujResz.trim()} onClick=${reszFelvesz}>Rész<//>
        </div>
      </div>
    <//>
  </div>`;
}

function GyorsHelyszin({ elem, ix, valt, prep, cel }) {
  const a = E.megjelenitett(elem, ix);
  const szuloJeloltek = prep.adat.elemek.filter((x) => x.tipus === 'helyszin' && x.aktiv !== false && x.id !== elem.id
    && E.szulohozIllik(elem, x) && !E.korLenne(elem.id, x.id, ix));
  return html`<div className="verem">
    <${K.Panel} title="A helyszín egy képernyőn">
      <div className="verem">
        <${ElemMezo} elem=${elem} ix=${ix} mezo="nev" label="Név" onValt=${valt}/>
        <div className="sorban">
          <${Valaszto} label="Fajta" value=${HS.fajtaOf(a)} onChange=${(v) => valt(E.mezoBeallit(elem, 'fajta', v, ix))}
            hint=${HS.FAJTAK[HS.fajtaOf(a)].leiras} opciok=${Object.entries(HS.FAJTAK).map(([value, f]) => ({ value, label: f.nev }))}/>
          <${Valaszto} label="Szülő helyszín" value=${elem.szulo_id || ''} ures="nincs (gyökér)"
            onChange=${(v) => valt({ ...elem, szulo_id: v, sorrend: F.kovetkezoSorrend(prep.adat.elemek, v) })}
            opciok=${szuloJeloltek.map((x) => ({ value: x.id, label: HelyUtvonal(x, ix) }))}/>
        </div>
        <${ElemMezo} elem=${elem} ix=${ix} mezo="koncepcio" label="Koncepció" multiline=${true} rows=${3} onValt=${valt}
          hint="Egy mondat arról, mi ez a hely. A @ után helyszín, a ! után NJK kínálkozik."/>
        <${ElemMezo} elem=${elem} ix=${ix} mezo="titkok" label="A DM titka" multiline=${true} rows=${3} onValt=${valt}
          hint="A könyv szerint minden helyszínnek legyen titka."/>
      </div>
    <//>
    <${KepekPanel} elem=${elem} ix=${ix} valt=${valt} prep=${prep} cim="Fájlok (PDF, kép)"/>
  </div>`;
}

GYORS_NEZET.kaland = (p) => html`<${GyorsKaland} key=${p.elem.id} ...${p}/>`;
GYORS_NEZET.helyszin = (p) => html`<${GyorsHelyszin} key=${p.elem.id} ...${p}/>`;
