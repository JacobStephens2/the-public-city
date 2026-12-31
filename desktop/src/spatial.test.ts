import { describe, expect, it } from 'vitest';
import { nextBox } from './spatial';

const box = (left: number, top: number, width = 100, height = 40) => ({ left, top, right: left + width, bottom: top + height });

describe('moving focus with a stick', () => {
  const menu = [box(0, 0), box(0, 50), box(0, 100), box(140, 100)];

  it('steps through a column and across a row', () => {
    expect(nextBox(menu[0]!, menu, 'down')).toBe(1);
    expect(nextBox(menu[2]!, menu, 'up')).toBe(1);
    expect(nextBox(menu[2]!, menu, 'right')).toBe(3);
    expect(nextBox(menu[3]!, menu, 'left')).toBe(2);
  });

  it('stays put at the edge', () => {
    expect(nextBox(menu[0]!, menu, 'up')).toBe(-1);
    expect(nextBox(menu[0]!, menu, 'left')).toBe(-1);
  });

  it('prefers what lines up over what is merely near', () => {
    expect(nextBox(box(0, 0), [box(130, 60), box(0, 120)], 'down')).toBe(1);
  });
});
