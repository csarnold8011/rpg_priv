// A csatagombok súgószövegének tesztje (web/js/jatek/csatasugo.js). Futtatás: node tools/teszt/csatasugo.mjs
import * as SG from '../../web/js/jatek/csatasugo.js';
import * as C from '../../web/js/jatek/csata.js';

let hibak = 0, db = 0;
function ellenoriz(f, l, extra) { db++; console.log((f ? '✓ ' : '✗ ') + l + (f || extra === undefined ? '' : '  ' + JSON.stringify(extra))); if (!f) hibak++; }

ellenoriz(C.CSELEKVESEK.every((a) => SG.cselekvesSugo(a).length > 10), 'minden cselekvésnek van súgószövege');
ellenoriz(/^Fő cselekvés\./.test(SG.cselekvesSugo('vedekezes')) && /\+2 Védekezés/.test(SG.cselekvesSugo('vedekezes')) && /felület alkalmazza/.test(SG.cselekvesSugo('vedekezes')), 'Védekezés: fajta, hatás, gépi jelzés', SG.cselekvesSugo('vedekezes'));
ellenoriz(/^Mellék cselekvés\./.test(SG.cselekvesSugo('celzas')), 'Célzás: mellék cselekvés');
ellenoriz(/Csak jelölés/.test(SG.cselekvesSugo('futas')) && !/Csak jelölés/.test(SG.cselekvesSugo('mozgas')) && !/Csak jelölés/.test(SG.cselekvesSugo('roham')), 'csak a tisztán jelölő cselekvések jelzik, hogy a hatás a mesélésben dől el');
ellenoriz(SG.cselekvesSugo('nincs_ilyen') === '', 'ismeretlen cselekvés: üres');
const t = SG.tamadasSugo({ tamadas: 4, sebzes: '1d6+3', hatotav: '16 yard', atuto: true, megjegyzes: 'Teszt.' });
ellenoriz(/\+4/.test(t) && /1d6\+3/.test(t) && /16 yard/.test(t) && /Átütő/.test(t) && /Teszt\./.test(t), 'támadás súgója: bónusz, sebzés, hatótáv, átütő, megjegyzés', t);
ellenoriz(/−1/.test(SG.tamadasSugo({ tamadas: -1, sebzes: '1d3' })), 'negatív bónusz valódi mínuszjellel');
ellenoriz(C.FELTETELEK.every((f) => SG.feltetelSugo(f.kulcs).length > 5), 'minden feltételnek van súgója (leírás vagy „a DM dönti el”)');
ellenoriz(/Egyedi/.test(SG.feltetelSugo('valami_mas')), 'egyedi feltétel súgója');
const szovegek = [...Object.values(SG.SUGO), ...C.CSELEKVESEK.map((a) => SG.cselekvesSugo(a)), ...C.FELTETELEK.map((f) => SG.feltetelSugo(f.kulcs))];
ellenoriz(!szovegek.some((x) => /[—–]/.test(x)), 'a súgószövegekben nincs gondolatjel');

console.log(hibak ? `\n${hibak} hiba (${db} ellenőrzésből).` : `\nMind a ${db} ellenőrzés sikeres.`);
process.exit(hibak ? 1 : 0);
