import { describe, expect, it, vi } from 'vitest';
import { connectSteam } from './steam';

type Load = Parameters<typeof connectSteam>[1];
const box = { left: 0, top: 0, right: 10, bottom: 10 };

describe('Steam', () => {
  it('is never loaded unless Steam started the game', () => {
    const load = vi.fn();
    const steam = connectSteam({}, load);
    steam.unlock(['FIRST_LAW']);
    steam.showKeyboard(box);
    expect(steam.active).toBe(false);
    expect(load).not.toHaveBeenCalled();
  });

  it('is left out quietly when it does not answer', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => {});
    const load = (() => ({ init: () => { throw new Error('Steam is not running'); } })) as unknown as Load;
    expect(connectSteam({ SteamAppId: '10' }, load).active).toBe(false);
    quiet.mockRestore();
  });

  it('unlocks each achievement once, trying again if Steam refuses', () => {
    const activate = vi.fn().mockReturnValueOnce(false).mockReturnValue(true);
    const load = (() => ({ init: () => ({ achievement: { activate } }) })) as unknown as Load;
    const steam = connectSteam({ SteamAppId: '10' }, load);
    for (let i = 0; i < 3; i += 1) steam.unlock(['FIRST_LAW']);
    expect(activate).toHaveBeenCalledTimes(2);
  });
});
