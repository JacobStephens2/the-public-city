import { type Pen, fade, line, mix, poly, shape } from './ink';
import { chance } from './plat';
import type { Glyph, Mark } from './survey';

/** Small elevations, in the manner of the vignettes on old city maps. Each stands on its (x, y). */

/** A wall with a pitched or flat top, shaded on its right as if the light came from the north-west. */
function block(pen: Pen, x: number, y: number, w: number, h: number, roof: number, roofColor: string, wall = pen.pal.wall) {
  const { ctx, pal } = pen;
  const l = x - w / 2;
  ctx.fillStyle = fade(pal.ink, 0.2);
  ctx.beginPath();
  poly(ctx, l + w, y, l + w + 1.9, y - 0.8, l + w + 1.9, y - h * 0.6, l + w, y - h);
  ctx.fill();
  shape(pen, wall, (c) => c.rect(l, y - h, w, h));
  ctx.fillStyle = fade(pal.ink, 0.17);
  ctx.fillRect(l + w * 0.72, y - h, w * 0.28, h);
  if (roof > 0) shape(pen, roofColor, (c) => poly(c, l - 0.4, y - h, l + 0.7, y - h - roof, l + w - 0.7, y - h - roof, l + w + 0.4, y - h));
}

function windows(pen: Pen, x: number, y: number, w: number, h: number, cols: number, floors: number, dark = pen.pal.window ?? pen.pal.ink) {
  if (pen.detail === 0 && w / cols < 2) return;
  const { ctx } = pen;
  ctx.fillStyle = dark;
  const cw = w / cols;
  const fh = h / floors;
  ctx.beginPath();
  for (let i = 0; i < cols; i += 1) {
    for (let j = 0; j < floors; j += 1) ctx.rect(x - w / 2 + cw * (i + 0.3), y - h + fh * (j + 0.28), cw * 0.42, fh * 0.46);
  }
  ctx.fill();
}

function door(pen: Pen, x: number, y: number, w = 1, h = 1.8) {
  pen.ctx.fillStyle = pen.pal.window ?? pen.pal.ink;
  pen.ctx.fillRect(x - w / 2, y - h, w, h);
}

function flag(pen: Pen, x: number, y: number, h = 5, color = pen.pal.red) {
  line(pen, pen.pal.night ? '#e9dcc0' : pen.pal.ink, 0.36, (c) => { c.moveTo(x, y); c.lineTo(x, y - h); });
  shape(pen, color, (c) => poly(c, x, y - h, x + 3.4, y - h + 0.9, x, y - h + 2.1), false);
}

export function tree(pen: Pen, x: number, y: number, r: number) {
  shape(pen, pen.pal.tree, (c) => c.arc(x, y - r, r, 0, 7), pen.detail > 0, 0.22);
  pen.ctx.fillStyle = fade(pen.pal.treeDark, 0.7);
  pen.ctx.beginPath();
  pen.ctx.arc(x, y - r, r, -0.6, 2.2);
  pen.ctx.fill();
}

export function smoke(pen: Pen, x: number, y: number, amount: number, seed: number) {
  if (amount < 0.08) return;
  const { ctx } = pen;
  const ink = pen.pal.night ? '#8f8c86' : pen.pal.ink;
  const n = 4 + Math.round(amount * 4);
  const puffs = Array.from({ length: n }, (_, i) => {
    const t = (i + 0.6) / n;
    return {
      x: x + t * (6 + amount * 9), y: y - 1 - t * (3.4 + amount * 4) - Math.sin(i * 1.9 + seed) * 0.5,
      r: 0.55 + t * (1.2 + amount * 1.5) * (1 - t * 0.25),
    };
  });
  // One cloud, so overlapping puffs do not darken each other.
  ctx.beginPath();
  for (const q of puffs) { ctx.moveTo(q.x + q.r, q.y); ctx.arc(q.x, q.y, q.r, 0, 6.3); }
  ctx.fillStyle = fade(ink, 0.17);
  ctx.fill();
  if (pen.detail > 0) line(pen, fade(ink, 0.34), 0.2, (c) => {
    for (const q of puffs) { c.moveTo(q.x + Math.cos(3.4) * q.r, q.y + Math.sin(3.4) * q.r); c.arc(q.x, q.y, q.r, 3.4, 5.3); }
  });
}

