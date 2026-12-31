import type { DistrictId } from '../../sim/types';

/**
 * The ground: streets, blocks and lots of each District, and the year each lot
 * would have been built on had the city grown as it did. None of this depends
 * on play, so it is worked out once per seed.
 *
 * Street pattern and growth order follow:
 * - Holme's 1683 "Portraiture": a grid from Delaware to Schuylkill, High and
 *   Broad crossing at a center square, four smaller squares (hku.hk/amstudy
 *   Holme map; HSP "A Map of the Original City", hsp.org/node/1389).
 * - "Instead of expanding west toward the Schuylkill as Penn had intended,
 *   residents subdivided the large blocks with numerous alleys, lanes, and
 *   courts and crowded up and down the Delaware River" (Encyclopedia of Greater
 *   Philadelphia, "Philadelphia and Its People in Maps: the 1790s"). So lots
 *   open by distance from the Delaware, and alley rows fill block middles first.
 * - West Philadelphia opened with the streetcar of 1858, reached about 43rd
 *   Street in the 1800s and ran on after electrification in 1892
 *   (westphillyhistory.archives.upenn.edu/node/364).
 * - Village and mill dates: docs/research/philadelphia-12-districts-history.md.
 */

export interface Point {
  x: number;
  y: number;
}

export interface Block {
  /** Corners in map units: north-west, north-east, south-east, south-west. */
  quad: [Point, Point, Point, Point];
  center: Point;
  opens: number;
  /** Stable 0..1 number for choices about the whole block. */
  chance: number;
  /** Under the District's name, so nothing tall or important goes here. */
  lettered: boolean;
  /** How tall a building may stand here before it touches the lettering. */
  headroom: number;
}

/** A run of lots along one side of a block. Coordinates are in the District's own turned frame. */
export interface Row {
  block: number;
  first: number;
  count: number;
  v0: number;
  v1: number;
  alley: boolean;
}

export interface Lots {
  count: number;
  u0: Float32Array;
  u1: Float32Array;
  opens: Float32Array;
  chance: Float32Array;
  /** Smooth over a few streets, so loss and care come in patches. */
  patch: Float32Array;
}

export type HouseStyle = 'row' | 'village' | 'twin';

export interface Plat {
  id: DistrictId;
  polygon: Point[];
  origin: Point;
  cos: number;
  sin: number;
  style: HouseStyle;
  blocks: Block[];
  rows: Row[];
  lots: Lots;
  /** Blocks kept for Civic Institutions and other marks, best first. */
  civic: number[];
  /** Blocks where works, courts and towers go, by falling claim. */
  trade: number[];
  /** Historic squares, then others that may become parks. */
  squares: number[];
  /** Old roads inside the District, drawn wide. */
  roads: Point[][];
}

interface PlatSpec {
  turn: number;
  block: [number, number];
  street: number;
  style: HouseStyle;
  /** A point a street corner must fall on, to line up with High Street and the like. */
  anchor?: Point;
  roads?: Point[][];
  squares?: Point[];
  opens: (x: number, y: number) => number;
}

const p = (x: number, y: number): Point => ({ x, y });
/** Distance west of the Delaware's bank. */
const fromDelaware = (x: number, y: number) => delawareBank(y) - x;

export const DELAWARE_BANK: readonly Point[] = [
  p(534, -10), p(512, 56), p(494, 130), p(480, 205), p(470, 280),
  p(460, 356), p(450, 436), p(428, 514), p(402, 566), p(360, 606), p(330, 640),
];

export const SCHUYLKILL: readonly Point[] = [
  p(190, -10), p(190, 60), p(196, 150), p(203, 230), p(201, 300), p(202, 380),
  p(207, 460), p(212, 524), p(222, 572), p(244, 618), p(256, 640),
];

function along(line: readonly Point[], y: number): number {
  for (let i = 1; i < line.length; i += 1) {
    const a = line[i - 1];
    const b = line[i];
    if (y <= b.y) return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y);
  }
  return line[line.length - 1].x;
}

export const delawareBank = (y: number) => along(DELAWARE_BANK, y);
export const schuylkillAt = (y: number) => along(SCHUYLKILL, y);

function toLine(x: number, y: number, line: Point[]): number {
  let best = Infinity;
  for (let i = 1; i < line.length; i += 1) {
    const a = line[i - 1];
    const b = line[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy)));
    best = Math.min(best, Math.hypot(x - a.x - dx * t, y - a.y - dy * t));
  }
  return best;
}

