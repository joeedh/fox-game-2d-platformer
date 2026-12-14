import { Bitmap, hex, type Point } from './raster.ts';

const OUTLINE = hex('#2a1420');
const ORANGE = hex('#e8742c');
const ORANGE_DARK = hex('#b84f1c');
const CREAM = hex('#fff0d8');
const SOCK = hex('#4a2430');
const SCARF = hex('#2fa7a0');
const BLACK = hex('#1a0c14');
const WHITE = hex('#ffffff');

export type FoxPose = 'idle' | 'run0' | 'run1' | 'run2' | 'run3' | 'jump' | 'fall' | 'hurt' | 'swim0' | 'swim1';
export const FOX_POSES: readonly FoxPose[] = ['idle', 'run0', 'run1', 'run2', 'run3', 'jump', 'fall', 'hurt', 'swim0', 'swim1'];

/** Leg as [hipX, footX, footY] for the far and near leg. */
type Leg = readonly [number, number, number];
const LEGS: Record<FoxPose, readonly [Leg, Leg]> = {
  idle: [[13, 12, 30], [18, 19, 30]],
  run0: [[13, 6, 27], [19, 26, 28]],
  run1: [[13, 11, 30], [19, 20, 26]],
  run2: [[13, 20, 28], [19, 13, 28]],
  run3: [[13, 17, 26], [19, 18, 30]],
  jump: [[13, 7, 27], [19, 25, 25]],
  fall: [[13, 9, 30], [19, 23, 29]],
  swim0: [[13, 5, 24], [19, 11, 29]],
  swim1: [[13, 6, 29], [19, 12, 25]],
  hurt: [[13, 7, 27], [19, 26, 26]],
};

/** 32x32 fox facing right; feet rest on the bottom row. */
export function drawFox(pose: FoxPose): Bitmap {
  const b = new Bitmap(32, 32);
  const bob = pose === 'run1' || pose === 'run3' ? -1 : 0;
  const lift = pose === 'jump' || pose === 'swim0' ? -2 : pose === 'fall' || pose === 'run0' || pose === 'run2' ? 1 : 0;
  const shift = (points: readonly Point[]): Point[] => points.map(([x, y]) => [x, y + bob]);

  // Tail: a big plume with a cream tip, swinging with the pose.
  b.poly(shift([[12, 23], [6, 24], [1, 20 + lift], [1, 13 + lift], [4, 9 + lift], [8, 13 + lift], [10, 18]]), ORANGE);
  b.poly(shift([[1, 14 + lift], [4, 9 + lift], [7, 12 + lift], [5, 15 + lift], [3, 13 + lift]]), CREAM);

  const leg = ([hip, x, y]: Leg, color: typeof SOCK) => {
    b.poly([[hip - 2, 22 + bob], [hip + 2, 22 + bob], [x + 2, y], [x - 1, y]], color);
    b.rect(x - 1, y - 1, 4, 2, color);
  };
  const [far, near] = LEGS[pose];
  leg(far, ORANGE_DARK);

  // Body and chest
  b.ellipse(16, 21 + bob, 6.5, 4, ORANGE);
  b.ellipse(19, 21.5 + bob, 3, 2.8, CREAM);
  leg(near, SOCK);

  // Ears
  b.poly(shift([[13, 9], [13, 0], [19, 6]]), ORANGE_DARK);
  b.poly(shift([[19, 7], [24, 0], [26, 9]]), ORANGE);
  b.poly(shift([[21, 6], [23, 3], [24, 7]]), SOCK);

  // Head, muzzle and nose
  b.ellipse(19.5, 11.5 + bob, 7.5, 6.5, ORANGE);
  b.poly(shift([[20, 12], [30, 13], [27, 16], [22, 18], [16, 16]]), CREAM);
  b.rect(29, 12 + bob, 2, 2, BLACK);

  // Scarf, streaming behind
  b.rect(14, 17 + bob, 10, 2, SCARF);
  b.poly(shift([[15, 17], [9, 15 + lift * 2], [8, 18 + lift * 2], [15, 19]]), SCARF);

  if (pose === 'hurt') {
    for (const [x, y] of [[21, 9], [23, 11], [23, 9], [21, 11], [22, 10]] as const) b.set(x, y + bob, BLACK);
  } else {
    b.rect(22, 9 + bob, 2, 3, BLACK);
    b.set(23, 9 + bob, WHITE);
  }

  b.outline(OUTLINE);
  return b;
}

