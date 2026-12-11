let context;
let noise;
let enabled = true;

const sounds = {
  jump: { tones: [[230, 510, .19, .14]], air: [.19, 1300, .11], pulse: 18 },
  land: { tones: [[98, 43, .115, .20]], air: [.10, 400, .10], pulse: 11 },
  turn: { air: [.13, 1050, .10], pulse: 8 },
  spark: { tones: [[740, 950, .11, .085], [980, 1400, .13, .065, .045]], pulse: 22 },
  crash: { tones: [[110, 28, .33, .23]], air: [.29, 570, .14], pulse: [60, 35, 75] },
  checkpoint: { tones: [[392, 490, .18, .14], [523, 660, .22, .12, .105]], pulse: [25, 45, 35] },
  win: { tones: [[392, 440, .18, .11], [523, 587, .20, .11, .1], [784, 880, .33, .13, .2]], pulse: [35, 55, 35, 55, 85] },
};

export function unlockSound() {
  if (!enabled) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  try {
    context ??= new Audio();
    if (context.state !== 'running') context.resume().catch(() => {});
  } catch {
    // Controls stay playable if the browser declines audio.
  }
}

export function toggleSound() {
  enabled = !enabled;
  unlockSound();
  return enabled;
}

function envelope(source, output, at, duration, volume) {
  const gain = context.createGain();
  gain.gain.setValueAtTime(.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + .014);
  gain.gain.exponentialRampToValueAtTime(.0001, at + duration);
  source.connect(gain).connect(output);
}

export function feedback(event) {
  const { tones = [], air, pulse } = sounds[event];
  navigator.vibrate?.(pulse);
  if (!enabled || context?.state !== 'running') return;
  const now = context.currentTime;
  tones.forEach(([from, to, duration, volume, delay = 0]) => {
    const at = now + delay;
    const osc = context.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(from, at);
    osc.frequency.exponentialRampToValueAtTime(to, at + duration);
    envelope(osc, context.destination, at, duration, volume);
    osc.start(at);
    osc.stop(at + duration);
  });
  if (!air) return;
  const [duration, frequency, volume] = air;
  if (!noise) {
    noise = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
  }
  const hiss = context.createBufferSource();
  hiss.buffer = noise;
  const filter = context.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(frequency, now);
  filter.frequency.exponentialRampToValueAtTime(frequency * .45, now + duration);
  hiss.connect(filter);
  envelope(filter, context.destination, now, duration, volume);
  hiss.start(now, Math.random() * .4);
  hiss.stop(now + duration);
}
