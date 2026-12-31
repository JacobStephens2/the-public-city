/** Papers, inks and the small set of strokes every drawing here is made from. */

export interface Palette {
  paper: string;
  ink: string;
  /** Second ink, for what is new and what the player founded. */
  red: string;
  pine: string;
  water: string;
  waterInk: string;
  roof: string;
  roofLit: string;
  /** A neighbour's roof, a shade off. */
  roofWarm: string;
  slate: string;
  wall: string;
  street: string;
  tree: string;
  treeDark: string;
  lawn: string;
  field: string;
  char: string;
  /** Lit windows, on the night sheet only. */
  window: string | null;
  night: boolean;
}

type EraNumber = 1 | 2 | 3 | 4;

/** Era I spring on cream rag paper, II soot and pale sun, III autumn on newsprint, IV high summer. */
const DAY: Record<EraNumber, Omit<Palette, 'red' | 'pine' | 'window' | 'night' | 'char'>> = {
  1: { paper: '#f1e7d0', ink: '#46301f', water: '#c3d4d3', waterInk: '#54767f', roof: '#7d5a45', roofLit: '#a98063', roofWarm: '#b98f6c', slate: '#75685a', wall: '#fbf4e4', street: '#f6edd9', tree: '#86a062', treeDark: '#4f6638', lawn: '#b3c48a', field: '#a08a52' },
  2: { paper: '#e9dfca', ink: '#2e2722', water: '#b7c5c6', waterInk: '#4d6870', roof: '#6d4a40', roofLit: '#96695a', roofWarm: '#a57863', slate: '#5d564f', wall: '#f4ead7', street: '#efe5d1', tree: '#8b9160', treeDark: '#51573a', lawn: '#b0b083', field: '#93835a' },
  3: { paper: '#e9e3d2', ink: '#282c33', water: '#b5c7cf', waterInk: '#486677', roof: '#664a45', roofLit: '#90695f', roofWarm: '#7f6f6a', slate: '#565a5f', wall: '#f5efe0', street: '#f0eada', tree: '#b18a45', treeDark: '#6c5228', lawn: '#a9ae74', field: '#8d8560' },
  4: { paper: '#ecefe4', ink: '#26302f', water: '#b3d0d6', waterInk: '#3f7080', roof: '#5f5150', roofLit: '#8a7671', roofWarm: '#75807f', slate: '#505d63', wall: '#fbf8ee', street: '#f5f5ea', tree: '#6fa06a', treeDark: '#376245', lawn: '#a5c690', field: '#7f8f62' },
};

export function paletteFor(era: EraNumber, night: boolean): Palette {
  const day = DAY[era];
  const base = { ...day, red: '#b0381f', pine: '#24493b', char: '#1f1a17', window: null, night: false };
  if (!night) return base;
  return {
    ...base,
    paper: '#1a1916', ink: '#1c1a1c', water: '#263a46', waterInk: '#6d93a3',
    wall: '#d9c9a2', street: '#e6dcc4', window: '#ffcf6b', night: true,
    tree: mix(day.tree, '#1f2a2c', 0.35), treeDark: '#24332c', field: '#8a8056',
  };
}

export function mix(a: string, b: string, t: number): string {
  const at = (s: string, i: number) => parseInt(s.slice(1 + i * 2, 3 + i * 2), 16);
  return `#${[0, 1, 2].map((i) => Math.round(at(a, i) + (at(b, i) - at(a, i)) * t).toString(16).padStart(2, '0')).join('')}`;
}

export function fade(hex: string, alpha: number): string {
  return `${hex}${Math.round(Math.max(0, Math.min(1, alpha)) * 255).toString(16).padStart(2, '0')}`;
}

/** A pen at a given size of print. All measures are map units. */
export interface Pen {
  ctx: CanvasRenderingContext2D;
  pal: Palette;
  /** Device pixels to one map unit. */
  scale: number;
  /** The thinnest line that still prints. */
  hair: number;
  /** 0 coarse (small screens), 1 outlines, 2 windows and doors. */
  detail: 0 | 1 | 2;
}

export function line(pen: Pen, color: string, width: number, draw: (c: CanvasRenderingContext2D) => void) {
  const { ctx } = pen;
  ctx.beginPath();
  draw(ctx);
  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(width, pen.hair);
  ctx.stroke();
}

export function shape(pen: Pen, fill: string, draw: (c: CanvasRenderingContext2D) => void, outline = true, width = 0.34) {
  const { ctx } = pen;
  ctx.beginPath();
  draw(ctx);
  ctx.fillStyle = fill;
  ctx.fill();
  if (outline) {
    ctx.strokeStyle = pen.pal.ink;
    ctx.lineWidth = Math.max(width, pen.hair);
    ctx.stroke();
  }
}

/** Closed by a last line, not closePath, which re-measures the whole path each time in Chrome. */
export function poly(c: CanvasRenderingContext2D | Path2D, ...xy: number[]) {
  c.moveTo(xy[0], xy[1]);
  for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
  c.lineTo(xy[0], xy[1]);
}

/** A four-cornered `poly`, spelled out because a full city needs tens of thousands. */
export function quad(c: Path2D, ax: number, ay: number, bx: number, by: number, cx: number, cy: number, dx: number, dy: number) {
  if (ay === by && cy === dy && ax === dx && bx === cx) {
    c.rect(ax, ay, bx - ax, cy - ay);
    return;
  }
  c.moveTo(ax, ay);
  c.lineTo(bx, by);
  c.lineTo(cx, cy);
  c.lineTo(dx, dy);
  c.lineTo(ax, ay);
}
