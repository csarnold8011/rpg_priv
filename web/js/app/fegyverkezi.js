// Egy fegyver (vagy támadás) minden értékének kézi módosítása, a DM-nek. A karakterlap (tartós, a karakteren)
// és a csata (csak arra a csatára, a résztvevőn) is ezt az ablakot használja. Logika: web/js/karakter/fegyver.js.
import { html, K, useState, Parbeszed, Jelolo, Uzenet, elojel } from './kozos.js';
import { KEZI_MEZOK, keziKulonbseg } from '../karakter/fegyver.js';

const ertekSzoveg = (m, v) => {
  if (v === null || v === undefined || v === '') return '–';
  if (m.tipus === 'jelolo') return v ? 'igen' : 'nem';
  if (m.tipus === 'szam') return elojel(Number(v));
  return String(v);
};

// fegyver: a jelenlegi (már módosított) értékek, `eredeti` mezővel, ha van módosítás.
// kezi: a tárolt módosítás (vagy null). onMent(uj módosítás vagy null).
// hatokor: a felirat, hova kerül a módosítás (például „Csak erre a csatára szól.”).
export function FegyverKeziAblak({ fegyver, kezi, hatokor, onMent, onBezar }) {
  const eredeti = fegyver.eredeti || fegyver;
  const kezdo = {};
  KEZI_MEZOK.forEach((m) => {
    const v = fegyver[m.kulcs];
    kezdo[m.kulcs] = m.tipus === 'jelolo' ? !!v : (v === null || v === undefined ? '' : String(v));
  });
  kezdo.megjegyzes = (kezi && kezi.megjegyzes) || '';
  const [u, setU] = useState(kezdo);
  const set = (k, v) => setU({ ...u, [k]: v });
  const uj = keziKulonbseg(eredeti, u);
  const tamadasRossz = u.tamadas !== '' && !Number.isFinite(Number(String(u.tamadas).replace(/[−–]/g, '-')));
  return html`<${Parbeszed} cim=${`${eredeti.nev_hu || fegyver.nev_hu}: módosítás`} onBezar=${onBezar} lab=${html`
    ${kezi ? html`<${K.Button} variant="quiet" onClick=${() => { onMent(null); onBezar(); }}>Visszaállítás<//>` : null}
    <${K.Button} variant="quiet" onClick=${onBezar}>Mégse<//>
    <${K.Button} variant="primary" disabled=${tamadasRossz} onClick=${() => { if (uj || kezi) onMent(uj); onBezar(); }}>Mentés<//>`}>
    <div className="verem">
      <p className="sugo kicsi" style=${{ margin: 0 }}>Minden mező a végső értéket adja meg (a támadás a teljes bónusz, a sebzés a teljes kifejezés, például 1d6+3). A módosított érték nem követi a tulajdonságok későbbi változását. ${hatokor || ''}</p>
      ${KEZI_MEZOK.map((m) => {
        const e = eredeti[m.kulcs];
        const mas = m.tipus === 'jelolo' ? !!e !== !!u[m.kulcs] : String(e === null || e === undefined ? '' : e) !== String(u[m.kulcs]);
        const sugo = mas ? `Eredetileg: ${ertekSzoveg(m, e)}` : undefined;
        if (m.tipus === 'jelolo') return html`<div key=${m.kulcs}><${Jelolo} checked=${!!u[m.kulcs]} onChange=${(x) => set(m.kulcs, x)}>${m.nev}<//>${sugo ? html`<span className="halvany kicsi"> (${sugo})</span>` : null}</div>`;
        return html`<${K.TextField} key=${m.kulcs} label=${m.nev} hint=${sugo} inputMode=${m.tipus === 'szam' ? 'numeric' : undefined}
          value=${u[m.kulcs]} onChange=${(ev) => set(m.kulcs, ev.target.value)}/>`;
      })}
      ${tamadasRossz ? html`<${Uzenet} tonus="warning">A támadás egy egész szám legyen (például 3 vagy -1).<//>` : null}
      <${K.TextField} label="Megjegyzés" hint="Miért (például: csorba penge, megáldott ököl)" value=${u.megjegyzes} onChange=${(ev) => set('megjegyzes', ev.target.value)}/>
    </div>
  <//>`;
}
