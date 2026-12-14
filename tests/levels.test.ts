import { describe, expect, it } from 'vitest';
import { ROWS, TILE, type Level } from '../src/game/level.ts';
import { LEVELS } from '../src/game/levels.ts';
import { createPlayer, PLAYER_H, stepPlayer, touchesSpikes, type Input, type Player } from '../src/game/player.ts';

const MOVES: Input[] = [true, false].flatMap((jump) => [
  { left: false, right: true, jump },
  { left: true, right: false, jump },
  { left: false, right: false, jump },
]);

/**
 * Searches the real physics for a route from start to goal (birds ignored),
 * so a level with an impossible gap fails the build.
 */
function explore(level: Level): { done: boolean; furthest: number; missed: string[] } {
  const start = createPlayer(level.start.x, level.start.y);
  const seen = new Set<string>();
  const open: Player[] = [start];
  let furthest = start.x;
  let done = false;
  const embers = new Set(level.embers);
  while (open.length > 0 && seen.size < 200_000) {
    const from = open.pop()!;
    for (const move of MOVES) {
      const p = { ...from };
      let alive = true;
      for (let i = 0; i < 6 && alive; i++) {
        stepPlayer(p, move, level, 1 / 60);
        alive = p.y < ROWS * TILE && !touchesSpikes(p, level);
        // Same pickup box as stepWorld.
        for (const e of embers) {
          if (alive && Math.abs(e.x - p.x) <= 10 && Math.abs(e.y - (p.y - PLAYER_H / 2)) <= 15) embers.delete(e);
        }
      }
      if (!alive) continue;
      if (Math.abs(p.x - level.goal.x) < 10 && Math.abs(p.y - level.goal.y) < 32) done = true;
      const key = [p.x >> 2, Math.round(p.y) >> 2, Math.round(p.vx / 70), Math.round(p.vy / 80), p.grounded, p.jumpHeld, p.swimming].join();
      if (seen.has(key)) continue;
      seen.add(key);
      furthest = Math.max(furthest, p.x);
      // Try rightward moves first: they are popped last-in, first-out.
      if (move.right) open.push(p);
      else open.unshift(p);
    }
  }
  return { done, furthest, missed: [...embers].map((e) => `col ${Math.floor(e.x / TILE)} row ${Math.floor(e.y / TILE)}`) };
}

describe('levels', () => {
  it.each(LEVELS.map((l) => [l.name, l] as const))('%s can be finished with every ember', (_name, level) => {
    const result = explore(level);
    expect(result.done, `stuck around column ${Math.floor(result.furthest / TILE)}`).toBe(true);
    expect(result.missed).toEqual([]);
  }, 60_000);

  it.each(LEVELS.map((l) => [l.name, l] as const))('%s has no embers buried in terrain', (_name, level) => {
    for (const e of level.embers) {
      expect(level.tiles[Math.floor(e.y / TILE)]?.[Math.floor(e.x / TILE)]).toMatch(/[ ~]/);
    }
  });
});
