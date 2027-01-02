import type { DistrictId, TransitCorridorKind } from '../../sim/types';
import { type Pen, fade, line, mix, paletteFor, poly, quad, shape } from './ink';
import { drawMark, smoke } from './marks';
import { DELAWARE_BANK, type Point, SCHUYLKILL, chance, delawareBank, patchiness, schuylkillAt } from './plat';
import { type CitySurvey, type DistrictSurvey, LAND, LOT, type Mark, USE } from './survey';

export interface Lettering extends Point {
  halfWidth: number;
  lines: number;
}

export interface SheetView {
  /** Device pixels to one map unit. */
  scale: number;
  /** Map coordinates of the sheet's top left corner. */
  left: number;
  top: number;
  /** Device pixels. */
  width: number;
  height: number;
  night: boolean;
  /** The Lens wash over each District. */
  wash: Record<DistrictId, string>;
  /** Where each District's name is lettered, and the room it needs. */
  names: Record<DistrictId, Lettering>;
}

function penFor(ctx: CanvasRenderingContext2D, survey: CitySurvey, view: SheetView): Pen {
  const { scale } = view;
  return {
    ctx, scale,
    pal: paletteFor(survey.era, view.night),
    hair: 0.62 / scale,
    detail: scale < 1.3 ? 0 : scale < 2.2 ? 1 : 2,
  };
}


function trace(c: CanvasRenderingContext2D, pts: readonly Point[], dx = 0, dy = 0, move = true) {
  // Midpoint curves keep the banks smooth.
  if (move) c.moveTo(pts[0].x + dx, pts[0].y + dy);
  for (let i = 1; i < pts.length - 1; i += 1) {
    c.quadraticCurveTo(pts[i].x + dx, pts[i].y + dy, (pts[i].x + pts[i + 1].x) / 2 + dx, (pts[i].y + pts[i + 1].y) / 2 + dy);
  }
  const z = pts[pts.length - 1];
  c.lineTo(z.x + dx, z.y + dy);
}

/** The Jersey shore, a wide stream away. */
const JERSEY = DELAWARE_BANK.map((b, i) => ({ x: b.x + 50 + i * 3.4 + Math.sin(i * 1.7) * 3, y: b.y + 6 + i }));

/** Country roads out of town. */
const ROADS: [Point[], number][] = [
  [[{ x: 74, y: 294 }, { x: 10, y: 262 }, { x: -80, y: 236 }, { x: -260, y: 190 }, { x: -520, y: 150 }], 1690],
  [[{ x: 66, y: 488 }, { x: 0, y: 520 }, { x: -110, y: 566 }, { x: -260, y: 640 }], 1690],
  [[{ x: 236, y: 38 }, { x: 214, y: 10 }, { x: 196, y: -20 }], 1690],
  [[{ x: 478, y: 54 }, { x: 500, y: 14 }, { x: 512, y: -20 }], 1690],
  [[{ x: 262, y: 226 }, { x: 232, y: 176 }, { x: 206, y: 158 }], 1700],
  [[{ x: 334, y: 154 }, { x: 346, y: 208 }, { x: 345, y: 280 }], 1690],
  [[{ x: 540, y: 398 }, { x: 620, y: 420 }, { x: 760, y: 470 }, { x: 980, y: 520 }], 1720],
  [[{ x: 552, y: 372 }, { x: 640, y: 300 }, { x: 760, y: 210 }, { x: 900, y: 60 }], 1764],
];

function inDistricts(survey: CitySurvey, x: number, y: number): boolean {
  return survey.districts.some(({ plat }) => {
    const q = plat.polygon;
    let inside = false;
    for (let i = 0, j = q.length - 1; i < q.length; j = i, i += 1) {
      if (q[i].y > y !== q[j].y > y && x < ((q[j].x - q[i].x) * (y - q[i].y)) / (q[j].y - q[i].y) + q[i].x) inside = !inside;
    }
    return inside;
  });
}


