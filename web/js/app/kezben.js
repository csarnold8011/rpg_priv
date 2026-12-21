// „Kézben” fiók (8.2): mi van a karakter kezében és mit visel; egy koppintásos csere a karakterlapon és a csatában.
// A szabályok tiszta függvényei: web/js/karakter/kezek.js. A csatában a váltás művelet (csatamuvelet.js, `kez`):
// elővétel Előkészítés (mellék cselekvés), elejtés szabad, páncél csak a DM-nél. Terv: claude/harcrendszer-terv.md.
import { html, K, useState, useMemo, Tipp } from './kozos.js';
import * as KZ from '../karakter/kezek.js';
import { alapId } from '../karakter/jutalmak.js';
import { atallit } from '../karakter/adat.js';
import { index } from '../karakter/szabalyindex.js';
import * as C from '../jatek/csata.js';

// A karakter kezei a csata résztvevőjének alakjában: { fo, mellek, ket, viselt }.
export function karakterKezbol(adat, ix) {
  const k = KZ.kezNorm(adat, ix);
  return { fo: k.fo, mellek: k.mellek, ket: k.ket, viselt: KZ.viseltLista(adat, ix, k) };
}

const tipp = {
  elo: 'Előkészítés: fegyver vagy tárgy elővétele, mellék cselekvés. Közben a kézben lévő eltehető.',
  el: 'Elejtés: szabad cselekvés, bármikor. A tárgy a felszerelésben marad.',
  csere: 'A két kéz tartalma helyet cserél.',
  pancel: 'Páncélt csatában felvenni vagy levenni hosszú percekig tart; csak a DM engedélyével.'
};

