/* A big year: one run through all four seasons in another part of Britain, naming every bird of a tier as it lands.
   game.js calls BigYear(tools) once and start(tier) when the button is pressed. The pictures come from art3d/wales.py and art/year.py. */
const PLACES = { // for each tier: its pictures, and where each bird lands (x, y, size, 1 = faces right) in a 1920 x 1080 picture
  1: { name: 'Wales', file: 'wales', nose: [775, 613], chimney: [790, 452], at: {
    bluetit: [150, 560, .2, 1], greattit: [48, 640, .2, 1], chaffinch: [120, 715, .2, 0], blackcap: [232, 640, .19, 0], greenfinch: [335, 470, .15, 1], brambling: [440, 445, .15, 0],
    coaltit: [107, 183, .15, 1], siskin: [182, 206, .15, 0], goldcrest: [262, 238, .14, 1], chiffchaff: [388, 372, .15, 1], willowwarbler: [500, 384, .15, 0], woodpigeon: [566, 402, .17, 1],
    longtailedtit: [1058, 522, .17, 0], whitethroat: [1176, 536, .17, 1], wren: [330, 622, .17, 1], swallow: [1086, 474, .15, 0], songthrush: [1330, 930, .2, 1], sparrow: [575, 598, .16, 1],
    robin: [700, 652, .18, 0], blackbird: [1112, 604, .17, 1], housemartin: [612, 490, .15, 0], feralpigeon: [672, 490, .16, 1], collareddove: [738, 490, .16, 0], gull: [791, 455, .19, 1],
    dunnock: [292, 850, .2, 1], woodcock: [420, 800, .2, 0], pheasant: [250, 965, .23, 0], meadowpipit: [470, 915, .2, 1], snipe: [640, 850, .2, 0], skylark: [890, 905, .2, 1], goldfinch: [1130, 900, .2, 0],
    wagtail: [690, 748, .2, 0], magpie: [1172, 790, .2, 1], starling: [1476, 852, .19, 0], jackdaw: [1063, 181, .14, 0], carrioncrow: [902, 400, .16, 1], rook: [990, 440, .16, 1], fieldfare: [600, 368, .14, 1],
    linnet: [1548, 892, .19, 0], yellowhammer: [1716, 905, .19, 1], blackheadedgull: [1512, 778, .2, 0], commongull: [1672, 862, .21, 1], fulmar: [1446, 494, .18, 0], guillemot: [1402, 614, .17, 1], puffin: [1392, 334, .17, 1] }, life: {foot:[[1502,497],[1602,494],[1653,496],[1578,339],[1741,338]],rods:[[[1508.8,450.4,1621.9,414.2],[1508.8,450.4,1613.3,365.9],[1508.6,448.8,1597.7,323.3],[1508.4,446.4,1576.9,290.7],[1508.1,444.1,1553.1,270.8],[1507.9,441.7,1528.3,264],[1507.7,439.3,1504.3,269.6],[1507.4,437,1482.6,285.9],[1507.2,434.6,1464.4,310.9],[1507.2,434.6,1450.5,344.8]],[[1605.9,464.6,1685,431],[1605.9,464.6,1680.7,383.2],[1605.8,463,1671.8,340.9],[1605.8,460.7,1659.2,308.3],[1605.7,458.3,1644.4,288.2],[1605.6,456,1628.5,281],[1605.5,453.6,1612.9,286],[1605.4,451.3,1598.5,301.6],[1605.3,449,1586,326],[1605.3,449,1576.2,359.2]],[[1662.2,453,1788.2,420.7],[1662.2,453,1778.4,377.3],[1662,451.6,1760.8,338.9],[1661.7,449.5,1737.2,309.2],[1661.4,447.3,1709.9,290.7],[1661.2,445.2,1681.4,284],[1660.9,443,1653.6,288.5],[1660.6,440.9,1628.4,302.9],[1660.3,438.7,1607,325.4],[1660.3,438.7,1590.7,356.2]],[[1583.1,299.1,1665.9,255.6],[1583.1,299.1,1660.3,218.5],[1583,297.9,1649.7,186.7],[1582.9,296,1635.2,163.3],[1582.7,294.1,1618.3,150.2],[1582.6,292.2,1600.4,147.6],[1582.4,290.4,1582.7,154.9],[1582.3,288.5,1566.5,170.8],[1582.1,286.6,1552.6,193.6],[1582.1,286.6,1541.9,223.2]],[[1744.6,313.1,1814,271.1],[1744.6,313.1,1810.6,234],[1744.6,311.9,1803,202],[1744.5,310,1792.2,178.3],[1744.4,308.1,1779.2,164.9],[1744.4,306.3,1765.1,161.9],[1744.3,304.4,1751,168.8],[1744.2,302.5,1737.7,184.3],[1744.2,300.6,1726.1,206.8],[1744.2,300.6,1716.8,236.2]]],z:[-20,-20,1.5,24,[-15,-9,-3,2,9,16,13,13,10,15,15,15,27,24,24,26,23,12,10,7,17,24,26,23,-10,-5,-1,5,17,17,13,15,16,20,20,12,12,17,16,14,11,8,14,15,25,29,27,19,-2,-1,3,6,10,21,8,4,16,16,24,15,9,9,13,16,9,7,15,23,30,31,27,15,6,5,6,6,13,12,9,10,5,7,11,7,9,11,8,11,11,5,10,25,27,31,28,10,10,5,5,7,10,6,3,1,-9,-4,-2,2,9,12,9,9,12,13,4,18,24,31,26,4,17,10,6,8,7,1,-6,-11,-16,-10,-2,4,3,8,9,19,26,18,5,9,18,27,21,-4,17,12,7,5,4,1,-9,-14,-14,-9,-2,3,3,8,12,21,23,16,11,6,19,26,17,-9,10,12,6,1,7,5,4,-5,-11,-11,-5,2,14,16,16,13,6,10,14,14,21,26,10,-20,1,6,0,-2,5,4,7,3,-2,-2,4,6,11,14,12,4,-3,2,14,18,24,23,2,-30,-7,-5,-6,2,5,2,4,5,7,9,15,10,-1,3,1,-3,-2,3,13,18,24,20,-4,-37,-12,-10,-8,1,3,10,13,12,8,6,-7,-17,-15,-11,-12,-15,-9,0,7,15,24,16,-11,-46,-19,-14,-11,-9,0,11,17,8,-17,-60,-96,-111,-107,-99,-109,-117,-106,-66,-10,17,23,5,-26,-66,-18,-14,-12,-11,3,6,4,-38,-92,-124,-130,-130,-130,-130,-130,-130,-130,-122,-61,5,18,-6,-40,-81,-18,-20,-12,-8,3,7,-35,-101,-130,-130,-130,-130,-130,-130,-130,-130,-130,-130,-87,-13,11,-15,-51,-91,-26,-24,-12,-4,-1,-2,-72,-127,-130,-130,-130,-130,-130,-130,-130,-130,-130,-129,-90,-20,6,-22,-61,-99,-30,-24,-17,-6,-2,-5,-78,-129,-130,-130,-130,-130,-130,-130,-130,-130,-130,-127,-85,-18,5,-25,-64,-102,-29,-26,-18,-7,-4,2,-47,-111,-130,-130,-130,-130,-130,-130,-130,-130,-130,-124,-75,-9,-3,-36,-77,-110,-29,-30,-17,-8,-8,-4,-2,-49,-95,-121,-130,-130,-130,-130,-130,-130,-130,-111,-50,3,-16,-53,-92,-118,-26,-24,-14,-8,-9,-10,-5,-1,-19,-59,-105,-130,-130,-130,-130,-128,-109,-63,-7,5,-24,-64,-102,-120,-23,-21,-15,-9,-10,-16,-10,-13,-6,-3,-43,-98,-122,-118,-95,-64,-30,5,21,4,-28,-68,-105,-120,-24,-23,-15,-10,-9,-11,-14,-18,-14,-9,-2,-10,-27,-23,-7,3,15,26,23,1,-31,-72,-107,-122,-24,-24,-15,-8,-8,-11,-10,-14,-13,-9,-6,-6,-10,-8,-4,7,20,25,21,-2,-35,-76,-110,-124,-20,-23,-12,-3,-4,-6,-6,-7,-6,-6,-9,-2,3,0,-3,5,19,24,21,-3,-36,-77,-110,-125,-12,-14,-7,-3,6,6,1,-4,-9,-6,-4,2,9,4,-2,3,15,24,22,0,-32,-73,-108,-123,-6,-6,-4,0,14,22,6,-1,-3,-6,-5,1,8,5,-3,-1,9,20,21,2,-30,-70,-106,-122,5,7,6,6,14,16,11,3,0,-7,0,9,15,8,0,1,9,19,23,7,-23,-63,-101,-120]],floats:[[1667,655],[1723,652],[1796,626],[1662,612],[1862,607]]} }
};
const STORY = { // why the player is there, told once before each big year
  1: 'Your grandfather kept a bird list for fifty years, through gales, floods and two divorces. One line was never ticked: <b>“Wales. One whole year. Every last one.”</b> Last night his notebook fell open at that page, and out slid a red scale, still warm and as big as your hand. So you’ve quit your job, kissed the cat goodbye and caught the last train west. The mountains are waiting. Something in the lake is waiting too. You have one year, and nobody in your family has ever finished it.'
};
const EXCUSES = [ // why you gave up. The news in them is from 2026, so change them as it gets old
  'You went home for dry socks and saw GTA 6 sitting there. You’d waited thirteen years for it, so you said “just ten minutes”. That was in November. The socks are still wet.',
  'You told everyone you were doing fieldwork. You were in GTA 6, on a pier, trying to identify a pelican.',
  'The dragon bought GTA 6 as well. Now neither of you goes outside, and it keeps stealing your car.',
  'It was a choice between a fifth morning in a wet hedge and GTA 6. The hedge never stood a chance.',
  'You were going to post your bird list home. Then you saw that a first-class stamp costs £1.80, and you had to lie down.',
  'You looked up from your binoculars to watch England lead Argentina in the World Cup semi-final. You haven’t felt like looking at anything since.',
  'You waited at the station for HS2 to take you to the next bird. It’s expected to cost £102.7 billion, and it’s still the hardest thing to spot in Britain.',
  'You lost your phone signal behind a mountain for a few days. When it came back there was a new prime minister, and you needed a sit-down and a biscuit.',
  'After a 38-degree summer and a hosepipe ban, it finally rained in Wales. All of it. On you.',
  'David Attenborough turned 100 and had a wasp named after him. You had a sandwich taken off you by a gull, and called it a day.'
];
const BigYear = G => {
  const { $, BIRDS, PHOTOS, Sound, still, cap, letters, far, shuffle } = G, root = $('year'), land = $('yLand'), bc = $('yBirds').getContext('2d'), N = 8;
  const FLY = 5000, GAP = 2000, STAY = 20, LESS = 3, GRAVES = 5, HURRY = 5, OUT = 1700, RAISE = 300; // ms to fly in, ms between a landing and the next bird setting off, seconds to stay, seconds lost for a wrong name, graves that end it, red seconds, ms for a bird to leave, ms to raise the binoculars
  const MONTHS = ['March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December', 'January', 'February'], ease = k => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
  let Y = null, fit = { w: 0, h: 0 }, last = 0, bits = [], paintYear = null, place = null, spy = null, excuse = ''; // Y is the run: { tier, queue, n, at, birds, named, lost, wrong, clock, state }

  /* ---------- the seasons: eight pictures, melted into each other one patch at a time ---------- */
  const pics = {}, load = src => pics[src] ||= new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }).catch(e => { delete pics[src]; throw e; });
  const FRAG = `precision mediump float; varying vec2 v; uniform sampler2D a, b, m; uniform float f, t, k;
    void main() { vec3 o = texture2D(m, vec2(v.x, v.y * .5)).rgb; float wet = texture2D(m, vec2(v.x, .5 + v.y * .5)).r; // o: patch order, height, sky
      vec2 q = v + wet * vec2(sin(v.y * 330. + t * 1.3) + sin(v.y * 140. - t * .8 + v.x * 40.), 0.) * .00045;
      float when = k < .5 ? o.r : k < 1.5 ? 1. - o.g * .75 - o.r * .25 : 1. - (1. - o.g) * .75 - o.r * .25; // patches, high ground first, low ground first
      float s = mix(.62, 1., o.b), w = clamp((f - when * (1. - s)) / s, 0., 1.); w = mix(mix(w, w * w * (3. - 2. * w), .4), f, max(o.b, .45)); // partly at an even pace, so the year never seems to stop at a picture
      gl_FragColor = vec4(mix(texture2D(a, q).rgb, texture2D(b, q).rgb, w), 1.); }`;
  function painter(I, map) { // draws the landscape at any moment of the year, 0 to 1
    const gl = land.getContext('webgl', { alpha: false, preserveDrawingBuffer: false }); if (!gl) { const c = land.getContext('2d'); return p => { const x = p * N, i = Math.floor(x) % N; c.globalAlpha = 1; c.drawImage(I[i], 0, 0, land.width, land.height); c.globalAlpha = x % 1; c.drawImage(I[(i + 1) % N], 0, 0, land.width, land.height); }; }
    const pr = painter.pr ||= (() => { const p = gl.createProgram(), sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); gl.attachShader(p, x); }; sh(gl.VERTEX_SHADER, 'attribute vec2 p; varying vec2 v; void main() { v = vec2(p.x + 1., 1. - p.y) * .5; gl_Position = vec4(p, 0., 1.); }'); sh(gl.FRAGMENT_SHADER, FRAG); gl.linkProgram(p); gl.useProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'p'), 2, gl.FLOAT, false, 0, 0); return p; })();
    const tex = im => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); for (const [k, x] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, x); return t; };
    const T = I.map(tex), M = tex(map), u = n => gl.getUniformLocation(pr, n), U = { f: u('f'), t: u('t'), k: u('k') }; ['a', 'b', 'm'].forEach((n, i) => gl.uniform1i(u(n), i));
    return (p, now) => { const x = p * N, i = Math.floor(x + 1e-9) % N, on = (s, t) => { gl.activeTexture(gl.TEXTURE0 + s); gl.bindTexture(gl.TEXTURE_2D, t); }; gl.viewport(0, 0, land.width, land.height); on(0, T[i]); on(1, T[(i + 1) % N]); on(2, M);
      gl.uniform1f(U.f, Math.max(0, x - Math.floor(x + 1e-9))); gl.uniform1f(U.t, still.matches ? 0 : now / 1000 % 6283); gl.uniform1f(U.k, i === 4 || i === 5 ? 1 : i === 6 ? 2 : 0); gl.drawArrays(gl.TRIANGLES, 0, 3); }; // snow comes to the tops first and leaves the low ground first
  }

  /* ---------- a run ---------- */
  const phase = () => Y ? Math.min(1, (Y.n - (Y.coming ? 1 - Math.min(1, (Y.coming.t + GAP) / (FLY + GAP)) : 0)) / Y.total) : 0; // birds landed so far, counting the one in the air by how far it has come
  const here = () => Y.birds.filter(b => b.state === 'here'), open = () => Y.birds.filter(b => b.state === 'here' || b.state === 'in' && b.t >= 0);
  function card(html, ...btns) { $('yCard').hidden = false; $('yWords').innerHTML = html; $('yBtns').replaceChildren(...btns.map(([t, f], i) => { const b = document.createElement('button'); b.textContent = t; b.className = i ? 'plain' : 'go'; b.onclick = f; return b; })); $('yBtns').firstChild?.focus({ preventScroll: true }); }
  async function start(tier) {
    const P = place = PLACES[tier]; if (!P) return; root.hidden = false; root.dataset.on = 1; Y = null; bits = []; size(); $('yTags').replaceChildren(); hud(); $('yScope').hidden = true; Sound.mood('year');
    const total = G.inTier(tier).length, files = [...Array(N).keys()].map(i => `scenes/${P.file}-${i}.jpg`); card(`<h1>A big year in ${P.name}</h1><p>Getting the four seasons ready…</p>`, ['Back', leave]); let read = !STORY[tier];
    if (!read) await new Promise(go => card(`<h1>A big year in ${P.name}</h1><p class="yStory">${STORY[tier]}</p>`, ['Go to ' + P.name, () => { card(`<h1>A big year in ${P.name}</h1><p>Getting the four seasons ready…</p>`, ['Back', leave]); go(); }], ['Back', leave])); if (root.hidden) return;
    try { const [map, ponies, people, ...I] = await Promise.all([`${P.file}-map.png`, `${P.file}-life.webp`, `${P.file}-people.webp`].map(f => load('scenes/' + f)).concat(files.map(load))); if (root.hidden) return; paintYear = painter(I, map); wake(ponies, people); } catch { if (!root.hidden) card(`<h1>A big year in ${P.name}</h1><p>Some of the pictures didn’t load. Check your connection, then try again.</p>`, ['Try again', () => start(tier)], ['Back', leave]); return; }
    paintYear(0, performance.now()); const best = G.best(tier);
    card(`<h1>A big year in ${P.name}</h1><p>All ${total} birds of tier ${tier} fly in, one after another, while the year goes round from spring to spring.</p><ul><li><b>Write a bird’s name before its time runs out.</b> Each stays ${STAY} seconds. Any bird on screen counts, in any order.</li><li><b>A wrong name costs ${LESS} seconds</b> for every bird that has landed.</li><li><b>Press a bird</b> to see a real photo of it. Its time keeps running.</li><li><b>${GRAVES} gravestones</b> end your big year.</li></ul><p>${best ? `Your best is ${best} of ${total}.` : 'You haven’t set a best yet.'}</p>`, ['Start my big year', () => begin(tier)], ['Back', leave]);
  }
  function begin(tier) {
    const queue = G.order?.(tier) || shuffle([...G.inTier(tier)]); Y = { tier, queue, total: queue.length, n: 0, birds: [], coming: null, named: 0, lost: 0, wrong: 0, fast: null, clock: 0, state: 'on', best: G.best(tier) };
    bits = []; $('yTags').replaceChildren(); $('yCard').hidden = true; $('yIn').value = ''; say(''); queue.slice(0, 5).forEach(id => G.need(id).catch(() => {})); last = 0; hud(); if (matchMedia('(hover:hover)').matches) $('yIn').focus({ preventScroll: true });
  }
  function next() { // the next bird sets off a second after the last one has landed
    const id = Y.queue[Y.n]; if (!id || Y.coming) return; if (!G.art[id]) { G.need(id).catch(() => {}); return; } // the year waits for a painting that is still loading
    const w = place.at[id] || BIRDS[id].at, b = { id, w, state: 'in', t: -GAP, left: STAY }; Y.n++; Y.birds.push(b); Y.coming = b; Y.birds.sort((a, c) => a.w[1] - c.w[1]); for (const i of Y.queue.slice(Y.n, Y.n + 4)) G.need(i).catch(() => {}); G.album(id).catch(() => {}); tag(b); follow(b);
  }
  function tag(b) { // the bubble with its time, and a button over the bird
    const hit = document.createElement('button'), bub = document.createElement('button'), h = b.w[2] * 330; b.hit = hit; b.bub = bub; hit.className = 'yHit'; hit.dataset.id = b.id; hit.style.cssText = `left:${b.w[0] / 19.2}%;top:${(b.w[1] - h * .45) / 10.8}%;width:max(48px,${h * 1.2 / 19.2}%)`; hit.tabIndex = -1; hit.setAttribute('aria-hidden', 'true');
    bub.className = 'yBub'; bub.innerHTML = '<svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19"/><circle class="run" cx="22" cy="22" r="19" pathLength="100"/></svg><b></b>'; bub.hidden = hit.hidden = true; hit.onclick = bub.onclick = () => look(b); $('yTags').append(hit, bub);
  }
  function tick(dt) { // everything that depends on time, so a pause or a hidden tab stops it all
    Y.clock += dt; next();
    for (const b of [...Y.birds]) {
      b.t += dt;
      if (b.state === 'in' && b.t >= FLY) { b.state = 'here'; b.t = 0; b.bub.hidden = b.hit.hidden = false; b.act = 900; if (Y.coming === b) Y.coming = null; hud(); }
      else if (b.state === 'here') { const was = b.left; b.left -= dt / 1000; if (b.left <= HURRY && Math.ceil(was) !== Math.ceil(b.left) && b.left > 0) Sound.tock(b.left < 3); if ((b.act -= dt) < 0 && !still.matches) { G.act(b.id, G.pick(['look', 'look', 'feed', 'flap'])); b.act = 2600 + Math.random() * 3200; } if (b.left <= 0) die(b); }
      else if (b.state === 'out' && b.t >= OUT) Y.birds.splice(Y.birds.indexOf(b), 1);
    }
    if (Y.state === 'on' && (Y.lost >= GRAVES || Y.n >= Y.total && !Y.birds.some(b => b.state === 'here' || b.state === 'in'))) { Y.state = 'ending'; if (spy) shut(); setTimeout(finish, still.matches ? 600 : 2300); }
  }
  function right(b) {
    Y.named++; const took = b.state === 'here' ? STAY - b.left : 0; if (b.state === 'here' && (!Y.fast || took < Y.fast.s)) Y.fast = { id: b.id, s: b.t / 1000 }; // a bird named in the air turns round, and a ghost keeps the year's pace
    b.from = b.state === 'in' ? route(b, b.t / FLY) : { x: b.w[0], y: b.w[1] }; if (Y.coming === b) Y.coming = { id: b.id, t: b.t, ghost: true }; b.state = 'out'; b.t = 0; b.hit.remove(); b.bub.remove(); burst(b); name(b, 'yes'); Sound.seeds(24); say(`<b>${cap(BIRDS[b.id].name)}.</b> That’s right.`, 'yes'); if (spy === b) shut(); hud();
  }
  function die(b) {
    b.state = 'dead'; b.t = 0; b.hit.remove(); b.bub.remove(); Y.lost++; name(b, 'no'); smoke(b); Sound.seeds(-8, true); say(`Too late. It was a <b>${BIRDS[b.id].name}</b>.`, 'no'); if (spy === b) shut(); hud(); $('yGraves').animate?.([{ transform: 'scale(1.35)' }, { transform: 'none' }], 500);
  }
  function check() { // one box for every bird on screen; through the binoculars, only that bird counts
    if (!Y || Y.state !== 'on') return; const g = letters($('yIn').value.toLowerCase()), pool = spy ? [spy] : open(), L = b => letters(BIRDS[b.id].name.toLowerCase()); if (!g) return; const hit = pool.find(b => L(b) === g);
    if (hit) { $('yIn').value = ''; right(hit); return; }
    const real = G.all.some(i => letters(BIRDS[i].name.toLowerCase()) === g);
    if (!real && pool.some(b => { const w = BIRDS[b.id].name.toLowerCase().split(' '); return w.length > 1 && letters(w.at(-1)) === g; })) { say('Close. Write its full name.'); return; }
    if (!real && pool.some(b => far(g, L(b)) <= (L(b).length > 7 ? 2 : 1))) { say('Nearly. Check your spelling.'); return; }
    $('yIn').value = ''; Y.wrong++; const hurt = here(); for (const b of hurt) { b.left -= LESS; b.bub.classList.remove('hurt'); void b.bub.offsetWidth; b.bub.classList.add('hurt'); } Sound.seeds(-8, true); say(hurt.length ? `Not that one. ${LESS} seconds gone for ${hurt.length === 1 ? 'the bird' : `all ${hurt.length} birds`} here.` : 'Not that one.', 'no'); $('yForm').animate?.([{ transform: 'translateX(0)' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(-5px)' }, { transform: 'none' }], 320); hud();
  }
  function finish() {
    if (!Y || Y.state === 'over') return; Y.state = 'over'; const { tier, named: n, total, lost } = Y, old = G.best(tier), top = n > old; if (top) G.record(tier, n); Y.best = Math.max(old, n); hud(); if (top) Sound.prize(1000);
    const m = MONTHS[Math.min(11, Math.floor(phase() * 12))], all = lost < GRAVES; if (!all) { const L = EXCUSES.filter(e => e !== excuse); excuse = G.pick(L); }
    card(`<h1>${n === total ? 'A perfect big year!' : all ? 'You finished your big year' : `Your big year ended in ${m}`}</h1><p class="yBig">${n}<small> of ${total} birds named</small></p>${top ? '<p class="yNew">That’s a new best!</p>' : ''}<p class="yStory">${all ? n === total ? 'You ticked the last line in your grandfather’s notebook. The dragon looked away first.' : 'The year is over and the notebook is almost full. The cat has forgiven you.' : excuse}</p><p id="yRival" role="status"></p><dl><dt>Your best</dt><dd>${Y.best}</dd><dt>Gravestones</dt><dd>${lost}</dd><dt>Wrong names</dt><dd>${Y.wrong}</dd>${Y.fast ? `<dt>Quickest</dt><dd>${cap(BIRDS[Y.fast.id].name)}, ${Y.fast.s.toFixed(1)} s</dd>` : ''}</dl>`, ['Go again', () => begin(tier)], ['Back to Somerset', leave]); rival(tier, Y.best, total);
  }
  function rival(tier, n, total) { // who is just above the player on this tier's big year
    const run = Y, say = (...x) => { const e = $('yRival'); if (e && Y === run && Y.state === 'over') e.replaceChildren(...x); }, bold = t => { const b = document.createElement('b'); b.textContent = t; return b; }; say('Looking up who is above you…');
    G.above(tier, n).then(r => { if (!r) say(''); else if (r.name) say('Just above you: ', bold(r.name), ', with ', bold(`${r.n} of ${total}`), `. ${r.n >= total ? 'Name every bird to draw level.' : `Name ${r.n + 1 - n} more than your best to pass them.`}`); else say(r.others ? 'Nobody is above you. You hold the best big year in this tier.' : n ? 'Nobody else has a score for this big year yet, so yours is the one to beat.' : 'Nobody has a score for this big year yet. One bird would put you top.'); }, () => say(''));
  }
  function pause() { if (Y?.state !== 'on') return; Y.state = 'paused'; card('<h1>Paused</h1><p>The birds will wait. If you leave now, the birds you’ve named still count towards your best.</p>', ['Keep going', () => { $('yCard').hidden = true; Y.state = 'on'; last = 0; $('yIn').focus({ preventScroll: true }); }], ['Leave my big year', leave]); }
  function leave() { if (Y && Y.named > G.best(Y.tier)) G.record(Y.tier, Y.named); Y = null; spy = null; bits = []; root.hidden = true; delete root.dataset.on; Sound.hush(); Sound.mood('soft'); $('yTags').replaceChildren(); G.home(); }

  /* ---------- wild ponies: they wander over the meadow, stop, graze and move on ---------- */
  let ponies = null, people = null, herd = [], crew = [], moved = 0; const PX = 62, CW = 144, CH = 148, FOOT = 28, shade = document.createElement('canvas'), shc = shade.getContext('2d'); shade.width = CW; shade.height = CH; // a pony's cell, and how far its feet are above the bottom edge
  const eye = (() => { const d = [.6, 56, -7.8], n = Math.hypot(...d), f = d.map(v => v / n), m = Math.hypot(f[0], f[1]), r = [f[1] / m, -f[0] / m], u = [r[1] * f[2], -r[0] * f[2], r[0] * f[1] - r[1] * f[0]]; return (x, y, z) => { const b = y + 36, c = z - 10.5, s = 1520 / (x * f[0] + b * f[1] + c * f[2]); return { x: 960 + s * (x * r[0] + b * r[1]), y: 540 - s * (x * u[0] + b * u[1] + c * u[2]), s }; }; })(); // the same camera as art3d/wales2.py
  const land3 = (x, y) => { const [x0, y0, st, nx, z] = place.life.z, a = (x - x0) / st, b = (y - y0) / st, i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, q = (k, l) => z[(j + l) * nx + i + k]; return ((q(0, 0) * (1 - u) + q(1, 0) * u) * (1 - v) + (q(0, 1) * (1 - u) + q(1, 1) * u) * v) / 100; };
  const MEADOW = [[-10.6, 7.6, -11.2, -7.9], [-16, -13.2, 3.6, 12]], GAP3 = [-12.7, -1.2]; // two grassy places (x from, to, y from, to), and the way past the lake between them
  const mix = (a, b, k) => a + (b - a) * k, rnd = (a, b) => a + Math.random() * (b - a);
  function wake(a, b) { // coat, size, meadow, place, heading; the foal stays with its mother
    ponies = a; people = b; herd = [[0, 1.7, 1, -13.8, 6.4, -.35], [1, 1.7, 1, -14.6, 9.8, 2.75], [2, 1.5, 0, 4.4, -8.4, .25], [3, 1.5, 0, 7.2, -8.2, 2.8], [2, 1.15, 1, -14.8, 4.4, .2]].map(([coat, k, home, x, y, a]) => ({ coat, k, home, x, y, a, mode: 'graze', head: 1, t: rnd(500, 5000), step: Math.random(), way: [] })); herd[4].mum = herd[0];
    crew = place.life.foot.map((f, i) => ({ i, mode: 'wait', t: 0, ms: rnd(1500, 11000), th: 33, end: { x: place.life.floats[i][0], y: place.life.floats[i][1] }, fish: false }));
  }
  function wander(h) { // somewhere free, away from the other ponies and from birds on the ground
    const other = !h.mum && Math.random() < .22, home = h.mum ? h.mum.home : other ? 1 - h.home : h.home, M = MEADOW[home]; let top = -1e9, to = null;
    for (let i = 0; i < 14; i++) { const c = h.mum ? (h.mum.way.at(-1) || [h.mum.x, h.mum.y]) : null, x = c ? Math.min(M[1], Math.max(M[0], c[0] + rnd(-2.4, 2.4))) : rnd(M[0], M[1]), y = c ? Math.min(M[3], Math.max(M[2], c[1] + rnd(-1.8, 1.8))) : rnd(M[2], M[3]), p = eye(x, y, land3(x, y)); let q = Math.min(5, Math.hypot(x - h.x, y - h.y)) + Math.random();
      for (const o of herd) if (o !== h) for (const [a, b] of [[o.x, o.y], ...o.way.slice(-1)]) q -= 6 * Math.max(0, 1 - Math.hypot(a - x, (b - y) * 1.3) / 3); for (const b of Y ? Y.birds : []) if (b.state !== 'out') q -= 5 * Math.max(0, 1 - Math.hypot(b.w[0] - p.x, (b.w[1] - p.y) * 1.5) / 170); if (q > top) { top = q; to = [x, y]; } }
    h.way = home !== h.home ? [GAP3, to] : [to]; h.home = home; h.mode = 'walk';
  }
  function graze(h) { h.mode = Math.random() < .78 ? 'graze' : 'stand'; h.t = h.mode === 'graze' ? rnd(4000, 11000) : rnd(1200, 3500); h.way = []; }
  function trot(h, dt) {
    const s = dt / 1000, want = h.mode === 'graze' ? 1 : 0; if (h.mode !== 'walk') { h.head += Math.max(-s / .9, Math.min(s / .9, want - h.head)); h.t -= dt; if (h.t < 0) { if (h.head > .02) { h.mode = 'stand'; h.t = 500; } else wander(h); } return; }
    const [x, y] = h.way[0], dx = x - h.x, dy = y - h.y, d = Math.hypot(dx, dy); let turn = Math.atan2(dy, dx) - h.a; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); if (d < .35) { h.way.shift(); if (!h.way.length) graze(h); return; }
    if (herd.some(o => o !== h && o !== h.mum && h !== o.mum && Math.hypot(o.x - h.x, o.y - h.y) < 2.1 && (o.x - h.x) * Math.cos(h.a) + (o.y - h.y) * Math.sin(h.a) > .5) && !(h.jam > 0)) { h.jam = 6000; h.mode = 'stand'; h.t = rnd(300, 900); return; } // it lets another pony past
    h.a += Math.sign(turn) * Math.min(Math.abs(turn), s * 1.15); const v = .62 * h.k * (Math.abs(turn) > 1 ? .35 : 1) * (h.mum ? 1.15 : 1); h.x += Math.cos(h.a) * v * s; h.y += Math.sin(h.a) * v * s; h.step = (h.step + v * s / h.k / .903) % 1; h.jam = Math.max(0, (h.jam || 0) - dt);
  }
  function roam() {
    if (!ponies) return; if (!still.matches) for (const h of herd) trot(h, moved);
    const L = herd.map(h => { const p = eye(h.x, h.y, land3(h.x, h.y)), rel = (h.a + Math.atan2(h.x, h.y + 36)) * 6 / Math.PI; if (h.row === undefined || Math.abs(((rel - h.row) % 12 + 18) % 12 - 6) > .58) h.row = (Math.round(rel) % 12 + 12) % 12; return { h, p, k: p.s * h.k / PX }; }).sort((a, b) => b.h.y - a.h.y);
    const cell = (c, h, n, ...to) => c.drawImage(ponies, (h.row % 2 * 13 + n) * CW, (h.coat * 6 + (h.row >> 1)) * CH, CW, CH, ...to), pose = h => h.mode === 'walk' ? [Math.floor(h.step * 10) % 10, (Math.floor(h.step * 10) + 1) % 10, h.step * 10 % 1] : h.head < .5 ? [10, 11, h.head * 2] : [11, 12, h.head * 2 - 1];
    const show = (c, h, ...to) => { const [a, b, f] = pose(h); if (f < .97) cell(c, h, a, ...to); if (f > .03) { c.globalAlpha = f < .97 ? ease(f) : 1; cell(c, h, b, ...to); c.globalAlpha = 1; } };
    for (const { h, p, k } of L) { // its shadow is its own outline, laid along the ground away from the sun
      shc.globalCompositeOperation = 'source-over'; shc.clearRect(0, 0, CW, CH); show(shc, h, 0, 0, CW, CH); shc.globalCompositeOperation = 'source-in'; shc.fillStyle = '#0c1a10'; shc.fillRect(0, 0, CW, CH); bc.save(); bc.globalAlpha = .36; bc.transform(k, 0, -.9 * k, .25 * k, p.x, p.y); bc.drawImage(shade, -CW / 2, FOOT - CH); bc.restore();
    }
    for (const { h, p, k } of L) show(bc, h, p.x - CW / 2 * k, p.y + (FOOT - CH) * k, CW * k, CH * k);
  }

  /* ---------- people fishing: they wait, strike, wind in, and cast again ---------- */
  function rod(c) { const R = place.life.rods[c.i], q = Math.max(0, Math.min(8.999, (c.th - 15) / 15)), i = Math.floor(q), f = q - i; return R[i].map((v, j) => mix(v, R[i + 1][j], f)); } // hand and tip, in the picture
  function angle(c, dt) {
    c.t += dt; const k = Math.min(1, c.t / c.ms), [bx, by, tx, ty] = rod(c), F = place.life.floats[c.i], go = (mode, ms) => { c.mode = mode; c.t = 0; c.ms = ms; c.from = { ...c.end }; }, hang = { x: tx + 1, y: ty + 34 };
    if (c.mode === 'wait') { c.th = 33 + Math.sin(performance.now() / 1700 + c.i * 2) * 1.6; c.end = { x: F[0], y: F[1] + Math.sin(performance.now() / 620 + c.i) * 1.2 }; if (k >= 1) go('bite', 900); }
    else if (c.mode === 'bite') { c.end = { x: F[0], y: F[1] + 3 * Math.abs(Math.sin(k * 9)) }; if (k >= 1) { go('strike', 420); ring(F); c.fish = Math.random() < .62; } }
    else if (c.mode === 'strike') { c.th = mix(33, 74, ease(k)); if (k >= 1) go('wind', 2600); }
    else if (c.mode === 'wind') { c.th = 74 + Math.sin(c.t / 170) * (c.fish ? 4 : 1.2); const e = ease(k); c.end = { x: mix(c.from.x, hang.x, e ** 1.4), y: mix(c.from.y, hang.y, e) }; if (k > .12 && !c.up) { c.up = true; ring(F); } if (k >= 1) go('land', c.fish ? 1900 : 500); }
    else if (c.mode === 'land') { c.th = 74; const e = c.fish ? ease((k - .35) / .5) : 0, hand = { x: bx + 5, y: by + 8 }; c.end = { x: mix(hang.x + Math.sin(c.t / 210) * 4 * (1 - k), hand.x, e), y: mix(hang.y, hand.y, e) }; if (k >= 1) { c.fish = false; go('back', 700); } }
    else if (c.mode === 'back') { c.th = mix(74, 142, ease(k)); c.end = { x: mix(c.from.x, tx - 16, ease(k)), y: mix(c.from.y, ty + 20, ease(k)) }; if (k >= 1) go('cast', 1050); }
    else { c.th = c.t < 330 ? mix(142, 24, ease(c.t / 330)) : mix(24, 33, ease((c.t - 330) / 700)); const e = Math.max(0, (k - .12) / .88); c.end = { x: mix(c.from.x, F[0], e), y: mix(c.from.y, F[1], e * e) - Math.sin(e * Math.PI) * 46 }; if (k >= 1) { c.up = false; ring(F); ring(F, 220); go('wait', rnd(8000, 20000)); } }
  }
  const ring = (F, late = 0) => add({ k: 'ripple', x: F[0], y: F[1], t: -late, ms: 1100 });
  function fishing(now) {
    if (!people) return; for (const c of [3, 4, 0, 1, 2].map(i => crew[i])) {
      if (!still.matches) angle(c, moved); const n = Math.max(0, Math.min(9, Math.round((c.th - 15) / 15))), [fx, fy] = place.life.foot[c.i], [hx, hy, tx, ty] = rod(c), E = c.end, L = Math.hypot(tx - hx, ty - hy), pull = c.mode === 'wind' || c.mode === 'strike' ? c.fish ? .20 : .10 : c.mode === 'wait' ? .04 : .06, d = Math.hypot(E.x - tx, E.y - ty) || 1, x = tx + (E.x - tx) / d * L * pull, y = ty + (E.y - ty) / d * L * pull, mx = hx + (tx - hx) * .6, my = hy + (ty - hy) * .6;
      const body = () => bc.drawImage(people, n * 72, c.i * 112, 72, 112, fx - 24, fy - 100, 72, 112), stick = () => { let a = hx - (tx - hx) * .06, b = hy - (ty - hy) * .06; bc.strokeStyle = '#231f1c'; bc.lineCap = 'round'; for (let i = 1; i <= 8; i++) { const q = i / 8, X = (1 - q) ** 2 * hx + 2 * q * (1 - q) * mx + q * q * x, W = (1 - q) ** 2 * hy + 2 * q * (1 - q) * my + q * q * y; bc.lineWidth = 2.5 - 1.7 * q; bc.beginPath(); bc.moveTo(a, b); bc.lineTo(X, W); bc.stroke(); a = X; b = W; } };
      if (c.th > 88) { stick(); body(); } else { body(); stick(); }
      const slack = c.mode === 'wait' || c.mode === 'bite' ? 12 : c.mode === 'cast' ? 26 : 2; bc.strokeStyle = 'rgba(238,243,247,.8)'; bc.lineWidth = .9; bc.beginPath(); bc.moveTo(x, y); bc.quadraticCurveTo((x + E.x) / 2 - slack * .3, (y + E.y) / 2 + slack, E.x, E.y); bc.stroke();
      if (c.fish && (c.mode === 'wind' && c.up || c.mode === 'land')) { bc.save(); bc.globalAlpha = c.mode === 'land' ? 1 - ease((c.t / c.ms - .8) * 6) : 1; bc.translate(E.x, E.y); bc.rotate(Math.sin(now / 60) * .35); const g = bc.createLinearGradient(-4, 0, 4, 0); g.addColorStop(0, '#f4f8fb'); g.addColorStop(1, '#7f95a6'); bc.fillStyle = g; bc.beginPath(); bc.ellipse(0, 9, 3.8, 9, 0, 0, 7); bc.fill(); bc.beginPath(); bc.moveTo(0, 16); bc.lineTo(-4.5, 23); bc.lineTo(4.5, 23); bc.fill(); bc.restore(); }
      else { bc.fillStyle = '#fff'; bc.beginPath(); bc.arc(E.x, E.y, 2.3, 0, 7); bc.fill(); bc.fillStyle = '#e2331f'; bc.beginPath(); bc.arc(E.x, E.y - .6, 2.3, Math.PI, 0); bc.fill(); }
    }
  }

  /* ---------- drawing ---------- */
  function route(b, k) { // a long curve in from the side the bird is not facing, losing height, then a gentle landing
    const e = 1 - (1 - Math.min(1, Math.max(0, k))) ** 1.7, dir = b.w[3] ? 1 : -1, x0 = dir > 0 ? -140 : 2060, y0 = Math.max(60, b.w[1] * .35 - 40), x = x0 + (b.w[0] - x0) * e, y = y0 + (b.w[1] - y0) * e ** 1.5 + Math.sin(k * 11) * 16 * (1 - e); return { x, y };
  }
  const flapping = (b, now, k) => Math.sin(b.t / 900 + b.w[0]) > .72 && k < .8 ? .55 : .15 + .85 * Math.cos(now / 42 + b.w[0]); // it glides now and then
  function drawBirds(now) {
    bc.clearRect(0, 0, 1920, 1080); fishing(now); roam(now); drift(now);
    for (const b of Y ? Y.birds : []) {
      const [x, y, u, f] = b.w, P = G.REST;
      if (b.state === 'here') { if (spy !== b || $('yScope').hidden) G.paint(bc, b.id, x, y, u, f, G.pose(b.id, now)); }
      else if (b.state === 'in') { if (b.t < 0) continue; const k = b.t / FLY, p = route(b, k); G.paint(bc, b.id, p.x, p.y, u * (1.25 - .25 * ease(k)), f, { ...P, air: true, tilt: 6 * (1 - k), flap: k > .985 ? null : flapping(b, now, k) }); }
      else if (b.state === 'out') { const k = b.t / OUT, e = k * k, q = Math.max(0, k - .12) ** 1.6, dir = f ? 1 : -1; bc.globalAlpha = 1 - ease((k - .75) * 4); G.paint(bc, b.id, b.from.x + dir * 760 * q, b.from.y - 460 * q, u * (1 + .15 * e), f, { ...P, air: true, tilt: -7, flap: .15 + .85 * Math.cos(now / 34) }); bc.globalAlpha = 1; }
      else grave(b, now);
    }
    sparks(now);
  }
  function grave(b) { // the bird fades into a puff of smoke and a stone rises where it stood
    const [x, y, u, f] = b.w, k = ease((b.t - 250) / 700), s = Math.max(.62, u / .2 * .95); if (b.t < 700) { bc.save(); bc.globalAlpha = 1 - ease(b.t / 700); bc.filter = 'grayscale(1) brightness(.55)'; G.paint(bc, b.id, x, y, u, f, { ...G.REST, tilt: 10 * ease(b.t / 600) }); bc.restore(); }
    if (!k) return; bc.save(); bc.beginPath(); bc.rect(x - 60, y - 120, 120, 122); bc.clip(); bc.translate(x, y + (1 - k) * 74 * s); bc.scale(s, s); const g = bc.createLinearGradient(-24, 0, 26, 0); g.addColorStop(0, '#a9adb0'); g.addColorStop(.55, '#85898d'); g.addColorStop(1, '#5a5e63');
    bc.fillStyle = '#4b4f54'; stone(3, 0); bc.fillStyle = g; stone(0, 0); bc.fillStyle = 'rgba(255,255,255,.28)'; bc.fillRect(-21, -36, 2, 36); bc.fillStyle = '#33373b'; bc.font = '800 14px Gabarito,system-ui,sans-serif'; bc.textAlign = 'center'; bc.fillText('RIP', 0, -36); bc.fillRect(-11, -30, 22, 1.5); bc.fillRect(-8, -24, 16, 1.5); bc.fillRect(-10, -18, 20, 1.5); bc.fillStyle = '#4c6b2c'; for (let i = -5; i < 6; i++) { bc.beginPath(); bc.moveTo(i * 5 - 2, 1); bc.lineTo(i * 5 + (i % 3) * 2, -6 - (i * i) % 5); bc.lineTo(i * 5 + 2, 1); bc.fill(); } bc.restore();
  }
  function stone(x, y) { bc.beginPath(); bc.moveTo(x - 23, y + 1); bc.lineTo(x - 23, y - 40); bc.arc(x, y - 40, 23, Math.PI, 0); bc.lineTo(x + 23, y + 1); bc.fill(); }
  const add = o => { if (bits.length < 420) bits.push(o); };
  function burst(b) { const x = b.from.x, y = b.from.y - b.w[2] * 150; add({ k: 'ring', x, y, t: 0, ms: 700 }); add({ k: 'glow', x, y, t: 0, ms: 520 }); if (!still.matches) for (let i = 0; i < 34; i++) { const a = Math.random() * 6.283, v = .1 + Math.random() * .34; add({ k: 'star', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - .12, t: 0, ms: 700 + Math.random() * 700, r: 4 + Math.random() * 7, c: G.pick(['#ffd84a', '#fff3b8', '#ffb52e', '#ffffff']) }); } }
  function smoke(b) { const x = b.w[0], y = b.w[1] - b.w[2] * 120; if (!still.matches) for (let i = 0; i < 26; i++) add({ k: 'puff', x: x + (Math.random() - .5) * 40, y: y + (Math.random() - .5) * 40, vx: (Math.random() - .5) * .07, vy: -.02 - Math.random() * .05, t: -Math.random() * 200, ms: 900 + Math.random() * 700, r: 12 + Math.random() * 24, c: '40,38,46', o: .5 }); }
  function sparks(now) {
    const dt = sparks.dt || 16; bits = bits.filter(p => (p.t += dt) < p.ms);
    for (const p of bits) { if (p.t < 0) continue; const k = p.t / p.ms; p.x += (p.vx || 0) * dt; p.y += (p.vy || 0) * dt;
      if (p.k === 'ripple') { bc.lineWidth = 1.3; bc.strokeStyle = `rgba(255,255,255,${.85 * (1 - k)})`; bc.beginPath(); bc.ellipse(p.x, p.y, 3 + 17 * k, 1 + 5 * k, 0, 0, 7); bc.stroke(); }
      else if (p.k === 'ring') { bc.lineWidth = 9 * (1 - k); bc.strokeStyle = `rgba(255,216,74,${1 - k})`; bc.beginPath(); bc.arc(p.x, p.y, 14 + 120 * (1 - (1 - k) ** 3), 0, 7); bc.stroke(); }
      else if (p.k === 'glow') { const g = bc.createRadialGradient(p.x, p.y, 0, p.x, p.y, 110); g.addColorStop(0, `rgba(255,248,205,${.95 * (1 - k)})`); g.addColorStop(1, 'rgba(255,230,120,0)'); bc.fillStyle = g; bc.fillRect(p.x - 110, p.y - 110, 220, 220); }
      else if (p.k === 'star') { p.vy += .0006 * dt; bc.globalAlpha = 1 - k * k; bc.fillStyle = p.c; bc.save(); bc.translate(p.x, p.y); bc.rotate(k * 5 + p.r); bc.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? p.r * .42 : p.r, a = i * .6283; bc.lineTo(Math.sin(a) * r, -Math.cos(a) * r); } bc.fill(); bc.restore(); bc.globalAlpha = 1; }
      else { const r = p.r * (1 + k * 1.5), g = bc.createRadialGradient(p.x, p.y, 0, p.x, p.y, r), o = p.o * Math.min(1, k * 6) * (1 - k); g.addColorStop(0, `rgba(${p.c},${o})`); g.addColorStop(1, `rgba(${p.c},0)`); bc.fillStyle = g; bc.fillRect(p.x - r, p.y - r, r * 2, r * 2); }
    }
    if (!still.matches && place) { // the dragon and the chimney smoke, more so when it is cold
      const p = phase(), cold = Math.max(0, 1 - Math.abs(p - .76) * 4); if (Math.random() < .02 + .05 * cold) add({ k: 'puff', x: place.chimney[0], y: place.chimney[1], vx: .012 + Math.random() * .008, vy: -.028, t: 0, ms: 4200, r: 7, c: '235,238,242', o: .34 });
      const breath = now % 7000; if (breath < 900 && Math.random() < .5) add({ k: 'puff', x: place.nose[0], y: place.nose[1], vx: -.05 - Math.random() * .03, vy: -.006 - Math.random() * .02, t: 0, ms: 1700, r: 6, c: '240,240,244', o: .42 });
    }
  }
  const flakes = [...Array(260)].map(() => ({ x: Math.random(), y: Math.random(), v: .5 + Math.random(), r: Math.random() }));
  function drift(now) { // blossom, falling leaves and snow, each fading in and out with its time of year
    if (still.matches) return; const p = phase(), up = (a, b, c, d) => ease((p - a) / (b - a)) * (1 - ease((p - c) / (d - c))), petals = Math.max(up(-.2, -.1, .10, .2), ease((p - .95) / .05)) * .08, leaf = up(.42, .52, .60, .70) * .38, snow = up(.62, .70, .80, .90), t = now / 1000;
    const some = (q, draw) => { const n = q * flakes.length; for (let i = 0; i < n; i++) { bc.globalAlpha = Math.min(1, n - i) * .9; draw(flakes[i]); } bc.globalAlpha = 1; };
    some(petals, f => { const y = (f.y + t * .03 * f.v) % 1, x = (f.x + t * .02 + Math.sin(t * f.v + f.r * 9) * .012) % 1; bc.fillStyle = '#ffdfe6'; bc.beginPath(); bc.ellipse(x * 1920, y * 1080, 4 + 2 * f.r, 2.4, t * f.v + f.r * 6, 0, 7); bc.fill(); });
    some(leaf, f => { const y = (f.y + t * .055 * f.v) % 1, x = (f.x + t * .025 + Math.sin(t * 1.3 * f.v + f.r * 9) * .02) % 1; bc.fillStyle = ['#c8781e', '#dda12e', '#a8481a', '#e0b84a'][Math.floor(f.r * 4)]; bc.beginPath(); bc.ellipse(x * 1920, y * 1080, 7 + 4 * f.r, 3 + 2 * Math.abs(Math.sin(t * f.v)), t * 1.5 * f.v + f.r * 6, 0, 7); bc.fill(); });
    some(snow, f => { const y = (f.y + t * .075 * f.v) % 1, x = (f.x + t * .012 + Math.sin(t * .8 + f.r * 9) * .01) % 1; bc.fillStyle = '#fff'; bc.beginPath(); bc.arc(x * 1920, y * 1080, 1.6 + 3 * f.r * f.v, 0, 7); bc.fill(); });
  }
  function name(b, cls) { const e = document.createElement('i'); e.className = 'yName ' + cls; e.textContent = cap(BIRDS[b.id].name); e.style.cssText = `left:${(b.from?.x ?? b.w[0]) / 19.2}%;top:${((b.from?.y ?? b.w[1]) - b.w[2] * 330 - 18) / 10.8}%`; $('yTags').append(e); setTimeout(() => e.remove(), 2600); }

  /* ---------- through the binoculars: a real photo ---------- */
  function look(b) {
    if (!Y || Y.state !== 'on' || b.state !== 'here' || spy) return; spy = b; $('yIn').value = ''; say(''); const s = $('yScope'), P = (PHOTOS[b.id] || [])[0], ph = $('yPhoto'); ph.removeAttribute('src'); ph.style.objectPosition = P?.pos || ''; $('yBy').textContent = P ? `Photo: ${P.by}, ${P.lic}` : '';
    if (P) G.album(b.id).then(u => { if (spy === b) ph.src = u[0]; }, () => { if (spy === b) $('yBy').textContent = 'The photo didn’t load.'; }); s.hidden = false; Sound.bird(b.id);
    if (!still.matches) { const o = { duration: RAISE, easing: 'ease-in', fill: 'backwards' }; $('yHands').animate([{ opacity: 0, transform: 'translate(-50%,30%) scale(.8)' }, { opacity: 1, transform: 'translate(-50%,0) scale(1)', offset: .45 }, { opacity: 0, transform: 'translate(-50%,0) scale(1.9)' }], o); s.animate([{ opacity: 0 }, { opacity: 0, offset: .55 }, { opacity: 1 }], o); $('yEyes').animate([{ filter: 'blur(16px)', transform: 'scale(.8)' }, { filter: 'blur(9px)', transform: 'scale(.9)', offset: .55 }, { filter: 'none', transform: 'none' }], o); }
    $('yIn').focus({ preventScroll: true });
  }
  function shut() { if (!spy) return; spy = null; Sound.hush(); const s = $('yScope'), off = () => { if (!spy) s.hidden = true; }; if (still.matches) off(); else s.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250 }).finished.then(off, off); $('yIn').value = ''; if (matchMedia('(hover:hover)').matches) $('yIn').focus({ preventScroll: true }); }

  /* ---------- the panel, the bubbles and the clock ---------- */
  let sayT = 0; const say = (h, cls = '') => { $('ySay').innerHTML = h; $('ySay').className = cls; clearTimeout(sayT); sayT = setTimeout(() => { $('ySay').textContent = ''; }, 4500); }; // only our own words
  function best(n, total, fresh) { // the nearer it is to every bird, the wilder its colours: --b runs from 0 to 1
    const e = $('yPb'); $('yBest').textContent = n || '–'; $('yOf').textContent = `of ${total}`; e.style.setProperty('--b', (n / total).toFixed(3)); e.classList.toggle('all', n >= total); if (fresh && $('yPbName').textContent !== 'New best!') e.animate?.([{ transform: 'scale(1.18)' }, { transform: 'none' }], 500); $('yPbName').textContent = fresh ? 'New best!' : 'Personal best';
  }
  function hud() {
    const v = Y || { named: 0, lost: 0, wrong: 0, n: 0, total: 1, best: 0 }; $('yNamed').textContent = v.named; $('yWrong').textContent = v.wrong; best(Math.max(v.best, v.named), Y?.total || G.inTier(1).length, !!Y && v.named > v.best && v.best > 0); $('yLeft').textContent = Y ? v.total - v.n + (Y.coming && !Y.coming.ghost ? 1 : 0) : '–';
    $('yGraves').innerHTML = [...Array(GRAVES).keys()].map(i => `<i class="${i < v.lost ? 'on' : ''}"></i>`).join(''); $('yGraves').setAttribute('aria-label', `${v.lost} of ${GRAVES} gravestones`);
  }
  function size() { const W = innerWidth, H = innerHeight, k = Math.max(H / 1080, W / 1920); fit = { w: 1920 * k, h: 1080 * k, pans: 1920 * k > W + 1 }; const st = $('yStage').style; st.width = fit.w + 'px'; st.height = fit.h + 'px'; st.marginTop = Math.min(0, (H - fit.h) * .6) + 'px'; $('yWorld').style.overflowX = fit.pans ? 'auto' : 'hidden'; fit.top = Math.min(0, (H - fit.h) * .6); }
  function follow(b) { if (!fit.pans || spy) return; const x = b.w[0] / 1920 * fit.w - innerWidth / 2; $('yWorld').scrollTo({ left: x, behavior: still.matches ? 'auto' : 'smooth' }); }
  function bubbles() { // a bubble whose bird is off the side of a narrow screen waits at the edge
    const sx = $('yWorld').scrollLeft, W = innerWidth; for (const b of here()) { const x = b.w[0] / 1920 * fit.w, y = fit.top + (b.w[1] - b.w[2] * 330) / 1080 * fit.h - 30, up = y < 118 ? 46 : 0, X = Math.min(W - 30, Math.max(30, x - sx + up)), s = Math.max(0, b.left); b.bub.style.transform = `translate(${X.toFixed(1)}px,${Math.max(118, y).toFixed(1)}px)`; const n = Math.ceil(s); if (b.said !== n) { b.said = n; b.bub.lastChild.textContent = n; b.bub.setAttribute('aria-label', `A bird, ${n} seconds left. Look closer`); b.bub.classList.toggle('red', n <= HURRY); } b.bub.querySelector('.run').style.strokeDashoffset = 100 - s / STAY * 100; }
    if (spy) { const n = Math.ceil(Math.max(0, spy.left)); $('yTime').textContent = n; $('yTime').className = n <= HURRY ? 'red' : ''; }
  }
  function frame(now) {
    if (root.hidden || !paintYear) return; const dt = (last ? Math.min(100, now - last) : 16) * (Number(root.dataset.speed) || 1); moved = Y?.state === 'paused' ? 0 : last ? Math.min(100, now - last) : 16; last = now; sparks.dt = Y?.state === 'paused' ? 0 : dt;
    if (Y && (Y.state === 'on' || Y.state === 'ending')) { if (Y.coming?.ghost && (Y.coming.t += dt) >= FLY) Y.coming = null; tick(dt); }
    const p = phase(); paintYear(p % 1, now); drawBirds(now); if (Y) bubbles(); $('yFill').style.width = p * 100 + '%'; const m = MONTHS[Math.floor(p * 12) % 12]; if ($('yMonth').textContent !== m) $('yMonth').textContent = m;
    root.style.setProperty('--p', p);
  }
  $('yForm').onsubmit = e => { e.preventDefault(); check(); }; $('yQuit').onclick = pause; $('yDown').onclick = shut;
  addEventListener('resize', () => { if (!root.hidden) size(); }); document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  visualViewport?.addEventListener('resize', () => root.style.setProperty('--kb', Math.max(0, innerHeight - visualViewport.height - visualViewport.offsetTop) + 'px')); // the answer box stays above a phone's keyboard
  addEventListener('keydown', e => { if (root.hidden) return; if (e.key === 'Escape') { if (spy) shut(); else if (Y?.state === 'paused') $('yBtns').firstChild.click(); else if (Y?.state === 'on') pause(); else if (Y?.state !== 'ending') leave(); } });
  return { start, frame, get on() { return !root.hidden; }, places: PLACES, get run() { return Y; }, right, check, get spy() { return spy; }, get herd() { return herd; }, phase, look, seek: p => paintYear(p, 0) };
};
