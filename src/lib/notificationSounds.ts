import type {NotificationSoundPreset} from '../types';

const playedEventIds = new Set<string>();
const MAX_TRACKED_IDS = 300;

let sharedCtx: AudioContext | null = null;
let unlockBound = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as {webkitAudioContext?: typeof AudioContext}).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedCtx || sharedCtx.state === 'closed') {
    sharedCtx = new Ctx();
  }
  return sharedCtx;
}

export function bindAudioUnlockListener(): void {
  if (typeof window === 'undefined' || unlockBound) return;
  unlockBound = true;

  const unlock = () => {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {
        // Ignore browser autoplay rejection before gesture
      });
    }
  };

  window.addEventListener('pointerdown', unlock, {passive: true});
  window.addEventListener('keydown', unlock, {passive: true});
}

function scheduleTone(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  gainPeak: number,
  type: OscillatorType = 'sine',
) {
  const now = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(Math.max(0.001, gainPeak), now + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + duration + 0.02);
}

function synthesizePreset(preset: NotificationSoundPreset, volumePercent: number): boolean {
  const ctx = getAudioContext();
  if (!ctx) return false;

  if (ctx.state === 'suspended') {
    ctx.resume().catch(() => {
      // Blocked until user interacts
    });
  }

  const normalizedVol = Math.min(1, Math.max(0, volumePercent / 100));
  const master = 0.24 * normalizedVol;
  if (master <= 0.001) return true;

  switch (preset) {
    case 'pulse': {
      // Crisp messaging pop (2-step glass tap)
      scheduleTone(ctx, 740, 0, 0.11, master * 0.9, 'sine');
      scheduleTone(ctx, 987.77, 0.075, 0.16, master, 'triangle');
      break;
    }
    case 'chime': {
      // Uplifting 3-note chime (lessons / posts / grades)
      scheduleTone(ctx, 523.25, 0, 0.14, master * 0.75, 'sine');
      scheduleTone(ctx, 659.25, 0.08, 0.16, master * 0.85, 'sine');
      scheduleTone(ctx, 783.99, 0.16, 0.26, master, 'triangle');
      break;
    }
    case 'chord': {
      // Electric shimmer chord (announcements)
      scheduleTone(ctx, 440, 0, 0.28, master * 0.55, 'sine');
      scheduleTone(ctx, 554.37, 0.02, 0.28, master * 0.5, 'sine');
      scheduleTone(ctx, 659.25, 0.04, 0.3, master * 0.5, 'triangle');
      scheduleTone(ctx, 880, 0.11, 0.28, master * 0.65, 'sine');
      break;
    }
    case 'alert': {
      // Crisp 2-beat administrative alert (registrations / support / contact)
      scheduleTone(ctx, 880, 0, 0.1, master * 0.85, 'triangle');
      scheduleTone(ctx, 1046.5, 0.11, 0.13, master * 0.95, 'sine');
      scheduleTone(ctx, 880, 0.26, 0.1, master * 0.7, 'triangle');
      scheduleTone(ctx, 1174.66, 0.36, 0.22, master, 'sine');
      break;
    }
  }

  return true;
}

export function playNotificationSound(
  preset: NotificationSoundPreset,
  volumePercent = 80,
  eventId?: string,
): boolean {
  if (eventId) {
    if (playedEventIds.has(eventId)) return false;
    playedEventIds.add(eventId);
    if (playedEventIds.size > MAX_TRACKED_IDS) {
      const oldest = playedEventIds.values().next().value;
      if (oldest) playedEventIds.delete(oldest);
    }
  }

  try {
    return synthesizePreset(preset, volumePercent);
  } catch {
    return false;
  }
}

export function testNotificationSound(
  preset: NotificationSoundPreset,
  volumePercent = 80,
): boolean {
  try {
    return synthesizePreset(preset, volumePercent);
  } catch {
    return false;
  }
}
