/* Somerset days out and what goes with them: the balloon fiesta, the festival, the carnival and the cheese rolling, which are paid for each time, and the
   cider press, scarecrow, steam train, narrowboat, Beast of Exmoor, crop circle and record player, which stay. game.js calls Days() with what it needs from the game.
   The pictures come from art3d/fair.py by way of art/fair.py. FAIR in data.js says where each one is in scenes/fair.webp, and holds the camera, so that places in metres can be turned into places in the picture.
   A day out is kept in "run" with its own clock, which stops while the landscape is covered. In S.shop: press, train, boat, beast, player: true; crow: true and dress: 0 to 3; boatName; crop: the bird in the circle;
   discs: { jazz: true } for the records; fiesta and carnival: how many there have been. S.race = { pick, win } is a race that hasn't been settled yet. */
const Days = g => {
  const { $, still, S, view, visiting, cel, art, need, paint, flight, change, save, say, near, unpack, load, sheet, cap, REST, BIRDS, Sound, gloom, free } = g;
  const F = FAIR, seeds = g.seedsText, rnd = (a, b) => a + Math.random() * (b - a), clamp = v => Math.min(1, Math.max(0, v)), ease = v => { v = clamp(v); return v * v * (3 - 2 * v); }, shop = () => view().shop || {};
  const EVENTS = ['fiesta', 'fest', 'carnival', 'cheese'], KEPT = ['press', 'crow', 'train', 'boat', 'beast', 'crop', 'player'], BET = 900, SPOT = 100, DISC = 200;
  const RUNNERS = [['Barry', 'red'], ['Maureen', 'blue'], ['Big Dave', 'yellow'], ['Priya', 'green'], ['Gwen', 'white'], ['Colin', 'pink']], DRESS = ['Farmer', 'Pirate', 'Wizard', 'Best man'];
  /* ---------- pictures ---------- */
  const NEEDS = { fiesta: ['fiesta'], fest: ['stage', 'mud'], carnival: ['carnival'], cheese: ['cheese'], press: ['press'], crow: ['crow'], train: ['train', 'track'], boat: ['boat'], beast: ['beast'], crop: ['ufo'], player: ['player'] };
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
  const LONG = { fiesta: 72000, fest: 54000, carnival: 57000, cheese: 15500, night: 8000 }, MUSIC = { fest: 'fest', carnival: 'carnival' };
  const dark = () => !!run && !visiting() && (run.k === 'carnival' ? run.t < LONG.carnival - 3000 : run.k === 'night' && run.t < 5200);
  const busy = () => !!run;
  function begin(k, more = {}) { Sound.lift(); run = { k, t: 0, ...more }; if (MUSIC[k]) Sound.mood(MUSIC[k]); g.weather(); g.wake(); }
  function finish() { const r = run; run = null; if (MUSIC[r.k] && Sound.playing !== 'year') Sound.mood('soft'); if (r.k === 'cheese') settle(); g.weather(); if (!visiting() && free()) { const s = { fiesta: '<b>That was the balloon fiesta.</b> They’ve all come down in a field near Wells.', carnival: '<b>The carnival has gone home.</b> Somebody still has to sweep up.' }[r.k]; if (s) say(s); } g.wake(); }
  function settle() { // pays a race. Also called when the game was closed in the middle of one
    const s = S(), r = s.race; if (!r) return; delete s.race; const won = r.pick === r.win, [name] = RUNNERS[r.win] || RUNNERS[0]; Sound.noise(won ? 'cheer' : 'groan'); won ? change(BET, $('chip')) : save(); say(won ? `<b>${name} wins, and so do you: ${seeds(BET)}!</b> Nobody has ever caught the cheese.` : `<b>${name} got down first.</b> ${RUNNERS[r.pick]?.[0] || 'Your runner'} is fine, and says the hill moved.`);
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
    if (t > 34000 && !still.matches) { const a = clamp((t - 34000) / 3000) * clamp((LONG.fest - t) / 4000); c.save(); c.strokeStyle = 'rgba(214,226,236,.5)'; c.lineWidth = 1.3; c.globalAlpha = a; c.beginPath(); for (const [x, y, v] of WET) { const Y = (y * 1080 + s * 1150 * v) % 1080, X = (x * 1980 - Y * .12 + 1980) % 1980; c.moveTo(X, Y); c.lineTo(X - 3.4 * v, Y + 27 * v); } c.stroke(); c.restore(); if (!run.wet) { run.wet = true; if (free()) say('<b>Here comes the rain.</b> It isn’t Glastonbury without mud.'); } }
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
  /* the crop circle: the bird's own outline, pressed into the long grass of the meadow, with rings round it as they look from here */
  const RING = [612, 556, 138, 41]; let circle = { id: '', cv: null, want: '' };
  function stamp(id) { // drawn at four times its size
    const Z = 4, [, , rx, ry] = RING, W = rx * 2 * Z, H = ry * 2 * Z, mk = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c.getContext('2d'); }, x = mk(), b = document.createElement('canvas').getContext('2d'); b.canvas.width = 900; b.canvas.height = 700; paint(b, id, 450, 560, 1.1, 0, { ...REST, air: true, dry: true });
    const d = b.getImageData(0, 0, 900, 700).data; let l = 900, r = 0, t = 700, o = 0; for (let j = 0; j < 700; j += 2) for (let i = 0; i < 900; i += 2) if (d[(j * 900 + i) * 4 + 3] > 90) { l = Math.min(l, i); r = Math.max(r, i); t = Math.min(t, j); o = Math.max(o, j); } if (r <= l) return null; b.globalCompositeOperation = 'source-in'; b.fillStyle = '#000'; b.fillRect(0, 0, 900, 700);
    const ringed = (cx, cy, a, w) => { x.lineWidth = w; x.beginPath(); x.ellipse(cx, cy, a, a * ry / rx, 0, 0, 7); x.stroke(); }, disc = (cx, cy, a) => { x.beginPath(); x.ellipse(cx, cy, a, a * ry / rx, 0, 0, 7); x.fill(); }; x.strokeStyle = x.fillStyle = '#000'; ringed(W / 2, H / 2, W * .478, 15); ringed(W / 2, H / 2, W * .432, 5);
    const k = Math.min(H * .74 / (o - t), W * .56 / (r - l)), w = (r - l) * k * 1.12, h = (o - t) * k; x.drawImage(b.canvas, l, t, r - l, o - t, (W - w) / 2, (H - h) / 2, w, h); for (const s of [-1, 1]) { disc(W / 2 + s * W * .345, H / 2, 34); disc(W / 2 + s * W * .275, H * .24, 15); disc(W / 2 + s * W * .275, H * .76, 15); }
    const y = mk(), cut = x.canvas; y.drawImage(cut, 0, -7); y.globalCompositeOperation = 'source-in'; y.fillStyle = 'rgba(30,44,12,.8)'; y.fillRect(0, 0, W, H); const f = mk(); f.drawImage(cut, 0, 0); f.globalCompositeOperation = 'source-in'; f.fillStyle = '#c9c878'; f.fillRect(0, 0, W, H); f.globalCompositeOperation = 'source-atop'; for (let i = 0; i < 900; i++) { f.strokeStyle = i % 2 ? 'rgba(240,236,170,.35)' : 'rgba(112,116,48,.35)'; f.lineWidth = 2; const u = Math.random() * W, v = Math.random() * H; f.beginPath(); f.moveTo(u, v); f.lineTo(u + 34, v + 3 * Math.sin(u / 40)); f.stroke(); } y.globalCompositeOperation = 'source-over'; y.drawImage(f.canvas, 0, 0); return y.canvas;
  }
  function crop(c, id, cv) { if (!cv && circle.id !== id) { if (circle.want === id) return; circle.want = id; need(id).then(() => { circle = { id, cv: stamp(id), want: '' }; g.wake(); }).catch(() => { circle.want = ''; }); return; } const I = cv || circle.cv, [x, y, rx, ry] = RING; if (I) behind(c, 57, x - rx, y - ry, rx * 2, ry * 2, q => { q.globalAlpha = .82; q.drawImage(I, x - rx, y - ry, rx * 2, ry * 2); }); }
  const SHIP = { next: 0, t: null }, HOVER = 15000;
  function saucer(c, t) { // comes down, looks at its work and goes
    const s = t / 1000, a = ease(t / 3000), b = ease((t - HOVER + 2200) / 2200), x = 1500 + (RING[0] - 1500) * a + 40 * Math.sin(s * .9) * a * (1 - b) - 900 * b * b, y = -60 + (RING[1] - 150 + 60) * a + 6 * Math.sin(s * 1.7) - 520 * b * b, on = ease((t - 3200) / 700) * (1 - ease((t - HOVER + 3000) / 700));
    if (on > 0) { const G = light.createLinearGradient(0, y, 0, RING[1]); G.addColorStop(0, `rgba(170,255,220,${.55 * on})`); G.addColorStop(1, `rgba(170,255,220,${.12 * on})`); light.fillStyle = G; light.beginPath(); light.moveTo(x - 16, y + 6); light.lineTo(x + 16, y + 6); light.lineTo(RING[0] + 118, RING[1]); light.ellipse(RING[0], RING[1], 118, 33, 0, 0, Math.PI); light.closePath(); light.fill(); glowing = true; }
    behind(c, 70, x - 84, y - 54, 168, 74, q => { q.translate(x, y); q.rotate(.10 * Math.sin(s * 1.3) - .3 * b); put(q, 'ufo', 0, 0, 0, 1); });
  }
  function visitors(c) { if (still.matches) return; if (SHIP.t === null) { SHIP.next ||= clock + rnd(60000, 120000); if (clock < SHIP.next || run || WILD.t !== null) return; SHIP.t = 0; Sound.noise('ufo'); } SHIP.t += dt; if (SHIP.t > HOVER) { SHIP.t = null; SHIP.next = clock + rnd(240000, 480000); return; } saucer(c, SHIP.t); }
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
  /* Birds that live where the scarecrow, the barrels or the boat now stand sit on top of them instead. Others fly over to try the scarecrow's arm. */
  const COAT = s => 'crow' + (s.dress || '');
  const HAT = [789, 772, 748, 773], PERCH = { oystercatcher: ['crow', 1480, 789, 901], beardedtit: ['crow', 1441, 822, 901], spottedredshank: ['crow', 1516, 823, 901], waxwing: ['press', 58, 760, 833], woodwarbler: ['press', 150, 740, 833], bewicksswan: ['boat', 1108, 771, 808] };
  function nest(id) { const w = BIRDS[id].at, p = PERCH[id], s = shop(); return p && s[p[0]] ? [p[1], id === 'oystercatcher' ? HAT[s.dress | 0] : p[2], w[2], w[3]] : w; }
  const low = id => { const p = PERCH[id]; return p && shop()[p[0]] ? p[3] : BIRDS[id].at[1]; };
  let lodger = null, nextLodger = 0; const ARM = [1424, 824], HOP = 1500, SIT = 9000;
  function lodge(birds) { if (lodger && (lodger.t > HOP * 2 + SIT || !birds.includes(lodger.id))) { lodger = null; nextLodger = clock + rnd(12000, 26000); } if (lodger) { lodger.t += dt; return; } if (still.matches || !shop().crow) return; nextLodger ||= clock + 3500; if (clock < nextLodger) return; const L = birds.filter(i => !PERCH[i] && g.idle(i)); if (L.length) lodger = { id: L[Math.floor(Math.random() * L.length)], t: 0 }; }
  function drawLodger(c, now) { if (!lodger || !art[lodger.id]) return; const { id, t } = lodger; if (t < HOP) flight(c, id, ease(t / HOP), true, now, ARM, .10); else if (t < HOP + SIT) { const k = (t - HOP) % 2300 / 2300; paint(c, id, ...ARM, .10, 0, { ...REST, head: k < .3 ? 9 * Math.sin(k / .3 * Math.PI) : 0, air: true, dry: true }); } else flight(c, id, 1 - ease((t - HOP - SIT) / HOP), false, now, ARM, .10); }
  /* ---------- drawing: game.js calls these from drawWorld() ---------- */
  function tickTime(now) { // once for every picture of the landscape
    dt = Math.min(120, Math.max(0, now - last)); last = now; clock += dt; if (lit) { light.clearRect(0, 0, 1920, 1080); lit = false; } glowing = false; const v = visiting(); if (run && !v) { run.t += dt; if (run.t > (still.matches ? Math.min(20000, LONG[run.k]) : LONG[run.k])) finish(); } if (mud && run?.k !== 'fest') mud.t += dt; if (mud && mud.t > 55000) mud = null; if (!run && !v && S().race && free()) settle();
    const want = !v && run && MUSIC[run.k] || 'soft'; if (Sound.playing !== want && Sound.playing !== 'year') Sound.mood(want);
  }
  function far(c, now) { // everything behind the birds
    const s = shop(), m = gloom(), r = visiting() ? null : run; if (r?.k === 'fiesta') fiesta(c, r.t, m); if (s.train) train(c); if (r?.k === 'cheese') cheese(c, r.t); if (s.crop && s.crop !== true) crop(c, r?.k === 'night' && r.t < 3600 ? r.was : s.crop); if (mud && !visiting()) behind(c, 58, 420, 520, 390, 110, q => { q.globalAlpha = .92 * mud.a * clamp((55000 - mud.t) / 9000); put(q, 'mud', 0, ...px(F.mud.at[0]).slice(0, 2)); }); if (r?.k === 'fest') fest(c, r.t, m); if (s.beast) beast(c, m); else if (WILD.t !== null) { WILD.t = null; $('beastHit')?.remove(); }
    if (r?.k === 'night' && !still.matches) saucer(c, r.t * HOVER / LONG.night); else if (s.crop) visitors(c); if (glowing) lit = true;
  }
  const layers = (c, now, birds) => { const s = shop(), m = gloom(), r = visiting() ? null : run; lodge(birds); return [...(s.player ? [[748, () => player(c)]] : []), ...(r?.k === 'carnival' ? [[778, () => { carnival(c, r.t); lit = true; }]] : []), ...(s.boat ? [[806, () => boat(c, m)]] : []), ...(s.press ? [[832, () => box(c, 'press')]] : []), ...(s.crow ? [[900, () => { box(c, 'crow', s.dress | 0, COAT(s)); drawLodger(c, now); }]] : [])]; };
  const live = () => { const s = shop(); return !!(run || mud || pint || KEPT.some(k => s[k])); };
  function reset() { if (run && MUSIC[run.k]) Sound.mood('soft'); run = mud = pint = lodger = null; WILD.t = SHIP.t = TRAIN.x = null; WILD.next = SHIP.next = TRAIN.next = nextLodger = 0; $('beastHit')?.remove(); Sound.lift(); if (lit) light.clearRect(0, 0, 1920, 1080); lit = false; }
  function away() { pint = lodger = null; WILD.t = SHIP.t = TRAIN.x = null; WILD.next = SHIP.next = TRAIN.next = nextLodger = 0; TRAIN.puffs = []; BOAT.puffs = []; $('beastHit')?.remove(); Sound.lift(); } // to or from a visit
  /* ---------- buttons over the landscape ---------- */
  const hot = (id, label, title, x, y, w, h, f) => { const b = document.createElement('button'); b.id = id; b.className = 'person'; b.setAttribute('aria-label', label); b.title = title; b.style.cssText = `left:${x / 19.2}%;top:${y / 10.8}%;width:max(44px,${w / 19.2}%);height:max(44px,${h / 10.8}%)`; b.onclick = f; return b; };
  function hits() { const s = shop(), b = $('beastHit'); if (visiting()) return []; return [...(s.press ? [hot('pressHit', 'Cider press: pour a pint', 'Pour a pint', 118, 835, 190, 95, pour)] : []), ...(s.player ? [hot('playerHit', 'Record player: choose a record', 'Choose a record', 1041, 750, 70, 105, records)] : []), ...(b ? [b] : [])]; }
  /* ---------- the sheets: a runner, a bird, a record ---------- */
  const btn = (html, f, off, cls = '') => { const b = document.createElement('button'); b.innerHTML = html; b.onclick = f; b.disabled = !!off; b.className = cls; return b; };
  function runners() {
    const can = S().seeds >= g.price('cheese'); $('daysTitle').textContent = 'Cheese rolling'; $('daysText').textContent = `Pick who gets down the hill first. It costs ${seeds(g.price('cheese'))}, and the right runner wins you ${seeds(BET)}. ${can ? `You have ${seeds(S().seeds)}.` : `You have ${seeds(S().seeds)}, so you need ${g.price('cheese') - S().seeds} more.`}`;
    $('daysList').className = 'pickRunner'; $('daysList').replaceChildren(...RUNNERS.map(([n, col], i) => { const b = btn(`<canvas width="150" height="170" aria-hidden="true"></canvas><b>${n}</b><small>in ${col}</small>`, () => race(i), !can || run); ready('cheese').then(() => { const x = b.firstChild.getContext('2d'), z = 3.8; x.imageSmoothingQuality = 'high'; put(x, 'roller', i * 8, 75, 152, z, 'cheese'); }).catch(() => {}); return b; })); sheet('days');
  }
  async function race(i) { if (run || visiting() || S().over || S().seeds < g.price('cheese')) return; const win = Math.floor(Math.random() * 6); S().race = { pick: i, win }; S().shop = { ...S().shop, cheese: (S().shop?.cheese | 0) + 1 }; sheet('', false); g.look('cheese'); begin('cheese', { race: S().race }); change(-g.price('cheese'), $('chip')); ready('cheese').catch(() => {}); say(`<b>They’re off!</b> ${RUNNERS[i][0]} is the one with the arrow. The cheese is winning.`); }
  function cropCard() { // choose the bird, then it comes overnight
    const s = shop(), has = s.crop, cost = has ? 0 : g.price('crop'), can = S().seeds >= cost, L = g.owned(); $('daysTitle').textContent = 'Crop circle'; $('daysText').textContent = !L.length ? 'No birds live in your landscape yet. Buy one, then it can have its own crop circle.' : `Choose your favourite bird. ${has ? 'A new circle is free, and' : `It costs ${seeds(cost)}, and`} it comes overnight. ${can ? '' : `You have ${seeds(S().seeds)}, so you need ${cost - S().seeds} more.`}`;
    $('daysList').className = 'pickBird'; $('daysList').replaceChildren(...L.map(id => { const b = btn(`<canvas width="312" height="264" aria-hidden="true"></canvas><b>${cap(BIRDS[id].name)}</b><small>${id === has ? 'In the grass now' : has ? 'Free' : seeds(cost)}</small>`, () => pressed(id), !can || id === has || run, id === has ? 'on' : ''); b.dataset.id = id; need(id).then(() => g.portrait(b.firstChild.getContext('2d'), id)).catch(() => {}); return b; })); sheet('days');
  }
  function pressed(id) { const s = S(), old = s.shop?.crop || '', cost = old ? 0 : g.price('crop'); if (run || visiting() || s.over || s.seeds < cost || id === old || !g.owned().includes(id)) return; s.shop = { ...s.shop, crop: id }; sheet('', false); g.look('crop'); ready('crop').catch(() => {}); cost ? change(-cost, $('chip')) : save(); if (still.matches) say(`<b>A crop circle has appeared.</b> It looks a lot like a ${BIRDS[id].name}.`); else { begin('night', { was: old }); Sound.noise('ufo'); say('<b>There are strange lights over the meadow.</b>'); setTimeout(() => { if (shop().crop === id && free()) say(`<b>A crop circle has appeared.</b> It looks a lot like a ${BIRDS[id].name}.`); }, 6500); } g.hud(); }
  function records() {
    const s = shop(), own = s.discs || {}, now = Sound.deck?.id; $('daysTitle').textContent = 'Record player'; $('daysText').textContent = `Every record is one minute long. New ones cost ${seeds(DISC)} each, and you have ${seeds(S().seeds)}.`; $('daysList').className = 'pickDisc';
    $('daysList').replaceChildren(...Object.entries(RECORDS.all).map(([k, r]) => { const d = document.createElement('div'); d.className = 'disc' + (now === k ? ' on' : ''); d.dataset.k = k; d.innerHTML = `<i class="lp ${k}" aria-hidden="true"></i><p><b>${r.name}</b><small>${r.style}</small></p>`; const b = own[k] ? btn(now === k ? 'Stop' : 'Play', () => now === k ? (Sound.lift(), records()) : spin(k), false, 'go') : btn(`Buy for ${DISC}`, () => buyDisc(k), s.seeds < DISC || S().seeds < DISC, 'go'); b.setAttribute('aria-label', `${b.textContent}: ${r.name}, ${r.style}`); d.append(b); return d; })); sheet('days');
  }
  function buyDisc(k) { const s = S(); if (!RECORDS.all[k] || s.shop?.discs?.[k] || !s.shop?.player || s.seeds < DISC || visiting() || s.over) return; s.shop = { ...s.shop, discs: { ...s.shop.discs, [k]: true } }; change(-DISC, $('chip')); records(); $('daysList').querySelector(`[data-k=${k}] button`)?.focus(); }
  function spin(k) { if (visiting() || !S().shop?.discs?.[k]) return; if (run && MUSIC[run.k]) return say('<b>The band is playing.</b> Wait until they’ve finished.'); const r = RECORDS.all[k]; sheet('', false); if (Sound.record(k, () => { g.wake(); if (free() && !visiting()) say('<b>The record has finished.</b> Press the record player for another.'); })) say(`<b>Now playing: ${r.name}.</b> Press the record player to change it or stop it.`); g.wake(); }
  /* ---------- buying: game.js calls this for everything in here that isn't chosen in a sheet ---------- */
  function start(k) {
    if (run || visiting() || S().over || S().seeds < g.price(k)) return; const s = S(); s.shop = { ...s.shop, [k]: (s.shop?.[k] | 0) + 1 }; sheet('', false); g.look(k); ready(k).catch(() => {}); if (k === 'fest') mud = null; begin(k); change(-g.price(k), $('chip'));
    say({ fiesta: '<b>The balloons are up!</b> A dozen of them are drifting over from the left.', fest: '<b>The gates are open.</b> The headliner is on now.', carnival: '<b>Here comes the carnival.</b> Somebody has turned out the lights.' }[k]);
  }
  /* ---------- the picture on a card in the store ---------- */
  const FRAME = { fiesta: [560, 30, 460], fest: [440, 430, 360], carnival: [640, 560, 480], cheese: [540, 212, 270], press: [2, 690, 250], crow: [1360, 735, 250], train: [640, 340, 330], boat: [930, 680, 340], beast: [520, 450, 210], crop: [460, 420, 310], player: [960, 625, 170] };
  function card(x, k, s) {
    const m0 = lit; if (k === 'fiesta') for (const [i, u, v, z] of [[2, 905, 150, .5], [3, 610, 210, .7], [0, 760, 262, 1.15], [1, 940, 292, .85]]) put(x, 'balloon', i, u, v, z, 'fiesta', 'fiesta'); else if (k === 'fest') box(x, 'stage', 3); else if (k === 'carnival') { x.fillStyle = 'rgba(6,12,38,.62)'; x.fillRect(0, 0, 1920, 1080); const at = CART.at[14], p = px(at), w = { at, p, jog: 0 }; put(x, 'cart', 14, p[0], p[1], 1, 'carnival'); x.fillStyle = 'rgba(6,12,38,.22)'; bulbs(x, w, 0, g.tintOf('carnival')); }
    else if (k === 'cheese') { for (const [i, q] of [[1, .12], [5, .2], [0, .29], [2, .37], [3, .46]]) { const p = down(q), [u, v, z] = px([p[0] + (i - 2.5) * 1.6, p[1], p[2]]); put(x, 'roller', i * 8 + (i * 3 + 1) % 8, u, v - 4, 1.3 * z / F.roller.scale[0], 'cheese'); } const [u, v, z] = px(down(.6)); put(x, 'cheese', 0, u, v, 2.3 * z / F.cheese.scale[0], 'cheese'); }
    else if (k === 'train') { put(x, 'track', 0, ...px(F.track.at[0]).slice(0, 2), 1); const at = -2.5; [1, 2].forEach(i => { const p = px([at - 3.4 - i * GAP, 70, 1.62]); put(x, 'coach', 3, p[0], p[1], 1, 'train', 'train'); }); const p = px([at, 70, 1.62]); put(x, 'loco', 16, p[0], p[1], 1, 'train', 'train'); const [u, v] = px([at + 4.2, 70, 5.6]); for (let i = 0; i < 6; i++) { const r = 5 + i * 3; x.globalAlpha = .8 - i * .11; x.drawImage(STEAM, u - i * 13 - r, v - i * 6 - r, r * 2, r * 2); } x.globalAlpha = 1; }
    else if (k === 'beast') { const [u, v] = prowl(.55); shade(x, u, v, 40, 5); put(x, 'beast', 2, u, v + 3, 1); } else if (k === 'boat') { box(x, 'boat', 0, 'boat'); const n = F.boat.name; if (s.boatName) x.drawImage(sign(s.boatName), n[0][0], n[0][1], n[1][0] - n[0][0], n[2][1] - n[0][1]); }
    else if (k === 'crop') { const id = s.crop || g.owned()[0] || 'robin', cv = circle.id === id ? circle.cv : stamp(id), [u, v, a, b] = RING; if (cv) { x.globalAlpha = .82; x.drawImage(cv, u - a, v - b, a * 2, b * 2); x.globalAlpha = 1; } put(x, 'ufo', 0, u + 12, v - 82, .9); } else box(x, k, k === 'crow' ? s.dress | 0 : 0, k === 'crow' ? COAT(s) : k === 'player' ? k : '');
  }
  const cardReady = (k, s) => Promise.all([ready(k), k === 'crop' ? need(s.crop || g.owned()[0] || 'robin') : 0]);
  const middle = k => FRAME[k][0] + FRAME[k][2] / 2;
  return { EVENTS, KEPT, FRAME, DRESS, ready, tick: tickTime, far, layers, live, reset, away, hits, dark, busy, pose, nest, low, start, runners, cropCard, records, card, cardReady, middle, lodger: () => lodger?.id,
    test: { get run() { return run; }, set run(r) { run = r; }, get mud() { return mud; }, get pint() { return pint; }, get im() { return im; }, get circle() { return circle; }, WILD, SHIP, TRAIN, FLEET, RING, px, cartAt, spotted, pace, get clock() { return clock; }, price: k => g.price(k), nest, lodger: () => lodger?.id, pose: () => !pint ? -1 : pint.t < 900 ? 9 : pint.t < 2300 ? 10 : pint.t < 3300 ? 9 : pint.t < 5000 ? 10 : 11, skip: ms => { if (run) run.t += ms; }, soon: k => { ({ beast: WILD, ufo: SHIP, train: TRAIN })[k].next = 1; } } }; // only for art/test.html
};
