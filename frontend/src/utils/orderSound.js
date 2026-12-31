const SOUND_STORAGE_KEY = 'admin-order-sound-enabled';
const ORDER_TUNE_STORAGE_KEY = 'admin-order-sound-tune';
const CALL_TUNE_STORAGE_KEY = 'admin-call-sound-tune';

export const ORDER_TUNES = [
  {
    id: 'classic-chime',
    name: 'Classic Rising Chime',
    desc: 'Loud double-ring rising bell chime (default)',
  },
  {
    id: 'cash-register',
    name: 'Cash Register (Cha-Ching)',
    desc: 'Crisp metallic store register ding',
  },
  {
    id: 'marimba-pop',
    name: 'Marimba Pop',
    desc: 'Warm upbeat wooden pop notes',
  },
  {
    id: 'crystal-bell',
    name: 'Crystal Boutique Bell',
    desc: 'Soft harmonic glass triad ring',
  },
  {
    id: 'urgent-pulse',
    name: 'Express Alert',
    desc: 'High-visibility sharp double alert',
  },
];

export const CALL_TUNES = [
  {
    id: 'classic-phone',
    name: 'Classic Office Ring',
    desc: 'Authentic dual-tone telephone ring (default)',
  },
  {
    id: 'modern-marimba',
    name: 'Modern Marimba',
    desc: 'Upbeat smartphone marimba riff',
  },
  {
    id: 'digital-pulse',
    name: 'Digital VoIP Pulse',
    desc: 'Clean modern chord pulse ringtone',
  },
  {
    id: 'soft-harp',
    name: 'Soft Boutique Harp',
    desc: 'Gentle flowing harp arpeggio',
  },
  {
    id: 'retro-bell',
    name: 'Retro Desk Bell',
    desc: 'Nostalgic alternating twin-bell trill',
  },
];

let audioCtx = null;
let unlockAttached = false;

export function isOrderSoundEnabled() {
  if (typeof window === 'undefined') return true;
  try {
    return localStorage.getItem(SOUND_STORAGE_KEY) !== 'false';
  } catch {
    return true;
  }
}

export function setOrderSoundEnabled(enabled) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(SOUND_STORAGE_KEY, enabled ? 'true' : 'false');
  } catch {
    // ignore storage quota errors
  }
}

export function getOrderSoundTune() {
  if (typeof window === 'undefined') return 'classic-chime';
  try {
    const val = localStorage.getItem(ORDER_TUNE_STORAGE_KEY);
    return ORDER_TUNES.some((t) => t.id === val) ? val : 'classic-chime';
  } catch {
    return 'classic-chime';
  }
}

export function setOrderSoundTune(tuneId) {
  if (typeof window === 'undefined') return;
  if (!ORDER_TUNES.some((t) => t.id === tuneId)) return;
  try {
    localStorage.setItem(ORDER_TUNE_STORAGE_KEY, tuneId);
  } catch {
    // ignore storage quota errors
  }
}

export function getCallSoundTune() {
  if (typeof window === 'undefined') return 'classic-phone';
  try {
    const val = localStorage.getItem(CALL_TUNE_STORAGE_KEY);
    return CALL_TUNES.some((t) => t.id === val) ? val : 'classic-phone';
  } catch {
    return 'classic-phone';
  }
}

export function setCallSoundTune(tuneId) {
  if (typeof window === 'undefined') return;
  if (!CALL_TUNES.some((t) => t.id === tuneId)) return;
  try {
    localStorage.setItem(CALL_TUNE_STORAGE_KEY, tuneId);
  } catch {
    // ignore storage quota errors
  }
}

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx || audioCtx.state === 'closed') {
    audioCtx = new Ctx();
  }
  return audioCtx;
}

export function initOrderSoundUnlock() {
  if (typeof window === 'undefined' || unlockAttached) return;
  unlockAttached = true;

  const unlock = () => {
    try {
      const ctx = getAudioContext();
      if (ctx && ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
    } catch {
      // ignore unlock errors
    }
  };

  window.addEventListener('pointerdown', unlock, { passive: true, once: true });
  window.addEventListener('keydown', unlock, { passive: true, once: true });
  window.addEventListener('touchstart', unlock, { passive: true, once: true });
}

function createMasterBus(ctx, volume = 0.68) {
  const now = ctx.currentTime;
  const compressor = ctx.createDynamicsCompressor();
  compressor.threshold.setValueAtTime(-16, now);
  compressor.knee.setValueAtTime(18, now);
  compressor.ratio.setValueAtTime(8, now);
  compressor.attack.setValueAtTime(0.004, now);
  compressor.release.setValueAtTime(0.18, now);

  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(volume, now);
  compressor.connect(masterGain);
  masterGain.connect(ctx.destination);
  return { now, dest: compressor };
}

function playTone(ctx, dest, { freq, start, duration, type = 'sine', peak = 0.42, attack = 0.012, shimmer = 0, shimmerRatio = 1.5 }) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(peak, start + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain);
  gain.connect(dest);
  osc.start(start);
  osc.stop(start + duration + 0.03);

  if (shimmer > 0) {
    const sh = ctx.createOscillator();
    const shGain = ctx.createGain();
    sh.type = 'sine';
    sh.frequency.setValueAtTime(freq * shimmerRatio, start);
    shGain.gain.setValueAtTime(shimmer, start);
    sh.connect(shGain);
    shGain.connect(gain);
    sh.start(start);
    sh.stop(start + duration + 0.03);
  }
}

