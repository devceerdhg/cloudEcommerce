const SOUND_STORAGE_KEY = 'admin-order-sound-enabled';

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

/**
 * Plays a pleasant 3-note rising chime using Web Audio API (no external audio assets needed).
 */
export function playNewOrderSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const triggerChime = () => {
      const now = ctx.currentTime;
      const notes = [
        { freq: 1046.5, delay: 0, duration: 0.22 }, // C6
        { freq: 1318.51, delay: 0.11, duration: 0.24 }, // E6
        { freq: 1567.98, delay: 0.22, duration: 0.36 }, // G6
      ];

      notes.forEach(({ freq, delay, duration }) => {
        const start = now + delay;
        const oscMain = ctx.createOscillator();
        const oscHarmonic = ctx.createOscillator();
        const gain = ctx.createGain();

        oscMain.type = 'sine';
        oscMain.frequency.setValueAtTime(freq, start);

        oscHarmonic.type = 'triangle';
        oscHarmonic.frequency.setValueAtTime(freq * 2, start);

        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.18, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

        oscMain.connect(gain);
        oscHarmonic.connect(gain);
        gain.connect(ctx.destination);

        oscMain.start(start);
        oscHarmonic.start(start);
        oscMain.stop(start + duration + 0.02);
        oscHarmonic.stop(start + duration + 0.02);
      });
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(triggerChime).catch(() => {});
    } else {
      triggerChime();
    }
  } catch {
    // ignore Web Audio playback failure if blocked by browser policy
  }
}