export type BirdKind = 'crow' | 'hawk' | 'cormorant';

const PLUMAGE: Record<BirdKind, { body: string; wing: string; belly: string; feather: string }> = {
  crow: { body: '#3d2f63', wing: '#251b42', belly: '#6b5a96', feather: '#8d7cc4' },
  hawk: { body: '#8e2436', wing: '#5c1426', belly: '#d9a066', feather: '#e0603c' },
  cormorant: { body: '#1f4a3c', wing: '#0f2b24', belly: '#c9d65a', feather: '#4f9a6c' },
};

/** 32x24 evil bird facing right, with two wing frames. */
export function drawBird(kind: BirdKind, frame: 0 | 1): Bitmap {
  const b = new Bitmap(32, 24);
  const colors = PLUMAGE[kind];
  const body = hex(colors.body);
  const wing = hex(colors.wing);
  const belly = hex(colors.belly);
  const beak = hex('#f2b01e');

  // Tail feathers
  b.poly([[10, 11], [1, 8], [4, 12], [1, 15], [4, 16], [2, 19], [11, 16]], wing);
  // Body and head
  b.ellipse(15, 13, 8, 6.5, body);
  b.ellipse(15, 16, 5.5, 3, belly);
  b.ellipse(21, 9, 6, 5.5, body);
  // Crest
  b.poly([[17, 6], [14, 1], [20, 4], [20, 0], [24, 5]], wing);
  // Hooked beak
  b.poly([[25, 8], [31, 11], [30, 14], [28, 12], [25, 13]], beak);
  // Glaring eye under a slanted brow
  b.rect(22, 8, 3, 3, hex('#ffe14a'));
  b.rect(23, 9, 2, 2, hex('#d9101c'));
  b.poly([[20, 5], [27, 8], [27, 9], [20, 7]], BLACK);
  // Talons
  b.rect(14, 19, 1, 3, beak);
  b.rect(18, 19, 1, 3, beak);
  b.rect(13, 22, 3, 1, beak);
  b.rect(17, 22, 3, 1, beak);

  b.outline(OUTLINE);

  // The wing is drawn on its own layer so its outline separates it from the body.
  const layer = new Bitmap(32, 24);
  const feather = hex(colors.feather);
  const up = frame === 0;
  layer.poly(up ? [[18, 13], [10, 13], [3, 2], [8, 4], [9, 1], [13, 6], [15, 4], [18, 9]]
    : [[18, 12], [10, 12], [3, 22], [8, 20], [9, 23], [13, 19], [15, 21], [18, 16]], feather);
  layer.poly(up ? [[16, 12], [11, 12], [6, 5], [13, 9]] : [[16, 13], [11, 13], [6, 19], [13, 17]], wing);
  layer.outline(OUTLINE);
  b.blit(layer, 0, 0);
  // A pale rim keeps dark birds readable against the dusk sky.
  b.outline(hex('#ffd9c2'));
  return b;
}

export type TileKind = 'grass' | 'dirt' | 'stone' | 'spikes' | 'sand';