const GERMANTOWN_AVE = [p(334, 154), p(306, 118), p(262, 70), p(236, 38)];
const FRANKFORD_AVE = [p(392, 162), p(414, 118), p(452, 84), p(478, 54)];
const RIDGE = [p(340, 346), p(284, 268), p(262, 226)];
const PASSYUNK_AVE = [p(334, 440), p(288, 474), p(252, 512)];
const LANCASTER = [p(186, 356), p(128, 326), p(74, 294)];
const BALTIMORE = [p(188, 420), p(130, 446), p(66, 488)];

const SPECS: Record<DistrictId, PlatSpec> = {
  'old-city': {
    turn: 0, block: [13.4, 10], street: 1.7, style: 'row', anchor: p(449, 416),
    squares: [p(356, 366), p(356, 426)],
    opens: (x, y) => {
      const d = fromDelaware(x, y);
      return 1673 + Math.min(d, 26) * 0.95 + Math.max(0, d - 26) * 1.24 + Math.abs(y - 402) * 0.35;
    },
  },
  'center-square': {
    turn: 0, block: [13.4, 10], street: 1.7, style: 'row', anchor: p(341, 416),
    squares: [p(234, 366), p(234, 426)],
    opens: (x, y) => 1794 + (342 - x) * 0.6 + Math.abs(y - 410) * 0.25,
  },
  southwark: {
    turn: 0.05, block: [11.5, 9], street: 1.5, style: 'row', anchor: p(434, 440),
    opens: (x, y) => 1688 + fromDelaware(x, y) * 0.95 + (y - 440) * 0.55,
  },
  moyamensing: {
    turn: 0, block: [12, 9], street: 1.5, style: 'row', anchor: p(332, 440), roads: [PASSYUNK_AVE],
    opens: (x, y) => 1786 + (332 - x) * 0.5 + (y - 440) * 0.75,
  },
  passyunk: {
    turn: 0, block: [13, 9.5], street: 1.6, style: 'row', anchor: p(300, 518),
    opens: (x, y) => 1868 + (y - 518) * 0.95 + Math.abs(x - 310) * 0.28,
  },
  'northern-liberties': {
    turn: -0.09, block: [11, 9], street: 1.5, style: 'row', anchor: p(446, 354),
    opens: (x, y) => 1692 + fromDelaware(x, y) * 0.95 + (356 - y) * 0.55,
  },
  kensington: {
    turn: -0.3, block: [12.5, 9], street: 1.5, style: 'row', anchor: p(470, 270),
    opens: (x, y) => 1732 + fromDelaware(x, y) * 0.8 + (276 - y) * 0.7,
  },
  'spring-garden': {
    turn: 0, block: [13, 9.6], street: 1.6, style: 'row', anchor: p(342, 350), roads: [RIDGE],
    opens: (x, y) => 1798 + (342 - x) * 0.42 + (350 - y) * 0.42 - Math.max(0, 14 - toLine(x, y, RIDGE)) * 1.6,
  },
  germantown: {
    turn: 0.62, block: [15, 11], street: 1.8, style: 'village', roads: [GERMANTOWN_AVE],
    opens: (x, y) => {
      const d = toLine(x, y, GERMANTOWN_AVE);
      return d < 11 ? 1684 + d * 5 + Math.abs(y - 100) * 0.9 : 1818 + d * 1.35;
    },
  },
  frankford: {
    turn: -0.5, block: [13, 10], street: 1.7, style: 'village', roads: [FRANKFORD_AVE],
    opens: (x, y) => {
      const d = toLine(x, y, FRANKFORD_AVE);
      return d < 10 ? 1696 + d * 6 + Math.abs(y - 112) * 1.1 : 1836 + d * 1.35;
    },
  },
  manayunk: {
    turn: 0.2, block: [12, 8.6], street: 1.7, style: 'village',
    opens: (x, y) => 1812 + (schuylkillAt(y) - 8 - x) * 1.15 + Math.abs(y - 92) * 0.35,
  },
  'west-philly': {
    turn: 0.03, block: [14.5, 10.4], street: 1.9, style: 'twin', roads: [LANCASTER, BALTIMORE],
    anchor: p(182, 416),
    opens: (x, y) =>
      1838 + (190 - x) * 0.55 + Math.abs(y - 396) * 0.26 -
      Math.max(0, 9 - Math.min(toLine(x, y, LANCASTER), toLine(x, y, BALTIMORE))) * 2,
  },
};

/** Stable number in 0..1 from whole numbers. */
export function chance(seed: number, a: number, b = 0): number {
  let t = (seed ^ Math.imul(a + 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35)) | 0;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}

export function hashText(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
}

