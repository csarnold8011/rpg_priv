// Fantasy AGE családi webapp, háttérszolgáltatás (Google Apps Script).
// Belépési pont: minden kérés POST, text/plain törzzsel: { action, token, adat }.

// Függvényként, hogy a fájlok betöltési sorrendje ne számítson.
function muveletek_() {
  return {
    'login':                   { fn: belepes_, nyilvanos: true },
    'init':                    { fn: indulas_ },
    'users.admin':             { fn: felhasznaloKezeles_, szerep: 'dm' },
    'rules.version':           { fn: szabalyVerzio_ },
    'rules.get':               { fn: szabalyokLekerese_ },
    'state.poll':              { fn: allapotFigyeles_ },
    'state.get':               { fn: allapotLekerese_ },
    'characters.list':         { fn: karakterLista_ },
    'character.get':           { fn: karakterLekerese_ },
    'character.create':        { fn: karakterLetrehozasa_ },
    'character.save':          { fn: karakterMentese_ },
    'character.assign':        { fn: karakterTarsitasa_, szerep: 'dm' },
    'character.archive':       { fn: karakterArchivalasa_, szerep: 'dm' },
    'character.npc':           { fn: karakterNjkJelzo_, szerep: 'dm' },
    'character.delete':        { fn: karakterTorlese_, szerep: 'dm' },
    'character.xp':            { fn: karakterXp_, szerep: 'dm' },
    'character.image.set':     { fn: karakterKepBeallitasa_ },
    'image.get':               { fn: kepekLekerese_ },
    'campaigns.list':          { fn: kampanyLista_ },
    'campaign.create':         { fn: kampanyLetrehozasa_, szerep: 'dm' },
    'campaign.update':         { fn: kampanyModositasa_, szerep: 'dm' },
    'campaign.delete':         { fn: kampanyTorlese_, szerep: 'dm' },
    'campaign.addCharacter':   { fn: kampanyhozRendeles_, szerep: 'dm' },
    'campaign.removeCharacter':{ fn: kampanybolKivetel_, szerep: 'dm' },
    'roll.log':                { fn: dobasNaplozasa_ },
    'roll.update':             { fn: dobasModositasa_ },
    'roll.list':               { fn: dobasLista_ },
    'test.request':            { fn: probaKerese_ },
    'test.update':             { fn: probaModositasa_ },
    'test.close':              { fn: probaLezarasa_ },
    'share.send':              { fn: megosztasKuldese_, szerep: 'dm' },
    'share.update':            { fn: megosztasModositasa_, szerep: 'dm' },
    'share.seen':              { fn: megosztasLatta_ },
    'share.image.add':         { fn: megosztasKepFeltoltese_, szerep: 'dm' },
    'note.save':               { fn: jegyzetMentese_ },
    'note.archive':            { fn: jegyzetArchivalasa_ },
    'session.save':            { fn: alkalomMentese_, szerep: 'dm' },
    'session.get':             { fn: alkalomLekerese_, szerep: 'dm' },
    'session.delete':          { fn: alkalomTorlese_, szerep: 'dm' },
    'reward.give':             { fn: jutalomKiosztasa_, szerep: 'dm' },
    'reward.undo':             { fn: jutalomVisszavonasa_, szerep: 'dm' },
    'shop.open':               { fn: boltMegnyitasa_, szerep: 'dm' },
    'shop.close':              { fn: boltBezarasa_, szerep: 'dm' },
    'shop.buy':                { fn: boltVasarlas_ },
    'shop.undo':               { fn: boltVisszavonas_, szerep: 'dm' },
    'character.rest':          { fn: pihenes_ },
    'character.rest.undo':     { fn: pihenesVisszavonasa_ },
    'npc.list':                { fn: njkLista_, szerep: 'dm' },
    'npc.get':                 { fn: njkLekerese_ },
    'npc.save':                { fn: njkMentese_, szerep: 'dm' },
    'npc.archive':             { fn: njkArchivalasa_, szerep: 'dm' },
    'npc.delete':              { fn: njkTorlese_, szerep: 'dm' },
    'npc.image.set':           { fn: njkKepBeallitasa_, szerep: 'dm' },
    'npc.detach':              { fn: njkLevalasztasa_, szerep: 'dm' },
    'encounter.list':          { fn: osszecsapasLista_, szerep: 'dm' },
    'encounter.save':          { fn: osszecsapasMentese_, szerep: 'dm' },
    'encounter.archive':       { fn: osszecsapasArchivalasa_, szerep: 'dm' },
    'encounter.delete':        { fn: osszecsapasTorlese_, szerep: 'dm' },
    'combat.start':            { fn: csataInditasa_, szerep: 'dm' },
    'combat.act':              { fn: csataLepese_, szerep: 'dm' },
    'combat.player':           { fn: csataJatekosLepese_ },
    'combat.close':            { fn: csataLezarasa_, szerep: 'dm' },
    'combat.delete':           { fn: csataTorlese_, szerep: 'dm' },
    'campaign.frame.save':     { fn: keretMentese_, szerep: 'dm' },
    'prep.get':                { fn: elokeszitesLekerese_, szerep: 'dm' },
    'world.save':              { fn: vilagMentese_, szerep: 'dm' },
    'element.save':            { fn: elemMentese_, szerep: 'dm' },
    'element.archive':         { fn: elemArchivalasa_, szerep: 'dm' },
    'element.delete':          { fn: elemTorlese_, szerep: 'dm' },
    'element.detach':          { fn: elemLevalasztasa_, szerep: 'dm' },
    'element.promote':         { fn: elemEmelese_, szerep: 'dm' },
    'link.save':               { fn: kapcsolatMentese_, szerep: 'dm' },
    'link.delete':             { fn: kapcsolatTorlese_, szerep: 'dm' },
    'element.image.add':       { fn: elemKepFeltoltese_, szerep: 'dm' },
    'element.image.trash':     { fn: elemKepTorlese_, szerep: 'dm' }
    // 'ai.ask': kihasználatlan (a szabálybíró külön Claude projekt, lásd a 4. lépést)
  };
}