export function drawTile(kind: TileKind): Bitmap {
  const b = new Bitmap(16, 16);
  if (kind === 'spikes') {
    for (const x of [0, 8]) {
      b.poly([[x, 16], [x + 4, 6], [x + 8, 16]], hex('#cfd6e6'));
      b.poly([[x + 4, 6], [x + 8, 16], [x + 4, 16]], hex('#8189a3'));
    }
    return b;
  }
  if (kind === 'stone') {
    b.rect(0, 0, 16, 16, hex('#4d4a63'));
    b.rect(1, 1, 14, 6, hex('#8b87a3'));
    b.rect(1, 9, 6, 6, hex('#7a7692'));
    b.rect(9, 9, 6, 6, hex('#8b87a3'));
    b.rect(1, 1, 14, 1, hex('#b6b2c9'));
    return b;
  }
  if (kind === 'sand') {
    b.rect(0, 0, 16, 16, hex('#c9a46a'));
    b.rect(0, 0, 16, 2, hex('#ecd08f'));
    for (const [x, y] of [[2, 5], [8, 9], [4, 13], [12, 4], [13, 12]] as const) b.rect(x, y, 2, 1, hex('#a5814f'));
    return b;
  }
  b.rect(0, 0, 16, 16, hex('#8a5236'));
  for (const [x, y] of [[2, 6], [9, 8], [5, 12], [13, 13], [12, 5]] as const) {
    b.rect(x, y, 2, 2, hex('#6e3d2a'));
    b.set(x, y, hex('#a86c46'));
  }
  if (kind === 'grass') {
    b.rect(0, 0, 16, 4, hex('#57b846'));
    b.rect(0, 0, 16, 1, hex('#a5e65a'));
    for (const x of [1, 5, 6, 10, 14]) b.rect(x, 4, 1, 2, hex('#57b846'));
    for (const x of [3, 8, 12]) b.rect(x, 4, 1, 1, hex('#2f7d3a'));
  }
  return b;
}

/** Spinning collectible ember, 4 frames. */
export function drawEmber(frame: number): Bitmap {
  const b = new Bitmap(12, 14);
  const half = [4.5, 3, 1.5, 3][frame % 4]!;
  b.poly([[6, 1], [6 + half, 8], [6, 13], [6 - half, 8]], hex('#ff9a1f'));
  b.ellipse(6, 9, Math.max(1, half - 2), 2.5, hex('#ffe86b'));
  b.outline(hex('#8a2a10'));
  return b;
}

/** Goal: a lantern on a post, unlit until the fox arrives. */
export function drawLantern(lit: boolean): Bitmap {
  const b = new Bitmap(16, 32);
  b.rect(7, 12, 2, 20, hex('#7a5230'));
  b.rect(4, 30, 8, 2, hex('#7a5230'));
  b.poly([[2, 5], [8, 0], [14, 5]], hex('#b8332e'));
  b.rect(4, 5, 8, 8, hex(lit ? '#ffd34a' : '#4a5470'));
  if (lit) b.ellipse(8, 9, 2, 3, hex('#fffbe0'));
  b.rect(3, 13, 10, 2, hex('#b8332e'));
  b.outline(OUTLINE);
  return b;
}

/** Horizontally tileable 480x270 parallax layers: 0 = sky, 1 = mountains, 2 = forest. */
export function drawBackground(layer: 0 | 1 | 2): Bitmap {
  const w = 480;
  const h = 270;
  const b = new Bitmap(w, h);
  if (layer === 0) {
    const bands = ['#2b2a5e', '#3d3672', '#59417f', '#7d4c86', '#a85a84', '#d4707a', '#f08f6e', '#f8b472'];
    bands.forEach((c, i) => b.rect(0, Math.floor((i * h) / bands.length), w, Math.ceil(h / bands.length), hex(c)));
    b.ellipse(424, 66, 22, 22, hex('#ffe3a8'));
    for (let i = 0; i < 60; i++) b.set((i * 7919 + i * i * 31) % w, (i * 3571 + i * i * 17) % 90, hex('#fff0d8'));
    return b;
  }
  const far = layer === 1;
  // [centre, height of summit]; repeated one width either side so the layer tiles.
  const peaks = [[60, 130], [210, 152], [370, 118]] as const;
  const color = hex(far ? '#4b376b' : '#2c2348');
  for (let x = 0; x < w; x++) {
    let top: number;
    if (far) {
      const slopes = peaks.flatMap(([cx, y]) => [-w, 0, w].map((o) => y + Math.abs(x - cx - o) * 0.75));
      top = Math.min(...slopes) + ((x * 7) % 3);
    } else {
      const tree = Math.abs((x % 32) - 16);
      top = 196 + tree * 2.2 + (Math.floor(x / 32) % 3) * 9 - (tree % 4);
    }
    b.rect(x, Math.round(top), 1, h - Math.round(top), color);
  }
  return b;
}