/** Woods, farms and roads beyond the Districts: quiet, so the city stands out. */
function* drawCountry(pen: Pen, survey: CitySurvey, view: SheetView): Generator<void, void> {
  const { ctx, pal } = pen;
  const { year, seed } = survey;
  const ink = pal.night ? '#8d8672' : pal.ink;
  const right = view.left + view.width / view.scale;
  const bottom = view.top + view.height / view.scale;
  const wooded = 0.86 - Math.min(1, Math.max(0, (year - 1682) / 170)) * 0.58 - Math.max(0, Math.min(1, (year - 1900) / 80)) * 0.08;
  const town = Math.max(0, Math.min(1, (year - 1850) / 110));
  const step = 14;
  const rills = pen.detail === 0 ? 4 : 6;
  const woods: [number, number, number][] = [];
  const homes: [number, number][] = [];
  const furrows = new Path2D();
    for (let gy = Math.floor(view.top / step); gy * step < bottom; gy += 1) {
    if (gy % 6 === 0) yield;
    for (let gx = Math.floor(view.left / step); gx * step < right; gx += 1) {
      const r = chance(seed + 11, gx + 500, gy + 500);
      const x = gx * step + r * 6;
      const y = gy * step + chance(seed + 12, gx + 500, gy + 500) * 6;
      const bank = delawareBank(y);
      if ((x > bank - 6 && x < bank + 90) && x < JERSEY[Math.min(JERSEY.length - 1, Math.max(0, Math.round((y + 10) / 62)))].x + 9) continue;
      if (Math.abs(x - schuylkillAt(y)) < 15 || inDistricts(survey, x + 3, y + 3) || inDistricts(survey, x - 3, y - 4) || inDistricts(survey, x + 10, y)) continue;
      const near = Math.max(0, 1 - Math.hypot(x - 320, y - 330) / 420);
      const parkland = x > 206 && x < 262 && y > 156 && y < 224 && year > 1866;
      const wild = patchiness(seed + 2, x, y, 46);
      // North of Spring Garden the city itself ran on after 1860.
      const inTown = x > 240 && x < 346 && y > 154 && y < 224 ? (year - 1846) / 60 : (town - 0.35) * (0.3 + near);
      if (parkland || wild < wooded) {
        const n = parkland ? 3 : 2 + Math.floor(r * 3);
        for (let k = 0; k < n; k += 1) woods.push([x + chance(seed, gx * 9 + k, gy) * 12 - 3, y + chance(seed, gy * 9 + k, gx) * 10, 1.5 + chance(seed, k, gx + gy) * 1.2]);
      } else if (r < inTown) {
        for (let k = 0; k < 7; k += 1) homes.push([x + (k % 4) * 2.7, y + Math.floor(k / 4) * 4]);
      } else if (wild < wooded + 0.5) {
        // Fields lie together in farms, each ploughed one way.
        const a = chance(seed + 4, Math.round(gx / 3), Math.round(gy / 2)) * 1.3 - 0.65;
        const c = Math.cos(a);
        const s = Math.sin(a);
        for (let k = 0; k < rills; k += 1) {
          const v = (k * 12.6) / rills - 5;
          const fx = (gx + 0.5) * step - v * s;
          const fy = (gy + 0.5) * step + v * c;
          const l = 4.6 + chance(seed, gx * 7 + k, gy) * 2.6;
          furrows.moveTo(fx - l * c, fy - l * s);
          furrows.lineTo(fx + l * c, fy + l * s);
        }
        if (r < 0.12) homes.push([x, y]);
      }
    }
  }
  yield;
  ctx.lineWidth = Math.max(0.3, pen.hair * 0.9);
  ctx.strokeStyle = fade(pal.night ? ink : mix(pal.field, ink, 0.3), pen.detail === 0 ? 0.24 : 0.3);
  ctx.stroke(furrows);
  for (const [road, from] of ROADS) {
    if (year < from) continue;
    line(pen, fade(ink, 0.34), 2.1, (c) => trace(c, road));
    line(pen, pal.paper, 1.4, (c) => trace(c, road));
  }
  yield;
  // Woods in one pass: crowns, then their shaded sides.
  const crowns = new Path2D();
  const shade = new Path2D();
  for (const [x, y, r] of woods) {
    crowns.moveTo(x + r, y);
    crowns.arc(x, y, r, 0, 7);
    shade.moveTo(x + r * 0.8, y - r * 0.6);
    shade.arc(x, y, r, -0.6, 2.2);
  }
  ctx.fillStyle = fade(pal.tree, pal.night ? 0.45 : 0.5);
  ctx.fill(crowns);
  ctx.strokeStyle = fade(pal.night ? pal.tree : pal.treeDark, 0.6);
  ctx.stroke(shade);
  const huts = new Path2D();
  for (const [x, y] of homes) huts.rect(x, y, 2, 1.5);
  ctx.fillStyle = fade(pal.night ? '#a08c5c' : pal.roof, 0.42);
  ctx.fill(huts);
  // Camden, across the ferry, from the 1820s.
  if (year > 1826) {
    const rows = Math.min(9, Math.round((year - 1820) / 11));
    ctx.fillStyle = fade(pal.night ? '#a08c5c' : pal.roof, 0.5);
    ctx.beginPath();
    for (let i = 0; i < rows; i += 1) for (let k = 0; k < 4; k += 1) ctx.rect(539 + k * 8 - (i % 9) * 0.9, 344 + i * 7.6, 6, 2.3);
    ctx.fill();
  }
}

function drawRivers(pen: Pen) {
  const { ctx, pal } = pen;
  ctx.lineJoin = 'round';
  // Schuylkill: ink bank, water, then finer and finer lines following the shore.
  const bands: [number, string][] = [[17.4, pal.waterInk], [16.2, pal.water]];
  const cuts = pen.detail === 0 ? [11.5] : [13.2, 10, 6.6];
  cuts.forEach((w, i) => {
    bands.push([w, mix(pal.water, pal.waterInk, 0.5 - i * 0.12)]);
    bands.push([w - Math.max(0.7, pen.hair * 1.7), pal.water]);
  });
  for (const [w, color] of bands) line(pen, color, w, (c) => trace(c, SCHUYLKILL));
  const stream = (c: CanvasRenderingContext2D) => {
    trace(c, DELAWARE_BANK);
    trace(c, [...JERSEY].reverse(), 0, 0, false);
    c.closePath();
  };
  ctx.save();
  ctx.beginPath();
  stream(ctx);
  ctx.fillStyle = pal.water;
  ctx.fill();
  ctx.clip();
  const lines = pen.detail === 0 ? 3 : 6;
  for (let i = 1; i <= lines; i += 1) {
    const d = i * (pen.detail === 0 ? 3 : 1.7) + i * i * 0.22;
    const tone = fade(pal.waterInk, 0.62 * (1 - i / (lines + 1.5)));
    line(pen, tone, 0.3, (c) => { trace(c, DELAWARE_BANK, d, d * 0.12); trace(c, JERSEY, -d, 0); });
  }
  if (pen.detail > 0) {
    // Soundings in fathoms, as on the old harbour charts.
    ctx.fillStyle = fade(pal.waterInk, 0.6);
    ctx.font = 'italic 4.6px Georgia, serif';
    for (let i = 0; i < 26; i += 1) {
      const y = 16 + i * 22;
      const t = 0.42 + (i % 3) * 0.16;
      if (y > 215 && y < 372) continue;
      ctx.fillText(String(3 + ((i * 5) % 6)), delawareBank(y) + 62 * t + y * 0.02, y);
    }
  }
  ctx.restore();
  line(pen, pal.waterInk, 0.8, (c) => trace(c, DELAWARE_BANK));
  line(pen, pal.waterInk, 0.6, (c) => trace(c, JERSEY));
}

/** A District's paper: the Lens wash, pooled darker at its edge like watercolour. */
function drawGround(pen: Pen, d: DistrictSurvey, wash: string) {
  const { ctx, pal } = pen;
  const base = pal.night ? mix(wash, '#23262b', 0.2) : wash;
  ctx.beginPath();
  poly(ctx, ...d.plat.polygon.flatMap((q) => [q.x, q.y]));
  ctx.fillStyle = base;
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.lineJoin = 'round';
  for (const [w, a] of [[7, 0.1], [3.4, 0.14]]) {
    ctx.strokeStyle = fade(mix(base, pal.ink, 0.45), a);
    ctx.lineWidth = w;
    ctx.stroke();
  }
  ctx.restore();
}

const ROOF_HEIGHT: number[] = [];
ROOF_HEIGHT[LOT.house] = 1.35;
ROOF_HEIGHT[LOT.row] = 1.5;
ROOF_HEIGHT[LOT.tall] = 2.3;
ROOF_HEIGHT[LOT.shuttered] = 1.5;
ROOF_HEIGHT[LOT.solar] = 1.7;

interface Built {
  walls: Path2D; sides: Path2D; roofs: Path2D; lit: Path2D; warm: Path2D; shut: Path2D; shutRoofs: Path2D;
  party: Path2D; openings: Path2D; boards: Path2D; panels: Path2D; shadow: Path2D;
}

