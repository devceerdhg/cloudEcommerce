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
 * Plays a loud, clear double-ring rising chime (~1.75s) with dynamic compression
 * so notifications cut through cleanly without clipping.
 */
export function playNewOrderSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const triggerChime = () => {
      const now = ctx.currentTime;
      const compressor = ctx.createDynamicsCompressor();
      compressor.threshold.setValueAtTime(-16, now);
      compressor.knee.setValueAtTime(18, now);
      compressor.ratio.setValueAtTime(8, now);
      compressor.attack.setValueAtTime(0.004, now);
      compressor.release.setValueAtTime(0.18, now);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.68, now);
      compressor.connect(masterGain);
      masterGain.connect(ctx.destination);

      const schedulePhrase = (offsetSec, tailDuration = 0.55) => {
        const notes = [
          { freq: 1046.5, delay: 0, duration: 0.28 }, // C6
          { freq: 1318.51, delay: 0.12, duration: 0.28 }, // E6
          { freq: 1567.98, delay: 0.24, duration: 0.3 }, // G6
          { freq: 2093.0, delay: 0.36, duration: tailDuration }, // C7 sustaining bell tail
        ];

        notes.forEach(({ freq, delay, duration }) => {
          const start = now + offsetSec + delay;
          const oscFundamental = ctx.createOscillator();
          const oscBody = ctx.createOscillator();
          const oscShimmer = ctx.createOscillator();
          const noteGain = ctx.createGain();

          oscFundamental.type = 'sine';
          oscFundamental.frequency.setValueAtTime(freq, start);

          oscBody.type = 'triangle';
          oscBody.frequency.setValueAtTime(freq, start);

          oscShimmer.type = 'sine';
          oscShimmer.frequency.setValueAtTime(freq * 1.5, start);

          noteGain.gain.setValueAtTime(0.0001, start);
          noteGain.gain.exponentialRampToValueAtTime(0.45, start + 0.014);
          noteGain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

          const shimmerGain = ctx.createGain();
          shimmerGain.gain.setValueAtTime(0.22, start);

          oscFundamental.connect(noteGain);
          oscBody.connect(noteGain);
          oscShimmer.connect(shimmerGain);
          shimmerGain.connect(noteGain);
          noteGain.connect(compressor);

          oscFundamental.start(start);
          oscBody.start(start);
          oscShimmer.start(start);

          const stopAt = start + duration + 0.03;
          oscFundamental.stop(stopAt);
          oscBody.stop(stopAt);
          oscShimmer.stop(stopAt);
        });
      };

      // Ring twice back-to-back with an extended final bell ring (~1.75s total)
      schedulePhrase(0, 0.45);
      schedulePhrase(0.76, 0.68);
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
