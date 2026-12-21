// Kampányépítő (9.1): vázlat beillesztése. A DM (vagy Claude a projektben) megírja a vázlatot egyszerű szövegként, az app
// beolvassa, előnézetben megmutatja, mi lesz új és mi párosul a meglévő elemekkel, és csak elfogadás után ment. A PDF-ek és
// képek a `fájl:` sorok neve szerint párosulnak a feltöltött fájlokkal. Tiszta rész: web/js/kampany/vazlat.js.
import { html, K, useApp, useState, useMemo, useRef, useLekeres, Ikon, Uzenet, Valaszto, Jelolo, Parbeszed, Fragment } from './kozos.js';
import * as E from '../kampany/elem.js';
import * as V from '../kampany/vazlat.js';
import { ujAzon } from './epito.js';
import { feltoltFajl, fajlMegfelel } from './epito_kepek.js';
import { uresNjk } from '../jatek/njk.js';

const TIPUS_NEV = { kaland: 'Kaland', resz: 'Rész', jelenet: 'Jelenet', helyszin: 'Helyszín' };
const BEHUZAS = { kaland: 0, resz: 1, jelenet: 2, helyszin: 0 };
const DONTES_NEV = { meglevo: 'Meglévő kiegészítése', uj: 'Új elem', kihagy: 'Kihagyás' };

const SUGO = `# Kaland: Név            ## Rész: Név            ### Jelenet: Név [típus] @Helyszín !NJK
@@ Helyszín: Név (fajta) < Szülő helyszín          !! NJK: Név
> felolvasandó szöveg          titok: a DM titka          horog: …   konfliktus: …   cél: …   formátum: három
kapcsolat: Név -> Név: tagja          fájl: dokumentum.pdf [kiosztható, térkép, 12. oldal]
NJK blokk: szerep, jegyzet (a kalandban), koncepció, megjelenés, motiváció, nyilvános, titkok, kapcsolatok, dm_jegyzet (az NJK lapjára).
Az érték folytatása behúzott sor; a // kezdetű sor megjegyzés. Az ismeretlen NJK létrejön.`;

export function VazlatGomb({ prep, cel, felirat = 'Vázlat beillesztése' }) {
  const [nyitva, setNyitva] = useState(false);
  return html`<${Fragment}>
    <${K.Button} variant="secondary" onClick=${() => setNyitva(true)} icon=${html`<${Ikon} nev="plusz" meret=${20}/>`}>${felirat}<//>
    ${nyitva ? html`<${VazlatParbeszed} prep=${prep} cel=${cel} onBezar=${() => setNyitva(false)}/>` : null}
  <//>`;
}

