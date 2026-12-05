// Synthesized Web Audio sound effects (no external audio assets required).
let ctx = null;

function getCtx() {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) ctx = new AudioCtx();
  }
  if (ctx && ctx.state === 'suspended') {
    ctx.resume().catch(() => {});
  }
  return ctx;
}

function playTone(freq, duration, type = 'sine', gainVal = 0.08, delay = 0) {
  const c = getCtx();
  if (!c) return;
  const now = c.currentTime + delay;
  const osc = c.createOscillator();
  const gain = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainVal, now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(gain);
  gain.connect(c.destination);
  osc.start(now);
  osc.stop(now + duration + 0.02);
}

export function playStepSound(step, isLast) {
  if (!step) return;
  if (isLast) {
    // Celebratory sorted/complete chord arpeggio
    playTone(523.25, 0.14, 'triangle', 0.09, 0);
    playTone(659.25, 0.14, 'triangle', 0.09, 0.07);
    playTone(783.99, 0.16, 'triangle', 0.09, 0.14);
    playTone(1046.5, 0.28, 'triangle', 0.1, 0.21);
    return;
  }
  if (step.swap && step.swap.length > 0) {
    // Swap sound: energetic two-note pop
    playTone(392, 0.08, 'triangle', 0.08, 0);
    playTone(587.33, 0.11, 'triangle', 0.09, 0.05);
    return;
  }
  if ((step.active && step.active.length > 0) || (step.edges && step.edges.length > 0)) {
    // Compare / look sound: crisp soft marimba-like tick
    const base = 440 + ((step.active && step.active[0] ? step.active[0] : 0) % 8) * 28;
    playTone(base, 0.07, 'sine', 0.06, 0);
    return;
  }
  playTone(330, 0.045, 'sine', 0.035, 0);
}