function doGet() {
  return json_({ ok: true, szolgaltatas: 'Fantasy AGE háttér', ido: most_() });
}

function doPost(e) {
  let keres;
  try {
    keres = JSON.parse(e.postData.contents);
  } catch (err) {
    return json_({ ok: false, hiba: 'hibas_keres', uzenet: 'A kérés nem érvényes JSON.' });
  }
  try {
    const muvelet = muveletek_()[keres.action];
    if (!muvelet) throw hiba_('ismeretlen_muvelet', 'Ismeretlen művelet: ' + keres.action);
    let felh = null;
    if (!muvelet.nyilvanos) felh = tokenEllenorzes_(keres.token);
    if (muvelet.szerep && felh.r !== muvelet.szerep) throw hiba_('nincs_jogosultsag', 'Ehhez nincs jogosultságod.');
    return egyszer_(felh, keres.keres_id, function () {
      const eredmeny = muvelet.fn(keres.adat || {}, felh) || {};
      if (eredmeny._nyers) return nyers_(eredmeny._nyers);
      return json_(Object.assign({ ok: true }, eredmeny));
    });
  } catch (err) {
    if (err && err.kod) return json_(Object.assign({ ok: false, hiba: err.kod, uzenet: err.uzenet || '' }, err.extra || {}));
    console.error(err && err.stack || err);
    return json_({ ok: false, hiba: 'szerverhiba', uzenet: String(err && err.message || err) });
  }
}

// ---- Ismételt küldés ----

// A felület időtúllépés után ugyanazzal a keres_id-vel küldi újra a mentést. Ha az elsőre már lefutott,
// a tárolt választ kapja vissza (nem fut le még egyszer); ha még fut, 'folyamatban' a válasz.
// Hibával végződött művelet nem tárolódik, az újraküldve újra lefut.
const ISMETLES_MP = 21600;
const FUTAS_MP = 360; // az Apps Script leghosszabb futása

function egyszer_(felh, keresId, fn) {
  if (!felh || !keresId) return fn();
  const kulcs = 'kr_' + felh.n + '_' + String(keresId).slice(0, 60);
  const c = CacheService.getScriptCache();
  const kesz = gyorsitotarOlvasas_(kulcs);
  if (kesz !== null) return nyers_(kesz);
  if (c.get(kulcs + '_fut') !== null) throw hiba_('folyamatban', 'Ez a mentés még folyamatban van.');
  c.put(kulcs + '_fut', '1', FUTAS_MP);
  try {
    const valasz = fn();
    gyorsitotarIras_(kulcs, valasz.getContent(), ISMETLES_MP);
    return valasz;
  } finally {
    c.remove(kulcs + '_fut');
  }
}

// ---- Segédfüggvények ----

function hiba_(kod, uzenet, extra) {
  return { kod: kod, uzenet: uzenet || '', extra: extra || null };
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function nyers_(szoveg) {
  return ContentService.createTextOutput(szoveg).setMimeType(ContentService.MimeType.JSON);
}

function most_() {
  return new Date().toISOString();
}

function ujId_(elotag) {
  return elotag + '_' + Utilities.getUuid().replace(/-/g, '').slice(0, 10);
}

function igaz_(x) {
  if (x === '' || x === null || x === undefined) return true; // üres = aktív
  return x === true || x === 1 || ['true', 'igen', '1', 'i', 'x'].indexOf(String(x).toLowerCase()) >= 0;
}

// Zárolás alatt a lapok mindig a táblázatból olvasódnak (lásd Adat.gs, gyorsítótár).
function zarolva_(fn) {
  const zar = LockService.getScriptLock();
  try {
    zar.waitLock(15000);
  } catch (e) {
    throw hiba_('foglalt', 'A szerver foglalt, próbáld újra.'); // a sorban álló mentést a felület újraküldi
  }
  const elozo = _zarolasAlatt;
  _zarolasAlatt = true;
  try {
    return fn();
  } finally {
    _zarolasAlatt = elozo;
    zar.releaseLock();
  }
}