const newBuilt = (): Built => ({
  walls: new Path2D(), sides: new Path2D(), roofs: new Path2D(), lit: new Path2D(), warm: new Path2D(), shut: new Path2D(), shutRoofs: new Path2D(),
  party: new Path2D(), openings: new Path2D(), boards: new Path2D(), panels: new Path2D(), shadow: new Path2D(),
});

/** Raises every lot `pick` accepts, joining neighbours into terraces, and returns the paths to ink. */
function raise(pen: Pen, d: DistrictSurvey, pick: (lot: number) => boolean): Built {
  const out = newBuilt();
  const { plat, lots: stands } = d;
  const { cos, sin, origin, lots } = plat;
  const sideAtEnd = sin > 0.02;
  const sideAtStart = sin < -0.02;
  const X = (u: number, v: number) => origin.x + u * cos - v * sin;
  const Y = (u: number, v: number) => origin.y + u * sin + v * cos;
  const coarse = pen.detail === 0;
  for (const row of plat.rows) {
    // On a small screen the back alleys close up into the block.
    if (coarse && row.alley) continue;
    const { v0, v1 } = row;
    const vm = (v0 + v1) / 2;
    let i = row.first;
    const end = row.first + row.count;
    while (i < end) {
      const what = stands[i];
      if (!what || what === LOT.vacant || what === LOT.garden || what === LOT.burnt || !pick(i)) { i += 1; continue; }
      const alone = what === LOT.house && !coarse;
      const inPairs = plat.style === 'twin' && !coarse;
      let j = i + 1;
      // Terraces were put up a few houses at a time, so roofs change along a street.
      if (!alone) while (j < end && (coarse || lots.chance[j] > 0.16) && stands[j] === what && pick(j) && !(inPairs && (j - row.first) % 2 === 0)) j += 1;
      const r = lots.chance[i];
      let a = lots.u0[i];
      let b = lots.u1[j - 1];
      if (alone) { const w = b - a; a += w * (0.06 + r * 0.16); b -= w * 0.12; } else if (inPairs) b -= 0.75;
      const h = ROOF_HEIGHT[what] * (row.alley ? 0.72 : 1);
      const x0 = X(a, v0); const y0 = Y(a, v0) - h;
      const x1 = X(b, v0); const y1 = Y(b, v0) - h;
      const x2 = X(b, v1); const y2 = Y(b, v1) - h;
      const x3 = X(a, v1); const y3 = Y(a, v1) - h;
      const mx0 = X(a, vm); const my0 = Y(a, vm) - h - 0.35;
      const mx1 = X(b, vm); const my1 = Y(b, vm) - h - 0.35;
      const empty = what === LOT.shuttered;
      if (!coarse) quad(out.shadow, x2, y2 + h, x2 + 1.3, y2 + h - 0.4, x1 + 1.3, y1 + h * 0.5, x1, y1);
      quad(empty ? out.shut : out.walls, x3, y3, x2, y2, x2, y2 + h, x3, y3 + h);
      if (sideAtEnd && !coarse) quad(out.sides, x2, y2, x1, y1, x1, y1 + h, x2, y2 + h);
      if (sideAtStart && !coarse) quad(out.sides, x3, y3, x0, y0, x0, y0 + h, x3, y3 + h);
      quad(empty ? out.shutRoofs : out.roofs, x0, y0, x1, y1, mx1, my1, mx0, my0);
      quad(empty ? out.shutRoofs : what === LOT.tall ? out.roofs : r < 0.42 ? out.warm : out.lit, mx0, my0, mx1, my1, x2, y2, x3, y3);
      if (pen.detail > 0) {
        for (let k = i; k < j; k += 1) {
          const u = lots.u0[k];
          const w = lots.u1[k] - u;
          if (k > i) { out.party.moveTo(X(u, vm), Y(u, vm) - h - 0.35); out.party.lineTo(X(u, v1), Y(u, v1)); }
          if (empty) {
            const l = X(u + w * 0.2, v1); const t = Y(u + w * 0.2, v1);
            out.boards.moveTo(l, t - h * 0.8); out.boards.lineTo(l + w * 0.6, t - h * 0.15);
            out.boards.moveTo(l + w * 0.6, t - h * 0.8); out.boards.lineTo(l, t - h * 0.15);
          } else if (what === LOT.solar) {
            quad(out.panels, X(u + w * 0.18, vm + 0.25), Y(u + w * 0.18, vm + 0.25) - h - 0.3, X(u + w * 0.82, vm + 0.25), Y(u + w * 0.82, vm + 0.25) - h - 0.3,
              X(u + w * 0.82, v1 - 0.35), Y(u + w * 0.82, v1 - 0.35) - h, X(u + w * 0.18, v1 - 0.35), Y(u + w * 0.18, v1 - 0.35) - h);
          }
          if (!empty && pen.detail > 1 && !row.alley) {
            // A door, a window beside it, and windows above.
            const q = X(u + w * 0.2, v1); const t = Y(u + w * 0.2, v1);
            out.openings.rect(q, t - h * 0.46, w * 0.2, h * 0.46);
            out.openings.rect(q + w * 0.36, t - h * 0.44, w * 0.2, h * 0.26);
            out.openings.rect(q, t - h * 0.88, w * 0.18, h * 0.24);
            out.openings.rect(q + w * 0.36, t - h * 0.88, w * 0.18, h * 0.24);
          }
        }
      } else if (what === LOT.solar) quad(out.panels, mx0, my0 + 0.3, mx1, my1 + 0.3, x2, y2 - 0.3, x3, y3 - 0.3);
      i = j;
    }
  }
  return out;
}

