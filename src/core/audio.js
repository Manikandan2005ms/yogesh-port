// All sound is synthesised, so there is nothing to download or license.
export function createAudio() {
  let ctx, master, engine, roll, wind, music, noiseBuf, on = false, started = false;
  const t = () => ctx.currentTime;
  const gain = (v, to = master) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g; };
  const filter = (type, f, to, q = 0.7) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const osc = (type, f, to) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; o.connect(to); o.start(); return o; };
  const loop = (to) => { const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true; s.connect(to); s.start(); return s; };

  function burst(freq, dur, vol, type = 'lowpass', q = 0.8) {
    const g = gain(0), f = filter(type, freq, g, q), s = ctx.createBufferSource(); s.buffer = noiseBuf; s.connect(f);
    g.gain.setValueAtTime(vol, t()); g.gain.exponentialRampToValueAtTime(0.0001, t() + dur); s.start(t(), Math.random()); s.stop(t() + dur);
  }
  function tone(f0, f1, dur, vol, type = 'sine', at = 0, to = master) {
    const g = gain(0, to), o = ctx.createOscillator(), T = t() + at; o.type = type; o.frequency.setValueAtTime(f0, T); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, T + dur); o.connect(g);
    g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(vol, T + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, T + dur); o.start(T); o.stop(T + dur + 0.02);
  }

  // Slow plucked phrases in Mohanam, a five-note Carnatic raga, over a tanpura-like drone.
  const SCALE = [0, 2, 4, 7, 9, 12, 14, 16]; let note = 3, next = 0;
  function pluck(semi, at, vol) {
    const f = 196 * 2 ** (semi / 12), g = gain(0, music), lp = filter('lowpass', f * 7, g), T = t() + at;
    lp.frequency.setValueAtTime(f * 8, T); lp.frequency.exponentialRampToValueAtTime(f * 1.5, T + 0.9);
    for (const [type, d, v] of [['triangle', 0, 1], ['sawtooth', 5, 0.22]]) { const o = ctx.createOscillator(), og = gain(v, lp); o.type = type; o.detune.value = d; o.frequency.setValueAtTime(f * 1.012, T); o.frequency.exponentialRampToValueAtTime(f, T + 0.07); o.connect(og); o.start(T); o.stop(T + 1.9); }
    g.gain.setValueAtTime(0.0001, T); g.gain.exponentialRampToValueAtTime(vol, T + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, T + 1.8);
  }

  const api = {
    get on() { return on; },
    start(enabled = true) {
      if (!started) {
        try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
        started = true;
        master = ctx.createGain(); master.gain.value = 0; const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
        noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        const eg = gain(0), lp = filter('lowpass', 300, eg, 1.2); engine = { g: eg, lp, a: osc('sawtooth', 42, lp), b: osc('square', 21, gain(0.5, lp)), c: osc('triangle', 84, gain(0.6, lp)) };
        const rg = gain(0); roll = { g: rg, f: filter('bandpass', 420, rg, 0.5) }; loop(roll.f);
        const wg = gain(0.012); wind = { g: wg, f: filter('lowpass', 480, wg) }; loop(wind.f);
        music = gain(0.5); const dg = gain(0.014, music); osc('triangle', 98, dg); osc('triangle', 98.4, dg); osc('sine', 147, dg);
      }
      api.set(enabled);
    },
    set(v) { on = v; if (!started) return; if (v) ctx.resume(); master.gain.cancelScheduledValues(t()); master.gain.setTargetAtTime(v && !document.hidden ? 0.8 : 0, t(), 0.08); },
    update(v, input, dt) {
      if (!started || !on) return;
      const s = Math.abs(v.speed), gear = s % 8.5, rpm = 38 + gear * 5.2 + s * 1.5 + (input.throttle ? 12 : 0) + (v.grounded ? 0 : 26);
      for (const [o, m] of [[engine.a, 1], [engine.b, 0.5], [engine.c, 2]]) o.frequency.setTargetAtTime(rpm * m, t(), 0.06);
      engine.lp.frequency.setTargetAtTime(220 + s * 34 + (input.throttle ? 260 : 0), t(), 0.08); engine.g.gain.setTargetAtTime(0.035 + (input.throttle ? 0.035 : 0) + (input.boost && input.throttle ? 0.02 : 0), t(), 0.08);
      roll.g.gain.setTargetAtTime(v.grounded ? Math.min(0.11, s * 0.0055 + v.slip * 0.022) : 0, t(), 0.07); roll.f.frequency.setTargetAtTime(300 + s * 28 + v.slip * 90, t(), 0.07);
      next -= dt;
      if (next <= 0) {
        const n = 2 + Math.floor(Math.random() * 5); let at = 0;
        for (let i = 0; i < n; i++) { note = Math.max(0, Math.min(SCALE.length - 1, note + Math.floor(Math.random() * 5) - 2)); pluck(SCALE[note], at, 0.1); at += [0.3, 0.3, 0.6, 0.45][Math.floor(Math.random() * 4)]; }
        next = at + 1.4 + Math.random() * 2.6;
      }
    },
    hit(kind, power) {
      if (!started || !on) return; const v = Math.min(1, power / 12) * 0.5, r = 0.85 + Math.random() * 0.35;
      if (kind === 'metal') { tone(680 * r, 640 * r, 0.5, v * 0.3, 'triangle'); tone(1510 * r, 1480 * r, 0.3, v * 0.16); burst(2400, 0.08, v * 0.5, 'bandpass'); }
      else if (kind === 'wood') { tone(240 * r, 130 * r, 0.12, v * 0.8, 'triangle'); burst(900 * r, 0.07, v * 0.7); }
      else if (kind === 'stone') { tone(130 * r, 62, 0.2, v, 'sine'); burst(420, 0.16, v); }
      else if (kind === 'car') { tone(95, 42, 0.26, v * 1.2); burst(1300, 0.2, v); }
      else burst(700 * r, 0.08, v * 0.6);
    },
    jump() { if (on && started) { burst(1900, 0.22, 0.16, 'bandpass'); tone(150, 330, 0.18, 0.1, 'triangle'); } },
    splash() { if (on && started) { burst(1500, 0.7, 0.4, 'bandpass', 0.4); burst(420, 0.5, 0.35); } },
    honk(k = 1, d = 0) { if (on && started) for (const [f, a] of [[415, 0], [523, 0], [415, 0.24], [523, 0.24]]) { const lp = filter('lowpass', 2200, master); tone(f * k, f * k, a ? 0.34 : 0.16, d ? 0.06 : 0.12, 'sawtooth', a + d, lp); } },
    leave() { if (on && started) { tone(420, 60, 1.1, 0.2, 'sine'); burst(900, 1.1, 0.12, 'bandpass', 0.5); [16, 12, 7, 0].forEach((s, i) => pluck(s, i * 0.11, 0.1)); } },
    swap() { if (on && started) { burst(2600, 0.18, 0.14, 'bandpass'); tone(330, 660, 0.14, 0.09, 'triangle'); tone(880, 880, 0.2, 0.06, 'triangle', 0.1); } },
    rumble(s = 6) { if (!on || !started) return; const g = gain(0), f = filter('lowpass', 260, g, 0.7), n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true; n.connect(f); g.gain.setValueAtTime(0.0001, t()); g.gain.exponentialRampToValueAtTime(0.5, t() + 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t() + s); f.frequency.setValueAtTime(180, t()); f.frequency.linearRampToValueAtTime(520, t() + s * 0.5); n.start(); n.stop(t() + s); },
    click() { if (on && started) tone(620, 880, 0.07, 0.09, 'triangle'); },
    open() { if (on && started) { tone(392, 392, 0.18, 0.08, 'triangle'); tone(587, 587, 0.26, 0.08, 'triangle', 0.07); } },
    beep(high) { if (on && started) tone(high ? 880 : 440, high ? 880 : 440, high ? 0.5 : 0.16, 0.14, 'square', 0, filter('lowpass', 1800, master)); },
    chime() { if (on && started) [0, 4, 7, 12].forEach((s, i) => tone(523 * 2 ** (s / 12), 523 * 2 ** (s / 12), 0.5, 0.1, 'triangle', i * 0.085)); },
    cheer() { if (on && started) for (let i = 0; i < 14; i++) { const f = 320 + Math.random() * 420; tone(f, f * 1.5, 0.5 + Math.random() * 0.8, 0.018, 'sawtooth', Math.random() * 0.4, filter('bandpass', 1100, master, 1.5)); } },
    reveal() { if (on && started) { tone(70, 280, 1.6, 0.22, 'sine'); burst(800, 1.8, 0.12, 'bandpass', 0.5); [0, 7, 12, 16].forEach((s, i) => pluck(s, 0.25 + i * 0.13, 0.12)); } },
  };
  document.addEventListener('visibilitychange', () => started && api.set(on));
  return api;
}
