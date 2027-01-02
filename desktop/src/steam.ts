import type { Box } from './spatial';

/** The few things the game asks of Steam. */
export interface Steam {
  active: boolean;
  /** Repeats are fine; Steam ignores what is already unlocked. */
  unlock(ids: readonly string[]): void;
  /** Shows Steam's on-screen keyboard beside a text box, on a Steam Deck. */
  showKeyboard(box: Box): void;
}

const WITHOUT_STEAM: Steam = { active: false, unlock() {}, showKeyboard() {} };

/**
 * Steam sets `SteamAppId` for the games it starts. Without it, nothing of
 * Steam's is even loaded. If Steam does not answer, the game plays on without it.
 */
export function connectSteam(env: NodeJS.ProcessEnv, load: () => typeof import('steamworks.js')): Steam {
  const appId = Number(env.SteamAppId);
  if (!Number.isInteger(appId) || appId <= 0) return WITHOUT_STEAM;
  try {
    const client = load().init(appId);
    const done = new Set<string>();
    return {
      active: true,
      unlock(ids) {
        for (const id of ids) if (!done.has(id) && client.achievement.activate(id)) done.add(id);
      },
      showKeyboard({ left, top, right, bottom }) {
        const multipleLines = 1;
        client.utils.showFloatingGamepadTextInput(multipleLines, Math.round(left), Math.round(top), Math.round(right - left), Math.round(bottom - top)).catch(() => {});
      },
    };
  } catch (error) {
    console.error('Playing without Steam:', error instanceof Error ? error.message : error);
    return WITHOUT_STEAM;
  }
}