function inkBuilt(pen: Pen, b: Built, d: DistrictSurvey, wash: string) {
  const { ctx, pal } = pen;
  const fill = (path: Path2D, color: string) => { ctx.fillStyle = color; ctx.fill(path); };
  const stroke = (path: Path2D, color: string, w: number) => { ctx.strokeStyle = color; ctx.lineWidth = Math.max(w, pen.hair); ctx.stroke(path); };
  fill(b.shadow, fade(pal.ink, 0.22));
  // Under curfew the shutters are closed: walls go dark all along the street.
  const wall = mix(mix(pal.wall, wash, pal.night ? 0.08 : 0.2), pal.pine, d.shutters * 0.72);
  // The Lens colour tints the roofs too, so it carries across a District that is all roofs.
  const tint = (roof: string, by: number) => mix(roof, wash, by);
  fill(b.walls, wall);
  fill(b.sides, mix(wall, pal.ink, 0.34));
  fill(b.roofs, tint(pal.roof, 0.16));
  fill(b.lit, tint(pal.roofLit, 0.36));
  fill(b.warm, tint(pal.roofWarm, 0.36));
  fill(b.shut, mix(pal.wall, pal.ink, 0.42));
  fill(b.shutRoofs, mix(pal.slate, pal.ink, 0.12));
  fill(b.panels, pal.night ? '#3f6a8f' : '#386389');
  if (pen.detail === 0) {
    stroke(b.walls, fade(pal.ink, 0.3), 0.2);
    return;
  }
  stroke(b.walls, fade(pal.ink, 0.72), 0.22);
  stroke(b.roofs, fade(pal.ink, 0.62), 0.22);
  stroke(b.lit, fade(pal.ink, 0.5), 0.2);
  stroke(b.warm, fade(pal.ink, 0.5), 0.2);
  stroke(b.shut, pal.ink, 0.24);
  stroke(b.party, fade(pal.ink, 0.42), 0.16);
  stroke(b.boards, pal.ink, 0.24);
  fill(b.openings, d.shutters > 0.3 ? pal.pine : pal.window ?? fade(pal.ink, 0.8));
}

/** Everything flat: fields, squares, streets, lots people left, street trees. */
function drawLand(pen: Pen, d: DistrictSurvey, survey: CitySurvey, wash: string) {
  const { ctx, pal } = pen;
  const { plat } = d;
  const { cos, sin, origin, lots } = plat;
  const X = (u: number, v: number) => origin.x + u * cos - v * sin;
  const Y = (u: number, v: number) => origin.y + u * sin + v * cos;
  const builtUp = new Uint8Array(plat.blocks.length);
  for (const row of plat.rows) {
    if (d.use[row.block]) { builtUp[row.block] = 1; continue; }
    for (let i = row.first; i < row.first + row.count; i += 1) if (d.lots[i]) { builtUp[row.block] = 1; break; }
  }
  const streets = new Path2D();
  const yards = new Path2D();
  const furrows = new Path2D();
  const greens = new Path2D();
  const trees: [number, number, number][] = [];
  const plot = (path: Path2D, q: Point[], grow: number) => {
    const c = { x: (q[0].x + q[2].x) / 2, y: (q[0].y + q[2].y) / 2 };
    poly(path, ...q.flatMap((s) => { const l = Math.hypot(s.x - c.x, s.y - c.y); return [s.x + ((s.x - c.x) / l) * grow, s.y + ((s.y - c.y) / l) * grow]; }));
  };
  // Holme's streets were staked long before they were built.
  const planned = d.id === 'old-city' || d.id === 'center-square';
  const staked = new Path2D();
  plat.blocks.forEach((b, i) => {
    const q = b.quad;
    if (builtUp[i]) {
      plot(streets, q, 1.5);
      plot(yards, q, 0);
    }
    if (d.use[i] === USE.square) {
      plot(greens, q, 0);
      const n = 9;
      for (let k = 0; k < n; k += 1) {
        const t = k / n;
        const side = Math.floor(t * 4);
        const f = t * 4 - side;
        const m = q[side];
        const z = q[(side + 1) % 4];
        trees.push([m.x + (z.x - m.x) * f * 0.94 + (b.center.x - m.x) * 0.16, m.y + (z.y - m.y) * f * 0.94 + (b.center.y - m.y) * 0.16 + 0.6, 1.25]);
      }
      return;
    }
    if (d.use[i]) return;
    const s = Math.round(b.center.x * 7 + b.center.y * 13);
    if (builtUp[i]) {
      // Street trees along the south side, and a few in the yards.
      const every = pen.detail === 0 ? 2 : 1;
      for (let k = 0; k < 4; k += every) {
        if (chance(s, k, 61) >= d.trees) continue;
        const t = (k + 0.5) / 4;
        trees.push([q[3].x + (q[2].x - q[3].x) * t, q[3].y + (q[2].y - q[3].y) * t + 1.25, 1.05 + chance(s, k, 62) * 0.55]);
      }
      if (d.trees > 0.3 && chance(s, 9, 9) < d.trees) trees.push([b.center.x + (b.chance - 0.5) * 6, b.center.y + 1, 1.5]);
      return;
    }
    if (planned) plot(staked, q, 0);
    const kind = d.land[i];
    const w = q[1].x - q[0].x;
    const h = q[3].y - q[0].y;
    if (kind === LAND.wood) {
      const n = pen.detail === 0 ? 5 : 8;
      for (let k = 0; k < n; k += 1) {
        const fu = chance(s, k, 1);
        const fv = chance(s, k, 2);
        trees.push([q[0].x + (q[1].x - q[0].x) * fu + (q[3].x - q[0].x) * fv, q[0].y + (q[1].y - q[0].y) * fu + (q[3].y - q[0].y) * fv + 1, 1.25 + chance(s, k, 3) * 0.95]);
      }
    } else if (kind === LAND.orchard) {
      for (let k = 0; k < 12; k += 1) {
        const fu = ((k % 4) + 0.5) / 4;
        const fv = (Math.floor(k / 4) + 0.5) / 3;
        trees.push([q[0].x + (q[1].x - q[0].x) * fu + (q[3].x - q[0].x) * fv, q[0].y + (q[1].y - q[0].y) * fu + (q[3].y - q[0].y) * fv + 0.6, 0.72]);
      }
    } else if (kind === LAND.field) {
      const down = chance(77, Math.round(b.center.x / 26), Math.round(b.center.y / 19)) < 0.5;
      const n = Math.max(3, Math.round((down ? w : h) / (pen.detail === 0 ? 2.6 : 1.5)));
      for (let k = 0; k <= n; k += 1) {
        const f = k / n;
        const [a0, a1, b0, b1] = down ? [q[0], q[1], q[3], q[2]] : [q[0], q[3], q[1], q[2]];
        furrows.moveTo(a0.x + (a1.x - a0.x) * f, a0.y + (a1.y - a0.y) * f);
        furrows.lineTo(b0.x + (b1.x - b0.x) * f, b0.y + (b1.y - b0.y) * f);
      }
    } else {
      for (let k = 0; k < 4; k += 1) {
        const x = q[0].x + w * chance(s, k, 5);
        const y = q[0].y + h * chance(s, k, 6);
        furrows.moveTo(x, y); furrows.lineTo(x + 0.5, y - 0.8);
        furrows.moveTo(x + 0.6, y); furrows.lineTo(x + 1.3, y - 0.7);
      }
    }
  });
  ctx.fillStyle = fade(mix(wash, pal.street, 0.72), 0.95);
  ctx.fill(streets);
  ctx.fillStyle = mix(mix(wash, pal.street, 0.25), pal.ink, survey.year < 1800 ? 0.05 : 0.15);
  ctx.fill(yards);
  for (const road of plat.roads) {
    line(pen, fade(pal.ink, 0.5), 2.9, (c) => trace(c, road));
    line(pen, mix(wash, pal.street, 0.82), 2.1, (c) => trace(c, road));
  }
  ctx.strokeStyle = fade(mix(pal.field, pal.ink, 0.42), 0.55);
  ctx.lineWidth = Math.max(0.24, pen.hair * 0.85);
  ctx.stroke(furrows);
  ctx.fillStyle = pal.lawn;
  ctx.fill(greens);
  ctx.strokeStyle = fade(pal.ink, 0.6);
  ctx.stroke(greens);

  // Lots people left, gardens people planted there, and burnt ground.
  const weeds = new Path2D();
  const bare = new Path2D();
  const beds = new Path2D();
  const plots = new Path2D();
  const char = new Path2D();
  const stumps = new Path2D();
  for (const row of plat.rows) {
    if (d.use[row.block]) continue;
    for (let i = row.first; i < row.first + row.count; i += 1) {
      const what = d.lots[i];
      if (what !== LOT.vacant && what !== LOT.garden && what !== LOT.burnt) continue;
      const u0 = lots.u0[i];
      const u1 = lots.u1[i];
      const q = [X(u0, row.v0), Y(u0, row.v0), X(u1, row.v0), Y(u1, row.v0), X(u1, row.v1), Y(u1, row.v1), X(u0, row.v1), Y(u0, row.v1)];
      const cx = (q[0] + q[4]) / 2;
      const cy = (q[1] + q[5]) / 2;
      if (what === LOT.garden) {
        poly(plots, ...q);
        beds.moveTo(q[0] + 0.3, cy - 0.5); beds.lineTo(q[2] - 0.3, cy - 0.5);
        beds.moveTo(q[6] + 0.3, cy + 0.6); beds.lineTo(q[4] - 0.3, cy + 0.6);
        if (lots.chance[i] < 0.2) trees.push([cx, cy + 0.8, 0.9]);
      } else if (what === LOT.vacant) {
        poly(bare, ...q);
        weeds.moveTo(cx - 0.4, cy + 0.6); weeds.lineTo(cx - 0.8, cy - 0.3);
        weeds.moveTo(cx - 0.3, cy + 0.6); weeds.lineTo(cx, cy - 0.5);
        if (lots.chance[i] < 0.13) trees.push([cx, cy + 0.8, 1]);
      } else {
        poly(char, ...q);
        stumps.rect(q[6], q[7] - 1.1, 0.45, 1.1);
        if (lots.chance[i] < 0.5) stumps.rect(cx, cy - 1.4, 0.5, 1.6);
      }
    }
  }
  ctx.fillStyle = mix(pal.lawn, pal.street, 0.35);
  ctx.fill(bare);
  ctx.strokeStyle = fade(pal.treeDark, 0.8);
  ctx.stroke(weeds);
  ctx.fillStyle = mix(pal.lawn, pal.tree, 0.45);
  ctx.fill(plots);
  ctx.strokeStyle = fade(pal.treeDark, 0.9);
  ctx.stroke(beds);
  ctx.fillStyle = fade(pal.char, 0.66);
  ctx.fill(char);
  ctx.fillStyle = pal.char;
  ctx.fill(stumps);
  return { trees, staked: planned && survey.year < 1862 ? staked : null };
}

