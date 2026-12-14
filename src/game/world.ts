import { createEnemy, ENEMY_H, ENEMY_W, stepEnemy, type Enemy } from './enemy.ts';
import { isSolid, ROWS, TILE, tileAt, type Level, type Spawn } from './level.ts';
import { createPlayer, JUMP_SPEED, PLAYER_H, PLAYER_W, stepPlayer, touchesSpikes, type Input, type Player } from './player.ts';

export const MAX_HEARTS = 3;
const INVULNERABLE = 1.5;

export type GameEvent = 'jump' | 'ember' | 'stomp' | 'hurt' | 'goal' | 'dead';

export interface World {
  readonly level: Level;
  readonly player: Player;
  readonly enemies: Enemy[];
  embers: Spawn[];
  collected: number;
  hearts: number;
  invulnerable: number;
  checkpoint: Spawn;
  status: 'playing' | 'won' | 'dead';
}

export function createWorld(level: Level): World {
  return {
    level,
    player: createPlayer(level.start.x, level.start.y),
    enemies: level.enemies.map(createEnemy),
    embers: [...level.embers],
    collected: 0,
    hearts: MAX_HEARTS,
    invulnerable: 0,
    checkpoint: level.start,
    status: 'playing',
  };
}

/** Ground with solid, spike-free tiles on both sides is safe to respawn on. */
function isSafeGround(level: Level, x: number, y: number): boolean {
  const col = Math.floor(x / TILE);
  const row = Math.round(y / TILE);
  return [-2, -1, 0, 1, 2].every((d) => isSolid(tileAt(level, col + d, row)) && tileAt(level, col + d, row - 1) !== '^');
}

function hurt(w: World, events: GameEvent[]): void {
  w.hearts -= 1;
  w.invulnerable = INVULNERABLE;
  events.push('hurt');
  if (w.hearts <= 0) {
    w.status = 'dead';
    events.push('dead');
  }
}

function respawn(w: World): void {
  Object.assign(w.player, createPlayer(w.checkpoint.x, w.checkpoint.y));
}

export function stepWorld(w: World, input: Input, dt: number): GameEvent[] {
  const events: GameEvent[] = [];
  if (w.status !== 'playing') return events;
  const p = w.player;
  w.invulnerable = Math.max(0, w.invulnerable - dt);
  if (stepPlayer(p, input, w.level, dt)) events.push('jump');
  if (p.grounded && isSafeGround(w.level, p.x, p.y)) w.checkpoint = { x: p.x, y: p.y };

  // Pits and spikes always send the fox back, even while blinking.
  if (p.y - PLAYER_H > ROWS * TILE || touchesSpikes(p, w.level)) {
    hurt(w, events);
    respawn(w);
    return events;
  }

  const cy = p.y - PLAYER_H / 2;
  const before = w.embers.length;
  w.embers = w.embers.filter((e) => Math.abs(e.x - p.x) > 10 || Math.abs(e.y - cy) > 15);
  if (w.embers.length < before) {
    w.collected += before - w.embers.length;
    events.push('ember');
  }

  for (const e of w.enemies) {
    if (!e.alive) continue;
    stepEnemy(e, p.x, p.y, dt);
    if (Math.abs(e.x - p.x) >= (ENEMY_W + PLAYER_W) / 2 || Math.abs(e.y - cy) >= (ENEMY_H + PLAYER_H) / 2) continue;
    if (p.vy > 0 && p.y - e.y < ENEMY_H / 2) {
      e.alive = false;
      p.vy = -JUMP_SPEED * (input.jump ? 0.95 : 0.65);
      events.push('stomp');
    } else if (w.invulnerable === 0) {
      hurt(w, events);
      p.vx = p.x < e.x ? -160 : 160;
      p.vy = -180;
    }
  }

  if (w.status === 'playing' && Math.abs(p.x - w.level.goal.x) < 10 && Math.abs(p.y - w.level.goal.y) < 32) {
    w.status = 'won';
    events.push('goal');
  }
  return events;
}