function withAudio(fn) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().then(() => fn(ctx)).catch(() => {});
    } else {
      fn(ctx);
    }
  } catch {
    // ignore Web Audio playback failure if blocked by browser policy
  }
}

/**
 * Plays the selected New Order alert tune (or a specific tuneId for preview).
 */
export function playNewOrderSound(tuneIdOverride) {
  const tuneId = ORDER_TUNES.some((t) => t.id === tuneIdOverride)
    ? tuneIdOverride
    : getOrderSoundTune();

  withAudio((ctx) => {
    const { now, dest } = createMasterBus(ctx, 0.68);

    if (tuneId === 'cash-register') {
      // Crisp metallic Cha-Ching!
      playTone(ctx, dest, { freq: 987.77, start: now, duration: 0.14, type: 'triangle', peak: 0.45, attack: 0.004, shimmer: 0.35, shimmerRatio: 2.0 });
      playTone(ctx, dest, { freq: 1318.51, start: now + 0.07, duration: 0.16, type: 'sine', peak: 0.32, attack: 0.004, shimmer: 0.25, shimmerRatio: 2.5 });
      playTone(ctx, dest, { freq: 2637.02, start: now + 0.13, duration: 0.82, type: 'sine', peak: 0.48, attack: 0.005, shimmer: 0.3, shimmerRatio: 1.5 });
      playTone(ctx, dest, { freq: 1975.53, start: now + 0.13, duration: 0.72, type: 'triangle', peak: 0.25, attack: 0.006 });
      return;
    }

    if (tuneId === 'marimba-pop') {
      const notes = [
        { freq: 783.99, delay: 0 }, // G5
        { freq: 987.77, delay: 0.11 }, // B5
        { freq: 1174.66, delay: 0.22 }, // D6
        { freq: 1567.98, delay: 0.34 }, // G6
      ];
      notes.forEach(({ freq, delay }, i) => {
        const dur = i === notes.length - 1 ? 0.52 : 0.22;
        playTone(ctx, dest, { freq, start: now + delay, duration: dur, type: 'sine', peak: 0.5, attack: 0.005 });
        playTone(ctx, dest, { freq: freq * 2, start: now + delay, duration: dur * 0.45, type: 'triangle', peak: 0.16, attack: 0.003 });
      });
      notes.forEach(({ freq, delay }, i) => {
        const dur = i === notes.length - 1 ? 0.65 : 0.22;
        playTone(ctx, dest, { freq, start: now + 0.72 + delay, duration: dur, type: 'sine', peak: 0.5, attack: 0.005 });
      });
      return;
    }

    if (tuneId === 'crystal-bell') {
      const notes = [
        { freq: 880.0, delay: 0, duration: 0.9 }, // A5
        { freq: 1108.73, delay: 0.14, duration: 0.85 }, // C#6
        { freq: 1318.51, delay: 0.28, duration: 0.9 }, // E6
        { freq: 1760.0, delay: 0.42, duration: 1.15 }, // A6
      ];
      notes.forEach(({ freq, delay, duration }) => {
        playTone(ctx, dest, {
          freq,
          start: now + delay,
          duration,
          type: 'sine',
          peak: 0.34,
          attack: 0.018,
          shimmer: 0.28,
          shimmerRatio: 2.0,
        });
      });
      return;
    }

    if (tuneId === 'urgent-pulse') {
      const schedule = (offset) => {
        [
          { freq: 1318.51, delay: 0, duration: 0.16 }, // E6
          { freq: 1661.22, delay: 0.11, duration: 0.16 }, // G#6
          { freq: 1975.53, delay: 0.22, duration: 0.32 }, // B6
        ].forEach(({ freq, delay, duration }) => {
          playTone(ctx, dest, {
            freq,
            start: now + offset + delay,
            duration,
            type: 'triangle',
            peak: 0.48,
            attack: 0.006,
            shimmer: 0.2,
            shimmerRatio: 1.5,
          });
        });
      };
      schedule(0);
      schedule(0.58);
      return;
    }

    // Default: classic-chime
    const schedulePhrase = (offsetSec, tailDuration = 0.55) => {
      const notes = [
        { freq: 1046.5, delay: 0, duration: 0.28 }, // C6
        { freq: 1318.51, delay: 0.12, duration: 0.28 }, // E6
        { freq: 1567.98, delay: 0.24, duration: 0.3 }, // G6
        { freq: 2093.0, delay: 0.36, duration: tailDuration }, // C7 sustaining bell tail
      ];
      notes.forEach(({ freq, delay, duration }) => {
        playTone(ctx, dest, { freq, start: now + offsetSec + delay, duration, type: 'sine', peak: 0.45, attack: 0.014, shimmer: 0.22, shimmerRatio: 1.5 });
        playTone(ctx, dest, { freq, start: now + offsetSec + delay, duration, type: 'triangle', peak: 0.22, attack: 0.014 });
      });
    };
    schedulePhrase(0, 0.45);
    schedulePhrase(0.76, 0.68);
  });
}

