// A mentési sor tesztje: időkorlát, újraküldés, azonosító. Futtatás: node tools/teszt/szinkron.mjs
const tar = {};
globalThis.localStorage = { getItem: (k) => tar[k] ?? null, setItem: (k, v) => { tar[k] = String(v); }, removeItem: (k) => { delete tar[k]; } };
globalThis.window = { addEventListener() {} };
globalThis.document = { addEventListener() {}, hidden: false };
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true }, configurable: true });
const valodi = globalThis.setTimeout;
globalThis.setTimeout = (fn, ms) => valodi(fn, Math.ceil((ms || 0) / 1000)); // ezerszeres gyorsítás

const { Api } = await import('../../web/js/api.js');
const { AppsScriptSync } = await import('../../web/js/sync.js');

let hibak = 0;
const ellenoriz = (f, l) => { console.log((f ? '✓ ' : '✗ ') + l); if (!f) hibak++; };

const kerelmek = [];
const forgatokonyv = ['log', 'html', 'foglalt', 'folyamatban', 'ok', 'ok'];
globalThis.fetch = (url, o) => {
  kerelmek.push(JSON.parse(o.body));
  const mi = forgatokonyv.shift();
  if (mi === 'log') return new Promise((_, el) => o.signal.addEventListener('abort', () => el(new Error('abort'))));
  if (mi === 'html') return Promise.resolve({ json: () => Promise.reject(new SyntaxError('<html>')) });
  return Promise.resolve({ json: () => Promise.resolve(mi === 'ok' ? { ok: true } : { ok: false, hiba: mi }) });
};

const sync = new AppsScriptSync(new Api('https://pelda.invalid/exec'));
const okok = [];
sync.subscribe((e) => { if (e.statusz && e.statusz.akadas) okok.push(e.statusz.akadas.ok); });
await Promise.all([sync.push({ action: 'roll.log', adat: { id: 'a' } }), sync.push({ action: 'roll.log', adat: { id: 'b' } })]);
ellenoriz(sync.status().varakozo === 0, 'a sor kiürül emberi beavatkozás nélkül');
ellenoriz(['idotullepes', 'rossz_valasz', 'foglalt', 'folyamatban'].every((x) => okok.includes(x)), 'minden akadás oka látszik');
ellenoriz(new Set(kerelmek.slice(0, 5).map((k) => k.keres_id)).size === 1, 'az újraküldés ugyanazzal az azonosítóval megy');
ellenoriz(kerelmek[5].adat.id === 'b' && kerelmek[5].keres_id !== kerelmek[0].keres_id, 'a következő mentés sorrendben, új azonosítóval');
process.exit(hibak ? 1 : 0);
