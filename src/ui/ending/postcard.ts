import type { Legacy } from '../../sim/campaign';
import type { GameState } from '../../sim/types';
import { lawLines } from './story';

const W = 1600, H = 900;

function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(' ')) {
    const longer = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(longer).width > width) { lines.push(line); line = word; } else line = longer;
  }
  return line ? [...lines, line] : lines;
}

/** The verdict on one card, the size of a screen, ready to send to a friend. `plate` holds the drawn city and its names. */
export async function drawPostcard(state: GameState, legacy: Legacy, plate: HTMLElement): Promise<Blob | null> {
  await document.fonts.ready;
  const map = plate.querySelector('canvas');
  if (!map) return null;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  const ink = '#1d1a16', soft = '#4e473e', brick = '#943724';
  ctx.fillStyle = '#faf6ec'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = brick; ctx.lineWidth = 3; ctx.strokeRect(24, 24, W - 48, H - 48);
  ctx.lineWidth = 1; ctx.strokeRect(31, 31, W - 62, H - 62);

  // The drawing fills its frame; its own margins are cropped to the city.
  const box = { x: 60, y: 60, w: 690, h: 780 };
  const fit = Math.max(box.w / map.width, box.h / map.height);
  const sw = box.w / fit, sh = box.h / fit;
  ctx.drawImage(map, (map.width - sw) / 2, (map.height - sh) / 2, sw, sh, box.x, box.y, box.w, box.h);
  // The names sit where the page has them.
  const page = map.getBoundingClientRect();
  ctx.save();
  ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
  ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.font = '700 19px "IBM Plex Sans", sans-serif';
  for (const text of plate.querySelectorAll('svg text')) {
    const at = text.getBoundingClientRect();
    const x = box.x + box.w / 2 + ((at.left + at.width / 2 - page.left) / page.width - 0.5) * map.width * fit;
    const y = box.y + box.h / 2 + ((at.top + at.height / 2 - page.top) / page.height - 0.5) * map.height * fit + 6;
    const name = text.firstChild?.textContent ?? '';
    ctx.strokeStyle = '#f5efe2'; ctx.lineWidth = 5; ctx.strokeText(name, x, y);
    ctx.fillStyle = ink; ctx.fillText(name, x, y);
  }
  ctx.restore();
  ctx.strokeStyle = ink; ctx.lineWidth = 2; ctx.strokeRect(box.x, box.y, box.w, box.h);

  const x = 800, width = W - x - 70;
  let y = 104;
  const say = (text: string, font: string, color: string, leading: number, most = 9) => {
    ctx.font = font; ctx.fillStyle = color;
    const lines = wrap(ctx, text, width);
    lines.slice(0, most).forEach((l, i) => { ctx.fillText(i === most - 1 && lines.length > most ? `${l} …` : l, x, y); y += leading; });
  };
  say(`PHILADELPHIA, ${state.campaign?.startYear ?? 1682} TO ${state.year}`, '600 20px "IBM Plex Sans", sans-serif', brick, 62);
  const big = '700 64px Newsreader, Georgia, serif';
  ctx.font = big;
  // Two lines of much the same length look better than one long and one short.
  const words = legacy.title.split(' ');
  const half = ctx.measureText(legacy.title).width > width
    ? words.reduce((best, _, i) => { const w = Math.max(ctx.measureText(words.slice(0, i).join(' ')).width, ctx.measureText(words.slice(i).join(' ')).width); return i && w < best.w ? { i, w } : best; }, { i: 0, w: Infinity }).i
    : 0;
  if (half) say(words.slice(0, half).join(' '), big, ink, 64, 1);
  say(words.slice(half).join(' '), big, ink, 64, 1);
  y -= 14;
  say(legacy.motto, 'italic 400 30px Newsreader, Georgia, serif', soft, 38, 2);
  y += 16;
  for (const s of legacy.sentences.slice(0, 5)) say(s, '400 24px Newsreader, Georgia, serif', ink, 31, 3);
  const laws = lawLines(state, 5).lines;
  if (laws.length) {
    y += 18;
    say('THE LAW WAS', '600 18px "IBM Plex Sans", sans-serif', brick, 34);
    for (const l of laws) if (y < H - 140) { say(`“${l.text}” ${l.year}${l.stands ? '' : ` to ${l.until}`}`, 'italic 400 25px Newsreader, Georgia, serif', ink, 31, 2); y += 7; }
  }
  ctx.font = '700 22px Newsreader, Georgia, serif'; ctx.fillStyle = soft;
  ctx.fillText('The Public City', x, H - 58);
  return new Promise((done) => canvas.toBlob(done, 'image/png'));
}

export function savePicture(picture: Blob, name: string): void {
  const url = URL.createObjectURL(picture);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.append(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 5000);
}
