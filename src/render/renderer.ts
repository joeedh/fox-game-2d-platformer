import type { Bitmap } from '../art/raster.ts';
import { drawBackground, drawBird, drawEmber, drawFox, drawLantern, drawTile, FOX_POSES, type FoxPose } from '../art/sprites.ts';
import { groundKind, ROWS, TILE, tileAt } from '../game/level.ts';
import { MAX_HEARTS, type World } from '../game/world.ts';

export const VIEW_W = 480;
export const VIEW_H = 270;

function canvas(b: Bitmap, flip = false): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = b.width;
  c.height = b.height;
  const source = document.createElement('canvas');
  source.width = b.width;
  source.height = b.height;
  source.getContext('2d')!.putImageData(new ImageData(b.data, b.width, b.height), 0, 0);
  const ctx = c.getContext('2d')!;
  if (flip) ctx.setTransform(-1, 0, 0, 1, b.width, 0);
  ctx.drawImage(source, 0, 0);
  return c;
}

/** [facing right, facing left] */
type Pair = readonly [HTMLCanvasElement, HTMLCanvasElement];
const pair = (b: Bitmap): Pair => [canvas(b), canvas(b, true)];

export function createSprites() {
  return {
    fox: Object.fromEntries(FOX_POSES.map((p) => [p, pair(drawFox(p))])) as Record<FoxPose, Pair>,
    crow: [pair(drawBird('crow', 0)), pair(drawBird('crow', 1))] as const,
    cormorant: [pair(drawBird('cormorant', 0)), pair(drawBird('cormorant', 1))] as const,
    hawk: [pair(drawBird('hawk', 0)), pair(drawBird('hawk', 1))] as const,
    grass: canvas(drawTile('grass')),
    dirt: canvas(drawTile('dirt')),
    stone: canvas(drawTile('stone')),
    sand: canvas(drawTile('sand')),
    spikes: canvas(drawTile('spikes')),
    embers: [0, 1, 2, 3].map((f) => canvas(drawEmber(f))),
    lantern: [canvas(drawLantern(false)), canvas(drawLantern(true))] as const,
    background: ([0, 1, 2] as const).map((l) => canvas(drawBackground(l))),
  };
}

export type Sprites = ReturnType<typeof createSprites>;

function foxPose(w: World, time: number): FoxPose {
  const p = w.player;
  if (w.invulnerable > 1.1) return 'hurt';
  if (p.swimming && !p.grounded) return Math.floor(time * 5) % 2 ? 'swim1' : 'swim0';
  if (!p.grounded) return p.vy < 0 ? 'jump' : 'fall';
  if (Math.abs(p.vx) < 10) return 'idle';
  return `run${(Math.floor(time * 12) % 4) as 0 | 1 | 2 | 3}`;
}

