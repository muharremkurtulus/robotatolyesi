/* Ses motoru: tüm sesler WebAudio ile üretilir (dosya gerekmez) */
window.RS = window.RS || {};
RS.Audio = (function () {
  let ctx = null, master = null, muted = false;
  let hum = null;

  function ac() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.45;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type = 'sine', vol = 0.3, when = 0, slideTo = null) {
    const c = ac(); if (!c || muted) return;
    const t = c.currentTime + when;
    const o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  function noise(dur, vol = 0.3, when = 0, filterFreq = 1200) {
    const c = ac(); if (!c || muted) return;
    const t = c.currentTime + when;
    const len = Math.floor(c.sampleRate * dur);
    const buf = c.createBuffer(1, len, c.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const s = c.createBufferSource(); s.buffer = buf;
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filterFreq;
    const g = c.createGain(); g.gain.value = vol;
    s.connect(f); f.connect(g); g.connect(master); s.start(t);
  }

  const ui = {
    click() { tone(900, 0.05, 'square', 0.06); },
    pick() { tone(520, 0.07, 'triangle', 0.18); tone(780, 0.07, 'triangle', 0.14, 0.05); },
    snap() { noise(0.05, 0.35, 0, 3000); tone(260, 0.07, 'square', 0.18, 0.01); tone(1200, 0.06, 'triangle', 0.12, 0.04); },
    drop() { tone(420, 0.06, 'triangle', 0.15); tone(620, 0.08, 'triangle', 0.12, 0.04); },
    wrong() { tone(220, 0.18, 'sawtooth', 0.12); tone(160, 0.26, 'sawtooth', 0.12, 0.12); },
    trash() { noise(0.18, 0.25, 0, 900); tone(300, 0.15, 'triangle', 0.1, 0, 120); },
    bump() { noise(0.22, 0.6, 0, 500); tone(110, 0.2, 'sine', 0.4, 0, 60); },
    success() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.22, 'triangle', 0.22, i * 0.1)); },
    buildDone() { [392, 523, 659, 784, 659, 784, 1047].forEach((f, i) => tone(f, 0.2, 'square', 0.1, i * 0.11)); },
    fail() { [440, 392, 330, 262].forEach((f, i) => tone(f, 0.22, 'triangle', 0.18, i * 0.15)); },
    whoosh() { noise(0.3, 0.12, 0, 2500); }
  };

  /* Program bloklarının çaldığı sesler */
  const program = {
    bip() { tone(1000, 0.15, 'square', 0.15); },
    korna() { tone(392, 0.35, 'sawtooth', 0.15); tone(494, 0.35, 'sawtooth', 0.12); },
    robot() { [600, 300, 800, 400, 700].forEach((f, i) => tone(f, 0.08, 'square', 0.12, i * 0.08)); },
    zafer() { ui.success(); },
    lazer() { tone(1800, 0.3, 'sawtooth', 0.12, 0, 200); },
    kedi() { tone(700, 0.35, 'triangle', 0.18, 0, 1100); tone(1100, 0.3, 'triangle', 0.12, 0.3, 600); },
    alarm() { for (let i = 0; i < 4; i++) { tone(880, 0.12, 'square', 0.12, i * 0.25); tone(660, 0.12, 'square', 0.12, i * 0.25 + 0.12); } },
    davul() { noise(0.12, 0.6, 0, 300); noise(0.08, 0.3, 0.25, 4000); noise(0.12, 0.6, 0.5, 300); }
  };

  function setMotor(level) {
    const c = ac(); if (!c) return;
    if (!hum) {
      const o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
      o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 600;
      g.gain.value = 0;
      o.connect(f); o2.connect(f); f.connect(g); g.connect(master);
      o.start(); o2.start();
      hum = { o, o2, g };
    }
    const v = muted ? 0 : Math.min(1, Math.abs(level));
    hum.g.gain.setTargetAtTime(v * 0.05, c.currentTime, 0.05);
    hum.o.frequency.setTargetAtTime(60 + v * 90, c.currentTime, 0.05);
    hum.o2.frequency.setTargetAtTime(120 + v * 180, c.currentTime, 0.05);
  }

  return {
    ui, program, setMotor, unlock: ac,
    toggle() { muted = !muted; if (muted) setMotor(0); return !muted; },
    get muted() { return muted; }
  };
})();
