export type Direction = 'up' | 'down' | 'left' | 'right';

export interface Box {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * Which box a thumbstick push should land on: the nearest one ahead, with
 * drift off to the side counting double. Boxes that line up with the current
 * one win over boxes that do not. Returns -1 if nothing lies that way.
 */
export function nextBox(from: Box, boxes: readonly Box[], direction: Direction): number {
  const start = facing(from, direction);
  let best = -1;
  let bestCost = Infinity;
  boxes.forEach((box, index) => {
    const end = facing(box, direction);
    const middle = (end.near + end.far) / 2;
    if (middle <= (start.near + start.far) / 2 + 1 || end.far <= start.far + 1 && end.near <= start.near) return;
    const ahead = Math.max(0, end.near - start.far);
    const aside = Math.max(0, end.low - start.high, start.low - end.high);
    const offCentre = Math.abs((end.low + end.high - start.low - start.high) / 2);
    const cost = ahead + aside * 2 + (aside > 0 ? 40 : 0) + offCentre * 0.15;
    if (cost < bestCost) {
      bestCost = cost;
      best = index;
    }
  });
  return best;
}

/** The box seen along the push: near and far edges ahead, low and high edges across. */
function facing(box: Box, direction: Direction) {
  switch (direction) {
    case 'right':
      return { near: box.left, far: box.right, low: box.top, high: box.bottom };
    case 'left':
      return { near: -box.right, far: -box.left, low: box.top, high: box.bottom };
    case 'down':
      return { near: box.top, far: box.bottom, low: box.left, high: box.right };
    case 'up':
      return { near: -box.bottom, far: -box.top, low: box.left, high: box.right };
  }
}
