// Synthesised sound effects with plain WebAudio oscillators — no audio files,
// no network. Each effect is a tiny envelope so the game stays quiet to load.
export function makeSounds(state) {
  let ctx = null;
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, dur, type, vol, when = 0, slideTo = null) {
    if (state.muted) return;
    const ac = ensure();
    if (!ac) return;
    const t0 = ac.currentTime + when;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0.0001, t0);
    gain.gain.exponentialRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }
  return {
    click() { tone(660, 0.07, 'triangle', 0.12); },
    error() { tone(160, 0.16, 'square', 0.08, 0, 110); },
    build() { tone(220, 0.1, 'triangle', 0.14); tone(330, 0.12, 'triangle', 0.14, 0.08); },
    coin() { tone(988, 0.09, 'sine', 0.1); tone(1319, 0.14, 'sine', 0.1, 0.07); },
    day() { tone(523, 0.12, 'sine', 0.1); tone(659, 0.12, 'sine', 0.1, 0.1); tone(784, 0.2, 'sine', 0.1, 0.2); },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.12, i * 0.13));
    },
  };
}