function drawTrees(pen: Pen, trees: [number, number, number][]) {
  const { ctx, pal } = pen;
  const crowns = new Path2D();
  const shade = new Path2D();
  for (const [x, y, r] of trees) {
    crowns.moveTo(x + r, y - r);
    crowns.arc(x, y - r, r, 0, 6.3);
    if (pen.detail === 0) continue;
    shade.moveTo(x + r * 0.83, y - r - r * 0.56);
    shade.arc(x, y - r, r, -0.6, 2.2);
  }
  // Too small for a shaded side on a coarse sheet, so the crown is darker.
  ctx.fillStyle = pen.detail === 0 ? mix(pal.tree, pal.treeDark, 0.38) : pal.tree;
  ctx.fill(crowns);
  ctx.fillStyle = fade(pal.treeDark, 0.62);
  ctx.fill(shade);
  if (pen.detail > 0) {
    ctx.strokeStyle = fade(pal.treeDark, 0.9);
    ctx.lineWidth = Math.max(0.2, pen.hair * 0.8);
    ctx.stroke(crowns);
  }
}

/** Handbills on the walls when people are free to print or angry enough to risk it. */
function drawBroadsides(pen: Pen, d: DistrictSurvey) {
  if (d.broadsides < 0.12) return;
  const { plat } = d;
  const { cos, sin, origin, lots } = plat;
  const { ctx, pal } = pen;
  const sheets = new Path2D();
  for (const row of plat.rows) {
    if (row.alley || d.use[row.block]) continue;
    for (let i = row.first; i < row.first + row.count; i += 1) {
      if (!d.lots[i] || d.lots[i] === LOT.vacant || lots.chance[i] > d.broadsides * 0.62) continue;
      const u = (lots.u0[i] + lots.u1[i]) / 2;
      const x = origin.x + u * cos - row.v1 * sin;
      const y = origin.y + u * sin + row.v1 * cos;
      sheets.rect(x - 0.62, y - 1.35, 1.15, 1.3);
    }
  }
  ctx.fillStyle = '#fffdf4';
  ctx.fill(sheets);
  ctx.strokeStyle = pal.red;
  ctx.lineWidth = Math.max(0.26, pen.hair * 0.8);
  ctx.stroke(sheets);
}

/** Leaves room for the District's name, the way an engraver would. */
function clearName(pen: Pen, d: DistrictSurvey, name: Lettering, wash: string) {
  const { ctx, pal } = pen;
  const base = pal.night ? mix(wash, '#23262b', 0.12) : mix(wash, pal.wall, 0.12);
  const w = name.halfWidth + 9;
  const h = name.lines > 1 ? 25 : 20;
  ctx.save();
  ctx.beginPath();
  poly(ctx, ...d.plat.polygon.flatMap((q) => [q.x, q.y]));
  ctx.clip();
  ctx.translate(name.x, name.y + (name.lines > 1 ? 0 : 1));
  ctx.scale(1, h / w);
  const g = ctx.createRadialGradient(0, 0, w * 0.4, 0, 0, w);
  g.addColorStop(0, fade(base, 0.82));
  g.addColorStop(0.55, fade(base, 0.68));
  g.addColorStop(1, fade(base, 0));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(0, 0, w, 0, 7);
  ctx.fill();
  ctx.restore();
}