/** Smooth 0..1 field with patches about `size` map units across. */
export function patchiness(seed: number, x: number, y: number, size: number): number {
  const gx = x / size;
  const gy = y / size;
  const ix = Math.floor(gx);
  const iy = Math.floor(gy);
  const fx = gx - ix;
  const fy = gy - iy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const at = (i: number, j: number) => chance(seed, i + 4096, j + 4096);
  const top = at(ix, iy) + (at(ix + 1, iy) - at(ix, iy)) * sx;
  const low = at(ix, iy + 1) + (at(ix + 1, iy + 1) - at(ix, iy + 1)) * sx;
  // Stretched so that values spread over the whole range.
  return Math.max(0, Math.min(1, (top + (low - top) * sy - 0.16) / 0.68));
}

export function parsePolygon(svgPath: string): Point[] {
  const n = (svgPath.match(/-?\d+(?:\.\d+)?/g) ?? []).map(Number);
  const out: Point[] = [];
  for (let i = 0; i + 1 < n.length; i += 2) out.push(p(n[i], n[i + 1]));
  return out;
}

export const NAME_HALF_WIDTH = 47;
const NAME_TOP = 17;
const NAME_BOTTOM = 21;

function layOut(id: DistrictId, svgPath: string, label: Point, seed: number): Plat {
  const spec = SPECS[id];
  const polygon = parsePolygon(svgPath);
  const cos = Math.cos(spec.turn);
  const sin = Math.sin(spec.turn);
  const center = spec.anchor ?? p(
    polygon.reduce((s, q) => s + q.x, 0) / polygon.length,
    polygon.reduce((s, q) => s + q.y, 0) / polygon.length,
  );
  const toLocal = (q: Point) => p((q.x - center.x) * cos + (q.y - center.y) * sin, (q.y - center.y) * cos - (q.x - center.x) * sin);
  const toMap = (u: number, v: number) => p(center.x + u * cos - v * sin, center.y + u * sin + v * cos);
  const local = polygon.map(toLocal);
  const vMin = Math.min(...local.map((q) => q.y));
  const vMax = Math.max(...local.map((q) => q.y));
  const idSeed = hashText(id) ^ Math.imul(seed, 2654435761);

  /** The stretch of the District at local height v, kept clear of its edge. */
  const span = (v: number): [number, number] | null => {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < local.length; i += 1) {
      const a = local[i];
      const b = local[(i + 1) % local.length];
      if ((a.y <= v && b.y >= v) || (b.y <= v && a.y >= v)) {
        if (a.y === b.y) continue;
        const u = a.x + ((b.x - a.x) * (v - a.y)) / (b.y - a.y);
        lo = Math.min(lo, u);
        hi = Math.max(hi, u);
      }
    }
    return hi - lo > 4 ? [lo + 1.3, hi - 1.3] : null;
  };

  const [bw, bh] = spec.block;
  const blocks: Block[] = [];
  const rows: Row[] = [];
  const u0: number[] = [];
  const u1: number[] = [];
  const opens: number[] = [];
  const chances: number[] = [];
  const patches: number[] = [];
  const pitch = spec.style === 'row' ? 1.75 : spec.style === 'twin' ? 2.5 : 2.35;

  for (let j = Math.floor(vMin / bh); j <= Math.ceil(vMax / bh); j += 1) {
    const v0 = Math.max(vMin + 1.4, j * bh + spec.street / 2);
    const v1 = Math.min(vMax - 1.4, (j + 1) * bh - spec.street / 2);
    if (v1 - v0 < 3.6) continue;
    const a = span(v0);
    const b = span(v1);
    if (!a || !b) continue;
    const lo = Math.max(a[0], b[0]);
    const hi = Math.min(a[1], b[1]);
    for (let i = Math.floor(lo / bw); i <= Math.ceil(hi / bw); i += 1) {
      const left = Math.max(lo, i * bw + spec.street / 2);
      const right = Math.min(hi, (i + 1) * bw - spec.street / 2);
      if (right - left < 3.4) continue;
      const mid = toMap((left + right) / 2, (v0 + v1) / 2);
      const lettered = Math.abs(mid.x - label.x) < NAME_HALF_WIDTH + 2 &&
        mid.y > label.y - NAME_TOP - 3 && mid.y < label.y + NAME_BOTTOM + 3;
      const below = mid.y > label.y && Math.abs(mid.x - label.x) < NAME_HALF_WIDTH + 6;
      const base = mid.y + (v1 - v0) / 2;
      const block = blocks.length;
      const blockOpens = spec.opens(mid.x, mid.y);
      blocks.push({
        quad: [toMap(left, v0), toMap(right, v0), toMap(right, v1), toMap(left, v1)],
        center: mid,
        opens: blockOpens,
        chance: chance(idSeed, i + 90, j + 900),
        lettered,
        headroom: lettered ? 0 : below ? Math.max(5, base - label.y - NAME_BOTTOM) : 60,
      });
      const h = v1 - v0;
      const depth = Math.min(h * 0.36, spec.style === 'row' ? 2.9 : 2.5);
      const lines: [number, number, boolean][] = h > 6.4
        ? [[v0, v0 + depth, false], [v1 - depth, v1, false]]
        : [[v1 - depth, v1, false]];
      if (h > 6.4 && spec.style === 'row') lines.splice(1, 0, [(v0 + v1) / 2 - 0.62, (v0 + v1) / 2 + 0.5, true]);
      for (const [rv0, rv1, alley] of lines) {
        const step = alley ? pitch * 0.82 : pitch;
        const inset = alley ? 0.9 : 0;
        const n = Math.max(1, Math.floor((right - left - inset * 2) / step));
        const w = (right - left - inset * 2) / n;
        rows.push({ block, first: u0.length, count: n, v0: rv0, v1: rv1, alley });
        for (let k = 0; k < n; k += 1) {
          const at = u0.length;
          const lu = left + inset + k * w;
          const q = toMap(lu + w / 2, (rv0 + rv1) / 2);
          const r = chance(idSeed, at, 7);
          u0.push(lu);
          u1.push(lu + w);
          chances.push(r);
          // Old roads run through on the diagonal; nothing stands in them.
          const inRoad = spec.roads?.some((road) => toLine(q.x, q.y, road) < 2.9) ?? false;
          opens.push(inRoad ? 9999 : spec.opens(q.x, q.y) + (r - 0.35) * 26 + (alley ? 34 : 0));
          patches.push(patchiness(idSeed + 5, q.x, q.y, 17));
        }
      }
    }
  }

  // Civic sites: early, clear of the lettering, and spread out so each can be found.
  const onRoad = (b: Block) => spec.roads?.some((r) => toLine(b.center.x, b.center.y, r) < 5) ?? false;
  const open = blocks.map((b, i) => ({ b, i })).filter(({ b }) => !onRoad(b) && !b.lettered && b.headroom >= 7 && b.quad[1].x - b.quad[0].x > 7);
  const taken = new Set<number>();
  const squares = (spec.squares ?? []).map((q) => {
    const near = open.reduce((m, c) => (Math.hypot(c.b.center.x - q.x, c.b.center.y - q.y) < Math.hypot(m.b.center.x - q.x, m.b.center.y - q.y) ? c : m));
    taken.add(near.i);
    return near.i;
  });
  const earliest = Math.min(...open.map(({ b }) => b.opens));
  const civic: number[] = [];
  while (civic.length < Math.min(13, Math.floor(open.length * 0.5))) {
    let best = -1;
    let bestScore = -Infinity;
    for (const { b, i } of open) {
      if (taken.has(i)) continue;
      const gap = Math.min(40, ...civic.map((c) => Math.hypot(blocks[c].center.x - b.center.x, (blocks[c].center.y - b.center.y) * 1.2)));
      const score = gap * 1.5 - (b.opens - earliest) * 0.24 + b.chance * 5 - Math.max(0, 14 - b.headroom);
      if (score > bestScore) {
        bestScore = score;
        best = i;
      }
    }
    if (best < 0) break;
    taken.add(best);
    civic.push(best);
  }
  const rest = open.filter(({ i }) => !taken.has(i)).sort((a, b) => a.b.chance - b.b.chance).map(({ i }) => i);
  while (squares.length < 5 && rest.length > 6) squares.push(rest.splice(Math.floor(rest.length / 2), 1)[0]);

  return {
    id, polygon, origin: center, cos, sin, style: spec.style, blocks, rows,
    lots: {
      count: u0.length,
      u0: Float32Array.from(u0), u1: Float32Array.from(u1), opens: Float32Array.from(opens),
      chance: Float32Array.from(chances), patch: Float32Array.from(patches),
    },
    civic, trade: rest, squares, roads: spec.roads ?? [],
  };
}

const plats = new Map<string, Plat>();

/** The same District and seed always give the same ground. */
export function platFor(district: { id: DistrictId; svgPath: string; labelPos: Point }, seed: number): Plat {
  const key = `${district.id}:${seed}`;
  let plat = plats.get(key);
  if (!plat) {
    plat = layOut(district.id, district.svgPath, district.labelPos, seed);
    plats.set(key, plat);
  }
  return plat;
}
