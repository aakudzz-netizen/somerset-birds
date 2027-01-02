/* Somerset birds. data.js provides BIRDS, ORDER, NAMES, TIERS, RIG and PHOTOS. */
{
const $ = id => document.getElementById(id);
const still = matchMedia('(prefers-reduced-motion: reduce)');
const wait = ms => new Promise(r => setTimeout(r, ms));
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const cap = s => s[0].toUpperCase() + s.slice(1);

/* ---------- saved progress ---------- */
const KEY = 'somerset-birds-2', OLD = 'somerset-birds-1';
const fresh = () => ({ v: 2, t: 0, seeds: 30, turn: 0, use: 1, best: 0, mood: 0, over: false, right: 0, open: null, b: {} });
const ok = s => s && s.v === 2 && s.b && Number.isFinite(s.seeds);
// b[id] = { seen, right, own, paid, alive, missed, know, gap, due, wrote, log, tries, hits, won, lost, when }. mood = 0 fine, 1 night, 2 rain, 3 storm, 4 drought, 5 fire.
// prized[id] = this bird's prize has been won, prize = a prize won but not yet collected.
// rare, plain, wild, holo, eggs and boosts belong to the rare birds: see rare.js.
// bad = wrong answers in a row; bait[tier] = bait is out; since[tier] = questions since a bird that isn't in the landscape.
function upgrade(o) { // birds earned under the first rules are kept
  const s = fresh(); if (!o || o.v !== 1 || !o.b) return null;
  s.t = o.t || 1; s.seeds = Math.max(30, o.seeds || 0); s.best = o.best || 0;
  for (const id of ORDER) { const b = o.b[id]; if (b && b.stage) s.b[id] = { seen: 1, right: 1, own: true, paid: TIERS[BIRDS[id].tier - 1].buy, alive: b.stage === 3 }; }
  return s;
}
let S = fresh(), last = null, saving = false, again = false;
try { const s = JSON.parse(localStorage.getItem(KEY)); S = ok(s) ? s : upgrade(JSON.parse(localStorage.getItem(OLD))) || S; } catch {}
const B = id => S.b[id] || { seen: 0, right: 0, own: false, alive: false }, tierOf = id => TIERS[BIRDS[id].tier - 1];
let visit = null; const view = () => visit || S; // visit = { b, shop } of the player being visited; it is only ever drawn, never saved
// S.sets[tier] = every bird of that tier has been in the landscape at once. It is for good: selling, restarting and losing don't take it away.
// S.got = { n, r, t }: how many birds are in the landscape, how many of them are rare, and when it became that many. Selling or losing one and getting back up counts from the day it's back. Saves from before this was kept use the day of the last bird bought
const total = s => ORDER.filter(i => s.b[i]?.own).length, rares_ = s => ORDER.filter(i => s.b[i]?.own && s.b[i].rare).length, since = s => { const n = total(s); if (s.got?.n === n && (s.got.r | 0) === rares_(s)) return s.got.t; const d = Math.max(0, ...ORDER.map(i => s.b[i]?.own && s.b[i].when || 0)); return d > 1e12 ? d : s.t || 0; };
function reach() { const n = total(S), r = rares_(S); if (S.got?.n !== n || (S.got.r | 0) !== r) S.got = { n, ...(r && { r }), t: S.got ? Date.now() : since(S) || Date.now() }; }
function award() { let n = 0; for (let k = 1; k < 6; k++) if (!S.sets?.[k] && inTier(k).length && !inTier(k).some(i => !B(i).own)) { S.sets = { ...S.sets, [k]: true }; n = k; } return n; }
const owned = () => ORDER.filter(i => B(i).own), inTier = n => ORDER.filter(i => BIRDS[i].tier === n);
// Each big year with every bird named moves every tier's costs (a look, and a wrong answer) down a level for good. Prizes, bird prices and bait stay the same.
const EASES = [1, 2, 3, 4]; // the big years of these tiers do that; tier 5 has no tier above it
const perfect = () => EASES.filter(n => inTier(n).length && S.years?.[n] >= inTier(n).length).length, costs = tier => TIERS[Math.max(1, tier - perfect()) - 1];
/* One crowd favourite in each tier whose rare form can't be met, hatched or won on the wheel: only a perfect big year of its tier brings it.
   S.crowned[tier] = it has been given for the big years finished so far. It survives a restart, so the bird then has to be won again. */
const CROWD = { 1: 'robin', 2: 'bullfinch', 3: 'barnowl', 4: 'kingfisher', 5: 'goldeneagle' }, prized = id => CROWD[BIRDS[id]?.tier] === id;
function crown(tier) { const id = CROWD[tier], had = !!B(id).rare; S.crowned = { ...S.crowned, [tier]: 1 }; if (!had) rares.win(id); save(); dirty = true; return { id, had }; }
function owed() { // perfect big years finished before there were crowd favourites
  if (!S.key || S.over || visit) return ''; const L = Object.keys(CROWD).filter(k => S.years?.[k] >= inTier(+k).length && !S.crowned?.[k]).map(crown).filter(r => !r.had).map(r => `the rare ${BIRDS[r.id].name}`); return L.length ? `<b>${cap(L.join(' and '))} ${L.length > 1 ? 'have' : 'has'} moved in.</b> That’s for your perfect big year. Nothing else brings ${L.length > 1 ? 'them' : 'it'}.` : '';
}
// a tier opens once 20 birds from the tier below are in the landscape
const NEED = 20, SIZE = [45, 50, 50, 50, 50], homed = n => inTier(n).filter(i => B(i).own).length, unlocked = n => n === 1 || homed(n - 1) >= NEED;
/* ---------- players: every game has a name and a key ----------
   The game being played is under KEY; every game on this device is under GAMES, by key.
   On claude.ai: saves/<hash of key> holds each game, locked with its key, so listing them gives nothing away;
   board/<user id> holds that person's leaderboard rows; data/users/<user id>/keys is their private list of keys. */
const GAMES = 'somerset-birds-games', WORDS = ['WREN', 'ROOK', 'ROBIN', 'FINCH', 'SWIFT', 'HERON', 'TEAL', 'KITE', 'PLOVER', 'EGRET'], CHARS = '23456789ABCDEFGHJKMNPQRSTVWXYZ';
const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const bare = k => String(k).toUpperCase().replace(/[^A-Z0-9]/g, ''), copy = o => JSON.parse(JSON.stringify(o));
const tidy = n => String(n ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);
const nameKey = n => tidy(n).normalize('NFKC').toLowerCase().replace(/\s/g, ''); // names that differ only in capitals or spaces count as the same
const outranks = (a, b) => b.birds - a.birds || (b.rares || 0) - (a.rares || 0) || (a.at || 9e15) - (b.at || 9e15) || b.seeds - a.seeds || a.t - b.t; // the order of the leaderboard: most birds, then most rare birds, then whoever got to that many first. Rows from before that was kept come after those that say, by seeds
const newKey = () => { const r = crypto.getRandomValues(new Uint32Array(9)), c = n => CHARS[n % CHARS.length]; return `${WORDS[r[0] % WORDS.length]}-${[1, 2, 3, 4].map(i => c(r[i])).join('')}-${[5, 6, 7, 8].map(i => c(r[i])).join('')}`; };
const RUDE = new RegExp(atob('ZnVja3woPzwhW2lvXSlzaGl0fCg/PCFzKWN1bnR8bmlnZ2VyfG5pZ2dhfGZhZ2dvdHx3YW5rKGVyfGluZ3wkKXxiaXRjaHx3aG9yZXxzbHV0fHBlbmlzfHZhZ2luYXxwb3Jub3woPzwhdGhlKXJhcGlzdHxebmF6aXM/JHxoaXRsZXJ8KD88IWEpdHdhdHxib2xsb2NrfGFyc2Vob2xlfGFzc2hvbGV8YmFzdGFyZHxkaWxkb3xwdXNzeXxyZXRhcmQ=')), rude = n => RUDE.test(n.toLowerCase().normalize('NFKD').replace(/[013457@$!]/g, c => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i' })[c]).replace(/[^a-z]/g, ''));
const rank = s => { let n = 1; while (n < 5 && ORDER.filter(i => BIRDS[i].tier === n && s.b[i]?.own).length >= NEED) n++; return n; };
const newest = s => Object.keys(s.b).filter(i => BIRDS[i] && s.b[i].own).reduce((a, i) => !a || (s.b[i].when || 0) >= (s.b[a].when || 0) ? i : a, null); // older saves have no dates: the bird met last
const row = s => ({ ...(newest(s) && { bird: newest(s) }), name: tidy(s.name), land: landOf(s), ...(s.shop?.roof && { roof: s.shop.roof }), birds: ORDER.filter(i => s.b[i]?.own).length, seeds: s.seeds, tier: rank(s), t: s.t });
let net = null, synced = null, mine = {}, myKeys = {}, timer = 0, startT = 0, canSave = null; // canSave: true or false once we know whether this visitor may save online. net is where games are saved online (claudeNet or webNet), once it is reachable
const hex = async t => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map(b => b.toString(16).padStart(2, '0')).join('');
const place = async key => ({ save: (await hex('somerset-save:' + bare(key))).slice(0, 40), player: (await hex('somerset-player:' + bare(key))).slice(0, 20), ticket: (await hex('somerset-ticket:' + bare(key))).slice(0, 40) });
const lock = async key => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', new TextEncoder().encode('somerset-lock:' + bare(key))), 'AES-GCM', false, ['encrypt', 'decrypt']);
const b64 = u => { let o = ''; for (const c of u) o += String.fromCharCode(c); return btoa(o); }, un64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
async function seal(s) { const iv = crypto.getRandomValues(new Uint8Array(12)), d = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await lock(s.key), new TextEncoder().encode(JSON.stringify(s))); return { t: s.t, iv: b64(iv), d: b64(new Uint8Array(d)) }; }
async function fetchGame(key) { // the online copy of a game, or null if there is none; throws if it can't be reached
  const d = await net.get(await place(key)); if (!d) return null;
  const s = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: un64(d.iv) }, await lock(key), un64(d.d)))); return ok(s) ? s : null;
}
/* Every name on the leaderboard is used once. A new game's name is looked up first (taken()). Two players can still end up with the same one, from before this rule or by starting at the same moment:
   the higher of the two keeps it, the other isn't shown (everyone()) and is asked for a new name before their row is saved again. */
let checked = '', renaming = 0;
const beaten = async (id, r) => (await net.rows(true)).some(([i, o]) => i !== id && o && nameKey(o.name) === nameKey(r.name) && outranks({ birds: +o.birds || 0, seeds: +o.seeds || 0, t: +o.t || 0, ...when(o.land) }, { ...r, ...when(r.land) }) < 0), when = t => { const l = unland(t, ''); return { at: l?.at, rares: l?.rares }; };
async function taken(name, but = '') { // but is the key of the game that is being renamed
  const n = nameKey(name); if (Object.entries(read(GAMES, {})).some(([k, s]) => k !== but && nameKey(s?.name) === n)) return true;
  if (!net) return false; const own = but ? (await place(but)).player : ''; return (await patient(net.rows(true))).some(([i, r]) => i !== own && nameKey(r?.name) === n);
}
const TAKEN = 'That name is taken. Please choose a different one.';
function rename() { // asks for a new name as soon as nothing else is going on
  clearInterval(renaming); const key = S.key; renaming = setInterval(() => { if (S.key !== key) return clearInterval(renaming); if (!$('scope').hidden || busy || visit || year.on || duel || document.querySelector('.sheet:not([hidden])')) return; clearInterval(renaming); $('againName').value = ''; $('againMsg').textContent = ''; $('againWhy').textContent = `Another player called ${S.name} is higher on the leaderboard, and each name can only be used once. Choose a new one to be on the leaderboard. Your birds, seeds and game key stay the same.`; sheet('newName'); $('againName').focus({ preventScroll: true }); }, 700);
}
async function push() {
  if (!net || !S.key || synced !== S.key || net.may === false) return; if (saving) { again = true; return; }
  saving = true; const s = copy(S);
  try {
    const at = await place(s.key), r = row(s), old = mine[at.player]; await net.put(at, await seal(s)); canSave = true;
    if (checked !== s.key + s.name) { if (await beaten(at.player, r)) { if (S.key === s.key && S.name === s.name) rename(); saving = false; if (again) { again = false; push(); } return; } checked = s.key + s.name; }
    if (!old || ['name', 'birds', 'seeds', 'tier', 'bird', 'land', 'roof'].some(k => old[k] !== r[k])) await net.rank(at, r, s.key);
    canSave = true;
  } catch { if (net.may !== true) canSave = false; } // people with a public link can play but not save online
  saving = false; if (again) { again = false; push(); }
}
function save() {
  award(); reach(); S.t = Date.now(); write(KEY, S); if (S.key) { const g = read(GAMES, {}); g[S.key] = S; write(GAMES, g); }
  clearTimeout(timer); timer = setTimeout(() => { timer = 0; if (synced === S.key) push(); else sync(); }, 900); hud(); dirty = true;
}
document.addEventListener('visibilitychange', () => { if (document.hidden && timer) { clearTimeout(timer); timer = 0; push(); } });
function adopt(s) { // make this the game on screen
  if (visit) visitTo(null); S = s; award(); reach(); last = null; landing = null; diner = watching = settling = leaving = sheikh = canoe = glider = swirl = null; hawk = ''; $('spot').replaceChildren(); write(KEY, S); if (S.key) { const g = read(GAMES, {}); g[S.key] = S; write(GAMES, g); }
  shown = S.seeds; hud(); weather(true); welcome(); dirty = true;
}
async function sync() { // take whichever copy is newer, then keep the online one up to date
  if (!net || !S.key || synced === S.key) return; const key = S.key;
  try { const s = await fetchGame(key); if (S.key !== key) return; if (s && s.t > startT && s.t !== S.t) { if (cur || poaching()) return; adopt(s); if (S.over && $('start').hidden) gameOver(); } synced = key; if (!s || S.t > s.t || !Object.keys(mine).length) push(); } catch {}
}
function claudeNet(db, uid, may) { // saving on claude.ai
  return { may,
    async get(at) { const s = await db.doc('saves/' + at.save).get(); if (!s.exists && s.metadata?.fromCache) throw 0; return s.exists ? s.data() : null; },
    put: (at, d) => db.doc('saves/' + at.save).set(d),
    async rank(at, r, key) { mine[at.player] = r; await db.doc('board/' + uid).set({ games: copy(mine) }); myKeys[key] = r; await db.doc('data/users/' + uid + '/keys').set({ games: copy(myKeys) }); },
    async rows() { return (await db.collection('board').get()).docs.flatMap(d => Object.entries(d.data().games || {})); } };
}
const SV = { '.sv': 'timestamp' }; // Firebase puts its own time here
function webNet(url) { // saving on the public website: a Firebase database, guarded by online/database.rules.json
  const ask = async (path, method, body, keepalive) => { const r = await fetch(url.replace(/\/+$/, '') + '/' + path, { method, body: body && JSON.stringify(body), signal: AbortSignal.timeout(8000), ...(keepalive && { keepalive }) }); if (!r.ok) throw Error('refused ' + r.status); return r.status === 204 ? null : r.json(); };
  return { may: null, web: true,
    get: at => ask(`saves/${at.save}.json`), put: (at, d) => ask(`saves/${at.save}.json?print=silent`, 'PUT', d),
    read: path => ask(path + '.json'), now: SV, // duels: see below
    signed: (at, d, last) => ask('.json?print=silent', 'PATCH', { ...d, [`seals/${at.player}/${at.ticket}`]: SV }, last),
    async rank(at, r) { // the secret in the path under proofs shows this row is ours; nobody can read it, and each change needs a later time
      const old = mine[at.player] || await ask(`board/${at.player}.json`), t = Math.max(Date.now(), (old?.t || 0) + 1), seeds = Math.min(9999999, r.seeds), x = { ...r, name: rude(r.name) ? 'Player' : r.name, seeds, t, score: r.birds * 1e7 + seeds };
      const send = (v, proof) => ask('.json?print=silent', 'PATCH', { [`board/${at.player}`]: v, [`tickets/${at.player}`]: { k: at.ticket, t }, ...(proof && { [`proofs/${at.player}/${at.ticket}`]: t }) });
      const { land, roof, ...less } = x, { bird, ...least } = less; try { await send(x, true); } catch { try { await send(x); } catch { try { await send(less); } catch (e) { if (!bird) throw e; await send(least); } } } // the database may still have rules from before proofs, visits, or the latest bird
      mine[at.player] = { ...r, t };
    },
    rows: async all => Object.entries(await ask(all ? 'board.json' : 'board.json?orderBy="score"&limitToLast=100') || {}) };
}
const online = (async () => {
  try {
    if (!crypto.subtle) return;
    if (!window.claude?.use) { // the public website; a preview on this computer never touches it
      if (!ONLINE || /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname)) return;
      const n = webNet(ONLINE); await n.rows(); net = n; canSave = true; words(); if ($('start').hidden) synced === S.key ? push() : sync(); return;
    }
    const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); if (!db || !user) return;
    const uid = await user.id(), get = async p => { const s = await db.doc(p).get(); if (!s.exists && s.metadata?.fromCache) throw 0; return s.exists ? copy(s.data()) : null; };
    const [keys, board, old] = await Promise.all([get('data/users/' + uid + '/keys'), get('board/' + uid), get('data/users/' + uid + '/progress')]);
    myKeys = keys?.games || {}; mine = board?.games || {}; let may = null; try { may = await user.can?.('data.write') ?? null; } catch {} net = claudeNet(db, uid, may); canSave = may; words();
    if (!keys && ok(old) && !S.key && old.t > S.t) { if (!$('start').hidden) adopt(old); } // progress from before there were keys
    if (!$('start').hidden) { if (!$('hello').hidden) title(); } else if (synced === S.key) push(); else sync();
  } catch {}
})();

/* ---------- birds as jointed paintings ---------- */
const PARTS = ['tail', 'legs', 'body', 'head', 'wing', 'open'], art = {};
const load = async src => { const u = /^scenes\//.test(src) ? await entire(src) : src; return new Promise((res, rej) => { const i = new Image(); i.onload = () => { if (u !== src) URL.revokeObjectURL(u); res(i); }; i.onerror = rej; i.src = u; }); };
// A picture whose download stopped halfway still counts as loaded in a browser, with its lower part missing. So big pictures are fetched, checked to the last byte, and fetched again if some of it is missing.
async function entire(src) {
  for (let n = 0; ; n++) {
    try {
      const r = await fetch(src, n ? { cache: 'reload' } : {}); if (!r.ok) throw 0; const b = await r.blob(), a = new DataView(await b.slice(0, 12).arrayBuffer()), z = new DataView(await b.slice(-2).arrayBuffer());
      if (a.getUint32(0) === 0x52494646 ? b.size >= a.getUint32(4, true) + 8 : a.getUint16(0) !== 0xffd8 || z.getUint16(0) === 0xffd9) return URL.createObjectURL(b); // a webp says how long it is, and a jpg has an end mark
    } catch {}
    if (n === 3) throw new Error('not whole: ' + src); await new Promise(r => setTimeout(r, 500 * 2 ** n));
  }
}
const views = {}, scene = src => views[src] ||= entire(src).catch(e => { delete views[src]; throw e; }); // the landscapes, kept
// Paintings load when they're needed: birds in the landscape at the start, others when they come up.
const wanted = {};
const need = id => wanted[id] ||= paintings(id).catch(e => { delete wanted[id]; throw e; });
// Each file holds several pictures end to end; PACKED has their sizes.
// whole: the file holds nothing else, so another size means the browser kept an old copy, and a fresh one is fetched.
async function unpack(file, sizes, type, at = 0, whole) {
  const get = async o => { const r = await fetch(file, o); if (!r.ok) throw 0; return r.blob(); };
  let b = await get(); if (whole && b.size !== sizes.reduce((n, x) => n + x, 0)) b = await get({ cache: 'reload' });
  return sizes.map((n, i) => URL.createObjectURL(b.slice(at, at += n, type(i))));
}
const albums = {}, album = id => albums[id] ||= unpack(`photos/${PACKED[id][2]?.[0] || id}.webp`, PACKED[id][1], () => 'image/webp', PACKED[id][2]?.[1]).catch(e => { delete albums[id]; throw e; });
async function paintings(id) {
  const url = await unpack(`birds/${id}.webp`, PACKED[id][0], i => i < 6 ? 'image/webp' : 'image/jpeg', 0, true), a = { bg: url[6] };
  const im = await Promise.all(PARTS.map((p, i) => load(url[i])));
  PARTS.forEach((p, i) => a[p] = im[i]);
  Object.defineProperty(a, 'far', { enumerable: true, get: () => farWing(id, a.open) });
  art[id] = a; dirty = true;
}
const wings = new Map(); // the darker wing on the far side, made when a bird first opens its wings. Only the last 16 are kept: one for every bird filled a phone's memory
function farWing(id, open) {
  let c = wings.get(id); if (c) { wings.delete(id); wings.set(id, c); return c; }
  if (wings.size >= 16) { const [old, was] = wings.entries().next().value; wings.delete(old); was.width = was.height = 0; }
  c = document.createElement('canvas'); const x = c.getContext('2d'); c.width = open.width; c.height = open.height; x.drawImage(open, 0, 0);
  x.globalCompositeOperation = 'source-atop'; x.fillStyle = 'rgba(10,12,16,.38)'; x.fillRect(0, 0, c.width, c.height); wings.set(id, c); return c;
}
let dirty = true;
const LOST = 'Some of the pictures didn’t load. Check your connection, then try again.';
async function fetched(id) { // true once a bird's painting and background are ready
  try { await need(id); await load(art[id].bg); return true; } catch { say(LOST); return false; }
}
const shiny = id => { const b = view().b[id]; return !!b?.own && !!b.rare && !b.plain; }, titled = id => (shiny(id) ? 'rare ' : '') + BIRDS[id].name; // shown in its rare form in the landscape on screen
const REST = { tilt: 0, head: 0, flap: null, hop: 0, tail: 0, dx: 0 };
function ripples(c, m, line) { c.save(); c.translate(m.body[0] + m.body[2] / 2, line); c.scale(1, .13); c.lineWidth = 7; for (const [r, o] of [[.56, .5], [.74, .26]]) { c.beginPath(); c.arc(0, 0, m.body[2] * r, 0, 7); c.strokeStyle = `rgba(225,240,245,${o})`; c.stroke(); } c.restore(); }
function paint(c, id, x, y, u, flip, p = REST, R) { // R is the rare form (see rare.js): a, its own pictures, and plume(layer), which draws its long feathers
  if (!R && c === fc && shiny(id)) return rares.tiny(c, id, x, y, u, flip, p); if (!R && c === fc && standing(c, id, x, y, u, flip, p)) return; const a = R ? R.a : art[id], m = a?.rig || RIG[id]; if (!a) return;
  const put = (im, r) => c.drawImage(im, r[0], r[1], r[2], r[3]);
  const turn = (px, py, d) => { c.translate(px, py); c.rotate(d * Math.PI / 180); c.translate(-px, -py); };
  const wing = (im, dx) => { c.save(); c.translate(m.shoulder[0] - m.openpiv[0] + dx, m.shoulder[1] - m.openpiv[1]); c.translate(0, m.openpiv[1]); c.scale(1, p.flap); c.translate(0, -m.openpiv[1]); put(im, m.open); c.restore(); };
  const swim = (c === fc || p.afloat) && BIRDS[id].swim, line = swim && !p.dry ? swim : m.feet[1]; // in the landscape and a big year, water birds float: swim is the height of the waterline
  c.save(); c.translate(x + p.dx * u, y); c.scale(flip ? -u : u, u); c.translate(-m.feet[0], -line);
  if (swim && !p.air) {
    if (!R) ripples(c, m, line); c.beginPath(); c.rect(-400, -400, 1200, 400 + line); c.clip();
  }
  c.translate(0, -p.hop); if (!swim || p.air) put(a.legs, m.legs);
  turn(m.feet[0], 250, p.tilt);
  if (p.flap !== null) wing(a.far, -16);
  c.save(); turn(...(m.tp || [m.tail[0], m.tail[1] + m.tail[3] * (id === 'longtailedtit' ? .95 : .3)]), p.tail); R?.plume('back'); R?.plume('tail'); put(a.tail, m.tail); R?.plume('over'); c.restore();
  put(a.body, m.body);
  if (p.flap === null) { R?.plume('wing'); put(a.wing, m.wing); } else wing(a.open, 0);
  turn(m.neck[0], m.neck[1], p.head); R?.plume('crest'); put(a.head, m.head); R?.plume('face');
  c.restore();
}
/* Birds standing still in the landscape are drawn from small copies, not from their full paintings: with all 245 there, phones couldn't keep up
   with about 1,200 big pictures in every frame. Each bird is painted once, a little bigger than it is shown, as two pictures (its head, and the rest
   of it) on a few shared pages. A bird that is doing something is still drawn from its full painting. */
const PAGE = 2048, EXTRA = 1.6, pages = [], copies = {}; let copying = 0; // copying: how long this frame has spent on making copies
function room(w, h) { // a free place on a sheet, filled in rows
  let s = pages.at(-1); if (s && s.x + w > PAGE) { s.x = 0; s.y += s.h; s.h = 0; }
  if (!s || s.y + h > PAGE) { const c = document.createElement('canvas'); c.width = c.height = PAGE; s = { c, g: c.getContext('2d'), x: 0, y: 0, h: 0 }; s.g.imageSmoothingQuality = 'high'; c.addEventListener('contextrestored', () => { pages.length = 0; for (const i in copies) delete copies[i]; dirty = true; }); pages.push(s); }
  const at = { c: s.c, g: s.g, x: s.x, y: s.y }; s.x += w; s.h = Math.max(s.h, h); return at;
}
function copyOf(id, u) { // null while there is no time to make it, or if the bird is too big for one
  let s = copies[id]; if (s && u <= s.k * 1.01) return s; if (s?.k === 1 || copying > 7) return null; const t0 = performance.now();
  const a = art[id], m = RIG[id], swim = BIRDS[id].swim, line = swim || m.feet[1], k = Math.min(1, u * EXTRA), P = [m.body, m.tail, m.wing, m.head, ...(swim ? [[m.body[0] - m.body[2] * .28, line - 20, m.body[2] * 1.56, 20 + m.body[2] * .12]] : [m.legs])];
  const box = L => { const l = Math.min(...L.map(r => r[0])) - 6, t = Math.min(...L.map(r => r[1])) - 6; return [l, t, Math.max(...L.map(r => r[0] + r[2])) + 6 - l, Math.max(...L.map(r => r[1] + r[3])) + 6 - t]; };
  const piece = (b, draw) => { const w = Math.ceil(b[2] * k) + 2, h = Math.ceil(b[3] * k) + 2, r = room(w, h), g = r.g; g.save(); g.beginPath(); g.rect(r.x, r.y, w, h); g.clip(); g.clearRect(r.x, r.y, w, h); g.translate(r.x + 1, r.y + 1); g.scale(k, k); g.translate(-b[0], -b[1]); draw(g); g.restore(); return { c: r.c, x: r.x + 1, y: r.y + 1, w: b[2] * k, h: b[3] * k, b }; };
  const put = (g, n) => g.drawImage(a[n], ...m[n]), dry = g => { g.beginPath(); g.rect(-400, -400, 1200, 400 + line); g.clip(); }; // swimmers are cut off at the waterline
  s = copies[id] = { k, line, rest: piece(box(P.filter(r => r !== m.head)), g => { if (swim) { ripples(g, m, line); dry(g); } else put(g, 'legs'); put(g, 'tail'); put(g, 'body'); put(g, 'wing'); }), head: piece(box([m.head]), g => { if (swim) dry(g); put(g, 'head'); }) };
  copying += performance.now() - t0; return s;
}
const plain = p => p.flap === null && !p.tilt && !p.hop && !p.tail && !p.dx && !p.air && !p.dry;
function standing(c, id, x, y, u, flip, p) { // true if the bird could be drawn from its copy
  const s = plain(p) && art[id] && copyOf(id, u); if (!s) return false; const m = RIG[id], lay = q => c.drawImage(q.c, q.x, q.y, q.w, q.h, ...q.b);
  c.save(); c.translate(x, y); c.scale(flip ? -u : u, u); c.translate(-m.feet[0], -s.line); lay(s.rest); c.translate(m.neck[0], m.neck[1]); c.rotate(p.head * Math.PI / 180); c.translate(-m.neck[0], -m.neck[1]); lay(s.head); c.restore(); return true;
}
/* Moves: each returns a pose for progress 0..1 */
const bell = k => Math.sin(Math.PI * Math.min(1, Math.max(0, k)));
const MOVES = {
  look: { ms: 1500, f: (k, r) => ({ ...REST, head: bell(k) ** .4 * (r > .5 ? 10 : -12) }) },
  flap: { ms: 1300, f: k => { const e = bell(k) ** .5; return { ...REST, tilt: 4 * e, head: -4 * e, hop: 13 * e, flap: .2 + .8 * Math.cos(k * 44) * e - .1 }; } },
  feed: { ms: 2600, f: (k, r, id) => {
    const down = Math.min(1, k * 6, (1 - k) * 6), jab = Math.max(0, Math.sin(k * 6.283 * 4)), t = { bluetit: -26, longtailedtit: -24, gull: -30 }[id] || -31;
    return { ...REST, tilt: down * (t + 6 - 6 * jab), head: -down * (8 + 12 * jab), dx: id === 'wagtail' ? -14 * bell(k) : 0, tail: id === 'wagtail' ? 9 * Math.sin(k * 60) * down : 0 };
  } }
};
const acts = {};
function pose(id, now) {
  const a = acts[id];
  if (a) { const k = (now - a.t0) / MOVES[a.m].ms; if (k < 1) return MOVES[a.m].f(Math.max(0, k), a.r, id); delete acts[id]; }
  if (still.matches) return REST;
  return { ...REST, head: 1.6 * Math.sin(now / 900 + id.length * 2), tail: id === 'wagtail' ? 5 * Math.max(0, Math.sin(now / 420)) * Math.sin(now / 90) : 0 };
}
const act = (id, m, delay = 0) => { if (!still.matches) acts[id] = { m, t0: performance.now() + delay, r: Math.random() }; };

/* ---------- the landscape ---------- */
const fc = $('flock').getContext('2d'); let guest = null, nextAct = 0, lastDraw = 0;
/* Only what is on screen, and half a screen more on every side, is drawn again in each frame. The rest of the landscape keeps its last picture, so it is there
   as soon as it is panned into view. After any change (dirty) everything is drawn. */
function onScreen() {
  const k = fit.w / 1920, w = $('world'), W = innerWidth / k, H = innerHeight / k, l = (w.scrollLeft - fit.l) / k - W / 2, t = (w.scrollTop - fit.t) / k - H / 2; return [Math.max(-wide, Math.floor(l)), Math.max(-high, Math.floor(t)), Math.min(1920 + wide, Math.ceil(l + 2 * W)), Math.min(1080, Math.ceil(t + 2 * H))];
}
function drawWorld(now) {
  const all = [-wide, -high, 1920 + wide, 1080], [L, T, R, B] = dirty || !fit.w ? all : onScreen(); copying = 0; fc.save(); fc.beginPath(); fc.rect(L, T, R - L, B - T); fc.clip(); drawPart(now, L, T, R, B); fc.restore();
}
function drawPart(now, L, T, R, B) {
  fc.clearRect(L, T, R - L, B - T); rares.begin(); const s = shopOf(view()), who = sitter(s), here = ORDER.filter(i => view().b[i]?.own); days.tick(now); const odd = days.pose(), pose_ = !who ? 0 : odd >= 0 ? odd : watcher(now, here); const guest = guestOf(view()); if (s.feeder) dine(now, here); else diner = null;
  const car = parked(s), man = s.sheikh ? stroll(now, here) : null, _ = man && followSheikh(), back = man && man.y < 668; flow(fc, now); days.far(fc, now); if (back) drawSheikh(fc, now); if (car) stand(fc, car); if (swirl && now - swirl.t0 > SWIRL.all) swirl = null; // up the hills and in the field he is behind the car
  const near = []; for (const id of here) { const w = nest(id), far = w[2] * 480 + 20; if (landing?.id === id || w[0] + far > L && w[0] - far < R && w[1] + far > T && w[1] - far < B) near.push([id, w, days.low(id)]); }
  const flock = (from, to) => { for (const [id, w, y] of near) {
    if (y <= from || y > to) continue; rares.egg(fc, id, now); if (days.lodger() === id || days.aboard() === id || diner?.id === id || posted(id) || leaving?.id === id || hawk === id || swirl?.ids.has(id)) continue; const b = view().b[id] || {}; if (!b.own) continue;
    const a = landing?.id === id ? landed(now, w) : null; if (a) { paint(fc, id, w[0] + a.x, w[1] + a.y, w[2], w[3], a.p); continue; }
    paint(fc, id, w[0], w[1], w[2], w[3], b.alive ? pose(id, now) : REST);
  } };
  const seat = () => { if (who) stand(fc, who, pose_); if (s.feeder) stand(fc, 'feeder'); }; let from = -1; // things further down the picture stand nearer to us
  for (const [y, draw] of [[FRONT, seat], [POACH.y, () => drawPoacher(fc)], ...(man && !back ? [[man.y, () => drawSheikh(fc, now)]] : []), ...(s.canoe ? [[paddle(now).y, () => drawCanoe(fc, now)]] : []), ...(s.didge ? [[DIDGE, () => drawDidge(fc, now)]] : []), ...days.layers(fc, now, here)].sort((a, b) => a[0] - b[0])) { flock(from, y); draw(); from = y; } flock(from, 9999); if (hawk) drawHawk(fc, now);
  if (s.feeder) drawGuest(fc, now, guest); if (diner) drawDiner(fc, now); if (s.glider) drawGlider(fc, now); if (swirl) drawSwirl(fc, now, here);
}
/* A bought bird flies in, then ripples and a name mark the spot for a few seconds */
const FLY = 1700; let landing = null;
function landed(now, w) {
  const k = (now - landing.t0) / FLY; if (k >= 1) { landing = null; dirty = true; return null; }
  const e = 1 - (1 - Math.max(0, k)) ** 2.4, left = 1 - e, from = w[3] ? -1 : 1; // birds face left unless flipped
  return { x: from * 330 * left, y: -230 * left + 26 * Math.sin(k * 9) * left, p: { ...REST, air: true, tilt: 7 * left, flap: k > .95 ? null : .15 + .85 * Math.cos(now / 38) } };
}
function arrive(id) {
  const d = BIRDS[id], w = nest(id), x = w[0] / 1920 * fit.w, top = w[1] - w[2] * (shiny(id) ? 440 : 330); $('spot').replaceChildren(); clearTimeout(arrive.off);
  if (!still.matches) landing = { id, t0: performance.now() };
  $('spot').innerHTML = `<i style="left:${w[0] / 19.2}%;top:${w[1] / 10.8}%"></i>`.repeat(3) + `<div style="left:${w[0] / 19.2}%;top:${top / 10.8}%"><b>${cap(titled(id))}</b><span></span></div>`;
  const tag = $('spot').querySelector('b'), half = tag.offsetWidth / 2 + 8, room = fit.pans ? fit.w + fit.l : innerWidth - fit.l; tag.style.left = Math.max(half - x - fit.l, Math.min(room - half - x, 0)) + 'px'; // keep the name on screen
  arrive.off = setTimeout(() => $('spot').replaceChildren(), 7000);
}
const alive = () => ORDER.filter(id => B(id).own && B(id).alive);
const living = () => ORDER.filter(i => view().b[i]?.own && view().b[i].alive); // in the landscape on screen, which may be another player's
function frame(now) {
  requestAnimationFrame(frame); if (poaching()) return; if (year.on) { year.frame(now); return; }
  if (document.hidden || now - lastDraw < 32) return; if (rares.viewing) { rares.frame(now); lastDraw = now; return; }
  const open = !$('scope').hidden;
  if (open) { if (cur) drawBird(now); }
  else if (dirty || landing || living().length || owned().length && (sitter(shopOf(view())) || shopOf(view()).feeder) || shopOf(view()).sheikh || shopOf(view()).canoe || shopOf(view()).glider || shopOf(view()).didge || shopOf(view()).cliff || shopOf(view()).pond || days.live() || visit) {
    if (now > nextAct && living().length) { const free = living().filter(i => !acts[i] && diner?.id !== i && hawk !== i && !swirl?.ids.has(i)); if (free.length && Object.keys(acts).length < 3) act(pick(free), pick(['look', 'look', 'feed', 'feed', 'flap'])); nextAct = now + 900 + Math.random() * 1900; }
    drawWorld(now); dirty = false;
  }
  if (!open) drawWeather(now, Math.min(60, now - lastDraw));
  lastDraw = now;
}
let fit = { w: 0, h: 0, l: 0, t: 0 }, trayH = 60, headH = 60; const SIDE = 346, POND = 930, HILL = 50; // the near bank of the pond, and just above the highest bird, in the 1920 x 1080 picture
let high = 0, wide = 0; // how much sky is added above the picture and how much land at each side (always SIDE, once it is fitted), in its own pixels
function taller(n, s) { if (n === high && s === wide) return; high = n; wide = s; for (const i of ['flock', 'weather', 'glow']) { const c = $(i); c.width = 1920 + 2 * s; c.height = 1080 + n; c.style.cssText = n || s ? `top:${-n / 10.8}%;height:${100 + n / 10.8}%;left:${-s / 19.2}%;width:${100 + s / 9.6}%` : ''; c.getContext('2d').setTransform(1, 0, 0, 1, s, n); } $('stage').style.setProperty('--air', n / 10.8 + '%'); dirty = true; document.querySelectorAll('#stage .scenery').forEach(brims); }
let zoom = 1, out1 = 1; // how far the player has zoomed in (up to CLOSEST) or out (down to out1, where the whole landscape shows)
const CLOSEST = 3.2, LAND = 1920 + 2 * SIDE;
function size() {
  const W = innerWidth, H = innerHeight, st = $('stage').style; trayH = $('tray').offsetHeight || trayH; headH = $('hud').offsetHeight || $('visit').offsetHeight || headH;
  const slim = W <= 720 || H <= 480, clear = H - trayH - (slim ? 8 + 56 : 14 + 56), most = Math.max(H / 1080, W / 1920), fits = (clear - headH) / (POND - HILL), least = W / LAND; // clear: where the boxes and message begin. Everything from the hilltop to the pond has to fit between the buttons and the boxes
  const all = H > W || fits > least * .8, K = !all ? most : H > W ? Math.min(most, Math.max(least, .42, fits)) : Math.max(least, Math.min(most, fits * .92)); // on a phone held sideways nothing would fit, so it just fills the screen
  out1 = Math.min(1, Math.max(least, clear / 1260, (H - clear) / 440) / K); /* no further than the added sky and grass reach */ zoom = Math.min(CLOSEST, Math.max(out1, zoom)); const k = K * zoom, w = 1920 * k, h = 1080 * k, near = Math.max(1, zoom), low = k / near;
  fit = { w, h, l: Math.max(SIDE * low, (W - 1920 * low) / 2) * near, t: (all || zoom < 1 ? clear - POND * low : Math.max(H - 1080 * low * 1.17, Math.min((H - 1080 * low) * .45, clear - POND * low))) * near, pans: LAND * k > W + 1 }; taller(fit.t > 0 ? Math.ceil(fit.t / k) + 6 : 0, SIDE); // zoomed in, the screen is a window onto the same view made bigger
  st.width = w + 'px'; st.height = h + 'px'; st.marginLeft = fit.l + 'px'; st.marginTop = fit.t + 'px';
  const o = $('world').style; o.overflowX = fit.pans ? 'auto' : 'hidden'; o.overflowY = zoom > 1 ? 'auto' : 'hidden'; o.cursor = fit.pans ? 'grab' : ''; if (zoom <= 1) $('world').scrollTop = 0;
  buttons(); $('zoomIn').disabled = zoom >= CLOSEST - .01; $('zoomOut').disabled = zoom <= out1 + .01;
}
function buttons() {
  const W = innerWidth, q = $('tray'), z = $('zoom'), m = $('openStore').getBoundingClientRect(), row = m.height ? [...$('hud').querySelectorAll('button,.chip')].map(e => e.getBoundingClientRect()).filter(r => r.width && Math.abs(r.top - m.top) < 12) : [], spare = W <= 720 && row.length && Math.max(...row.map(r => r.right)) < W - 90; // on a phone they go at the end of the row with Store and Leaderboard, where they cover no birds
  z.classList.toggle('row', !!spare); z.style.top = spare ? m.top + (m.height - 40) / 2 + 'px' : 'auto'; z.style.bottom = spare ? 'auto' : (q.offsetWidth > W - 128 ? trayH + (W <= 720 ? 70 : 74) : 16) + 'px';
}
function zoomTo(z, px = innerWidth / 2, py = innerHeight / 2) { // keeps what is under the point where it is
  const w = $('world'), x = (w.scrollLeft + px - fit.l) / fit.w, y = (w.scrollTop + py - fit.t) / fit.h; zoom = z; hush(); size(); w.scrollLeft = fit.l + x * fit.w - px; if (zoom > 1) w.scrollTop = fit.t + y * fit.h - py; dirty = true;
}
function glide(by) { // the buttons: a smooth step
  const a = zoom, b = Math.min(CLOSEST, Math.max(out1, a < 1 && a * by > 1 || a > 1 && a * by < 1 ? 1 : a * by)), t0 = performance.now(); if (still.matches) return zoomTo(b); const id = glide.id = {}; (function go() { if (glide.id !== id) return; const k = Math.min(1, (performance.now() - t0) / 240); zoomTo(a * (b / a) ** (k * (2 - k))); if (k < 1) requestAnimationFrame(go); })();
}
const middle = () => { $('world').scrollLeft = fit.l + (fit.w - innerWidth) / 2; }, refit = () => zoomTo(zoom);
function see(x, y = 560, smooth = true) { if (fit.pans || zoom > 1) $('world').scrollTo({ left: fit.l + x / 1920 * fit.w - innerWidth / 2, top: zoom > 1 ? fit.t + y / 1080 * fit.h - innerHeight * .45 : 0, behavior: smooth && !still.matches ? 'smooth' : 'auto' }); }
function pan(id, smooth) { const at = spotFor(id), w = $('world'), x = fit.l + at[0] / 1920 * fit.w - w.scrollLeft, y = fit.t + at[1] / 1080 * fit.h - w.scrollTop; if (x < 130 || x > innerWidth - 130 || y < headH + 90 || y > innerHeight - trayH - 40) see(at[0], at[1], !!smooth); }
{ // moving about: the wheel or a pinch zooms, and dragging with a mouse pans. One finger scrolls as usual
  const w = $('world'); let d = null, moved = false, pinch = null; $('zoomIn').onclick = () => glide(1.5); $('zoomOut').onclick = () => glide(1 / 1.5);
  w.addEventListener('wheel', e => { if (!e.ctrlKey && Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; e.preventDefault(); glide.id = null; zoomTo(zoom * Math.exp(-Math.max(-80, Math.min(80, e.deltaY * (e.deltaMode ? 24 : 1))) * (e.ctrlKey ? .012 : .0022)), e.clientX, e.clientY); }, { passive: false });
  w.addEventListener('pointerdown', e => { moved = false; if (e.pointerType === 'mouse' && e.button === 0) d = { x: e.clientX, y: e.clientY, l: w.scrollLeft, t: w.scrollTop }; });
  addEventListener('pointermove', e => { if (!d) return; if (!e.buttons) { d = null; w.style.cursor = fit.pans ? 'grab' : ''; return; } const x = e.clientX - d.x, y = e.clientY - d.y; if (!moved && Math.hypot(x, y) < 6) return; if (!moved) { moved = true; glide.id = null; hush(); w.style.cursor = 'grabbing'; } w.scrollLeft = d.l - x; w.scrollTop = d.t - y; });
  addEventListener('pointerup', () => { d = null; w.style.cursor = fit.pans ? 'grab' : ''; }); w.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true); w.addEventListener('dragstart', e => e.preventDefault());
  const two = e => { const [a, b] = e.touches; return { d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY), x: (a.clientX + b.clientX) / 2, y: (a.clientY + b.clientY) / 2 }; };
  w.addEventListener('touchstart', e => { if (e.touches.length === 2) { glide.id = null; pinch = { ...two(e), z: zoom }; e.preventDefault(); } }, { passive: false });
  w.addEventListener('touchmove', e => { if (!pinch || e.touches.length !== 2) return; e.preventDefault(); const q = two(e); w.scrollLeft -= q.x - pinch.x; w.scrollTop -= q.y - pinch.y; pinch.x = q.x; pinch.y = q.y; zoomTo(pinch.z * q.d / pinch.d, q.x, q.y); }, { passive: false });
  for (const n of ['touchend', 'touchcancel']) w.addEventListener(n, e => { if (e.touches.length < 2) pinch = null; });
}
const SEED = '<svg class="sd" viewBox="0 0 22 28" aria-hidden="true"><path d="M11 1C19 9 21 16 18 22 15 28 7 28 4 22 1 16 3 9 11 1Z" fill="#26231f" stroke="#f3ead6" stroke-width="1.2"/><path d="M11 3C12 11 12 19 11 26M7 9C5 15 6 20 7 24M15 9C17 15 16 20 15 24" fill="none" stroke="#f3ead6" stroke-width="1.8"/></svg>';
const seedsText = n => n === 1 ? '1 seed' : `${n.toLocaleString('en-GB')} seeds`;
let shown = S.seeds;
function counters(n) { $('seeds').textContent = n.toLocaleString('en-GB'); $('seeds2').textContent = $('guessBank').textContent = $('duelBank').textContent = seedsText(n); }
function hud() { requestAnimationFrame(buttons);
  counters(shown); const n = owned().length;
  $('count').innerHTML = `${n}<span class="word"> of ${ORDER.length} birds</span>${rares_(S) ? ` <b class="rares" aria-label="${rareText(rares_(S))}">+${rares_(S)}</b>` : ''}`;
  { const c = $('holos'), t = rares.likely(); c.innerHTML = rares.hologram(rares.holo()); c.dataset.tip = t; c.setAttribute('aria-label', `${rares.holo()} ${rares.holo() === 1 ? 'hologram' : 'holograms'}. ${t}`); }
  $('openBirds').setAttribute('aria-label', `${n} of ${ORDER.length} birds${rares_(S) ? `, ${rareText(rares_(S))}` : ''}: open the bird list`);
  $('combo').hidden = times() === 1; $('combo').innerHTML = times() > 1 ? `<span><span class="word">${S.streak} in a row: </span>×${times()}</span>` : '';
  $('chances').hidden = !S.mood; $('left').innerHTML = S.mood === 5 ? 'Last chance' : `${6 - S.mood} chances<span class="word"> left</span>`;
  $('pips').replaceChildren(...[1, 2, 3, 4, 5].map(i => { const e = document.createElement('i'); e.className = i <= 6 - S.mood ? 'on' : ''; return e; }));
  $('who').textContent = S.name || 'Player'; $('whoKey').textContent = S.key || ''; $('whoBadge').innerHTML = stack(rank(S), S.sets, S.years || {}) + emblem(S.name);
  const here = ORDER.filter(i => view().b[i]?.own), s = shopOf(view()); here.forEach(id => need(id).catch(() => say(LOST))); for (const k of [sitter(s), s.feeder && 'feeder', parked(s), s.sheikh && 'sheikh', (s.canoe || s.glider || s.didge) && 'canoe']) if (k) prop(k).catch(() => {}); for (const k of days.KEPT) if (s[k]) days.ready(k).catch(() => {}); hang(); dressAll();
  const guest = guestOf(view()), hit = id => {
    const b = document.createElement('button'), w = spotFor(id); b.setAttribute('aria-label', cap(titled(id)));
    b.style.cssText = `left:${w[0] / 19.2}%;top:${w[1] / 10.8}%;width:max(44px,${w[2] * (shiny(id) ? 430 : 330) / 19.2}%);aspect-ratio:1.1`;
    b.dataset.id = id; b.onclick = () => { const r = b.getBoundingClientRect(); Sound.bird(id); offer(id, { x: r.left + r.width / 2, top: r.top + Math.min(20, r.height * .12), bottom: r.bottom }); if (view().b[id]?.alive && diner?.id !== id && hawk !== id) act(id, pick(['flap', 'feed'])); };
    return b;
  };
  $('hits').replaceChildren(...days.hits(), ...(visit || !s.didge ? [] : [didgeHit()]), ...(visit ? [] : [s.sheikh && 'sheikh', sitter(s)].filter(Boolean).map(betHit)), ...here.filter(id => id !== guest && !starsOf(view()).includes(id)).sort((a, b) => nest(b)[2] - nest(a)[2]).map(hit)); followSheikh(); // people under the birds, so a bird in front of them can still be pressed
  if (s.feeder && !visit) { const b = document.createElement('button'); b.id = 'feederHit'; b.setAttribute('aria-label', 'Bird feeder: choose which bird stays here'); b.title = 'Choose a bird for the feeder'; b.onclick = () => { if (guest) Sound.bird(guest); feederCard(); }; $('hits').append(b); } else if (guest) $('hits').append(hit(guest));
  if (s.deluxe) $('hits').append(...starsOf(view()).map((id, n) => { if (id) return hit(id); if (visit) return null; const b = document.createElement('button'), [x, y] = STANDS[n]; b.className = 'stand'; b.setAttribute('aria-label', `Deluxe bird stand, place ${n + 1}: choose a bird`); b.title = 'Choose a bird to stand here'; b.style.cssText = `left:${x / 19.2}%;top:${y / 10.8}%;width:max(44px,7%);height:max(44px,7%)`; b.onclick = () => feederCard(n); return b; }).filter(Boolean));
  $('hits').append(...rares.eggHits(), ...(visit ? [] : [poachHit()]));
  $('tray').replaceChildren(...TIERS.map((t, i) => {
    const k = i + 1, slot = document.createElement('div'), b = document.createElement('button'), birds = inTier(k).length, open = birds && unlocked(k), { look } = costs(k), can = open && S.seeds >= look; b.disabled = !can; b.className = 'pair' + (S.use === k && can ? ' on' : '');
    b.innerHTML = `<img src="scenes/cut${k}.webp" alt=""><b><span class="key" aria-hidden="true">${k}</span>${t.name}</b><span class="had" aria-label="${homed(k)} of ${SIZE[i]} birds in the landscape"><strong>${homed(k)}</strong>/${SIZE[i]}</span><small>${!unlocked(k) ? `Needs ${NEED} in tier ${i}` : !birds ? 'Coming soon' : !look ? 'Free to use' : can ? seedsText(look) + ' a look' : 'Needs ' + seedsText(look)}</small>`;
    b.onclick = () => turn(k); const a = document.createElement('button'), out = baited(k), full = open && !prey(k).length; a.className = 'bait' + (out ? ' out' : ''); a.disabled = out || full || !open || S.seeds < baitCost(k);
    if (full && year?.places[k]) { a.disabled = false; a.className = 'bait year'; a.textContent = 'A big year'; const pb = S.years?.[k] | 0; if (pb) { const m = document.createElement('i'); m.className = 'pb' + (pb >= birds ? ' all' : ''); m.textContent = `PB:${pb}`; a.append(m); a.setAttribute('aria-label', `A big year, personal best ${pb} of ${birds}`); } a.title = `A big year: name all ${birds} birds as the seasons go by${pb ? `. Your personal best is ${pb}` : ''}`; a.onclick = () => bigYear(k); slot.append(b, a); return slot; } // every bird of the tier is here and alive
    a.innerHTML = `${bait(k)}<span>${out ? 'Bait is out' : full ? 'All are alive' : `Bait, ${seedsText(baitCost(k))}`}</span>`; a.title = `${BAIT[i]}: your next look finds a bird ${open && !away(k).length ? 'you haven’t brought to life' : 'that isn’t in your landscape'}`; a.onclick = () => buyBait(k); slot.append(b, a); return slot;
  }));
}
// The bait gets better with each tier. The pictures come from art3d/bait.py.
const BAIT = ['Broken worm', 'Worm', 'Strong worm', 'Bucket of worms', 'Worm ray gun'], bait = k => `<i class="worm w${k}" style="background-position-x:${(k - 1) * 25}%"></i>`;
// Bait makes the next look through that pair find a bird that isn't in the landscape. It works once, then can be bought again.
const baitCost = tier => 50 * tier, away = tier => inTier(tier).filter(i => !B(i).own), baited = tier => !!S.bait?.[tier] && prey(tier).length > 0;
// what the bait finds: birds that aren't in the landscape, or once they all are, the ones not brought to life yet
const prey = tier => { const a = away(tier); return a.length ? a : inTier(tier).filter(i => !B(i).alive); };
function buyBait(k) {
  if (busy || S.over || !inTier(k).length || !unlocked(k) || baited(k) || !prey(k).length || S.seeds < baitCost(k)) return;
  S.bait = { ...S.bait, [k]: true }; change(-baitCost(k), $('seeds')); const waiting = prey(k).includes(S.open), home = !away(k).length;
  say(`<b>The bait is out.</b> ${waiting ? 'After the bird you left waiting, the' : 'Your'} next look through the ${TIERS[k - 1].name.toLowerCase()} will find a bird ${home ? 'you haven’t brought to life yet' : 'that isn’t in your landscape'}.`);
  $('tray').children[k - 1].querySelector('.pair').focus({ preventScroll: true });
}
const say = html => { $('toast').innerHTML = html; }; // only ever our own text
function offer(id, at) { // a small pop up by the bird that was pressed: look at it closely, or change a rare one back and forth. Pressing anywhere else closes it
  const p = $('pop'), row = document.createElement('div'), b = (t, f) => { const e = document.createElement('button'); e.textContent = t; e.onclick = f; row.append(e); }; p.textContent = cap(titled(id)); b('See it big', () => { hush(); rares.open(id); }); if (B(id).rare && !visit) b(B(id).plain ? 'Make it rare' : 'Make it normal', () => { rares.turnBack(id); offer(id, at); });
  const n = visit ? -1 : starsOf(S).indexOf(id); if (n >= 0) b('Choose another', () => { hush(); feederCard(n); }); p.append(row); p.hidden = false; p.style.animation = 'none'; void p.offsetWidth; p.style.animation = '';
  const s = $('stage').getBoundingClientRect(), w = p.offsetWidth, h = p.offsetHeight, mid = at.x - s.left, x = Math.min(innerWidth - s.left - w - 8, Math.max(8 - s.left, mid - w / 2)), top = at.top - s.top - h - 8, under = top + s.top < headH + 4; p.classList.toggle('under', under); p.style.left = x + 'px'; p.style.top = (under ? at.bottom - s.top + 10 : top) + 'px'; p.style.setProperty('--x', Math.min(w - 16, Math.max(16, mid - x)) + 'px');
}
const hush = () => { $('pop').hidden = true; };
addEventListener('pointerdown', e => { if (!e.target.closest?.('#pop')) hush(); }, true);
const GLOOM = ['', '<b>Night has fallen.</b> A right answer brings back the sun.', '<b>It’s dark and raining.</b> Each right answer clears the weather a little.', '<b>A storm has hit.</b> Each right answer calms it a little.', '<b>The land has dried up.</b> Each right answer helps it recover.', '<b>Everything is burning.</b> One more wrong answer ends the game, and a right one puts the fire out.'];
function welcome() {
  const gift = owed(); if (gift) hud(); const n = owned().length, N = ORDER.length;
  const laid = rares.eggs(); say(gift || (S.mood ? GLOOM[S.mood] : laid.length ? `<b>${laid.length === 1 ? `Your rare ${BIRDS[laid[0]].name} has laid an egg.` : `${laid.length} of your rare birds have laid eggs.`}</b> Press ${laid.length === 1 ? 'it' : 'one'} to crack it open. ${laid.length === 1 ? 'It’ll be' : 'They’ll be'} gone tomorrow.` : waiting() ? `<b>Your bet of ${seedsText(waiting().n)} is waiting.</b> Press ${WHO[waiting().who] || 'the birdwatcher'} to answer it.` : !n ? 'Something is moving in the hedge. What will you look through?' : alive().length === N ? `<b>You’ve brought all ${N} birds to life.</b> Keep looking so you don’t forget them.` : n === N ? `<b>All ${N} birds have moved in.</b> Write a bird’s name to bring it to life.` : 'What will you look through?'));
}

/* ---------- a big year: see year.js. S.years[tier] is the most birds named in one, and it survives a restart. S.flew[tier] is the birds that got away last time, for a practice year ---------- */
const PRACTICE = 500;
const year = BigYear({ $, read, write, BIRDS, PHOTOS, Sound, still, cap, shuffle, pick, paint, pose, act, REST, art, need, album, unpack, inTier, all: ORDER, letters: s => letters(s), far: (a, b) => far(a, b), above: (tier, n) => above(tier, n), best: k => S.years?.[k] || 0, crowd: k => CROWD[k], crowned: k => !!B(CROWD[k]).rare, crown: k => crown(k), rareFace: (c, id) => need(id).then(() => rares.face(c, id)).catch(() => {}), flash: e => rares.flash(e), record: (k, n) => { S.years = { ...S.years, [k]: n }; save(); }, PRACTICE, eases: k => EASES.includes(k), seeds: () => S.seeds, flew: k => (Array.isArray(S.flew?.[k]) ? S.flew[k] : []).filter(i => BIRDS[i]?.tier === k), keep: (k, L) => { S.flew = { ...S.flew, [k]: [...L] }; save(); }, pay: () => { if (S.seeds < PRACTICE) return false; change(-PRACTICE, $('chip')); return true; }, face: (cell, id) => latest(cell, id), home: () => home() });
const ripe = k => unlocked(k) && inTier(k).length > 0 && inTier(k).every(i => B(i).own && B(i).alive);
function bigYear(k) { if (busy || S.over || visit || !ripe(k)) return; Sound.hush(); year.start(k); }

/* ---------- days out, and the things that go with them: see days.js ---------- */
const days = Days({ $, still, cap, cel, art, REST, BIRDS, Sound, unpack, load, S: () => S, view: () => view(), visiting: () => !!visit, need: id => need(id), paint: (...a) => paint(...a), flight: (...a) => flight(...a), change: (...a) => change(...a), save: () => save(), say: t => say(t), near: () => near(), sheet: (...a) => sheet(...a), seedsText: n => seedsText(n), price: k => price(k), owned: () => owned(), portrait: (...a) => portrait(...a), hud: () => hud(), tintOf: k => trial?.k === k ? trial.hex : tintOf(k), sitter: s => sitter(s), weather: () => weather(), gloom: () => dim(gloomy()), wake: () => { dirty = true; },
  high: () => high, wide: () => wide, seen: s => onShow(s), posted: i => posted(i), stars: (c, now, lit) => drawStars(c, now, lit), starred: () => starsOf(view()), shop: () => shopOf(S), showing: () => $('scope').hidden && !document.querySelector('.sheet:not([hidden])'), free: () => $('scope').hidden && $('start').hidden && !busy && !visit && !year.on && !document.querySelector('.sheet:not([hidden])'), idle: i => art[i] && !acts[i] && diner?.id !== i && hawk !== i && landing?.id !== i && settling?.id !== i && leaving?.id !== i && !posted(i) && days.aboard() !== i && !swirl?.ids.has(i), lookAt: x => { see(x); }, look: k => { see(days.middle(k)); } });
const nest = id => days.nest(id);
/* ---------- the poacher: he always stands at the edge of the landscape, and pressing him opens Peck the poacher (peck.js, made by art/peck.py) ----------
   S.peck = { won, team, plans, odds }, emptied by a restart. The birds who fight are the ones in the landscape, and none is ever lost. Battles never touch the streak, the weather or a bird's history */
const POACH = { x: -200, y: 930, h: 205 }, poachPic = new Image(); poachPic.onload = () => { dirty = true; }; poachPic.src = POACHER.pic;
const poaching = () => !!peck?.on; let peck = null, freed = [];
function drawPoacher(c) { if (!poachPic.width) return; const k = POACH.h / POACHER.h, { x, y } = POACH; c.fillStyle = 'rgba(20,32,10,.34)'; c.beginPath(); c.ellipse(x + 10, y - 2, 40, 8, 0, 0, 7); c.fill(); c.imageSmoothingQuality = 'high'; c.drawImage(poachPic, x - POACHER.x * k, y - POACH.h, POACHER.w * k, POACH.h); }
function poachHit() { const b = document.createElement('button'); b.id = 'poachHit'; b.setAttribute('aria-label', 'The poacher: play Peck the poacher'); b.title = 'Peck the poacher'; b.style.cssText = `left:${POACH.x / 19.2}%;top:${POACH.y / 10.8}%;width:max(44px,${80 / 19.2}%);height:max(44px,${POACH.h * .78 / 10.8}%)`; if (!S.peck?.met) b.innerHTML = '<i aria-hidden="true">!</i>'; b.onclick = poach; return b; }
const caught = (k, rare) => ORDER.filter(i => BIRDS[i].tier === k && !(rare ? prized(i) || B(i).rare : B(i).own)); // what can be in his cage: birds of the tier the player doesn't have, never a crowd favourite's rare form
function poach() {
  if (visit || busy || poaching() || S.over) return; hush();
  peck ||= Peck({ host: $('peck'), on: false, seeds: () => S.seeds, pay: n => { S.seeds = Math.max(0, S.seeds + n); shown = S.seeds; save(); }, save: () => S.peck ||= {}, keep: () => save(), missing: caught, cage: (k, rare) => pick(caught(k, rare)) || null,
    owned: () => ORDER.filter(i => B(i).own).flatMap(i => B(i).rare ? [[i, 0], [i, 1]] : [[i, 0]]), win: (l, id, rare) => { // a level won for the first time. The seeds are paid by pay()
      let t = ''; if (id) { freed.push(id); if (rare) rares.win(id); else { S.b[id] = { ...B(id), own: true, paid: 0, alive: false, when: Date.now() }; if (prizeFor(id)) S.prize = id; } t = `<p>It moves into your landscape${rare ? '' : '. Write its name next time you see one to bring it to life'}.</p>`; }
      if (!l.night) { S.holo = (S.holo | 0) + 1; t += '<p>You found a hologram too, so rare birds are a little likelier.</p>'; } return t; },
    leave: () => { peck.on = false; peck.close(); sheet('', false); hud(); dirty = true; const id = freed.at(-1), n = new Set(freed).size; freed = []; if (!id) return; pan(id, true); arrive(id); prizeSoon(); say(n > 1 ? `<b>${n} freed birds have moved in</b>, the ${titled(id)} last.` : `<b>The ${titled(id)} is free,</b> and has moved in.`); } });
  $('peck').play = peck; /* for the tests only */ sheet('peck'); peck.on = true; peck.enter();
}
const rares = Rares({ $, prized, unpack, load: u => load(u), still, art, paint, ripples, REST, MOVES, act, pose, cap, titled, shiny, far: (a, b) => far(a, b), need: id => need(id), album: id => album(id), nest: id => nest(id), S: () => S, view: () => view(), visiting: () => !!visit, wares: () => wares.filter(w => w.k).map(w => w.k), prizeFor: id => prizeFor(id), save: () => save(), say: t => say(t), sheet: (...a) => sheet(...a), busy: () => busy, wake: () => { dirty = true; }, worth: () => { if (cur?.mode === 'learn' && !cur.lock) worth(); },
  gain: n => { scatter(n, $('hWheelBox').getBoundingClientRect()); Sound.prize(n); }, arrive: id => { dirty = true; pan(id, true); arrive(id); prizeSoon(); say(`<b>A rare ${BIRDS[id].name} has moved in.</b> Press it to see it big.`); }, started: () => $('start').hidden && !!S.key && !year.on, free: () => $('start').hidden && !year.on && !duel && !document.querySelector('.sheet:not([hidden])') });

/* ---------- choosing the next bird ---------- */
// Each bird has a level (know) and a turn when it is due again. Right answers without hints raise the level, so the
// wait grows; a wrong answer brings it back after one or two other birds. A new bird appears only when nothing is due.
// Every fifth question ignores all that and picks any bird in the tier, each equally likely.
// While birds are missing from the landscape, at least one question in every six is about a missing one. Bait does it at once.
const SURPRISE = 5, WITHIN = 6;
const WAIT = [3, 5, 9, 16, 28, 50, 90], level = id => B(id).know ?? (B(id).alive ? 3 : B(id).right ? 1 : 0);
function plan(id, right, hinted) { // call once S.turn has moved on to this question
  const b = S.b[id], was = level(id), fresh = b.know === undefined && !b.right;
  if (right && S.turn % SURPRISE === 0 && b.due > S.turn) return; // a surprise answered early doesn't change its place in the order
  if (!right) { b.know = was >> 1; b.gap = b.gap === 2 ? 3 : 2; } // not every other question if it keeps being missed
  else {
    b.know = fresh || hinted ? was : Math.min(WAIT.length - 1, was + 1); // the first right answer may be a guess
    const learning = ORDER.filter(i => i !== id && B(i).seen && BIRDS[i].tier === BIRDS[id].tier && level(i) < 2).length;
    b.gap = b.know ? WAIT[b.know] + (b.know > 1 ? Math.round((Math.random() - .5) * WAIT[b.know] * .3) : 0) : WAIT[0] + Math.min(2, Math.ceil(learning / 2));
  }
  b.due = S.turn + b.gap;
}
function choose(tier) {
  const all = inTier(tier), missing = all.filter(i => !B(i).own), bait = baited(tier), food = prey(tier);
  if (S.open && BIRDS[S.open]?.tier === tier && !(bait && !food.includes(S.open))) return S.open; // leaving a question doesn't dodge it, unless bait is out
  const force = bait || missing.length && (S.since?.[tier] || 0) >= WITHIN - 1, L = (bait ? food : force ? missing : all).filter((i, _, a) => a.length === 1 || i !== last), now = S.turn + 1, late = i => (now - (B(i).due || 0)) / (B(i).gap || WAIT[level(i)]);
  if (!force && now % SURPRISE === 0) return pick(L);
  const old = L.filter(i => B(i).seen), due = old.filter(i => (B(i).due || 0) <= now).sort((a, b) => (B(b).missed ? 1 : 0) - (B(a).missed ? 1 : 0) || late(b) - late(a));
  if (due.length) return due[0];
  const unseen = L.filter(i => !B(i).seen); if (!unseen.length) return old.sort((a, b) => (B(a).due || 0) - (B(b).due || 0))[0];
  const w = unseen.map(i => BIRDS[i].uk ** .3); let r = Math.random() * w.reduce((a, b) => a + b, 0); // commoner birds tend to come first
  return unseen.find((_, i) => (r -= w[i]) <= 0) || unseen[0];
}

/* ---------- through the lenses ---------- */
let cur = null; // {id, mode:'learn'|'quiz', kind:'pick'|'type', wrong, letters, fact, lock}
const FIRST = 'somerset-birds-photo-first'; let photoFirst = read(FIRST, false) === true; // set in the menu: questions open with a real photo, not the painting
let quiz = null, photoAt = -1, busy = false, runId = 0;
const bc = $('bird').getContext('2d');
function drawBird(now) {
  const d = BIRDS[cur.id], u = 2.25 * (d.zoom || 1);
  bc.clearRect(0, 0, 1300, 890);
  const g = bc.createRadialGradient(0, 0, 0, 0, 0, 1); // contact shadow
  bc.save(); bc.translate(650, 890 * d.feet + 4); bc.scale(110, 11); g.addColorStop(0, 'rgba(0,0,0,.42)'); g.addColorStop(1, 'rgba(0,0,0,0)'); bc.fillStyle = g; bc.fillRect(-1, -1, 2, 2); bc.restore();
  if (cur.mode === 'rare') { const k = cur.seen ? (now - cur.seen) / 2600 : 1; rares.big(bc, cur.id, 1300, 890, 890 * Math.min(.9, d.feet + .02), now, { room: .8, p: pose(cur.id, now), flash: k < 1 && !still.matches ? 2.6 * (1 - k) ** 1.5 : 0 }); return; }
  paint(bc, cur.id, 650, 890 * d.feet, u, cur.flip, cur.happy || cur.live ? pose(cur.id, now) : REST);
}
const FX = {
  1: '<g fill="none" stroke="#eef6f4" stroke-opacity=".5" stroke-width="2.4"><path d="M1130 205l-58 34-20 52-70 30M1130 205l-40-62-10-60M1130 205l74 40 40 70M1130 205l52-54M1130 205l-6 78 26 60-12 70M1072 239l30 38 48 8M1090 143l54-6 36 18"/></g>',
  2: '<g fill="#2f5a22" fill-opacity=".9"><path d="M40 900q40-190 150-250-10 120-150 250M150 900q20-130 130-180-20 100-130 180M1290 900q-70-150-190-190 40 120 190 190"/></g>',
  3: '<g fill="#fff" fill-opacity=".22" stroke="#fff" stroke-opacity=".45" stroke-width="2"><circle cx="250" cy="230" r="17"/><circle cx="300" cy="640" r="11"/><circle cx="1040" cy="190" r="13"/><circle cx="1120" cy="560" r="19"/><circle cx="180" cy="420" r="9"/></g>',
  4: '<g fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3"><path d="M590 385h-30v30M710 385h30v30M590 505h-30v-30M710 505h30v-30"/></g><text x="120" y="800" fill="#fff" fill-opacity=".85" font-size="28" font-weight="600" font-family="Gabarito,sans-serif">1/500  f/5.6</text>',
  5: '<g fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="4"><path d="M190 130h-60v60M1110 130h60v60M190 760h-60v-60M1110 760h60v-60"/></g><circle cx="170" cy="175" r="11" fill="#ff3b30"/><text x="192" y="185" fill="#fff" font-size="28" font-weight="800" font-family="Gabarito,sans-serif">REC</text><text x="960" y="735" fill="#fff" font-size="28" font-weight="600" font-family="Gabarito,sans-serif">1,200 mm</text>'
};
function lens(id) { $('bg').src = art[id].bg; $('bg').dataset.bird = id; $('tierFx').innerHTML = FX[S.use]; $('two').hidden = S.use > 3; $('one').hidden = S.use < 4; setPhoto(-1); drawBird(performance.now()); }
/* Help with a rare bird is paid for in two steps, one after the other, for that bird only: dashes for its letters in place of the empty box, then its real photos. S.clue = { id, n: steps paid }, kept until the bird is answered, so leaving or reloading doesn't lose them. */
const CLUES = [5000, 10000], clues = () => S.clue?.id === cur?.id ? S.clue.n : 0, barred = () => cur?.mode === 'rare' && !cur.lock && clues() < 2;
function unlock() { // the first press asks, the second pays
  const n = clues(), cost = CLUES[n];
  if (S.seeds < cost) { $('msg').textContent = `${n ? 'Real photos' : 'Dashes'} cost ${seedsText(cost)}. You have ${S.seeds.toLocaleString('en-GB')}.`; return; }
  if (!cur.sure) { cur.sure = true; setPhoto(-1); $('msg').textContent = n ? 'The photos are for this bird only.' : 'You’ll see a dash for each letter of its name.'; return; }
  cur.sure = false; S.clue = { id: cur.id, n: n + 1 }; $('msg').textContent = ''; change(-cost, $('real')); save(); if (n) setPhoto(0); else { dashes(); setPhoto(-1); }
}
function dashes() { cur.kind = 'type'; cur.text = $('guess').value = ''; $('blank').hidden = true; $('type').hidden = false; slots(); if (matchMedia('(hover:hover)').matches) $('guess').focus({ preventScroll: true }); }
function setPhoto(i) {
  if (barred()) i = -1;
  const L = PHOTOS[cur.id] || []; photoAt = i; const p = L[i];
  $('photo').hidden = !p; $('credit').hidden = !p; $('bird').hidden = !!p; $('bg').hidden = !!p;
  if (p) { const id = cur.id, now = () => cur?.id === id && photoAt === i; $('photo').removeAttribute('src'); album(id).then(u => { if (now()) $('photo').src = u[i]; }, () => { if (now()) { setPhoto(-1); $('real').textContent = 'Photo didn’t load. Try again'; } }); $('photo').style.objectPosition = p.pos || ''; const c = $('credit'); c.textContent = `Photo: ${p.by}, `; const a = document.createElement('a'); a.href = p.page; a.textContent = p.lic; c.append(a); }
  for (const b of [$('real'), $('real2')]) { b.hidden = !L.length || cur.mode === 'quiz'; b.innerHTML = (i < 0 ? 'Show real photo' : i < L.length - 1 ? 'Next photo' : 'Back to the painting') + ' <span class="key" aria-hidden="true">→</span>'; }
  if (barred()) { const n = clues(), cost = seedsText(CLUES[n]); $('real').hidden = n && !L.length; $('real').textContent = cur.sure ? `Pay ${cost}?` : `${n ? 'Unlock real photos' : 'Show dashes'}, ${cost}`; }
}
const turnPhoto = by => { const n = (PHOTOS[cur.id] || []).length + 1; if (n > 1) setPhoto((photoAt + 1 + by + n) % n - 1); };
function noise(id) { // the bird's call: a button, and the credit for the recording
  const s = Sound.has(id) && SOUNDS[id]; $('hear').hidden = $('hear2').hidden = $('scredit').hidden = !s;
  if (s) { const c = $('scredit'), a = document.createElement('a'); c.textContent = `Sound: ${s.by}, `; a.href = s.page; a.textContent = s.lic; c.append(a); }
}
$('hear').onclick = $('hear2').onclick = () => { if (!cur) return; if (Sound.calling) Sound.hush(); else Sound.bird(cur.id); };
$('real').onclick = $('real2').onclick = () => barred() ? unlock() : turnPhoto(1);

async function reveal(id, first, met) { // met is called as soon as the bird can be seen
  const run = ++runId, go = still.matches ? 0 : 1; busy = true;
  const scope = $('scope'), view = $('view'), anims = [];
  const an = (el, kf, o) => { const a = el.animate(kf, { fill: 'both', easing: 'ease-in-out', ...o }); anims.push(a); return a; };
  const focus = ms => an(view, [{ filter: 'blur(22px)', transform: 'scale(1.08)' }, { filter: 'blur(9px)', transform: 'scale(1.02)', offset: .55 }, { filter: 'blur(0)', transform: 'none' }], { duration: ms });
  const skip = () => anims.forEach(a => a.finish()); addEventListener('pointerdown', skip, { once: true });
  if (go && first && S.use < 4) { // 2 seconds: spot it, raise the binoculars, focus
    scope.hidden = true; guest = id; dirty = true; pan(id); $('dock').hidden = true;
    $('low').src = `scenes/hands-low-${S.use}.webp`; $('up').src = `scenes/hands-up-${S.use}.webp`;
    await Promise.race([Promise.all([$('low').decode(), $('up').decode()]).catch(() => {}), wait(2500)]);
    const w = nest(id), st = $('stage'); st.style.transformOrigin = `${w[0] / 19.2}% ${w[1] / 10.8}%`;
    an(st, [{ transform: 'none', filter: 'blur(0)' }, { transform: 'scale(2.1)', filter: 'blur(5px)' }], { delay: 350, duration: 900 });
    an($('low'), [{ opacity: 1, transform: 'translateY(100%)' }, { opacity: 1, transform: 'none', offset: .55 }, { opacity: 1, transform: 'translateY(-6%) scale(1.12)', offset: .85 }, { opacity: 0, transform: 'translateY(-10%) scale(1.2)' }], { duration: 850 });
    an($('up'), [{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'scale(.95)', offset: .35 }, { opacity: 1, transform: 'scale(1.5)', offset: .85 }, { opacity: 0, transform: 'scale(1.75)' }], { delay: 650, duration: 650 });
    await anims[2].finished.catch(() => {}); if (run !== runId) return;
    scope.hidden = false; an(scope, [{ opacity: 0 }, { opacity: 1 }], { duration: 160 }); await focus(700).finished.catch(() => {});
    guest = null; $('dock').hidden = false;
  } else { scope.hidden = false; met?.(); if (go) await focus(500).finished.catch(() => {}); }
  removeEventListener('pointerdown', skip); anims.forEach(a => a.cancel()); busy = false;
}

/* ---------- asking ---------- */
const letters = s => s.toLowerCase().replace(/[^a-z]/g, ''); // capitals count too, as in Canada goose
function ask(id, mode, kind) {
  const d = BIRDS[id];
  cur = { id, mode, kind, wrong: 0, given: new Set(), fact: false, lock: false, text: '', live: B(id).alive && mode === 'learn', flip: mode === 'quiz' && Math.random() < .5 };
  $('q').hidden = false; $('done').hidden = true; $('msg').textContent = ''; $('hintText').hidden = true; $('hintText').textContent = '';
  $('where').textContent = mode === 'quiz' ? `Lives: ${quiz.lives}` : ''; if (mode === 'learn') worth(); record();
  $('ask1').textContent = kind === 'type' ? 'What’s this bird called?' : 'Which bird is this?';
  $('hint').hidden = mode !== 'learn'; $('hint').disabled = false; $('hint').innerHTML = `${times() > 1 ? 'Hint, ends your streak' : 'Hint'} <span class="key" aria-hidden="true">H</span>`;
  $('opts').hidden = kind === 'type'; $('type').hidden = $('check').hidden = kind !== 'type'; $('skip').hidden = kind !== 'type' || mode !== 'learn';
  $('scope').classList.remove('nine'); $('scope').classList.toggle('rare', mode === 'rare'); $('blank').hidden = kind !== 'blank'; if (kind === 'blank') { cur.live = true; $('blankIn').value = ''; $('check').hidden = $('skip').hidden = false; $('opts').hidden = true; $('where').textContent = 'You can’t lose anything here'; $('ask1').textContent = 'A rare bird! What is it?'; $('streak').hidden = true; } $('skip').textContent = kind === 'blank' ? 'I don’t know' : 'Skip';
  if (kind === 'pick') choices([d.name, ...shuffle([...d.like]).slice(0, 3)]);
  else if (kind === 'type') { $('guess').value = ''; slots(); }
  hud(); lens(id); noise(id); Sound.hush();
  if ((mode === 'quiz' || photoFirst && mode !== 'rare') && (PHOTOS[id] || []).length) setPhoto(Math.floor(Math.random() * PHOTOS[id].length));
}
function choices(names) {
  $('opts').replaceChildren(...shuffle(names).map((n, i) => { const e = document.createElement('button'); e.dataset.name = n; e.innerHTML = `<span class="key" aria-hidden="true">${i + 1}</span><span>${cap(n)}</span>`; e.onclick = () => answer(n, e); return e; }));
}
function nine(names) { // the second hint on a written question: nine names to pick from, look-alikes first, then others from its tier
  const d = BIRDS[cur.id], near = shuffle([...d.like]), more = shuffle(inTier(d.tier).map(i => BIRDS[i].name)).filter(n => n !== d.name && !near.includes(n));
  cur.nine = true; choices(names || [d.name, ...near, ...more].slice(0, 9)); $('scope').classList.add('nine'); $('opts').hidden = false; $('type').hidden = $('check').hidden = true; $('hintText').hidden = true; $('msg').textContent = '';
  $('ask1').textContent = 'Which of these is it?'; $('opts').firstChild.focus({ preventScroll: true });
}
const hinted = () => cur.given.size + (cur.fact ? 1 : 0) + (cur.nine ? 1 : 0); // how many hints this question has used
function free() { const n = letters(BIRDS[cur.id].name); return [...n].map((_, i) => i).filter(i => !cur.given.has(i)); }
function slots() {
  const name = BIRDS[cur.id].name, L = letters(name), t = cur.text, fr = free(); let k = 0;
  const box = $('slots'); box.querySelectorAll('.w').forEach(e => e.remove());
  for (const part of name.split(' ')) {
    const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
    for (const ch of part) { const i = document.createElement('i'); if (!/[a-z]/i.test(ch)) { i.className = 'h'; i.textContent = ch; } else { const g = cur.given.has(k), f = fr.indexOf(k); i.textContent = g ? L[k] : t[f] || ''; i.className = g ? 'g' : f === t.length ? 'c' : ''; k++; } w.append(i); }
    box.insertBefore(w, $('guess'));
  }
}
$('guess').oninput = e => { cur.text = letters(e.target.value.toLowerCase()).slice(0, free().length); e.target.value = cur.text; $('msg').textContent = ''; slots(); };
$('guess').onfocus = () => $('slots').classList.add('on'); $('guess').onblur = () => $('slots').classList.remove('on');
$('guess').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('check').click(); } };
$('check').onclick = () => {
  if (busy || cur.lock) return; if (cur.mode === 'rare') return rareCheck(); const L = letters(BIRDS[cur.id].name), fr = free(), g = [...L].map((c, i) => cur.given.has(i) ? c : cur.text[fr.indexOf(i)] || '').join('');
  if (g.length < L.length) { $('msg').textContent = 'Fill in every letter first.'; $('guess').focus(); return; }
  if (g !== L && far(g, L) <= (L.length > 7 ? 2 : 1)) { $('msg').textContent = 'Nearly. Check your spelling.'; $('guess').focus(); return; }
  answer(g === L ? BIRDS[cur.id].name : g, null);
};
function far(a, b) { let p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = q; } return p[b.length]; }
// Each right written answer for a bird pays 2 seeds less than its last one, down to the multiple choice prize.
const FADE = 2, wrote = id => B(id).wrote ?? (B(id).alive ? Math.max(1, B(id).right - 1) : 0); // older saves: worked out from right answers
// Right answers in a row without a hint: once there are STREAK of them, the next pays 1.1 times as much, then 1.2, up to MOST.
// A wrong answer, a skip or a hint starts the count again.
const STREAK = 2, MOST = 3, times = () => { const n = S.streak || 0; return n < STREAK ? 1 : Math.min(MOST, (10 + n - STREAK + 1) / 10); };
const reward = () => Math.round(prize() * times() * rares.boost()), prize = () => { const t = tierOf(cur.id), full = cur.kind === 'type' ? Math.max(t.pick, t.type - FADE * wrote(cur.id)) : t.pick, hints = hinted(); return Math.max(Math.ceil(full / 10), Math.round(full * (1 - hints / 3))); };
// A wrong answer takes a fixed number of seeds, plus a small percentage of the bank from tier 2 up.
const loss = id => { const t = costs(BIRDS[id].tier); return t.wrong + Math.round(S.seeds * t.cut / 100); }, SKIPS = .25, skipLoss = id => Math.min(S.seeds, Math.max(1, Math.round(loss(id) * SKIPS))); // a skip costs a quarter of a wrong answer, and never more than the player has
const worth = () => { $('where').textContent = `Right +${reward()}, wrong −${loss(cur.id)}${cur.kind === 'type' ? `, skipped −${skipLoss(cur.id)}` : ''}`; $('streak').hidden = times() === 1; $('streak').textContent = times() > 1 ? `${S.streak} in a row: seeds ×${times()}` : ''; };
// Each bird keeps its last ten results (r right, h right with a hint, w wrong, s skipped) and the seeds its answers won and lost.
const MARK = { r: ['✓', 'right'], h: ['✓', 'right with a hint'], w: ['✕', 'wrong'], s: ['–', 'skipped'] };
function note(id, m, seeds = 0) {
  const b = S.b[id]; b.log = ((b.log || '') + m).slice(-10);
  b.tries = (b.tries || 0) + 1; if (m === 'r' || m === 'h') b.hits = (b.hits || 0) + 1;
  if (seeds > 0) b.won = (b.won || 0) + seeds; else b.lost = (b.lost || 0) - seeds;
  record(true);
}
function record(fresh) {
  const b = B(cur.id), log = b.log || ''; $('hist').hidden = cur.mode !== 'learn';
  $('marks').innerHTML = [...Array(10).keys()].map(i => log[i] ? `<i class="${log[i]}${fresh && i === log.length - 1 ? ' new' : ''}">${MARK[log[i]][0]}</i>` : '<i></i>').join('');
  $('marks').setAttribute('aria-label', log ? 'Last answers, oldest first: ' + [...log].map(m => MARK[m][1]).join(', ') : 'No answers yet');
  $('tally').textContent = b.tries ? `${b.hits || 0} of ${b.tries} right` : log ? 'Not answered yet' : b.seen ? 'No history yet' : 'New bird';
  $('gains').innerHTML = `<span class="won">+${(b.won || 0).toLocaleString('en-GB')} earned</span><span class="lost">−${(b.lost || 0).toLocaleString('en-GB')} lost</span>`;
}
const maxGiven = () => Math.floor(letters(BIRDS[cur.id].name).length / 2);
$('hint').onclick = () => {
  if (busy || cur.lock) return; const d = BIRDS[cur.id], n = letters(d.name), h = $('hintText'); h.hidden = false;
  if (S.streak) { S.streak = 0; save(); }
  if (cur.kind === 'type') { // a random letter, then nine choices
    h.hidden = true; if (cur.given.size) { nine(); $('hint').disabled = true; $('hint').textContent = 'No more hints'; }
    else { cur.given.add(pick(free())); cur.text = ''; $('guess').value = ''; slots(); $('hint').textContent = 'Next hint: nine choices'; if (matchMedia('(hover:hover)').matches) $('guess').focus({ preventScroll: true }); }
    worth(); return;
  }
  if (!cur.fact) { cur.fact = true; h.textContent = d.fact; $('hint').textContent = 'Next hint: a letter'; worth(); return; }
  const next = [0, ...shuffle([...n].map((_, i) => i))].find(i => !cur.given.has(i)); cur.given.add(next);
  { let k = 0; h.textContent = d.fact + '  ' + [...d.name].map(c => /[a-z]/i.test(c) ? (cur.given.has(k++) ? c.toUpperCase() : '_') : c === ' ' ? '\u2003' : c).join(' '); }
  if (cur.given.size >= maxGiven()) { $('hint').disabled = true; $('hint').textContent = 'No more hints'; } else $('hint').textContent = 'Another letter';
  worth();
};
const TURNS = ['', 'night is falling.', 'it’s starting to rain.', 'a storm is coming.', 'the land is drying up.', 'the landscape has caught fire.', 'the fire has taken everything.'];
const EASE = ['The sun is out again.', 'The rain has stopped, but it’s still dark.', 'The storm has passed, but it’s still raining.', 'The land is green again, but a storm is blowing.', 'The fire is out, but the land is dry.'];
async function answer(n, btn, skipped = false) { // skipping a written question is a wrong answer in every way but one: it costs a quarter of the seeds (SKIPS)
  if (busy || cur.lock) return; const { id, mode, kind } = cur, d = BIRDS[id], t = tierOf(id), right = !skipped && n === d.name;
  if (mode === 'quiz') return quizAnswer(right, btn); if (mode === 'duel') return duelAnswer(right, n, btn);
  cur.lock = true; const b = S.b[id] = { ...B(id), seen: 1, missed: !right }; S.turn++; plan(id, right, hinted() > 0); const wrote1 = kind === 'type' && !cur.nine; S.open = null; last = id; let news = '', crisis = false; ended = 0; if (kind === 'type' && !(right && cur.nine)) S.pen = { n: (S.pen?.n | 0) + 1, r: (S.pen?.r | 0) + (right ? 1 : 0) };
  if (right) {
    const earn = reward(); S.streak = hinted() ? 0 : (S.streak || 0) + 1; const woke = wrote1 && !b.alive, calm = S.mood > 0;
    if (wrote1) b.wrote = wrote(id) + 1; b.right++; S.right++; if (woke) b.alive = true; const spare = S.bait?.[d.tier] && !prey(d.tier).length ? baitCost(d.tier) : 0; if (spare) S.bait = { ...S.bait, [d.tier]: false }; // bait left over when every bird is alive is paid back
    news = calm ? EASE[S.mood - 1] : woke ? 'You brought it to life. Look for it in the landscape.' : cur.nine && !b.alive ? 'Write its name next time to bring it to life.' : '';
    note(id, hinted() ? 'h' : 'r', earn); if (btn) btn.className = 'yes'; change(earn + spare, btn || $('slots'), false, 'right');
    if (b.alive && b.own) { cur.happy = true; setPhoto(-1); act(id, 'flap', 150); setTimeout(() => cur?.id === id && act(id, 'feed'), 1700); setTimeout(() => cur?.id === id && act(id, 'look'), 4600); }
  } else {
    if (btn) { btn.className = 'no'; [...$('opts').children].find(e => e.dataset.name === d.name).className = 'yes'; }
    $('msg').textContent = `It’s a ${d.name}.`; const cost = skipped ? skipLoss(id) : loss(id); ended = S.streak || 0; S.streak = 0; note(id, skipped ? 's' : 'w', -Math.min(cost, S.seeds)); const below = cost > S.seeds, dark = S.mood; crisis = change(-cost, $('seeds2'), true, 'wrong');
    news = crisis ? `${below ? 'You’re out of seeds' : dark ? 'That’s another wrong answer' : 'That’s three wrong in a row'}, and ${TURNS[S.over ? 6 : S.mood]}` : S.bad === 2 ? 'That’s two wrong in a row. One more and the weather turns.' : skipped ? 'Skipping costs a quarter of the seeds a wrong answer does, and ends your streak.' : '';
  }
  await wait(right ? 650 : 1300); if (cur?.id !== id) return;
  finish(right, news, crisis);
}
$('skip').onclick = () => { if (busy || cur.lock) return; if (cur.mode === 'learn') answer('', null, true); else if (cur.mode === 'rare') rareDone(false); };
/* A rare bird in the binoculars (rare.js): its name is written in an empty box, and nothing can be lost by it: not seeds, the streak, the weather or the bird's history. */
$('blankIn').oninput = () => { $('msg').textContent = ''; }; $('blankIn').onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); $('check').click(); } };
function rareCheck() {
  const box = cur.kind === 'type' ? $('guess') : $('blankIn'); if (box === $('guess') && cur.text.length < free().length) { $('msg').textContent = 'Fill in every letter first.'; box.focus(); return; }
  const r = rares.judge(cur.id, box === $('guess') ? cur.text : box.value); if (r === 'empty' || r === 'near') { $('msg').textContent = r === 'near' ? 'You’re on the right track. What’s its full name?' : 'Write a name first.'; box.focus(); return; } rareDone(r === 'right');
}
async function rareDone(right) {
  const { id } = cur, d = BIRDS[id]; cur.lock = true; S.wild = ''; S.clue = null; if (right) { cur.won = true; rares.win(id); setPhoto(-1); cur.seen = performance.now(); rares.flash($('view')); act(id, 'flap', 300); } else { $('msg').textContent = `It’s a rare ${d.name}.`; setPhoto(photoAt); } save();
  await wait(right ? 1300 : 1100); if (cur?.id !== id || cur.mode !== 'rare') return; const now = costs(S.use);
  $('q').hidden = true; $('done').hidden = false; $('dName').textContent = right ? `Rare ${d.name}` : `It was a rare ${d.name}`; $('dNews').textContent = right ? 'It’s yours, and it’s free. It’s moving into your landscape.' : 'It flew off, but you may meet it again. You’ve lost no seeds, and your streak is safe.'; $('dNews').hidden = false; $('dNews').className = '';
  $('dStreak').hidden = $('streak').hidden = true; $('dFact').textContent = `${d.fact} ${d.more}`; $('buy').hidden = true; $('homeText').textContent = right ? 'Watch it arrive' : 'Choose what to look through'; $('next').hidden = false; $('next').disabled = S.seeds < now.look; $('nextText').textContent = `${S.use > 3 ? 'Same camera' : 'Same binoculars'}, ${now.look ? seedsText(now.look) : 'free'}`; $('back').focus({ preventScroll: true });
}
let ended = 0; // the streak that has just been lost
function finish(right, news, crisis) {
  const id = cur.id, d = BIRDS[id], t = tierOf(id), b = B(id), now = costs(S.use);
  $('q').hidden = true; $('done').hidden = false; $('dName').textContent = right ? cap(d.name) : `It was a ${d.name}`;
  $('dFact').textContent = `${d.fact} ${d.more}`; $('dNews').textContent = news;
  $('streak').hidden = true; $('dStreak').textContent = right ? times() > 1 ? `${S.streak} in a row. Your next right answer pays ×${times()}${times() === MOST ? ', the most there is' : ''}.` : '' : ended >= STREAK ? `That ends your streak of ${ended}.` : ''; $('dStreak').hidden = !$('dStreak').textContent;
  $('dNews').hidden = !$('dNews').textContent; $('dNews').className = crisis ? 'bad' : '';
  const sell = right && cur.kind === 'pick' && !b.own, can = S.seeds >= t.buy; $('buy').hidden = !sell; $('buy').disabled = !can;
  $('buyText').textContent = (can ? `${seedsText(t.buy)}, leaves you ${S.seeds - t.buy}` : `${seedsText(t.buy)}, you have ${S.seeds}`) + (prizeFor(id) ? `. Wins you ${seedsText(prizeFor(id))}!` : '');
  $('homeText').textContent = crisis ? 'See what’s happening' : 'Choose what to look through';
  $('next').hidden = crisis; $('next').disabled = S.seeds < now.look; $('nextText').textContent = `${S.use > 3 ? 'Same camera' : 'Same binoculars'}, ${now.look ? seedsText(now.look) : 'free'}`;
  $('back').focus({ preventScroll: true });
}
$('buy').onclick = async () => {
  if (busy || $('done').hidden) return; const id = cur.id, t = tierOf(id); if (B(id).own || S.seeds < t.buy) return;
  busy = true; $('buy').disabled = true; const had = S.sets?.[BIRDS[id].tier]; S.b[id] = { ...B(id), own: true, paid: t.buy, alive: false, when: Date.now() }; if (prizeFor(id)) S.prize = id;
  change(-t.buy, $('seeds2')); await wait(still.matches ? 300 : 950); busy = false;
  home(); arrive(id); prizeSoon(); const set = BIRDS[id].tier, won = !had && S.sets?.[set]; const up = BIRDS[id].tier + 1, opens = up < 6 && homed(up - 1) === NEED;
  say(moved = won ? `<b>That’s every tier ${set} bird!</b> You’ve won the ${RAD[set - 1].name.toLowerCase()}, a radioactive badge that stays by your name on the leaderboard for good.` : opens ? `<b>${NEED} birds from tier ${up - 1} have moved in.</b> ${inTier(up).length ? `You can now use the ${TIERS[up - 1].name.toLowerCase()}.` : `The ${TIERS[up - 1].name.toLowerCase()} will open when its birds arrive.`}` : `<b>The ${BIRDS[id].name} has moved in.</b> Next time you see one, write its name to bring it to life.`);
};
async function turn(tier) {
  if (busy || S.over || !inTier(tier).length || !unlocked(tier)) return; const t = costs(tier); if (S.seeds < t.look) return;
  busy = true; S.use = tier; const wild = BIRDS[S.wild] && !B(S.wild).rare ? S.wild : S.open ? '' : rares.meets(); if (wild) return rareTurn(wild); const id = choose(tier); if (!await fetched(id)) { busy = false; return; } if (t.look) { change(-t.look, $('scope').hidden ? $('seeds') : $('seeds2')); await wait(still.matches ? 200 : 600); } busy = false;
  const b = B(id), first = !b.seen;
  if (id !== S.open) { S.since = { ...S.since, [tier]: b.own ? (S.since?.[tier] || 0) + 1 : 0 }; if (S.bait?.[tier] && prey(tier).includes(id)) S.bait = { ...S.bait, [tier]: false }; } // a new question
  S.open = id; save(); ask(id, 'learn', b.own ? 'type' : 'pick');
  await reveal(id, first); if (cur?.id === id && !cur.lock) Sound.bird(id); if (cur?.kind === 'type' && matchMedia('(hover:hover)').matches) $('guess').focus({ preventScroll: true });
}
async function rareTurn(id) { // the look is free. A rare bird left waiting is there the next time, whatever the player looks through
  S.wild = id; save(); if (!await fetched(id)) { busy = false; return; } busy = false; ask(id, 'rare', 'blank'); if (clues()) dashes(); cur.seen = 0; const q = cur; await reveal(id, false, () => { if (cur === q) { cur.seen = performance.now(); rares.flash($('view')); } }); if (cur !== q || cur.lock) return; Sound.bird(id); if (matchMedia('(hover:hover)').matches) (cur.kind === 'type' ? $('guess') : $('blankIn')).focus({ preventScroll: true });
}
$('next').onclick = () => turn(S.use); $('back').onclick = () => home();
function home() { Sound.hush(); runId++; busy = false; const id = cur?.id, won = cur?.won; cur = null; quiz = null; guest = null; $('scope').hidden = true; $('scope').classList.remove('rare'); $('dock').hidden = false; dirty = true; hud(); welcome(); weather(); if (id) pan(id, true); if (won) { arrive(id); say(`<b>A rare ${BIRDS[id].name} has moved in.</b> Press it to see it big.`); } prizeSoon(); if (S.over) setTimeout(gameOver, still.matches ? 600 : 3200); }
$('leave').onclick = () => cur?.mode === 'duel' ? leaveDuel() : home();

/* ---------- prizes: a crowd favourite or an eagle brings seeds when it moves in ----------
   Each bird pays once in a game, so selling it and buying it back wins nothing. The prize waits in S.prize until the
   landscape is on screen, so it can't be lost by closing the page or going straight to the next bird. */
const LOVED = ['kingfisher', 'robin', 'barnowl', 'redkite', 'avocet'], eagle = id => BIRDS[id].name.endsWith(' eagle');
const prizeFor = id => S.prized?.[id] ? 0 : eagle(id) ? 1000 : LOVED.includes(id) ? 500 : 0;
let prizeTimer = 0, moved = '';
function prizeSoon() { clearTimeout(prizeTimer); if (S.prize) prizeTimer = setTimeout(payPrize, landing ? FLY + 250 : 700); }
function payPrize() {
  const id = S.prize, n = BIRDS[id] ? prizeFor(id) : 0; if (!id || visit || S.over || !$('scope').hidden || !$('start').hidden) return;
  if (document.querySelector('.sheet:not([hidden])')) { prizeTimer = setTimeout(payPrize, 700); return; } // wait until the landscape can be seen
  S.prize = ''; if (!n) return save(); S.prized = { ...S.prized, [id]: true }; S.seeds += n; save();
  const name = BIRDS[id].name; say(`<b>${eagle(id) ? `A ${name}!` : `Everyone loves a ${name}!`}</b> It brought you ${seedsText(n)}. ${moved}`); moved = ''; Sound.prize(n); blast(id, n);
}
function blast(id, n) { // seeds burst out of the bird, hang in the air, then stream into the seed bank
  const w = nest(id), st = $('stage').getBoundingClientRect(), u = st.width / 1920, big = n > 500, box = $('chip'), at = box.getBoundingClientRect(), cx = at.left + at.width / 2, cy = at.top + at.height / 2;
  const x = Math.min(innerWidth - 30, Math.max(30, st.left + w[0] * u)), y = Math.min(innerHeight - 60, Math.max(70, st.top + (w[1] - w[2] * 130) * u)), run = ++countRun, start = shown, add = e => { $('bits').append(e); return e; };
  const tag = add(document.createElement('span')); tag.className = 'prize'; tag.innerHTML = `<b>+${n.toLocaleString('en-GB')}</b> ${eagle(id) ? 'Eagle prize' : 'Crowd favourite'}`;
  const half = tag.offsetWidth / 2 + 10, high = y > 230 ? -120 : 60; tag.style.left = Math.min(innerWidth - half, Math.max(half, x)) + 'px'; tag.style.top = y + 'px';
  if (still.matches) { tag.style.transform = `translate(-50%,${high}px)`; shown = S.seeds; hud(); setTimeout(() => tag.remove(), 3000); return; }
  const go = (e, k, o) => e.animate(k, { fill: 'both', ...o }).finished.then(() => e.remove(), () => e.remove());
  go(tag, [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.2)' }, { opacity: 1, transform: `translate(-50%,${high}px) scale(1.25)`, offset: .12 }, { opacity: 1, transform: `translate(-50%,${high}px) scale(1)`, offset: .2 }, { opacity: 1, transform: `translate(-50%,${high}px)`, offset: .85 }, { opacity: 0, transform: `translate(-50%,${high - 24}px)` }], { duration: 3000, easing: 'ease-out' });
  for (let i = 0; i < (big ? 3 : 2); i++) { const e = add(document.createElement('i')); e.className = 'boom'; e.style.left = x + 'px'; e.style.top = y + 'px'; go(e, [{ opacity: 1, transform: 'translate(-50%,-50%) scale(.1)' }, { opacity: 0, transform: 'translate(-50%,-50%) scale(1)' }], { duration: 750, delay: i * 170, easing: 'ease-out' }); }
  const count = big ? 90 : 50, far = Math.min(innerWidth * .4, big ? 330 : 230), first = 1500, gap = big ? 13 : 16;
  for (let i = 0; i < count; i++) {
    const e = add(document.createElement('span')); e.className = 'bit'; e.innerHTML = SEED; const a = i * 2.39996, r = far * (.3 + .7 * Math.sqrt((i + .5) / count)), dx = x + Math.cos(a) * r, dy = y + Math.sin(a) * r * .75 - 30, spin = (Math.random() - .5) * 900, s = .9 + Math.random() * .8;
    go(e, [{ transform: `translate(${x}px,${y}px) scale(.1)`, easing: 'cubic-bezier(.1,.8,.3,1)' }, { transform: `translate(${dx}px,${dy}px) rotate(${spin * .5}deg) scale(${s})`, offset: .32, easing: 'ease-in-out' }, { transform: `translate(${dx + Math.cos(a) * 12}px,${dy + 34}px) rotate(${spin * .7}deg) scale(${s})`, offset: .52, easing: 'ease-in' }, { transform: `translate(${cx}px,${cy}px) rotate(${spin}deg) scale(.5)` }], { duration: first, delay: i * gap });
  }
  const run2 = count * gap; box.animate([{ transform: 'none' }, { transform: 'scale(1.14)' }, { transform: 'none' }], { duration: 230, delay: first - 60, iterations: Math.ceil(run2 / 230) });
  const t0 = performance.now() + first - 60, step = now => { if (run !== countRun) return; const q = Math.min(1, Math.max(0, (now - t0) / run2)); shown = Math.round(start + (S.seeds - start) * q); counters(shown); if (q < 1) requestAnimationFrame(step); else hud(); }; requestAnimationFrame(step);
  setTimeout(() => { if (run === countRun) { shown = S.seeds; hud(); } }, first + run2 + 400); // in case the page was in the background
}

/* ---------- seeds: every gain and loss is shown ---------- */
// The weather: three wrong answers in a row, or running out of seeds, brings night. From then on each wrong answer moves
// it a step nearer to fire, and each right answer a step back. Once it is fine again, the count starts from nothing.
const ROW = 3;
function change(n, from, bad, said) { // said is 'right' or 'wrong' after an answer. Returns true if the weather got worse
  const rect = from.getBoundingClientRect(), old = S.seeds; let crisis = false;
  S.seeds = Math.max(0, old + n);
  if (said === 'right') { S.bad = 0; if (S.mood) S.mood--; }
  if (said === 'wrong') { S.bad = (S.bad || 0) + 1; crisis = S.mood > 0 || old + n < 0 || S.bad >= ROW; if (crisis) { S.bad = 0; if (S.mood === 5) S.over = true; else S.mood++; } }
  save(); if (n) { scatter(n, rect); Sound.seeds(n, bad); } return crisis;
}
let countRun = 0;
function scatter(n, rect) {
  const box = !$('duel').hidden ? $('duelBank') : !$('guesses').hidden ? $('guessBank') : $('scope').hidden ? $('chip') : $('seeds2'), run = ++countRun, start = shown, gain = n > 0, slow = still.matches;
  const at = box.getBoundingClientRect(), cx = at.left + at.width / 2, cy = at.top + at.height / 2, count = Math.min(16, 4 + Math.ceil(Math.abs(n) / 3));
  const tag = document.createElement('span'); tag.className = 'delta ' + (gain ? 'up' : 'down'); tag.textContent = (gain ? '+' : '−') + Math.abs(n); $('bits').append(tag);
  tag.style.left = Math.min(innerWidth - 60, Math.max(60, cx)) + 'px'; tag.style.top = at.bottom + 14 + 'px';
  if (slow) { shown = S.seeds; hud(); setTimeout(() => tag.remove(), 1500); return; }
  tag.animate([{ opacity: 0, transform: 'translate(-50%,-10px) scale(.6)' }, { opacity: 1, transform: 'translate(-50%,0) scale(1.15)', offset: .2 }, { opacity: 1, transform: 'translate(-50%,0)', offset: .75 }, { opacity: 0, transform: `translate(-50%,${gain ? -14 : 26}px)` }], { duration: 1500, delay: gain ? 450 : 0, fill: 'both', easing: 'ease-out' }).finished.then(() => tag.remove(), () => tag.remove());
  for (let i = 0; i < count; i++) {
    const e = document.createElement('span'); e.className = 'bit'; e.innerHTML = SEED; $('bits').append(e); const j = () => Math.random() - .5, turnBy = j() * 900;
    let k, o;
    if (gain) { // from the answer, up in an arc, into the counter
      const x = rect.left + rect.width / 2 + j() * Math.min(rect.width, 260), y = rect.top + rect.height / 2 + j() * 30, mx = (x + cx) / 2 + j() * 200, my = Math.min(y, cy) + Math.abs(y - cy) * .35 + j() * 90;
      k = [{ transform: `translate(${x}px,${y}px) scale(0)` }, { transform: `translate(${x + j() * 70}px,${y - 46 - Math.random() * 30}px) scale(1.25) rotate(${turnBy * .3}deg)`, offset: .25 }, { transform: `translate(${mx}px,${my}px) scale(1.1) rotate(${turnBy * .7}deg)`, offset: .6 }, { transform: `translate(${cx}px,${cy}px) scale(.5) rotate(${turnBy}deg)` }]; o = { duration: 850, delay: i * 38, easing: 'ease-in-out' };
    } else { // burst out of the counter and fall
      const dx = j() * 240, up = 20 + Math.random() * 55, fall = innerHeight * (.35 + Math.random() * .35);
      k = [{ transform: `translate(${cx}px,${cy}px) scale(.6)`, opacity: 1, easing: 'ease-out' }, { transform: `translate(${cx + dx * .45}px,${cy - up}px) scale(1.2) rotate(${turnBy * .4}deg)`, opacity: 1, offset: .28, easing: 'ease-in' }, { transform: `translate(${cx + dx}px,${cy + fall}px) scale(.9) rotate(${turnBy}deg)`, opacity: 0 }]; o = { duration: 1150, delay: i * 14 };
    }
    e.animate(k, { fill: 'both', ...o }).finished.then(() => e.remove(), () => e.remove());
  }
  const delay = gain ? 600 : 60; box.animate(gain ? [{ transform: 'none' }, { transform: 'scale(1.18)' }, { transform: 'none' }] : [0, -7, 7, -5, 5, -2, 0].map(x => ({ transform: `translateX(${x}px)` })), { duration: gain ? 420 : 460, delay });
  const t0 = performance.now() + delay, step = now => { if (run !== countRun) return; const q = Math.min(1, Math.max(0, (now - t0) / 550)); shown = Math.round(start + (S.seeds - start) * q); counters(shown); if (q < 1) requestAnimationFrame(step); }; requestAnimationFrame(step);
  setTimeout(() => { if (run === countRun) { shown = S.seeds; counters(shown); } }, delay + 900); // in case the page was in the background
}

/* ---------- the weather turns when the seeds run out ---------- */
/* The weather as it looks. 0 to 5 are fine, night and the four kinds of bad weather; from 6 on come the sorcerer's 16 looks, spring to winter and in each sunrise, day, sunset and night (SPELL in data.js, pictures in
   scenes/spell.webp). Summer days and nights are the game's own 0 and 1. The dark of three wrong answers or the carnival comes in the season it is. dim() turns a look back into plain fine or night. */
const lookOf = ([s, t]) => s === 1 && t === 1 ? 0 : s === 1 && t === 3 ? 1 : 6 + s * 4 + t, dim = m => m < 6 ? m : (m - 6) % 4 === 3 ? 1 : 0, season = m => m < 6 ? 1 : m - 6 >> 2;
const gloomy = () => { if (visit) return 0; const m = S.mood || (days.dark() ? 1 : 0), w = days.spell(); return m === 1 ? lookOf([w[0], 3]) : m || lookOf(w); };
const MOODS = ['', 'night', 'rain', 'storm', 'drought', 'fire', ...['spring', 'summer', 'autumn', 'winter'].flatMap(s => ['dawn', 'day', 'dusk', 'night'].map(t => `${s}-${t}`))], wc = $('weather').getContext('2d'); let mood = -1, drops = [], bolt = null, nextBolt = 0, wet = false;
// a picture of the landscape, with its grass carried on below it by a mirrored strip, for behind the boxes
const scenery = (src, m = 0) => { const e = document.createElement('div'), I = `<img alt="" src="${src}">`; e.className = 'scenery'; e.innerHTML = `${I}<canvas class="ups" data-m="${m}" width="1920" height="1080"></canvas><p>${I}</p><p class="more">${I}</p><p class="air">${I}</p><canvas class="brim l" hidden></canvas><canvas class="brim r" hidden></canvas><canvas class="under" hidden></canvas>`; return e; };
// the land to the left and right of the picture, for screens wider than it, from art3d/wide.py. Only fetched when there is room for it. Sky and grass are added above and below as for the picture itself
async function brims(e) {
  const C = e.querySelectorAll('.brim'), m = +e.querySelector('.ups').dataset.m, s = onShow(shopOf(view())), [w, h] = WIDE.cell, W = (w - WIDE.over) / 19.2; if (!wide) { C.forEach(c => { c.hidden = true; c.dataset.on = ''; }); return; }
  const side = v => { const get = fresh => portion('scenes/wide.webp', WIDE.files, (m === 11 ? 0 : m === 13 ? 1 : m) * 7 + v, 'image/webp', fresh).then(load); return get().catch(() => get(true)); }; // a browser may still have an older file, whose parts are elsewhere
  const U = e.querySelector('.under'); if (U.hidden && !U.dataset.on) { U.dataset.on = 1; side(6).then(im => { const [w, h] = WIDE.below; U.width = w; U.height = h; U.getContext('2d').drawImage(im, 0, 0); U.style.cssText = `top:${(1382 - h) / 10.8}%;height:${h / 10.8}%;left:${-W}%;width:${w / 19.2}%`; U.hidden = false; }).catch(() => { U.dataset.on = ''; }); } // the ground below the picture, right across
  await Promise.all([...C].map(async (c, i) => {
    const up = i ? (s.cliff ? 3 : 1) : s.hills ? (s.trees ? 5 : 4) : s.trees ? 2 : 0, hex = up === 3 ? tintOf('cliff', s) : up > 3 ? tintOf('hills', s) : '', key = [up, high, hex].join(); if (c.dataset.on === key) return; c.dataset.on = key;
    try {
      const
        [im, sky] = await Promise.all([side(up), high && up > 1 && !i ? side(0) : null]); /* the sky above comes from the plain one, or treetops and towers would be mirrored in it */ if (c.dataset.on !== key) return; const x = c.getContext('2d'); c.width = w; c.height = high + 1382;
      if (high) { x.save(); x.translate(0, high); x.scale(1, -1); x.drawImage(sky || im, 0, 0, w, 76, 0, -1, w, high + 1); x.restore(); } x.save(); x.translate(0, high + 2160); x.scale(1, -1); x.drawImage(im, 0, 896, w, 184, 0, 896, w, 185); x.restore(); x.drawImage(im, 0, 929, w, 151, 0, high + 1231, w, 151); x.drawImage(im, 0, high);
      if (i) { // below the beach there is grass, taken from the picture itself
        const pic = e.querySelector('img'); await pic.decode(); if (c.dataset.on !== key) return; const g = document.createElement('canvas'), q = g.getContext('2d'); g.width = w; g.height = 400; q.drawImage(pic, 1120, 880, w, 200, 0, 0, w, 200); q.translate(0, 400); q.scale(1, -1); q.drawImage(pic, 1120, 880, w, 200, 0, 0, w, 201); q.setTransform(1, 0, 0, 1, 0, 0);
        q.globalCompositeOperation = 'destination-out'; for (let v = 0; v < w; v += 2) { const y = 92 + 9 * Math.sin(v / 23) + 6 * Math.sin(v / 7.3) + 14 * (v / w), G = q.createLinearGradient(0, y - 22, 0, y + 22); G.addColorStop(0, '#000'); G.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = G; q.fillRect(v, 0, 2, y + 22); } x.drawImage(g, 0, high + 982);
      }
      if (hex && !i) { x.save(); x.beginPath(); for (const P of [[44, 25, 27, 60, 47, 63, 67, 64], [74, 61, 64, 86, 76, 88, 90, 88]]) { x.moveTo(P[0], high + P[1]); for (let n = 2; n < 8; n += 2) x.lineTo(P[n], high + P[n + 1]); x.closePath(); } x.clip(); x.globalCompositeOperation = 'color'; x.fillStyle = `rgb(${rgb(hex).map(Math.round)})`; x.fillRect(0, high, w, 100); x.restore(); } // the roofs of the small castle, in the colour chosen for the big one
      if (hex && i) { const I = x.getImageData(0, high + 250, w, 100), d = I.data, q = rgb(hex); for (let p = 0; p < d.length; p += 4) if (d[p] > d[p + 1] * 1.07 && d[p + 2] > d[p + 1] * 1.07) { const l = (d[p] + d[p + 1] + d[p + 2]) / 540; for (const k of [0, 1, 2]) d[p + k] = Math.min(255, q[k] * l); } x.putImageData(I, 0, high + 250); } // the wildflowers, in the colour chosen for them
      c.style.cssText = `top:${-high / 10.8}%;height:${(high + 1382) / 10.8}%;width:${w / 19.2}%;${i ? 'right' : 'left'}:${-W}%`; c.hidden = false;
    } catch { if (c.dataset.on === key) { c.dataset.on = ''; if ((c.tries = (c.tries || 0) + 1) < 4) setTimeout(() => e.isConnected && brims(e), 4000); } }
  }));
}
const sky = m => m < 6 ? scene(`scenes/world-${MOODS[m]}.jpg`) : lookPic(m, 0);
// one picture out of a file that holds many laid end to end: only the part needed is fetched, where the server can send part of a file
const kept = {}; async function portion(file, files, i, type, fresh) { // fresh: not from the browser’s own copy
  const at = files.slice(0, i).reduce((a, b) => a + b, 0), n = files[i], all = files.reduce((a, b) => a + b, 0), url = b => URL.createObjectURL(b);
  if (fresh || !kept[file]) { const part = o => fetch(file, { headers: { Range: `bytes=${at}-${at + n - 1}` }, ...o }); let r = await part(fresh ? { cache: 'no-store' } : {}); if (!r.ok) r = await part({ cache: 'no-store' }); if (!r.ok) throw 0; /* a browser that kept another part of the file may be told only that it hasn’t changed */ const b = await r.blob(); if (r.status === 206 && b.size === n) return url(b.slice(0, n, type)); if (b.size !== all) throw 0; kept[file] = b; }
  return url(kept[file].slice(at, at + n, type));
}
const spelt = {}, lookPic = (m, i) => spelt[m * 2 + i] ||= portion('scenes/spell.webp', SPELL.files.flat(), (m - 6) * 2 + i, 'image/webp').catch(e => { delete spelt[m * 2 + i]; throw e; }); // the seasons and times of day
function weather(now) {
  const M = gloomy; if (mood === M()) return; const from = mood; mood = M(); // it is always fine on a visit
  drops = []; bolt = null; nextBolt = performance.now() + 2200; document.body.dataset.mood = MOODS[mood]; hang();
  const old = [...$('skies').children], fade = now || still.matches ? 0 : from > 0 && !mood ? 1800 : 2600, drop = () => old.forEach(e => e.remove());
  if (mood) { const i = scenery('', mood), its = mood; Promise.resolve(sky(its)).then(u => i.querySelectorAll('img').forEach(e => { e.src = u; })).catch(() => { i.remove(); if (mood === its) { mood = -1; setTimeout(() => { if (mood === -1) weather(); }, 4000); } }); i.firstChild.onload = async () => { await Promise.race([dress(i.querySelector('.ups')), wait(5000)]); if (mood !== M() || !i.isConnected) return; i.animate([{ opacity: 0 }, { opacity: 1 }], { duration: fade, fill: 'both', easing: 'ease-in-out' }).finished.then(drop, drop); }; i.style.opacity = 0; $('skies').append(i); }
  else old.forEach(e => e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: fade, fill: 'both' }).finished.then(() => e.remove(), () => e.remove()));
  if (mood < 5 && dim(mood) === mood) setTimeout(() => { scene(`scenes/world-${MOODS[mood + 1]}.jpg`).catch(() => {}); if (mood && layers(shopOf(S)).length) plot(MOODS[mood + 1]).catch(() => {}); }, 4000);
}
const puff = (...stops) => { const c = document.createElement('canvas'), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32); c.width = c.height = 64; stops.forEach(([p, k]) => g.addColorStop(p, k)); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return c; };
const SPRAY = puff([0, 'rgba(255,255,255,.55)'], [1, 'rgba(255,255,255,0)']), SMOKE = puff([0, 'rgba(24,16,14,.34)'], [1, 'rgba(24,16,14,0)']);
// where it burns: x, y of the base, width, flame height, amount
const FIRES = [[262, 640, 400, 250, 5], [70, 1075, 300, 120, 1.6], [90, 560, 250, 170, 3], [330, 520, 210, 130, 2], [530, 735, 150, 105, 1.4], [415, 285, 210, 85, 1.2], [945, 505, 390, 150, 4], [650, 545, 260, 42, 1.2], [1530, 1010, 210, 120, 1.4], [1790, 960, 190, 105, 1.2], [930, 430, 220, 70, 1], [1200, 1075, 280, 80, 1]];
let fire; // flames are drawn on the graphics chip; without one, the burning scene, smoke and embers still show
function flames(now) {
  if (fire === undefined) { fire = null; const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('webgl', { premultipliedAlpha: true, preserveDrawingBuffer: true }); if (g) {
    const src = `precision highp float;uniform float t;uniform vec4 S[${FIRES.length}];
      float h(vec2 p){p=fract(p*vec2(.1031,.1130));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float b(vec2 p){return n(p)*.55+n(p*2.1+3.7)*.28+n(p*4.3+9.1)*.17;}
      void main(){vec2 p=vec2(gl_FragCoord.x,720.-gl_FragCoord.y)*1.5;vec3 c=vec3(0);
        for(int i=0;i<${FIRES.length};i++){vec4 s=S[i];vec2 q=vec2((p.x-s.x)/s.z,(s.y-p.y)/s.w);if(abs(q.x)>.62||q.y<-.12||q.y>1.7)continue;
          float k=clamp(s.w/130.,.35,1.4),id=float(i)*17.3;float w=(b(vec2(p.x/(46.*k)+id,p.y/(70.*k)+t*1.5))-.5)*34.*k*clamp(q.y+.15,0.,1.);
          float x=p.x+w,tall=.25+1.15*b(vec2(x/(34.*k)+id,t*.9+id)),a=b(vec2(x/(20.*k)+id,p.y/(52.*k)+t*2.6));
          float edge=1.-smoothstep(.26,.58,abs(q.x));float f=edge-q.y/tall+(a-.5)*1.15-.12;f*=smoothstep(-.10,.04,q.y+(a-.5)*.12);
          float m=smoothstep(.0,.34,f);vec3 k3=mix(vec3(.72,.08,.0),vec3(1.,.40,.03),smoothstep(.05,.42,f));k3=mix(k3,vec3(1.,.80,.30),smoothstep(.45,.95,f));c=max(c,k3*m);}
        gl_FragColor=vec4(c,max(c.r,max(c.g,c.b)));}`;
    const P = g.createProgram(); for (const [k, q] of [[g.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0,1);}'], [g.FRAGMENT_SHADER, src]]) { const h = g.createShader(k); g.shaderSource(h, q); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) console.warn('Flames:', g.getShaderInfoLog(h)); g.attachShader(P, h); }
    g.linkProgram(P); if (g.getProgramParameter(P, g.LINK_STATUS)) { g.useProgram(P); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(P, 0, 'p'); const l = g.getAttribLocation(P, 'p'); g.enableVertexAttribArray(l); g.vertexAttribPointer(l, 2, g.FLOAT, false, 0, 0); g.uniform4fv(g.getUniformLocation(P, 'S'), FIRES.flatMap(f => f.slice(0, 4))); fire = { c, g, t: g.getUniformLocation(P, 't') }; } } }
  if (fire) { fire.g.uniform1f(fire.t, now / 1000 % 1000); fire.g.drawArrays(fire.g.TRIANGLES, 0, 3); wc.drawImage(fire.c, -wide, 0, 1920 + 2 * wide, 1080); }
}
function drawWeather(now, dt) {
  if (!mood || mood === 1 || mood > 5 && season(mood) === 1 || still.matches) { if (wet) { wc.clearRect(-wide, -high, 1920 + 2 * wide, 1080 + high); wet = false; } return; }
  wet = true; wc.clearRect(-wide, -high, 1920 + 2 * wide, 1080 + high); const R = Math.random, s = dt / 1000;
  if (mood === 2 || mood === 3) {
    const storm = mood === 3, n = storm ? 620 : 340, lean = storm ? .34 + .1 * Math.sin(now / 1700) : .1;
    while (drops.length < n) drops.push({ x: R() * (2300 + 2 * wide) - 100 - wide, y: R() * 1080, z: .4 + R() * .6 });
    wc.lineCap = 'round';
    for (const near of [0, 1]) { wc.beginPath(); wc.strokeStyle = near ? 'rgba(215,228,240,.42)' : 'rgba(200,215,230,.24)'; wc.lineWidth = near ? 2.1 : 1.2;
      for (const d of drops) { if ((d.z > .75 ? 1 : 0) !== near) continue; const v = (storm ? 1900 : 1400) * d.z, l = (storm ? 46 : 32) * d.z; d.y += v * s; d.x -= v * lean * s; if (d.y > 1100) { d.y = -40 - high; d.x = R() * (2400 + 2 * wide) - 60 - wide; } wc.moveTo(d.x, d.y); wc.lineTo(d.x + l * lean, d.y - l); }
      wc.stroke(); }
    wc.strokeStyle = 'rgba(220,232,242,.4)'; wc.lineWidth = 1.3; // splashes, and rings on the pond
    for (let i = 0; i < (storm ? 34 : 20); i++) { const a = R() * 6.28, q = Math.sqrt(R()), pond = i % 2, x = pond ? 945 + Math.cos(a) * q * 330 : R() * (1920 + 2 * wide) - wide, y = pond ? 850 + Math.sin(a) * q * 48 : 700 + R() * 380, w = 3 + R() * (pond ? 13 : 5); wc.beginPath(); wc.ellipse(x, y, w, w * .3, 0, 0, 6.3); wc.stroke(); }
    if (storm && now > nextBolt) { const far = R() < .6, x1 = far ? pick([430, 1010, 1240, 1640]) : pick([120, 640, 1430]), y1 = { 430: 120, 1010: 140, 1240: 245, 1640: 250, 120: 210, 640: 420, 1430: 520 }[x1], P = [[x1 + (R() - .5) * 320, -10 - high]]; const m = 13; for (let i = 1; i <= m; i++) P.push([P[0][0] + (x1 - P[0][0]) * i / m + (i < m ? (R() - .5) * 64 : 0), -10 - high + (y1 + 10 + high) * i / m]);
      const F = [2, 4, 6, 8].map(i => { let [x, y] = P[i]; const side = R() < .5 ? -1 : 1, L = [[x, y]]; for (let q = 0; q < 4; q++) L.push([x += side * (14 + R() * 30), y += 14 + R() * 26]); return L; }); bolt = { t: now, P, F }; nextBolt = now + 4500 + R() * 5000; } // well under three flashes a second
    if (bolt) { const k = (now - bolt.t) / 520; if (k > 1) bolt = null; else { wc.fillStyle = `rgba(205,220,255,${.3 * (1 - k) ** 2})`; wc.fillRect(-wide, -high, 1920 + 2 * wide, 1080 + high); wc.lineJoin = 'round'; for (const [w, a] of [[13, .16], [5, .5], [2.2, 1]]) { wc.strokeStyle = `rgba(228,236,255,${a * (1 - k)})`; [bolt.P, ...bolt.F].forEach((L, i) => { wc.lineWidth = i ? w * .45 : w; wc.beginPath(); L.forEach((p, j) => j ? wc.lineTo(...p) : wc.moveTo(...p)); wc.stroke(); }); } } }
  } else if (mood > 5) { // snow, falling leaves or blossom
    const w = season(mood), n = [16, 0, 26, 190][w]; while (drops.length < n) drops.push({ x: R() * (1980 + 2 * wide) - 30 - wide, y: R() * 1080, z: .35 + R() * .65, p: R() * 6.3, c: pick(w ? ['#d8791e', '#b8481c', '#e6b13a'] : ['#f8c4d4', '#fde9ef']) });
    for (const d of drops) { const g = now / 1000; d.y += (w === 3 ? 62 : 46) * d.z * s; d.x += (w === 3 ? 13 * Math.sin(g * .7 + d.p) + 9 : 26 * Math.sin(g * 1.1 + d.p) + 22) * d.z * s; if (d.y > 1095) { d.y = -15 - high; d.x = R() * (1980 + 2 * wide) - 30 - wide; } if (d.x > 1950 + wide) d.x = -25 - wide;
      if (w === 3) { wc.fillStyle = `rgba(250,252,255,${.35 + .5 * d.z})`; wc.beginPath(); wc.arc(d.x, d.y, 1.1 + 2.1 * d.z, 0, 6.3); wc.fill(); } else { wc.globalAlpha = .9; wc.fillStyle = d.c; wc.beginPath(); wc.ellipse(d.x, d.y, (w ? 6 : 4) * d.z, (w ? 3 : 2.4) * d.z * (.35 + .65 * Math.abs(Math.sin(g * 2.1 + d.p))), g * .9 + d.p, 0, 6.3); wc.fill(); wc.globalAlpha = 1; } }
  } else if (mood === 4) { // dust on a hot wind
    while (drops.length < 70) drops.push({ x: R() * (1920 + 2 * wide) - wide, y: 380 + R() * 700, z: .3 + R() * .7, p: R() * 6 });
    for (const d of drops) { d.x += 95 * d.z * s; d.y += Math.sin(now / 700 + d.p) * .35; if (d.x > 1950 + wide) d.x = -30 - wide; wc.fillStyle = `rgba(205,165,105,${.4 * d.z})`; wc.beginPath(); wc.ellipse(d.x, d.y, 4.5 * d.z, 1.7 * d.z, .2, 0, 6.3); wc.fill(); }
  } else {
    for (const [x, y, w, h, n] of FIRES) { if (R() < n * s * 1.6) drops.push({ k: 1, x: x + (R() - .5) * w * .7, y: y - h * .6, h: 320 + R() * 260, z: h * .55, a: 0, life: 3.4 }); if (R() < n * s * 3) drops.push({ k: 2, x: x + (R() - .5) * w, y: y - h * .3, h: 200 + R() * 340, z: 1.4 + R() * 2, a: 0, life: 1.6 + R() * 1.6, p: R() * 6 }); }
    drops = drops.filter(d => (d.a += s / d.life) < 1).slice(-1100); wc.globalCompositeOperation = 'source-over';
    for (const d of drops) if (d.k === 1) { const w = d.z * (1 + 2.6 * d.a); wc.globalAlpha = Math.sin(Math.PI * d.a) * .8; wc.drawImage(SMOKE, d.x + 130 * d.a * d.a - w, d.y - d.h * d.a - w, w * 2, w * 2); }
    wc.globalAlpha = 1; wc.globalCompositeOperation = 'lighter'; // the last smoke puff leaves this near 0
    flames(now);
    for (const d of drops) if (d.k === 2) { wc.globalAlpha = 1 - d.a; wc.fillStyle = '#ffb347'; wc.fillRect(d.x + Math.sin(d.p + d.a * 9) * 22 + 70 * d.a, d.y - d.h * d.a, d.z, d.z); }
    wc.globalAlpha = 1; wc.globalCompositeOperation = 'source-over';
  }
}
function gameOver() {
  if (!S.over) return; const n = owned().length;
  $('overText').textContent = `You named ${S.right} ${S.right === 1 ? 'bird' : 'birds'} correctly${n ? ` and had ${n} living in the landscape` : ''}. It all grows back, though, and you start again with 30 seeds.`; sheet('over');
}


/* ---------- quiz ---------- */
const sheet = (id, on = true) => { hush(); for (const e of document.querySelectorAll('.sheet')) e.hidden = true; if (on) { $(id).hidden = false; $(id).scrollTop = 0; $(id).querySelector('button')?.focus({ preventScroll: true }); } };
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => sheet('', false));
function quizCard(done) {
  $('qTitle').textContent = done === undefined ? 'Quiz' : done === 1 ? 'You named 1 bird' : `You named ${done} birds`;
  $('qText').textContent = (done === undefined ? `Practice, with no seeds to win or lose. One answer for each bird, no hints and three lives.${Object.values(PHOTOS).some(p => p.length) ? ' You’ll see real photos where there are some.' : ''}` : 'That’s all three lives.') + (S.best ? ` Your best is ${S.best}.` : '') + (done === undefined ? '' : ' Another go?'); sheet('quiz');
}
$('openQuiz').onclick = () => quizCard();
document.querySelectorAll('[data-q]').forEach(b => b.onclick = () => { quiz = { lives: 3, score: 0, kind: b.dataset.q, bag: [] }; sheet('', false); quizNext(); });
async function quizNext() { if (!quiz.bag.length) { quiz.bag = shuffle(ORDER.filter(i => unlocked(BIRDS[i].tier))); if (quiz.bag.at(-1) === last) quiz.bag.reverse(); } const id = quiz.bag.pop(); last = id; const z = quiz; if (!await fetched(id)) { if (quiz === z) { home(); say(LOST); } return; } if (quiz !== z) return; ask(id, 'quiz', z.kind); reveal(id, false).then(() => { if (quiz === z && cur?.id === id && !cur.lock) Sound.bird(id); return quiz; }).then(() => quiz && quiz.kind === 'type' && $('guess').focus({ preventScroll: true })); }
async function quizAnswer(right, btn) {
  const z = quiz, d = BIRDS[cur.id]; cur.lock = true;
  if (right) { z.score++; } else z.lives--;
  if (btn) { btn.className = right ? 'yes' : 'no'; if (!right) [...$('opts').children].find(e => e.dataset.name === d.name).className = 'yes'; }
  $('msg').textContent = right ? 'Correct' : `It’s a ${d.name}.`; $('where').textContent = `Lives: ${z.lives}`;
  S.best = Math.max(S.best, z.score); save(); await wait(right ? 900 : 2200); if (quiz !== z) return;
  if (z.lives) quizNext(); else { const n = z.score; home(); quizCard(n); }
}

/* ---------- betting on bird calls ----------
   Pressing the person in the chair, or the sheikh, opens a bet. The player hears one bird from the landscape and picks it
   from all the birds there that have a recording. The right one pays back PAYS times the bet, by the highest tier the player can use.
   S.wager = { n, who, id, pays, birds: [ids to pick from] } is a bet not answered yet. The stake is already paid and the bet waits,
   so leaving, closing the page or selling birds changes nothing. Bets don't touch the streak, the weather or a bird's history. */
const LIMIT = { m: 250, f: 250, sheikh: 1000 }, PAYS = [1.5, 2, 3, 4, 6], FEWEST = 6, FULL = 999999999999; // FEWEST: with only a few birds to pick from, a bet would be too easy. FULL: the most seeds a bet can leave you with
const callers = () => owned().filter(Sound.has).sort((a, b) => BIRDS[a].name.localeCompare(BIRDS[b].name)), topBet = who => Math.min(LIMIT[who], S.seeds);
const payout = (n, pays) => Math.round(n * pays), odds = () => PAYS[rank(S) - 1], WHO = { m: 'the birdwatcher', f: 'the birdwatcher', sheikh: 'the sheikh' }, aName = id => `${/^[aeio]/i.test(BIRDS[id].name) ? 'an' : 'a'} ${BIRDS[id].name}`;
const waiting = () => { const w = S.wager; return w && w.pays > 0 && Sound.has(w.id) && Array.isArray(w.birds) && w.birds.includes(w.id) && w.birds.every(i => BIRDS[i]) ? w : null; };
let bettor = 'm', guess = null; // guess: { w, chosen, photos, done } while the birds are on screen
function betHit(who) { // the button over a person in the landscape
  const b = document.createElement('button'), box = BOX.m; b.id = who === 'sheikh' ? 'sheikhHit' : 'sitHit'; b.className = 'person'; b.setAttribute('aria-label', `${cap(WHO[who])}: bet on a bird call`); b.title = 'Bet on a bird call'; b.onclick = () => betCard(who);
  if (who !== 'sheikh') b.style.cssText = `left:${(box[0] + box[2] / 2) / 19.2}%;top:${(box[1] + box[3]) / 10.8}%;width:max(44px,${box[2] / 19.2}%);height:${box[3] / 10.8}%`; return b;
}
function followSheikh() { const b = $('sheikhHit'), w = sheikh; if (b && w?.h) b.style.cssText = `left:${(w.x / 19.2).toFixed(2)}%;top:${(w.y / 10.8).toFixed(2)}%;width:max(44px,${(w.h * .5 / 19.2).toFixed(2)}%);height:max(44px,${(w.h / 10.8).toFixed(2)}%)`; }
function betCard(who) {
  if (busy || S.over || visit) return; bettor = who; let back = 0;
  if (S.wager && !waiting()) { back = Number.isInteger(S.wager.n) && S.wager.n > 0 ? S.wager.n : 0; S.wager = null; S.seeds += back; shown = S.seeds; save(); } // a bet made under older rules is handed back
  const w = waiting(), top = topBet(who), N = callers().length, can = !w && N >= FEWEST && top > 0; $('betTitle').textContent = `Bet with ${WHO[who]}`;
  $('betText').textContent = w ? `You have a bet of ${seedsText(w.n)} waiting to be answered.` : N < FEWEST ? `You need ${FEWEST} birds with a recorded call in your landscape before you can bet. You have ${N}.` : !top ? 'You have no seeds to bet.' : `You’ll hear one of your birds. Pick it from the ${N} in your landscape that have a recorded call. The right bird pays back ${odds()} times your bet${rank(S) < 5 ? `, and ${PAYS[rank(S)]} times once tier ${rank(S) + 1} is open` : ''}. The wrong one loses it. There are no hints and no skipping. The most you can bet here is ${seedsText(LIMIT[who])}.`;
  $('betPurse').textContent = `${back ? `The rules have changed, so your old bet of ${seedsText(back)} was handed back. ` : ''}You have ${seedsText(S.seeds)}.`; $('betForm').hidden = !can; $('betOn').hidden = !w; $('betMsg').textContent = ''; $('betIn').max = top; $('betIn').value = Math.min(top, 10);
  $('betQuick').replaceChildren(...[...new Set([10, 50, 100, 250, LIMIT[who]].filter(n => n < top).concat(top))].map(n => { const b = document.createElement('button'); b.type = 'button'; b.className = 'plain'; b.textContent = n === S.seeds ? `All ${n.toLocaleString('en-GB')}` : n.toLocaleString('en-GB'); b.dataset.n = n; b.onclick = () => { $('betIn').value = n; $('betMsg').textContent = ''; promise(); }; return b; }));
  promise(); sheet('bet');
}
function promise() { const n = Number($('betIn').value); $('betWin').textContent = Number.isInteger(n) && n > 0 && n <= topBet(bettor) ? `The right bird pays you back ${seedsText(payout(n, odds()))}.` : ''; }
$('betIn').oninput = () => { $('betMsg').textContent = ''; promise(); };
$('betForm').onsubmit = e => {
  e.preventDefault(); const n = Number($('betIn').value), top = topBet(bettor);
  const m = !Number.isInteger(n) || n < 1 ? 'Type a whole number of seeds, 1 or more.' : n > S.seeds ? `You only have ${seedsText(S.seeds)}.` : n > top ? `The most you can bet here is ${seedsText(LIMIT[bettor])}.` : '';
  if (m) { $('betMsg').textContent = m; $('betIn').focus(); return; } placeBet(n);
};
$('betOn').onclick = () => placeBet(0);
async function placeBet(n) { // the call is loaded before any seeds are taken. 0 carries on with the bet that is waiting
  if (busy || S.over || visit) return; const old = waiting(), birds = callers(); if (!n && !old || n && (old || n > topBet(bettor) || birds.length < FEWEST)) return;
  const key = S.key, w = old || { n, who: bettor, id: pick(birds.filter(i => i !== last)), pays: odds(), birds };
  busy = true; $('betMsg').textContent = 'Getting the call ready'; let ready = false; try { await Sound.bytes(w.id); ready = true; } catch {} busy = false;
  if (S.key !== key || $('bet').hidden) return; if (!ready) { $('betMsg').textContent = 'The call didn’t load, so no seeds were taken. Check your connection, then try again.'; return; }
  if (!Sound.on.fx) $('snd-fx').click(); // a bet can't be answered in silence
  if (!old) { S.wager = w; last = w.id; } guess = { w, chosen: '', photos: photoFirst, done: false }; sheet('guesses'); gallery(w.birds); if (!old) change(-n, $('betHear')); callIt();
}
async function callIt() { // plays the call to guess
  const c = guess; if (!c) return; if (Sound.calling) return Sound.hush(); $('guessMsg').textContent = ''; const run = c.run = (c.run || 0) + 1;
  if (!await Sound.bird(c.w.id) && guess === c && c.run === run && !c.done) $('guessMsg').textContent = Sound.on.fx ? 'The call didn’t play. Press Hear the call again.' : 'Sounds are off. Turn them on in the menu. Your bet will wait.';
}
/* The birds, each through its own pair of binoculars. A picture is only drawn once it is about to come into view. */
const LENS = [[445, 445, 432], [855, 445, 432]];
const seen = new IntersectionObserver(L => { for (const e of L) if (e.isIntersecting) { seen.unobserve(e.target); spy(e.target); } }, { root: $('guesses'), rootMargin: '400px' });
async function spy(card) {
  const id = card.dataset.id, photos = !!guess?.photos, p = photos && PHOTOS[id]?.[0], cv = card.querySelector('canvas'), note = card.querySelector('small'); let im, d = BIRDS[id];
  try { if (p) im = await load((await album(id))[0]); else { await need(id); im = await load(art[id].bg); } } catch { note.textContent = 'The picture didn’t load.'; return; }
  if (!card.isConnected || !!guess?.photos !== photos) return; const x = cv.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.scale(cv.width / 1300, cv.height / 890); x.imageSmoothingQuality = 'high';
  x.save(); x.beginPath(); for (const [a, b, r] of LENS) { x.moveTo(a + r, b); x.arc(a, b, r, 0, 7); } x.clip();
  if (p) { const k = Math.max(1300 / im.width, 890 / im.height), w = im.width * k, t = im.height * k, [u, v] = (p.pos || '50% 50%').split(' ').map(s => parseFloat(s) / 100); x.drawImage(im, (1300 - w) * u, (890 - t) * v, w, t); }
  else { x.drawImage(im, 0, 0, 1300, 890); paint(x, id, 650, 890 * d.feet, 2.25 * (d.zoom || 1), false); }
  x.restore(); note.textContent = ''; if (p) { const a = document.createElement('a'); a.href = p.page; a.textContent = p.lic; note.append(`Photo: ${p.by}, `, a); }
}
function gallery(ids) {
  const c = guess; seen.disconnect(); $('guessTitle').textContent = 'Whose call is this?'; $('guessBet').textContent = `Bet ${c.w.n.toLocaleString('en-GB')}, pays ${payout(c.w.n, c.w.pays).toLocaleString('en-GB')}`; $('guessText').textContent = ''; $('guessText').hidden = $('betAgain').hidden = $('guessCred').hidden = true; $('guessMsg').textContent = ''; $('betSure').hidden = false; $('betSure').disabled = true; $('betSure').textContent = 'Pick a bird'; looks();
  $('guessList').replaceChildren(...ids.map(id => { const e = document.createElement('article'), b = document.createElement('button'); e.dataset.id = id; b.setAttribute('aria-pressed', 'false'); b.innerHTML = `<canvas width="520" height="356" aria-hidden="true"></canvas><b>${cap(BIRDS[id].name)}</b>`; b.onclick = () => choice(id); e.append(b, document.createElement('small')); return e; }));
  for (const e of $('guessList').children) seen.observe(e);
}
const looks = () => { $('guessLook').textContent = guess.photos ? 'Show paintings' : 'Show real photos'; };
$('guessLook').onclick = () => { if (!guess) return; guess.photos = !guess.photos; looks(); seen.disconnect(); for (const e of $('guessList').children) seen.observe(e); };
function choice(id) { if (!guess || guess.done) return; guess.chosen = id; for (const e of $('guessList').children) { const on = e.dataset.id === id; e.className = on ? 'on' : ''; e.firstChild.setAttribute('aria-pressed', on); } $('betSure').disabled = false; $('betSure').textContent = `Choose ${BIRDS[id].name}`; }
$('betHear').onclick = callIt;
$('betSure').onclick = () => {
  const c = guess; if (!c || c.done || !c.chosen) return; const { n, id, pays, who } = c.w, right = c.chosen === id, back = Math.max(n, Math.min(payout(n, pays), FULL - S.seeds)); c.done = true; Sound.hush(); S.wager = null;
  $('guessTitle').textContent = right ? `You won ${seedsText(back - n)}` : `You lost ${seedsText(n)}`; $('guessText').hidden = false; $('guessText').textContent = right ? `It was ${aName(id)}. ${BIRDS[id].more}` : `It was ${aName(id)}, not ${aName(c.chosen)}. ${BIRDS[id].more}`; $('guessMsg').textContent = '';
  for (const e of [...$('guessList').children]) { const it = e.dataset.id === id; if (!it && e.dataset.id !== c.chosen) { seen.unobserve(e); e.remove(); continue; } e.className = it ? 'yes' : 'no'; e.firstChild.disabled = true; const s = document.createElement('i'); s.textContent = it ? right ? 'You picked the right bird' : 'This was the bird' : 'Your choice'; e.firstChild.after(s); } $('guessList').prepend($('guessList').querySelector('.yes')); $('guesses').scrollTop = 0;
  const o = SOUNDS[id], a = document.createElement('a'); a.href = o.page; a.textContent = o.lic; $('guessCred').replaceChildren(`Sound: ${o.by}, `, a); $('guessCred').hidden = false;
  $('betSure').hidden = true; $('betAgain').hidden = false; if (right) { change(back, $('guessList').firstChild); act(id, 'flap', 600); } else { save(); Sound.seeds(-n, true); }
  $('guessLeave').focus({ preventScroll: true }); setTimeout(() => { if (guess === c && !Sound.calling) callIt(); }, right ? 1100 : 900); bettor = who;
};
function leaveGuess() { Sound.hush(); seen.disconnect(); guess = null; $('guessList').replaceChildren(); sheet('', false); dirty = true; hud(); welcome(); }
$('guessLeave').onclick = leaveGuess; $('betAgain').onclick = () => { leaveGuess(); betCard(bettor); };

/* ---------- duels: two players on the public website, best of five birds ----------
   here/<player>      who is playing now, refreshed every 25 seconds; asks/<player>  a challenge waiting for that player (q: it comes from the lobby, where nobody has to say yes)
   lobby/<player>     { name, r, t } who is waiting for anyone at all, refreshed every 5 seconds. r is a random place in the queue
   duels/<id>         { a, b, an, bn, pa, pb, t, go, birds, quit, no, r: { 0: { ready: { a, b }, ans: { a: { r, t }, b } }, 1: … } }. a asked, b accepted at go and picked the birds, one for each round.
                      pa and pb are the Elo rating each had at the start. ans.r is y right, n wrong or out of time. quit is the side that left.
   elo/<player>       { name, n, w, l, d, t, last } the duel leaderboard: Elo rating, duels won, lost and drawn, and the last duel.
   In each round both say ready once the picture has loaded, and the bird shows 3 seconds after the later one. There is a minute to write its name; then both pick from the same nine names.
   Every time is Firebase's own, and its rules (online/database.rules.json) take only one right answer a round, the first, so slow clocks don't matter. tally() works out the score from the record alone, so both sides always agree.
   The stake is paid as the first round starts and waits in S.duel = { id, side, name }, so closing the page neither dodges nor loses track of a duel.
   S.elo = { n, w, l, d, owe }: this player's Elo rating, duels won, lost and drawn, and the duel the leaderboard hasn't heard of yet. A restart keeps them. (S.duels, from the day before there was a rating, is no longer read.) */
const STAKE = 100, SHARED = 5, ROUNDS = 5, DECIDE = 2, TIME = 60000, PICK = 20000, LEAD = 3000, ASKED = 30000, REST_ = 4500, FREEZE = 4000, LATE = 6000; // SHARED: birds both must have. DECIDE: deciding rounds when it is level after five. TIME: to write. PICK: to choose from nine. REST_: to look at the answer. FREEZE: a wrong name stops you writing for this long
let duel = null, dare = null, here = {}, skew = null, met = 0, beating = false, told = '', lastBirds = [], lobby = null, modern = null; // duel: the one on screen. dare: a challenge to this player. skew: Firebase's clock minus this one. lobby: while waiting for anyone. modern: whether the database has the rules for these duels
const DUELS = 'somerset-birds-duels'; let willing = read(DUELS, true) !== false; // set in the menu
const clock = () => Date.now() + (skew || 0), safeName = n => { const t = tidy(n) || 'Player'; return rude(t) ? 'Player' : t; };
const common = b => ORDER.filter(i => B(i).own && b?.[i]?.own), code = () => [...crypto.getRandomValues(new Uint8Array(10))].map(b => b.toString(16).padStart(2, '0')).join('');
const able = () => net?.web && S.key && synced === S.key && $('start').hidden && !S.over && !year.on && !poaching(), other = s => s === 'a' ? 'b' : 'a';
/* The Elo rating, as in chess (the owner's rule, 2 January 2027). Everyone starts on 1200, and it stays from 10 to 3000. The share a player was expected to win comes from the gap between the two, where 400 points is as far as it counts, and the rating moves by the swiftness times what was won (1, a draw .5, 0) less that share.
   The swiftness is the chess federation's: 40 for somebody's first 30 duels, then 20, and 10 from 2400 up. So each side works out only its own change, and the two needn't be the same. */
const ELO = { start: 1200, low: 10, high: 3000 }, rated = v => v >= ELO.low ? Math.min(ELO.high, Math.round(v)) : ELO.start, swift = (n, played) => played < 30 ? 40 : n >= 2400 ? 10 : 20;
const expected = (me, it) => 1 / (1 + 10 ** (Math.max(-400, Math.min(400, it - me)) / 400)), eloAfter = (me, it, got, played) => Math.max(ELO.low, Math.min(ELO.high, Math.round(me + swift(me, played) * (got - expected(me, it)))));
const myElo = () => rated(S.elo?.n), played = () => (S.elo?.w | 0) + (S.elo?.l | 0) + (S.elo?.d | 0), points = n => `${n} Elo ${n === 1 ? 'point' : 'points'}`, sides = (d, side) => side === 'a' ? [rated(d.pa), rated(d.pb)] : [rated(d.pb), rated(d.pa)];
function tally(d, now) { // where a duel stands: { off }, { wait }, { done: 'a', 'b' or 'draw', left } or { n: the round being played, live }, with the score and who got each bird so far
  if (d.no) return { off: true }; if (!d.go) return now > d.t + 35000 ? { off: true } : { wait: true };
  const score = { a: 0, b: 0 }, got = []; let end = d.go; const T = o => ({ score, got, end, ...o });
  for (let n = 0; n < ROUNDS + DECIDE; n++) {
    const r = d.r?.[n] || {}, rd = r.ready || {}, x = r.ans?.a, y = r.ans?.b, stop = d.quit && T({ done: other(d.quit), left: true });
    if (!rd.a || !rd.b) { if (stop) return stop; if (now <= end + (n ? REST_ + 26000 : 22000)) return T({ n }); return !n || !rd.a && !rd.b ? T({ off: true }) : T({ done: rd.a ? 'a' : 'b', left: true }); }
    const start = Math.max(rd.a, rd.b) + LEAD; let who = x?.r === 'y' ? 'a' : y?.r === 'y' ? 'b' : x && y ? '' : null;
    if (who === null) { if (stop) return stop; if (now < start + TIME + PICK + LATE) return T({ n, live: true, start }); if (x || y) return T({ done: x ? 'a' : 'b', left: true }); return T({ off: true }); } // someone who never answered has gone
    end = who ? r.ans[who].t : Math.max(x.t, y.t); got.push(who); if (who) score[who]++;
    if (Math.abs(score.a - score.b) > Math.max(0, ROUNDS - 1 - n)) return T({ done: score.a > score.b ? 'a' : 'b' });
  }
  return T({ done: 'draw' });
}
async function beat() { // every few seconds: say we are here, and look for a challenge
  if (beating || !willing || document.hidden && !lobby || !able()) return; beating = true;
  try {
    const at = await place(S.key), key = S.key;
    if (Date.now() - met > 25000) {
      met = Date.now(); const t0 = Date.now(); await net.signed(at, { [`here/${at.player}`]: { name: safeName(S.name), t: net.now, ...(duel && { busy: true }) } }); const t1 = Date.now(), t = await net.read(`here/${at.player}/t`);
      if (t) skew = t - (t0 + t1) / 2; if (!$('board').hidden) await present();
    }
    if (skew !== null && S.key === key) {
      if (S.duel && duel?.id !== S.duel.id) await catchUp(); if (S.elo?.owe) await report(at);
      if (!duel) { const a = await net.read(`asks/${at.player}`); if (!duel && S.key === key) heard(a, at); }
    }
  } catch {} beating = false;
}
setInterval(beat, 3000); document.addEventListener('visibilitychange', beat);
async function present() { // who is playing now: their rows on the leaderboard get a Duel button
  if (modern === null) await ratings().catch(() => {}); const L = await net.read(`here`).catch(() => ({})) || {}; here = Object.fromEntries(Object.entries(L).filter(([, h]) => h.t > clock() - 60000)); const on = willing && skew !== null && modern; for (const b of $('ranks').querySelectorAll('.fight')) b.hidden = !here[b.dataset.id] || !on;
  const n = on ? (await queued().catch(() => [])).length : 0; $('toLobby').hidden = !on; $('toLobby').textContent = n ? `Random duel, ${n} waiting` : 'Random duel';
}
async function ratings() { // everyone's Elo rating: { id: { name, n, w, l, d, t } }. A refusal means the database still has rules from before there was one
  try { const R = await net.read('elo') || {}; modern = true; return Object.fromEntries(Object.entries(R).filter(([, r]) => r && tidy(r.name)).map(([id, r]) => [id, { name: safeName(r.name), n: rated(r.n), w: Math.max(0, r.w | 0), l: Math.max(0, r.l | 0), d: Math.max(0, r.d | 0), t: +r.t || 0 }])); } catch (e) { if (/refused 40[13]/.test(e.message)) modern = false; throw e; }
}
function heard(a, at) { // a challenge, or none
  const fine = a && typeof a.id === 'string' && /^[0-9a-f]{20}$/.test(a.id) && a.t > clock() - ASKED; if (!fine) { if (dare) dareOff(); return; } if (dare?.id === a.id || told === a.id) return;
  told = a.id; const no = S.seeds < STAKE ? 'poor' : a.q && !lobby || quiz || $('over').hidden === false ? 'busy' : ''; if (no) return refuse(a, no, at);
  const c = { ...a, name: safeName(a.name), at }; if (a.q) { lobbyOff(); return accept(c); }
  dare = c; $('dareText').textContent = `${dare.name} challenges you to a duel for ${STAKE} seeds, best of ${ROUNDS}`; $('dare').hidden = false; Sound.seeds(5);
  const tick = () => { if (dare !== c) return; const s = Math.ceil((c.t + ASKED - clock()) / 1000); if (s <= 0) return dareOff(); $('dareLeft').textContent = `${s} seconds to answer`; setTimeout(tick, 500); }; tick();
}
function dareOff() { dare = null; $('dare').hidden = true; }
const refuse = (a, why, at) => net.signed(at, { [`duels/${a.id}/no`]: why, [`asks/${at.player}`]: null }).catch(() => {});
$('dareNo').onclick = () => { const c = dare; dareOff(); if (c) refuse(c, 'no', c.at); };
$('dareYes').onclick = async () => { const c = dare; if (!c) return; dareOff(); lobbyOff(); for (let i = 0; busy && i < 40; i++) await wait(100); accept(c); };
const rival = async id => { const r = await net.read(`board/${id}`); return r && { id, name: safeName(r.name), seeds: r.seeds | 0, land: unland(r.land, r.roof) }; };
function clearView() { if (visit) visitTo(null); if (guess) leaveGuess(); if (cur || !$('scope').hidden) home(); }
const draw7 = L => { const fresh = shuffle(L.filter(i => !lastBirds.includes(i))), P = [...fresh, ...shuffle(L.filter(i => lastBirds.includes(i)))], n = ROUNDS + DECIDE; while (P.length < n) P.push(...shuffle([...L])); return P.slice(0, n); }; // the birds of a duel: ones that weren't in the last one first, and none twice while there are enough
async function accept(c) {
  if (duel || !able()) return; clearView(); const u = duel = { id: c.id, side: 'b', at: c.at, foe: { id: c.from, name: c.name }, q: !!c.q }; met = 0; duelSheet(`You and ${c.name}`, 'Picking birds you both have…');
  try {
    const r = await rival(c.from), L = common(r?.land?.b); if (duel !== u) return; if (!r || r.seeds < STAKE || L.length < SHARED || S.seeds < STAKE) { await refuse(c, 'birds', c.at); return calledOff(u, r?.seeds < STAKE ? `${c.name} doesn’t have ${STAKE} seeds any more.` : `You and ${c.name} need ${SHARED} birds in common.`); }
    await net.signed(c.at, { [`duels/${c.id}/go`]: net.now, [`duels/${c.id}/birds`]: draw7(L).join(), [`duels/${c.id}/pb`]: myElo(), [`asks/${c.at.player}`]: null });
  } catch { await look(u); if (!u.d?.go) return calledOff(u, `The challenge from ${c.name} is no longer open.`); }
  match(u);
}
function tooFew(r) { // why two players share too few birds for a duel, and what would help: [reason, advice]
  const L = common(r.land?.b), n = SHARED - L.length, names = l => l.map(i => BIRDS[i].name).join(', '), has = ORDER.filter(i => r.land?.b?.[i]?.own && !B(i).own).sort((a, b) => BIRDS[a].tier - BIRDS[b].tier);
  return [`You and ${r.name} need ${SHARED} birds in common, living in both your landscapes. ${L.length ? `You have ${L.length} so far: ${names(L)}.` : 'You don’t have any yet.'}`, has.length >= n ? `${r.name} already has ${has.length > 6 ? 'these, among others' : 'these'}: ${names(has.slice(0, 6))}. Add ${n === 1 ? 'one' : `any ${n}`} ${has.length > 6 ? 'of them ' : ''}to your landscape and you can duel.` : `${r.name} needs more birds too, so agree on which ones to add. You need ${n} more in common.`];
}
let toBoard = false; // Back goes to the leaderboard, where the Duel button was pressed
function noDuel(why, more = '') { duelSheet('No duel this time', why, 'Back to the leaderboard'); $('duelFact').textContent = more; toBoard = true; }
async function challenge(r, again, q) { // returns why not, or nothing. q: from the lobby
  if (duel) return ''; if (dare?.from === r.id) { $('dareYes').click(); return ''; }
  const L = common(r.land?.b); if (S.seeds < STAKE) return `You need ${STAKE} seeds to duel.`; if (r.seeds < STAKE) return `${r.name} doesn’t have ${STAKE} seeds.`; if (L.length < SHARED) return tooFew(r).join(' '); if (here[r.id]?.busy && !again) return `${r.name} is in a duel now. Try again in a minute.`;
  const at = await place(S.key), id = code(); if (duel) return ''; const u = duel = { id, side: 'a', at, q, foe: { id: r.id, name: r.name } }; clearView(); met = 0; duelSheet(q ? `You and ${r.name}` : `Challenging ${r.name}`, q ? 'You’ve been paired up. Getting ready…' : 'Sending your challenge…', 'Cancel');
  const name = safeName(S.name); try { await net.signed(at, { [`duels/${id}`]: { a: at.player, b: r.id, an: name, bn: r.name, pa: myElo(), t: net.now }, [`asks/${r.id}`]: { id, from: at.player, name, t: net.now, ...(q && { q: true }) } }); } catch { if (q) { back(u); return ''; } calledOff(u, `${r.name} can’t be challenged right now. Someone else may have just asked. Try again in a minute.`); return ''; }
  match(u); return '';
}
const look = async u => { try { const d = await net.read(`duels/${u.id}`); if (d) u.d = d; return true; } catch { return false; } };
const WHY = { no: n => `${n} said no this time.`, poor: n => `${n} doesn’t have ${STAKE} seeds.`, busy: n => `${n} is busy.`, birds: n => `You and ${n} need ${SHARED} birds in common.` };

/* ---------- the lobby: anyone who wants a duel waits here and is paired at random ----------
   Everyone waiting sees the same queue, in the order of r, and works out the same pairs from it: the first takes the next one they share enough birds with, and so on. The first of each pair sends the challenge. */
const queued = async () => Object.entries(await net.read('lobby') || {}).filter(([, l]) => l && l.t > clock() - 14000 && typeof l.r === 'string').map(([id, l]) => ({ id, name: safeName(l.name), r: l.r })).sort((a, b) => a.r < b.r ? -1 : a.r > b.r ? 1 : a.id < b.id ? -1 : 1);
function pairUp(Q, match) { const out = [], used = new Set(); for (const a of Q) { if (used.has(a.id)) continue; const b = Q.find(o => o.id !== a.id && !used.has(o.id) && match(a, o)); if (b) { used.add(a.id); used.add(b.id); out.push([a, b]); } } return out; }
function lobbyOff() { const l = lobby; lobby = null; if (l?.at) net.signed(l.at, { [`lobby/${l.at.player}`]: null }).catch(() => {}); }
async function enterLobby() {
  if (duel || lobby) return; if (S.seeds < STAKE) return noDuel(`You need ${STAKE} seeds to duel.`); if (owned().length < SHARED) return noDuel(`You need ${SHARED} birds in your landscape to duel. You have ${owned().length}.`);
  const l = lobby = { from: Date.now(), r: code() }; clearView(); duelSheet('Looking for a duel', 'Joining the lobby…', 'Leave the lobby'); const lands = {}; let sent = 0, fails = 0;
  try { l.at = await place(S.key); } catch { lobby = null; return; }
  for (; lobby === l && !duel; await wait(1500)) {
    if (!able() || $('duel').hidden) { lobbyOff(); return; }
    try {
      if (Date.now() - sent > 5000) { await net.signed(l.at, { [`lobby/${l.at.player}`]: { name: safeName(S.name), r: l.r, t: net.now } }); sent = Date.now(); if (lobby !== l) { net.signed(l.at, { [`lobby/${l.at.player}`]: null }).catch(() => {}); return; } }
      if (skew === null) { await beat(); continue; }
      const a = await net.read(`asks/${l.at.player}`); if (lobby !== l || duel) return; if (a?.q && told !== a.id) { heard(a, l.at); if (duel) return; }
      const Q = await queued(); for (const o of Q) lands[o.id] ||= o.id === l.at.player ? { land: { b: S.b }, seeds: S.seeds } : await rival(o.id).catch(() => null); if (lobby !== l || duel) return;
      const share = (a, b) => { const x = lands[a.id]?.land?.b, y = lands[b.id]?.land?.b; return x && y && lands[a.id].seeds >= STAKE && lands[b.id].seeds >= STAKE && ORDER.filter(i => x[i]?.own && y[i]?.own).length >= SHARED; };
      const mine = pairUp(Q, share).find(p => p[0].id === l.at.player), others = Q.filter(o => o.id !== l.at.player); fails = 0;
      if (mine) { const r = lands[mine[1].id]; lobbyOff(); const m = await challenge(r, true, true); if (m) noDuel(m); return; }
      const s = Math.floor((Date.now() - l.from) / 1000); $('duelText').textContent = !others.length ? `Nobody else is waiting yet. You’ll be paired as soon as someone joins. ${s} seconds so far.` : others.some(o => share(o, { id: l.at.player })) ? 'Someone’s here. Pairing you up…' : `The others waiting don’t share ${SHARED} birds with you yet. Still looking…`;
    } catch { if (++fails > 2) $('duelText').textContent = 'The lobby can’t be reached. Still trying…'; }
  }
}

/* ---------- playing a duel ---------- */
async function match(u) { // from the challenge to the end, for both players
  const N = u.foe.name, on = () => duel === u, sent = Date.now(), wait4 = u.q ? 12000 : ASKED;
  for (let i = 0; on() && !u.d?.go; i++) { // 1. waiting for a yes
    await look(u); if (!on()) return; if (u.d?.no) return u.q ? back(u) : calledOff(u, WHY[u.d.no]?.(N) || `${N} can’t duel right now.`); if (u.d?.go) break;
    const s = Math.ceil((sent + wait4 - Date.now()) / 1000); if (s <= 0) { await cancelAsk(u, 'late'); if (!u.d?.go) return u.q ? back(u) : calledOff(u, `${N} didn’t answer.`); break; }
    if (!u.q) $('duelText').textContent = `Waiting for ${N} to accept. ${s} seconds left.`;
    if (i % 3 === 2 && u.at.player < u.foe.id) { const a = await net.read(`asks/${u.at.player}`).catch(() => null); if (on() && a?.from === u.foe.id && a.t > clock() - ASKED) { await cancelAsk(u, 'swap'); if (!u.d?.go) { duel = null; told = a.id; return accept({ ...a, name: N, at: u.at }); } } } // both asked at once: one of the two gives way
    await wait(600);
  }
  if (!on()) return; $('duelOut').hidden = true; if (!u.d.birds) await look(u); u.birds = String(u.d.birds || '').split(','); // 2. the stake
  if (u.birds.length < ROUNDS + DECIDE || u.birds.some(i => !Object.hasOwn(BIRDS, i) || !B(i).own) || S.seeds < STAKE) return calledOff(u, 'You don’t have all of those birds any more.');
  duelSheet(`You and ${N}`, 'Getting the first bird ready…'); lastBirds = u.birds; const first = u.birds[0]; try { await need(first); await load(art[first].bg); } catch { return calledOff(u, 'The picture didn’t load. Check your connection.'); } if (!on()) return; for (const i of u.birds.slice(1, ROUNDS)) need(i).catch(() => {});
  S.duel = { id: u.id, side: u.side, name: N }; change(-STAKE, $('duelBank'));
  for (let n = 0; on(); n++) { const T = await bout(u, n); if (!on()) return; if (T.done || T.off) return over(u, T); } // 3. the rounds
}
function back(u) { if (duel !== u) return; $('duelText').textContent = `${u.foe.name} is no longer there. Looking again…`; duel = null; met = 0; const b = $('duelOut'); b.hidden = false; setTimeout(() => { if (!duel && !lobby && !$('duel').hidden && $('duelBird').hidden) enterLobby(); }, 1500); } // a pair from the lobby that came to nothing looks again
const scoreOf = (u, T) => `${T.score[u.side]}–${T.score[other(u.side)]}`, title4 = n => n < ROUNDS ? `Bird ${n + 1} of ${ROUNDS}` : 'Deciding bird';
async function bout(u, n) { // one round. Comes back with the tally once it is over and everyone has seen the answer
  const N = u.foe.name, on = () => duel === u, id = u.birds[n], sofar = () => tally(u.d, clock()), mine = () => u.d.r?.[n]?.ready?.[u.side], T0 = sofar(); if (T0.done || T0.off) return T0; u.n = n; u.said = u.sure = u.nine = ''; u.froze = 0;
  const words = n ? `${T0.score.a === T0.score.b ? 'It’s level' : T0.score[u.side] > T0.score[other(u.side)] ? 'You’re ahead' : `${N} is ahead`}, ${scoreOf(u, T0)}.` : `The first to ${Math.ceil(ROUNDS / 2)} birds wins. ${stakes(u)}`; duelSheet(title4(n), words);
  for (let i = 0; on(); i++) { // both pictures
    if (!mine()) { try { await need(id); await load(art[id].bg); if (!on()) return; await net.signed(u.at, { [`duels/${u.id}/r/${n}/ready/${u.side}`]: net.now }); } catch {} } await look(u); if (!on()) return; const T = sofar(); if (T.done || T.off) return T; if (T.live && T.n === n) break; if (i === 4) $('duelText').textContent = `${words} Waiting for ${N}…`; await wait(400);
  }
  const start = sofar().start || clock(), secs = t => Math.max(0, Math.ceil((t - clock()) / 1000)); let was = 0; // the countdown
  for (let k; on() && (k = secs(start)) > 0;) { k = Math.min(3, k); if (k !== was) { was = k; $('duelBig').textContent = k; Sound.tock(k === 1); if (!still.matches) $('duelBig').animate([{ transform: 'scale(1.7)', opacity: 0 }, { transform: 'none', opacity: 1, offset: .3 }, { transform: 'scale(.85)', opacity: .5 }], { duration: 950, easing: 'ease-out' }); } await wait(50); } if (!on()) return;
  sheet('', false); ask(id, 'duel', 'type'); const q = cur; $('msg').textContent = ''; reveal(id, false).then(() => { if (cur === q && !cur.lock) { Sound.bird(id); if (matchMedia('(hover:hover)').matches) $('guess').focus({ preventScroll: true }); } });
  let T; for (let i = 0; on(); i++) { // the question
    const t = clock(), pickT = start + TIME, last = pickT + PICK; $('where').textContent = `${title4(n)}, you ${scoreOf(u, T0)} ${N}. ${secs(u.nine ? last : pickT)} seconds left`;
    if (u.froze && Date.now() >= u.froze && !u.said) { u.froze = 0; cur.lock = false; if (!u.nine) { $('msg').textContent = 'Try again.'; if (matchMedia('(hover:hover)').matches) $('guess').focus({ preventScroll: true }); } }
    if (t >= pickT && !u.nine && !u.said) { u.nine = true; u.froze = 0; cur.lock = false; nine(names9(u, n)); $('msg').textContent = 'Nobody has it yet, so pick one of these. You only get one go.'; }
    if (t >= last && !u.said) { u.said = 'n'; cur.lock = true; $('msg').textContent = 'Out of time.'; reply(u, n, 'n'); }
    if (i % 4 === 0) { const ok = await look(u); if (!on()) return; T = sofar(); if (T.done || T.off || T.n > n) break; if (!ok && !u.said) $('msg').textContent = 'Your connection has dropped. Trying again…'; else if (ok && /connection/.test($('msg').textContent)) $('msg').textContent = ''; if (u.nine && !u.said && !u.heard && u.d.r?.[n]?.ans?.[other(u.side)]) { u.heard = true; $('msg').textContent = `${N} got it wrong. It’s all yours.`; } }
    await wait(120);
  }
  if (!on()) return; u.heard = false; if (cur) home(); if (T.got.length <= n) return T; const who = T.got[n], d = BIRDS[id]; // the answer
  duelSheet(!who ? `Nobody got the ${d.name}` : who === u.side ? 'You got it!' : `${N} got it`, `${scoreOf(u, T)}`); face(u, n); if (who === u.side) Sound.seeds(12); else if (who) Sound.seeds(-8, true); if (T.done || T.off) { await wait(2200); return on() ? T : undefined; }
  const until = Math.max(T.end + REST_, clock() + 2200); while (on() && clock() < until) { await look(u); const now = sofar(); if (now.done || now.off) return now; await wait(300); } return T;
}
function face(u, n) { const id = u.birds[n], e = $('duelBird'); e.hidden = false; e.dataset.id = id; e.querySelector('b').textContent = cap(BIRDS[id].name); spy(e); }
function names9(u, n) { // the same nine names for both: its look-alikes first, then others from its tier, picked by the duel's own number
  const id = u.birds[n], d = BIRDS[id], h = t => { let v = 2166136261; for (const c of u.id + n + t) v = Math.imul(v ^ c.charCodeAt(0), 16777619); return v >>> 0; }, mix = L => [...L].sort((a, b) => h(a) - h(b)), near = mix(d.like), more = mix(inTier(d.tier).map(i => BIRDS[i].name)).filter(x => x !== d.name && !near.includes(x)); return [d.name, ...near, ...more].slice(0, 9);
}
const stakes = u => { const [me, it] = sides(u.d, u.side), n = played(); return `Your Elo is ${me} and ${u.foe.name}’s is ${it}. Winning brings ${STAKE} seeds and ${points(eloAfter(me, it, 1, n) - me)}. Losing costs ${STAKE} seeds and ${points(me - eloAfter(me, it, 0, n))}.`; };
async function cancelAsk(u, why) { try { await net.signed(u.at, { [`duels/${u.id}/no`]: why, [`asks/${u.foe.id}`]: null }); } catch { try { await net.signed(u.at, { [`duels/${u.id}/no`]: why }); } catch {} } await look(u); }
async function reply(u, n, r) { while (duel === u && u.n === n) { try { await net.signed(u.at, { [`duels/${u.id}/r/${n}/ans/${u.side}`]: { r, t: net.now } }); return; } catch (e) { if (/refused/.test(e.message)) return; await wait(500); } } } // refused: the other player was first
function duelAnswer(right, n, btn) { // a wrong name only stops you writing for a moment; picking a wrong one of the nine ends your turn
  const u = duel; if (!u || u.said || u.froze) return; if (!right && !u.nine) { u.froze = Date.now() + FREEZE; cur.lock = true; cur.text = ''; $('guess').value = ''; slots(); $('msg').textContent = `That’s not it. You can write again in ${FREEZE / 1000} seconds.`; return; }
  u.said = right ? 'y' : 'n'; cur.lock = true; if (btn) btn.className = right ? 'yes' : 'no'; $('msg').textContent = right ? 'That’s right. Checking who was first…' : `That’s not it. ${u.foe.name} can still get it.`; reply(u, u.n, u.said);
}
async function leaveDuel() { // Back during the question
  const u = duel; if (!u) return home(); if (!u.sure) { u.sure = true; $('msg').textContent = `Leaving loses the whole duel, your ${STAKE} seeds and some Elo points. Press Back again to leave.`; return; }
  cur.lock = true; $('msg').textContent = 'Leaving…'; await net.signed(u.at, { [`duels/${u.id}/quit`]: u.side }).catch(() => {}); // the result comes by itself
}
addEventListener('pagehide', () => { const u = duel; if (u && S.duel?.id === u.id) net.signed(u.at, { [`duels/${u.id}/quit`]: u.side }, true).catch(() => {}); if (lobby?.at) net.signed(lobby.at, { [`lobby/${lobby.at.player}`]: null }, true).catch(() => {}); });
const BACK = { win: STAKE * 2, draw: STAKE, off: STAKE, loss: 0 }, outcome = (T, side) => T.off ? 'off' : T.done === 'draw' ? 'draw' : T.done === side ? 'win' : 'loss';
function settle(id, out, from, d, side) { // pays out once, and returns how far the Elo rating moved
  if (S.duel?.id !== id) return 0; S.duel = null; let moved = 0;
  if (d && out !== 'off') { const n = myElo(), old = S.elo || {}; moved = eloAfter(n, sides(d, side)[1], { win: 1, draw: .5, loss: 0 }[out], played()) - n; S.elo = { n: n + moved, w: (old.w | 0) + (out === 'win' ? 1 : 0), l: (old.l | 0) + (out === 'loss' ? 1 : 0), d: (old.d | 0) + (out === 'draw' ? 1 : 0), owe: id }; }
  if (BACK[out]) change(BACK[out], from); else save(); return moved;
}
async function report(at) { // puts this player's Elo rating on the duel leaderboard. beat() tries again until it has worked
  const d = S.elo, key = S.key; if (!d?.owe) return; await net.signed(at, { [`elo/${at.player}`]: { name: safeName(S.name), n: d.n, w: d.w | 0, l: d.l | 0, d: d.d | 0, t: net.now, last: d.owe } }); if (S.key === key && S.elo?.owe === d.owe) { S.elo = { ...S.elo, owe: '' }; save(); }
}
function over(u, T) { // the duel has ended
  const N = u.foe.name, out = outcome(T, u.side); if (out === 'off') return calledOff(u, T.got?.length ? `The connection was lost. You have your ${STAKE} seeds back.` : `${N} wasn’t ready in time. You have your ${STAKE} seeds back.`); const left = T.left ? u.d.quit === u.side ? 'You left. ' : `${out === 'win' ? N : 'You'} left. ` : ''; duel = null; met = 0; if (cur) home();
  const n = Math.max(0, T.got.length - 1), moved = settle(u.id, out, $('duelBank'), u.d, u.side);
  duelSheet(out === 'win' ? `You beat ${N}!` : out === 'loss' ? `${N} won` : 'Nobody won', `${left}${T.score.a + T.score.b ? `It ended ${scoreOf(u, T)}. ` : ''}${out === 'win' ? `You win ${N}’s ${STAKE} seeds.` : out === 'loss' ? `You lost ${STAKE} seeds.` : `You both have your ${STAKE} seeds back.`}`, 'Back to the landscape');
  $('duelPts').hidden = false; $('duelPts').className = moved > 0 ? 'up' : moved < 0 ? 'down' : ''; $('duelPts').textContent = `${moved ? `${moved > 0 ? '+' : '−'}${points(Math.abs(moved))}. ` : ''}Your Elo is ${moved ? 'now' : 'still'} ${myElo()}`;
  const act4 = (b, f) => { b.hidden = false; b.onclick = f; }; act4($('duelAgain'), async () => { $('duelAgain').disabled = true; let m = ''; try { const r = await rival(u.foe.id); await present(); m = r ? await challenge(r, true) : `${N} can’t be found.`; } catch { m = 'The leaderboard can’t be reached. Try again.'; } $('duelAgain').disabled = false; if (m) $('duelText').textContent = m; }); act4($('duelNew'), () => enterLobby());
  face(u, n); $('duelFact').textContent = BIRDS[u.birds[n]].more; beat(); if (out === 'loss') Sound.seeds(-STAKE, true); $('duelAgain').focus({ preventScroll: true });
}
function calledOff(u, why) { if (duel !== u) return; duel = null; met = 0; if (cur) home(); duelSheet('No duel this time', why, 'Back to the landscape'); settle(u.id, 'off', $('duelBank')); }
function duelSheet(title, words, out) { toBoard = false; if ($('duel').hidden) sheet('duel'); $('duelTitle').textContent = title; $('duelText').textContent = words; $('duelBig').textContent = $('duelFact').textContent = ''; $('duelBird').hidden = $('duelAgain').hidden = $('duelNew').hidden = $('duelPts').hidden = true; $('duelOut').hidden = !out; $('duelOut').textContent = out || ''; $('duelBank').textContent = seedsText(S.seeds); if (out) $('duelOut').focus({ preventScroll: true }); }
$('duelOut').onclick = async () => { const u = duel; if (!u) { lobbyOff(); const b = toBoard; sheet('', false); hud(); welcome(); if (b) $('openBoard').click(); return; } $('duelOut').hidden = true; await cancelAsk(u, 'late'); if (!u.d?.go) { if (duel === u) duel = null; sheet('', false); welcome(); } };
$('toLobby').onclick = () => enterLobby(); window.Duel = { eloAfter, tally, pairUp }; // for the tests only
async function catchUp() { // a duel this page was closed on
  const { id, side, name } = S.duel, d = await net.read(`duels/${id}`), T = d ? tally(d, clock()) : { off: true }; if (!T.off && !T.done || S.duel?.id !== id) return; const out = outcome(T, side), moved = settle(id, out, $('chip'), d, side);
  const p = document.createElement('p'); p.textContent = safeName(name); say(`<b>Your duel with ${p.innerHTML} is over.</b> ${out === 'win' ? `You won ${STAKE} seeds and ${points(moved)}.` : out === 'loss' ? `You lost ${STAKE} seeds and ${points(-moved)}.` : `Nobody won, so you have your ${STAKE} seeds back. Your Elo is ${myElo()}.`}`);
}
{ const b = $('duelSet'), show = () => { b.setAttribute('aria-pressed', willing); b.textContent = `Duels: ${willing ? 'on' : 'off'}`; }; b.onclick = () => { willing = !willing; write(DUELS, willing); met = 0; if (!willing) { const c = dare; if (c) { dareOff(); refuse(c, 'busy', c.at); } } show(); beat(); }; show(); }

/* ---------- the store: things that stand in the landscape ----------
   S.shop = { off: bought upgrades that are switched off, roof: text, m: true, f: true, who: 'm' or 'f' (the one sitting outside), feeder: true, guest: id of the bird chosen to stay at the feeder, deluxe: true, stars: ids of the three birds on the deluxe stand,
   car: true (the Porsche), alfa, lexus, jimny, getz, m3, qashqai: true, parked: which car is out, sheikh, canoe, glider, didge: true, and cliff, pond, trees, hills, house: true for each upgrade; and what days.js lists }.
   Their pictures come from art3d/decor.py. BOX is where each one goes in the 1920 x 1080 landscape: left, top, width, height. */
const COST = { cliff: 1000, pond: 1000, trees: 1000, hills: 1000, house: 1000, roof: 1000, fiesta: 400, fest: 1500, carnival: 1000, cheese: 300, press: 900, crow: 600, train: 4000, boat: 2500, beast: 3000, crop: 7500, player: 2000, sorcerer: 10000, m: 2000, f: 2000, sheikh: 6000, canoe: 750, glider: 2500, didge: 8000, feeder: 3000, deluxe: 6000, car: 5000, m3: 1200, alfa: 800, lexus: 800, jimny: 800, qashqai: 800, getz: 50 }, ROOFMAX = 15;
const FEW = 5, CHEAP = { qashqai: 10 }, AGAIN = .2, price = k => CHEAP[k] && owned().length < FEW ? CHEAP[k] : days.EVENTS.includes(k) && shopOf(S)[k] ? Math.round(COST[k] * AGAIN) : COST[k]; // a day out costs a fifth from the second time on, and // a first car for new players: the price while fewer than FEW birds are in the landscape
const CARS = ['alfa', 'lexus', 'jimny', 'getz', 'm3', 'qashqai'], GARAGE = ['car', ...CARS], parked = s => s[s.parked] ? s.parked : GARAGE.find(k => s[k]) || ''; // the pictures of CARS are side by side in one file
const BOX = { car: [530, 560, 215, 120], cars: [530, 555, 245, 135], feeder: [800, 620, 90, 140], m: [705, 635, 95, 125], f: [705, 635, 95, 125] }, SEAT = [752, 742], TRAY = [842, 690], FRONT = 744; // birds lower than FRONT stand nearer to us than the chair and feeder
const POSES = ['rest', 'half', 'bl', 'l', 'hl', 'c', 'hr', 'r', 'br', 'pint', 'sip', 'wrong'], TURNED = { bl: -118, l: -72, hl: -38, c: 0, hr: 38, r: 72, br: 118 };
const props = {}, file = k => CARS.includes(k) ? 'cars' : FOLK[k] ? 'folk' : k, prop = n => { const k = file(n); return props[k] ||= load(`scenes/shop-${k}.webp`).then(i => { props[k].im = i; dirty = true; return i; }, e => { delete props[k]; throw e; }); };
const shopOf = v => v.shop || {}, sitter = s => s.who === 'f' && s.f ? 'f' : s.m ? 'm' : s.f ? 'f' : '';
const roofText = t => tidy(t).slice(0, ROOFMAX).replace(/[\ud800-\udbff]$/, '').trim();
/* The words on the roof are strung in small warm lights. The letters are worn down to thin lines, and bulbs hang along them. */
const ROOF = [788, 499, 326, 62], SIGN = [778, 489, 346, 82], GLOW = [.25, 1, .7, .9, .25, .8]; // GLOW is how far the light carries, by weather
function thin(a, w, h) { // Zhang and Suen's way of thinning a shape to lines one dot wide
  let more = true; while (more) { more = false; for (const s of [0, 1]) { const del = []; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
    const i = y * w + x; if (!a[i]) continue; const p = [a[i - w], a[i - w + 1], a[i + 1], a[i + w + 1], a[i + w], a[i + w - 1], a[i - 1], a[i - w - 1]], n = p[0] + p[1] + p[2] + p[3] + p[4] + p[5] + p[6] + p[7]; if (n < 2 || n > 6) continue;
    let t = 0; for (let q = 0; q < 8; q++) if (!p[q] && p[(q + 1) % 8]) t++; if (t !== 1) continue; if (s ? p[0] && p[2] && p[6] || p[0] && p[4] && p[6] : p[0] && p[2] && p[4] || p[2] && p[4] && p[6]) continue; del.push(i); }
    for (const i of del) a[i] = 0; if (del.length) more = true; } }
}
let strung = {};
function string(text) { // where the wires and bulbs go, in the landscape's own units
  if (strung.text === text) return strung; const S6 = 6, [x, y, w, h] = ROOF, cv = document.createElement('canvas'), W = cv.width = w * S6, H = cv.height = h * S6, g = cv.getContext('2d', { willReadFrequently: true }); let f = H * .8;
  const font = () => { g.font = `400 ${f}px Gabarito, system-ui, sans-serif`; g.letterSpacing = f * .1 + 'px'; }; font(); const m = g.measureText(text).width; if (m > W * .96) { f *= W * .96 / m; font(); } g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2 + f * .05, H * .54);
  const D = g.getImageData(0, 0, W, H).data, a = new Uint8Array(W * H), P = []; for (let i = 0; i < a.length; i++) a[i] = D[i * 4 + 3] > 110 ? 1 : 0; thin(a, W, H); for (let i = 0; i < a.length; i++) if (a[i]) P.push(i);
  const step = Math.max(2.6, Math.min(3.9, f / S6 * .125)) * S6, left = new Set(P), bulbs = [], wires = [], next = i => [1, W, -1, -W, W + 1, W - 1, -W - 1, 1 - W].map(d => i + d).filter(q => left.has(q)), gap = (p, q) => Math.hypot(p % W - q % W, (p / W | 0) - (q / W | 0));
  for (const e of P.filter(p => next(p).length === 1).concat(P)) { if (!left.has(e)) continue; let p = e, run = step; const line = [p];
    while (p !== undefined) { left.delete(p); if (run >= step && bulbs.every(b => gap(b, p) >= step * .72)) { bulbs.push(p); run = 0; } const q = next(p)[0]; if (q !== undefined) { run += gap(p, q); line.push(q); } p = q; } if (line.length > 3) wires.push(line); }
  const at = i => [x + i % W / S6, y + (i / W | 0) / S6]; return strung = { text, r: step / S6, bulbs: bulbs.map(at), wires: wires.map(l => l.map(at)) };
}
function writing(c, text, glow = GLOW[0], hex = '') {
  if (!text) return; const { r, bulbs, wires } = string(text); c.save(); c.lineCap = c.lineJoin = 'round'; c.strokeStyle = 'rgba(38,26,12,.55)'; c.lineWidth = .8; for (const l of wires) { c.beginPath(); for (const [u, v] of l) c.lineTo(u, v + .5); c.stroke(); }
  const disc = (u, v, R, L) => { const q = c.createRadialGradient(u, v, 0, u, v, R); for (const [p, k] of L) q.addColorStop(p, k); c.fillStyle = q; c.fillRect(u - R, v - R, 2 * R, 2 * R); };
  const own = hex && rgb(hex), up = own && Math.max(1, 150 / Math.max(1, ...own)), q = own && own.map(v => Math.min(255, Math.round(v * up) || 0)), at = (k, a) => `rgba(${q.map(v => Math.round(v + (255 - v) * k))},${a})`; // even the darkest colour still gives some light
  c.globalCompositeOperation = 'screen'; for (const [u, v] of bulbs) disc(u, v + .6, r * (2.2 + 1.9 * glow), q ? [[0, at(.12, .34 - .17 * glow)], [.4, at(0, .13 - .05 * glow)], [1, at(0, 0)]] : [[0, `rgba(255,178,82,${.3 - .17 * glow})`], [.4, `rgba(255,150,50,${.1 - .045 * glow})`], [1, 'rgba(255,130,30,0)']]);
  c.globalCompositeOperation = 'source-over'; for (const [u, v] of bulbs) disc(u, v, r * .44, q ? [[0, at(.8, 1)], [.4, at(.45, 1)], [.85, at(.05, 1)], [1, at(0, 0)]] : [[0, '#fffef6'], [.45, '#fff0c4'], [.85, '#ffc766'], [1, 'rgba(226,140,40,0)']]); c.restore();
}
const signs = $('sign'); let signed = ''; // the sign has its own canvas, three times as sharp, so it stays bright when the weather dims the birds
function hang() { const t = shopOf(view()).roof || '', m = gloomy(), hue = tintOf('roof'), k = t + '|' + m + '|' + hue; if (signed === k) return; signed = k; const c = signs.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, signs.width, signs.height); c.setTransform(3, 0, 0, 3, -SIGN[0] * 3, -SIGN[1] * 3); writing(c, t, m > 5 && (m - 6) % 4 === 2 ? .6 : GLOW[dim(m)], hue); }
document.fonts?.load('400 60px Gabarito').then(() => { strung = {}; signed = ''; hang(); }, () => {});

/* ---------- colours: one part of every store item can be painted ----------
   S.shop.tint = { car: '1f4fd8' } holds the chosen colours; an item that isn't there has its own. DYE in data.js (art/dye.py) says for each item where it is in its sheet, its own
   colour, how it takes a new one, and how bright it is in each weather. scenes/dye.webp holds a stencil for each, white where the colour goes, laid end to end (three pictures for a car).
   'paint' is for the cars, which come with a picture in white paint and one in black: every colour is mixed from the two, so that what the car reflects stays. 'coat' keeps the shine on top of a coloured surface, 'plain' is for things that were white or grey, and 'shades' turns every colour in a pattern into a shade of the new one. */
const PAINT = 5, whole = k => k.startsWith('crow') ? 'crow' : k, tintOf = (k, s = shopOf(view())) => /^[0-9a-f]{6}$/.test(s.tint?.[whole(k)]) ? s.tint[whole(k)] : ''; // the scarecrow's outfits have a stencil each
const LINEAR = Float32Array.from({ length: 256 }, (_, i) => (i /= 255) <= .04045 ? i / 12.92 : ((i + .055) / 1.055) ** 2.4), SCREEN = Uint8ClampedArray.from({ length: 4097 }, (_, i) => 255 * ((i /= 4096) <= .0031308 ? i * 12.92 : 1.055 * i ** (1 / 2.4) - .055) + .5);
const rgb = hex => [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)), light = hex => rgb(hex).map(v => LINEAR[v]), show = v => SCREEN[Math.round(4096 * (v < .7 ? Math.max(0, v) : .7 + .3 * Math.tanh((v - .7) / .3)))]; // very bright paint fades softly to white
const stencils = {}; let stencilFile = null; // the stencils that are ready: { w, h, a }
function stencil(k) {
  const p = stencils[k] ||= (async () => { const L = Object.keys(DYE); stencilFile ||= unpack('scenes/dye.webp', L.map(i => DYE[i].size), () => 'image/webp').catch(e => { stencilFile = null; throw e; });
    const im = await load((await stencilFile)[L.indexOf(k)]), x = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), w = x.canvas.width = im.width, all = x.canvas.height = im.height, car = DYE[k].how === 'paint', h = car ? all / 3 : all; x.drawImage(im, 0, 0); const d = x.getImageData(0, 0, w, all).data, a = new Uint8Array(w * h), from = (all - h) * w; for (let i = 0; i < a.length; i++) a[i] = d[(from + i) * 4]; p.ready = { w, h, a, d: car && d }; dirty = true; return p.ready; })();
  p.catch(() => { if (stencils[k] === p) delete stencils[k]; }); return p;
}
function recolour(k, hex, im, sx, sy, sw, sh, mx, my, m = 0) { // a piece of a picture in the new colour. mx, my is where the piece is in the stencil, m the weather
  const { w, h, a, d: both } = stencils[k].ready, d = DYE[k], x = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); x.canvas.width = sw; x.canvas.height = sh; x.drawImage(im, sx, sy, sw, sh, 0, 0, sw, sh);
  const I = x.getImageData(0, 0, sw, sh), p = I.data, [r1, g1, b1] = light(hex), [r0, g0, b0] = d.mean?.[m] || light(d.c.slice(1)), lum = (r, g, b) => .2126 * r + .7152 * g + .0722 * b, L0 = lum(r0, g0, b0), aa = r0 * r0 + g0 * g0 + b0 * b0, bb = r0 + g0 + b0, det = aa * 3 - bb * bb, lit = d.mean ? d.mean[m].map((v, i) => Math.min(2, v / d.mean[0][i])) : [1, 1, 1], haze = (d.haze || []).map((v, i) => v * lit[i]), mist = d.haze ? .2 : 0;
  for (let j = 0; j < sh; j++) { const v = my + j; if (v < 0 || v >= h) continue; for (let i = 0; i < sw; i++) {
    const u = mx + i; if (u < 0 || u >= w) continue; const t = a[v * w + u] / 255, o = (j * sw + i) * 4; if (t < .02 || !p[o + 3]) continue; const r = LINEAR[p[o]], g = LINEAR[p[o + 1]], b = LINEAR[p[o + 2]]; let R, G, B; if (d.how === 'paint') { const n = (v * w + u) * 4, black = n + w * h * 4, mix = (i, c) => LINEAR[both[black + i]] + (LINEAR[both[n + i]] - LINEAR[both[black + i]]) * c * 1.06; R = mix(0, r1); G = mix(1, g1); B = mix(2, b1); }
    else if (d.how === 'coat') { const pc = r * r0 + g * g0 + b * b0, ps = r + g + b; let D = (3 * pc - bb * ps) / det, S = (aa * ps - bb * pc) / det; if (S < 0) { S = 0; D = pc / aa; } if (D < 0) { D = 0; S = ps / 3; } R = r + D * (r1 - r0); G = g + D * (g1 - g0); B = b + D * (b1 - b0); }
    else if (d.how === 'plain') { const q = (c, c0, c1) => { const s = c / c0; return s > 1.3 ? 1.3 * c1 + (s - 1.3) * c0 : s * c1; }; R = q(r, r0, r1); G = q(g, g0, g1); B = q(b, b0, b1); }
    else { const s = lum(r, g, b) / L0; if (d.mean) { R = r1 * s * lit[0]; G = g1 * s * lit[1]; B = b1 * s * lit[2]; if (mist) { R += (haze[0] - R) * mist; G += (haze[1] - G) * mist; B += (haze[2] - B) * mist; } } else { const q = Math.min(1, s), e = Math.min(1, Math.max(0, s - 1) / d.top) * .72; R = r1 * q + (1 - r1) * e; G = g1 * q + (1 - g1) * e; B = b1 * q + (1 - b1) * e; } }
    p[o] += (show(R) - p[o]) * t; p[o + 1] += (show(G) - p[o + 1]) * t; p[o + 2] += (show(B) - p[o + 2]) * t;
  } }
  x.putImageData(I, 0, 0); return x.canvas;
}
const coats = {}; let trial = null; // the last colour each thing was painted; and { k, hex } while a colour is only being tried
function cel(k, im, x, y, w, h) { // one picture from a sheet, in the colour it has now: what to give drawImage
  const hex = trial ? trial.k === whole(k) ? trial.hex : tintOf(k, shopOf(S)) : tintOf(k); if (!hex) return [im, x, y, w, h]; const p = stencils[k]; if (!p?.ready) { stencil(k).catch(() => {}); return [im, x, y, w, h]; }
  const [X, Y, W, H] = DYE[k].at; if (trial?.k === whole(k)) return [recolour(k, hex, im, x, y, w, h, x - X, y - Y), 0, 0, w, h];
  if (coats[k]?.hex !== hex) coats[k] = { hex, cv: recolour(k, hex, im, X, Y, W, H, 0, 0) }; return [coats[k].cv, x - X, y - Y, w, h];
}
const IN = { hills: ['hills', 'both'], trees: ['trees'], cliff: ['cliff'], pond: ['pond'], house: ['house'] }; // which pictures of the landscape each upgrade's colour is in
const land = {}; // the upgrades' pictures in their new colours
function painted(f, im, m, tint) { // the picture f of the landscape in weather m
  const [X, Y, w, h] = PLOT[f], src = m ? SHEET[f] : [0, 0], k = UPS.find(i => IN[i].includes(f)), hex = tint?.[k]; if (!hex || !DYE[k].mean[m]) return [im, ...src, w, h]; // the lilies are gone in a drought, and in some seasons other things are
  const key = f + m, id = hex, trying = trial?.k === k; if (!trying && land[key]?.id === id) return [land[key].cv, 0, 0, w, h]; const [x, y, W, H] = DYE[k].at, cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.width = w; cv.height = h; c.drawImage(im, ...src, w, h, 0, 0, w, h); const l = Math.max(0, x - X), t = Math.max(0, y - Y), pw = Math.min(w, x + W - X) - l, ph = Math.min(h, y + H - Y) - t;
  c.clearRect(l, t, pw, ph); c.drawImage(recolour(k, hex, im, src[0] + l, src[1] + t, pw, ph, X + l - x, Y + t - y, m), l, t); if (!trying) land[key] = { id, cv }; return [cv, 0, 0, w, h];
}
const landTint = s => Object.fromEntries(UPS.map(k => [k, s[k] && tintOf(k, s)]).filter(e => e[1]));

/* The landscape upgrades are pictures with soft edges laid over the landscape, one set for each weather (art/upgrades.py).
   Fine weather has a file for each; the others have one file each with every upgrade in it. "both" is the hills behind the new trees. */
const UPS = ['hills', 'trees', 'cliff', 'pond', 'house'], PLOT = { hills: [100, 0, 1150, 470], trees: [0, 0, 1330, 860], both: [0, 0, 1250, 470], cliff: [1050, 180, 870, 520], pond: [380, 600, 1120, 360], house: [700, 400, 630, 380] };
const SHEET = { trees: [0, 0], pond: [0, 860], cliff: [0, 1220], both: [1330, 0], hills: [1330, 470], house: [1330, 940] };
const onShow = s => s.off?.length ? { ...s, ...Object.fromEntries(s.off.map(k => [k, false])) } : s; // what is on show: without the upgrades that are switched off (S.shop.off), which stay bought
const layers = s_ => { const s = onShow(s_), both = s.hills && s.trees; return UPS.filter(k => s[k] && !(both && k === 'hills')).flatMap(k => both && k === 'trees' ? ['trees', 'both'] : [k]); };
const sheets = {}, plot = f => sheets[f] ||= (MOODS.indexOf(f) > 5 ? lookPic(MOODS.indexOf(f), 1).then(load) : load(`scenes/up-${f}.webp`)).catch(e => { delete sheets[f]; throw e; });
async function lay(c, L, m, tint = {}) { const [I] = await Promise.all([Promise.all(L.map(k => plot(m ? MOODS[m] : k))), ...Object.keys(tint).map(stencil)]); return () => L.forEach((k, i) => c.drawImage(...painted(k, I[i], m, tint), ...PLOT[k])); }
async function dress(cv) { // lays the bought upgrades over one picture of the landscape
  const sides = brims(cv.parentElement);
  const L = layers(shopOf(view())), tint = landTint(shopOf(view())), key = [L.join(), ...Object.entries(tint).map(e => e.join(' '))].join('|'); if (cv.dataset.on === key) return sides; cv.dataset.on = key; const c = cv.getContext('2d');
  try { const draw = await lay(c, L, +cv.dataset.m, tint); if (cv.dataset.on !== key) return; c.clearRect(0, 0, 1920, 1080); draw(); if (cv.dataset.m === '0') { depth = null; dirty = true; } } catch { if (cv.dataset.on === key) cv.dataset.on = '?'; }
  return sides;
}
const dressAll = () => document.querySelectorAll('.ups').forEach(dress);
function flow(c, now) { // the waterfall, the fountain and their spray keep moving
  const s = onShow(shopOf(view())), m = dim(gloomy()); if (still.matches || m > 3) return; const t = now / 1000, fr = v => v - Math.floor(v); c.save(); c.lineCap = 'round';
  if (s.cliff) {
    for (let i = 0; i < 150; i++) { const a = fr(i * .618034), z = fr(i * .3819 + .2), k = fr(t * (.42 + .22 * z) + z * 7), q = k * k * .6 + k * .4, x = 1529 + a * 143 - q * (11 + 5 * a), y = 305 + q * 212, l = 9 + 26 * q; c.strokeStyle = `rgba(255,255,255,${(.10 + .30 * z) * Math.min(1, k * 8, (1 - k) * 6)})`; c.lineWidth = .8 + 1.5 * z; c.beginPath(); c.moveTo(x, y); c.lineTo(x - l * .05, y + l); c.stroke(); }
    for (let i = 0; i < 9; i++) { const k = fr(t * .16 + i / 9), w = 26 + 46 * k; c.globalAlpha = .34 * Math.sin(Math.PI * k); c.drawImage(SPRAY, 1524 + fr(i * .618) * 126 - w + 10 * k, 518 - 30 * k - w * .6, w * 2, w * 1.2); } c.globalAlpha = 1;
  }
  if (s.pond) {
    c.fillStyle = 'rgba(240,250,255,.85)'; const drop = (x, y, r, a) => { c.globalAlpha = a; c.beginPath(); c.ellipse(x, y, r * .75, r * 1.5, 0, 0, 7); c.fill(); };
    for (const [n, y0, r0, r1, y1, sp] of [[14, 683, 1, 14, 720, 1.5], [26, 730, 30, 36, 764, 1.5], [44, 773, 60, 66, 836, 1.05]]) for (let i = 0; i < n; i++) { const a = fr(i * .618034) * 6.283, k = fr(t * sp + i * .3819), R = r0 + (r1 - r0) * Math.sqrt(k); drop(654 + Math.cos(a) * R, y0 + (y1 - y0) * k * k + Math.sin(a) * R * .2 - (n === 14 ? 10 * Math.sin(Math.PI * Math.min(1, k * 2)) : 0), .9 + .5 * fr(i * .27), .75 * Math.min(1, k * 6)); }
    c.strokeStyle = '#e6f2f7'; c.lineWidth = 1; for (let i = 0; i < 6; i++) { const k = fr(t * .8 + i / 6), a = fr(i * .618) * 6.283; c.globalAlpha = .5 * (1 - k); c.beginPath(); c.ellipse(654 + Math.cos(a) * 63, 840 + Math.sin(a) * 13, 3 + 13 * k, 1 + 3.5 * k, 0, 0, 7); c.stroke(); }
  }
  c.restore();
}

/* The sheikh walks a loop round the whole landscape (WALK in data.js, from art/walk.py). A picture of how far away everything
   is lets him pass behind trees, the fence and the house. At four places he stops, and an eagle from the landscape flies to his glove to be fed. */
const CELL = { w: 149, h: 216, foot: [.3564, .8913], tall: .7735, glove: [.7378, .3849] }, MEAL = 5200, PAUSE = 2600;
let depth = null, depths = null, sheikh = null, hawk = ''; // hawk is the eagle on his glove, or on its way there or back
const mc = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
function near() { // the distances as they are now: upgrades change some of them
  if (depth) return depth; if (!depths) { depths = {}; load('scenes/depth.webp').then(i => { const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); x.canvas.width = 960; x.canvas.height = 540; x.drawImage(i, 0, 0); depths.d = x.getImageData(0, 0, 960, 540).data; dirty = true; }, () => { depths = null; }); }
  if (!depths?.d) return null; const x = document.createElement('canvas').getContext('2d', { willReadFrequently: true }), up = document.querySelector('.ups'); x.canvas.width = 960; x.canvas.height = 540; if (up) x.drawImage(up, 0, 0, 960, 540); const u = x.getImageData(0, 0, 960, 540).data; depth = new Uint8Array(960 * 540); for (let i = 0; i < depth.length; i++) depth[i] = depths.d[i * 4 + (u[i * 4 + 3] > 128 ? 1 : 0)]; return depth;
}
const eagles = birds => birds.filter(i => eagle(i) && art[i] && diner?.id !== i && landing?.id !== i && settling?.id !== i && leaving?.id !== i && !posted(i) && days.aboard() !== i && !swirl?.ids.has(i));
function stroll(now, birds) { // where he is and what he is doing
  const N = WALK.steps.length; if (!sheikh) { const L = Object.values(WALK.stops), a = still.matches ? WALK.stops.lawn : pick(L); sheikh = { at: (a + N - (still.matches ? 0 : 14)) % N, t: now, go: 0 }; }
  const w = sheikh, dt = Math.min(120, now - w.t); w.t = now;
  if (hawk && !birds.includes(hawk)) { hawk = ''; w.stop = null; } // the eagle has been sold
  if (w.stop) { const t = now - w.stop.t0; if (t > (w.stop.id ? HOP * 2 + MEAL : PAUSE)) { w.stop = null; hawk = ''; } }
  else if (!still.matches) { const a = Math.floor(w.at); w.at = (w.at + dt / 500) % N; w.go += dt / 1000; const b = Math.floor(w.at); if (a !== b && Object.values(WALK.stops).includes(b)) { const L = eagles(birds); hawk = L.length ? pick(L) : ''; delete acts[hawk]; w.at = b; w.stop = { t0: now, id: hawk }; } }
  const s = onShow(shopOf(view())), i = Math.floor(w.at), k = w.at - i, p = WALK.steps[i], q = WALK.steps[(i + 1) % N], y = v => v[v[0] > 1100 ? s.cliff ? 2 : 1 : s.hills ? 2 : 1], mix = (a, b) => a + (b - a) * k; return Object.assign(w, { x: mix(p[0], q[0]), y: mix(y(p), y(q)), h: mix(p[3], q[3]), way: p[4], far: mix(p[5], q[5]) });
}
function drawSheikh(c, now) {
  const im = props.sheikh?.im, w = sheikh, D = near(); if (!im || !D) return; const H = w.h / CELL.tall, W = H * CELL.w / CELL.h, x0 = w.x - CELL.foot[0] * W, y0 = w.y - CELL.foot[1] * H, X = Math.floor(x0), Y = Math.floor(y0), cw = Math.ceil(W) + 2, ch = Math.ceil(H) + 2, stop = w.stop, t = stop ? now - stop.t0 : 0, sit = stop?.id && t > HOP && t < HOP + MEAL;
  let col = Math.floor(w.go * 8) % 8, line = w.way; if (stop || still.matches) { line = 8; col = !stop?.id ? 0 : sit && (t - HOP) % 1300 > 450 ? 2 : 1; }
  mc.canvas.width = cw; mc.canvas.height = ch; mc.save(); mc.translate(w.x - X, w.y - Y); mc.scale(w.h * .3, w.h * .06); const g = mc.createRadialGradient(-.15, 0, 0, -.15, 0, 1); g.addColorStop(0, 'rgba(8,18,10,.5)'); g.addColorStop(1, 'rgba(8,18,10,0)'); mc.fillStyle = g; mc.fillRect(-1.2, -1, 2.4, 2); mc.restore(); mc.imageSmoothingQuality = 'high'; mc.drawImage(...cel('sheikh', im, col * CELL.w, line * CELL.h, CELL.w, CELL.h), x0 - X, y0 - Y, W, H);
  const I = mc.getImageData(0, 0, cw, ch), d = I.data; for (let y = 0; y < ch; y++) for (let x = 0; x < cw; x++) { const u = X + x, v = Y + y; if (u >= 0 && v >= 0 && u < 1920 && v < 1080 && D[(v >> 1) * 960 + (u >> 1)] < w.far - 2.5) d[(y * cw + x) * 4 + 3] = 0; } mc.putImageData(I, 0, 0); c.drawImage(mc.canvas, X, Y);
}
function drawHawk(c, now) { // the eagle's flight to the glove, its meal and its way home
  const w = sheikh, id = hawk; if (!id || !w?.stop || !art[id]) return; const t = now - w.stop.t0, H = w.h / CELL.tall, W = H * CELL.w / CELL.h, to = [w.x + (CELL.glove[0] - CELL.foot[0]) * W, w.y + (CELL.glove[1] - CELL.foot[1]) * H], u = w.h * .00139;
  if (t < HOP) flight(c, id, ease(t / HOP), true, now, to, u); else if (t > HOP + MEAL) flight(c, id, 1 - ease((t - HOP - MEAL) / HOP), false, now, to, u);
  else { const k = (t - HOP) % 1300, bite = k > 450 ? Math.sin(Math.PI * (k - 450) / 850) : 0; paint(c, id, ...to, u, 0, { ...REST, head: -10 * bite * Math.abs(Math.sin(k / 90)), tilt: -5 * bite, flap: t < HOP + 500 ? .5 + .4 * Math.cos(now / 45) : null, air: true, dry: true }); }
}
/* The canoeist, the paraglider and the didgeridoo player share one sheet of pictures (art/folk.py); FOLK in data.js says where each one is. */
let canoe = null, glider = null, swirl = null;
function folk(c, k, way, step, x, y, z = 1, lean = 0) { // one picture of them, standing on x, y
  const f = FOLK[k], im = props.folk?.im; if (!im) return; const [w, h] = f.cell, row = k === 'glider' ? Math.floor(way / 12) : way, col = k === 'glider' ? way % 12 : step;
  c.save(); c.translate(x, y); if (lean) { c.translate(0, -110 * z); c.rotate(lean); c.translate(0, 110 * z); } c.imageSmoothingQuality = 'high'; c.drawImage(...cel(k, im, col * w, f.y + row * h, w, h), -f.foot[0] * z, -f.foot[1] * z, f.size[0] * z, f.size[1] * z); c.restore();
}
function ring(c, x, y, r, a, w = 1.4) { c.strokeStyle = `rgba(240,250,252,${a})`; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, r, r * .24, 0, 0, 7); c.stroke(); }
const FUME = puff([0, 'rgba(240,242,240,.72)'], [.5, 'rgba(232,236,234,.34)'], [1, 'rgba(225,230,228,0)']);
function paddle(now) { // where the canoe is: it goes round FOLK.canoe.route, four steps a second
  const R = FOLK.canoe.route, w = canoe ||= { at: 8, t: now, go: 0, wake: [], smoke: [], next: 0 }, dt = Math.min(120, now - w.t); w.t = now; if (!still.matches) { w.at = (w.at + dt / 250) % R.length; w.go += dt / 1000; }
  const i = Math.floor(w.at), k = w.at - i, p = R[i], q = R[(i + 1) % R.length], mix = n => p[n] + (q[n] - p[n]) * k; w.x = mix(0); w.y = mix(1); w.z = mix(2); w.way = Math.round(p[3]) % 12; w.step = Math.floor(w.go * 5.6) % 16; return w;
}
function drawCanoe(c, now) {
  const w = canoe, f = FOLK.canoe, { x, z } = w, y = w.y + (still.matches ? 0 : 1.2 * z * Math.sin(now / 700)); c.save();
  if (!still.matches && now > w.next) { w.next = now + 260; w.wake.push([w.x, w.y, z, now]); const [u, v] = f.smoke[w.way][w.step], big = now % 5200 < 1100; w.smoke.push([x + u * z, y + v * z, z * (big ? 1.7 : 1), now]); }
  w.wake = w.wake.filter(p => now - p[3] < 3600); w.smoke = w.smoke.filter(p => now - p[3] < 4200);
  for (const p of w.wake) { const k = (now - p[3]) / 3600; ring(c, p[0], p[1] + 2 * p[2], (26 + 62 * k) * p[2], .34 * (1 - k)); }
  c.fillStyle = 'rgba(8,34,44,.26)'; c.beginPath(); const flat = Math.abs(Math.cos(w.way * Math.PI / 6)); c.ellipse(x, y + 5 * z, (34 + 62 * flat) * z, (13 - 4 * flat) * z, 0, 0, 7); c.fill();
  if (w.step % 8 < 5) { const [u, v] = f.tip[w.way][w.step], k = w.step % 8 / 5; ring(c, x + u * z, y + Math.min(v, 14) * z, (5 + 9 * k) * z, .75 - .4 * k, 1.6); }
  folk(c, 'canoe', w.way, w.step, x, y, z);
  for (const p of w.smoke) { const k = (now - p[3]) / 4200, r = (3 + 17 * k) * p[2]; c.globalAlpha = Math.min(1, k * 12) * (1 - k) * .95; c.drawImage(FUME, p[0] + 26 * k * k + 4 * Math.sin(k * 9 + p[3]) * k - r, p[1] - 46 * k * p[2] - r, r * 2, r * 2); }
  c.restore();
}
/* The paraglider flies round a long oval: near us to the right, then further off to the left. On the near side a banner runs out behind him. */
const LAP = 64000, JEFF = 'my name is jeff', LONG = 330, TALL = 42; let banner = null;
const soar = u => { const a = u * 2 * Math.PI, far = .5 - .5 * Math.cos(a); return { x: 960 + 610 * Math.sin(a), y: 322 - 66 * far + 9 * Math.sin(a * 3), z: 1.06 - .3 * far, way: Math.round(Math.atan2(.42 * Math.sin(a), Math.cos(a)) / (2 * Math.PI) * 24 + 24) % 24 }; };
function cloth() { // the banner, drawn once at three times its size
  if (banner) return banner; const cv = document.createElement('canvas'), g = cv.getContext('2d'); cv.width = LONG * 3; cv.height = TALL * 3; g.fillStyle = '#fffdf6'; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = '#d8202f'; g.fillRect(0, 0, cv.width, 12); g.fillRect(0, cv.height - 12, cv.width, 12);
  let f = 96; do { g.font = `800 ${f}px Gabarito, system-ui, sans-serif`; f -= 2; } while (g.measureText(JEFF).width > cv.width - 60); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#16181d'; g.fillText(JEFF, cv.width / 2, cv.height / 2 - 6); return banner = cv;
}
document.fonts?.load('800 60px Gabarito').then(() => { banner = null; }, () => {});
const out = u => { const v = (u + .5) % 1; return Math.max(0, Math.min(1, (v - .325) * 40, (.68 - v) * 40)); }; // how much of the banner is out: about a third of every lap
function trail(c, p, far, now) {
  const cv = cloth(), [u, v] = FOLK.glider.tie[p.way], x0 = p.x + u * p.z - 22, y0 = p.y + v * p.z, n = 55, w = LONG / n, shown = Math.ceil(n * far), wave = d => still.matches ? 0 : (1.5 + d * .022) * Math.sin(d / 38 - now / 210);
  c.save(); c.strokeStyle = 'rgba(250,250,245,.95)'; c.lineWidth = 1.6; c.beginPath(); for (const e of [-1, 1]) { c.moveTo(p.x + u * p.z, y0); c.lineTo(x0, y0 + e * TALL * .46 + wave(0)); } c.stroke();
  for (let i = 0; i < shown; i++) { const d = i * w, y = y0 + wave(d) + d * .025, k = (wave(d + 6) - wave(d)) / 6; c.drawImage(cv, cv.width - (i + 1) * w * 3, 0, w * 3, cv.height, x0 - d - w, y - TALL / 2, w + .6, TALL); c.fillStyle = k > 0 ? `rgba(20,30,50,${Math.min(.3, k * .75)})` : `rgba(255,255,255,${Math.min(.3, -k * .5)})`; c.fillRect(x0 - d - w, y - TALL / 2, w + .3, TALL); }
  c.restore();
}
function drawGlider(c, now) {
  const w = glider ||= { u: still.matches ? 0 : .66, t: now }; if (!still.matches) w.u = (w.u + Math.min(120, now - w.t) / LAP) % 1; w.t = now; const p = soar(w.u), far = out(w.u); w.out = far; if (far && props.folk?.im) trail(c, p, far, now); folk(c, 'glider', p.way, 0, p.x, p.y, p.z, still.matches ? 0 : .035 * Math.sin(now / 1100));
}
/* Pressing the didgeridoo player calls up a murmuration: 15 birds leave their places, swirl together and go home. Birds from the landscape that are alive go first, and starlings from outside make up the number. */
const DIDGE = 866, FLOCK = 15, SWIRL = { up: 2300, all: 16000 };
function drawDidge(c, now) {
  const f = FOLK.didge, im = props.folk?.im, on = swirl && now - swirl.t0 < SWIRL.all - 1500, k = still.matches ? 0 : Math.floor(now / (on ? 95 : 210)) % f.steps; if (im) c.drawImage(...cel('didge', im, k * f.cell[0], f.y, ...f.cell), ...f.box); if (!on || still.matches) return;
  c.save(); c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const q = (now / 900 + i / 3) % 1; c.strokeStyle = `rgba(255,244,214,${.75 * Math.sin(Math.PI * q)})`; c.lineWidth = 2.4; c.beginPath(); c.arc(f.end[0], f.end[1], 8 + 30 * q, 2.0, 3.5); c.stroke(); } c.restore();
}
function didgeHit() {
  const b = document.createElement('button'); b.id = 'didgeHit'; b.className = 'person'; b.setAttribute('aria-label', 'Didgeridoo player: call up a murmuration'); b.title = 'Call up a murmuration'; b.style.cssText = `left:${312 / 19.2}%;top:${890 / 10.8}%;width:max(44px,${110 / 19.2}%);height:max(44px,${115 / 10.8}%)`; b.onclick = murmur; return b;
}
function murmur() {
  const now = performance.now(); if (busy || visit || swirl && now - swirl.t0 < SWIRL.all) return; Sound.didge(SWIRL.all / 1000 - 1); if (still.matches) { say('<b>He plays one long, low note.</b>'); return; }
  const mine = shuffle(alive().filter(i => art[i] && diner?.id !== i && hawk !== i && landing?.id !== i && settling?.id !== i && leaving?.id !== i && !posted(i) && days.aboard() !== i)).slice(0, FLOCK); need('starling').catch(() => {});
  swirl = { t0: now, ids: new Set(mine), birds: Array.from({ length: FLOCK }, (_, i) => ({ id: mine[i] || 'starling', home: !!mine[i], a: i * 2.39996, r: Math.sqrt((i + .5) / FLOCK), wait: Math.random() * 900, side: i % 2, y: 150 + Math.random() * 260, ph: Math.random() * 6 })) }; mine.forEach(i => delete acts[i]); dirty = true;
  say(`<b>A murmuration!</b> ${mine.length === FLOCK ? 'Fifteen of your birds are' : mine.length ? `${mine.length === 1 ? 'One of your birds is' : `${mine.length} of your birds are`} up with a flock of starlings` : 'Fifteen starlings are'} ${mine.length && mine.length < FLOCK ? '' : 'swirling overhead'}.`.replace(' .', '.'));
}
function flockAt(b, s) { // where one bird is in the swirling flock: the middle loops about the sky, and the flock turns, stretches and folds as it goes
  const mid = v => [960 + 460 * Math.sin(.62 * v - 1.1), 345 + 92 * Math.sin(1.24 * v + .4)], v = s - b.r * .55 * (1 + Math.sin(b.a)) * .7, [x, y] = mid(v), [p, q] = mid(v + .1), d = Math.atan2(q - y, p - x), t = b.a + s * 1.7, along = b.r * Math.cos(t) * (150 + 85 * Math.sin(s * .9)), across = b.r * Math.sin(t) * (74 + 44 * Math.sin(s * 1.35 + 1)); return [x + along * Math.cos(d) - across * Math.sin(d), y + along * Math.sin(d) + across * Math.cos(d), .098 + .026 * Math.sin(t + .8)];
}
function drawSwirl(c, now, here) {
  const t = now - swirl.t0; for (const b of swirl.birds) {
    if (!art[b.id] || b.home && !here.includes(b.id)) continue; const w = b.home ? nest(b.id) : [b.side ? 1990 : -70, b.y, .1, 0], spot = m => { const q = ease((m - b.wait) / SWIRL.up) * (1 - ease((m - SWIRL.all + SWIRL.up + b.wait) / SWIRL.up)), [x, y, u] = flockAt(b, m / 1000); return [w[0] + (x - w[0]) * q, w[1] + (y - w[1]) * q, w[2] + (u - w[2]) * q, q]; };
    const [x, y, u, q] = spot(t), [p, r] = spot(t + 60), up = q > 0, face = !up ? w[3] : p > x ? 1 : 0; b.face = up && Math.abs(p - x) < .6 ? b.face ?? face : face; // not flickering when it flies straight up or down
    paint(c, b.id, x, y, u, b.face, up ? { ...REST, air: true, tilt: Math.max(-16, Math.min(16, (y - r) * 1.6)), flap: .15 + .85 * Math.cos(now / 34 + b.ph) } : REST);
  }
}
window.Folk = { entire, rares, get onTray() { return onTray; }, get canoe() { return canoe; }, get glider() { return glider; }, get swirl() { return swirl; }, get sheet() { return props.folk?.im; }, get art() { return art; }, soar, out, flockAt, says: JEFF, land: s => landOf(s), unland: (t, r) => unland(t, r) }; // only for art/test.html
window.DaysTest = days.test;
function folkShot(x, k) { // on the store's card
  if (k === 'canoe') { folk(x, 'canoe', 7, 2, 1725, 668, 1.35); const [u, v] = FOLK.canoe.smoke[7][2]; for (let i = 0; i < 6; i++) { const r = 5 + i * 3.2; x.globalAlpha = .9 - i * .13; x.drawImage(FUME, 1725 + u * 1.35 + i * i * .9 - r, 668 + v * 1.35 - i * 9 - r, r * 2, r * 2); } x.globalAlpha = 1; }
  else if (k === 'glider') { const p = { x: 1040, y: 262, z: 1.12, way: 0 }; trail(x, p, 1, 0); folk(x, 'glider', 23, 0, p.x, p.y, p.z); } else { const f = FOLK.didge; x.drawImage(...cel('didge', props.folk.im, 0, f.y, ...f.cell), ...f.box); }
}
function stand(c, k, pose = 0) { const f = file(k), i = props[f]?.im, b = BOX[f]; if (i) { const n = f === 'cars' ? CARS.length : k.length === 1 ? POSES.length : 1; if (f === 'cars') pose = CARS.indexOf(k); const w = i.width / n; c.drawImage(...cel(k, i, w * pose, 0, w, i.height), ...b); } }
/* The person lifts their binoculars now and then to watch one of the birds; a bird now and then flies to the feeder and back. */
let watching = null, nextWatch = 0, diner = null, nextDiner = 0;
const HOP = 1500, EAT = 2600; // the flight each way, and one round of pecking
function watcher(now, birds) { // returns the pose to draw
  if (still.matches || !birds.length) return 0;
  if (!watching) { if (!nextWatch) nextWatch = now + 1500 + Math.random() * 4000; if (now < nextWatch) return 0;
    const id = diner && Math.random() < .5 ? diner.id : pick(birds), at = diner?.id === id ? TRAY : spotFor(id), a = Math.atan2(at[0] - SEAT[0], (at[1] - SEAT[1]) * 3.6) * 180 / Math.PI;
    const p = Object.keys(TURNED).reduce((x, y) => Math.abs(TURNED[y] - a) < Math.abs(TURNED[x] - a) ? y : x); watching = { t0: now, id, p: POSES.indexOf(p), ms: 3200 + Math.random() * 3200 }; if (diner?.id !== id && view().b[id]?.alive && !acts[id]) act(id, 'look', 1200); }
  const t = now - watching.t0; if (t > watching.ms + 560) { watching = null; nextWatch = now + 4000 + Math.random() * 9000; return 0; }
  return t < 280 || t > watching.ms + 280 ? 1 : watching.p;
}
// A bird chosen for the feeder stays there. Others that fly up see it is taken, turn round and go home.
let settling = null, leaving = null; // { id, t0 }: the chosen bird on its way there, and the one before it on its way home
const STAY = 200, guestOf = v => { const s = shopOf(v), g = s.feeder && s.guest; return g && v.b[g]?.own ? g : ''; };
/* The deluxe stand has three places, kept in S.shop.stars. It stands right at the front of the picture, so birds on it are drawn as near to us as it is (grand in data.js, from art/sizes.py) and light falls on them: see days.js. */
const STANDS = FAIR.deluxe.tops, starsOf = v => { const s = shopOf(v), L = s.deluxe && Array.isArray(s.stars) ? s.stars : []; return [0, 1, 2].map(n => v.b[L[n]]?.own && L[n] !== guestOf(v) && L.indexOf(L[n]) === n ? L[n] : ''); };
let hops = {}; // { id: { t0, n, out } }: birds on their way to the stand or home from it
const posted = id => guestOf(view()) === id || !!hops[id] || starsOf(view()).includes(id), grand = id => BIRDS[id].grand * (shiny(id) ? .84 : 1), spotFor = id => { const n = starsOf(view()).indexOf(id); return n >= 0 ? [...STANDS[n], grand(id)] : guestOf(view()) === id ? [...TRAY, onTray(id)] : nest(id); };
function drawStars(c, now, lit) { // lit: once more on the layer of lights, which the dark doesn't dim
  starsOf(view()).forEach((id, n) => { if (!id || !art[id]) return; const [x, y] = STANDS[n], h = hops[id]; if (h && !h.out) { const k = (now - h.t0) / HOP; if (k < 1) return flight(c, id, ease(k), true, now, STANDS[n], grand(id)); delete hops[id]; }
    const u = grand(id); if (lit) return paint(c, id, x, y, u, n === 0 ? 1 : n === 2 ? 0 : nest(id)[3], { ...(view().b[id].alive ? pose(id, now) : REST), dx: 0, air: true, dry: true }); c.save(); c.translate(x, y); c.scale(150 * u, 24 * u); const s = c.createRadialGradient(0, 0, 0, 0, 0, 1); s.addColorStop(0, 'rgba(40,20,10,.5)'); s.addColorStop(1, 'rgba(40,20,10,0)'); c.fillStyle = s; c.fillRect(-1, -1, 2, 2); c.restore(); paint(c, id, x, y, u, n === 0 ? 1 : n === 2 ? 0 : nest(id)[3], { ...(view().b[id].alive ? pose(id, now) : REST), dx: 0, air: true, dry: true }); });
  if (lit) return; for (const id in hops) if (hops[id].out) { const k = (now - hops[id].t0) / HOP; if (k >= 1 || !art[id]) { delete hops[id]; dirty = true; } else flight(c, id, 1 - ease(k), false, now, STANDS[hops[id].n], grand(id)); }
}
function showOff(id, n) { // the chosen bird flies to place n of the stand, and whichever bird is there goes home. An empty id just sends it home
  const L = starsOf(S), old = L[n], now = performance.now(); if (busy || S.over || visit || !shopOf(S).deluxe || id === old || id && (!B(id).own || posted(id) || S.seeds < STAY)) return; if (id && id === hawk) { hawk = ''; if (sheikh) sheikh.stop = null; } if (diner?.id === id) diner = null; if (leaving?.id === id) leaving = null;
  delete acts[id]; if (!still.matches) { if (old) hops[old] = { t0: now, n, out: true }; if (id) hops[id] = { t0: now, n }; } L[n] = id; S.shop = { ...shopOf(S), stars: L }; sheet('', false); id ? change(-STAY, $('chip')) : save(); hud(); dirty = true;
  see(...STANDS[n]); say(id ? `<b>The ${titled(id)} is on the stand.</b> Press it to see it big or choose another.` : '<b>That place on the stand is free.</b> Press it to choose a bird.');
}
function dine(now, birds) {
  if (diner && (now - diner.t0 > HOP * 2 + EAT * diner.n || !birds.includes(diner.id))) { diner = null; nextDiner = now + 9000 + Math.random() * 14000; }
  if (diner || still.matches) return; if (!nextDiner) nextDiner = now + 2500 + Math.random() * 5000; const guest = guestOf(view()), free = birds.filter(i => art[i] && !acts[i] && landing?.id !== i && !posted(i) && days.aboard() !== i && leaving?.id !== i && hawk !== i && !swirl?.ids.has(i));
  if (now >= nextDiner && free.length) diner = { id: pick(free), t0: now, n: guest ? 0 : 2 + (Math.random() < .4) };
}
const SMALL = .115, onTray = id => Math.min(SMALL, BIRDS[id].near), side = id => TRAY[0] > nest(id)[0] ? 1 : 0; // how big a bird is on the feeder, and which way it faces there
function flight(c, id, q, away, now, to = TRAY, small = onTray(id)) { // q: 0 at home, 1 at the feeder or on the glove
  const w = nest(id), dip = BIRDS[id].swim ? (RIG[id].feet[1] - BIRDS[id].swim) * small : 0, facing = to[0] > w[0] ? 1 : 0; q = Math.min(1, Math.max(0, q));
  paint(c, id, w[0] + (to[0] - w[0]) * q, w[1] + (to[1] - dip - w[1]) * q - Math.sin(Math.PI * q) * 70, w[2] + (small - w[2]) * q, away ? facing : 1 - facing, { ...REST, air: true, tilt: 7 * Math.sin(Math.PI * q), flap: .15 + .85 * Math.cos(now / 38) });
}
const ease = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
const perch = (c, id, p) => paint(c, id, TRAY[0], TRAY[1], onTray(id), side(id), { ...p, dx: 0, air: true, dry: true });
function drawDiner(c, now) {
  const { id, t0, n } = diner, t = now - t0, eat = EAT * n, w = nest(id);
  if (!n) { const near = Math.max(.35, 1 - 60 / Math.hypot(TRAY[0] - w[0], TRAY[1] - w[1])); return flight(c, id, near * ease(t < HOP ? t / HOP : 2 - t / HOP), t < HOP, now); } // taken: stops short and turns round
  if (t < HOP) flight(c, id, ease(t / HOP), true, now); else if (t < HOP + eat) perch(c, id, MOVES.feed.f((t - HOP) % EAT / EAT, 0, id)); else flight(c, id, 1 - ease((t - HOP - eat) / HOP), false, now);
}
function drawGuest(c, now, id) {
  if (leaving) { const k = (now - leaving.t0) / HOP; if (k >= 1) leaving = null; else flight(c, leaving.id, 1 - ease(k), false, now); }
  if (!id) return; if (settling?.id === id) { const k = (now - settling.t0) / HOP; if (k < 1) return flight(c, id, ease(k), true, now); settling = null; }
  const k = now % 8000 / EAT; perch(c, id, acts[id] || still.matches || k >= 1 ? pose(id, now) : MOVES.feed.f(k, 0, id));
}
function invite(id) { // the chosen bird flies to the feeder; whichever bird is there goes home. An empty id just sends it home
  const old = guestOf(S), now = performance.now(); if (busy || S.over || visit || id === old || id && (!B(id).own || posted(id) || S.seeds < STAY)) return;
  settling = leaving = null; if (id && id === hawk) { hawk = ''; if (sheikh) sheikh.stop = null; } if (!still.matches) {
    if (old) leaving = { id: old, t0: now }; if (id) settling = { id, t0: now };
    if (diner && id) { const t = now - diner.t0, out = HOP + EAT * diner.n, q = t < HOP ? t / HOP : t < out ? 1 : 1 - (t - out) / HOP; if (diner.id === id) { settling.t0 = now - q * HOP; diner = null; } else if (diner.n && t < out) diner.t0 = now - out - (1 - q) * HOP; }
  } else diner = null;
  delete acts[id]; S.shop = { ...shopOf(S), guest: id }; sheet('', false); id ? change(-STAY, $('chip')) : save();
  see(TRAY[0], TRAY[1]);
  say(id ? `<b>The ${titled(id)} has the feeder.</b> Press the feeder to choose another bird.` : '<b>The feeder is free.</b> Any of your birds may fly over to eat.');
}
let perching = -1; // what the card is choosing for: -1 the feeder, 0 to 2 a place on the deluxe stand
function feederCard(n = -1) {
  perching = n; const now = n < 0 ? guestOf(S) : starsOf(S)[n], can = S.seeds >= STAY, L = owned(), purse = can ? `You have ${seedsText(S.seeds)}.` : `You have ${seedsText(S.seeds)}, so you need ${STAY - S.seeds} more.`; $('feederName').textContent = n < 0 ? 'Bird feeder' : 'Deluxe bird stand'; $('feeder').setAttribute('aria-label', $('feederName').textContent);
  $('feederText').textContent = !L.length ? 'No birds live in your landscape yet. Buy one, then you can choose it here.' : n < 0 ? `Choose a bird to stay at the feeder for ${seedsText(STAY)}. Other birds that fly over will turn round and go home. ${purse}` : `Choose a bird for the ${['left', 'middle', 'right'][n]} place for ${seedsText(STAY)}. It stays there in the lights until you choose another. ${purse}`;
  $('freeFeeder').hidden = $('bigFeeder').hidden = !now; if (now) { $('freeFeeder').textContent = `Send the ${titled(now)} home, free`; $('bigFeeder').textContent = `See the ${titled(now)} big`; }
  $('guests').replaceChildren(...L.map(id => { const b = document.createElement('button'), c = document.createElement('canvas'), t = document.createElement('b'), s = document.createElement('small'), there = guestOf(S) === id ? 'At the feeder' : starsOf(S).includes(id) ? 'On the stand' : ''; b.dataset.id = id; c.width = 312; c.height = 264; c.setAttribute('aria-hidden', 'true'); t.textContent = cap(titled(id)); s.textContent = there || seedsText(STAY); b.append(c, t, s); b.className = id === now ? 'on' : ''; b.disabled = !!there || !can; b.onclick = () => n < 0 ? invite(id) : showOff(id, n); need(id).then(() => shiny(id) ? rares.face(c.getContext('2d'), id) : portrait(c.getContext('2d'), id)).catch(() => {}); return b; })); sheet('feeder');
}
$('freeFeeder').onclick = () => perching < 0 ? invite('') : showOff('', perching); $('bigFeeder').onclick = () => rares.open(perching < 0 ? guestOf(S) : starsOf(S)[perching]);
const wares = [
  'Upgrade the landscape',
  { k: 'cliff', name: 'Cliffs', text: 'Layered red rock with a wide waterfall, a rainbow in its spray and wildflowers along the top.' },
  { k: 'pond', name: 'Pond', text: 'A stone fountain, a wooden jetty, water lilies and koi carp.' },
  { k: 'trees', name: 'Trees', text: 'Giant redwoods tower over the wood, with silver birches, a copper beech and bluebells.' },
  { k: 'hills', name: 'Mountains', text: 'A fairytale castle above its own little town, and crags and thick heather on the moor.' },
  { k: 'house', name: 'House', text: 'Wisteria in flower round the cottage, new thatch, shutters and lanterns.' },
  'Somerset days out',
  { k: 'fiesta', name: 'Balloon fiesta', text: 'A dozen hot air balloons drift over the hills for a minute. At night their burners light them up.' },
  { k: 'fest', name: 'Glastonbury weekend', text: 'A tiny pyramid stage, tents and a crowd appear in the meadow, with a live set. It always ends in mud.' },
  { k: 'carnival', name: 'Carnival night', text: 'It goes dark, and a carnival cart covered in hundreds of bulbs rolls past the cottage with its own band.' },
  { k: 'cheese', name: 'Cheese rolling', text: 'A cheddar bounces down the hill with six people tumbling after it. Pick the right one and win 900 seeds.' },
  'Somerset favourites',
  { k: 'press', name: 'Cider press', text: 'It stands under the apple tree with its barrels. Press it to pour a pint for the person in the chair, then watch their binoculars.' },
  { k: 'crow', name: 'Scarecrow', text: 'It comes with four outfits. Your birds aren’t scared of any of them.' },
  { k: 'train', name: 'Steam train', text: 'It puffs along the foot of the hills every few minutes, whistle and all.' },
  { k: 'boat', name: 'Narrowboat', text: 'It’s moored on the pond, with smoke from the chimney and a dog asleep on the roof. You choose its name.' },
  { k: 'beast', name: 'The Beast of Exmoor', text: 'A big black cat that crosses the far meadow very rarely. Press it before it goes to win 100 seeds.' },
  { k: 'crop', name: 'A UFO', text: 'It drifts about the sky. Every so often it beams up one of your birds, takes it for a ride and beams it back down where it lives.' },
  'Music',
  { k: 'player', name: 'Record player', text: 'It stands by the garden path. Press it to buy records and play them. There are seven, 200 seeds each, from jazz piano to drum and bass.' },
  'People',
  { k: 'sorcerer', name: 'A sorcerer', text: 'He comes with a big cauldron. Press it to change the season and the time of day. In return he drops one of your birds in it, picked at random.' },
  { k: 'sheikh', name: 'A sheikh', text: 'He walks all round your landscape. If an eagle lives there, it flies down to his glove to be fed. Press him to bet up to 1,000 seeds on a bird call.' },
  { k: 'didge', name: 'A didgeridoo player', text: 'He sits under the apple tree. Press him, and as he plays 15 birds take off and swirl over your landscape in a murmuration.' },
  { k: 'glider', name: 'A paraglider', text: 'He circles high over your landscape. Every so often he lets out a banner with something important to say.' },
  { k: 'canoe', name: 'A man in a canoe', text: 'Long golden hair, a checked flannel shirt and a blunt on the go. He paddles up and down the water all day.' },
  { k: 'm', name: 'A man with binoculars', text: 'He sits in front of the cottage and watches your birds. Press him to bet up to 250 seeds on a bird call.' },
  { k: 'f', name: 'A woman with binoculars', text: 'She sits in front of the cottage and watches your birds. Press her to bet up to 250 seeds on a bird call.' },
  'Cars',
  { k: 'car', name: 'Porsche', text: 'Low, loud and fast.' },
  { k: 'm3', name: 'BMW M3', text: 'Low and wide, with a very big grille.' },
  { k: 'alfa', name: 'Alfa Romeo jeep', text: 'It has the famous shield on the front.' },
  { k: 'lexus', name: 'Lexus NX350', text: 'Sharp-edged and very quiet.' },
  { k: 'jimny', name: 'Suzuki jeep', text: 'Small and square. It will go anywhere.' },
  { k: 'qashqai', name: 'Nissan Qashqai', get text() { return `It has room for a flask and a wet dog. ${price('qashqai') < COST.qashqai ? `Only ${CHEAP.qashqai} seeds until you have ${FEW} birds in your landscape, then ${COST.qashqai}.` : `New players with fewer than ${FEW} birds get it for ${CHEAP.qashqai} seeds.`}`; } },
  { k: 'getz', name: 'Hyundai Getz', text: 'It has seen better days, but it starts most mornings.' },
  'For the cottage',
  { k: 'roof', name: 'Lights on the roof', text: 'Up to 15 letters and spaces, strung in small lights. New words replace the old.' },
  { k: 'feeder', name: 'Bird feeder', text: 'It stands beside the chair, and your birds fly over to peck at the seed. Press it to choose a bird to stay there, for 200 seeds.' },
  { k: 'deluxe', name: 'Deluxe bird stand', text: 'Three marble places with soft white lights, right at the front of the pond, so close that you see every feather. Press a place to choose a bird for it, for 200 seeds.' }
];
const SHOT = { roof: [770, 440, 360], m: [670, 625, 165], f: [670, 625, 165], feeder: [764, 615, 165], car: [520, 545, 240], cliff: [1130, 150, 790], pond: [560, 610, 560], trees: [0, 0, 1250], hills: [230, 0, 960], house: [730, 430, 440], sheikh: [1080, 610, 215], canoe: [1575, 560, 300], glider: [660, 40, 480], didge: [195, 730, 230], ...days.FRAME }; // the part of the landscape each card shows: left, top, width
let backdrop; const ground = () => backdrop ||= scene('scenes/world.jpg').then(load).catch(e => { backdrop = null; throw e; });
async function shot(c, k, text, hex, frame) { // the item as it would look in this player's own landscape
  const up = UPS.includes(k), own = shopOf(S), [l, t, w] = frame || SHOT[k] || SHOT.car, x = c.getContext('2d'), z = c.width / w, put = () => { x.setTransform(z, 0, 0, z, -l * z, -t * z); x.imageSmoothingQuality = 'high'; };
  try { const [g, draw] = await Promise.all([ground(), lay(x, layers(up ? { ...onShow(own), off: null, [k]: true } : own), 0, { ...landTint(own), ...(up && hex !== undefined && { [k]: hex }) }), up || k === 'roof' ? 0 : days.FRAME[k] ? days.cardReady(k, own) : prop(k), hex && DYE[k] ? stencil(outfit(k, own)) : 0]); if (c.dataset.hex !== undefined && c.dataset.hex !== hex) return; put(); trial = { k, hex: hex ?? tintOf(k, own) }; if (trial.hex && !up && DYE[k] && !stencils[outfit(k, own)]?.ready) { trial = null; await stencil(outfit(k, own)); trial = { k, hex: tintOf(k, own) }; } x.drawImage(g, 0, 0, 1920, 1080); draw(); if (k === 'roof') writing(x, text, GLOW[0], hex ?? tintOf(k, own)); else if (k === 'sheikh') { const p = WALK.steps[WALK.stops.lawn], H = p[3] / CELL.tall, W = H * CELL.w / CELL.h; x.drawImage(...cel('sheikh', props.sheikh.im, 0, 8 * CELL.h, CELL.w, CELL.h), p[0] - CELL.foot[0] * W, p[1] - CELL.foot[1] * H, W, H); } else if (FOLK[k]) folkShot(x, k); else if (days.FRAME[k]) days.card(x, k, own); else if (!up) stand(x, k, frame || k.length > 1 ? 0 : 5); } catch {} finally { trial = null; }
}
function store() {
  const s = shopOf(S); $('purse').textContent = `You have ${seedsText(S.seeds)}`; $('holoText').innerHTML = `${rares.hologram(rares.holo())}<span>Each thing here comes with a hologram the first time you buy it, and each hologram makes rare birds a little likelier. ${rares.likely().split('. ')[0]}.</span>`;
  $('wares').replaceChildren(...wares.map(w => {
    if (typeof w === 'string') { const h = document.createElement('h2'); h.className = 'aisle'; h.textContent = w; return h; } const { k, name, text } = w;
    const c = document.createElement('article'), event = days.EVENTS.includes(k), has = k !== 'roof' && !event && s[k], person = k.length === 1, car = GARAGE.includes(k), swap = person || car, out = has && (person ? sitter(s) === k : car && parked(s) === k), b = document.createElement('button'), can = S.seeds >= price(k); c.className = 'card'; c.dataset.k = k;
    c.innerHTML = `<canvas width="480" height="300" aria-hidden="true"></canvas>${rares.hologram(1, s[k] ? 'got' : '')}<div><h2>${name}</h2><p>${text}</p>${k === 'boat' ? `<label for="boatIn">Its name</label><input id="boatIn" maxlength="${ROOFMAX}" autocomplete="off" enterkeyhint="done"><small id="boatMsg" role="status"></small>` : ''}${k === 'crow' && has ? `<div class="outfits" role="group" aria-label="Outfit">${days.DRESS.map((n, i) => `<button data-i="${i}" aria-pressed="${i === (s.dress | 0)}">${n}</button>`).join('')}</div>` : ''}${k === 'roof' ? `<label for="roofIn">Your words</label><input id="roofIn" maxlength="${ROOFMAX}" autocomplete="off" enterkeyhint="done"><small id="roofMsg" role="status"></small>` : ''}</div>`;
    b.className = 'go'; b.textContent = out && car ? 'Parked by the cottage' : out || has && !swap ? 'In your landscape' : has ? car ? 'Park this one, free' : 'Swap to this one, free' : can ? `${k === 'roof' ? 'Write it' : 'Buy'} for ${seedsText(price(k))}` : `Costs ${seedsText(price(k))}`; b.disabled = has ? out || !swap : !can; b.onclick = () => purchase(k); c.lastChild.append(b);
    if (event) { b.textContent = days.busy() ? 'Wait for this one to end' : k === 'cheese' ? `Pick a runner for ${seedsText(price(k))}` : can ? `Watch it${s[k] ? ' again' : ''} for ${seedsText(price(k))}` : `Costs ${seedsText(price(k))}`; b.disabled = days.busy() || !can; }
    if (k === 'player' && has) { b.textContent = 'Records'; b.disabled = false; }
    if (k === 'crow') c.querySelectorAll('.outfits button').forEach(o => { o.onclick = () => { S.shop = { ...shopOf(S), dress: +o.dataset.i }; save(); hud(); dirty = true; c.querySelectorAll('.outfits button').forEach(q => q.setAttribute('aria-pressed', q === o)); shot(c.firstChild, k); }; });
    if (k === 'boat') { const i = c.querySelector('input'), tell = t => { c.querySelector('#boatMsg').textContent = t; }, label = () => { if (has) { const n = roofText(i.value); b.textContent = n === (s.boatName || '') ? 'In your landscape' : 'Paint the name, free'; b.disabled = n === (s.boatName || ''); } }; i.value = s.boatName || ''; label(); i.oninput = () => { tell(''); label(); }; i.onkeydown = e => { if (e.key === 'Enter' && !b.disabled) b.click(); }; }
    if (k === 'roof' ? s.roof : DYE[k] || k === 'carnival' || k === 'deluxe' ? event ? s[k] : has : false) { const d = document.createElement('button'); d.className = 'tint'; d.textContent = 'Change colour'; d.setAttribute('aria-label', `Change colour: ${name}`); d.onclick = () => dyeCard(k); c.lastChild.append(d); }
    if (has && UPS.includes(k)) { const d = document.createElement('button'), tell = () => { const off = shopOf(S).off?.includes(k); b.textContent = off ? 'Switched off' : 'In your landscape'; d.textContent = off ? 'Switch on' : 'Switch off'; d.setAttribute('aria-label', `${d.textContent}: ${name}`); c.classList.toggle('dim', !!off); }; d.className = 'flip'; d.onclick = () => { const L = shopOf(S).off || []; S.shop = { ...shopOf(S), off: L.includes(k) ? L.filter(i => i !== k) : [...L, k] }; tell(); save(); hud(); dressAll(); dirty = true; }; tell(); c.lastChild.append(d); }
    const cv = c.firstChild; if (k === 'roof') { const i = c.querySelector('input'), show = () => shot(cv, k, roofText(i.value)); i.value = s.roof || ''; i.oninput = () => { c.querySelector('#roofMsg').textContent = ''; show(); }; i.onkeydown = e => { if (e.key === 'Enter' && !b.disabled) b.click(); }; show(); } else shot(cv, k);
    return c;
  }));
}
function spotOf(k) { if (days.FRAME[k]) return days.middle(k); const box = PLOT[k] || BOX[file(k)]; return box ? box[0] + box[2] / 2 : k === 'sheikh' ? WALK.steps[WALK.stops.lawn][0] : k === 'didge' ? 310 : k === 'canoe' ? 1650 : k === 'glider' ? 600 : 950; } // where a phone should look
function purchase(k) {
  if (k === 'cheese') return days.runners(); if (days.EVENTS.includes(k)) return busy ? undefined : days.start(k); if (k === 'player' && shopOf(S).player) return days.records();
  if (k === 'boat') { const n = roofText($('boatIn').value).replace(/~/g, ''), own = shopOf(S).boat; if (rude(n)) { $('boatMsg').textContent = 'Please choose a different name.'; $('boatIn').focus(); return; } if (busy || S.over || !own && S.seeds < price(k)) return; S.shop = { ...shopOf(S), boatName: n }; if (own) { save(); hud(); dirty = true; sheet('', false); return say(n ? '<b>The new name is on the boat.</b>' : '<b>The name has been painted over.</b>'); } }
  const s = shopOf(S), person = k.length === 1, car = GARAGE.includes(k), has = k !== 'roof' && s[k]; if (busy || S.over || has && !person && !car || !has && S.seeds < price(k)) return; let roof = s.roof; const cost = price(k);
  if (k === 'roof') { roof = roofText($('roofIn').value); const m = !roof ? 'Type some words first.' : rude(roof) ? 'Please choose different words.' : roof === s.roof ? 'That’s already on your roof.' : ''; if (m) { $('roofMsg').textContent = m; $('roofIn').focus(); return; } }
  S.shop = { ...s, ...(k === 'roof' ? { roof } : { [k]: true }), ...(person && { who: k }), ...(car && { parked: k }) }; if (k === 'sheikh') sheikh = null; canoe = k === 'canoe' ? null : canoe; glider = k === 'glider' ? null : glider; watching = null; nextWatch = 0; if (k === 'feeder') nextDiner = 0; sheet('', false); has ? save() : change(-cost, $('chip'));
  see(spotOf(k));
  const named = wares.find(w => w.k === k).name;
  if (days.FRAME[k]) days.ready(k).catch(() => {}); say({ deluxe: '<b>The deluxe stand is by the pond.</b> Press one of its three places to choose a bird for it.', press: '<b>The press is under the apple tree.</b> Press it to pour a pint.', crow: '<b>The scarecrow is up.</b> Change its outfit in the store. The birds have already moved in.', train: '<b>The line is open.</b> The first train is on its way.', boat: '<b>Your boat has moored on the pond.</b> Mind the dog.', crop: '<b>There are strange lights in the sky.</b> Keep an eye on your birds.', beast: '<b>Something is out there.</b> Watch the far end of the meadow, and be quick.', player: '<b>The record player is by the garden path.</b> Press it to buy your first record.', sorcerer: '<b>The sorcerer has lit his fire.</b> Press the cauldron when you’re ready to give up a bird.', cliff: '<b>The cliffs have a waterfall.</b> Look for the rainbow in fine weather.', pond: '<b>The fountain is running.</b>', trees: '<b>The redwoods have grown.</b>', hills: '<b>There’s a castle on the hill.</b> Its windows light up at night.', house: '<b>The wisteria is in flower.</b>', sheikh: `<b>He’s on his way.</b> ${owned().some(eagle) ? 'Watch for your eagle flying to his glove.' : 'When an eagle lives in your landscape, it will fly to his glove.'}`, canoe: '<b>He’s on the water.</b> Watch him paddle up to the cliffs and back.', glider: '<b>He’s in the air.</b> Keep an eye out for his banner.', didge: '<b>He’s sitting under the apple tree.</b> Press him to call up a murmuration.', roof: '<b>Your words are up in lights.</b> Anyone who visits your landscape will see them.', m: '<b>He’s taken his seat.</b> He’ll pick up his binoculars when a bird catches his eye.', f: '<b>She’s taken her seat.</b> She’ll pick up her binoculars when a bird catches her eye.', feeder: `<b>The feeder is up.</b> ${owned().length ? 'Watch for a bird flying over to eat, or press the feeder to choose one to stay.' : 'Birds will visit once some live in your landscape.'}` }[k] || `<b>The ${named} is parked beside the cottage.</b>`);
}
/* The colour wheel. Every change costs PAINT seeds, going back to the item's own colour too. */
const PART = { cliff: ['Cliffs', 'the wildflowers'], pond: ['Pond', 'the water lily flowers'], trees: ['Trees', 'the apples'], hills: ['Mountains', 'the castle roofs'], house: ['House', 'the wisteria flowers'], roof: ['Lights on the roof', 'the lights'], m: ['Man with binoculars', 'his jumper'], f: ['Woman with binoculars', 'her sun hat'], sheikh: ['Sheikh', 'his long outer robe'], canoe: ['Canoe', 'the canoe'], glider: ['Paraglider', 'the wing'], didge: ['Didgeridoo player', 'his T-shirt'], feeder: ['Bird feeder', 'its roof'], deluxe: ['Deluxe bird stand', 'its lights'], fiesta: ['Balloon fiesta', 'the red on every balloon'], carnival: ['Carnival night', 'the bulbs'], crow: ['Scarecrow', 'its coat'], train: ['Steam train', 'the engine and carriages'], boat: ['Narrowboat', 'the cabin'], player: ['Record player', 'the horn'], sorcerer: ['Sorcerer', 'his robe and hat'] };
const partOf = k => PART[k] || [wares.find(w => w.k === k).name, 'the paintwork'], CLOSE = { cliff: [1180, 175, 560], pond: [660, 735, 420], trees: [20, 520, 460], hills: [900, 20, 330], house: [745, 495, 330], roof: [770, 440, 360], m: [672, 625, 160], f: [672, 625, 160], feeder: [780, 610, 130], deluxe: [395, 745, 450], sheikh: [1130, 610, 165], crow: [1385, 760, 190], train: [740, 345, 230], boat: [960, 700, 290], player: [980, 635, 130], sorcerer: [1275, 725, 180] };
const hsv = (h, s, v) => { const f = n => { const k = (n + h / 60) % 6; return Math.round(255 * v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1)))); }; return [f(5), f(3), f(1)].map(n => n.toString(16).padStart(2, '0')).join(''); };
const unhsv = hex => { const [r, g, b] = rgb(hex).map(v => v / 255), v = Math.max(r, g, b), d = v - Math.min(r, g, b); return { h: (d ? v === r ? (g - b) / d % 6 : v === g ? (b - r) / d + 2 : (r - g) / d + 4 : 0) * 60 + (d && (v === r && g < b) ? 360 : 0), s: v ? d / v : 0, v }; };
const nameOf = ({ h, s, v }) => { if (v < .13) return 'black'; if (s < .1) return v > .88 ? 'white' : v > .5 ? 'light grey' : 'dark grey'; const n = [[12, 'red'], [42, 'orange'], [68, 'yellow'], [160, 'green'], [195, 'turquoise'], [255, 'blue'], [290, 'purple'], [345, 'pink'], [361, 'red']].find(e => h < e[0])[1]; return n === 'orange' && v < .62 ? 'brown' : n === 'red' && s < .55 && v > .7 ? 'pink' : (v < .5 ? 'dark ' : s < .5 && v > .7 ? 'pale ' : '') + n; };
let mix = null, mixing = 0; // the colour being chosen: { k, h, s, v }
const mixed = () => hsv(mix.h, mix.s, mix.v), outfit = (k, s = shopOf(S)) => k === 'crow' && s.dress ? 'crow' + s.dress : k, ownColour = k => DYE[outfit(k)]?.own.slice(1) || (k === 'deluxe' ? 'ffffff' : 'ffc766');
function dyeCard(k) {
  const s = shopOf(S), now = tintOf(k, s), [name, part] = partOf(k); if (k === 'roof' ? !s.roof : !s[k]) return; mix = { k, ...unhsv(now || ownColour(k)) }; delete $('dyeShot').dataset.hex; const c = $('dyeShot').getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 640, 400);
  $('dyeTitle').textContent = name; $('dyeText').textContent = `Choose a colour for ${part}. Each change costs ${seedsText(PAINT)}, and you have ${seedsText(S.seeds)}.`; $('dyeBack').hidden = !now; $('dyeBack').disabled = S.seeds < PAINT; $('dyeBack').textContent = `Go back to the first colour for ${seedsText(PAINT)}`; mix.old = true; wheel(); sheet('dye');
}
function wheel() { // draws the wheel, the dot on it, the button and the picture in the colour chosen
  const c = $('dyeWheel').getContext('2d'), R = 180, I = c.createImageData(360, 360), d = I.data; for (let y = 0; y < 360; y++) for (let x = 0; x < 360; x++) { const u = x - R + .5, v = y - R + .5, q = Math.hypot(u, v); if (q > R) continue; const h = (Math.atan2(v, u) * 180 / Math.PI + 360) % 360, s = Math.min(1, q / (R - 4)), o = (y * 360 + x) * 4; for (const [i, n] of [[0, 5], [1, 3], [2, 1]]) { const k = (n + h / 60) % 6; d[o + i] = 255 * mix.v * (1 - s * Math.max(0, Math.min(k, 4 - k, 1))); } d[o + 3] = 255 * Math.min(1, R - q); } c.putImageData(I, 0, 0);
  const a = mix.h * Math.PI / 180, hex = mixed(), now = tintOf(mix.k, shopOf(S)), same = mix.old || hex === (now || ownColour(mix.k)), can = S.seeds >= PAINT; $('dyeDot').style.cssText = `left:${50 + 49 * mix.s * Math.cos(a)}%;top:${50 + 49 * mix.s * Math.sin(a)}%;background:#${hex}`; $('dyeWheel').setAttribute('aria-valuetext', nameOf(mix)); $('dyeWheel').setAttribute('aria-valuenow', Math.round(mix.h)); $('dyeLight').value = Math.round(mix.v * 100); $('dyeLight').style.setProperty('--full', '#' + hsv(mix.h, mix.s, 1)); $('dyeLight').setAttribute('aria-valuetext', nameOf(mix));
  $('dyeGo').disabled = same || !can; $('dyeGo').textContent = !can ? `Costs ${seedsText(PAINT)}` : same ? 'This is its colour now' : `Paint it for ${seedsText(PAINT)}`; const want = same ? now : hex; $('dyeShot').dataset.hex = want; if (!mixing) mixing = requestAnimationFrame(() => { mixing = 0; if (mix) shot($('dyeShot'), mix.k, shopOf(S).roof, $('dyeShot').dataset.hex, CLOSE[mix.k]); });
}
function pickAt(e) { const b = $('dyeWheel').getBoundingClientRect(), u = (e.clientX - b.left) / b.width * 2 - 1, v = (e.clientY - b.top) / b.height * 2 - 1; mix.h = (Math.atan2(v, u) * 180 / Math.PI + 360) % 360; mix.s = Math.min(1, Math.hypot(u, v) / .98); mix.old = false; if (mix.v < .15) mix.v = .8; wheel(); }
$('dyeWheel').onpointerdown = e => { if (!mix) return; e.preventDefault(); $('dyeWheel').focus({ preventScroll: true }); $('dyeWheel').setPointerCapture?.(e.pointerId); pickAt(e); }; $('dyeWheel').onpointermove = e => { if (mix && e.buttons) pickAt(e); };
$('dyeWheel').onkeydown = e => { const d = { ArrowRight: [6, 0], ArrowLeft: [-6, 0], ArrowUp: [0, .05], ArrowDown: [0, -.05] }[e.key]; if (!d || !mix) return; e.preventDefault(); e.stopPropagation(); mix.h = (mix.h + d[0] + 360) % 360; mix.s = Math.min(1, Math.max(0, mix.s + d[1])); mix.old = false; wheel(); };
$('dyeLight').oninput = () => { mix.v = $('dyeLight').value / 100; mix.old = false; wheel(); };
$('dyeShut').onclick = () => { mix = null; store(); sheet('store'); };
function paintIt(k, hex) { // hex is empty to go back to the item's own colour
  const s = shopOf(S), now = tintOf(k, s); if (busy || visit || S.over || S.seeds < PAINT || hex === now || !(k === 'roof' ? s.roof : s[k])) return; const tint = { ...s.tint, [k]: hex }; if (!hex) delete tint[k]; S.shop = { ...s, tint }; mix = null; sheet('', false); change(-PAINT, $('chip')); hang(); dirty = true;
  see(spotOf(k)); const [name] = partOf(k); say(`<b>${name}: ${hex ? 'your new colour is on.' : 'back to the first colour.'}</b> You can change it again in the store.`);
}
$('dyeGo').onclick = () => { if (mix && !mix.old) paintIt(mix.k, mixed()); }; $('dyeBack').onclick = () => { if (mix) paintIt(mix.k, ''); };
$('toPoach').onclick = () => { if (!visit && !busy && !S.over) { sheet('', false); poach(); } };
$('openStore').onclick = () => { store(); sheet('store'); };

/* ---------- visiting another player's landscape: look and listen only ----------
   A leaderboard row carries land: which birds are there, which are alive, what was bought, and the bird chosen for the feeder, such as "f3a.810.mdc.robin".
   Last come the player's best big years (yearText).
   The third part has a letter for each thing on show (LETTERS) and a number for each radioactive badge.
   The first two are bits in the order of ORDER, four birds to a character, so new birds may only ever be added at its end. */
// A rare bird on show has its first bit off and its second on, which no other bird does, so rare birds take no more room. Those turned back to normal look like any other, and are only counted (hidden()).
const isOwn = (s, i) => s.b[i]?.own && !(s.b[i].rare && !s.b[i].plain), hidden = s => ORDER.filter(i => s.b[i]?.own && s.b[i].rare && s.b[i].plain).length;
const bits = f => { let o = ''; for (let i = 0; i < ORDER.length; i += 4) o += [0, 1, 2, 3].reduce((n, j) => n + (ORDER[i + j] && f(ORDER[i + j]) ? 1 << j : 0), 0).toString(16); return o; };
const LETTERS = { car: 'c', alfa: 'a', lexus: 'x', jimny: 'j', getz: 'g', m3: 'b', qashqai: 'q', cliff: 'w', pond: 'p', trees: 't', hills: 'h', house: 'o', sheikh: 's', canoe: 'n', glider: 'y', didge: 'z', press: 'i', crow: 'k', train: 'r', boat: 'e', beast: 'v', crop: 'l', player: 'u', sorcerer: '6' };
/* With colours, the parts are divided by ~ and start with one, birds are packed six to a character to make room, and the last part has three characters for each of worn() in turn, or * for a thing in its own colour. */
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_', pack6 = f => { let o = ''; for (let i = 0; i < ORDER.length; i += 6) o += B64[[0, 1, 2, 3, 4, 5].reduce((n, j) => n + (ORDER[i + j] && f(ORDER[i + j]) ? 1 << j : 0), 0)]; return o; };
const worn = p => ['cliff', 'pond', 'trees', 'hills', 'house', 'roof', sitter(p), 'feeder', parked(p), 'sheikh', 'canoe', 'glider', 'didge', 'crow', 'train', 'boat', 'player', 'sorcerer', 'deluxe'], small6 = hex => { const n = rgb(hex).map(v => Math.round(v / 255 * 63)); return n.map(v => B64[v]).join(''); }, big6 = t => [...t].map(c => Math.round(B64.indexOf(c) / 63 * 255).toString(16).padStart(2, '0')).join('');
const coloursOf = p => worn(p).map(k => k && p[k] && tintOf(k, p) ? small6(tintOf(k, p)) : '*').join('').replace(/\*+$/, '');
const four = v => Math.round(v / 255 * 15), small4 = hex => { const [r, g, b] = rgb(hex).map(four); return B64[r << 2 | g >> 2] + B64[(g & 3) << 4 | b]; }, big4 = t => { const n = B64.indexOf(t[0]) << 6 | B64.indexOf(t[1]); return [n >> 8, n >> 4 & 15, n & 15].map(v => (v * 17).toString(16).padStart(2, '0')).join(''); }; // two characters for a colour
/* A scarecrow's outfit, two dots (once the bird in a crop circle) and the boat's name come after the colours, such as "2..Otter Nonsense". A row that would be too long for the rules starts with ^ and has two characters for each colour, two letters for the bird that stays at the feeder, and a star and one character for each of the five best big years. */
const extrasOf = p => { const t = `${p.crow ? p.dress | 0 : 0}..${p.boat ? p.boatName || '' : ''}`; return t === '0..' ? '' : t; };
/* The leaderboard no longer shows this share, but it is still counted. S.pen counts written questions: n answered or skipped, r of them right, letter hint or not. Picking the right one from the nine choices isn't counted at all. From PENS answers on, the share that was right goes at the end of land, such as "~%57" (hex, 0 to 100, or -- for none yet). It survives a restart.
   After it come five characters (B64) for when this many birds was reached (since()), in seconds from the start of 2026, and two more (hex) for how many rare birds have been turned back to normal, if any. Last, a deluxe bird stand is ! and two letters for each of its three places, or -- for an empty one. */
const PENS = 100, penOf = s => s.pen?.n >= PENS ? Math.floor(s.pen.r / s.pen.n * 100 + 1e-9) : null;
const Y2026 = Date.UTC(2026, 0, 1);
const two = id => { const n = ORDER.indexOf(id); return n < 0 ? '--' : String.fromCharCode(97 + Math.floor(n / 26), 97 + n % 26); }, untwo = t => ORDER[(t.charCodeAt(0) - 97) * 26 + t.charCodeAt(1) - 97] || '';
const landOf = s_ => { const s = { ...s_, shop: onShow(shopOf(s_)) }; const p = penOf(s), n = Math.max(1, Math.floor((since(s) - Y2026) / 1000)), t = `~%${p === null ? '--' : p.toString(16).padStart(2, '0')}${[24, 18, 12, 6, 0].map(k => B64[n >> k & 63]).join('')}${hidden(s) ? hidden(s).toString(16).padStart(2, '0') : ''}${shopOf(s).deluxe ? '!' + starsOf(s).map(two).join('') : ''}`; return landRow(s, 200 - t.length) + t; };
function unland(t, roof) { const m = /^(.*)~%([0-9a-f]{2}|--)(?:([\w-]{5})([0-9a-f]{2})?(?:!((?:[a-z]{2}|--){3}))?)?$/s.exec(typeof t === 'string' ? t : ''), o = unlandRow(m ? m[1] : t, roof), p = m ? parseInt(m[2], 16) : 101; if (o && m?.[5]) { o.shop.deluxe = true; o.shop.stars = m[5].match(/../g).map(untwo); if (o.glow) o.shop.tint = { ...o.shop.tint, deluxe: o.glow }; } if (o) { o.rares = Math.min(Object.keys(o.b).length, Object.values(o.b).filter(b => b.rare).length + (parseInt(m?.[4] || '0', 16) || 0)); o.pen = p <= 100 ? p : null; o.at = m?.[3] ? Y2026 + [...m[3]].reduce((a, c) => a * 64 + B64.indexOf(c), 0) * 1000 : 0; if (o.at > Date.now() + 864e5) o.at = 0; } return o; }
const landRow = (s, most) => { const c = coloursOf(shopOf(s)), x = extrasOf(shopOf(s)), t = plainLand(s); if (!c && !x) return t; const [, , things, ...rest] = t.split('.'), guest = rest.find(v => /^[a-z]/.test(v)) || '', years = rest.find(v => /^\d/.test(v)) || ''; const row = (m, c) => `${m}${pack6(i => isOwn(s, i))}~${pack6(i => s.b[i]?.own && s.b[i].alive)}~${things}~${m === '^' && guest ? two(guest) : guest}~${m === '^' && years ? '*' + [1, 2, 3, 4, 5].map(n => B64[Math.min(50, s.years?.[n] | 0)]).join('') : years}~${c}${x && '~' + x}`, full = row('~', c); return full.length <= most ? full : row('^', worn(shopOf(s)).map(k => k && shopOf(s)[k] && tintOf(k, shopOf(s)) ? small4(tintOf(k, shopOf(s))) : '*').join('').replace(/\*+$/, '')); };
const plainLand = s => { const p = shopOf(s); return `${bits(i => isOwn(s, i))}.${bits(i => s.b[i]?.own && s.b[i].alive)}.${sitter(p)}${p.feeder ? 'd' : ''}${LETTERS[parked(p)] || ''}${[...UPS, 'sheikh', 'canoe', 'glider', 'didge', ...days.KEPT].map(k => p[k] ? LETTERS[k] || '' : '').join('')}${[1, 2, 3, 4, 5].filter(n => s.sets?.[n]).join('')}${guestOf(s) && '.' + guestOf(s)}${yearText(s.years)}`; };
const yearText = y => { const t = [1, 2, 3, 4, 5].map(n => Math.min(inTier(n).length, Math.max(0, y?.[n] | 0))).join('-').replace(/(-0)+$/, ''); return t === '0' ? '' : '.' + t; }; // the best big year in each tier, such as ".27-0-12"
function unlandRow(t, roof) { // null if there is nothing to visit
  const n = /^[~^]([\w-]{1,60})~([\w-]{1,60})~([a-z1-6]{0,30})~([a-z]{0,30})~([\d-]{0,14}|\*[\w-]{5})~((?:\*|[\w-]{3}){0,19}|(?:\*|[\w-]{2}){0,19})(?:~([0-3])(\.\.|[\w-]{2})([^~]{0,15}))?$/.exec(typeof t === 'string' ? t : ''); if (n) { const short = t[0] === '^'; if (short && n[4]) n[4] = untwo(n[4]); if (n[5][0] === '*') n[5] = [...n[5].slice(1)].map(c => B64.indexOf(c)).join('-'); const hex = s => { const v = [...s].flatMap(c => [0, 1, 2, 3, 4, 5].map(j => B64.indexOf(c) >> j & 1)).slice(0, ORDER.length); return Array.from({ length: Math.ceil(v.length / 4) }, (_, i) => v.slice(i * 4, i * 4 + 4).reduce((a, b, j) => a + (b << j), 0).toString(16)).join(''); };
    const o = unlandRow([hex(n[1]), hex(n[2]), n[3], n[4], n[5]].filter((v, i) => i < 3 || v).join('.'), roof), c = n[6].match(short ? /\*|[\w-]{2}/g : /\*|[\w-]{3}/g) || []; if (o && n[7]) { const name = roofText(n[9]); Object.assign(o.shop, { dress: +n[7], boatName: rude(name) ? '' : name }); } if (o) o.glow = c[18] && c[18] !== '*' ? short ? big4(c[18]) : big6(c[18]) : ''; if (o) o.shop.tint = Object.fromEntries(worn(o.shop).map((k, i) => [k, c[i]]).filter(e => e[0] && e[1] && e[1] !== '*').map(([k, v]) => [k, short ? big4(v) : big6(v)])); return o; }
  const m = /^([0-9a-f]{1,80})\.([0-9a-f]{1,80})\.([a-z1-6]{0,30})(?:\.([a-z]{1,30}))?(?:\.(\d{1,2}(?:-\d{1,2}){0,4}))?$/.exec(typeof t === 'string' ? t : ''); if (!m) return null; const has = (s, i) => (parseInt(s[i >> 2] || '0', 16) >> (i & 3)) & 1, b = {};
  ORDER.forEach((id, i) => { const a = !!has(m[1], i), z = !!has(m[2], i); if (a || z) b[id] = { own: true, alive: z, ...(!a && { rare: true }) }; }); const f = k => m[3].includes(k), r = roofText(typeof roof === 'string' ? roof : '');
  return { b, shop: { roof: rude(r) ? '' : r, m: f('m'), f: f('f'), who: f('f') ? 'f' : 'm', feeder: f('d'), guest: Object.hasOwn(b, m[4] || '') ? m[4] : '', ...Object.fromEntries(Object.keys(LETTERS).filter(k => f(LETTERS[k])).map(k => [k, true])) }, sets: Object.fromEntries([1, 2, 3, 4, 5].filter(n => f(n)).map(n => [n, true])), years: Object.fromEntries((m[5] || '').split('-').map((v, i) => [i + 1, Math.min(inTier(i + 1).length, Number(v) || 0)])) };
}
function visitTo(r) { // r is a leaderboard row, or null to come home
  visit = r && r.land; hush(); hops = {}; watching = diner = landing = settling = leaving = sheikh = canoe = glider = swirl = null; days.away(); hawk = ''; nextWatch = nextDiner = 0; for (const k in acts) delete acts[k]; $('spot').replaceChildren(); sheet('', false); Sound.hush();
  $('hud').hidden = $('tray').hidden = !!visit; $('visit').hidden = !visit; weather(true); hud(); dirty = true; if (!visit) { prizeSoon(); return welcome(); }
  const n = Object.keys(visit.b).length; $('vBadge').innerHTML = stack(r.tier, r.land.sets, r.land.years) + emblem(r.name); $('vName').textContent = `${r.name}, ${n} ${n === 1 ? 'bird' : 'birds'}`; say(n ? 'You’re visiting. Press a bird to hear it and read about it.' : 'You’re visiting. No birds have moved in here yet.');
  zoom = 1; size(); middle(); $('vBack').focus({ preventScroll: true });
}
$('vBack').onclick = () => { visitTo(null); $('openBoard').click(); };

/* ---------- seeds guide and bird list ---------- */
$('openKit').onclick = () => {
  $('cards').replaceChildren(...TIERS.map((t, i) => {
    const c = document.createElement('article'), now = costs(i + 1), wrong = t => `−${t.wrong}${t.cut ? ` and ${t.cut}%` : ''}`, was = (a, b) => a === b ? b : `${b} <small>(was ${a})</small>`; c.className = 'card';
    c.innerHTML = `<img src="scenes/tier${i + 1}.jpg" alt="${t.alt}"><div><h2>${t.name}</h2><p>${t.text}</p><dl><dt>To use it</dt><dd>${i ? `${NEED} birds in tier ${i}` : 'Always open'}</dd><dt>One look</dt><dd>${was(t.look || 'Free', now.look || 'Free')}</dd><dt>Pick the name</dt><dd>+${t.pick}</dd><dt>Write the name</dt><dd>+${t.type}</dd><dt>Wrong answer</dt><dd>${was(wrong(t), wrong(now))}</dd><dt>Buy a bird</dt><dd>${t.buy}</dd><dt>Bird bait</dt><dd>${baitCost(i + 1)}</dd></dl></div>`; return c;
  })); sheet('kit');
};
function portrait(c, id) { // centred, and shrunk if a long tail or bill needs the room
  const m = RIG[id], P = [m.head, m.body, m.tail], l = Math.min(...P.map(r => r[0])), r = Math.max(...P.map(r => r[0] + r[2])), k = Math.min(.76, 304 / (r - l));
  paint(c, id, 156 - ((l + r) / 2 - m.feet[0]) * k, 252, k, 0);
}
function birdList() {
  $('list').replaceChildren(...ORDER.map(id => {
    const b = B(id), d = BIRDS[id], known = b.own || b.right, e = document.createElement('article'); e.className = 'b' + (b.own ? '' : ' un');
    e.innerHTML = `<canvas width="312" height="264" aria-hidden="true"></canvas><div><h2${shiny(id) ? ' class="holoText"' : ''}>${known ? cap(titled(id)) : 'Not named yet'}</h2><p class="st">${b.rare && b.own ? b.plain ? 'Rare, changed back to normal' : 'Rare' : b.own ? (b.alive ? 'Brought to life' : 'Moved in. Write its name to bring it to life') : known ? 'Name it again to buy it' : 'Keep looking'}</p>${known ? `<p>${d.look}</p>` : ''}${known && prized(id) && !b.rare ? `<p class="crowd">A crowd favourite. Its rare form only comes with a perfect big year in tier ${d.tier}.</p>` : ''}</div>`;
    if (known) need(id).then(() => shiny(id) ? rares.face(e.firstChild.getContext('2d'), id) : portrait(e.firstChild.getContext('2d'), id)).catch(() => {});
    if (b.own) { const s = document.createElement('button'); s.className = 'peek'; s.textContent = 'See it big'; s.onclick = () => rares.open(id); e.lastChild.append(s); if (b.rare) { const t = document.createElement('button'); t.className = 'peek'; t.textContent = b.plain ? 'Make it rare again' : 'Change it back to normal'; t.onclick = () => { rares.turnBack(id); const at = $('birds').scrollTop; birdList(); $('birds').scrollTop = at; }; e.lastChild.append(t); } }
    if (b.own && !b.rare) { const s = document.createElement('button'), half = Math.floor(b.paid / 2); s.className = 'sell'; s.textContent = `Sell for ${seedsText(half)}`;
      s.onclick = () => { if (!s.dataset.sure) { s.dataset.sure = 1; s.textContent = 'Press again to sell'; return; } S.b[id] = { ...B(id), own: false, alive: false, paid: 0 }; if (S.shop?.guest === id) S.shop = { ...S.shop, guest: '' }; if (S.shop?.stars?.includes(id)) S.shop = { ...S.shop, stars: S.shop.stars.map(i => i === id ? '' : i) }; sheet('', false); change(half, $('count')); weather(); dirty = true; say(`<b>You sold the ${d.name}.</b> Name it again to buy it back.`); };
      e.lastChild.append(s); }
    return e;
  }));
}
$('openBirds').onclick = () => { birdList(); sheet('birds'); };
function restart() { clearTimeout(prizeTimer); const best = S.best; const { name, key } = S; S = { ...fresh(), name, key, ...(S.sets && { sets: S.sets }), ...(S.years && { years: S.years }), ...(S.crowned && { crowned: S.crowned }), ...(S.pen && { pen: S.pen }), ...(S.elo && { elo: S.elo }), ...(S.duel && { duel: S.duel }), ...(S.friends && { friends: S.friends }) }; S.best = best; shown = S.seeds; last = null; landing = diner = watching = settling = leaving = sheikh = canoe = glider = swirl = null; days.reset(); hawk = ''; $('spot').replaceChildren(); save(); sheet('', false); hud(); weather(); welcome(); dirty = true; }
const menu = sure => { $('menuMain').hidden = sure; $('menuSure').hidden = !sure; sheet('menu'); (sure ? $('keep') : $('menuMain').querySelector('.go')).focus({ preventScroll: true }); };
$('openMenu').onclick = $('keep').onclick = () => menu(false);
document.querySelectorAll('[data-open]').forEach(b => b.onclick = () => $(b.dataset.open).click());
$('reset').onclick = () => { const n = owned().length; $('sureText').textContent = `You’ll lose your ${seedsText(S.seeds)}${n ? ` and ${n === 1 ? 'your bird' : `all ${n} birds`} in the landscape${rares_(S) ? `, ${rareText(rares_(S))} among them` : ''}` : ''}${Object.keys(shopOf(S)).length ? ' and everything you bought in the store' : ''}, and start again with 30 seeds. You can’t undo this.${S.best ? ' Your best quiz score is kept.' : ''}`; menu(true); };
$('resetYes').onclick = restart;
$('again').onclick = restart;
{ // while an answer is being written, typing goes to its box from anywhere on the page, and a mouse click elsewhere hands the cursor back
  const answer = () => year.on ? $('yCard').hidden && $('yIn') : !document.querySelector('.sheet:not([hidden])') && !$('scope').hidden && !$('q').hidden && !cur?.lock && (cur?.kind === 'blank' ? $('blankIn') : !$('type').hidden && cur?.kind === 'type' && !cur.nine && $('guess'));
  const hand = () => { const b = answer(); if (b && document.activeElement !== b) b.focus({ preventScroll: true }); };
  addEventListener('keydown', e => { if (!e.metaKey && !e.ctrlKey && !e.altKey && (/^\p{L}$/u.test(e.key) || e.key === 'Backspace')) hand(); }, true);
  addEventListener('click', e => { if (e.detail && matchMedia('(hover:hover)').matches) setTimeout(hand); }); // not on touch screens, where it would keep opening the keyboard
}
addEventListener('keydown', e => {
  if (year.on || poaching() || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return; const open = document.querySelector('.sheet:not([hidden])'), k = e.key.toLowerCase();
  if (visit && !open) { if (k === 'escape' && !$('pop').hidden) hush(); else if (k === 'escape') $('vBack').click(); return; }
  if (!open && !$('pop').hidden && !['enter', ' ', 'tab', 'shift'].includes(k)) { hush(); if (k === 'escape') return; }
  if (!open && $('scope').hidden && !e.metaKey && !e.ctrlKey && ['+', '=', '-', '−'].includes(k)) return glide(k === '-' || k === '−' ? 1 / 1.5 : 1.5);
  if (k === 'escape') { if (open) { if (open.id === 'guesses') leaveGuess(); else if (open.id === 'duel') { if (!$('duelOut').hidden) $('duelOut').click(); } else if (open.id !== 'over' && open.id !== 'start') sheet('', false); } else if (!$('scope').hidden) $('leave').click(); else if (!$('dock').hidden) menu(false); return; }
  if (open) { const by = { arrowright: 1, arrowleft: -1 }[k]; if (open.id === 'closer' && by && !$('cReal').hidden) { e.preventDefault(); rares.turn(by); } return; }
  if ($('scope').hidden) { if (/^[1-5]$/.test(k) && !$('dock').hidden) $('tray').children[k - 1]?.querySelector('.pair').click(); return; }
  const by = { arrowright: 1, arrowleft: -1 }[k]; if (by && !($('real').hidden && $('real2').hidden)) { e.preventDefault(); if (!barred()) turnPhoto(by); return; }
  if (k === 'arrowdown' && !$('hear').hidden) { e.preventDefault(); $('hear').click(); return; }
  if (!$('done').hidden) { if (k === 'b' && !$('buy').hidden) $('buy').click(); if (k === 'n' && !$('next').hidden) $('next').click(); return; }
  if ((cur?.kind === 'pick' || cur?.nine) && !$('q').hidden) { if (/^[1-9]$/.test(k)) $('opts').children[k - 1]?.click(); if (k === 'h' && !$('hint').hidden) $('hint').click(); }
});

/* ---------- badges: one for each tier a player can use, from sad to splendid ---------- */
const BADGES = ['Muddy bottle cap', 'Wooden leaf', 'Silver feather', 'Golden wings', 'Royal kingfisher crown'];
const star = (cx, cy, r, q, n) => Array.from({ length: n * 2 }, (_, i) => { const a = i * Math.PI / n - Math.PI / 2, k = i % 2 ? q : r; return `${(cx + k * Math.cos(a)).toFixed(1)},${(cy + k * Math.sin(a)).toFixed(1)}`; }).join(' ');
const ART = [
  `<g transform="rotate(-9 24 25)"><polygon points="${star(24, 25, 18, 15.4, 15)}" fill="#6d6458" stroke="#4a4339" stroke-width="1.5"/><ellipse cx="24" cy="25" rx="11.5" ry="11" fill="#7d7465"/><path d="M14 21q5-4 8 1t9 1M17 31q6 3 12-2" fill="none" stroke="#544c40" stroke-width="2"/><path d="M29 12q9 3 8 11-6-1-8-11z" fill="#4e3b26"/><circle cx="16" cy="34" r="3.4" fill="#4e3b26"/><circle cx="33" cy="32" r="1.8" fill="#4e3b26"/><path d="M9 26l12-10 3 4-12 9z" fill="#b9b09c" opacity=".75"/></g>`,
  `<circle cx="24" cy="24" r="18.5" fill="#9a6a3c" stroke="#5f3d1f" stroke-width="2.5"/><circle cx="24" cy="24" r="13.5" fill="none" stroke="#7c5230" stroke-width="1.6"/><path d="M24 9q-9 8-8 17 1 8 8 12 7-4 8-12 1-9-8-17z" fill="#5f8a34" stroke="#38551c" stroke-width="1.6"/><path d="M24 14v26M24 21l-5-3M24 21l5-3M24 28l-6-3M24 28l6-3" stroke="#38551c" stroke-width="1.5" fill="none"/>`,
  `<path d="M15 30l-5 15 7-3 4 5 4-14M33 30l5 15-7-3-4 5-4-14" fill="#4c78a8"/><polygon points="${star(24, 22, 19, 16.5, 12)}" fill="url(#bSil)" stroke="#6f7a85" stroke-width="1.4"/><circle cx="24" cy="22" r="12.5" fill="#dfe6ec" stroke="#8b97a3" stroke-width="1.3"/><path d="M30 13q-13 3-12 17 10-1 12-17zM17 32l9-13" fill="#8fa1b3" stroke="#4e5d6c" stroke-width="1.4"/>`,
  `<path d="M22 24Q10 8 1 14q2 5 6 6-3 0-4 2 3 5 8 5-2 1-2 3 6 4 14 0zM26 24Q38 8 47 14q-2 5-6 6 3 0 4 2-3 5-8 5 2 1 2 3-6 4-14 0z" fill="url(#bGold)" stroke="#8a5a08" stroke-width="1.3"/><circle cx="24" cy="25" r="13" fill="url(#bGold)" stroke="#8a5a08" stroke-width="1.6"/><polygon points="${star(24, 25, 9, 4, 5)}" fill="#fff6c9" stroke="#a36c0b" stroke-width="1.2"/>`,
  `<g class="rays"><polygon points="${star(24, 25, 24, 13, 12)}" fill="#ffe27a"/></g><circle cx="24" cy="27" r="16.5" fill="#1257a6" stroke="url(#bGold)" stroke-width="4"/><path d="M12 21L9 6l8 6 7-10 7 10 8-6-3 15z" fill="url(#bGold)" stroke="#8a5a08" stroke-width="1.4"/><circle cx="24" cy="14" r="2.8" fill="#e8315b"/><circle cx="16" cy="16" r="1.8" fill="#35d0c0"/><circle cx="32" cy="16" r="1.8" fill="#35d0c0"/><path d="M13 31q2-6 9-6 5 0 8 3l7 5-8 1q-3 5-9 4-5-1-7-7z" fill="#18b6c9"/><path d="M15 34q5 5 13 2l-2-3q-6 0-11 1z" fill="#ff8a2a"/><path d="M13 31L3 31l10 2z" fill="#0d1b2a"/><circle cx="17.500" cy="29.500" r="1.300" fill="#06121f"/><g class="glint" fill="#fff"><path d="M38 6l1.500 4.500L44 12l-4.500 1.500L38 18l-1.500-4.500L32 12l4.500-1.500z"/><path d="M8 36l1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/></g>`
];
const badge = n => `<svg class="badge b${n}" viewBox="0 0 48 48" role="img" aria-label="${BADGES[n - 1]}"><title>${BADGES[n - 1]}: can use tier ${n}</title>${ART[n - 1]}</svg>`;

// Radioactive badges: one for each tier whose every bird has lived in the landscape. They sit close round the current badge, tiers 4 and 5 above and 1 to 3 below.
const trefoil = (x, y, r, on, off) => { const w = a => { const p = (q, b) => `${(x + q * Math.sin(b)).toFixed(2)} ${(y - q * Math.cos(b)).toFixed(2)}`, a0 = a - Math.PI / 6, a1 = a + Math.PI / 6, i = r * .30, o = r * .86; return `M${p(i, a0)}L${p(o, a0)}A${o} ${o} 0 0 1 ${p(o, a1)}L${p(i, a1)}A${i} ${i} 0 0 0 ${p(i, a0)}z`; }; return `<circle cx="${x}" cy="${y}" r="${r}" fill="${on}"/><path d="${[1, 3, 5].map(k => w(k * Math.PI / 3 + Math.PI / 3)).join('')}" fill="${off}"/><circle cx="${x}" cy="${y}" r="${r * .19}" fill="${off}"/>`; };
const halo = (c, r = 23) => `<circle class="pulse" cx="24" cy="24" r="${r}" fill="${c}" opacity=".30"/>`, motes = (c, L) => `<g class="spin" fill="${c}">${L.map(([a, r, s]) => `<circle cx="${(24 + r * Math.cos(a)).toFixed(1)}" cy="${(24 + r * Math.sin(a)).toFixed(1)}" r="${s}"/>`).join('')}</g>`;
const RAD = [
  { g: '#9dff2e', name: 'Glowing bottle cap', art: `${halo('#8dff1f')}<g transform="rotate(-9 24 25)"><polygon points="${star(24, 25, 18.5, 15.6, 15)}" fill="#2f3d14" stroke="#b6ff3c" stroke-width="1.5"/><circle cx="24" cy="25" r="12.6" fill="#1b260b" stroke="#6fae1c" stroke-width="1.1"/><path class="hot" d="M9 20l5 2 1 4M37 15l-4 3-1 3M35 36l-3-3M13 36l3-3" stroke="#d9ff7a" stroke-width="1.3" fill="none"/></g><g class="hot">${trefoil(24, 25, 9.6, '#c8ff3d', '#1a2608')}</g><path d="M13 38q1 7 2.600 7t2.200-5q3 1.500 6 1.500l1 5q1.400 2.500 2.600 0l.6-5.400q4-1 6-3" fill="#a5f52a" stroke="#4d7d0c" stroke-width=".8"/><circle class="drip" cx="15.600" cy="45.500" r="1.500" fill="#b9ff45"/><circle cx="33" cy="13" r="1.700" fill="#d9ff7a"/><circle cx="37" cy="10" r="1" fill="#d9ff7a"/>` },
  { g: '#3dff6e', name: 'Mutant leaf', art: `${halo('#2bff62')}<circle cx="24" cy="24" r="18.5" fill="#3a2a16" stroke="#59ff85" stroke-width="2.2"/><circle cx="24" cy="24" r="14.2" fill="#121c10" stroke="#2c8a46" stroke-width="1.2" stroke-dasharray="4 2.2"/><path d="M24 6q-11 9-9.500 19 1 9 9.500 14 8.500-5 9.500-14 1.500-10-9.500-19z" fill="#36e85f" stroke="#b9ffca" stroke-width="1.3"/><path class="hot" d="M24 10v31M24 16l-5-3.500M24 16l5-3.500M24 36l-5-3M24 36l5-3" stroke="#eaffef" stroke-width="1.4" fill="none"/><g class="hot">${trefoil(24, 25, 8, '#e4ff54', '#0d2a14')}</g>${motes('#a9ffbe', [[.4, 21.5, 1.2], [2.5, 22, .9], [4.4, 21.5, 1.4]])}` },
  { g: '#2ef2ff', name: 'Reactor feather', art: `${halo('#26eaff')}<path d="M15 30l-5 15 7-3 4 5 4-14M33 30l5 15-7-3-4 5-4-14" fill="#0b5a66" stroke="#4ff4ff" stroke-width="1"/><polygon points="${star(24, 22, 19.5, 16.6, 12)}" fill="#26343c" stroke="#7ff8ff" stroke-width="1.5"/><circle cx="24" cy="22" r="13.200" fill="#0c1a20" stroke="#2fb9c6" stroke-width="1.2"/><g class="hot">${trefoil(24, 22, 10.800, '#38e9f5', '#0b2229')}</g><path d="M33 8q-16 3-15.500 20.500 13-1 15.500-20.500z" fill="#e8feff" stroke="#0a4a55" stroke-width="1.2"/><path d="M14.500 33L31 11.500M19.500 26l-.3-6M22.500 22l-.2-6M22 23l6-.5M25.500 18.500l5.500-.5" stroke="#149aa8" stroke-width="1.200" fill="none"/>${motes('#c9fcff', [[1.2, 22.5, 1.1], [3.4, 22, 1.4], [5.5, 22.5, .9]])}` },
  { g: '#ffe52e', name: 'Atomic wings', art: `${halo('#ffe01f', 22)}<path d="M22 24Q10 8 1 14q2 5 6 6-3 0-4 2 3 5 8 5-2 1-2 3 6 4 14 0zM26 24Q38 8 47 14q-2 5-6 6 3 0 4 2-3 5-8 5 2 1 2 3-6 4-14 0z" fill="#3b3205" stroke="#ffee58" stroke-width="1.500"/><path class="hot" d="M4 15.500q8-1 15 8M7 22q6-1 11 3M12 28q4-1 7-1M44 15.500q-8-1-15 8M41 22q-6-1-11 3M36 28q-4-1-7-1" stroke="#fff59a" stroke-width="1.300" fill="none"/><circle cx="24" cy="25" r="13.500" fill="#1d1903" stroke="#fff06a" stroke-width="1.800"/><g class="hot">${trefoil(24, 25, 11.200, '#ffe81f', '#1d1903')}</g><g fill="none" stroke="#fff7b0" stroke-width=".9" opacity=".9"><ellipse class="spin" cx="24" cy="25" rx="19" ry="6"/></g>${motes('#fffbd0', [[.8, 20, 1.300], [3.900, 20, 1.300]])}` },
  { g: '#55ff9c', name: 'Nuclear kingfisher crown', art: `<g class="spin"><polygon points="${star(24, 24, 25, 13, 12)}" fill="#62ff9f" opacity=".85"/></g><circle cx="24" cy="27" r="17" fill="#06231f" stroke="#7dffb4" stroke-width="3"/><path d="M12 21L9 6l8 6 7-10 7 10 8-6-3 15z" fill="#0f3b24" stroke="#a8ffcb" stroke-width="1.700"/><g class="hot">${trefoil(24, 14.500, 4.800, '#eaff3f', '#0f3b24')}</g><circle class="hot" cx="9" cy="6" r="1.700" fill="#ff4df0"/><circle class="hot" cx="39" cy="6" r="1.700" fill="#ff4df0"/><circle class="hot" cx="24" cy="2.300" r="1.900" fill="#ff4df0"/><path d="M13 31q2-6 9-6 5 0 8 3l7 5-8 1q-3 5-9 4-5-1-7-7z" fill="#19f0e0"/><path d="M15 34q5 5 13 2l-2-3q-6 0-11 1z" fill="#ff9b2a"/><path d="M13 31L3 31l10 2z" fill="#d9fff2"/><path class="hot" d="M22 27q5 1 9 5M19 28q5 2 8 5" stroke="#eafffb" stroke-width="1.100" fill="none"/><circle cx="17.500" cy="29.500" r="1.600" fill="#ff4df0"/><path d="M12 41q3 3 5 3l.6 3q1 1.500 2 0l.4-2.400q4 .8 8-.2l.8 2.600q1.200 1.400 2 0l.2-3.800q3-1.200 5-3.200" fill="#62ff9f" opacity=".95"/>` }];
const radbadge = n => `<svg class="badge rad" style="--g:${RAD[n - 1].g}" viewBox="0 0 48 48" role="img" aria-label="${RAD[n - 1].name}"><title>${RAD[n - 1].name}: every tier ${n} bird collected</title>${RAD[n - 1].art}</svg>`;
const yearSays = (n, y) => `Big year, tier ${n}: ${y?.[n] ? `${y[n]} of ${inTier(n).length} birds` : 'no score yet'}`;
const rings = y => `<div class="rings">${[1, 2, 3, 4, 5].map(n => { const v = y?.[n] || 0, p = v / inTier(n).length * 100; return `<span class="ring${v ? '' : ' none'}${p >= 100 ? ' done' : ''}" tabindex="0" role="img" aria-label="${yearSays(n, y)}" data-tip="${yearSays(n, y)}" style="--g:${RAD[n - 1].g}"><svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="15"/>${v ? `<circle class="on" cx="18" cy="18" r="15" pathLength="100" stroke-dasharray="${p.toFixed(1)} 100"/>` : ''}</svg><b>${v || '–'}</b></span>`; }).join('')}</div>`; // each ring is closed by naming every bird of its tier in a big year
const stack = (b, sets, years) => { const r = [1, 2, 3, 4, 5].filter(n => sets?.[n]); if (!r.length) return badge(b); const ring = (L, up) => L.filter(n => r.includes(n)).map((n, i, A) => { const a = (i - (A.length - 1) / 2) * (up ? 35 : 38) * Math.PI / 180, R = up ? 27.5 : 26; return `<i ${years ? `tabindex="0" data-tip="${RAD[n - 1].name}. ${yearSays(n, years)}" ` : ''}style="--g:${RAD[n - 1].g};transform:translate(${(R * Math.sin(a)).toFixed(1)}px,${((up ? -R : R) * Math.cos(a)).toFixed(1)}px)">${years ? radbadge(n).replace(/<title>.*?<\/title>/, '') : radbadge(n)}</i>`; }).join(''); return `<div class="stack">${badge(b)}${ring([4, 5], 1)}${ring([1, 2, 3])}</div>`; };

// A special emblem for one name only.
const EMBLEM = `<svg class="badge emblem" viewBox="0 0 48 48" role="img" aria-label="Legend emblem"><title>Legend</title><polygon points="${star(24, 24, 23.5, 16.5, 10)}" fill="#7d0f14" stroke="#2a0507" stroke-width="1"/><polygon points="${star(24, 24, 20, 15.5, 10)}" fill="#17110c" stroke="url(#bGold)" stroke-width="1.6"/><path d="M15 23Q6 21 1 10q1 14 10 20-4 0-6-2 4 8 12 7zM33 23q9-2 14-13-1 14-10 20 4 0 6-2-4 8-12 7z" fill="url(#bGold)" stroke="#6b4304" stroke-width="1"/><path d="M24 9c-8 0-12.500 5.500-12.500 12 0 4.500 2 7 4.500 8.500l.8 5.500h14.400l.8-5.500c2.500-1.500 4.500-4 4.500-8.500 0-6.500-4.500-12-12.500-12z" fill="url(#bGold)" stroke="#6b4304" stroke-width="1.3"/><path d="M14.500 20.500q4.500-2 7.500 1.500 0 5.500-4 5.500-3.800 0-3.500-7zM33.500 20.500q-4.500-2-7.500 1.500 0 5.500 4 5.500 3.800 0 3.500-7z" fill="#17110c"/><circle class="glint" cx="18.500" cy="23.700" r="1.500" fill="#ff3b2f"/><circle class="glint" cx="29.500" cy="23.700" r="1.500" fill="#ff3b2f"/><path d="M24 26.500l-1.800 3.800h3.600z" fill="#17110c"/><path d="M20 35v-3.500M22.700 35v-3.500M25.300 35v-3.500M28 35v-3.500" stroke="#6b4304" stroke-width="1.200"/><path d="M17 11l1-7 3.500 4L24 2l2.500 6L30 4l1 7q-7-3.500-14 0z" fill="url(#bGold)" stroke="#6b4304" stroke-width="1"/><circle cx="24" cy="7.500" r="1.500" fill="#ff3b2f"/></svg>`;
const emblem = name => /^justin$/i.test(tidy(name)) ? EMBLEM : '';

/* ---------- the start screen ---------- */
const box = id => { for (const p of ['hello', 'loadKey', 'gotKey']) $(p).hidden = p !== id; sheet('start'); };
const some = r => `${r.birds} ${r.birds === 1 ? 'bird' : 'birds'} and ${seedsText(r.seeds)}`;
function title() {
  const typed = $('name').value, here = read(GAMES, {}); if (S.key) here[S.key] ||= S; const list = { ...myKeys }; for (const k in here) if (ok(here[k]) && !(list[k]?.t > here[k].t)) list[k] = row(here[k]);
  const early = !S.key && S.t > 0 && Object.keys(S.b).length > 0; // progress from before there were names
  $('games').replaceChildren(...Object.entries(list).sort((a, b) => (b[0] === S.key) - (a[0] === S.key) || b[1].t - a[1].t).slice(0, 4).map(([k, r], i) => {
    const b = document.createElement('button'), n = document.createElement('b'), m = document.createElement('small'), t = document.createElement('span'); b.className = i ? 'plain' : 'go'; b.innerHTML = badge(Math.min(5, Math.max(1, r.tier | 0))) + emblem(r.name);
    n.textContent = `Carry on as ${tidy(r.name) || 'Player'}`; m.textContent = some({ birds: r.birds | 0, seeds: r.seeds | 0 }); t.append(n, m); b.append(t); b.onclick = async () => { if (await openGame(k, b) !== 'ok') $('nameMsg').textContent = 'That game can’t be reached right now. Try again in a moment.'; }; return b; }));
  const any = $('games').children.length > 0; $('newHead').textContent = early ? `Your ${some(row(S))} are safe. Add your name to get a game key.` : any ? 'Or start a new game' : 'What’s your name?';
  $('begin').textContent = early ? 'Keep my progress' : 'Start a new game'; $('begin').className = any ? 'plain' : 'go'; $('name').value = typed; box('hello'); if (!any && matchMedia('(hover:hover)').matches) $('name').focus({ preventScroll: true });
}
function words() { // say only what is true for this visitor
  $('duelSet').hidden = !net?.web;
  $('boardNote').textContent = canSave ? 'Your name, birds and seeds show on the leaderboard for others to see. A nickname is best.' : 'Your progress is saved in this browser.';
  $('keyNote').textContent = canSave ? 'Your progress is saved under this key. Write it down: you’ll need it to load your game somewhere else. Anyone with the key can play your game. It’s always in the menu.' : 'Your progress is saved in this browser only, so come back to this browser to carry on. Clearing its data deletes your game. If several people play here, each key loads its own game.';
}
const patient = (p, ms = 6000) => Promise.race([p, wait(ms).then(() => { throw 0; })]);
async function openGame(key, btn) { // from this device or online, whichever is newer
  if (btn) btn.disabled = true; let s = Object.entries({ ...read(GAMES, {}), ...(S.key && { [S.key]: S }) }).find(([k]) => bare(k) === bare(key))?.[1], failed = false; if (!ok(s)) s = null;
  try { await patient(online, 4000); } catch {}
  if (net) try { const o = await patient(fetchGame(key)); if (o && (!s || o.t > s.t)) s = o; if (o || s) synced = s?.key; } catch { failed = true; }
  if (btn) btn.disabled = false; if (!s) return failed ? 'offline' : 'none';
  if (s.key !== S.key || s.t !== S.t) adopt(s); play(); return 'ok';
}
function play() { startT = S.t; sheet('', false); Sound.wake(); if (S.over) gameOver(); else if (synced === S.key) push(); else sync(); prizeSoon(); }
$('helloForm').onsubmit = async e => {
  e.preventDefault(); const name = tidy($('name').value), refuse = t => { $('nameMsg').textContent = t; $('name').focus(); }; if (!name) { $('nameMsg').textContent = 'Type a name first.'; $('name').focus(); return; } if (rude(name)) { $('nameMsg').textContent = 'Please choose a different name.'; $('name').focus(); return; } if ($('begin').disabled) return;
  $('nameMsg').textContent = ''; $('begin').disabled = true; try { await patient(online, 3000); } catch {} let used = false; try { used = await taken(name); } catch {} $('begin').disabled = false; if (used) return refuse(`${TAKEN} If it’s yours, load it with your game key.`);
  if (S.key || !(S.t > 0)) S = fresh(); S.name = name; S.key = newKey(); synced = S.key; $('name').value = ''; save(); adopt(S);
  clearTimeout(timer); timer = 0; $('begin').disabled = true; try { await patient(push(), 4000); } catch {} $('begin').disabled = false; words(); $('keyText').textContent = S.key; $('copied').textContent = ''; box('gotKey'); $('play').focus({ preventScroll: true });
};
$('againForm').onsubmit = async e => {
  e.preventDefault(); const name = tidy($('againName').value), refuse = t => { $('againMsg').textContent = t; $('againName').focus(); }; if (!name) return refuse('Type a name first.'); if (rude(name)) return refuse('Please choose a different name.'); if ($('againGo').disabled) return;
  $('againGo').disabled = true; let used = null; try { used = await taken(name, S.key); } catch {} $('againGo').disabled = false; if (used === null) return refuse('Names can’t be checked right now. Try again in a moment.'); if (used) return refuse(TAKEN);
  S.name = name; save(); sheet('', false); hud(); say(`<b>You’re ${name.replace(/[&<]/g, c => c === '&' ? '&amp;' : '&lt;')} now.</b> You’re back on the leaderboard.`);
};
/* ---------- how to play: four short cards, once after a new game is made and from the menu after that ---------- */
const TIPS = [
  ['Learn the birds', 'Look through the binoculars and name the bird. Right answers win seeds, wrong ones cost a few. Birds keep coming back until you know them.', p => { p.innerHTML = '<img src="scenes/cut1.webp" alt="">'; }],
  ['Fill your landscape', 'After a right answer, spend seeds to move that bird in. Next time you see it, write its name to bring it to life.', p => { const c = document.createElement('canvas'); c.width = 495; c.height = 420; p.append(c); need('robin').then(() => { const x = c.getContext('2d'); x.scale(495 / 312, 420 / 264); portrait(x, 'robin'); }).catch(() => {}); }],
  ['Open better binoculars', `Each tier has its own birds. The next pair stays locked until ${NEED} birds from the tier below are in your landscape.`, p => { p.innerHTML = `<i><img src="scenes/cut1.webp" alt=""><em>${NEED} birds</em></i><svg width="34" height="24" viewBox="0 0 34 24"><path d="M2 12h27M20 3l10 9-10 9" fill="none" stroke="#2c5145" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg><i><img src="scenes/cut2.webp" alt=""></i><i class="shut"><img src="scenes/cut3.webp" alt=""></i>`; }],
  ['Take on a big year', 'Bring every bird of a tier to life to unlock its big year. Each goes somewhere new, from Wales to the Cotswolds. Name every bird to win a rare one. In tiers 1 to 4, looks and mistakes then cost less too.', p => { p.innerHTML = '<span class="yr">A big year</span>'; }]];
let tipAt = 0; function tip(n) {
  tipAt = n; const [h, t, draw] = TIPS[n], end = n === TIPS.length - 1; $('tipNo').textContent = `How to play, ${n + 1} of ${TIPS.length}`; $('tipHead').textContent = h; $('tipText').textContent = t; $('tipPic').replaceChildren(); draw($('tipPic'));
  $('tipDots').replaceChildren(...TIPS.map((_, i) => { const d = document.createElement('i'); if (i <= n) d.className = 'on'; return d; })); $('tipNext').textContent = end ? 'Start playing' : 'Next'; $('tipSkip').hidden = end;
}
const guide = () => { tip(0); sheet('tips'); $('tipNext').focus({ preventScroll: true }); };
$('tipNext').onclick = () => tipAt < TIPS.length - 1 ? tip(tipAt + 1) : sheet('', false); $('openTips').onclick = guide;
$('play').onclick = () => { play(); if (!S.over && !Object.keys(S.b).length) guide(); }; $('toLoad').onclick = () => { $('keyMsg').textContent = ''; box('loadKey'); $('keyIn').focus({ preventScroll: true }); }; $('unload').onclick = title;
$('loadForm').onsubmit = async e => {
  e.preventDefault(); const k = $('keyIn').value; if (bare(k).length < 11) { $('keyMsg').textContent = 'That key is too short. It looks like WREN-4K7P-9QXM.'; return; } if ($('loadGo').disabled) return;
  $('loadGo').disabled = true; $('keyMsg').textContent = 'Looking for your game…'; const r = await openGame(k); $('loadGo').disabled = false;
  if (r === 'ok') { $('keyIn').value = ''; $('keyMsg').textContent = ''; } else $('keyMsg').textContent = r === 'offline' && canSave !== false ? 'Saved games can’t be reached right now. Try again in a moment.' : net && canSave !== false ? 'No game has that key. Check each letter and number.' : 'No game in this browser has that key.';
};
const copyKey = async (key, out) => { try { await navigator.clipboard.writeText(key); out.textContent = 'Copied'; } catch { out.textContent = 'Couldn’t copy. Select the key and copy it.'; } };
$('copyKey').onclick = () => copyKey(S.key, $('copied')); $('copyKey2').onclick = () => copyKey(S.key, $('copied2')); $('swap').onclick = () => { push(); title(); };
for (const w of ['music', 'fx']) { const b = $('snd-' + w), show = () => { b.setAttribute('aria-pressed', Sound.on[w]); b.textContent = `${w === 'music' ? 'Music' : 'Sounds'}: ${Sound.on[w] ? 'on' : 'off'}`; }; b.onclick = () => { Sound.set(w, !Sound.on[w]); show(); }; show(); }

{ const b = $('picFirst'), show = () => { b.setAttribute('aria-pressed', photoFirst); b.textContent = `Shown first: ${photoFirst ? 'photo' : 'painting'}`; }; b.onclick = () => { photoFirst = !photoFirst; write(FIRST, photoFirst); show(); }; show(); }

/* ---------- the leaderboard ---------- */
const seenRow = new IntersectionObserver(L => L.forEach(e => { if (!e.isIntersecting) return; seenRow.unobserve(e.target); const id = e.target.dataset.id; need(id).then(() => e.target.dataset.rare ? rares.face(e.target.getContext('2d'), id) : portrait(e.target.getContext('2d'), id)).catch(() => {}); })); // paintings load only for the rows on screen
function latest(cell, id, rare) { // the last bird this player added to their landscape. Pressing it shows its name (#tip) and plays its call
  if (!id) return; const b = document.createElement('button'), c = document.createElement('canvas'), n = cap((rare ? 'rare ' : '') + BIRDS[id].name), quiet = !Sound.has(id); b.className = 'newest'; c.width = 312; c.height = 264; c.dataset.id = id; if (rare) c.dataset.rare = 1; b.dataset.tip = n + (quiet ? ' (no recording of its call)' : ''); b.setAttribute('aria-label', n + (quiet ? '' : ': play its call'));
  b.onclick = () => { b.dataset.tip = n + (quiet ? ' (no recording of its call)' : Sound.on.fx ? '' : ' (sounds are off in the menu)'); if (quiet) Sound.hush(); else Sound.bird(id); }; b.append(c); cell.append(b); seenRow.observe(c);
}
const rareText = n => `${n} rare ${n === 1 ? 'bird' : 'birds'}`, RANKED = 'Ranked by birds in the landscape. When two players have as many, the one with more rare birds, shown in shining colours, is higher, then whoever got there first.';
const short = n => n < 1e4 ? n.toLocaleString('en-GB') : n < 1e6 ? `${Math.floor(n / 100) / 10}k` : `${Math.floor(n / 1e4) / 100}m`; // 12,345 is 12.3k and 1,250,000 is 1.25m, never rounded up
const CROWN = '<svg class="crown" viewBox="0 0 40 28" aria-hidden="true"><defs><linearGradient id="cg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff6c9"/><stop offset=".45" stop-color="#f0c247"/><stop offset="1" stop-color="#a8700f"/></linearGradient></defs><path d="M4 23 1.5 7.5l9.5 6L20 2l9 11.5 9.5-6L36 23z" fill="url(#cg)" stroke="#7a4d06" stroke-width="1.2" stroke-linejoin="round"/><rect x="4" y="23.2" width="32" height="3.8" rx="1.6" fill="url(#cg)" stroke="#7a4d06"/><circle cx="20" cy="17.5" r="2.7" fill="#c51f3a"/><circle cx="11" cy="19" r="1.8" fill="#2a8f6c"/><circle cx="29" cy="19" r="1.8" fill="#2a8f6c"/></svg>';
async function everyone(whole) { // every row on the leaderboard, in order
  let all = {}, shared = false;
  const add = (id, r, own) => { if (!r || typeof r !== 'object' || !tidy(r.name)) return; const n = k => Math.max(0, Math.floor(Number(r[k])) || 0), x = { id, name: rude(tidy(r.name)) ? 'Player' : tidy(r.name), birds: Math.min(ORDER.length, n('birds')), seeds: n('seeds'), tier: Math.min(5, Math.max(1, n('tier'))), t: n('t'), bird: Object.hasOwn(BIRDS, r.bird) ? r.bird : null, land: unland(r.land, r.roof) }; x.pen = x.land?.pen ?? null; x.rares = Math.min(x.birds, x.land?.rares || 0); x.at = x.land?.at || 0; if (own || !all[id] || x.t >= all[id].t) all[id] = { ...x, me: own || all[id]?.me }; };
  try { await patient(online, 4000); } catch {}
  if (net) try { for (const [id, r] of await patient(net.rows(whole))) add(id, r); shared = true; } catch {}
  const me = S.key ? shared ? (await place(S.key)).player : S.key : ''; if (!shared) for (const [k, s] of Object.entries(read(GAMES, {}))) if (ok(s)) add(k, row(s)); if (S.key) add(me, row(S), true);
  const used = new Set(), L = Object.values(all).sort(outranks).filter(r => { const n = nameKey(r.name); if (r.name === 'Player') return true; if (used.has(n)) return false; used.add(n); return true; }); return { L, shared, hidden: !!S.key && !L.some(r => r.me) };
}
async function above(tier, n) { // the player whose best big year in this tier is the next one up
  const { L } = await everyone(), R = L.filter(r => !r.me && r.land?.years[tier]), up = R.filter(r => r.land.years[tier] > n).sort((a, b) => a.land.years[tier] - b.land.years[tier] || a.t - b.t)[0]; return up ? { name: up.name, n: up.land.years[tier] } : { others: R.length };
}
{ // a small label for a radioactive badge or a ring, by hovering, pressing or moving to it with the keyboard
  const tip = $('tip'), show = e => { const t = e.target.closest?.('[data-tip]'); if (!t) { tip.hidden = true; return; } tip.textContent = t.dataset.tip; tip.hidden = false; const r = t.getBoundingClientRect(), w = tip.offsetWidth, h = tip.offsetHeight, up = r.top - h - 8; tip.style.left = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)) + 'px'; tip.style.top = (up < 8 ? r.bottom + 8 : up) + 'px'; };
  for (const e of ['pointerover', 'focusin', 'click']) addEventListener(e, show); addEventListener('scroll', () => { tip.hidden = true; }, true);
}
/* There are two leaderboards, birds and the Elo rating from duels, and each can be shown for everyone or only for friends. S.friends is the ids of the players this one has added: nobody is asked or told, and a restart keeps them.
   The one at the top has the holographic banner and the crown. On the birds leaderboard, everyone else with all the birds has a plainer gold one. */
const FRIENDS = 100, view4 = { what: 'birds', who: 'all', full: false }, friend = id => (S.friends || []).includes(id); let boardRun = 0;
function befriend(r, on = !friend(r.id)) { // returns why not, or nothing
  const L = (S.friends || []).filter(i => i !== r.id); if (on && L.length >= FRIENDS) return `You can have up to ${FRIENDS} friends.`; S.friends = on ? [...L, r.id] : L; save(); return '';
}
const starred = (b, r) => { const on = friend(r.id); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', on ? `Remove ${r.name} from your friends` : `Add ${r.name} as a friend`); b.dataset.tip = on ? `${r.name} is your friend` : `Add ${r.name} as a friend`; };
async function ranked() { // the rows to show, in order, each with its place
  const { what, who, full } = view4, { L: all, shared, hidden } = await everyone(what === 'duels' || who === 'friends' || full); let L = all, failed = false;
  if (what === 'duels') {
    let R = {}; try { R = await patient(ratings()); } catch { failed = true; } const meId = S.key ? (await place(S.key)).player : ''; if (played()) R[meId] = { name: S.name, n: myElo(), w: S.elo.w | 0, l: S.elo.l | 0, d: S.elo.d | 0, t: R[meId]?.t || 0 };
    const rows = Object.fromEntries(all.map(r => [r.id, r])); L = Object.entries(R).map(([id, d]) => ({ id, birds: 0, seeds: 0, tier: 1, bird: null, land: null, rares: 0, me: id === meId, ...rows[id], name: rows[id]?.name || d.name, d })).sort((a, b) => b.d.n - a.d.n || b.d.w - a.d.w || a.d.l - b.d.l || a.d.t - b.d.t);
  }
  if (who === 'friends') L = L.filter(r => r.me || friend(r.id)); return { L, shared, hidden, failed };
}
function boardRow(r, at, first, shared) {
  const tr = document.createElement('tr'), duels = view4.what === 'duels', all = !duels && !first && r.birds >= ORDER.length, td = (t, c) => { const e = document.createElement('td'); e.textContent = t; if (c) e.className = c; tr.append(e); return e; }; tr.className = [r.me && 'me', first && 'top', all && 'full'].filter(Boolean).join(' ');
  { const c = td(at, 'n'); if (first || all) c.innerHTML = `<i class="gilt" aria-hidden="true"></i>${first ? CROWN : ''}<span>${c.textContent}</span>`; }
  const w = document.createElement('div'), s = document.createElement('span'), button = (c, t, label, f) => { const b = document.createElement('button'); b.className = c; b.textContent = t; if (label) b.setAttribute('aria-label', label); b.onclick = f; w.lastChild.append(b); return b; }; w.className = 'w'; td('').append(w); w.innerHTML = `<div class="slot">${stack(r.tier, r.land?.sets, r.land?.years || {})}</div><div class="id"></div>`; s.textContent = r.name + (r.me ? ' (you)' : ''); w.lastChild.append(s); if (emblem(r.name)) s.insertAdjacentHTML('afterend', EMBLEM);
  if (shared && !r.me) { const b = button('star', '', '', () => { const m = befriend(r); starred(b, r); if (m) $('boardMsg').textContent = m; else if (view4.who === 'friends') showBoard(); }); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.5.9-4.7 4.6 1.1 6.5L12 17.5l-5.8 3.1 1.1-6.5L2.6 9.5l6.5-.9z"/></svg>'; starred(b, r); }
  if (r.land && !r.me) button('see', 'Visit', `Visit ${r.name}’s landscape`, () => visitTo(r));
  if (net?.web && shared && !r.me && r.land) { const b = button('see fight', 'Duel', `Duel ${r.name} for ${STAKE} seeds`, async () => { b.disabled = true; const m = await challenge(r).catch(() => 'That didn’t work. Try again.'); b.disabled = false; if (m && !duel) r.seeds >= STAKE && S.seeds >= STAKE && common(r.land?.b).length < SHARED ? noDuel(...tooFew(r)) : noDuel(m); }); b.hidden = true; b.dataset.id = r.id; }
  if (!duels) w.insertAdjacentHTML('beforeend', rings(r.land?.years)); latest(td('', 'l'), r.bird, r.land?.b[r.bird]?.rare); const cell = (label, n) => { const c = td('', 'n'), few = short(n), b = document.createElement('span'); b.textContent = few; if (few !== n.toLocaleString('en-GB')) { b.dataset.tip = seedsText(n); b.tabIndex = 0; } c.dataset.l = label; c.append(b); return c; };
  if (duels) { const c = td('', 'n'), b = document.createElement('span'); b.textContent = `${r.d.w}–${r.d.l}`; b.dataset.tip = `${r.d.w} won, ${r.d.l} lost, ${r.d.d} drawn`; b.tabIndex = 0; c.append(b); c.dataset.l = 'Won–lost'; td(r.d.n, 'n').dataset.l = 'Elo'; return tr; }
  const c = cell('Birds', r.birds); if (r.rares) { const e = document.createElement('b'); e.className = 'rares'; e.textContent = '+' + r.rares; e.tabIndex = 0; e.dataset.tip = rareText(r.rares); e.setAttribute('aria-label', rareText(r.rares)); c.append(' ', e); } cell('Seeds', r.seeds); return tr;
}
const AROUND = 4, TOP = 100; // how many rows are shown either side of a player who is below the first hundred
async function showBoard(find) {
  const run = ++boardRun, { what, who } = view4, duels = what === 'duels', msg = $('boardMsg'); msg.textContent = 'Loading…'; for (const [b, on] of [[$('byBirds'), !duels], [$('byDuels'), duels], [$('forAll'), who === 'all'], [$('forFriends'), who === 'friends']]) b.setAttribute('aria-pressed', on);
  const { L, shared, hidden, failed } = await ranked(); if (run !== boardRun) return; const pos = L.findIndex(r => r.me), more = net?.web && shared && !duels && who === 'all' && !view4.full && pos >= TOP; $('thA').textContent = duels ? 'Won–lost' : 'Birds'; $('thB').textContent = duels ? 'Elo' : 'Seeds';
  $('byDuels').hidden = !net?.web || !shared || modern === false; $('forAll').parentNode.hidden = !shared; $('addFriend').hidden = !shared || who !== 'friends'; $('findMe').hidden = pos < 0;
  const show = L.map((r, i) => [r, i]).filter(([, i]) => i < TOP || pos >= TOP && Math.abs(i - pos) <= (more ? 0 : AROUND)); $('ranks').replaceChildren(...show.map(([r, i]) => boardRow(r, more && i >= TOP ? '100+' : i + 1, i === 0 && (!duels || r.d.w > 0), shared)));
  if (net?.web && shared && (skew !== null || modern === null)) present(); const lone = who === 'friends' && L.every(r => r.me);
  msg.textContent = failed ? 'The duel leaderboard can’t be reached right now. Try again in a moment.' : hidden && !duels ? `Another player is also called ${S.name} and is higher up, so you aren’t shown until you choose a new name. You’ll be asked for one in the landscape.` : lone ? 'No friends here yet. Press the star beside a player, or type a player’s name below.' : !L.length ? duels ? 'Nobody has finished a duel yet. Win one to be the first.' : 'Nobody has played yet.'
    : duels ? `An Elo rating, as in chess. Everyone starts on ${ELO.start}, and it can go from ${ELO.low} to ${ELO.high}. Beating someone above you brings more points, and losing to someone below you costs more.${pos < 0 ? ' You join after your first duel.' : ''}` : shared ? RANKED + (canSave === false ? ' Only you can see your own row, because your progress is saved in this browser.' : '') : RANKED + ' This shows only the games on this device.';
  if (find) spot4();
}
function spot4() { const me = $('ranks').querySelector('.me'); if (!me) return; me.scrollIntoView({ block: 'center', behavior: still.matches ? 'auto' : 'smooth' }); me.tabIndex = -1; me.focus({ preventScroll: true }); me.classList.remove('found'); void me.offsetWidth; me.classList.add('found'); }
$('findMe').onclick = () => { const first = $('ranks').querySelector('.me td')?.textContent; if (/\+/.test(first || '')) { view4.full = true; showBoard(true); } else spot4(); }; // below the first hundred the real place has to be looked up
for (const [id, k, v] of [['byBirds', 'what', 'birds'], ['byDuels', 'what', 'duels'], ['forAll', 'who', 'all'], ['forFriends', 'who', 'friends']]) $(id).onclick = () => { view4[k] = v; showBoard(); };
$('addFriend').onsubmit = async e => {
  e.preventDefault(); const t = tidy($('friendName').value), msg = $('friendMsg'); if (!t) { msg.textContent = 'Type a player’s name first.'; return; } msg.textContent = 'Looking…'; const { L } = await everyone(true), r = L.find(o => nameKey(o.name) === nameKey(t));
  if (!r) msg.textContent = 'No player has that name. Check the spelling.'; else if (r.me) msg.textContent = 'That’s you.'; else if (friend(r.id)) msg.textContent = `${r.name} is already your friend.`; else { const m = befriend(r, true); msg.textContent = m || `${r.name} is now your friend.`; if (!m) $('friendName').value = ''; await showBoard(); }
};
$('openBoard').onclick = () => { $('ranks').replaceChildren(); view4.full = false; $('friendMsg').textContent = ''; if (view4.what === 'duels' && !net?.web) view4.what = 'birds'; sheet('board'); return showBoard(); };
$('medals').innerHTML = BADGES.map((n, i) => `<li>${badge(i + 1)}<span><b>${n}</b><small>Tier ${i + 1}: ${TIERS[i].name}</small></span></li>`).join('') + `<li class="sub"><b>Radioactive badges</b><small>Collect every bird in a tier to win its badge. It stays for good.</small></li>` + RAD.map((r, i) => `<li>${radbadge(i + 1)}<span><b>${r.name}</b><small>All ${SIZE[i]} birds in tier ${i + 1}</small></span></li>`).join('') + `<li class="sub"><b>Big years</b><small>The rings show each player’s best big year, tiers 1 to 5. A ring closes when every bird of its tier is named. Point at or press a ring or a radioactive badge to see the score.</small></li>`;
$('openCredits').onclick = () => {
  const line = (n, what, p) => { const li = document.createElement('li'), a = document.createElement('a'); li.textContent = `${cap(n)}, ${what}: ${p.by}, `; a.href = p.page; a.textContent = p.lic; li.append(a); return li; };
  $('creditList').replaceChildren(...ORDER.flatMap(id => [...(SOUNDS[id] ? [line(BIRDS[id].name, 'sound', SOUNDS[id])] : []), ...(PHOTOS[id] || []).map((p, i) => line(BIRDS[id].name, `photo ${i + 1}`, p))])); sheet('credits');
};

/* ---------- start ---------- */
words();
$('skies').before(scenery('scenes/world.jpg')); (function settle() { scene('scenes/world.jpg').then(u => document.querySelectorAll('#land,#stage>.scenery img').forEach(e => { e.src = u; }), () => setTimeout(settle, 8000)); })();
new ResizeObserver(() => { if ($('hud').offsetHeight && $('hud').offsetHeight !== headH || $('tray').offsetHeight && $('tray').offsetHeight !== trayH) refit(); }).observe($('hud')); // the buttons can take another line
addEventListener('resize', refit);
size(); hud(); size(); welcome(); weather(true); title(); middle();
requestAnimationFrame(frame);
}