function drawPort(pen: Pen, survey: CitySurvey) {
  const { ctx, pal } = pen;
  const { year, seed } = survey;
  // Piers out from the bank, thickest at High Street and thinning both ways.
  const reach = 26 + survey.wharves * 210;
  const wood = pal.night ? '#7d6c50' : mix(pal.roofLit, pal.wall, 0.4);
  for (let y = 300 - survey.wharves * 130; y < 560; y += 8.2 - survey.wharves * 1.6) {
    const r = chance(seed, Math.round(y * 3), 5);
    if (Math.abs(y - 398) > reach * (0.7 + r * 0.5) || (y - 398 > 0 && Math.abs(y - 398) > reach * 0.68)) continue;
    const x = delawareBank(y) - 0.6;
    const slope = (delawareBank(y + 8) - delawareBank(y - 8)) / 16;
    const long = (year < 1840 ? 4.5 : 7) + r * (year < 1840 ? 2.4 : 4.6);
    const w = year < 1840 ? 1.5 : 2.4;
    const gone = year > 1962 && r < 0.6 && year < 2030;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(-slope * 0.6);
    if (gone) {
      ctx.fillStyle = pal.waterInk;
      ctx.beginPath();
      for (let k = 0; k < 5; k += 1) { ctx.rect(k * 1.7 + 1, -w / 2, 0.5, 0.5); ctx.rect(k * 1.7 + 1, w / 2 - 0.4, 0.5, 0.5); }
      ctx.fill();
    } else {
      const green = year > 2004 && r > 0.72;
      shape(pen, green ? pal.tree : wood, (c) => c.rect(0, -w / 2, long, w), true, 0.3);
      if (!green && year > 1845 && r > 0.45) shape(pen, pal.slate, (c) => c.rect(1.4, -w / 2 + 0.3, long - 2.2, w - 0.6), pen.detail > 0, 0.2);
    }
    ctx.restore();
  }
  // Ships, at the piers and in the stream. Sail, then steam, then a few large hulls.
  for (let i = 0; i < survey.ships; i += 1) {
    const r = chance(seed, i, 71);
    const atPier = i % 3 !== 0;
    const y = atPier ? 398 + ((i * 0.618) % 1 - 0.54 + r * 0.03) * reach * 1.3 : 190 + ((i * 0.618) % 1) * 370;
    if (y < 176 || y > 566) continue;
    const across = atPier ? 13 + r * (y > 214 && y < 372 ? 1 : 6) : 22 + chance(seed, i, 73) * 24;
    // Keep the river's own name clear.
    if (!atPier && y > 214 && y < 372) continue;
    const x = delawareBank(y) + across;
    const steam = year > 1838 && chance(seed, i, 74) < (year - 1838) / 66;
    if (!steam || (year > 1985 && i % 2)) sailingShip(pen, x, y, year > 1985 ? 0.62 : 0.8 + r * 0.42, year > 1985 ? 1 : r < 0.4 ? 3 : 2);
    else steamer(pen, x, y, 0.8 + r * 0.6, year, i);
  }
}

function sailingShip(pen: Pen, x: number, y: number, k: number, masts: number) {
  const { pal } = pen;
  const w = masts > 1 ? 4.6 * k : 2.6 * k;
  shape(pen, pal.night ? '#6b573c' : pal.roof, (c) => { c.moveTo(x - w, y - 1.5 * k); c.lineTo(x + w * 1.12, y - 1.8 * k); c.quadraticCurveTo(x + w * 0.8, y, x + w * 0.5, y); c.lineTo(x - w * 0.8, y); c.closePath(); }, true, 0.3);
  for (let m = 0; m < masts; m += 1) {
    const mx = x - w * 0.55 + (masts === 1 ? w * 0.6 : (m * w * 1.15) / (masts - 1));
    const h = (masts === 1 ? 6 : 7.4 - Math.abs(m - (masts - 1) / 2) * 1.2) * k;
    line(pen, pal.night ? '#cdbf9c' : pal.ink, 0.34, (c) => { c.moveTo(mx, y - 1.5 * k); c.lineTo(mx, y - 1.5 * k - h); });
    if (masts === 1) shape(pen, pal.wall, (c) => poly(c, mx, y - 1.5 * k - h, mx + 3.2 * k, y - 2.2 * k, mx, y - 2.2 * k), true, 0.2);
    else for (const [a, b, half] of [[0.16, 0.5, 1.5], [0.56, 0.86, 1.1]]) {
      shape(pen, pal.wall, (c) => { c.moveTo(mx - half * k, y - 1.5 * k - h * b); c.lineTo(mx + half * k, y - 1.5 * k - h * b); c.quadraticCurveTo(mx + half * 1.5 * k, y - 1.5 * k - h * (a + b) / 2, mx + half * 1.1 * k, y - 1.5 * k - h * a); c.lineTo(mx - half * 1.1 * k, y - 1.5 * k - h * a); c.closePath(); }, true, 0.2);
    }
  }
}

function steamer(pen: Pen, x: number, y: number, k: number, year: number, i: number) {
  const { pal } = pen;
  const w = (year > 1960 ? 7 : 5) * k;
  shape(pen, year > 1960 ? '#8c4434' : pal.ink, (c) => poly(c, x - w, y - 1.8 * k, x + w * 1.1, y - 2 * k, x + w * 0.85, y, x - w * 0.85, y), true, 0.3);
  if (year > 1960) {
    for (let j = 0; j < 5; j += 1) shape(pen, [pal.red, pal.pine, '#c89b3c', '#4b6f8c', pal.wall][(i + j) % 5], (c) => c.rect(x - w * 0.6 + j * 1.9 * k, y - (3.6 + (j % 2)) * k, 1.8 * k, (1.8 + (j % 2)) * k), pen.detail > 0, 0.18);
    shape(pen, pal.wall, (c) => c.rect(x - w * 0.95, y - 4.8 * k, 1.8 * k, 3 * k), true, 0.2);
    return;
  }
  shape(pen, pal.wall, (c) => c.rect(x - w * 0.55, y - 3.3 * k, w * 1.15, 1.5 * k), true, 0.22);
  shape(pen, pal.red, (c) => c.rect(x - 0.4 * k, y - 5.6 * k, 1.1 * k, 2.4 * k), true, 0.2);
  smoke(pen, x, y - 5.6 * k, 0.45, i);
}

