import { describe, expect, it } from 'vitest';
import { buildLevel, TILE, type LevelSpec } from '../src/game/level.ts';
import { createPlayer, stepPlayer, type Input } from '../src/game/player.ts';
import { createWorld, stepWorld, MAX_HEARTS } from '../src/game/world.ts';

const DT = 1 / 60;
const NONE: Input = { left: false, right: false, jump: false };
const flat = (extra: Partial<LevelSpec> = {}) =>
  buildLevel({
    name: 'test', cols: 40, ground: [[0, 39]], stone: [], spikes: [], embers: [], crows: [], hawks: [], goal: [38, 14],
    ...extra,
  });

function jumpHeight(holdFrames: number): number {
  const level = flat();
  const p = createPlayer(level.start.x, level.start.y);
  let top = p.y;
  for (let i = 0; i < 90; i++) {
    stepPlayer(p, { ...NONE, jump: i < holdFrames }, level, DT);
    top = Math.min(top, p.y);
  }
  return level.start.y - top;
}

describe('player', () => {
  it('rests on the ground', () => {
    const level = flat();
    const p = createPlayer(level.start.x, level.start.y);
    for (let i = 0; i < 60; i++) stepPlayer(p, NONE, level, DT);
    expect(p.y).toBe(level.start.y);
    expect(p.grounded).toBe(true);
  });

  it('jumps higher the longer the button is held', () => {
    expect(jumpHeight(60)).toBeGreaterThan(3 * TILE);
    expect(jumpHeight(4)).toBeLessThan(jumpHeight(60) * 0.6);
  });

  it('cannot walk through walls', () => {
    const level = flat({ stone: [[6, 13, 1], [6, 12, 1]] });
    const p = createPlayer(level.start.x, level.start.y);
    for (let i = 0; i < 120; i++) stepPlayer(p, { ...NONE, right: true }, level, DT);
    expect(p.x).toBeLessThanOrEqual(6 * TILE - 6);
  });
});

describe('swimming', () => {
  const pool = () => flat({ ground: [[0, 9, 8], [10, 39, 16]], water: [[10, 39, 8]], startRow: 8 });

  it('sinks slowly and rises while jump is held', () => {
    const level = pool();
    const p = createPlayer(20 * TILE, 12 * TILE);
    for (let i = 0; i < 30; i++) stepPlayer(p, NONE, level, DT);
    const sunk = p.y;
    expect(sunk).toBeGreaterThan(12 * TILE);
    expect(sunk).toBeLessThan(14 * TILE);
    for (let i = 0; i < 30; i++) stepPlayer(p, { ...NONE, jump: true }, level, DT);
    expect(p.y).toBeLessThan(sunk);
  });

  it('can climb out onto the bank', () => {
    const level = pool();
    const p = createPlayer(13 * TILE, 12 * TILE);
    for (let i = 0; i < 180; i++) {
      stepPlayer(p, { ...NONE, left: true, jump: true }, level, DT);
      if (p.grounded && p.x < 10 * TILE) break;
    }
    expect(p.y).toBe(8 * TILE);
    expect(p.x).toBeLessThan(10 * TILE);
  });
});

describe('world', () => {
  it('collects embers', () => {
    const w = createWorld(flat({ embers: [[5, 13, 1]] }));
    for (let i = 0; i < 60; i++) stepWorld(w, { ...NONE, right: true }, DT);
    expect(w.collected).toBe(1);
    expect(w.embers).toHaveLength(0);
  });

  it('stomps a bird from above', () => {
    const w = createWorld(flat({ crows: [[10, 12]] }));
    const bird = w.enemies[0]!;
    Object.assign(w.player, { x: bird.x, y: bird.y - 12, vy: 100, grounded: false });
    const events = [0, 1, 2, 3, 4].flatMap(() => stepWorld(w, NONE, DT));
    expect(events).toContain('stomp');
    expect(bird.alive).toBe(false);
    expect(w.hearts).toBe(MAX_HEARTS);
  });

  it('hurts on a side hit, then grants a grace period', () => {
    const w = createWorld(flat({ crows: [[10, 13]] }));
    const bird = w.enemies[0]!;
    Object.assign(w.player, { x: bird.x - 10 });
    stepWorld(w, NONE, DT);
    stepWorld(w, NONE, DT);
    expect(w.hearts).toBe(MAX_HEARTS - 1);
  });

  it('respawns on safe ground after falling in a pit', () => {
    const w = createWorld(flat({ ground: [[0, 9], [20, 39]] }));
    for (let i = 0; i < 200 && w.hearts === MAX_HEARTS; i++) stepWorld(w, { ...NONE, right: true }, DT);
    expect(w.hearts).toBe(MAX_HEARTS - 1);
    expect(w.player.x).toBeLessThan(8 * TILE);
  });
});
