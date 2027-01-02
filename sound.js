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
  /* ---------- the big year band: brooding strings and a lonely piano, then a heavy broken beat. All our own notes ---------- */
  const DARK = 60 / 92 / 4; // 92 beats a minute
  function makeDark(c, out) {
    const len = c.sampleRate * 2, noise = c.createBuffer(1, len, c.sampleRate), nd = noise.getChannelData(0); for (let i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1;
    const hall = c.createConvolver(), ib = c.createBuffer(2, c.sampleRate * 3.2, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ib.getChannelData(ch); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2.6; } hall.buffer = ib;
    const send = c.createGain(), wet = c.createBiquadFilter(); send.gain.value = .22; wet.type = 'lowpass'; wet.frequency.value = 3400; send.connect(hall); hall.connect(wet); wet.connect(out);
    const crush = c.createWaveShaper(), curve = new Float32Array(1024), drums = c.createGain(), level = c.createGain(); for (let i = 0; i < 1024; i++) { const x = i / 512 - 1; curve[i] = Math.tanh(x * 3.4); } crush.curve = curve; drums.gain.value = 1; level.gain.value = .30; drums.connect(crush); crush.connect(level); level.connect(out); const room = c.createGain(); room.gain.value = .05; level.connect(room); room.connect(hall); // gritty drums
    const bow = c.createBiquadFilter(); bow.type = 'lowpass'; bow.frequency.value = 1500; bow.connect(out); bow.connect(send);
    const env = (t, a, peak, d) => { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0004, t + d); return g; };
    const osc = (type, f, t, d, g, bend, by = .09) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); if (bend) o.frequency.exponentialRampToValueAtTime(bend, t + by); o.connect(g); o.start(t); o.stop(t + d + .05); return o; };
    const hiss = (t, d, peak, type, f, to, q = 1) => { const s = c.createBufferSource(), b = c.createBiquadFilter(), g = env(t, .002, peak, d); s.buffer = noise; b.type = type; b.frequency.value = f; b.Q.value = q; s.connect(b); b.connect(g); g.connect(to); s.start(t, Math.random()); s.stop(t + d + .05); };
    const strings = (m, t, d, v) => { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .35); g.gain.linearRampToValueAtTime(v * .8, t + d * .8); g.gain.linearRampToValueAtTime(0, t + d + .5); g.connect(bow); for (const k of [-7, 6]) osc('sawtooth', hz(m), t, d + .5, g).detune.value = k; };
    const stab = (m, t, v) => { const g = env(t, .012, v, .24); g.connect(bow); osc('sawtooth', hz(m), t, .24, g); osc('sawtooth', hz(m) * 1.006, t, .24, g); };
    const piano = (m, t, v) => { [1, 2, 3, 4.01, 5.02].forEach((k, i) => { const d = 2.8 / (1 + i * .75), g = env(t, .004, v / (1 + i * 1.5), d); osc('sine', hz(m) * k, t, d, g); g.connect(out); g.connect(send); }); hiss(t, .03, v * .25, 'bandpass', 2300, out); };
    const kick = (t, v) => { const g = env(t, .001, v, .26); osc('sine', 150, t, .26, g, 46); g.connect(drums); }, snare = (t, v) => { hiss(t, .19, v * .8, 'bandpass', 1900, drums, .6); hiss(t, .07, v * .4, 'highpass', 5200, drums); const g = env(t, .001, v * .6, .12); osc('triangle', 215, t, .12, g, 160); g.connect(drums); }, hat = (t, v, d = .04) => hiss(t, d, v, 'highpass', 7600, drums);
    const bass = (m, t, d, v) => { const g = env(t, .008, v, d), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(620, t); f.frequency.exponentialRampToValueAtTime(130, t + d); osc('sawtooth', hz(m), t, d, f); osc('sine', hz(m), t, d, g); f.connect(g); g.connect(out); };
    const CH = [[38, [50, 57, 62, 65]], [34, [50, 58, 62, 65]], [31, [50, 55, 58, 62]], [33, [49, 57, 61, 64]]]; // D minor, B flat, G minor, A: two bars each
    const NEAR = [[69, 74, 77, 81], [70, 74, 77, 82], [67, 70, 74, 79], [69, 73, 76, 81]], RUNS = [62, 64, 65, 67, 69, 70, 73, 74, 76, 77, 79, 81, 82];
    let motif = [], arp = [0, 1, 2, 1, 3, 1, 2, 1];
    const compose = () => { let i = 4 + Math.floor(Math.random() * 5); motif = [0, 3, 6, 8, 11, 14, 20, 24].filter((s, k) => !k || Math.random() < .62).map(s => { i = Math.max(1, Math.min(RUNS.length - 1, i + any([-2, -1, -1, 1, 1, 2]))); return [s, RUNS[i]]; }); }; // a new phrase every eight bars
    const step = (n, t) => {
      const i = n % 16, two = n % 32, bar = Math.floor(n / 16), part = bar % 28, k = Math.floor(bar / 2) % 4, [low, notes] = CH[k], full = part >= 12 && part < 20, beat = part >= 4 && part < 20 || part >= 22, quiet = part >= 20 && part < 22; // 4 bars alone, 8 with the beat, 8 with everything, 2 of hush, 6 more
      if (i % 2) t += DARK * .16; t += rnd(0, .004); if (n % 128 === 0) { compose(); arp = any([[0, 1, 2, 1, 3, 1, 2, 1], [0, 2, 1, 2, 3, 2, 1, 2], [3, 2, 1, 0, 3, 2, 1, 2]]); }
      if (two === 0) { notes.forEach(m => strings(m, t, DARK * 31, .0105)); if (full) strings(notes[3] + 12, t, DARK * 31, .008); if (!beat) strings(low, t, DARK * 31, .016); }
      if (full && i % 2 === 0) stab(notes[arp[i / 2]] + 12, t, i % 4 ? .013 : .02);
      if (!beat || full || part >= 24) for (const [s, m] of motif) if (two === s) { const near = s % 8 === 0 ? NEAR[k].reduce((a, b) => Math.abs(b - m) < Math.abs(a - m) ? b : a) : m === 73 && k !== 3 ? 74 : m; piano(near, t, .075); if (s === 0) piano(near - 12, t, .045); }
      if (quiet && two === 16) hiss(t, DARK * 15, .02, 'bandpass', 900, send); if (!beat) return;
      if ([0, 10, 16, 19, 26].includes(two)) kick(t, 1); if (two === 7 && Math.random() < .4) kick(t, .7);
      if (i === 4 || i === 12) snare(t, .85); if ([7, 9, 15, 23, 30].includes(two) && Math.random() < .75) snare(t, .16);
      if (i % 2 === 0) hat(t, i % 4 === 2 ? .2 : .12); else if (Math.random() < .35) hat(t, .06); if (two === 30) hat(t, .16, .22);
      if (i === 0) bass(low, t, DARK * 7, .15); if (i === 10) bass(low, t, DARK * 3, .13); if (two === 14 || two === 29) bass(low + (two === 14 ? 12 : 7), t, DARK * 2, .09);
    };
    return { step };
  }
  const play = r => [(c, out) => ({ step: r.make(RECORDS.kit(c, out)) }), 60 / r.bpm / r.per]; // the bands in records.js
  const BANDS = { soft: [makeBand, STEP], year: [makeDark, DARK], fest: play(RECORDS.sets.fest), carnival: play(RECORDS.sets.carnival) }, bands = {}; let mode = 'soft';
  function mood(m) { if (m === 'year') lift(); // changes the music, one fading into the other
    if (m === mode || !BANDS[m]) return; mode = m; if (!ctx) return; const t = ctx.currentTime; for (const k in bands) bands[k].bus.gain.setTargetAtTime(k === m ? 1 : 0, t, .4); band = bands[m] || null; if (band) { band.n = 0; band.at = t + .5; }
  }
  function tick() {
    if (!ctx || ctx.state !== 'running' || !on.music || deck) return;
    if (!band) { const bus = ctx.createGain(); bus.connect(tune); band = bands[mode] = { ...BANDS[mode][0](ctx, bus), bus, n: 0, at: ctx.currentTime + .15 }; }
    if (band.at < ctx.currentTime) band.at = ctx.currentTime + .05; // after a pause, carry on rather than rush to catch up
    while (band.at < ctx.currentTime + .5) { band.step(band.n++, band.at); band.at += BANDS[mode][1]; }
  }

  /* ---------- starting: browsers allow sound only after a click or key press ---------- */
  function wake() {
    try {
      if (!ctx) {
        ctx = new (window.AudioContext || window.webkitAudioContext)(); const top = ctx.createDynamicsCompressor(); top.threshold.value = -14; top.connect(ctx.destination);
        duck = ctx.createGain(); duck.connect(top); tune = ctx.createGain(); tune.gain.value = on.music && !deck && !aside ? .6 : 0; tune.connect(duck); fx = ctx.createGain(); fx.connect(top); fx.gain.value = on.fx ? 1 : 0;
        timer = setInterval(() => { tick(); spin(); }, 120);
      }
      if (ctx.state === 'suspended' && !document.hidden) ctx.resume().then(tick, () => {});
    } catch { ctx = null; }
  }
  for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake, { capture: true });
  document.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend().catch(() => {}); else ctx.resume().catch(() => {}); });
  let aside = false; function hold(yes) { // the music waits while something else plays instead, and its button stays as it was
    aside = yes; if (ctx && !deck) tune.gain.setTargetAtTime(on.music && !yes ? .6 : 0, ctx.currentTime, .3);
  }
  function set(what, yes) {
    on[what] = yes; try { localStorage.setItem(PREF, JSON.stringify(on)); } catch {}
    wake(); if (!ctx) return; if (what === 'music' && !yes) lift(); const t = ctx.currentTime; (what === 'music' ? tune : fx).gain.setTargetAtTime(yes ? what === 'music' ? deck || aside ? 0 : .6 : 1 : 0, t, .12); if (what === 'fx' && !yes) hush();
  }

  /* ---------- the record player: the other music stops while a record is on (records.js) ---------- */
  let deck = null; // the record that is on
  function record(id, ended) { // plays one from the start. Pressing it is asking for music, so it plays even if the game's own music is off
    const r = RECORDS.all[id]; if (!r) return false; wake(); if (!ctx) return false; lift(true); const bus = ctx.createGain(), t = ctx.currentTime + .7; bus.gain.value = RECORDS.LEVEL[id] * .85; bus.connect(duck); tune.gain.setTargetAtTime(0, ctx.currentTime, .12);
    const k = RECORDS.kit(ctx, bus); for (let i = 0; i < 9; i++) k.hiss(ctx.currentTime + .1 + i * .06, .02, .05 + .05 * Math.random(), 'bandpass', 1500 + 2500 * Math.random(), 2); k.kick(ctx.currentTime + .08, .15, 60, .08); // the needle goes down
    deck = { id, bus, step: r.make(k), n: 0, of: RECORDS.steps(r), each: 60 / r.bpm / r.per, t0: t, ended }; spin(); return true;
  }
  function spin() {
    if (!deck || !ctx || ctx.state !== 'running') return; const d = deck, now = ctx.currentTime; while (d.n < d.of && d.t0 + d.n * d.each < now + .5) { const t = d.t0 + d.n * d.each; if (t > now - .05) d.step(d.n, Math.max(t, now + .005)); d.n++; } if (d.n >= d.of && now > d.t0 + 61.5) { lift(); d.ended?.(d.id); }
  }
  function lift(quick) { // takes the needle off
    if (!deck) return; const { bus } = deck; deck = null; bus.gain.setTargetAtTime(0, ctx.currentTime, .06); setTimeout(() => bus.disconnect(), 600); if (!quick) tune.gain.setTargetAtTime(on.music && !aside ? .6 : 0, ctx.currentTime + .3, .5);
  }
  /* ---------- noises for the days out, made live as well ---------- */
  function noise(what) {
    if (!ctx || !on.fx || ctx.state !== 'running') return; const t = ctx.currentTime + .03, len = ctx.sampleRate, b = noise.b ||= (() => { const n = ctx.createBuffer(1, len, len), d = n.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1; return n; })();
    const air = (at, secs, v, f, q = .8, up = .02, type = 'bandpass', to) => { const s = ctx.createBufferSource(), l = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; s.loop = true; l.type = type; l.Q.value = q; l.frequency.setValueAtTime(f, at); if (to) l.frequency.exponentialRampToValueAtTime(to, at + secs); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + up); g.gain.setValueAtTime(v, at + Math.max(up, secs * .4)); g.gain.exponentialRampToValueAtTime(.0005, at + secs); s.connect(l); l.connect(g); g.connect(fx); s.start(at, Math.random()); s.stop(at + secs + .05); };
    const horn = (at, secs, f, v, type = 'triangle', wob = 0) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f * .94, at); o.frequency.linearRampToValueAtTime(f, at + .09); o.frequency.setValueAtTime(f, at + secs * .8); o.frequency.linearRampToValueAtTime(f * .93, at + secs + .1); if (wob) { const w = ctx.createOscillator(), h = ctx.createGain(); w.frequency.value = 6; h.gain.value = wob; w.connect(h); h.connect(o.detune); w.start(at); w.stop(at + secs + .2); } g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(v, at + .06); g.gain.setValueAtTime(v, at + secs * .85); g.gain.linearRampToValueAtTime(0, at + secs + .12); o.connect(g); g.connect(fx); o.start(at); o.stop(at + secs + .2); };
    ({ train() { for (const [at, l] of [[0, .45], [.7, 1.3]]) { for (const f of [523, 659, 784, 932]) horn(t + at, l, f, .035); air(t + at, l + .25, .05, 2400, .7, .05); } for (let i = 0; i < 22; i++) air(t + 2.3 + i * .42 - i * i * .004, .22, .07 * Math.min(1, (24 - i) / 10) * (i % 4 ? .7 : 1), 520, .7); },
      glug() { air(t, 1.5, .05, 900, 1.5, .2); for (let i = 0; i < 9; i++) pluck(230 + i * 34, t + i * .15, .14, .10, 'sine', 330 + i * 44); [659, 831].forEach((f, i) => pluck(f * 2, t + 1.7 + i * .02, .06, .5, 'sine')); },
      cheer() { air(t, 2.6, .16, 1000, .5, .35); air(t, 2.4, .08, 2300, .6, .3); for (let i = 0; i < 10; i++) horn(t + Math.random() * 1.1, .3 + Math.random() * .5, 320 + Math.random() * 420, .012, 'sawtooth', 40); }, groan() { air(t, 1.4, .09, 520, .8, .2, 'bandpass', 260); for (let i = 0; i < 7; i++) horn(t + Math.random() * .2, .8, 150 + Math.random() * 90, .014, 'sawtooth', 20); },
      beep() { for (let i = 0; i < 5; i++) pluck(1180, t + i * .9, .045, .38, 'square'); }, burner() { air(t, 1.1, .08, 480, .5, .08); }, crack() { for (let i = 0; i < 9; i++) { const at = t + (i ? .02 + Math.random() * .22 : 0); air(at, .035, i ? .10 + Math.random() * .12 : .34, 2200 + Math.random() * 4200, 2.4, .002); } pluck(190, t, .13, .09, 'triangle', 90); }, burst() { air(t, .5, .30, 900, .5, .005, 'lowpass', 120); for (let i = 0; i < 26; i++) air(t + Math.random() * .55, .03, .05 + Math.random() * .1, 2600 + Math.random() * 5200, 3, .002); for (const [i, f] of [392, 587, 784, 1175].entries()) pluck(f, t + .05 + i * .05, .08, .9, 'sine'); }, bounce() { pluck(150, t, .16, .16, 'sine', 70); },
      ufo() { const o = ctx.createOscillator(), w = ctx.createOscillator(), h = ctx.createGain(), g = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(980, t); o.frequency.exponentialRampToValueAtTime(420, t + 1.6); o.frequency.exponentialRampToValueAtTime(620, t + 3.2); w.frequency.value = 7; h.gain.value = 45; w.connect(h); h.connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.05, t + .5); g.gain.linearRampToValueAtTime(0, t + 3.6); o.connect(g); g.connect(fx); for (const x of [o, w]) { x.start(t); x.stop(t + 3.7); } },
      poof() { const s = ctx.createBufferSource(), b = ctx.createBuffer(1, ctx.sampleRate * .6, ctx.sampleRate), d = b.getChannelData(0), f = ctx.createBiquadFilter(), g = ctx.createGain(); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; s.buffer = b; f.type = 'bandpass'; f.Q.value = .7; f.frequency.setValueAtTime(1500, t); f.frequency.exponentialRampToValueAtTime(260, t + .45); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.2, t + .03); g.gain.exponentialRampToValueAtTime(.001, t + .5); s.connect(f); f.connect(g); g.connect(fx); s.start(t); },
      chime() { [784, 1047, 1319, 1568, 2093].forEach((h, i) => { const o = ctx.createOscillator(), g = ctx.createGain(), at = t + i * .075; o.frequency.value = h; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.055, at + .01); g.gain.exponentialRampToValueAtTime(.0005, at + .9); o.connect(g); g.connect(fx); o.start(at); o.stop(at + .95); }); },
      plop() { for (let i = 0; i < 7; i++) { const o = ctx.createOscillator(), g = ctx.createGain(), at = t + (i ? .16 + i * .13 : 0), h = i ? 190 + Math.random() * 260 : 420; o.frequency.setValueAtTime(i ? h : h * 1.2, at); o.frequency.exponentialRampToValueAtTime(i ? h * 1.9 : 90, at + (i ? .09 : .2)); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(i ? .07 : .24, at + .012); g.gain.exponentialRampToValueAtTime(.001, at + (i ? .12 : .28)); o.connect(g); g.connect(fx); o.start(at); o.stop(at + .32); } },
      spell() { [[196, 0], [294, .05], [392, .1], [494, .16], [587, .22], [784, .3]].forEach(([h, w]) => { for (const k of [-6, 6]) { const o = ctx.createOscillator(), g = ctx.createGain(), f = ctx.createBiquadFilter(), at = t + w; o.type = 'sawtooth'; o.frequency.value = h; o.detune.value = k; f.type = 'lowpass'; f.frequency.setValueAtTime(300, at); f.frequency.linearRampToValueAtTime(2600, at + .9); f.frequency.linearRampToValueAtTime(400, at + 2.3); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(.022, at + .5); g.gain.linearRampToValueAtTime(0, at + 2.4); o.connect(f); f.connect(g); g.connect(fx); o.start(at); o.stop(at + 2.45); } }); },
      growl() { const o = ctx.createOscillator(), a = ctx.createOscillator(), h = ctx.createGain(), g = ctx.createGain(), l = ctx.createBiquadFilter(); o.type = 'sawtooth'; o.frequency.setValueAtTime(92, t); o.frequency.linearRampToValueAtTime(58, t + 1); a.frequency.value = 27; h.gain.value = .09; a.connect(h); h.connect(g.gain); l.type = 'lowpass'; l.frequency.value = 520; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.16, t + .15); g.gain.linearRampToValueAtTime(0, t + 1.1); o.connect(l); l.connect(g); g.connect(fx); for (const x of [o, a]) { x.start(t); x.stop(t + 1.1); } } })[what]?.();
  }

  /* ---------- seeds ---------- */
  function pluck(f, t, v, d, type = 'triangle', to) { const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .005); g.gain.exponentialRampToValueAtTime(.0005, t + d); o.connect(g); g.connect(fx); o.start(t); o.stop(t + d + .03); }
  function seeds(n, bad) { // up for a win, a tumble down for a loss, two soft taps when seeds are spent
    if (!ctx || !on.fx || !n) return; const t = ctx.currentTime + .02, many = Math.min(9, 3 + Math.floor(Math.abs(n) / 8));
    if (n > 0) { const scale = [72, 74, 76, 79, 81, 84, 86, 88, 91]; for (let i = 0; i < many; i++) { pluck(hz(scale[i]), t + .3 + i * .065, .13, .32); pluck(hz(scale[i] + 12), t + .3 + i * .065, .035, .2, 'sine'); } }
    else if (bad) { [64, 60, 57, 51].forEach((m, i) => pluck(hz(m), t + i * .13, .17, .34, 'triangle', hz(m - 3))); for (let i = 0; i < many; i++) pluck(rnd(260, 520), t + .25 + i * rnd(.05, .09), .05, .06, 'square', 140); }
    else [0, .1].forEach((d, i) => pluck(i ? 392 : 523, t + d, .1, .14, 'triangle', i ? 330 : 440));
  }
  function tock(last) { if (ctx && on.fx) pluck(last ? 1320 : 990, ctx.currentTime + .01, .09, .07, 'square', last ? 1180 : 900); } // the last seconds of a bird in a big year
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
  async function didge(secs) { // a didgeridoo: one low buzzing note, with a mouth that opens and closes in a rhythm. The music goes down underneath, as for a bird
    if (!on.fx) return; wake(); if (!ctx) return; hush(true); if (ctx.state !== 'running') { try { await ctx.resume(); } catch { return; } }
    const t = ctx.currentTime + .03, end = t + secs, g = ctx.createGain(), s = ctx.createOscillator(), sub = ctx.createOscillator(), buzz = ctx.createGain(), wob = ctx.createOscillator(), wobG = ctx.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.42, t + .35); g.gain.setValueAtTime(.42, end - 1.6); g.gain.linearRampToValueAtTime(0, end); g.connect(fx);
    s.type = 'sawtooth'; sub.type = 'sine'; for (const o of [s, sub]) { o.frequency.setValueAtTime(60, t); o.frequency.exponentialRampToValueAtTime(69.3, t + .3); } wob.frequency.value = 5.5; wobG.gain.value = 9; wob.connect(wobG); wobG.connect(s.detune); s.connect(buzz); const subG = ctx.createGain(); subG.gain.value = .5; sub.connect(subG); subG.connect(g);
    const len = ctx.sampleRate, nb = ctx.createBuffer(1, len, len), nd = nb.getChannelData(0); for (let i = 0; i < len; i++) nd[i] = Math.random() * 2 - 1; const air = ctx.createBufferSource(), airG = ctx.createGain(); air.buffer = nb; air.loop = true; airG.gain.value = .035; air.connect(airG); airG.connect(buzz);
    const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 260; const lowG = ctx.createGain(); lowG.gain.value = .55; buzz.connect(low); low.connect(lowG); lowG.connect(g);
    const mouth = [[.9, 7, 320, 760], [.55, 9, 900, 1750]].map(([v, q, a, b]) => { const f = ctx.createBiquadFilter(), h = ctx.createGain(); f.type = 'bandpass'; f.Q.value = q; f.frequency.value = a; h.gain.value = v; buzz.connect(f); f.connect(h); h.connect(g); return { f: f.frequency, a, b }; });
    const BEATS = [1, .2, .55, .2, .9, .35, .7, .1]; for (let i = 0, u = t + .3; u < end - .4; i++, u += .19) { const k = BEATS[i % 8] * (i % 32 > 27 ? .3 : 1); for (const m of mouth) m.f.setTargetAtTime(m.a + (m.b - m.a) * k, u, .035); buzz.gain.setTargetAtTime(.55 + .45 * k, u, .03); if (i % 32 === 28) { s.frequency.setTargetAtTime(138.6, u, .03); s.frequency.setTargetAtTime(69.3, u + .42, .04); } } // now and then a hoot, an octave up
    for (const o of [s, sub, wob, air]) { o.start(t); o.stop(end + .05); } call = { s, g }; duck.gain.setTargetAtTime(.18, t, .15); s.onended = () => { if (call?.s === s) { call = null; duck.gain.setTargetAtTime(1, ctx.currentTime, .6); } };
  }
  return { on, set, hold, wake, record, lift, noise, get deck() { return deck && { id: deck.id, at: Math.max(0, ctx.currentTime - deck.t0) }; }, seeds, tock, prize, bird, didge, hush, has, bytes, mood, makeBand, makeDark, STEP, DARK, get playing() { return mode; }, get state() { return ctx?.state; }, get calling() { return !!call; } };
})();
