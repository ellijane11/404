// All sound is generated live with the Web Audio API. It is silent until the visitor turns it on.
const Sound = (() => {
  let ac, master, noise, tensionGain, on = false, level = 0, timer, beatTimer;
  const rand = (a, b) => a + Math.random() * (b - a);

  function osc(type, freq, out) {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.connect(out);
    return o;
  }
  function gain(value, out) {
    const g = ac.createGain();
    g.gain.value = value;
    g.connect(out);
    return g;
  }
  function filter(type, freq, q, out) {
    const f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    f.connect(out);
    return f;
  }
  function panned(pan) {
    const p = ac.createStereoPanner();
    p.pan.value = pan;
    p.connect(master);
    return p;
  }
  // A gain node that fades in to a peak and back out
  function envelope(out, peak, start, attack, length) {
    const g = gain(0.0001, out);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(peak, start + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, start + length);
    return g;
  }
  function burst(type, freq, q, peak, attack, length, pan = 0, delay = 0) {
    const t = ac.currentTime + delay;
    const s = ac.createBufferSource();
    s.buffer = noise;
    s.connect(filter(type, freq, q, envelope(panned(pan), peak, t, attack, length)));
    s.start(t, rand(0, 1));
    s.stop(t + length + 0.05);
  }
  function tone(type, from, to, peak, attack, length, pan = 0, delay = 0) {
    const t = ac.currentTime + delay;
    const o = osc(type, from, envelope(panned(pan), peak, t, attack, length));
    o.frequency.exponentialRampToValueAtTime(to, t + length);
    o.start(t);
    o.stop(t + length + 0.05);
  }

  function setup() {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = gain(0.8, ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 3, ac.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;

    // Low drone with a slow tape-like wobble
    const low = filter("lowpass", 220, 1, gain(0.16, master));
    const wobble = gain(14, low);
    wobble.disconnect();
    const lfo = osc("sine", 0.23, wobble);
    [["sine", 48], ["sine", 50.7], ["triangle", 96.4], ["sawtooth", 33]].forEach(([type, f]) => {
      const o = osc(type, f, low);
      wobble.connect(o.detune);
      o.start();
    });
    lfo.start();

    // Tape hiss
    const hiss = ac.createBufferSource();
    hiss.buffer = noise;
    hiss.loop = true;
    hiss.connect(filter("bandpass", 3800, 0.5, gain(0.018, master)));
    hiss.start();

    // Moving air that swells and falls
    const wind = ac.createBufferSource();
    wind.buffer = noise;
    wind.loop = true;
    const windLevel = gain(0.07, master);
    wind.connect(filter("lowpass", 380, 0.7, windLevel));
    const swell = osc("sine", 0.09, gain(0.045, windLevel.gain));
    wind.start();
    swell.start();

    // Thin rising tone as the match runs down
    tensionGain = gain(0, master);
    [1187, 1259].forEach((f) => osc("sine", f, tensionGain).start());
  }

  const events = {
    creak(pan) {
      for (let i = 0; i < 5; i++) tone("sawtooth", rand(90, 170), rand(70, 210), 0.07, 0.03, rand(0.12, 0.3), pan, i * rand(0.09, 0.16));
    },
    breath(pan) {
      burst("bandpass", 650, 1.2, 0.2, 0.7, 1.3, pan);
      burst("bandpass", 430, 1.2, 0.26, 0.4, 1.8, pan, 1.5);
    },
    steps(pan) {
      for (let i = 0; i < 5; i++) burst("lowpass", 170, 1, 0.55, 0.01, 0.28, pan * (1 - i * 0.4), i * rand(0.55, 0.75));
    },
    numbers(pan) { // a broken broadcast made of tones
      for (let i = 0; i < 7; i++) {
        const f = [392, 415, 466, 311][Math.floor(Math.random() * 4)];
        tone("square", f, f * 0.985, 0.025, 0.04, 0.42, pan, i * 0.6);
      }
      burst("highpass", 2500, 0.7, 0.03, 0.5, 4.6, pan);
    },
    drip(pan) { tone("sine", 1500, 420, 0.1, 0.005, 0.16, pan); },
    knock(pan) {
      [0, 0.42, 0.84].forEach((d) => tone("sine", 130, 55, 0.35, 0.005, 0.22, pan, d));
    },
    earBreath(pan) { // slow, close breathing in one ear
      for (let i = 0; i < 3; i++) {
        const d = i * 2.7;
        burst("bandpass", 1100, 0.9, 0.22, 0.8, 1.05, pan, d);
        burst("bandpass", 520, 0.8, 0.5, 0.2, 1.4, pan, d + 1.15);
        burst("lowpass", 240, 0.7, 0.35, 0.25, 1.3, pan, d + 1.15);
      }
    },
    scratch(pan) { // a nail dragged across plaster
      [0, 0.32, 0.7].forEach((d) => burst("bandpass", rand(1800, 2800), 3, 0.3, 0.04, 0.26, pan, d));
    },
    tap(pan) { tone("sine", 190, 80, 0.45, 0.004, 0.16, pan); burst("lowpass", 700, 1, 0.2, 0.004, 0.1, pan); },
    slowKnock(pan) {
      [0, 0.95, 1.9].forEach((d) => tone("sine", 95, 40, 0.6, 0.006, 0.4, pan, d));
    },
    shuffle(pan) {
      [0, 0.28].forEach((d) => burst("lowpass", 520, 0.8, 0.2, 0.03, 0.22, pan, d));
    },
  };

  // Random sounds with long, uneven silences between them
  function schedule() {
    timer = setTimeout(() => {
      if (on && !document.hidden) {
        const names = Object.keys(events).filter((n) => !["shuffle", "scratch", "tap", "slowKnock"].includes(n));
        events[names[Math.floor(Math.random() * names.length)]](rand(-1, 1));
      }
      schedule();
    }, rand(6000, 17000));
  }
  function heartbeat() {
    beatTimer = setTimeout(() => {
      if (on && !document.hidden && level > 0.25) {
        tone("sine", 72, 40, 0.5 * level, 0.01, 0.16);
        tone("sine", 62, 36, 0.35 * level, 0.01, 0.16, 0, 0.22);
      }
      heartbeat();
    }, 1150 - level * 500);
  }

  document.addEventListener("visibilitychange", () => {
    if (!ac || !on) return;
    if (document.hidden) ac.suspend();
    else ac.resume();
  });

  return {
    toggle() {
      if (!ac) {
        try { setup(); } catch { return false; }
      }
      on = !on;
      if (on) {
        ac.resume();
        schedule();
        heartbeat();
        events.creak(rand(-1, 1));
      } else {
        clearTimeout(timer);
        clearTimeout(beatTimer);
        ac.suspend();
      }
      return on;
    },
    tension(value) {
      level = value;
      if (on) tensionGain.gain.setTargetAtTime(value * value * 0.022, ac.currentTime, 0.2);
    },
    strike(caught) {
      if (!on) return;
      burst("highpass", 2200, 0.8, 0.35, 0.01, 0.22);
      if (caught) burst("bandpass", 900, 0.6, 0.18, 0.08, 0.9, 0, 0.14);
    },
    out() { // the hiss of the dying match, then a rush of cold air
      if (!on) return;
      burst("highpass", 3200, 0.7, 0.2, 0.02, 0.7);
      burst("bandpass", 600, 0.6, 0.4, 0.5, 1.8, 0, 0.1);
    },
    sting(pan) {
      if (!on) return;
      tone("sawtooth", 180, 41, 0.2, 0.05, 1.6, pan);
      burst("bandpass", 300, 2, 0.25, 0.1, 1.2, pan);
    },
    event(name, pan) { if (on) events[name](pan); },
  };
})();
