// audio.js — procedural WebAudio sounds only, no audio files.
// Every sound is a few oscillators / noise bursts shaped by hand.
// The context is created on the first user gesture (browsers block
// audio before one), and M toggles mute.
var TE = window.TE || (window.TE = {});

TE.audio = (function () {
  let ctx = null;
  let muted = false;
  let stepTimer = 0;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    gain.gain.setValueAtTime(vol || 0.15, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    osc.connect(gain).connect(c.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  }

  function noiseBurst(dur, vol, lowpass) {
    if (muted) return;
    const c = ensure();
    if (!c) return;
    const t0 = c.currentTime;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = lowpass || 1200;
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol || 0.2, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
    src.connect(filter).connect(gain).connect(c.destination);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
    isMuted() { return muted; },

    // The turkey's gobble when the run starts: three quick descending clucks.
    gobble() {
      tone(420, 0.09, "square", 0.12, 260);
      setTimeout(() => tone(380, 0.09, "square", 0.12, 240), 110);
      setTimeout(() => tone(520, 0.16, "square", 0.14, 200), 220);
    },
    // Soft footstep tick while running on the ground.
    step() {
      stepTimer += 1;
      noiseBurst(0.05, 0.05, 700);
    },
    // Spotted sting, polished: a rising three-note alarm over a low
    // thud — the farmer has seen you and the chase is on.
    alarm() {
      tone(659, 0.1, "sawtooth", 0.14, 659);
      setTimeout(() => tone(880, 0.12, "sawtooth", 0.14, 880), 110);
      setTimeout(() => tone(1175, 0.2, "sawtooth", 0.14, 880), 230);
      setTimeout(() => tone(140, 0.18, "sine", 0.2, 70), 230);
    },
    // Sizzle near the oven: bright crackling fat, short so the game
    // can repeat it while the turkey is close to the heat.
    sizzle() {
      noiseBurst(0.22, 0.05, 5200);
    },
    // Short refused buzz — hiding blocked while the farmer is on you.
    deny() {
      tone(180, 0.12, "square", 0.12, 140);
    },
    // Soft rustle of hay when the turkey ducks into a haystack.
    rustle() {
      noiseBurst(0.25, 0.12, 900);
    },
    // Dull thud when the turkey is hit.
    thud() {
      noiseBurst(0.18, 0.3, 400);
      tone(90, 0.2, "sine", 0.25, 45);
    },
    // Dash whoosh (v4): a quick rising sweep, over in a third of
    // a second like the burst itself.
    dash() {
      noiseBurst(0.3, 0.16, 2400);
      tone(300, 0.14, "sine", 0.1, 900);
    },
    // Bright corn pickup blip.
    pickup() {
      tone(660, 0.07, "sine", 0.12, 990);
    },
    // Short victory jingle on escape: C E G C up the scale.
    jingle() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((f, i) => setTimeout(() => tone(f, 0.22, "triangle", 0.16), i * 130));
    },
    // Low sad slide for being caught.
    caughtSting() {
      tone(392, 0.5, "sawtooth", 0.12, 130);
    },
  };
})();