function VazlatParbeszed({ prep, cel, onBezar }) {
  const { api, uzen } = useApp();
  const [szoveg, setSzoveg] = useState('');
  const [fajlok, setFajlok] = useState([]);
  const [beolvasott, setBeolvasott] = useState(null);
  const [dontesek, setDontesek] = useState({});
  const [feluliras, setFeluliras] = useState(false);
  const [letrehoz, setLetrehoz] = useState(true);
  const [fut, setFut] = useState('');
  const [hiba, setHiba] = useState('');
  const input = useRef(null);
  const njkk = useLekeres(async () => (await api.hivas('npc.list', {})).njkk, [], 'njkk');

  const t = useMemo(() => {
    if (!beolvasott || !prep.adat) return null;
    return V.terv(beolvasott, {
      elemek: prep.adat.elemek, njkk: (njkk.adat || []).map((n) => ({ id: n.id, nev: n.nev })), kapcsolatok: prep.adat.kapcsolatok || [],
      cel: { vilag_id: cel.vilag_id || '', kampany_id: cel.kampany_id || '' }, ujId: ujAzon
    }, dontesek, { feluliras, letrehoz });
  }, [beolvasott, dontesek, feluliras, letrehoz, njkk.adat, prep.adat]);
  const parok = useMemo(() => (t ? V.fajlParosit(t.fajlok, fajlok) : null), [t, fajlok]);

  const beolvasGomb = () => {
    setHiba('');
    const b = V.beolvas(szoveg);
    if (!b.elemek.length && !b.kapcsolatok.length) { setHiba('Nem találtam elemet. Kezdd egy „# Kaland: …” vagy „@@ Helyszín: …” sorral.'); return; }
    setDontesek({});
    setBeolvasott(b);
  };

  const fajlValaszt = (e) => {
    const l = Array.from(e.target.files || []);
    e.target.value = '';
    const rossz = l.filter((f) => !fajlMegfelel(f));
    if (rossz.length) setHiba('Csak kép és PDF tölthető fel: ' + rossz.map((f) => f.name).join(', '));
    setFajlok((regi) => regi.concat(l.filter(fajlMegfelel).filter((f) => !regi.some((x) => x.name === f.name && x.size === f.size))));
  };

  const mentes = async () => {
    if (!t || fut) return;
    const vegso = t; // az előnézet pillanatnyi terve: a mentés közben a lista frissülése ne változtassa meg
    const feltoltendo = V.fajlParosit(vegso.fajlok, fajlok).parok;
    setHiba('');
    const mentett = new Map();
    try {
      // az ismeretlen NJK-k üresen létrejönnek az NJK-tárban (a kampányhoz rendelve), utána cserélődnek a helyőrző azonosítók
      const terkep = {};
      for (const n of vegso.njkLetrehozando) {
        setFut('NJK létrehozása: ' + n.nev);
        const v = await api.hivas('npc.save', { uj: true, nev: n.nev, kampanyok: cel.kampany_id ? [cel.kampany_id] : [], adat: uresNjk({ nev: n.nev }).adat });
        terkep[n.id] = v.njk.id;
      }
      // az NJK kvalitatív blokkja: a meglévő NJK-nál csak az üres mezők töltődnek (a felülírás jelölőnégyzettel kérhető)
      let njkFrissitve = 0;
      for (const n of vegso.njkSorok) {
        if (!n.id || !Object.keys(n.kval || {}).length) continue;
        const id = terkep[n.id] || n.id;
        setFut('NJK adatai: ' + n.nev);
        const mai = (await api.hivas('npc.get', { id })).njk;
        const adat = JSON.parse(JSON.stringify(mai.adat || {}));
        const e = V.njkSzerepEgyesites(adat.szerep, n.kval, feluliras);
        if (!e.valtozott.length) continue;
        adat.szerep = e.szerep;
        await api.hivas('npc.save', { id, verzio: mai.verzio, adat });
        njkFrissitve++;
      }
      if (vegso.njkLetrehozando.length) njkk.ujra();
      const kesz = V.njkAzonositoCsere(vegso, terkep);
      setFut('Az elemek mentése…');
      for (const e of kesz.mentendo) {
        const v = await prep.elemMent(e);
        mentett.set(e.id, v || e);
      }
      setFut('A kapcsolatok mentése…');
      for (const k of kesz.kapcsolatok) {
        const { sor, ...kapcs } = k; // eslint-disable-line no-unused-vars
        await prep.kapcsolatMent(kapcs);
      }
      let feltoltve = 0;
      for (const p of feltoltendo) {
        setFut('Fájl feltöltése: ' + p.feltoltott.name);
        const f = await feltoltFajl(api, p.feltoltott);
        const gazda = mentett.get(p.fajl.gazdaId) || prep.elem(p.fajl.gazdaId);
        if (!gazda) continue;
        const bejegyzes = V.kepBejegyzes(p.fajl, f, f.pdf, { szel: f.szel, mag: f.mag });
        const mai = E.mezoErtek(gazda, 'kepek', prep.ix).ertek || [];
        if (mai.some((x) => x.cim === bejegyzes.cim)) continue; // újrabeolvasásnál nem kerül be kétszer
        const uj = E.mezoBeallit(gazda, 'kepek', mai.concat([bejegyzes]), prep.ix);
        mentett.set(gazda.id, (await prep.elemMent(uj)) || uj);
        feltoltve++;
      }
      uzen('Beillesztve: ' + vegso.osszegzes.uj + ' új elem, ' + vegso.osszegzes.frissul + ' frissített, ' + vegso.kapcsolatok.length + ' kapcsolat'
        + (vegso.njkLetrehozando.length ? ', ' + vegso.njkLetrehozando.length + ' új NJK' : '') + (njkFrissitve ? ', ' + njkFrissitve + ' NJK adatai' : '')
        + (feltoltve ? ', ' + feltoltve + ' fájl.' : '.'));
      onBezar();
    } catch (err) {
      // a háttér hibaüzenetét az elemMent és a kapcsolatMent már megjelenítette; a már mentett elemek megmaradnak
      setHiba('A beillesztés megszakadt: ' + (err && err.message ? err.message : err) + ' A már mentett elemek megmaradtak; a vázlat újra beolvasható, a meglévőkhöz párosul.');
      setFut('');
    }
  };

  const lab = beolvasott
    ? html`<${K.Button} variant="quiet" disabled=${!!fut} onClick=${() => setBeolvasott(null)}>Vissza a szöveghez<//>
      <${K.Button} variant="primary" disabled=${!!fut || !t || (!t.mentendo.length && !t.kapcsolatok.length)} onClick=${mentes}>${fut || (t ? 'Mentés: ' + t.mentendo.length + ' elem, ' + t.kapcsolatok.length + ' kapcsolat' : 'Mentés')}<//>`
    : html`<${K.Button} variant="quiet" onClick=${onBezar}>Mégse<//>
      <${K.Button} variant="primary" disabled=${!szoveg.trim()} onClick=${beolvasGomb}>Beolvasás és előnézet<//>`;

  return html`<${Parbeszed} cim="Vázlat beillesztése" onBezar=${fut ? () => {} : onBezar} lab=${lab}>
    <div className="verem">
      ${!beolvasott ? html`<${Fragment}>
        <p className="szoveg">Illeszd be a vázlatot (Claude a projektben elkészíti, vagy te írod). Semmi nem mentődik, amíg az előnézetet el nem fogadod.</p>
        <${K.TextField} label="Vázlat" multiline=${true} rows=${14} value=${szoveg} onChange=${(e) => setSzoveg(e.target.value)}
          placeholder=${'# Kaland: …\\n## Rész: …\\n### Jelenet: … [szerepjáték] @Helyszín !NJK'}/>
        <details><summary className="kicsi">A vázlatnyelv röviden</summary><pre className="kicsi kod">${SUGO}</pre></details>
        <div className="sorban sorban--kozep">
          <input ref=${input} type="file" multiple accept="image/*,application/pdf,.pdf" hidden onChange=${fajlValaszt}/>
          <${K.Button} size="sm" variant="secondary" onClick=${() => input.current && input.current.click()}>Fájlok hozzáadása (PDF, kép)<//>
          <span className="halvany kicsi">${fajlok.length ? fajlok.length + ' fájl: ' + fajlok.map((f) => f.name).join(', ') : 'A `fájl:` sorokhoz tartozó PDF-ek és képek.'}</span>
        </div>
      <//>` : html`<${Fragment}>
        ${t ? html`<${Fragment}>
          <p className="szoveg"><strong>${t.osszegzes.uj}</strong> új, <strong>${t.osszegzes.frissul}</strong> frissülő, ${t.osszegzes.valtozatlan} változatlan elem
            és ${t.kapcsolatok.length} új kapcsolat${t.osszegzes.kihagy ? ', ' + t.osszegzes.kihagy + ' kihagyva' : ''}.</p>
          ${t.hibak.length ? html`<${Uzenet}>${t.hibak.map((h) => html`<div key=${h.sor + h.szoveg}>${h.sor}. sor: ${h.szoveg}</div>`)}<//>` : null}
          ${t.figyelmeztetesek.length ? html`<${Uzenet} tonus="warning">${t.figyelmeztetesek.map((h) => html`<div key=${h.sor + h.szoveg}>${h.sor}. sor: ${h.szoveg}</div>`)}<//>` : null}
          <ul className="sorlista">${t.sorok.map((s) => html`<li key=${s.kulcs} className="sorlista__sor" style=${{ paddingLeft: (BEHUZAS[s.tipus] || 0) * 18 + 'px' }}>
            <div>
              <span className="sorlista__nev">${s.nev}</span> <span className="halvany kicsi">${TIPUS_NEV[s.tipus]}</span>
              <div className="halvany kicsi">${s.hiba ? 'Hiba: ' + s.hiba
                : s.dontes === 'kihagy' ? 'kimarad'
                : s.auto ? 'új, üres helyszín (a vázlatban még nem szerepelt)' : s.dontes === 'uj' ? 'új elem' + (s.van_meglevo ? ' (van már ilyen nevű, ez másik lesz)' : '')
                : s.valtozas.length ? 'meglévő, kitöltődik: ' + s.valtozas.join(', ') : 'meglévő, nincs mit kitölteni'}${s.tobb ? ' · több azonos nevű van, az első párosul' : ''}</div>
            </div>
            ${s.auto ? html`<span className="halvany kicsi">vázlat</span>` : html`<${Valaszto} label="" value=${s.dontes} onChange=${(v) => setDontesek((d) => ({ ...d, [s.kulcs]: v }))}
              opciok=${(s.van_meglevo ? ['meglevo', 'uj', 'kihagy'] : ['uj', 'kihagy']).map((value) => ({ value, label: DONTES_NEV[value] }))}/>`}
          </li>`)}</ul>
          ${t.njkLetrehozando.length ? html`<p className="kicsi">Új NJK az NJK-tárban (a vázlatban megadott kvalitatív mezőkkel, a többi ott töltendő ki): ${t.njkLetrehozando.map((n) => n.nev).join(', ')}.</p>` : null}
          ${t.njkSorok.some((n) => n.id && Object.keys(n.kval || {}).length) ? html`<p className="kicsi">NJK-adatok a vázlatból: ${t.njkSorok.filter((n) => n.id && Object.keys(n.kval || {}).length).map((n) => n.nev + ' (' + Object.keys(n.kval).join(', ') + ')').join('; ')}.</p>` : null}
          <${Jelolo} checked=${letrehoz} onChange=${setLetrehoz}>Az ismeretlen @helyszínek és !NJK-k létrehozása (vázlatként, üresen)<//>
          ${t.sorok.some((s) => s.van_meglevo) ? html`<${Jelolo} checked=${feluliras} onChange=${setFeluliras}>A meglévő elemek már kitöltött mezőit is felülírja<//>` : null}
          ${t.fajlok.length ? html`<div>
            <strong className="kicsi">Fájlok</strong>
            <ul className="kicsi">
              ${parok.parok.map((p) => html`<li key=${p.fajl.sor}>${p.fajl.nev} ✓ (${p.feltoltott.name})</li>`)}
              ${parok.hianyzo.map((f) => html`<li key=${f.sor} className="halvany">${f.nev}: nincs hozzá feltöltött fájl, kimarad</li>`)}
              ${parok.felesleges.map((f) => html`<li key=${f.name} className="halvany">${f.name}: nincs rá hivatkozó fájl sor, nem kerül be</li>`)}
            </ul>
            ${t.fajlok.some((f) => f.jelolok.kioszthato && /\.pdf$/i.test(f.nev)) ? html`<p className="halvany kicsi">A PDF nem osztható ki a játékosoknak, ezért a „kiosztható” jelölő csak a képeken hat.</p>` : null}
          </div>` : null}
        <//>` : html`<p className="halvany">Betöltés…</p>`}
      <//>`}
      ${hiba ? html`<${Uzenet}>${hiba}<//>` : null}
    </div>
  <//>`;
}
