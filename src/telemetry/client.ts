import type { GameActivityEvent } from '../telemetry/store';

const SESSION_STORAGE_KEY = 'public-city-session-id';

function createSessionId(): string {
  if (typeof window !== 'undefined' && window.crypto?.randomUUID) {
    return `ses-${window.crypto.randomUUID().slice(0, 12)}`;
  }
  return `ses-${Math.random().toString(36).slice(2, 12)}`;
}

export function getSessionId(): string {
  if (typeof window === 'undefined') return 'server-session';
  try {
    let existing = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!existing || existing.length < 4) {
      existing = createSessionId();
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, existing);
    }
    return existing;
  } catch {
    return 'local-session';
  }
}

export function resetSessionId(): string {
  const next = createSessionId();
  if (typeof window !== 'undefined') {
    try {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, next);
    } catch {
      // Ignore storage errors
    }
  }
  return next;
}

export function isTelemetryDisabledByQuery(): boolean {
  if (typeof window === 'undefined') return true;
  const params = new URLSearchParams(window.location.search);
  return params.get('telemetry') === 'off';
}

export function logGameEvent(
  event: Omit<GameActivityEvent, 'sessionId' | 'timestampMs'>,
): void {
  if (typeof window === 'undefined' || isTelemetryDisabledByQuery()) return;
  const payload: GameActivityEvent = {
    ...event,
    sessionId: getSessionId(),
    timestampMs: Date.now(),
  };

  try {
    void fetch('/api/telemetry/event', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Non-blocking telemetry
  }
}