export function drawWorld(ctx: CanvasRenderingContext2D, s: Sprites, w: World, time: number): void {
  const width = w.level.cols * TILE;
  const camX = Math.round(Math.max(0, Math.min(width - VIEW_W, w.player.x - VIEW_W * 0.45)));
  const camY = ROWS * TILE - VIEW_H;
  drawBackdrop(ctx, s, camX);

  ctx.save();
  ctx.translate(-camX, -camY);
  const first = Math.floor(camX / TILE);
  // Darken pits so they read as a drop rather than a window.
  const pit = ctx.createLinearGradient(0, 14 * TILE, 0, ROWS * TILE);
  pit.addColorStop(0, 'rgba(10, 4, 16, 0.25)');
  pit.addColorStop(1, 'rgba(10, 4, 16, 0.95)');
  ctx.fillStyle = pit;
  for (let c = first; c <= first + VIEW_W / TILE; c++) {
    if (tileAt(w.level, c, ROWS - 1) === ' ') ctx.fillRect(c * TILE, 14 * TILE, TILE, (ROWS - 14) * TILE);
  }
  for (let r = 0; r < ROWS; r++) {
    for (let c = first; c <= first + VIEW_W / TILE; c++) {
      const tile = tileAt(w.level, c, r);
      if (tile === ' ' || tile === '~' || c >= w.level.cols) continue;
      const image = tile === '^' ? s.spikes : tile === 'S' ? s.stone : s[groundKind(w.level, c, r)];
      ctx.drawImage(image, c * TILE, r * TILE);
    }
  }
  const { goal } = w.level;
  ctx.drawImage(s.lantern[w.status === 'won' ? 1 : 0], goal.x - 8, goal.y - 32);
  for (const e of w.enemies) {
    if (!e.alive) continue;
    const frame = s[e.kind][Math.floor(time * 7) % 2]!;
    ctx.drawImage(frame[e.dir > 0 ? 0 : 1], Math.round(e.x - 16), Math.round(e.y - 12));
  }
  // Blink while invulnerable.
  if (w.invulnerable === 0 || Math.floor(time * 16) % 2 === 0) {
    const p = w.player;
    // The fox's body is centred on column 16 of its sprite.
    ctx.drawImage(s.fox[foxPose(w, time)][p.facing > 0 ? 0 : 1], Math.round(p.x - 16), Math.round(p.y - 31));
  }
  drawWater(ctx, w, first, time);
  // Embers go on top of the water so they stay bright.
  const spin = s.embers[Math.floor(time * 8) % 4]!;
  for (const e of w.embers) ctx.drawImage(spin, Math.round(e.x - 6), Math.round(e.y - 7 + Math.sin(time * 4 + e.x) * 1.5));
  ctx.restore();
  drawHud(ctx, s, w);
}

/** Drawn over everything so whatever is submerged looks tinted. */
function drawWater(ctx: CanvasRenderingContext2D, w: World, first: number, time: number): void {
  for (let c = first; c <= first + VIEW_W / TILE; c++) {
    if (c >= w.level.cols) break;
    for (let r = 0; r < ROWS; r++) {
      const tile = tileAt(w.level, c, r);
      // Spikes and pillars standing in a pool are under water too.
      const wet = tile === '~' || ((tile === '^' || tile === 'S') && [-2, -1, 1, 2].some((d) => tileAt(w.level, c + d, r) === '~'));
      if (!wet) continue;
      ctx.fillStyle = 'rgba(40, 130, 200, 0.3)';
      ctx.fillRect(c * TILE, r * TILE, TILE, TILE);
      if (tileAt(w.level, c, r - 1) !== ' ') continue;
      ctx.fillStyle = '#bfefff';
      for (let x = 0; x < TILE; x += 2) {
        ctx.fillRect(c * TILE + x, r * TILE + Math.round(Math.sin(time * 3 + (c * TILE + x) / 9)), 2, 1);
      }
    }
  }
}

export function drawBackdrop(ctx: CanvasRenderingContext2D, s: Sprites, camX: number): void {
  [0, 0.2, 0.45].forEach((speed, i) => {
    const offset = -(Math.floor(camX * speed) % VIEW_W);
    ctx.drawImage(s.background[i]!, offset, 0);
    ctx.drawImage(s.background[i]!, offset + VIEW_W, 0);
  });
}

export function drawText(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size = 10, color = '#fff0d8'): void {
  ctx.font = `bold ${size}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#2a1420';
  ctx.fillText(text, x + 1, y + 1);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function drawHud(ctx: CanvasRenderingContext2D, s: Sprites, w: World): void {
  for (let i = 0; i < MAX_HEARTS; i++) drawText(ctx, '♥', 12 + i * 14, 12, 16, i < w.hearts ? '#ff5a6a' : '#54466a');
  ctx.drawImage(s.embers[0]!, VIEW_W - 62, 5);
  drawText(ctx, `${w.collected}/${w.level.embers.length}`, VIEW_W - 28, 12, 11);
  drawText(ctx, w.level.name, VIEW_W / 2, 12, 11);
}
