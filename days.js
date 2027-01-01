/* Somerset days out and what goes with them: the balloon fiesta, the festival, the carnival and the cheese rolling, which are paid for each time, and the
   cider press, scarecrow, steam train, narrowboat, Beast of Exmoor, UFO and record player, which stay. game.js calls Days() with what it needs from the game.
   The pictures come from art3d/fair.py by way of art/fair.py. FAIR in data.js says where each one is in scenes/fair.webp, and holds the camera, so that places in metres can be turned into places in the picture.
   A day out is kept in "run" with its own clock, which stops while the landscape is covered. In S.shop: press, train, boat, beast, player: true; crow: true and dress: 0 to 3; boatName; crop: the UFO (true, or a bird's id from when it was a crop circle);
   discs: { jazz: true } for the records; sorcerer: true and spell: [season, time], what his last bird bought; fiesta and carnival: how many there have been. S.race = { pick, win } is a race that hasn't been settled yet. */
const Days = g => {
  const { $, still, S, view, visiting, cel, art, need, paint, flight, change, save, say, near, unpack, load, sheet, cap, REST, BIRDS, Sound, gloom, free } = g;
  const F = FAIR, seeds = g.seedsText, rnd = (a, b) => a + Math.random() * (b - a), clamp = v => Math.min(1, Math.max(0, v)), ease = v => { v = clamp(v); return v * v * (3 - 2 * v); }, shop = () => view().shop || {};
  const EVENTS = ['fiesta', 'fest', 'carnival', 'cheese'], KEPT = ['press', 'crow', 'train', 'boat', 'beast', 'crop', 'player', 'sorcerer'], BET = 900, SPOT = 100, DISC = 200;
  const RUNNERS = [['Barry', 'red'], ['Maureen', 'blue'], ['Big Dave', 'yellow'], ['Priya', 'green'], ['Gwen', 'white'], ['Colin', 'pink']], DRESS = ['Farmer', 'Pirate', 'Wizard', 'Best man'];
  /* ---------- pictures ---------- */
  const NEEDS = { fiesta: ['fiesta'], fest: ['stage', 'mud'], carnival: ['carnival'], cheese: ['cheese'], press: ['press'], crow: ['crow'], train: ['train', 'track'], boat: ['boat'], beast: ['beast'], crop: ['ufo'], player: ['player'], sorcerer: ['cauldron', 'sorcerer'] };
  const im = {}, waiting = {}; let files = null;
  const one = k => waiting[k] ||= (async () => { const L = Object.keys(F.files); files ||= unpack('scenes/fair.webp', L.map(i => F.files[i]), () => 'image/webp').catch(e => { files = null; throw e; }); im[k] = await load((await files)[L.indexOf(k)]); g.wake(); })().catch(e => { delete waiting[k]; throw e; });
  const ready = k => Promise.all(NEEDS[k].map(one));
  const [R0, R1, R2] = F.cam, px = ([x, y, z]) => { const a = x - R0[3], b = y - R1[3], c = z - R2[3], q = i => a * R0[i] + b * R1[i] + c * R2[i], d = q(2); return [960 - F.lens * q(0) / d, 540 + F.lens * q(1) / d, -F.lens / d, Math.hypot(a, b, c)]; }; // where a place in metres is in the picture: x, y, pixels in a metre, metres away
  function put(c, t, i, x, y, z = 1, sheet = t, dye = '') { // picture i of a thing, standing on x, y
    const f = F[t], I = im[sheet]; if (!I) return; const [w, h] = f.cell, u = z / f.per, sx = f.x + i % f.cols * w, sy = f.y + Math.floor(i / f.cols) * h; c.drawImage(...(dye ? cel(dye, I, sx, sy, w, h) : [I, sx, sy, w, h]), x - f.foot[0] * u, y - f.foot[1] * u, w * u, h * u);
  }
  const box = (c, k, i = 0, dye = '') => { const f = F[k], I = im[k]; if (I) c.drawImage(...(dye ? cel(dye, I, i * f.cell[0], 0, ...f.cell) : [I, i * f.cell[0], 0, ...f.cell]), ...f.box); };
  /* Things further off are hidden by whatever is nearer: the trees, the house, the hills. */
  let masks = {}, seen = null; const tmp = document.createElement('canvas').getContext('2d');
  function mask(far) {
    const D = near(); if (!D) return null; if (seen !== D) { masks = {}; seen = D; } const code = Math.round(Math.log(far / 15) / Math.log(400 / 15) * 254), k = code >> 1; if (masks[k]) return masks[k];
    const x = document.createElement('canvas').getContext('2d'); x.canvas.width = 960; x.canvas.height = 540; const I = x.createImageData(960, 540), d = I.data; for (let i = 0; i < D.length; i++) d[i * 4 + 3] = D[i] < code - 2.5 ? 0 : 255; x.putImageData(I, 0, 0); return masks[k] = x.canvas;
  }
  function behind(c, far, x, y, w, h, draw) { // draws within x, y, w, h, leaving out what is hidden
    const m = mask(far); if (!m) return; const X = Math.max(0, Math.floor(x)), Y = Math.max(0, Math.floor(y)), W = Math.min(1920, Math.ceil(x + w)) - X, H = Math.min(1080, Math.ceil(y + h)) - Y; if (W < 1 || H < 1) return; if (tmp.canvas.width < W || tmp.canvas.height < H) { tmp.canvas.width = Math.max(W, tmp.canvas.width); tmp.canvas.height = Math.max(H, tmp.canvas.height); }
    tmp.setTransform(1, 0, 0, 1, 0, 0); tmp.globalCompositeOperation = 'source-over'; tmp.globalAlpha = 1; tmp.clearRect(0, 0, W, H); tmp.save(); tmp.translate(-X, -Y); tmp.imageSmoothingQuality = 'high'; draw(tmp); tmp.restore(); tmp.globalCompositeOperation = 'destination-in'; tmp.drawImage(m, X / 2, Y / 2, W / 2, H / 2, 0, 0, W, H); tmp.globalCompositeOperation = 'source-over'; c.drawImage(tmp.canvas, 0, 0, W, H, X, Y, W, H);
  }
  const blob = (r, stops) => { const c = document.createElement('canvas'), x = c.getContext('2d'), q = x.createRadialGradient(r, r, 0, r, r, r); c.width = c.height = r * 2; for (const [p, k] of stops) q.addColorStop(p, k); x.fillStyle = q; x.fillRect(0, 0, r * 2, r * 2); return c; };
  const STEAM = blob(32, [[0, 'rgba(250,250,248,.85)'], [.5, 'rgba(236,238,238,.4)'], [1, 'rgba(230,232,232,0)']]), SHADE = blob(32, [[0, 'rgba(8,18,10,.55)'], [1, 'rgba(8,18,10,0)']]), lamps = {};
  const lamp = hex => lamps[hex] ||= (() => { const [r, q, b] = [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)), up = 150 / Math.max(60, r, q, b) > 1 ? 150 / Math.max(60, r, q, b) : 1, n = [r, q, b].map(v => Math.min(255, Math.round(v * up))), pale = n.map(v => Math.round(v + (255 - v) * .75)); return blob(24, [[0, `rgba(${pale},1)`], [.13, `rgba(${pale},1)`], [.2, `rgba(${n},.9)`], [.42, `rgba(${n},.26)`], [1, `rgba(${n},0)`]]); })();
  const shade = (c, x, y, w, h, a = 1) => { c.globalAlpha = a; c.drawImage(SHADE, x - w, y - h, w * 2, h * 2); c.globalAlpha = 1; };
  const smoke = (c, L, t, life, grow, rise, drift) => { for (const p of L) { const k = (t - p.t) / life; if (k < 0 || k > 1) continue; const r = (p.r + grow * k) * p.z; c.globalAlpha = Math.min(1, k * 10) * (1 - k) * .85; c.drawImage(STEAM, p.x + drift * k * k * p.z - r, p.y - rise * k * p.z - r, r * 2, r * 2); } c.globalAlpha = 1; };
  const light = $('glow').getContext('2d'); let lit = false; // lights have their own layer, so they stay bright when night dims everything else
  /* ---------- the days out ---------- */
  let run = null, mud = null, last = 0, dt = 0, clock = 0, glowing = false;
  const LONG = { fiesta: 72000, fest: 54000, carnival: 57000, cheese: 15500 }, MUSIC = { fest: 'fest', carnival: 'carnival' };
  const dark = () => !!run && !visiting() && run.k === 'carnival' && run.t < LONG.carnival - 3000;
  const busy = () => !!run;
  function begin(k, more = {}) { Sound.lift(); run = { k, t: 0, ...more }; if (MUSIC[k]) Sound.mood(MUSIC[k]); g.weather(); g.wake(); }
  function finish() { const r = run; run = null; if (MUSIC[r.k] && Sound.playing !== 'year') Sound.mood('soft'); if (r.k === 'cheese') settle(); g.weather(); if (!visiting() && free()) { const s = { fiesta: '<b>That was the balloon fiesta.</b> They’ve all come down in a field near Wells.', carnival: '<b>The carnival has gone home.</b> Somebody still has to sweep up.' }[r.k]; if (s) say(s); } g.wake(); }
  function settle() { // pays a race. Also called when the game was closed in the middle of one
    const s = S(), r = s.race; if (!r) return; delete s.race; const won = r.pick === r.win, [name] = RUNNERS[r.win] || RUNNERS[0]; Sound.noise(won ? 'cheer' : 'groan'); const pay = r.pay || BET; won ? change(pay, $('chip')) : save(); say(won ? `<b>${name} wins, and so do you: ${seeds(pay)}!</b> Nobody has ever caught the cheese.` : `<b>${name} got down first.</b> ${RUNNERS[r.pick]?.[0] || 'Your runner'} is fine, and says the hill moved.`);
  }
  // each balloon: pattern, when it comes, height, size, how fast it goes
  const FLEET = Array.from({ length: 12 }, (_, i) => ({ i: i * 7 % 4, x: -120 - (i * 5 % 12) * 74, y: [238, 254, 262, 226, 178, 268, 164, 286, 212, 276, 250, 206][i], z: [.62, 1, .42, .8, .56, .9, .48, .36, .72, 1.1, .5, .66][i], v: [33, 41, 30, 37, 34, 43, 31, 29, 36, 45, 32, 35][i], far: [230, 120, 330, 160, 260, 130, 300, 380, 190, 110, 290, 210][i] })).sort((a, b) => b.far - a.far);
  function fiesta(c, t, m) {
    const night = m > 0 && m < 4; for (const [n, b] of FLEET.entries()) {
      const s = t / 1000, x = still.matches ? 130 + n * 151 : b.x + b.v * s, y = b.y + (still.matches ? 0 : 9 * Math.sin(s * .32 + n * 2) - 14 * Math.sin(s * .11 + n)), f = F.balloon, w = 80 * b.z, h = 200 * b.z; if (x < -w || x > 1920 + w) continue; const draw = q => put(q, 'balloon', b.i, x, y, b.z, 'fiesta', 'fiesta'); behind(c, b.far, x - w, y - h, w * 2, h + 12, draw);
      const roar = still.matches ? 1 : Math.max(0, Math.sin(s * (1.1 + n * .07) + n * 2.4) * 2.2 - 1.1); if (night) { light.globalAlpha = Math.min(1, .20 + roar); behind(light, b.far, x - w, y - h, w * 2, h + 12, q => { draw(q); q.globalCompositeOperation = 'source-atop'; const G = q.createRadialGradient(x, y - 40 * b.z, 0, x, y - 60 * b.z, 130 * b.z); G.addColorStop(0, 'rgba(255,214,120,.75)'); G.addColorStop(1, 'rgba(255,170,60,.05)'); q.fillStyle = G; q.fillRect(x - w, y - h, w * 2, h + 12); q.globalCompositeOperation = 'source-over'; }); light.globalAlpha = 1; glowing = true; }
      if (roar > .5) { const G = night ? light : c; G.globalAlpha = .9; G.fillStyle = '#ffb53a'; G.beginPath(); G.ellipse(x, y - 27 * b.z, 1.7 * b.z, 7 * b.z, 0, 0, 7); G.fill(); G.globalAlpha = 1; if (night) glowing = true; }
      if (roar > .5 && !b.on && b.far < 170) Sound.noise('burner'); b.on = roar > .5;
    }
  }
  const WET = Array.from({ length: 220 }, () => [Math.random(), Math.random(), .7 + Math.random() * .6]);
  function fest(c, t, m) {
    const show = clamp(t / 1500) * clamp((LONG.fest - t) / 2500), step = still.matches ? 0 : Math.floor(t / 1000 * 126 / 60 * 8) % 8; behind(c, 58, ...F.stage.box, q => { q.globalAlpha = show; box(q, 'stage', step); });
    if (t > 36000 || still.matches) mud = { t: 0, a: still.matches ? 1 : clamp((t - 38000) / 8000) };
    const s = t / 1000, on = (.35 + .65 * (m === 1 || m === 3)) * show; if (on > 0 && !still.matches) { light.save(); light.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + .75 * Math.sin(s * (.7 + i * .13) + i * 2), x = 590 + i * 14, y = 510, L = 190, G = light.createLinearGradient(x, y, x + Math.cos(a) * L, y + Math.sin(a) * L), k = [[255, 60, 90], [90, 200, 255], [255, 210, 70], [190, 100, 255], [90, 255, 160], [255, 120, 210]][i]; G.addColorStop(0, `rgba(${k},${.42 * on})`); G.addColorStop(1, `rgba(${k},0)`); light.fillStyle = G; light.beginPath(); light.moveTo(x, y); light.lineTo(x + Math.cos(a - .07) * L, y + Math.sin(a - .07) * L); light.lineTo(x + Math.cos(a + .07) * L, y + Math.sin(a + .07) * L); light.fill(); } light.restore(); glowing = true; }
    if (t > 34000 && !still.matches) { const a = clamp((t - 34000) / 3000) * clamp((LONG.fest - t) / 4000); c.save(); c.strokeStyle = 'rgba(214,226,236,.5)'; c.lineWidth = 1.3; c.globalAlpha = a; c.beginPath(); for (const [x, y, v] of WET) { const Y = (y * 1080 + s * 1150 * v) % (1080 + g.high()) - g.high(), X = (x * 1980 - Y * .12 + 1980) % 1980; c.moveTo(X, Y); c.lineTo(X - 3.4 * v, Y + 27 * v); } c.stroke(); c.restore(); if (!run.wet) { run.wet = true; if (free()) say('<b>Here comes the rain.</b> It isn’t Glastonbury without mud.'); } }
  }
  const CART = F.cart, ROAD = CART.at.slice(0, 16), IN = 23000, DANCE = 11000; // in from the left, a dance outside the cottage, then back out the way it came
  function cartAt(t) {
    const go = still.matches ? 1 : t < IN ? 1 - (1 - t / IN) ** 1.5 : t < IN + DANCE ? 1 : 1 - ((t - IN - DANCE) / (LONG.carnival - IN - DANCE)) ** 1.25, dance = go === 1, x = ROAD[0][0] + (ROAD[15][0] - ROAD[0][0]) * go, i = (x - ROAD[0][0]) / (ROAD[15][0] - ROAD[0][0]) * 15, a = Math.min(14, Math.floor(i)), z = ROAD[a][2] + (ROAD[a + 1][2] - ROAD[a][2]) * (i - a), at = [x, ROAD[0][1] + 1.1, z], p = px(at);
    const cell = dance ? 16 + (still.matches ? 0 : Math.floor(t / 130) % 8) : Math.round(i); return { at, p, cell, back: t > IN + DANCE && !still.matches, z: p[2] / CART.scale[cell], jog: still.matches ? 0 : Math.sin(t / 90) * .5 };
  }
  const BULBS = ['ffc24a', 'ff4a4a', '58b7ff', '6be36b', 'ff7ad8', 'fff1c9'];
  function bulbs(L, w, t, tint) { // the lights on the cart, chasing one another
    L.save(); L.globalCompositeOperation = 'lighter'; const k = CART.k, [x, y, z] = w.at, r = 5.2; CART.bulbs.forEach((b, i) => { const [u, v] = px([x + b[0] * k, y + b[1] * k, z + b[2] * k]), on = still.matches ? 1 : .45 + .55 * Math.max(0, Math.sin(i * .9 - t / 110)); L.globalAlpha = on; L.drawImage(lamp(tint || BULBS[Math.floor(i / 9) % 6]), u - r, v + w.jog - r, r * 2, r * 2); }); L.restore();
  }
  function carnival(c, t) {
    const w = cartAt(t), [x, y, , far] = w.p, X = x - 370, Y = y - 215; shade(c, x - 60, y + 2, 300, 12, .8); behind(c, far - 3, X, Y, 720, 232, q => put(q, 'cart', w.cell, x, y + w.jog, w.z, 'carnival'));
    behind(light, far - 3, X, Y, 720, 232, q => bulbs(q, w, t, g.tintOf('carnival'))); glowing = true; if (w.back && !(run.beep > t - 4600)) { run.beep = t; Sound.noise('beep'); if (!run.said) { run.said = true; if (free()) say('<b>There’s nowhere to turn round.</b> This carnival is reversing.'); } }
  }
  /* the race: the points of the hill are F.hill, in metres */
  const HILL = F.hill, down = k => { k = clamp(k) * (HILL.length - 1); const i = Math.min(HILL.length - 2, Math.floor(k)), q = k - i; return HILL[i].map((v, j) => v + (HILL[i + 1][j] - v) * q); };
  const pace = (r, i) => i === r.win ? 11000 : 11700 + (i * 733 + r.win * 419) % 2300; // the winner is first by a little
  function cheese(c, t) {
    const r = run.race, T = still.matches ? 20000 : t - 1200, L = RUNNERS.map((_, i) => { const u = clamp((T - i * 40) / pace(r, i)), k = clamp(u ** 1.25 + .035 * Math.sin(u * Math.PI * 3 + i * 2) * Math.sin(u * Math.PI)); return { i, u, k }; });
    const q = clamp((T + 500) / 9600), k = q ** 1.2, a = down(k), [cx, cy, cz, cf] = px(a), hop = still.matches ? 0 : Math.abs(Math.sin(q * 26)) * 17 * (1 - q); if (q > 0 && q < 1 && Math.floor(q * 26 / Math.PI) !== run.hop) { run.hop = Math.floor(q * 26 / Math.PI); Sound.noise('bounce'); }
    const f = F.cheese, z = 1.7 * cz / f.scale[0]; for (const o of L.sort((a, b) => a.k - b.k)) {
      const p = down(o.k), side = (o.i - 2.5) * 1.9, [x, y, s, far] = px([p[0] + side, p[1] - Math.abs(side) * .1, p[2]]), done = o.u >= 1, roll = still.matches || T < 0 || done ? 0 : Math.floor(T / 85 + o.i * 3) % 8, leap = done || T < 0 ? done && o.i === r.win && !still.matches ? Math.abs(Math.sin(T / 170)) * 6 : 0 : Math.abs(Math.sin(T / 210 + o.i)) * 7, Z = 1.55 * s / F.roller.scale[0];
      behind(c, far - 4, x - 42, y - 78, 84, 104, q => { shade(q, x, y, 12, 4, .7); put(q, 'roller', o.i * 8 + roll, x, y - leap, Z, 'cheese'); }); if (o.i === r.pick) { c.fillStyle = '#fff'; c.strokeStyle = 'rgba(16,28,20,.8)'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x - 7, y - 78 - leap); c.lineTo(x + 7, y - 78 - leap); c.lineTo(x, y - 67 - leap); c.closePath(); c.stroke(); c.fill(); }
    }
    behind(c, cf - 4, cx - 30, cy - 60, 60, 74, d => { shade(d, cx, cy, 11, 3.5, .7); d.translate(cx, cy - 14 * z - hop); d.rotate(q * 40); put(d, 'cheese', 0, 0, 14 * z, z, 'cheese'); });
    if (!still.matches && t % 2600 < 45) Sound.noise('cheer');
  }
  /* ---------- the things that stay ---------- */
  const TRAIN = { next: 0, x: null, puffs: [], go: 0 }, RAIL = 12.6, SPEED = 5.4, CARS = 2, GAP = 9.5;
  function train(c) {
    behind(c, 104, 430, 340, 860, 175, q => put(q, 'track', 0, ...px(F.track.at[0]).slice(0, 2), 1));
    if (still.matches) TRAIN.x = 4; else if (TRAIN.x === null) { TRAIN.next ||= clock + 5000; if (clock < TRAIN.next || run?.k === 'fest') return; TRAIN.x = -26; TRAIN.puffs = []; Sound.noise('train'); }
    if (!still.matches) { TRAIN.x += dt / 1000 * SPEED; TRAIN.go += dt / 1000 * SPEED; } const { x } = TRAIN, end = px([RAIL, 70, 1.6])[0]; if (x - CARS * GAP - 14 > RAIL) { TRAIN.x = null; TRAIN.next = clock + rnd(150000, 270000); return; }
    const L = F.loco, C = F.coach, at = X => { const p = px([X, 70, 1.62]), n = L.at.length, i = Math.max(0, Math.min(n - 1, Math.round((X - L.at[0][0]) / (L.at[n - 1][0] - L.at[0][0]) * (n - 1)))); return { p, i, z: p[2] / L.scale[i] }; };
    if (!still.matches && x < RAIL - 4 && clock > (TRAIN.puff || 0)) { TRAIN.puff = clock + 210; const [u, v, s] = px([x + 3.68 * L.k, 70, 1.6 + 3.5 * L.k]); TRAIN.puffs.push({ x: u, y: v, r: 3, z: s / 14, t: clock }); } if (still.matches) TRAIN.puffs = [0, 1, 2, 3].map(i => { const [u, v, s] = px([x + 4.2 - i * 2, 70, 5.6 + i * .4]); return { x: u, y: v, r: 4 + i * 2, z: s / 14, t: clock - 300 }; });
    TRAIN.puffs = TRAIN.puffs.filter(p => clock - p.t < 4200);
    behind(c, 104, 430, 330, 860, 150, q => { q.save(); q.beginPath(); q.rect(0, 0, end, 1080); q.clip(); for (let i = CARS; i > 0; i--) { const w = at(x - 3.4 - i * GAP); put(q, 'coach', w.i, w.p[0], w.p[1], w.z, 'train', 'train'); } const w = at(x), turn = Math.floor(TRAIN.go * 1.9) % 4; put(q, 'loco', w.i * 4 + turn, w.p[0], w.p[1], w.z, 'train', 'train'); q.restore(); smoke(q, TRAIN.puffs, clock, 4200, 17, 30, -16); });
  }
  const BOAT = { puffs: [], next: 0 }, signs = {};
  function sign(name) { // the boat's name, painted in cream with a red shadow
    if (signs[name]) return signs[name]; const n = F.boat.name, W = n[1][0] - n[0][0], H = n[2][1] - n[0][1], c = document.createElement('canvas'), x = c.getContext('2d'); c.width = W * 6; c.height = H * 6; let f = c.height * .92; do { x.font = `800 ${f}px Gabarito, system-ui, sans-serif`; f -= 2; } while (x.measureText(name).width > c.width * .95 && f > 8); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#7c1118'; x.fillText(name, c.width / 2 + 4, c.height * .54 + 4); x.fillStyle = '#fff3cf'; x.fillText(name, c.width / 2, c.height * .54); return signs[name] = c;
  }
  document.fonts?.load('800 60px Gabarito').then(() => { for (const k in signs) delete signs[k]; g.wake(); }, () => {});
  function boat(c, m, s = shop()) {
    const [x, y, w, h] = F.boat.box, line = F.boat.line, bob = still.matches ? 0 : .7 * Math.sin(clock / 900), far = 31; if (m < 4) { c.save(); c.globalAlpha = .22; c.beginPath(); c.rect(x, line, w, 34); c.clip(); c.translate(0, 2 * line); c.scale(1, -1); box(c, 'boat', 0, 'boat'); c.restore(); }
    behind(c, far, x, y - 4, w, h + 8, q => { q.translate(0, bob); box(q, 'boat', 0, 'boat'); const n = F.boat.name; if (s.boatName) { q.save(); q.transform((n[1][0] - n[0][0]) / 100, (n[1][1] - n[0][1]) / 100, 0, 1, n[0][0], n[0][1]); q.drawImage(sign(s.boatName), 0, 0, 100, n[2][1] - n[0][1]); q.restore(); } });
    if (still.matches) return; if (clock > BOAT.next) { BOAT.next = clock + 520; BOAT.puffs.push({ x: F.boat.smoke[0], y: F.boat.smoke[1] + bob, r: 2.5, z: 1, t: clock }); BOAT.puffs = BOAT.puffs.filter(p => clock - p.t < 5200); } smoke(c, BOAT.puffs, clock, 5200, 11, 44, 18);
    const z = clock % 7000 / 2600; if (z < 1) { const [u, v] = DOG; c.save(); c.globalAlpha = Math.sin(Math.PI * z); c.fillStyle = '#fff'; c.font = `800 ${9 + 5 * z}px Gabarito, system-ui, sans-serif`; c.fillText('z', u + 7 * z, v - 24 * z); c.restore(); } // the dog is dreaming
  }
  const DOG = [1149, 757];
  const WILD = { next: 0, t: null, x: 0, fast: false }; // the Beast crosses the far end of the meadow, from the wood towards the house
  const TRACKS = [[-23.5, 36.5, 1.3], [-20, 37, .9], [-17, 37.5, .7], [-13, 37.5, .7], [-8.5, 37, 1.]], prowl = k => { k = clamp(k) * 4; const i = Math.min(3, Math.floor(k)), q = k - i; return px(TRACKS[i].map((v, j) => v + (TRACKS[i + 1][j] - v) * q)); };
  function beast(c, m) {
    if (WILD.t === null) { WILD.next ||= clock + rnd(40000, 80000); if (clock < WILD.next || run) return; WILD.t = 0; WILD.x = still.matches ? .5 : 0; WILD.fast = false; WILD.go = 0; if (!visiting()) { const b = document.createElement('button'); b.id = 'beastHit'; b.className = 'person'; b.setAttribute('aria-label', 'The Beast of Exmoor: press it before it goes'); b.onclick = spotted; $('hits').append(b); } }
    WILD.t += dt; const v = WILD.fast ? 3.6 : 1; if (!still.matches) { WILD.x += dt / 14000 * v; WILD.go += dt / 1000 * v; } if (WILD.x >= 1 || still.matches && WILD.t > 14000 || run) { $('beastHit')?.remove(); WILD.t = null; WILD.next = clock + rnd(240000, 540000); return; }
    const [x, y, s, far] = prowl(WILD.x), z = s / F.beast.scale[0], i = still.matches ? 0 : Math.floor(WILD.go * 12.5) % 12, b = $('beastHit'); behind(c, far, x - 70, y - 46, 124, 56, q => { shade(q, x - 4, y, 40, 5, .8); put(q, 'beast', i, x, y + 3, z); }); if (b) b.style.cssText = `left:${(x / 19.2).toFixed(2)}%;top:${((y + 6) / 10.8).toFixed(2)}%;width:max(48px,${110 / 19.2}%);height:max(44px,${52 / 10.8}%)`;
    if (m === 1 || m === 3) { light.save(); light.globalAlpha = .9; for (const d of [0, 4]) light.drawImage(lamp('ffd21a'), x + 41 * z + d - 5, y - 36 * z - 5, 10, 10); light.restore(); glowing = true; }
  }
  function spotted() { if (WILD.fast || visiting() || WILD.t === null) return; WILD.fast = true; $('beastHit')?.remove(); Sound.noise('growl'); change(SPOT, $('chip')); say(`<b>You saw the Beast of Exmoor!</b> That’s ${seeds(SPOT)}. Nobody at the pub will believe you.`); if (still.matches) WILD.t = 13900; }
  /* the UFO: drifts about the sky. Now and then it stops over a bird, beams it up, flies round with it dangling underneath, and beams it down again where it lives. It can be any bird in the landscape that isn't busy.
     "aboard" is that bird from the moment the beam has it; game.js leaves it out of everything else until it is home (days.aboard()). */
  const SHIP = { next: 0, mode: '', id: '', x: 0, y: 0, z: .8, t: 0, go: null, trips: 0 }, BEAM = 2600, HANG = 46, ABOARD = .62;
  const aboard = () => SHIP.mode === 'up' || SHIP.mode === 'carry' || SHIP.mode === 'back' || SHIP.mode === 'down' ? SHIP.id : '';
  const fly = (x, y, z) => { SHIP.go = { x0: SHIP.x, y0: SHIP.y, z0: SHIP.z, x, y, z, ms: Math.max(1400, Math.hypot(x - SHIP.x, y - SHIP.y) / .17) }; SHIP.t = 0; }, drift = () => fly(rnd(170, 1750), rnd(85, 300), rnd(.6, 1)), over = id => { const n = nest(id); fly(Math.min(1840, Math.max(80, n[0])), Math.max(48, n[1] - 175), .95); };
  const taken = to => { const w = nest(SHIP.id), k = ease(to), a = SHIP.x, b = SHIP.y + HANG * SHIP.z + RIG_H(w); return [w[0] + (a - w[0]) * k, w[1] + (b - w[1]) * k, w[2] * (1 - (1 - ABOARD) * k)]; }, RIG_H = w => 26 * Math.min(2.6, w[2] / .12);
  function pilot() { // moves it on
    const u = SHIP; if (!u.mode) { Object.assign(u, { mode: 'roam', id: '', x: -120, y: 150, z: .7 }); drift(); u.next = clock + rnd(12000, 22000); }
    if (u.id && (!view().b[u.id]?.own || g.guest() === u.id || !art[u.id])) { u.id = ''; u.mode = 'roam'; drift(); u.next = clock + rnd(20000, 40000); } // sold, given to the sorcerer or asked to the feeder
    u.t += dt; const m = u.go, k = m ? clamp(u.t / m.ms) : 1; if (m) { const e = ease(k); u.x = m.x0 + (m.x - m.x0) * e; u.y = m.y0 + (m.y - m.y0) * e - 26 * Math.sin(Math.PI * e); u.z = m.z0 + (m.z - m.z0) * e; }
    if (u.mode === 'up' || u.mode === 'down') { if (u.t < BEAM) return; if (u.mode === 'up') { u.mode = 'carry'; u.trips = 2 + Math.floor(Math.random() * 2); drift(); } else { u.mode = 'roam'; u.id = ''; drift(); u.next = clock + rnd(25000, 55000); } return; }
    if (k < 1) return; if (u.mode === 'fetch' || u.mode === 'back') { const lost = u.mode === 'fetch' && !g.idle(u.id); if (lost) { u.mode = 'roam'; u.id = ''; return drift(); } u.mode = u.mode === 'fetch' ? 'up' : 'down'; u.go = null; u.t = 0; if (g.showing()) Sound.noise('ufo'); return; }
    if (u.mode === 'carry') { if (--u.trips > 0) return drift(); u.mode = 'back'; return over(u.id); }
    if (clock >= u.next && !rite) { const L = Object.keys(view().b).filter(i => view().b[i].own && g.idle(i) && lodger?.id !== i); if (L.length) { u.id = L[Math.floor(Math.random() * L.length)]; u.mode = 'fetch'; return over(u.id); } } drift();
  }
  function saucer(c, now) {
    const u = SHIP; if (still.matches) return put(c, 'ufo', 0, 620, 130, .8); pilot(); const s = clock / 1000, x = u.x, y = u.y + 5 * Math.sin(s * 1.9), id = aboard(), k = u.mode === 'up' ? u.t / BEAM : u.mode === 'down' ? 1 - u.t / BEAM : 1, m = u.go, lean = m ? Math.max(-1, Math.min(1, (m.x - m.x0) / 500)) * Math.sin(Math.PI * clamp(u.t / m.ms)) : 0;
    if (id) { const w = nest(id), long = u.mode === 'up' || u.mode === 'down', [a, b, z] = taken(clamp((k - .16) / .84)), end = long ? [w[0], w[1] + 5, 52] : [x, y + (HANG + 30) * u.z, 34], on = long ? clamp(Math.min(u.t, BEAM - u.t + 500) / 260) : .8;
      const G = light.createLinearGradient(0, y, 0, end[1]); G.addColorStop(0, `rgba(170,255,220,${.62 * on})`); G.addColorStop(1, `rgba(170,255,220,${.14 * on})`); light.fillStyle = G; light.beginPath(); light.moveTo(x - 15 * u.z, y + 5); light.lineTo(x + 15 * u.z, y + 5); light.lineTo(end[0] + end[2], end[1]); light.ellipse(end[0], end[1], end[2], end[2] * .26, 0, 0, Math.PI); light.closePath(); light.fill(); glowing = true;
      const q = clamp((k - .16) / .84), air = q > 0; paint(c, id, a + (air ? 4 * Math.sin(s * 3.1) * q : 0), b + (long ? 0 : 5 * Math.sin(s * 1.9)), z, w[3], air ? { ...REST, air: true, dry: true, tilt: 13 * Math.sin(s * 2.3) * q, flap: .3 + .5 * Math.abs(Math.cos(now / 70)), head: 9 * Math.sin(s * 2.9) } : REST); }
    c.save(); c.translate(x, y); c.rotate(.05 * Math.sin(s * 1.3) + .2 * lean); put(c, 'ufo', 0, 0, 0, u.z); c.restore();
    if (gloom() > 0) { light.save(); light.globalCompositeOperation = 'lighter'; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283 + s * 1.4; if (Math.sin(a) > -.2) spark(light, x + Math.cos(a) * 58 * u.z, y - 2 + Math.sin(a) * 9 * u.z, 7, .8, i % 2 ? '9dffd8' : 'ffd27a'); } light.restore(); glowing = true; }
    if (glowing) lit = true;
  }
  const NOTES = []; let nextNote = 0;
  function player(c) {
    const on = !visiting() && Sound.deck, i = on && !still.matches ? Math.floor(clock / 150) % 4 : 0; box(c, 'player', i, 'player'); if (!on || still.matches) { NOTES.length = 0; return; } if (clock > nextNote) { nextNote = clock + 620; NOTES.push({ t: clock, d: rnd(-1, 1), s: Math.random() < .5 ? '♪' : '♫' }); if (NOTES.length > 6) NOTES.shift(); }
    c.save(); c.textAlign = 'center'; for (const n of NOTES) { const k = (clock - n.t) / 3000; if (k > 1) continue; c.globalAlpha = Math.sin(Math.PI * Math.min(1, k * 1.05)); c.font = `700 ${15 + 7 * k}px system-ui, sans-serif`; const x = HORN[0] + 8 + 34 * k + 9 * Math.sin(k * 7 + n.d * 3), y = HORN[1] - 74 * k; c.strokeStyle = 'rgba(20,28,22,.65)'; c.lineWidth = 3; c.strokeText(n.s, x, y); c.fillStyle = '#fff6d8'; c.fillText(n.s, x, y); } c.restore();
  }
  const HORN = [1046, 672];
  /* A pint for the person in the chair, who then holds the binoculars upside down. The poses are the last three of POSES in game.js. */
  let pint = null; const POSE = { pint: 9, sip: 10, wrong: 11 };
  function pose() { if (!pint) return -1; pint.t += dt; const t = pint.t; if (t > 13500) { pint = null; if (!visiting() && free()) say('<b>The binoculars are the right way up again.</b> Probably.'); return -1; } return t < 900 ? POSE.pint : t < 2300 ? POSE.sip : t < 3300 ? POSE.pint : t < 5000 ? POSE.sip : POSE.wrong; }
  function pour() {
    if (visiting() || !g.free() || pint) return; const who = g.sitter(shop()); Sound.noise('glug'); if (!who) return say('<b>The cider is ready, but nobody’s here to drink it.</b> There are people in the store.'); pint = { t: 0 }; dt = 0; say(`<b>Cheers!</b> ${who === 'f' ? 'She' : 'He'} may need a moment with those binoculars.`); g.wake();
  }
  /* ---------- the sorcerer ----------
     Pressing his cauldron asks for a season and a time of day. The bird is chosen, taken and paid for at once (S.b and S.shop.spell), so closing the page changes nothing; "rite" is only what we see of it: he walks over, the
     bird comes to his hand, he carries it back and drops it in, and the landscape changes. LINK is his way round the pond, and the sheikh's path (WALK) takes him everywhere else. Where that is far, he goes the middle part in a puff of smoke.
     While bad weather lasts it hides the spell, and the cauldron waits. The pictures are in scenes/spell.webp (art/spell.py, SPELL in data.js); game.js shows them. */
  const SEASONS = ['Spring', 'Summer', 'Autumn', 'Winter'], TIMES = ['Sunrise', 'Day', 'Sunset', 'Night'], PLAIN = [1, 1], POT = [1309, 836], LINK = SPELL.link, STEP = 290, FARTHEST = 20, PUFFED = 520, TAKE = 1900, CAST = 3400, SINK = 1250, TURN = 2100;
  const HUES = [['255,170,205', '255,214,232'], ['255,214,92', '190,240,120'], ['255,140,50', '255,196,90'], ['150,215,255', '235,248,255']], PUFFS = HUES.map(L => L.map(k => blob(32, [[0, `rgba(${k},.9)`], [.45, `rgba(${k},.42)`], [1, `rgba(${k},0)`]]))), VIOLET = blob(32, [[0, 'rgba(178,130,255,.92)'], [.5, 'rgba(120,80,220,.42)'], [1, 'rgba(90,60,190,0)']]);
  let rite = null, smokes = [], pickLook = null; const known = v => Array.isArray(v) && v.length === 2 && v.every(n => n === 0 || n === 1 || n === 2 || n === 3), spellOf = s => s?.sorcerer && known(s.spell) ? s.spell : PLAIN;
  const spell = () => rite && rite.t < rite.turn ? rite.was : spellOf(S().shop); // [season, time] as the landscape shows it now
  const nameOf = ([a, b]) => { const n = SEASONS[a].toLowerCase(), t = TIMES[b].toLowerCase(); return `${a === 2 ? 'an' : 'a'} ${n} ${t}`; };
  function stepAt(dir, i) { // step i of the way out: round the pond, then along the sheikh's path one way or the other
    const n = LINK.length, N = WALK.steps.length, s = shop(); if (i < n) { const p = LINK[Math.max(0, i)]; return { x: p[0], y: p[1], h: p[3], way: p[4], far: p[5] }; }
    const p = WALK.steps[(((SPELL.join + dir * (i - n)) % N) + N) % N]; return { x: p[0], y: p[p[0] > 1100 ? s.cliff ? 2 : 1 : s.hills ? 2 : 1], h: p[3], way: (p[4] + (dir < 0 ? 4 : 0)) % 8, far: p[5] };
  }
  function route(id) { // the nearest he can get to the bird, and how he gets there
    const [bx, by] = nest(id), n = LINK.length; let best = null; for (const dir of [1, -1]) for (let i = 2; i < n + WALK.steps.length / 2; i++) { const p = stepAt(dir, i), d = Math.hypot(p.x - bx, p.y - 40 - by) + i * .25; if (!best || d < best.d) best = { d, dir, i }; }
    const e = best.i, out = e <= FARTHEST ? [[0, e]] : [[0, 9], [e - 8, e]], legs = []; let t = 0; const go = (L, back) => L.forEach(([a, b], j) => { if (j) t += PUFFED; legs.push({ a, b, back, t, end: t += Math.abs(b - a) * STEP, puff: j > 0 }); });
    go(out, false); const take = t; t += TAKE; go(e <= FARTHEST ? [[e, 0]] : [[e, e - 6], [8, 0]], true); return { dir: best.dir, end: e, legs, take, cast: t, turn: t + TURN, all: t + CAST };
  }
  function where(t) { // where he is, which way he faces and what he is doing
    const r = rite, S0 = p => ({ ...p, mode: 'stir' }); if (!r) return S0(stepAt(1, 0)); if (t >= r.cast) return { ...stepAt(1, 0), mode: 'cast', t: t - r.cast }; if (t >= r.take && t < r.take + TAKE) return { ...stepAt(r.dir, r.end), mode: 'take', t: t - r.take };
    const l = r.legs.find(l => t < l.end) || r.legs[r.legs.length - 1]; if (t < l.t) return { mode: 'gone' }; const i = l.a + (l.b - l.a) * clamp((t - l.t) / (l.end - l.t)), a = Math.floor(i), k = i - a, p = stepAt(r.dir, a), q = stepAt(r.dir, a + 1), m = (u, v) => u + (v - u) * k;
    return { x: m(p.x, q.x), y: m(p.y, q.y), h: m(p.h, q.h), far: m(p.far, q.far), way: (p.way + (l.back ? 4 : 0)) % 8, mode: l.back ? 'hold' : 'walk' };
  }
  const metres = code => 15 * Math.exp(code / 254 * Math.log(400 / 15));
  function hand(w, at) { const f = F.sorcerer, u = w.h / f.per; return [w.x + (at[0] - f.foot[0]) * u, w.y + (at[1] - f.foot[1]) * u]; }
  const held = w => { const f = F.sorcerer; return w.mode === 'hold' ? hand(w, f.hold[w.way]) : w.mode === 'cast' ? hand(w, f.cast) : hand(w, f.reach); };
  function puff(x, y, z, L = [VIOLET], n = 12) { if (still.matches) return; for (let i = 0; i < n; i++) { const a = i / n * 6.283; smokes.push({ x: x + Math.cos(a) * 9 * z, y: y + Math.sin(a) * 6 * z, vx: Math.cos(a) * rnd(8, 26) * z, vy: Math.sin(a) * 9 * z - rnd(16, 52) * z, r: rnd(8, 15) * z, t: 0, life: rnd(900, 1700), im: L[i % L.length] }); } if (smokes.length > 160) smokes.splice(0, smokes.length - 160); }
  function spark(L, x, y, r, a, hex = 'fff1c9') { L.globalAlpha = Math.max(0, Math.min(1, a)); L.drawImage(lamp(hex), x - r, y - r, r * 2, r * 2); L.globalAlpha = 1; }
  function manNow(c, now) { // the sorcerer himself, with the bird on his hand
    const w = where(rite ? rite.t : 0); if (w.mode === 'gone' || !im.sorcerer) return; const g0 = rite?.id, W = w.h * 1.25, col = w.mode === 'walk' || w.mode === 'hold' ? Math.floor((rite.t / 1000) * 9) % 8 : 0;
    const cell = w.mode === 'stir' ? 136 + (still.matches ? 1 : Math.floor(clock / 210) % 8) : w.mode === 'cast' ? w.t < TURN + 700 ? 131 : 136 : w.mode === 'take' ? 130 : (w.mode === 'hold' ? 64 : 0) + w.way * 8 + col, away = w.mode === 'hold' && w.way > 2 && w.way < 6, at = held(w), bird = q => { if (g0 && art[g0] && (w.mode === 'hold' || w.mode === 'take' && w.t > 1350 || w.mode === 'cast' && w.t < 260)) paint(q, g0, at[0], at[1], w.h * .00125, w.way > 4 ? 0 : 1, { ...REST, head: 5 * Math.sin(clock / 260), air: true, dry: true }); };
    behind(c, metres(w.far), w.x - W, w.y - w.h * 1.7, W * 2, w.h * 1.9, q => { shade(q, w.x - w.h * .05, w.y, w.h * .3, w.h * .06, .85); if (away) bird(q); put(q, 'sorcerer', cell, w.x, w.y, w.h, 'sorcerer', 'sorcerer'); if (!away) bird(q); });
    const orb = w.mode === 'stir' ? hand(w, F.sorcerer.orb) : null; if (orb && base() > 0) { light.save(); light.globalCompositeOperation = 'lighter'; spark(light, orb[0], orb[1], 15, .8, '6dffb0'); light.restore(); glowing = true; }
  }
  function flying(c, now) { // the bird on its way to his hand, and from there into the pot
    const r = rite; if (!r || !art[r.id]) return; const w = where(r.t); if (w.mode === 'take' && w.t <= 1350) { const k = ease(w.t / 1350), to = held(w), from = nest(r.id); flight(c, r.id, k, true, now, to, w.h * .00125); if (!still.matches) { light.save(); light.globalCompositeOperation = 'lighter'; for (let i = 0; i < 16; i++) { const a = i * 2.4 + clock / 240, q = Math.max(0, k - (i % 8) * .03), x = from[0] + (to[0] - from[0]) * q, y = from[1] + (to[1] - from[1]) * q - Math.sin(Math.PI * q) * 70 - 12; spark(light, x + Math.cos(a) * 21, y + Math.sin(a * 1.3) * 17, 4 + 2.5 * Math.sin(a * 3), .85, i % 3 ? 'fff1c9' : 'b98cff'); } light.restore(); glowing = true; } }
    if (w.mode === 'cast' && w.t >= 260 && w.t < SINK) { const k = (w.t - 260) / (SINK - 260), e = ease(k), [x, y] = held(w); c.save(); c.beginPath(); c.rect(0, 0, 1920, POT[1] + 6); c.clip(); paint(c, r.id, x + (POT[0] - x) * e, y + (POT[1] + 26 * k * k - y) * k * k - Math.sin(Math.PI * k) * 74, w.h * .00125 * (1 - .35 * k), 0, { ...REST, air: true, dry: true, tilt: -12 + 20 * k, flap: .15 + .85 * Math.cos(now / 38) }); c.restore(); }
  }
  function brew(c) { // what is in the pot: bubbles, steam and firelight
    const m = base(); if (still.matches) return; const s = clock / 1000, fr = v => v - Math.floor(v), hot = rite && rite.t > rite.cast + SINK && rite.t < rite.cast + CAST, n = hot ? 26 : 9; c.save();
    for (let i = 0; i < n; i++) { const k = fr(s * (hot ? 1.5 : .55) + i * .618), a = fr(i * .3819 + Math.floor(s * .55 + i * .618) * .27) * 6.283, d = Math.sqrt(fr(i * .713)) * .82, x = POT[0] + Math.cos(a) * 41 * d, y = POT[1] - 1 + Math.sin(a) * 9 * d, z = (hot ? 5 : 3.2) * Math.sin(Math.PI * Math.min(1, k * 1.2)) * (.6 + fr(i * .47)); if (z <= 0) continue; c.globalAlpha = .85; c.fillStyle = 'rgba(120,235,130,.75)'; c.beginPath(); c.arc(x, y - z * .5, z, 0, 7); c.fill(); c.fillStyle = 'rgba(240,255,225,.85)'; c.beginPath(); c.arc(x - z * .3, y - z * .85, z * .26, 0, 7); c.fill(); }
    c.globalAlpha = 1; c.restore(); smoke(c, [0, 1, 2, 3].map(i => ({ x: POT[0] - 22 + i * 15, y: POT[1] - 6, r: 4, z: 1, t: clock - fr(clock / 4200 + i * .27) * 4200 })), clock, 4200, 13, 60, 12);
    light.save(); light.globalCompositeOperation = 'lighter'; spark(light, POT[0], 902, 46, (m ? .5 : .22) + .08 * Math.sin(clock / 90) + .05 * Math.sin(clock / 37), 'ff7a22'); if (m || hot) spark(light, POT[0], POT[1] - 4, 58, hot ? .9 : .5, '58ff8a'); light.restore(); glowing = true;
  }
  function clouds(c) { // coloured smoke
    smokes = smokes.filter(p => (p.t += dt) < p.life); for (const p of smokes) { const k = p.t / p.life, r = p.r * (1 + 2.1 * k); c.globalAlpha = Math.min(1, k * 9) * (1 - k); c.drawImage(p.im, p.x + p.vx * k * 2 - r, p.y + p.vy * k * 2 - r, r * 2, r * 2); } c.globalAlpha = 1;
  }
  function conjure() { // moves the rite on. Called with every picture of the landscape
    const r = rite; if (!r) return; if (S().b[r.id]?.own) { /* bought back while he was on his way */ rite = null; return g.weather(); } const old = r.t; r.t += dt; const at = v => old < v && r.t >= v, here = i => stepAt(r.dir, i), cough = p => { puff(p.x, p.y - p.h * .5, p.h / 100); Sound.noise('poof'); };
    r.legs.forEach((l, j) => { if (l.puff && at(l.t)) cough(here(l.a)); if (r.legs[j + 1]?.puff && at(l.end)) cough(here(l.b)); }); if (at(r.take)) Sound.noise('chime'); if (at(Math.max(1, r.take - 2300)) || at(r.take)) g.lookAt(here(r.end).x); if (at(r.legs[r.legs.length - 1].t)) g.look('sorcerer'); // on a narrow screen the view goes with him
    if (at(r.cast + SINK)) { Sound.noise('plop'); puff(POT[0], POT[1] - 14, 1.5, PUFFS[r.now[0]], 26); } if (at(r.cast + SINK + 420)) puff(POT[0], POT[1] - 50, 2.4, PUFFS[r.now[0]], 26); if (at(r.turn)) { Sound.noise('spell'); g.weather(); told(r); } if (r.t >= r.all) { rite = null; g.weather(); }
  }
  const told = r => { if (!visiting() && free()) say(`<b>In went the ${BIRDS[r.id].name}, and out came ${nameOf(r.now)}.</b> Name the ${BIRDS[r.id].name} again to buy it back.`); };
  const spare = () => g.owned().filter(i => !S().b[i].rare); // the sorcerer can't touch a rare bird, even one turned back to normal
  function sacrifice(a, b) { // one random bird for a season and a time of day
    const s = S(), L = spare(), was = spellOf(s.shop); if (rite || run || visiting() || s.over || s.mood || !s.shop?.sorcerer || !L.length || !known([a, b]) || a === was[0] && b === was[1]) return; const id = L[Math.floor(Math.random() * L.length)], b0 = s.b[id];
    s.b[id] = { ...b0, own: false, alive: false, paid: 0 }; s.shop = { ...s.shop, spell: [a, b], ...(s.shop.guest === id && { guest: '' }) }; sheet('', false); if (still.matches) { save(); g.hud(); g.weather(); g.wake(); return told({ id, now: [a, b] }); }
    rite = { id, was, now: [a, b], alive: !!b0.alive, t: 0, ...route(id) }; save(); g.hud(); g.look('sorcerer'); Sound.noise('chime'); say(`<b>The sorcerer has chosen the ${BIRDS[id].name}.</b> It doesn’t suspect a thing.`); g.wake();
  }
  function cauldron(keep) { // choosing what to ask for
    const s = S(), was = spellOf(s.shop), L = spare(), safe = g.owned().length - L.length; if (visiting() || !s.shop?.sorcerer) return; if (!keep) pickLook = [...was]; const [a, b] = pickLook, same = a === was[0] && b === was[1], group = (name, list, i) => `<div role="group" aria-label="${name}">${list.map((n, j) => `<button data-i="${i}" data-j="${j}" aria-pressed="${pickLook[i] === j}">${n}</button>`).join('')}</div>`;
    $('daysTitle').textContent = 'The cauldron'; $('daysText').textContent = `Choose a season and a time of day. In return the sorcerer drops one of your birds in the cauldron, picked at random${L.length ? ` from the ${L.length === 1 ? 'only one' : L.length} ${safe ? 'he can take' : 'in your landscape'}` : ''}. ${safe ? 'Rare birds are safe from him. ' : ''}You can name it again to buy it back.`; $('daysList').className = 'pickLook';
    const why = !L.length ? safe ? 'He can’t take rare birds, and you have no others' : 'You have no birds to give him yet' : s.mood ? 'Wait until the weather is fine again' : run ? 'Wait until the day out has ended' : rite ? 'He’s still busy with the last one' : same ? 'This is how it looks now' : 'Sacrifice a random bird', off = !L.length || s.mood || run || rite || same;
    $('daysList').innerHTML = `<canvas width="640" height="360" role="img" aria-label="${cap(nameOf(pickLook))}"></canvas><h2>Season</h2>${group('Season', SEASONS, 0)}<h2>Time of day</h2>${group('Time of day', TIMES, 1)}`; $('daysList').append(btn(why, () => sacrifice(...pickLook), off, 'go'));
    const x = $('daysList').querySelector('canvas').getContext('2d'), draw = () => { if (x.canvas.isConnected) { x.imageSmoothingQuality = 'high'; x.drawImage(im.looks, b * 320, a * 180, 320, 180, 0, 0, 640, 360); } }; im.looks ? draw() : one('looks').then(draw).catch(() => {});
    $('daysList').querySelectorAll('[data-i]').forEach(e => { e.onclick = () => { pickLook[+e.dataset.i] = +e.dataset.j; cauldron(true); $('daysList').querySelector(`[data-i="${e.dataset.i}"][data-j="${e.dataset.j}"]`).focus({ preventScroll: true }); }; }); if (!keep) sheet('days');
  }
  const base = () => g.gloom();
  /* Birds that live where the scarecrow, the barrels or the boat now stand sit on top of them instead. Others fly over to try the scarecrow's arm. */
  const COAT = s => 'crow' + (s.dress || '');
  const HAT = [789, 772, 748, 773], PERCH = { oystercatcher: ['crow', 1480, 789, 901], beardedtit: ['crow', 1441, 822, 901], spottedredshank: ['crow', 1516, 823, 901], waxwing: ['press', 58, 760, 833], woodwarbler: ['press', 150, 740, 833], bewicksswan: ['boat', 1108, 771, 808], waterrail: ['sorcerer', 1291, 813, 919], spottedcrake: ['sorcerer', 1258, 826, 919], greyheron: ['sorcerer', 1186, 897, 897], commonsandpiper: ['sorcerer', 1226, 921, 921], snipe: ['sorcerer', 1420, 915, 917] };
  function nest(id) { const w = BIRDS[id].at, p = PERCH[id], s = shop(); return p && s[p[0]] ? [p[1], id === 'oystercatcher' ? HAT[s.dress | 0] : p[2], w[2], w[3]] : w; }
  const low = id => { const p = PERCH[id]; return p && shop()[p[0]] ? p[3] : BIRDS[id].at[1]; };
  let lodger = null, nextLodger = 0; const ARM = [1424, 824], HOP = 1500, SIT = 9000;
  function lodge(birds) { if (lodger && (lodger.t > HOP * 2 + SIT || !birds.includes(lodger.id))) { lodger = null; nextLodger = clock + rnd(12000, 26000); } if (lodger) { lodger.t += dt; return; } if (still.matches || !shop().crow) return; nextLodger ||= clock + 3500; if (clock < nextLodger) return; const L = birds.filter(i => !PERCH[i] && g.idle(i)); if (L.length) lodger = { id: L[Math.floor(Math.random() * L.length)], t: 0 }; }
  function drawLodger(c, now) { if (!lodger || !art[lodger.id]) return; const { id, t } = lodger, big = Math.min(.1, BIRDS[id].near); if (t < HOP) flight(c, id, ease(t / HOP), true, now, ARM, big); else if (t < HOP + SIT) { const k = (t - HOP) % 2300 / 2300; paint(c, id, ...ARM, big, 0, { ...REST, head: k < .3 ? 9 * Math.sin(k / .3 * Math.PI) : 0, air: true, dry: true }); } else flight(c, id, 1 - ease((t - HOP - SIT) / HOP), false, now, ARM, big); }
  /* ---------- drawing: game.js calls these from drawWorld() ---------- */
  function tickTime(now) { // once for every picture of the landscape
    dt = Math.min(120, Math.max(0, now - last)); last = now; clock += dt; if (!visiting()) conjure(); if (lit) { light.clearRect(0, -g.high(), 1920, 1080 + g.high()); lit = false; } glowing = false; const v = visiting(); if (run && !v) { run.t += dt; if (run.t > (still.matches ? Math.min(20000, LONG[run.k]) : LONG[run.k])) finish(); } if (mud && run?.k !== 'fest') mud.t += dt; if (mud && mud.t > 55000) mud = null; if (!run && !v && S().race && free()) settle();
    const want = !v && run && MUSIC[run.k] || 'soft'; if (Sound.playing !== want && Sound.playing !== 'year') Sound.mood(want);
  }
  function far(c, now) { // everything behind the birds
    const s = shop(), m = gloom(), r = visiting() ? null : run; if (r?.k === 'fiesta') fiesta(c, r.t, m); if (s.train) train(c); if (r?.k === 'cheese') cheese(c, r.t); if (mud && !visiting()) behind(c, 58, 420, 520, 390, 110, q => { q.globalAlpha = .92 * mud.a * clamp((55000 - mud.t) / 9000); put(q, 'mud', 0, ...px(F.mud.at[0]).slice(0, 2)); }); if (r?.k === 'fest') fest(c, r.t, m); if (s.beast) beast(c, m); else if (WILD.t !== null) { WILD.t = null; $('beastHit')?.remove(); }
    if (glowing) lit = true;
  }
  const layers = (c, now, birds) => { const s = shop(), m = gloom(), r = visiting() ? null : run; lodge(birds); return [...(s.player ? [[748, () => player(c)]] : []), ...(r?.k === 'carnival' ? [[778, () => { carnival(c, r.t); lit = true; }]] : []), ...(s.boat ? [[806, () => boat(c, m)]] : []), ...(s.press ? [[832, () => box(c, 'press')]] : []), ...(s.crow ? [[900, () => { box(c, 'crow', s.dress | 0, COAT(s)); drawLodger(c, now); }]] : []), ...(s.sorcerer ? magic(c, now) : []), ...(s.crop ? [[1999, () => saucer(c, now)]] : [])]; };
  const magic = (c, now) => { const r = visiting() ? null : rite, w = r ? where(r.t) : where(0); return [[LOW, () => { put1(c); brew(c); if (r) flying(c, now); clouds(c); if (glowing) lit = true; }], ...(w.mode === 'gone' ? [] : [[w.y, () => manNow(c, now)]]), ...(r && r.t < r.take && art[r.id] ? [[low(r.id), () => { const n = nest(r.id); paint(c, r.id, n[0], n[1], n[2], n[3], { ...REST, head: r.alive ? 6 * Math.sin(clock / 300) : 0 }); }]] : [])]; }, LOW = 918, put1 = c => box(c, 'cauldron');
  const live = () => { const s = shop(); return !!(run || mud || pint || rite || KEPT.some(k => s[k])); };
  function reset() { if (run && MUSIC[run.k]) Sound.mood('soft'); run = mud = pint = lodger = rite = null; smokes = []; WILD.t = TRAIN.x = null; SHIP.mode = SHIP.id = ''; WILD.next = SHIP.next = TRAIN.next = nextLodger = 0; $('beastHit')?.remove(); Sound.lift(); if (lit) light.clearRect(0, -g.high(), 1920, 1080 + g.high()); lit = false; }
  function away() { pint = lodger = rite = null; smokes = []; WILD.t = TRAIN.x = null; SHIP.mode = SHIP.id = ''; WILD.next = SHIP.next = TRAIN.next = nextLodger = 0; TRAIN.puffs = []; BOAT.puffs = []; $('beastHit')?.remove(); Sound.lift(); } // to or from a visit
  /* ---------- buttons over the landscape ---------- */
  const hot = (id, label, title, x, y, w, h, f) => { const b = document.createElement('button'); b.id = id; b.className = 'person'; b.setAttribute('aria-label', label); b.title = title; b.style.cssText = `left:${x / 19.2}%;top:${y / 10.8}%;width:max(44px,${w / 19.2}%);height:max(44px,${h / 10.8}%)`; b.onclick = f; return b; };
  function hits() { const s = shop(), b = $('beastHit'); if (visiting()) return []; return [...(s.press ? [hot('pressHit', 'Cider press: pour a pint', 'Pour a pint', 118, 835, 190, 95, pour)] : []), ...(s.player ? [hot('playerHit', 'Record player: choose a record', 'Choose a record', 1041, 750, 70, 105, records)] : []), ...(s.sorcerer ? [hot('potHit', 'Cauldron: change the season and the time of day', 'Change the season and the time of day', 1309, 924, 134, 126, () => cauldron())] : []), ...(b ? [b] : [])]; }
  /* ---------- the sheets: a runner, a bird, a record ---------- */
  const btn = (html, f, off, cls = '') => { const b = document.createElement('button'); b.innerHTML = html; b.onclick = f; b.disabled = !!off; b.className = cls; return b; };
  function runners() {
    const cost = g.price('cheese'), can = S().seeds >= cost; $('daysTitle').textContent = 'Cheese rolling'; $('daysText').textContent = `Pick who gets down the hill first. It costs ${seeds(g.price('cheese'))}, and the right runner wins you ${seeds(cost * 3)}. ${can ? `You have ${seeds(S().seeds)}.` : `You have ${seeds(S().seeds)}, so you need ${g.price('cheese') - S().seeds} more.`}`;
    $('daysList').className = 'pickRunner'; $('daysList').replaceChildren(...RUNNERS.map(([n, col], i) => { const b = btn(`<canvas width="150" height="170" aria-hidden="true"></canvas><b>${n}</b><small>in ${col}</small>`, () => race(i), !can || run); ready('cheese').then(() => { const x = b.firstChild.getContext('2d'), z = 3.8; x.imageSmoothingQuality = 'high'; put(x, 'roller', i * 8, 75, 152, z, 'cheese'); }).catch(() => {}); return b; })); sheet('days');
  }
  async function race(i) { if (run || visiting() || S().over || S().seeds < g.price('cheese')) return; const win = Math.floor(Math.random() * 6), cost = g.price('cheese'); S().race = { pick: i, win, pay: cost * 3 }; S().shop = { ...S().shop, cheese: (S().shop?.cheese | 0) + 1 }; sheet('', false); g.look('cheese'); begin('cheese', { race: S().race }); change(-cost, $('chip')); ready('cheese').catch(() => {}); say(`<b>They’re off!</b> ${RUNNERS[i][0]} is the one with the arrow. The cheese is winning.`); }
  function records() {
    const s = shop(), own = s.discs || {}, now = Sound.deck?.id; $('daysTitle').textContent = 'Record player'; $('daysText').textContent = `Every record is one minute long. New ones cost ${seeds(DISC)} each, and you have ${seeds(S().seeds)}.`; $('daysList').className = 'pickDisc';
    $('daysList').replaceChildren(...Object.entries(RECORDS.all).map(([k, r]) => { const d = document.createElement('div'); d.className = 'disc' + (now === k ? ' on' : ''); d.dataset.k = k; d.innerHTML = `<i class="lp ${k}" aria-hidden="true"></i><p><b>${r.name}</b><small>${r.style}</small></p>`; const b = own[k] ? btn(now === k ? 'Stop' : 'Play', () => now === k ? (Sound.lift(), records()) : spin(k), false, 'go') : btn(`Buy for ${DISC}`, () => buyDisc(k), s.seeds < DISC || S().seeds < DISC, 'go'); b.setAttribute('aria-label', `${b.textContent}: ${r.name}, ${r.style}`); d.append(b); return d; })); sheet('days');
  }
  function buyDisc(k) { const s = S(); if (!RECORDS.all[k] || s.shop?.discs?.[k] || !s.shop?.player || s.seeds < DISC || visiting() || s.over) return; s.shop = { ...s.shop, discs: { ...s.shop.discs, [k]: true } }; change(-DISC, $('chip')); records(); $('daysList').querySelector(`[data-k=${k}] button`)?.focus(); }
  function spin(k) { if (visiting() || !S().shop?.discs?.[k]) return; if (run && MUSIC[run.k]) return say('<b>The band is playing.</b> Wait until they’ve finished.'); const r = RECORDS.all[k]; sheet('', false); if (Sound.record(k, () => { g.wake(); if (free() && !visiting()) say('<b>The record has finished.</b> Press the record player for another.'); })) say(`<b>Now playing: ${r.name}.</b> Press the record player to change it or stop it.`); g.wake(); }
  /* ---------- buying: game.js calls this for everything in here that isn't chosen in a sheet ---------- */
  function start(k) {
    if (run || visiting() || S().over || S().seeds < g.price(k)) return; const s = S(), cost = g.price(k); s.shop = { ...s.shop, [k]: (s.shop?.[k] | 0) + 1 }; sheet('', false); g.look(k); ready(k).catch(() => {}); if (k === 'fest') mud = null; begin(k); change(-cost, $('chip'));
    say({ fiesta: '<b>The balloons are up!</b> A dozen of them are drifting over from the left.', fest: '<b>The gates are open.</b> The headliner is on now.', carnival: '<b>Here comes the carnival.</b> Somebody has turned out the lights.' }[k]);
  }
  /* ---------- the picture on a card in the store ---------- */
  const FRAME = { fiesta: [560, 30, 460], fest: [440, 430, 360], carnival: [640, 560, 480], cheese: [540, 212, 270], press: [2, 690, 250], crow: [1360, 735, 250], train: [640, 340, 330], boat: [930, 680, 340], beast: [520, 450, 210], crop: [470, 395, 300], player: [960, 625, 170], sorcerer: [1170, 718, 290] };
  function card(x, k, s) {
    const m0 = lit; if (k === 'fiesta') for (const [i, u, v, z] of [[2, 905, 150, .5], [3, 610, 210, .7], [0, 760, 262, 1.15], [1, 940, 292, .85]]) put(x, 'balloon', i, u, v, z, 'fiesta', 'fiesta'); else if (k === 'fest') box(x, 'stage', 3); else if (k === 'carnival') { x.fillStyle = 'rgba(6,12,38,.62)'; x.fillRect(0, 0, 1920, 1080); const at = CART.at[14], p = px(at), w = { at, p, jog: 0 }; put(x, 'cart', 14, p[0], p[1], 1, 'carnival'); x.fillStyle = 'rgba(6,12,38,.22)'; bulbs(x, w, 0, g.tintOf('carnival')); }
    else if (k === 'cheese') { for (const [i, q] of [[1, .12], [5, .2], [0, .29], [2, .37], [3, .46]]) { const p = down(q), [u, v, z] = px([p[0] + (i - 2.5) * 1.6, p[1], p[2]]); put(x, 'roller', i * 8 + (i * 3 + 1) % 8, u, v - 4, 1.3 * z / F.roller.scale[0], 'cheese'); } const [u, v, z] = px(down(.6)); put(x, 'cheese', 0, u, v, 2.3 * z / F.cheese.scale[0], 'cheese'); }
    else if (k === 'train') { put(x, 'track', 0, ...px(F.track.at[0]).slice(0, 2), 1); const at = -2.5; [1, 2].forEach(i => { const p = px([at - 3.4 - i * GAP, 70, 1.62]); put(x, 'coach', 3, p[0], p[1], 1, 'train', 'train'); }); const p = px([at, 70, 1.62]); put(x, 'loco', 16, p[0], p[1], 1, 'train', 'train'); const [u, v] = px([at + 4.2, 70, 5.6]); for (let i = 0; i < 6; i++) { const r = 5 + i * 3; x.globalAlpha = .8 - i * .11; x.drawImage(STEAM, u - i * 13 - r, v - i * 6 - r, r * 2, r * 2); } x.globalAlpha = 1; }
    else if (k === 'beast') { const [u, v] = prowl(.55); shade(x, u, v, 40, 5); put(x, 'beast', 2, u, v + 3, 1); } else if (k === 'boat') { box(x, 'boat', 0, 'boat'); const n = F.boat.name; if (s.boatName) x.drawImage(sign(s.boatName), n[0][0], n[0][1], n[1][0] - n[0][0], n[2][1] - n[0][1]); }
    else if (k === 'crop') { const id = cropBird(), G = x.createLinearGradient(0, 460, 0, 560); G.addColorStop(0, 'rgba(170,255,220,.7)'); G.addColorStop(1, 'rgba(170,255,220,.16)'); x.fillStyle = G; x.beginPath(); x.moveTo(602, 456); x.lineTo(638, 456); x.lineTo(674, 556); x.ellipse(620, 556, 54, 14, 0, 0, Math.PI); x.closePath(); x.fill(); if (art[id]) paint(x, id, 620, 541, BIRDS[id].at[2] * .75, 1, { ...REST, air: true, dry: true, tilt: 9, flap: .6 }); put(x, 'ufo', 0, 620, 452, 1.25); } else if (k === 'sorcerer') { const w = { ...stepAt(1, 0) }; put(x, 'sorcerer', 137, w.x, w.y, w.h, 'sorcerer', 'sorcerer'); box(x, 'cauldron'); } else box(x, k, k === 'crow' ? s.dress | 0 : 0, k === 'crow' ? COAT(s) : k === 'player' ? k : '');
  }
  const cardReady = (k, s) => Promise.all([ready(k), k === 'crop' ? need(cropBird()) : 0]);
  const cropBird = () => g.owned().find(i => art[i]) || g.owned()[0] || 'robin';
  const middle = k => FRAME[k][0] + FRAME[k][2] / 2;
  return { EVENTS, KEPT, FRAME, DRESS, ready, tick: tickTime, far, layers, live, reset, away, hits, dark, busy, pose, nest, low, start, runners, aboard, records, card, cardReady, middle, spell, spellOf, lodger: () => lodger?.id,
    test: { spare: () => { const L = spare(); return L[Math.floor(Math.random() * L.length)]; }, get run() { return run; }, set run(r) { run = r; }, get mud() { return mud; }, get pint() { return pint; }, get im() { return im; }, WILD, SHIP, TRAIN, FLEET, px, cartAt, spotted, pace, get clock() { return clock; }, get rite() { return rite; }, where: () => where(rite ? rite.t : 0), route, sacrifice, get S() { return S(); }, ship: ms => { for (; ms > 0; ms -= 100) { dt = Math.min(100, ms); clock += dt; pilot(); } }, aboard, hurry: ms => { for (; ms > 0 && rite; ms -= 100) { dt = Math.min(100, ms); conjure(); } }, price: k => g.price(k), nest, lodger: () => lodger?.id, pose: () => !pint ? -1 : pint.t < 900 ? 9 : pint.t < 2300 ? 10 : pint.t < 3300 ? 9 : pint.t < 5000 ? 10 : 11, skip: ms => { if (run) run.t += ms; }, soon: k => { ({ beast: WILD, ufo: SHIP, train: TRAIN })[k].next = 1; } } }; // only for art/test.html
};
