// Renders every sprite to art-preview/*.png so art can be reviewed by eye.
import { mkdirSync, writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';
import { Bitmap, hex } from '../src/art/raster.ts';
import { FOX_POSES, drawBackground, drawBird, drawEmber, drawFox, drawLantern, drawTile } from '../src/art/sprites.ts';
import { groundKind, ROWS, TILE, type Level } from '../src/game/level.ts';
import { LEVELS } from '../src/game/levels.ts';

function png(b: Bitmap): Buffer {
  const chunk = (type: string, data: Buffer) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const head = Buffer.alloc(4);
    head.writeUInt32BE(data.length);
    const tail = Buffer.alloc(4);
    tail.writeUInt32BE(crc32(body));
    return Buffer.concat([head, body, tail]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(b.width, 0);
  ihdr.writeUInt32BE(b.height, 4);
  ihdr.set([8, 6], 8);
  const raw = Buffer.alloc((b.width * 4 + 1) * b.height);
  for (let y = 0; y < b.height; y++) {
    raw.set(b.data.subarray(y * b.width * 4, (y + 1) * b.width * 4), y * (b.width * 4 + 1) + 1);
  }
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  return Buffer.concat([signature, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

function sheet(sprites: Bitmap[], columns: number, scale: number): Bitmap {
  const cw = Math.max(...sprites.map((s) => s.width)) * scale + 8;
  const ch = Math.max(...sprites.map((s) => s.height)) * scale + 8;
  const out = new Bitmap(cw * columns, ch * Math.ceil(sprites.length / columns));
  out.rect(0, 0, out.width, out.height, hex('#9fb8c8'));
  sprites.forEach((s, i) => out.blit(s, (i % columns) * cw + 4, Math.floor(i / columns) * ch + 4, scale));
  return out;
}

const backdrop = new Bitmap(480, 270);
for (const layer of [0, 1, 2] as const) backdrop.blit(drawBackground(layer), 0, 0);

const sheets: Record<string, Bitmap> = {
  fox: sheet(FOX_POSES.map(drawFox), 4, 8),
  birds: sheet([drawBird('crow', 0), drawBird('crow', 1), drawBird('hawk', 0), drawBird('hawk', 1), drawBird('cormorant', 0), drawBird('cormorant', 1)], 2, 8),
  items: sheet(
    [drawTile('grass'), drawTile('dirt'), drawTile('stone'), drawTile('spikes'), drawTile('sand'), ...[0, 1, 2, 3].map(drawEmber), drawLantern(false), drawLantern(true)],
    4,
    6,
  ),
  background: sheet([backdrop], 1, 2),
};

/** A whole level on one image, for reviewing layout. */
function overview(level: Level): Bitmap {
  const out = new Bitmap(level.cols * TILE, ROWS * TILE);
  out.rect(0, 0, out.width, out.height, hex('#7d5a8c'));
  level.tiles.forEach((line, r) => {
    [...line].forEach((ch, c) => {
      if (ch === ' ') return;
      if (ch === '~') return out.rect(c * TILE, r * TILE, TILE, TILE, hex('#3f7fb8'));
      if (ch === '^' && line.includes('~')) out.rect(c * TILE, r * TILE, TILE, TILE, hex('#3f7fb8'));
      const kind = ch === '^' ? 'spikes' : ch === 'S' ? 'stone' : groundKind(level, c, r);
      out.blit(drawTile(kind), c * TILE, r * TILE);
    });
  });
  for (const e of level.embers) out.blit(drawEmber(0), e.x - 6, e.y - 7);
  for (const e of level.enemies) out.blit(drawBird(e.kind, 0), e.x - 16, e.y - 12);
  out.blit(drawFox('idle'), level.start.x - 16, level.start.y - 31);
  out.blit(drawLantern(false), level.goal.x - 8, level.goal.y - 32);
  return out;
}

LEVELS.forEach((level, i) => (sheets[`level${i + 1}`] = overview(level)));

mkdirSync('art-preview', { recursive: true });
for (const [name, bitmap] of Object.entries(sheets)) writeFileSync(`art-preview/${name}.png`, png(bitmap));
