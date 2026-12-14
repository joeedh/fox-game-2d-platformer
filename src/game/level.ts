export const TILE = 16;
export const ROWS = 17;

export interface Spawn {
  readonly x: number;
  readonly y: number;
}

export interface EnemySpawn extends Spawn {
  readonly kind: 'crow' | 'hawk';
}

export interface Level {
  readonly name: string;
  readonly cols: number;
  readonly tiles: readonly string[];
  readonly start: Spawn;
  readonly goal: Spawn;
  readonly embers: readonly Spawn[];
  readonly enemies: readonly EnemySpawn[];
}

/**
 * Levels are lists of features in tile coordinates. Row 0 is the top;
 * ground normally starts at row 14.
 */
export interface LevelSpec {
  name: string;
  cols: number;
  ground: readonly (readonly [from: number, to: number, top?: number])[];
  stone: readonly (readonly [col: number, row: number, width: number])[];
  spikes: readonly (readonly [col: number, row: number, width: number])[];
  embers: readonly (readonly [col: number, row: number, count: number])[];
  crows: readonly (readonly [col: number, row: number])[];
  hawks: readonly (readonly [col: number, row: number])[];
  goal: readonly [col: number, row: number];
}

export function buildLevel(spec: LevelSpec): Level {
  const grid = Array.from({ length: ROWS }, () => Array<string>(spec.cols).fill(' '));
  const fill = (col: number, row: number, ch: string) => {
    const line = grid[row];
    if (line && col >= 0 && col < spec.cols) line[col] = ch;
  };
  for (const [from, to, top = 14] of spec.ground) {
    for (let c = from; c <= to; c++) for (let r = top; r < ROWS; r++) fill(c, r, '#');
  }
  for (const [col, row, width] of spec.stone) for (let i = 0; i < width; i++) fill(col + i, row, 'S');
  for (const [col, row, width] of spec.spikes) for (let i = 0; i < width; i++) fill(col + i, row, '^');
  const centre = (col: number, row: number) => ({ x: col * TILE + TILE / 2, y: row * TILE + TILE / 2 });
  return {
    name: spec.name,
    cols: spec.cols,
    tiles: grid.map((line) => line.join('')),
    start: { x: 3 * TILE, y: 14 * TILE },
    goal: { x: spec.goal[0] * TILE + TILE / 2, y: spec.goal[1] * TILE },
    embers: spec.embers.flatMap(([col, row, count]) => Array.from({ length: count }, (_, i) => centre(col + i, row))),
    enemies: [
      ...spec.crows.map(([c, r]) => ({ kind: 'crow' as const, ...centre(c, r) })),
      ...spec.hawks.map(([c, r]) => ({ kind: 'hawk' as const, ...centre(c, r) })),
    ],
  };
}

export function tileAt(level: Level, col: number, row: number): string {
  // The sides of the level are walls; above and below are open.
  if (col < 0 || col >= level.cols) return 'S';
  return level.tiles[row]?.[col] ?? ' ';
}

export function isSolid(tile: string): boolean {
  return tile === '#' || tile === 'S';
}
