// Order Alert Audio + OS Notification Engine (15-second ringing chime via Web Audio API)

let audioCtx: AudioContext | null = null;
let ringIntervalId: number | null = null;
let ringTimeoutId: number | null = null;

function ensureAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  return audioCtx;
}

export async function unlockOrderAudio(): Promise<boolean> {
  const ctx = ensureAudioContext();
  if (!ctx) return false;
  try {
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    // Tiny silent pulse to unlock audio on mobile browsers
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.03);
    return true;
  } catch {
    return false;
  }
}

function playRingBurst(ctx: AudioContext): void {
  const now = ctx.currentTime;
  // Bright boutique bell ring cadence (two-tone double chime every 1.25s)
  const notes = [
    { freq: 880, start: 0, dur: 0.22 },
    { freq: 1174.66, start: 0.16, dur: 0.26 },
    { freq: 880, start: 0.5, dur: 0.22 },
    { freq: 1318.5, start: 0.66, dur: 0.34 },
  ];

  for (const n of notes) {
    const osc = ctx.createOscillator();
    const overtone = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(n.freq, now + n.start);
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(n.freq * 2, now + n.start);

    const overtoneGain = ctx.createGain();
    overtoneGain.gain.value = 0.18;

    gain.gain.setValueAtTime(0.001, now + n.start);
    gain.gain.exponentialRampToValueAtTime(0.32, now + n.start + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + n.start + n.dur);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now + n.start);
    overtone.start(now + n.start);
    osc.stop(now + n.start + n.dur + 0.04);
    overtone.stop(now + n.start + n.dur + 0.04);
  }
}

export function stopOrderRing(): void {
  if (ringIntervalId !== null) {
    window.clearInterval(ringIntervalId);
    ringIntervalId = null;
  }
  if (ringTimeoutId !== null) {
    window.clearTimeout(ringTimeoutId);
    ringTimeoutId = null;
  }
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(0);
    } catch {
      // Ignore vibration errors
    }
  }
}

/**
 * Rings continuously for 15 seconds (or until stopOrderRing is called).
 */
export function startFifteenSecondOrderRing(onComplete?: () => void): void {
  stopOrderRing();

  const ctx = ensureAudioContext();
  if (ctx) {
    void ctx.resume().catch(() => {});
    playRingBurst(ctx);
    ringIntervalId = window.setInterval(() => {
      try {
        if (ctx.state === 'suspended') {
          void ctx.resume().catch(() => {});
        }
        playRingBurst(ctx);
      } catch {
        // Ignore playback errors
      }
    }, 1250);
  }

  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate([450, 200, 450, 200, 450, 200, 450, 200, 450]);
    } catch {
      // Ignore vibration errors
    }
  }

  ringTimeoutId = window.setTimeout(() => {
    stopOrderRing();
    onComplete?.();
  }, 15000);
}

export async function requestOrderNotificationPermission(): Promise<NotificationPermission | 'unsupported'> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    const permission = await Notification.requestPermission();
    await unlockOrderAudio();
    return permission;
  } catch {
    return Notification.permission;
  }
}

export function getNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  return Notification.permission;
}

export async function showOrderNotification(title: string, body: string): Promise<void> {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;

  const options: NotificationOptions = {
    body,
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: 'blush-bloom-new-order',
    requireInteraction: true,
  };

  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.ready;
      if (reg && typeof reg.showNotification === 'function') {
        await reg.showNotification(title, options);
        return;
      }
    }
  } catch {
    // Fall back to direct Notification API
  }

  try {
    new Notification(title, options);
  } catch {
    // Ignore notification errors in restricted contexts
  }
}