/**
 * Plays the selected Incoming Call ringtone (or a specific tuneId for preview).
 */
export function playIncomingCallSound(tuneIdOverride) {
  const tuneId = CALL_TUNES.some((t) => t.id === tuneIdOverride)
    ? tuneIdOverride
    : getCallSoundTune();

  withAudio((ctx) => {
    const { now, dest } = createMasterBus(ctx, 0.62);

    if (tuneId === 'modern-marimba') {
      const riff = [
        { freq: 1046.5, delay: 0 }, // C6
        { freq: 1318.51, delay: 0.14 }, // E6
        { freq: 1567.98, delay: 0.28 }, // G6
        { freq: 1318.51, delay: 0.42 }, // E6
        { freq: 1760.0, delay: 0.56 }, // A6
        { freq: 1567.98, delay: 0.72 }, // G6
      ];
      [0, 1.05].forEach((offset) => {
        riff.forEach(({ freq, delay }) => {
          playTone(ctx, dest, { freq, start: now + offset + delay, duration: 0.24, type: 'sine', peak: 0.46, attack: 0.005 });
          playTone(ctx, dest, { freq: freq * 2, start: now + offset + delay, duration: 0.11, type: 'triangle', peak: 0.14, attack: 0.003 });
        });
      });
      return;
    }

    if (tuneId === 'digital-pulse') {
      const playChord = (freqs, start, duration) => {
        freqs.forEach((f) => {
          playTone(ctx, dest, { freq: f, start, duration, type: 'sine', peak: 0.24, attack: 0.025 });
          playTone(ctx, dest, { freq: f, start, duration, type: 'triangle', peak: 0.1, attack: 0.025 });
        });
      };
      [0, 0.95].forEach((offset) => {
        playChord([698.46, 880.0, 1046.5], now + offset, 0.36); // F5 A5 C6
        playChord([783.99, 987.77, 1174.66], now + offset + 0.38, 0.42); // G5 B5 D6
      });
      return;
    }

    if (tuneId === 'soft-harp') {
      const notes = [587.33, 739.99, 880.0, 1174.66, 1479.98, 1760.0]; // D5 major harp
      [0, 1.05].forEach((offset) => {
        notes.forEach((freq, i) => {
          playTone(ctx, dest, {
            freq,
            start: now + offset + i * 0.1,
            duration: 0.55,
            type: 'sine',
            peak: 0.34,
            attack: 0.016,
            shimmer: 0.18,
            shimmerRatio: 2.0,
          });
        });
      });
      return;
    }

    if (tuneId === 'retro-bell') {
      const trill = (offset) => {
        for (let i = 0; i < 10; i += 1) {
          playTone(ctx, dest, {
            freq: i % 2 === 0 ? 880 : 1174.66,
            start: now + offset + i * 0.055,
            duration: 0.07,
            type: 'triangle',
            peak: 0.38,
            attack: 0.004,
          });
        }
      };
      trill(0);
      trill(0.85);
      return;
    }

    // Default: classic-phone (dual-tone 440Hz + 480Hz modulated ring)
    const ringBurst = (offset, dur = 0.65) => {
      const start = now + offset;
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const env = ctx.createGain();

      osc1.type = 'sine';
      osc2.type = 'sine';
      osc1.frequency.setValueAtTime(440, start);
      osc2.frequency.setValueAtTime(480, start);

      // Gentle 20Hz warble for classic ring texture
      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(20, start);
      lfoGain.gain.setValueAtTime(0.14, start);

      env.gain.setValueAtTime(0.0001, start);
      env.gain.linearRampToValueAtTime(0.32, start + 0.025);
      env.gain.setValueAtTime(0.32, start + dur - 0.04);
      env.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      lfo.connect(lfoGain);
      lfoGain.connect(env.gain);
      osc1.connect(env);
      osc2.connect(env);
      env.connect(dest);

      osc1.start(start);
      osc2.start(start);
      lfo.start(start);

      const stopAt = start + dur + 0.03;
      osc1.stop(stopAt);
      osc2.stop(stopAt);
      lfo.stop(stopAt);
    };

    ringBurst(0, 0.62);
    ringBurst(0.86, 0.62);
  });
}