/** Schuylkill crossings, the great Delaware bridges and the ferry to Jersey. */
function drawBridges(pen: Pen, survey: CitySurvey) {
  const { pal } = pen;
  const { year } = survey;
  const over = (y: number) => {
    const x = schuylkillAt(y);
    line(pen, pal.ink, 3.1, (c) => { c.moveTo(x - 11, y); c.lineTo(x + 11, y); });
    line(pen, pal.street, 2, (c) => { c.moveTo(x - 11, y); c.lineTo(x + 11, y); });
    if (pen.detail > 0) line(pen, pal.ink, 0.4, (c) => { for (let i = -1; i <= 1; i += 1) c.arc(x + i * 5.4, y + 2.8, 2.3, Math.PI, 0); });
  };
  if (year >= 1842) over(336);
  if (year >= 1866) over(446);
  if (year >= 1890) over(490);
  const span = (y0: number, y1: number, lean: number) => {
    const x0 = delawareBank(y0) - 4;
    const x1 = x0 + 74;
    const at = (t: number) => ({ x: x0 + (x1 - x0) * t, y: y0 + (y1 - y0) * t });
    const steel = pal.night ? '#8fb2c4' : mix('#46708a', pal.ink, 0.15);
    line(pen, steel, 1.5, (c) => { c.moveTo(x0, y0); c.lineTo(x1, y1); });
    const a = at(0.22);
    const b = at(0.78);
    line(pen, steel, 1, (c) => { for (const q of [a, b]) { c.moveTo(q.x - 0.8, q.y + 2); c.lineTo(q.x - 0.8, q.y - lean); c.moveTo(q.x + 0.8, q.y + 2); c.lineTo(q.x + 0.8, q.y - lean); } });
    line(pen, steel, 0.5, (c) => {
      c.moveTo(x0, y0);
      c.lineTo(a.x, a.y - lean);
      c.quadraticCurveTo((a.x + b.x) / 2, (a.y + b.y) / 2 + lean * 0.86, b.x, b.y - lean);
      c.lineTo(x1, y1);
      if (pen.detail > 0) for (let i = 1; i < 14; i += 1) {
        const t = 0.22 + (0.56 * i) / 14;
        const s = (t - 0.5) / 0.28;
        const q = at(t);
        c.moveTo(q.x, q.y); c.lineTo(q.x, q.y - lean * (0.08 + 0.92 * s * s));
      }
    });
  };
  if (year >= 1926) span(372, 362, 8.5);
  if (year >= 1957) span(548, 560, 7);
}

const LINE_OFFSET = 18;

/** Corridors in the dress of their time. */
function drawCorridors(pen: Pen, survey: CitySurvey, view: SheetView) {
  for (const c of survey.corridors) {
    if (!c.built) continue;
    const a = view.names[c.from];
    const b = view.names[c.to];
    if (a && b) corridor(pen, c.kind, { x: a.x, y: a.y + LINE_OFFSET }, { x: b.x, y: b.y + LINE_OFFSET }, survey.year);
  }
}

function corridor(pen: Pen, kind: TransitCorridorKind, a: Point, b: Point, year: number) {
  const { ctx, pal } = pen;
  const len = Math.hypot(b.x - a.x, b.y - a.y);
  const ux = (b.x - a.x) / len;
  const uy = (b.y - a.y) / len;
  const at = (t: number, off = 0): [number, number] => [a.x + ux * t - uy * off, a.y + uy * t + ux * off];
  const rule = (color: string, w: number, off = 0, dash?: number[]) => {
    ctx.save();
    if (dash) ctx.setLineDash(dash);
    line(pen, color, w, (c) => { c.moveTo(...at(0, off)); c.lineTo(...at(len, off)); });
    ctx.restore();
  };
  const ties = (gap: number, half: number, color: string, w: number) =>
    line(pen, color, w, (c) => { for (let t = gap / 2; t < len; t += gap) { c.moveTo(...at(t, -half)); c.lineTo(...at(t, half)); } });
  const stops = (gap: number, r: number, color: string) => {
    const n = Math.max(1, Math.round(len / gap));
    for (let i = 0; i <= n; i += 1) { const [x, y] = at((len * i) / n); shape(pen, color, (c) => c.arc(x, y, r, 0, 7), true, 0.5); }
  };
  switch (kind) {
    case 'river-ferry': {
      const s = schuylkillAt(a.y);
      rule(fade(pal.ink, 0.6), 2.4);
      rule(pal.street, 1.5);
      line(pen, pal.water, 5, (c) => { c.moveTo(s - 8, a.y); c.lineTo(s + 8, a.y); });
      ctx.save();
      ctx.setLineDash([1.4, 1.4]);
      line(pen, pal.ink, 0.6, (c) => { c.moveTo(s - 9, a.y); c.lineTo(s + 9, a.y); });
      ctx.restore();
      if (year >= 1805) return; // The Permanent Bridge replaced the Market Street ferry in 1805.
      sailingShip(pen, s, a.y + 1.4, 0.7, 1);
      return;
    }
    case 'turnpike':
      rule(fade(pal.ink, 0.85), 3.3);
      rule(pal.street, 2.2);
      rule(fade(pal.ink, 0.45), 0.3, 0, [2.4, 1.8]);
      return;
    case 'canal':
      rule(pal.waterInk, 3.4);
      rule(pal.water, 2.2);
      ties(13, 1.7, pal.ink, 0.7);
      return;
    case 'rail-horsecar':
    case 'streetcar':
      rule(fade(pal.ink, 0.7), 3.6);
      rule(pal.street, 2.7);
      ties(kind === 'streetcar' ? 2.6 : 3.4, 1.1, fade(pal.ink, 0.55), 0.3);
      rule(pal.ink, 0.42, -0.72);
      rule(pal.ink, 0.42, 0.72);
      if (kind === 'streetcar') stops(26, 1.15, pal.wall);
      return;
    case 'regional-rail':
      rule(pal.ink, 2.6);
      rule(pal.wall, 1.5, 0, [4.4, 4.4]);
      ties(4.4, 1.9, pal.ink, 0.4);
      stops(44, 1.5, pal.red);
      return;
    case 'subway-el':
      // The El on its legs, throwing a shadow on the street.
      ctx.save();
      ctx.translate(1.3, 1.5);
      rule(fade(pal.ink, 0.28), 4);
      ctx.restore();
      ties(3.6, 2.5, pal.ink, 0.6);
      rule(pal.ink, 3.2);
      rule(mix(pal.slate, pal.wall, 0.5), 2.1);
      rule(pal.ink, 0.36, -0.45);
      rule(pal.ink, 0.36, 0.45);
      stops(24, 1.7, pal.wall);
      return;
    case 'expressway':
      rule(pal.ink, 5.4);
      rule(mix(pal.slate, pal.wall, 0.45), 4.6);
      rule(pal.wall, 0.5, 0);
      rule(pal.wall, 0.34, -1.2, [2, 2]);
      rule(pal.wall, 0.34, 1.2, [2, 2]);
      return;
    case 'brt-greenway': {
      rule(fade(pal.ink, 0.7), 4.4);
      rule(mix(pal.tree, pal.wall, 0.32), 3.6);
      rule(pal.wall, 1.1);
      const crowns: [number, number, number][] = [];
      for (let t = 3; t < len; t += 5.4) for (const o of [-2.1, 2.1]) { const [x, y] = at(t + o, o); crowns.push([x, y + 0.9, 1]); }
      drawTrees(pen, crowns);
      stops(30, 1.3, pal.pine);
      return;
    }
  }
}

