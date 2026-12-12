/* Chump Change sound: original synth beat + sound effects (Web Audio, no files).
   Off by default. One button turns music + effects on/off. */
(() => {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { window.CC_SFX = () => {}; return; }
  const store = window.CC_STORE || { get: (k, d) => d, set() {} };
  let ctx, master, musicBus, sfxBus, noiseBuf, on = false, timer = null, step = 0, nextT = 0;
  const BPM = 104, S16 = 60 / BPM / 4;

  function init() {
    if (ctx) return;
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
    master = ctx.createGain(); master.gain.value = 0.9; master.connect(comp); comp.connect(ctx.destination);
    musicBus = ctx.createGain(); musicBus.gain.value = 0; musicBus.connect(master);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const hz = n => 440 * Math.pow(2, (n - 69) / 12);

  function tone(t, { f, f2, type = 'square', dur = 0.12, vol = 0.2, bus, cut, q = 1 }) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type;
    o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (cut) { const fl = ctx.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = cut; fl.Q.value = q; o.connect(fl); node = fl; }
    node.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(t, { dur = 0.05, vol = 0.2, type = 'highpass', f = 7000, bus, f2 }) {
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; fl.type = type; fl.frequency.setValueAtTime(f, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(fl); fl.connect(g); g.connect(bus || sfxBus); s.start(t); s.stop(t + dur + 0.02);
  }

  /* ---- the beat: Am - F - C - G, funky lounge ---- */
  const CH = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
  const ROOT = [45, 41, 48, 43];
  const BASS = [0, null, 12, null, 0, null, 7, 0, null, 0, 12, null, 7, null, 10, null];
  const LEAD = [76, null, 74, 72, null, 69, null, 72, 74, null, 76, null, 79, null, 76, null];
  function playStep(s, t) {
    const bar = Math.floor(s / 16) % 4, i = s % 16, phrase = Math.floor(s / 64) % 2, mb = musicBus;
    if (i % 4 === 0) tone(t, { f: 150, f2: 40, type: 'sine', dur: 0.22, vol: 0.9, bus: mb });
    if (i === 4 || i === 12) { noise(t, { dur: 0.16, vol: 0.35, type: 'bandpass', f: 1800, bus: mb }); tone(t, { f: 220, f2: 140, type: 'triangle', dur: 0.08, vol: 0.2, bus: mb }); }
    if (i % 2 === 1) noise(t, { dur: i % 4 === 3 ? 0.07 : 0.03, vol: 0.12, f: 8000, bus: mb });
    const b = BASS[i]; if (b !== null) tone(t, { f: hz(ROOT[bar] - 12 + b), type: 'sawtooth', dur: S16 * 1.6, vol: 0.32, cut: 520, q: 6, bus: mb });
    if (i === 2 || i === 7 || i === 10 || i === 15) CH[bar].forEach(n => tone(t, { f: hz(n), type: 'triangle', dur: S16 * 1.3, vol: 0.07, cut: 2400, bus: mb }));
    if (phrase === 1 && bar >= 2) { const l = LEAD[i]; if (l) tone(t, { f: hz(l - (bar === 3 ? 2 : 0)), type: 'square', dur: S16 * 1.8, vol: 0.06, cut: 3200, bus: mb }); }
    if (i === 0 && bar === 0 && phrase === 0) [84, 88, 91].forEach((n, k) => tone(t + k * 0.05, { f: hz(n), type: 'square', dur: 0.1, vol: 0.05, bus: mb }));
  }
  function sched() {
    while (nextT < ctx.currentTime + 0.12) { playStep(step, nextT); step++; nextT += S16; }
  }
  function startMusic() {
    init(); ctx.resume();
    musicBus.gain.cancelScheduledValues(ctx.currentTime); musicBus.gain.setTargetAtTime(0.42, ctx.currentTime, 0.4);
    if (!timer) { step = 0; nextT = ctx.currentTime + 0.06; timer = setInterval(sched, 25); }
  }
  function stopMusic() {
    if (!ctx) return;
    musicBus.gain.setTargetAtTime(0, ctx.currentTime, 0.15);
    setTimeout(() => { if (!on) { clearInterval(timer); timer = null; } }, 600);
  }

  /* ---- sound effects ---- */
  const FX = {
    coin(t) { tone(t, { f: hz(88), dur: 0.07, vol: 0.18 }); tone(t + 0.07, { f: hz(95), dur: 0.22, vol: 0.18 }); },
    click(t) { tone(t, { f: 900, f2: 500, type: 'triangle', dur: 0.05, vol: 0.2 }); },
    whoosh(t) { noise(t, { dur: 0.3, vol: 0.3, type: 'bandpass', f: 400, f2: 3500 }); },
    tick(t) { tone(t, { f: 1500, type: 'square', dur: 0.02, vol: 0.05 }); },
    right(t) { [72, 76, 79, 84].forEach((n, k) => tone(t + k * 0.07, { f: hz(n), dur: 0.16, vol: 0.16 })); },
    wrong(t) { tone(t, { f: 300, f2: 120, type: 'sawtooth', dur: 0.4, vol: 0.14, cut: 900 }); },
    win(t) { [72, 76, 79, 84, 88, 91, 96].forEach((n, k) => tone(t + k * 0.06, { f: hz(n), dur: 0.2, vol: 0.14 })); noise(t + 0.4, { dur: 0.6, vol: 0.15, f: 6000 }); },
    big(t) { for (let k = 0; k < 12; k++) FX.coin(t + k * 0.08); FX.win(t + 0.2); },
    slide(t) { tone(t, { f: 600 + Math.random() * 300, type: 'sine', dur: 0.04, vol: 0.08 }); },
  };
  let lastFx = {};
  function sfx(name) {
    if (!on || !ctx || !FX[name]) return;
    const now = performance.now(); if (now - (lastFx[name] || 0) < 35) return; lastFx[name] = now;
    FX[name](ctx.currentTime + 0.005);
  }
  window.CC_SFX = sfx;

  /* ---- button ---- */
  function setOn(v, save = true) {
    on = v; if (save) store.set('cc_sound', v);
    btn.classList.toggle('on', v); btn.setAttribute('aria-pressed', v);
    btn.querySelector('.snd-lab').textContent = v ? 'Sound on' : 'Sound off';
    if (v) { startMusic(); setTimeout(() => sfx('coin'), 80); } else stopMusic();
  }
  const btn = document.createElement('button');
  btn.className = 'snd'; btn.type = 'button'; btn.setAttribute('aria-pressed', 'false'); btn.setAttribute('aria-label', 'Toggle music and sound effects');
  btn.innerHTML = '<span class="eq" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span class="snd-ico" aria-hidden="true">🎵</span><span class="snd-lab">Sound off</span>';
  btn.addEventListener('click', e => { e.stopPropagation(); setOn(!on); });
  const place = () => {
    const dock = document.getElementById('soundDock');
    if (!dock) return false;
    btn.classList.add('in-dock');
    dock.appendChild(btn);
    return true;
  };
  const mount = () => {
    if (!place()) document.addEventListener('cc-chrome', () => place(), { once: true });
    // Returning visitors who left sound on: resume on first tap (browsers block autoplay).
    if (store.get('cc_sound', false)) {
      const go = () => { if (!on) setOn(true, false); removeEventListener('pointerdown', go, true); };
      addEventListener('pointerdown', go, true);
    }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();

  /* site-wide click sounds */
  document.addEventListener('click', e => {
    if (!on) return;
    const el = e.target.closest('a,button,summary,input[type=checkbox]');
    if (!el || el === btn) return;
    if (el.matches('.go,.cta,.big,.broke,.tr-go,.spin-btn')) sfx('coin');
    else if (el.matches('.tr-check')) sfx('coin');
    else sfx('click');
  }, true);
  document.addEventListener('visibilitychange', () => {
    if (!ctx || !on) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });
})();