function chimney(pen: Pen, x: number, y: number, h: number) {
  shape(pen, mix(pen.pal.roof, '#b5543a', 0.35), (c) => poly(c, x - 0.75, y, x - 0.5, y - h, x + 0.5, y - h, x + 0.75, y));
}

function people(pen: Pen, x: number, y: number, n: number, spread: number, seed: number) {
  const { ctx, pal } = pen;
  for (let i = 0; i < n; i += 1) {
    const px = x + (chance(seed, i, 1) - 0.5) * spread;
    const py = y - chance(seed, i, 2) * spread * 0.36;
    ctx.fillStyle = chance(seed, i, 3) < 0.2 ? pal.red : pal.night ? '#f1e3c4' : pal.ink;
    ctx.fillRect(px - 0.32, py - 1.15, 0.64, 1.15);
    ctx.beginPath();
    ctx.arc(px, py - 1.5, 0.4, 0, 7);
    ctx.fill();
  }
}

type Draw = (pen: Pen, m: Mark, era: number, air: number) => void;

const roofOf = (pen: Pen, m: Mark) => (m.founded ? pen.pal.red : pen.pal.pine);
const seedOf = (m: Mark) => Math.round(m.x * 31 + m.y * 17);

const DRAW: Record<Glyph, Draw> = {
  // Civic Institutions: green roofs, or red with a flag where the player chartered them.
  meetinghouse: (pen, m) => {
    block(pen, m.x, m.y, 10, 3.9, 3.4, roofOf(pen, m));
    windows(pen, m.x, m.y - 0.6, 9.4, 3, 6, 1);
    door(pen, m.x - 1.3, m.y, 1, 2.2);
    door(pen, m.x + 1.3, m.y, 1, 2.2);
    if (m.founded) flag(pen, m.x + 3.8, m.y - 7, 4.6);
  },
  church: (pen, m) => {
    block(pen, m.x + 1.4, m.y, 7.6, 3.8, 2.9, roofOf(pen, m));
    windows(pen, m.x + 1.8, m.y - 0.4, 6.4, 3, 4, 1);
    block(pen, m.x - 3.2, m.y, 3.2, 7, 0, '');
    shape(pen, roofOf(pen, m), (c) => poly(c, m.x - 5, m.y - 7, m.x - 3.2, m.y - 14, m.x - 1.4, m.y - 7));
    door(pen, m.x - 3.2, m.y, 1, 2);
    if (m.founded) flag(pen, m.x + 4, m.y - 6.4, 4.4);
  },
  'mutual-aid': (pen, m) => {
    block(pen, m.x, m.y, 9, 5, 2.2, roofOf(pen, m));
    windows(pen, m.x, m.y - 2.6, 8, 2.2, 5, 1);
    shape(pen, pen.pal.pine, (c) => { c.arc(m.x, m.y - 1.5, 1.1, Math.PI, 0); c.lineTo(m.x + 1.1, m.y); c.lineTo(m.x - 1.1, m.y); c.closePath(); });
    if (m.founded) flag(pen, m.x, m.y - 7.2, 4.8);
  },
  guild: (pen, m) => {
    block(pen, m.x, m.y, 10, 4.6, 0, '');
    shape(pen, roofOf(pen, m), (c) => poly(c, m.x - 5.6, m.y - 4.6, m.x, m.y - 8.2, m.x + 5.6, m.y - 4.6));
    windows(pen, m.x, m.y - 0.4, 9, 3.6, 5, 2);
    block(pen, m.x, m.y - 7.2, 2, 2.4, 1.6, roofOf(pen, m));
    if (m.founded) flag(pen, m.x, m.y - 11, 4);
  },
  school: (pen, m) => {
    block(pen, m.x, m.y, 10.4, 5.4, 2, roofOf(pen, m));
    windows(pen, m.x, m.y - 0.6, 9.8, 4.6, 6, 2);
    block(pen, m.x, m.y - 6.9, 2.2, 2.2, 1.9, roofOf(pen, m));
    door(pen, m.x, m.y, 1.4, 1.8);
    if (m.founded) flag(pen, m.x + 4, m.y - 7, 4.6);
  },
  'ward-club': (pen, m) => {
    block(pen, m.x, m.y, 7, 6.8, 1, roofOf(pen, m));
    windows(pen, m.x, m.y - 2.4, 6.4, 4, 4, 2);
    for (let i = 0; i < 5; i += 1) shape(pen, i % 2 ? pen.pal.wall : pen.pal.red, (c) => c.rect(m.x - 3.5 + i * 1.4, m.y - 2.5, 1.4, 0.9), false);
    door(pen, m.x, m.y, 1.2, 1.6);
    if (m.founded) flag(pen, m.x + 2.4, m.y - 7.6, 4.6);
  },
  'public-health': (pen, m) => {
    block(pen, m.x, m.y, 10, 4.6, 1.8, roofOf(pen, m));
    windows(pen, m.x, m.y - 0.6, 9.4, 3.6, 6, 2);
    block(pen, m.x, m.y, 3.2, 6.6, 1.2, roofOf(pen, m));
    pen.ctx.fillStyle = pen.pal.red;
    pen.ctx.fillRect(m.x - 0.4, m.y - 5.6, 0.8, 2.6);
    pen.ctx.fillRect(m.x - 1.3, m.y - 4.7, 2.6, 0.8);
    if (m.founded) flag(pen, m.x + 4, m.y - 6.2, 4.4);
  },
  press: (pen, m) => {
    block(pen, m.x, m.y, 8, 5.6, 2.2, roofOf(pen, m));
    windows(pen, m.x, m.y - 2.6, 7.4, 2.6, 4, 1);
    shape(pen, pen.pal.wall, (c) => c.rect(m.x - 3.2, m.y - 2.2, 1.7, 2));
    shape(pen, pen.pal.wall, (c) => c.rect(m.x + 1.5, m.y - 2.2, 1.7, 2));
    door(pen, m.x, m.y, 1.1, 1.9);
    if (m.founded) flag(pen, m.x + 2.8, m.y - 7.4, 4.6);
  },

  // Work.
  mill: (pen, m) => {
    block(pen, m.x + 0.8, m.y, 7.6, 4.2, 2.6, pen.pal.slate);
    windows(pen, m.x + 0.8, m.y - 0.5, 7, 3.4, 4, 2);
    line(pen, pen.pal.ink, 0.5, (c) => {
      c.arc(m.x - 4, m.y - 2.2, 2.2, 0, 7);
      for (let i = 0; i < 4; i += 1) {
        const a = (i * Math.PI) / 4;
        c.moveTo(m.x - 4 - Math.cos(a) * 2.2, m.y - 2.2 - Math.sin(a) * 2.2);
        c.lineTo(m.x - 4 + Math.cos(a) * 2.2, m.y - 2.2 + Math.sin(a) * 2.2);
      }
    });
  },
  works: (pen, m, era, air) => {
    const tall = 5 + m.size * 2.4;
    const cx = m.x + (seedOf(m) % 2 ? 3.3 : -3.6);
    chimney(pen, cx, m.y - 3, 8.4 + m.size * 4.4);
    block(pen, m.x, m.y, 10.6, tall, 0, '', mix(pen.pal.wall, pen.pal.roofLit, 0.55));
    windows(pen, m.x, m.y - 0.4, 10.2, tall - 0.8, 7, tall > 6 ? 3 : 2);
    // Saw-tooth roof, open to the north light.
    shape(pen, pen.pal.slate, (c) => {
      c.moveTo(m.x - 5.3, m.y - tall);
      for (let i = 0; i < 4; i += 1) {
        const l = m.x - 5.3 + i * 2.65;
        c.lineTo(l, m.y - tall - 1.7);
        c.lineTo(l + 2.65, m.y - tall);
      }
      c.closePath();
    });
    smoke(pen, cx, m.y - 11.4 - m.size * 4.4, air * (0.5 + m.size * 0.6) * (era === 4 ? 0.5 : 1), seedOf(m));
  },
  'works-shut': (pen, m) => {
    const tall = 5 + m.size * 2.4;
    const cx = m.x + (seedOf(m) % 2 ? 3.3 : -3.6);
    chimney(pen, cx, m.y - 3, 6.4 + m.size * 3);
    block(pen, m.x, m.y, 10.6, tall, 0, '', mix(pen.pal.wall, pen.pal.ink, 0.3));
    line(pen, pen.pal.ink, 0.26, (c) => {
      for (let i = 0; i < 5; i += 1) {
        const l = m.x - 4.7 + i * 2;
        c.moveTo(l, m.y - tall + 1.2); c.lineTo(l + 1.2, m.y - tall + 3);
        c.moveTo(l + 1.2, m.y - tall + 1.2); c.lineTo(l, m.y - tall + 3);
      }
    });
    // Part of the roof has gone.
    shape(pen, pen.pal.slate, (c) => poly(c, m.x - 5.3, m.y - tall, m.x - 5.3, m.y - tall - 1.6, m.x - 2.6, m.y - tall, m.x - 2.6, m.y - tall - 1.3, m.x - 0.8, m.y - tall));
    line(pen, pen.pal.treeDark, 0.3, (c) => {
      for (let i = 0; i < 6; i += 1) { const l = m.x + 0.4 + i * 0.9; c.moveTo(l, m.y - tall); c.lineTo(l + 0.3, m.y - tall - 1 - (i % 3) * 0.5); }
    });
  },
  loft: (pen, m) => {
    const tall = 5 + m.size * 2.4;
    chimney(pen, m.x - 3.6, m.y - 3, 7 + m.size * 3);
    block(pen, m.x, m.y, 10.6, tall, 0.9, pen.pal.tree, mix(pen.pal.wall, pen.pal.roofLit, 0.4));
    windows(pen, m.x, m.y - 0.4, 10, tall - 0.8, 7, tall > 6 ? 3 : 2);
    tree(pen, m.x + 5.2, m.y + 0.6, 1.4);
  },
  tower: (pen, m, era) => {
    const r = chance(9, seedOf(m), 4);
    const h = m.size;
    const w = Math.min(7, 4.4 + r * 2);
    const glass = era === 4 && r > 0.35;
    const wall = glass ? mix(pen.pal.water, pen.pal.wall, 0.35) : mix(pen.pal.wall, pen.pal.roofLit, 0.22);
    const { ctx, pal } = pen;
    ctx.fillStyle = fade(pal.ink, 0.16);
    ctx.beginPath();
    poly(ctx, m.x + w / 2, m.y, m.x + w / 2 + 3.4, m.y - 1.4, m.x + w / 2 + 3.4, m.y - h * 0.66, m.x + w / 2, m.y - h);
    ctx.fill();
    const side = w * 0.3;
    shape(pen, wall, (c) => c.rect(m.x - w / 2, m.y - h, w - side, h));
    shape(pen, mix(wall, pal.ink, 0.36), (c) => poly(c, m.x + w / 2 - side, m.y, m.x + w / 2, m.y - 0.9, m.x + w / 2, m.y - h - 0.9, m.x + w / 2 - side, m.y - h));
    shape(pen, mix(wall, pal.wall, 0.5), (c) => poly(c, m.x - w / 2, m.y - h, m.x - w / 2 + side, m.y - h - 0.9, m.x + w / 2, m.y - h - 0.9, m.x + w / 2 - side, m.y - h));
    const floors = Math.max(3, Math.round(h / 1.5));
    if (pal.window) windows(pen, m.x - side / 2, m.y - 0.3, w - side - 0.4, h - 0.8, 3, floors);
    else line(pen, fade(pal.ink, 0.5), 0.22, (c) => {
      for (let i = 1; i < floors; i += 1) { c.moveTo(m.x - w / 2 + 0.4, m.y - (h * i) / floors); c.lineTo(m.x + w / 2 - side - 0.4, m.y - (h * i) / floors); }
      if (pen.detail > 1) for (let i = 1; i < 3; i += 1) { const l = m.x - w / 2 + ((w - side) * i) / 3; c.moveTo(l, m.y - 0.4); c.lineTo(l, m.y - h + 0.4); }
    });
    if (h > 19 && r > 0.55) shape(pen, wall, (c) => poly(c, m.x - w / 2 + 0.6, m.y - h - 0.4, m.x - side / 2, m.y - h - 5.4, m.x + w / 2 - side - 0.4, m.y - h - 0.4));
    else if (era === 4 && r < 0.5) shape(pen, pal.tree, (c) => c.rect(m.x - w / 2 + 0.6, m.y - h - 1.2, w - side - 1, 0.9), false);
  },
  court: (pen, m, era) => {
    // Homes round a shared green, washing out, trees in the middle.
    const roof = era === 4 ? pen.pal.slate : pen.pal.roof;
    block(pen, m.x, m.y - 5.4, 11.4, 3.2, 1.4, roof);
    windows(pen, m.x, m.y - 5.6, 11, 2.6, 8, 2);
    shape(pen, pen.pal.lawn, (c) => c.rect(m.x - 3.3, m.y - 5.4, 6.6, 5), false);
    block(pen, m.x - 4.5, m.y, 2.6, 4, 1.2, roof);
    block(pen, m.x + 4.5, m.y, 2.6, 4, 1.2, roof);
    windows(pen, m.x - 4.5, m.y - 0.3, 2.4, 3.4, 2, 2);
    windows(pen, m.x + 4.5, m.y - 0.3, 2.4, 3.4, 2, 2);
    tree(pen, m.x - 1.2, m.y - 1.6, 1.25);
    tree(pen, m.x + 1.4, m.y - 0.8, 1.1);
  },

  // Laws.
  polling: (pen, m) => {
    block(pen, m.x - 1.6, m.y, 5, 4, 2, pen.pal.slate);
    shape(pen, pen.pal.wall, (c) => c.rect(m.x - 2.8, m.y - 2.2, 2.4, 2.2));
    flag(pen, m.x - 1.6, m.y - 5.8, 4.4, '#2f5573');
    // The line out of the door.
    const n = 4 + Math.round(m.size * 5);
    for (let i = 0; i < n; i += 1) people(pen, m.x + 1.4 + i * 1.25, m.y + 0.2 + (i % 2) * 0.3, 1, 0.1, 4 + i);
  },
  schoolhouse: (pen, m) => {
    block(pen, m.x, m.y, 7.6, 3.6, 2.6, pen.pal.roofLit);
    windows(pen, m.x, m.y - 0.6, 7, 2.6, 4, 1);
    block(pen, m.x, m.y - 5.8, 1.6, 1.8, 1.5, pen.pal.roofLit);
    people(pen, m.x + 5, m.y + 0.4, 5, 4, 12);
  },
  library: (pen, m) => {
    block(pen, m.x, m.y, 10, 4.4, 0, '');
    shape(pen, pen.pal.wall, (c) => poly(c, m.x - 5.4, m.y - 4.4, m.x, m.y - 7.4, m.x + 5.4, m.y - 4.4));
    line(pen, pen.pal.ink, 0.5, (c) => { for (let i = 0; i < 6; i += 1) { c.moveTo(m.x - 4 + i * 1.6, m.y); c.lineTo(m.x - 4 + i * 1.6, m.y - 4.2); } });
  },
  watch: (pen, m) => {
    block(pen, m.x, m.y, 5.4, 4.4, 1.4, pen.pal.ink);
    windows(pen, m.x, m.y - 1, 4.6, 2.6, 3, 1);
    block(pen, m.x + 3.8, m.y, 1.9, 8.4, 1.6, pen.pal.ink);
    shape(pen, '#e8b64a', (c) => c.arc(m.x + 3.8, m.y - 7.2, 0.6, 0, 7));
  },
  fort: (pen, m) => {
    shape(pen, mix(pen.pal.wall, pen.pal.ink, 0.22), (c) => {
      for (let i = 0; i < 5; i += 1) {
        const a = -Math.PI / 2 + (i * 2 * Math.PI) / 5;
        const b = a + Math.PI / 5;
        c.lineTo(m.x + Math.cos(a) * 6.4, m.y - 3.6 + Math.sin(a) * 4.8);
        c.lineTo(m.x + Math.cos(b) * 3.7, m.y - 3.6 + Math.sin(b) * 2.8);
      }
      c.closePath();
    });
    flag(pen, m.x, m.y - 3, 6.4);
  },
  fountain: (pen, m) => {
    shape(pen, pen.pal.water, (c) => c.ellipse(m.x, m.y - 2, 4.6, 2, 0, 0, 7));
    shape(pen, pen.pal.wall, (c) => c.ellipse(m.x, m.y - 3.4, 1.8, 0.7, 0, 0, 7));
    line(pen, pen.pal.waterInk, 0.35, (c) => {
      for (const s of [-1, 1]) { c.moveTo(m.x, m.y - 6.6); c.quadraticCurveTo(m.x + s * 2, m.y - 7.4, m.x + s * 2.5, m.y - 2.4); }
      c.moveTo(m.x, m.y - 3.4); c.lineTo(m.x, m.y - 6.8);
    });
  },
  clinic: (pen, m) => {
    block(pen, m.x, m.y, 7, 4.4, 1.6, pen.pal.wall);
    pen.ctx.fillStyle = pen.pal.red;
    pen.ctx.fillRect(m.x - 0.4, m.y - 4, 0.8, 2.6);
    pen.ctx.fillRect(m.x - 1.3, m.y - 3.1, 2.6, 0.8);
  },
  maypole: (pen, m) => {
    line(pen, pen.pal.ink, 0.5, (c) => { c.moveTo(m.x, m.y - 1); c.lineTo(m.x, m.y - 10); });
    const colors = [pen.pal.red, pen.pal.pine, '#c89b3c', '#2f5573'];
    for (let i = 0; i < 6; i += 1) line(pen, colors[i % 4], 0.42, (c) => { c.moveTo(m.x, m.y - 9.8); c.quadraticCurveTo(m.x + (i - 2.5) * 1.2, m.y - 5, m.x + (i - 2.5) * 2, m.y - 0.8); });
    people(pen, m.x, m.y + 0.6, 9, 11, 33);
  },
  prison: (pen, m) => {
    block(pen, m.x, m.y, 11, 4.2, 0, '', mix(pen.pal.wall, pen.pal.ink, 0.34));
    for (const s of [-1, 0, 1]) block(pen, m.x + s * 4.6, m.y, 1.9, 5.8, 0.6, pen.pal.ink, mix(pen.pal.wall, pen.pal.ink, 0.4));
  },
  market: (pen, m) => {
    // High Street's long market sheds.
    block(pen, m.x, m.y, 11, 2.6, 2.2, pen.pal.roofLit);
    line(pen, pen.pal.ink, 0.4, (c) => { for (let i = 0; i < 7; i += 1) { c.moveTo(m.x - 4.8 + i * 1.6, m.y); c.lineTo(m.x - 4.8 + i * 1.6, m.y - 2.6); } });
    people(pen, m.x, m.y + 0.9, 6, 9, 51);
  },
  'council-elm': (pen, m) => {
    for (const s of [-1, 1]) shape(pen, pen.pal.roofLit, (c) => { c.moveTo(m.x + s * 4 - 2.4, m.y); c.quadraticCurveTo(m.x + s * 4, m.y - 5.6, m.x + s * 4 + 2.4, m.y); c.closePath(); });
    tree(pen, m.x, m.y, 3);
  },
  parking: (pen, m) => {
    shape(pen, mix(pen.pal.slate, pen.pal.wall, 0.45), (c) => c.rect(m.x - 5.6, m.y - 7, 11.2, 7));
    line(pen, pen.pal.wall, 0.3, (c) => { for (let i = 1; i < 7; i += 1) for (const v of [0, 4.4]) { c.moveTo(m.x - 5.6 + i * 1.6, m.y - v); c.lineTo(m.x - 5.6 + i * 1.6, m.y - v - 2.5); } });
    for (let i = 0; i < 6; i += 1) if (chance(3, seedOf(m), i) < 0.75) { pen.ctx.fillStyle = i % 3 ? pen.pal.ink : pen.pal.red; pen.ctx.fillRect(m.x - 5.2 + i * 1.6, m.y - 2.2 - (i % 2) * 4.4, 0.8, 1.7); }
  },
  signpost: (pen, m) => {
    line(pen, pen.pal.ink, 0.7, (c) => { c.moveTo(m.x, m.y); c.lineTo(m.x, m.y - 7.4); });
    shape(pen, pen.pal.wall, (c) => c.rect(m.x - 3, m.y - 7.6, 6, 3.4));
    line(pen, pen.pal.red, 0.4, (c) => { c.moveTo(m.x - 2, m.y - 6.5); c.lineTo(m.x + 2, m.y - 6.5); c.moveTo(m.x - 2, m.y - 5.4); c.lineTo(m.x + 1, m.y - 5.4); });
    people(pen, m.x, m.y + 0.6, 4, 8, 8);
  },
  crowd: (pen, m) => {
    people(pen, m.x, m.y + 0.4, 16 + Math.round(m.size * 22), 14, 77);
    for (const [dx, h] of [[-4.6, 5], [0.4, 6.2], [4.4, 4.6]]) {
      line(pen, pen.pal.ink, 0.34, (c) => { c.moveTo(m.x + dx, m.y - 2); c.lineTo(m.x + dx, m.y - 2 - h); });
      shape(pen, dx > 0 && dx < 1 ? pen.pal.red : pen.pal.wall, (c) => c.rect(m.x + dx - 1.7, m.y - 2 - h, 3.4, 2));
    }
  },

  // The city's own.
  'state-house': (pen, m) => {
    block(pen, m.x, m.y, 13, 4.4, 2, mix(pen.pal.slate, pen.pal.wall, 0.2), mix(pen.pal.wall, '#b5543a', 0.42));
    windows(pen, m.x, m.y - 0.5, 12.4, 3.6, 9, 2, pen.pal.window ?? pen.pal.wall);
    block(pen, m.x, m.y - 4, 3, 5.4, 0, '', mix(pen.pal.wall, '#b5543a', 0.42));
    block(pen, m.x, m.y - 9.2, 2, 2.4, 0, '');
    shape(pen, pen.pal.wall, (c) => poly(c, m.x - 1.2, m.y - 11.6, m.x, m.y - 16.4, m.x + 1.2, m.y - 11.6));
  },
  steeple: (pen, m) => {
    block(pen, m.x + 2.4, m.y, 6.6, 3.6, 2.4, pen.pal.slate, mix(pen.pal.wall, '#b5543a', 0.36));
    block(pen, m.x - 2, m.y, 2.6, 7.4, 0, '', mix(pen.pal.wall, '#b5543a', 0.36));
    shape(pen, pen.pal.wall, (c) => poly(c, m.x - 3.3, m.y - 7.4, m.x - 2, m.y - 1 - m.size, m.x - 0.7, m.y - 7.4));
  },
  'city-hall': (pen, m) => {
    block(pen, m.x, m.y, 13, 6, 2.2, pen.pal.slate);
    windows(pen, m.x, m.y - 0.6, 12.4, 5, 9, 3);
    block(pen, m.x, m.y - 5, 4, 12, 0, '');
    windows(pen, m.x, m.y - 6, 3.4, 9, 2, 5);
    shape(pen, pen.pal.slate, (c) => { c.moveTo(m.x - 2.2, m.y - 17); c.quadraticCurveTo(m.x - 1.4, m.y - 21.4, m.x, m.y - 22); c.quadraticCurveTo(m.x + 1.4, m.y - 21.4, m.x + 2.2, m.y - 17); c.closePath(); });
    line(pen, pen.pal.night ? '#e9dcc0' : pen.pal.ink, 0.8, (c) => { c.moveTo(m.x, m.y - 21.8); c.lineTo(m.x, m.y - 24.8); });
  },
  penitentiary: (pen, m) => {
    // Eastern State, cell blocks like the spokes of a wheel.
    shape(pen, mix(pen.pal.wall, pen.pal.ink, 0.12), (c) => c.rect(m.x - 7.4, m.y - 11.6, 14.8, 11.6), true, 0.7);
    line(pen, pen.pal.slate, 1.35, (c) => { for (let i = 0; i < 7; i += 1) { const a = (i / 7) * Math.PI * 2 + 0.3; c.moveTo(m.x, m.y - 5.8); c.lineTo(m.x + Math.cos(a) * 6, m.y - 5.8 + Math.sin(a) * 4.7); } });
    shape(pen, pen.pal.wall, (c) => c.arc(m.x, m.y - 5.8, 1.3, 0, 7));
  },
  waterworks: (pen, m) => {
    block(pen, m.x, m.y, 9, 2.6, 1.1, mix(pen.pal.pine, pen.pal.wall, 0.4));
    shape(pen, pen.pal.wall, (c) => poly(c, m.x - 2.6, m.y - 2.6, m.x, m.y - 5, m.x + 2.6, m.y - 2.6));
    line(pen, pen.pal.ink, 0.4, (c) => { for (let i = 0; i < 6; i += 1) { c.moveTo(m.x - 3.8 + i * 1.5, m.y); c.lineTo(m.x - 3.8 + i * 1.5, m.y - 2.5); } });
  },
  museum: (pen, m) => {
    block(pen, m.x, m.y, 12, 3.4, 0.8, mix(pen.pal.roofLit, '#c89b3c', 0.5), mix(pen.pal.wall, '#c89b3c', 0.3));
    for (const s of [-1, 0, 1]) {
      shape(pen, mix(pen.pal.wall, '#c89b3c', 0.2), (c) => poly(c, m.x + s * 4.2 - 2.2, m.y - 4, m.x + s * 4.2, m.y - 5.9, m.x + s * 4.2 + 2.2, m.y - 4));
    }
    line(pen, pen.pal.ink, 0.36, (c) => { for (let i = 0; i < 9; i += 1) { c.moveTo(m.x - 5 + i * 1.25, m.y); c.lineTo(m.x - 5 + i * 1.25, m.y - 3.4); } });
  },
  stadium: (pen, m) => {
    shape(pen, mix(pen.pal.wall, pen.pal.slate, 0.4), (c) => c.ellipse(m.x, m.y - 4.6, 7.4, 4.8, 0, 0, 7));
    shape(pen, pen.pal.lawn, (c) => c.ellipse(m.x, m.y - 4.4, 4.4, 2.5, 0, 0, 7));
  },
  elm: (pen, m) => {
    line(pen, pen.pal.ink, 1.1, (c) => { c.moveTo(m.x, m.y); c.lineTo(m.x, m.y - 4); });
    for (const [dx, dy, r] of [[-2.6, -5, 2.4], [2.6, -5.2, 2.4], [0, -7.2, 3]]) tree(pen, m.x + dx, m.y + dy + r, r);
  },
};

export function drawMark(pen: Pen, mark: Mark, era: number, air: number) {
  DRAW[mark.glyph](pen, mark, era, air);
}
