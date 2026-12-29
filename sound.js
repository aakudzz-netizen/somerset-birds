/* All the sound in the game. The music and seed sounds are made here from scratch; bird calls are recordings in sounds/. */
const Sound = (() => {
  const PREF = 'somerset-birds-sound', on = { music: true, fx: true };
  try { Object.assign(on, JSON.parse(localStorage.getItem(PREF)) || {}); } catch {}
  let ctx = null, tune = null, fx = null, duck = null, timer = 0, band = null, call = null, wantCall = 0;
  const hz = m => 440 * 2 ** ((m - 69) / 12), rnd = (a, b) => a + Math.random() * (b - a), any = a => a[Math.floor(Math.random() * a.length)];

  /* ---------- the band: a slow, soft loop that never repeats exactly ---------- */
  const BEAT = 60 / 72, STEP = BEAT / 4; // 72 beats a minute, in quarter beats
  const SONGS = [ // [bass note, chord notes]
    [[41, [57, 60, 64, 67]], [40, [55, 59, 62, 66]], [45, [55, 60, 64, 71]], [38, [53, 57, 60, 64]]],
    [[38, [53, 57, 60, 64]], [43, [53, 57, 59, 64]], [36, [52, 55, 59, 62]], [45, [55, 60, 64, 67]]],
    [[41, [57, 60, 64, 67]], [43, [55, 59, 62, 64]], [40, [55, 59, 62, 67]], [45, [55, 59, 60, 64]]]
  ], TUNE = [72, 74, 76, 79, 81, 84];
  function makeBand(c, out) {
    const len = c.sampleRate * 2, noise = c.createBuffer(1, len, c.sampleRate), nd = noise.getChannelData(0); for (let i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1;
    const crack = c.createBuffer(1, len * 3, c.sampleRate), cd = crack.getChannelData(0); // vinyl: a faint hiss with small pops
    for (let i = 0; i < cd.length; i++) cd[i] = (Math.random() * 2 - 1) * .012; for (let k = 0; k < 46; k++) { const p = Math.floor(Math.random() * (cd.length - 60)), a = rnd(.06, .3); for (let i = 0; i < 40; i++) cd[p + i] += a * (Math.random() * 2 - 1) * Math.exp(-i / 9); }
    const room = c.createConvolver(), ib = c.createBuffer(2, c.sampleRate * 1.8, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ib.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3.2; } room.buffer = ib;
    const warm = c.createBiquadFilter(); warm.type = 'lowpass'; warm.frequency.value = 2600; warm.connect(out);
    const send = c.createGain(); send.gain.value = .16; send.connect(room); room.connect(warm);
    const wow = c.createOscillator(), wowG = c.createGain(); wow.frequency.value = .35; wowG.gain.value = 5; wow.connect(wowG); wow.start(); // a slightly wobbly tape
    const vinyl = c.createBufferSource(); vinyl.buffer = crack; vinyl.loop = true; const vg = c.createGain(); vg.gain.value = .35; vinyl.connect(vg); vg.connect(warm); vinyl.start();
    const env = (t, a, peak, d) => { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0004, t + d); return g; };
    const osc = (type, f, t, d, g, bend) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (bend) o.frequency.exponentialRampToValueAtTime(bend, t + .11); else wowG.connect(o.detune); o.connect(g); o.start(t); o.stop(t + d + .05); };
    const hiss = (t, d, peak, type, f) => { const s = c.createBufferSource(), q = c.createBiquadFilter(), g = env(t, .002, peak, d); s.buffer = noise; q.type = type; q.frequency.value = f; s.connect(q); q.connect(g); g.connect(warm); s.start(t, Math.random()); s.stop(t + d + .05); };
    const keys = (m, t, d, v) => { const g = env(t, .02, v, d), g2 = env(t, .004, v * .22, d * .35); osc('sine', hz(m), t, d, g); osc('triangle', hz(m) * 1.003, t, d, g); osc('sine', hz(m + 12), t, d, g2); for (const x of [g, g2]) { x.connect(warm); x.connect(send); } };
    let song = any(SONGS), hook = [];
    const step = (n, t) => {
      const i = n % 16, bar = Math.floor(n / 16), [low, notes] = song[bar % 4], late = i % 2 ? STEP * .24 : 0; t += late + rnd(0, .008);
      const drums = bar % 16 > 1; // two bars without drums now and then
      if (n % 128 === 0 && n) song = any(SONGS);
      if (n % 64 === 0) hook = [2, 6, 7, 10, 14, 18, 23, 26].filter(() => Math.random() < .5).map(s => [s, any(TUNE)]);
      if (i === 0) notes.forEach((m, k) => keys(m, t + k * .018, BEAT * 3.6, .05));
      if (i === 10 && Math.random() < .6) notes.slice(1).forEach(m => keys(m, t, BEAT * 1.4, .028));
      if (i === 0 || i === 7 && Math.random() < .5 || i === 10) { const g = env(t, .012, .17, BEAT * 1.2); osc('sine', hz(low), t, BEAT * 1.2, g); g.connect(warm); }
      for (const [s, m] of hook) if (n % 32 === s) keys(m, t, BEAT * 1.6, .03);
      if (!drums) return;
      if (i === 0 || i === 10 || i === 7 && Math.random() < .25) { const g = env(t, .002, .34, .24); osc('sine', 115, t, .24, g, 44); g.connect(warm); }
      if (i === 4 || i === 12) { hiss(t, .17, .09, 'bandpass', 1700); const g = env(t, .002, .05, .1); osc('triangle', 190, t, .1, g, 130); g.connect(warm); }
      if (i % 2 === 0) hiss(t, .045, i % 4 === 2 ? .035 : .02, 'highpass', 7000);
    };
    return { step, n: 0, at: 0 };
  }
  function tick() {
    if (!ctx || ctx.state !== 'running' || !on.music) return;
    if (!band) { band = makeBand(ctx, tune); band.at = ctx.currentTime + .15; }
    if (band.at < ctx.currentTime) band.at = ctx.currentTime + .05; // after a pause, carry on rather than rush to catch up
    while (band.at < ctx.currentTime + .5) { band.step(band.n++, band.at); band.at += STEP; }
  }

  /* ---------- starting: browsers allow sound only after a click or key press ---------- */
  function wake() {
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)(); const top = ctx.createDynamicsCompressor(); top.threshold.value = -14; top.connect(ctx.destination);
        duck = ctx.createGain(); duck.connect(top); tune = ctx.createGain(); tune.gain.value = on.music ? .6 : 0; tune.connect(duck); fx = ctx.createGain(); fx.connect(top); fx.gain.value = on.fx ? 1 : 0;
        timer = setInterval(tick, 120);
      }
      if (ctx.state === 'suspended' && !document.hidden) ctx.resume().then(tick, () => {});
    } catch { ctx = null; }
  }
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake, { capture: true });
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); });
  function set(what, yes) {
    on[what] = yes; try { localStorage.setItem(PREF, JSON.stringify(on)); } catch {}
    wake(); if (!ctx) return; const t = ctx.currentTime; (what === 'music' ? tune : fx).gain.setTargetAtTime(yes ? what === 'music' ? .6 : 1 : 0, t, .12); if (what === 'fx' && !yes) hush();
  }

  /* ---------- seeds ---------- */
  function pluck(f, t, v, d, type = 'triangle', to) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g); g.connect(fx); o.start(t); o.stop(t + d + .03); }
  function seeds(n, bad) { // up for a win, a tumble down for a loss, two soft taps when seeds are spent
    if (!ctx || !on.fx || !n) return; const t = ctx.currentTime + .02, many = Math.min(9, 3 + Math.floor(Math.abs(n) / 8));
    if (n > 0) { const scale = [72, 74, 76, 79, 81, 84, 86, 88, 91]; for (let i = 0; i < many; i++) { pluck(hz(scale[i]), t + .3 + i * .065, .13, .32); pluck(hz(scale[i] + 12), t + .3 + i * .065, .035, .2, 'sine'); } }
    else if (bad) { [64, 60, 57, 51].forEach((m, i) => pluck(hz(m), t + i * .13, .17, .34, 'triangle', hz(m - 3))); for (let i = 0; i < many; i++) pluck(rnd(260, 520), t + .25 + i * rnd(.05, .09), .05, .06, 'square', 140); }
    else [0, .1].forEach((d, i) => pluck(i ? 392 : 523, t + d, .1, .14, 'triangle', i ? 330 : 440));
  }
  function prize(n) { // a pop, a shower of seeds and a rising chord as they reach the bank
    if (!ctx || !on.fx) return; const t = ctx.currentTime + .02, big = n > 500, run = big ? 1.2 : .8; pluck(180, t, .3, .3, 'sine', 60); pluck(700, t, .1, .12, 'square', 160);
    for (let i = 0; i < 14; i++) pluck(rnd(700, 1700), t + .05 + i * .035, .035, .09);
    const scale = [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96, 98]; for (let i = 0; i < 12; i++) pluck(hz(scale[i]), t + 1.45 + i * run / 12, .1, .3);
    (big ? [60, 67, 72, 76, 79, 84, 88] : [72, 76, 79, 84]).forEach((m, i) => pluck(hz(m), t + 1.5 + run + i * .03, .1, 1.1));
  }

  /* ---------- bird calls ---------- */
  const files = {};
  const has = id => typeof SOUNDS !== 'undefined' && !!SOUNDS[id];
  const packs = {}, pack = n => packs[n] ||= fetch(`sounds/calls-${n}.mp3`).then(r => { if (!r.ok) throw 0; return r.arrayBuffer(); }).catch(e => { delete packs[n]; throw e; });
  const bytes = async id => { const [n, from, size] = SOUNDS[id].at; return (await pack(n)).slice(from, from + size); }; // several calls share one file
  const fetchCall = id => files[id] ||= bytes(id).then(b => ctx.decodeAudioData(b)).catch(() => { delete files[id]; return null; });
  function hush(quick) { wantCall++; if (!call || !ctx) return; const { s, g } = call, t = ctx.currentTime; call = null; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, quick ? .03 : .15); s.stop(t + 1); duck.gain.setTargetAtTime(1, t, .5); }
  async function bird(id) { // plays the recording once, with the music turned down underneath
    if (!has(id) || !on.fx) return false; wake(); if (!ctx) return false; hush(true); const mine = wantCall, b = await fetchCall(id); if (!b || mine !== wantCall || ctx.state !== 'running') return false;
    const s = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime; s.buffer = b; g.gain.value = .85; s.connect(g); g.connect(fx); s.start(t + .03); call = { s, g }; duck.gain.setTargetAtTime(.22, t, .15);
    s.onended = () => { if (call?.s === s) { call = null; duck.gain.setTargetAtTime(1, ctx.currentTime, .6); } }; return true;
  }
  return { on, set, wake, seeds, prize, bird, hush, has, bytes, makeBand, STEP, get state() { return ctx?.state; }, get calling() { return !!call; } };
})();