/**
 * Draws the whole sheet: country, rivers, port, then each District from its
 * fields to its towers. It pauses after each part so a caller can spread the
 * work over several frames; run to the end, it is one complete drawing.
 *
 * `country` is a finished drawing from `countrySteps` at the same view. Leave
 * it out to have the country drawn too.
 */
export function* engraveSteps(ctx: CanvasRenderingContext2D, survey: CitySurvey, view: SheetView, country?: CanvasImageSource): Generator<void, void> {
  const pen = penFor(ctx, survey, view);
  if (country) {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(country, 0, 0);
    onMap(ctx, view);
  } else yield* countrySteps(ctx, survey, view);
  yield;
  drawPort(pen, survey);
  yield;
  for (const d of survey.districts) {
    const wash = view.wash[d.id];
    drawGround(pen, d, wash);
    const { trees, staked } = drawLand(pen, d, survey, wash);
    yield;
    inkBuilt(pen, raise(pen, d, () => true), d, wash);
    drawBroadsides(pen, d);
    drawTrees(pen, trees);
    if (staked) {
      ctx.strokeStyle = fade(pen.pal.red, survey.year < 1730 ? 0.62 : 0.34);
      ctx.lineWidth = Math.max(0.32, pen.hair * 0.85);
      ctx.stroke(staked);
    }
    yield;
  }
  drawBridges(pen, survey);
  drawCorridors(pen, survey, view);
  yield;
  // Towers last, so the skyline stands in front of its own streets.
  for (const towers of [false, true]) {
    for (const d of survey.districts) for (const m of d.marks) if ((m.glyph === 'tower') === towers) drawMark(pen, m, survey.era, d.smoke);
    yield;
  }
  for (const d of survey.districts) clearName(pen, d, view.names[d.id], view.wash[d.id]);
}

function onMap(ctx: CanvasRenderingContext2D, view: SheetView) {
  ctx.setTransform(view.scale, 0, 0, view.scale, -view.left * view.scale, -view.top * view.scale);
  ctx.globalAlpha = 1;
  ctx.lineCap = 'butt';
  ctx.lineJoin = 'round';
}

/** Paper, farms, woods and both rivers. These change slowly, so one drawing serves many turns. */
export function* countrySteps(ctx: CanvasRenderingContext2D, survey: CitySurvey, view: SheetView): Generator<void, void> {
  const pen = penFor(ctx, survey, view);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = pen.pal.paper;
  ctx.fillRect(0, 0, view.width, view.height);
  onMap(ctx, view);
  yield* drawCountry(pen, survey, view);
  yield;
  drawRivers(pen);
  // The sheet runs out into bare paper either side, as engraved views do.
  const right = view.left + view.width / view.scale;
  const top = view.top;
  const tall = view.height / view.scale;
  for (const [from, to] of [[8, Math.min(8, view.left)], [576, Math.max(576, right)]]) {
    if (Math.abs(to - from) < 6) continue;
    const g = ctx.createLinearGradient(from, 0, from + Math.sign(to - from) * Math.min(330, Math.abs(to - from)), 0);
    g.addColorStop(0, fade(pen.pal.paper, 0));
    g.addColorStop(1, fade(pen.pal.paper, 0.93));
    ctx.fillStyle = g;
    ctx.fillRect(Math.min(from, to), top, Math.abs(to - from), tall);
  }
}

/** Beyond this many new lots a red outline for each says nothing. */
const MOST_OUTLINED = 1600;

/**
 * What has gone up since `before`, as outlines in red ink. The returned stroke
 * draws them in from nothing (`drawn` 0..1) at the given strength.
 */
export function newWork(before: CitySurvey, after: CitySurvey, view: SheetView): ((ctx: CanvasRenderingContext2D, drawn: number, strength: number) => void) | null {
  if (before.seed !== after.seed) return null;
  const paths: Path2D[] = [];
  const rings: Mark[] = [];
  let lots = 0;
  const stands = (what: number) => what !== LOT.land && what !== LOT.vacant && what !== LOT.burnt && what !== LOT.shuttered;
  const pen = { detail: 0 } as Pen;
  for (const d of after.districts) {
    const old = before.districts.find((o) => o.id === d.id);
    if (!old || old.lots.length !== d.lots.length) continue;
    const isNew = (i: number) => stands(d.lots[i]) && !stands(old.lots[i]);
    for (let i = 0; i < d.lots.length; i += 1) if (isNew(i)) lots += 1;
    if (lots > MOST_OUTLINED) return null;
    const { walls, roofs, lit, warm } = raise(pen, d, isNew);
    paths.push(walls, roofs, lit, warm);
    const had = new Set(old.marks.map((m) => m.id));
    rings.push(...d.marks.filter((m) => !had.has(m.id)));
  }
  if (!lots && !rings.length) return null;
  return (ctx, drawn, strength) => {
    onMap(ctx, view);
    ctx.globalAlpha = strength;
    ctx.strokeStyle = '#b0381f';
    ctx.lineWidth = Math.max(0.55, 1 / view.scale);
    ctx.setLineDash([Math.max(0.01, drawn * 30), 400]);
    for (const path of paths) ctx.stroke(path);
    ctx.lineWidth = Math.max(0.9, 1.4 / view.scale);
    ctx.setLineDash([Math.max(0.01, drawn * 46), 400]);
    for (const m of rings) {
      ctx.beginPath();
      ctx.ellipse(m.x, m.y - 4, 8, 7, -0.3, 0, 6.3);
      ctx.stroke();
    }
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
  };
}