// adat: a karakter adata (csatában a résztvevő kezeivel); lap: a számolt lap (a fegyverek nevéhez);
// onValt({ kezben, viselt, pancel, szoveg, fajta }); csata: csatabeli nézet; dm: páncél is váltható;
// tilt: ha nem lehet most váltani, a magyarázat (például „Nem te következel.”), az elejtést nem tiltja.
export function KezbenFiok({ adat, lap, ix, onValt, csata = false, dm = false, tilt = null, cim = 'Kézben' }) {
  const [mind, setMind] = useState(false);
  const kez = useMemo(() => KZ.kezNorm(adat, ix), [adat, ix]);
  const targyak = ((adat.felszereles && adat.felszereles.targyak) || []).filter((t) => t && t.id && (t.db === undefined || t.db > 0));
  const nevOf = (id) => {
    const w = (lap && lap.fegyverek || []).find((x) => x.id === id);
    if (w) return w.nev_hu;
    if (lap && lap.pancel && lap.pancel.id === id) return lap.pancel.nev_hu;
    if (lap && lap.pajzs && lap.pajzs.id === id) return lap.pajzs.nev_hu;
    const t = targyak.find((x) => x.id === id);
    const e = KZ.targyElem(ix, id);
    return (t && t.nev) || (e && (e.nev_hu || e.nev_en)) || String(id).replace(/^sajat:/, '');
  };
  const pancel = KZ.viseltPancel(adat, ix);
  const pancelValthato = !csata || dm;

  const valt = (uj, szoveg, pancelId) => {
    const viselt = KZ.viseltLista(adat, ix, uj, pancelId);
    onValt({ kezben: { fo: uj.fo || null, mellek: uj.mellek || null, ket: !!uj.ket, viselt }, viselt, pancel: pancelId !== undefined, pancelId, szoveg, fajta: KZ.valtasFajta(kez, uj) });
  };
  const kezbe = (id, hely) => {
    const { kezben } = KZ.kezbeVesz(kez, ix, id, hely);
    const fajta = KZ.targyFajta(ix, id);
    const hova = kezben.ket ? ' (két kézben)' : fajta === 'pajzs' ? '' : hely === 'mellek' ? ' a mellékkézbe' : ' a főkézbe';
    valt(kezben, `${nevOf(id)} ${fajta === 'pajzs' ? 'fel' : 'elő'}${hova}`);
  };
  const el = (hely) => {
    const id = hely === 'fo' ? kez.fo : kez.mellek;
    valt(KZ.kezbolEl(kez, hely), `${nevOf(id)} elejtése`);
  };

  // amit kézbe vehet: fegyverek, pajzsok, arkán eszköz elöl; a többi tárgy lenyílóban
  const benneDb = (id) => (kez.ket ? (kez.fo === id ? 1 : 0) : [kez.fo, kez.mellek].filter((x) => x === id).length);
  const szabad = targyak.filter((t) => KZ.targyFajta(ix, t.id) !== 'pancel' && (t.db || 1) > benneDb(t.id));
  const fo = szabad.filter((t) => ['fegyver', 'pajzs', 'arkan'].includes(KZ.targyFajta(ix, t.id)));
  const egyeb = szabad.filter((t) => !fo.includes(t));
  const pancelok = targyak.filter((t) => KZ.targyFajta(ix, t.id) === 'pancel' && alapId(t.id).startsWith('pan_'));

  const helyKartya = (hely) => {
    const id = hely === 'fo' ? kez.fo : kez.mellek;
    return html`<div className="kezhely">
      <span className="kezhely__cimke">${kez.ket ? 'Két kézben' : KZ.KEZ_NEV[hely]}</span>
      <span className="kezhely__nev">${id ? nevOf(id) : html`<span className="halvany">üres</span>`}</span>
      ${id ? html`<${Tipp} szoveg=${csata ? tipp.el : 'Kiveszed a kezéből; a felszerelésben marad.'}><button type="button" className="sorgomb" aria-label=${nevOf(id) + (csata ? ' elejtése' : ' kézből ki')} onClick=${() => el(hely)}>×</button><//>` : null}
    </div>`;
  };
  const gombok = (t) => {
    const f = KZ.targyFajta(ix, t.id);
    const letilt = !!tilt;
    if (KZ.ketKezes(ix, t.id)) return html`<button type="button" className="csip csip--kicsi" disabled=${letilt} onClick=${() => kezbe(t.id, 'fo')}>Két kézbe</button>`;
    if (f === 'pajzs') return html`<button type="button" className="csip csip--kicsi" disabled=${letilt} onClick=${() => kezbe(t.id, 'mellek')}>Pajzs fel</button>`;
    return html`<button type="button" className="csip csip--kicsi" disabled=${letilt} onClick=${() => kezbe(t.id, 'fo')}>Főkézbe</button>
      <button type="button" className="csip csip--kicsi" disabled=${letilt} onClick=${() => kezbe(t.id, 'mellek')}>Mellékbe</button>`;
  };
  const sor = (t) => html`<li key=${t.id} className="sorlista__sor">
    <span>${nevOf(t.id)}${(t.db || 1) > 1 ? html` <span className="halvany kicsi">×${t.db}</span>` : null}</span>
    <span className="sorlista__muvelet">${gombok(t)}</span>
  </li>`;

  return html`<div className="kezben verem">
    ${cim ? html`<strong className="kezben__cim">${cim}</strong>` : null}
    <div className="kezben__helyek">
      ${kez.ket ? helyKartya('fo') : html`${helyKartya('fo')}${helyKartya('mellek')}`}
      ${!kez.ket && kez.fo && kez.mellek && KZ.targyFajta(ix, kez.mellek) !== 'pajzs' ? html`<${Tipp} szoveg=${tipp.csere}>
        <button type="button" className="csip csip--kicsi" disabled=${!!tilt} onClick=${() => valt(KZ.kezCsere(kez, ix), 'kézcsere')}>⇄ Csere</button><//>` : null}
    </div>
    <div className="kezhely kezhely--viselet">
      <span className="kezhely__cimke">Viselet</span>
      <span className="kezhely__nev">${pancel ? nevOf(pancel) : html`<span className="halvany">nincs páncél</span>`}</span>
      ${pancel && pancelValthato ? html`<button type="button" className="sorgomb" aria-label=${nevOf(pancel) + ' levétele'} onClick=${() => valt(kez, `${nevOf(pancel)} le${csata ? ' (DM)' : ''}`, null)}>×</button>` : null}
    </div>
    ${tilt ? html`<p className="sugo kicsi" style=${{ margin: 0 }}>${tilt} Elejteni bármikor lehet.</p>` : null}
    ${fo.length ? html`<ul className="sorlista">${fo.map(sor)}</ul>` : null}
    ${egyeb.length || pancelok.some((t) => t.id !== pancel) ? html`<details className="lenyilo" open=${mind} onToggle=${(e) => setMind(e.target.open)}>
      <summary>Más tárgy kézbe${pancelok.some((t) => t.id !== pancel) ? ', páncél' : ''} (${egyeb.length + pancelok.filter((t) => t.id !== pancel).length})</summary>
      <ul className="sorlista">
        ${egyeb.map(sor)}
        ${pancelok.filter((t) => t.id !== pancel).map((t) => html`<li key=${t.id} className="sorlista__sor">
          <span>${nevOf(t.id)} <span className="halvany kicsi">páncél</span></span>
          <span className="sorlista__muvelet">${pancelValthato
            ? html`<${Tipp} szoveg=${csata ? tipp.pancel : 'Egyszerre egy páncél lehet rajta; a régi lekerül.'}><button type="button" className="csip csip--kicsi" onClick=${() => valt(kez, `${nevOf(t.id)} fel${csata ? ' (DM)' : ''}`, t.id)}>Felvesz</button><//>`
            : html`<span className="halvany kicsi">a DM-mel</span>`}</span>
        </li>`)}
      </ul>
    </details>` : null}
    ${csata ? html`<p className="sugo kicsi" style=${{ margin: 0 }}>Elővétel: mellék cselekvés (Előkészítés). Elejtés: szabad. A váltás a karakterlapon is megmarad.</p>` : null}
  </div>`;
}

// A csata résztvevőjének Kézben fiókja (DM és játékos). allapot: a kampány állapota (a karakter adatáért).
export function CsataKezben({ r, cs, nz, allapot, lapok, vegrehajt, dm = false, nyitva = false }) {
  const kar = r.forras.tipus === 'karakter' ? (allapot.karakterek || []).find((c) => c.id === r.forras.id && c.adat) : null;
  const ix = useMemo(() => index(lapok || {}), [lapok]);
  const adat = useMemo(() => {
    if (!kar) return null;
    const a = atallit(JSON.parse(JSON.stringify(kar.adat)));
    if (r.kezben) C.kezKarakterbe(a, r.kezben);
    return a;
  }, [kar, JSON.stringify(r.kezben || null)]);
  if (!kar || !adat || !lapok) return null;
  const lap = nz && nz.lap;
  const kez = KZ.kezNorm(adat, ix);
  const soron = cs.allapot === 'fut' && cs.soron === r.id;
  const tilt = dm ? null : !soron ? 'Előkészíteni a saját körödben lehet.' : !C.cselekvesEngedett(r, 'mellek') ? 'Ebben a körben a mellék cselekvés elfogyott.' : null;
  const nevek = (lap && lap.kezben && lap.kezben.nevek) || {};
  const osszegzes = KZ.kezSzoveg(kez, (id) => nevek[id] || id);
  return html`<details className="lenyilo" open=${nyitva}>
    <summary>Kézben: ${osszegzes}</summary>
    <${KezbenFiok} adat=${adat} lap=${lap} ix=${ix} csata=${true} dm=${dm} tilt=${tilt} cim=${null}
      onValt=${(m) => vegrehajt({ tipus: 'kez', r: r.id, kezben: m.kezben, elotte: { fo: kez.fo, mellek: kez.mellek, ket: kez.ket }, pancel: m.pancel, szoveg: m.szoveg })}/>
  </details>`;
}
