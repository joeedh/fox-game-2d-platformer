import type { EnemySpawn } from './level.ts';

export interface Enemy {
  readonly kind: EnemySpawn['kind'];
  readonly homeX: number;
  readonly homeY: number;
  x: number;
  y: number;
  dir: 1 | -1;
  time: number;
  state: 'patrol' | 'dive' | 'return';
  targetX: number;
  targetY: number;
  cooldown: number;
  alive: boolean;
}

export const ENEMY_W = 20;
export const ENEMY_H = 16;
const PATROL = 56;

export function createEnemy(s: EnemySpawn): Enemy {
  return {
    kind: s.kind, homeX: s.x, homeY: s.y, x: s.x, y: s.y, dir: -1,
    time: 0, state: 'patrol', targetX: s.x, targetY: s.y, cooldown: 1, alive: true,
  };
}

function moveToward(e: Enemy, x: number, y: number, speed: number, dt: number): boolean {
  const dx = x - e.x;
  const dy = y - e.y;
  const dist = Math.hypot(dx, dy);
  if (dx !== 0) e.dir = dx > 0 ? 1 : -1;
  if (dist <= speed * dt) {
    e.x = x;
    e.y = y;
    return true;
  }
  e.x += (dx / dist) * speed * dt;
  e.y += (dy / dist) * speed * dt;
  return false;
}

/** Crows patrol; hawks patrol, then dive at where the fox was. */
export function stepEnemy(e: Enemy, playerX: number, playerY: number, dt: number): void {
  e.time += dt;
  e.cooldown = Math.max(0, e.cooldown - dt);
  if (e.state === 'dive') {
    if (moveToward(e, e.targetX, e.targetY, 150, dt)) e.state = 'return';
  } else if (e.state === 'return') {
    if (moveToward(e, e.homeX, e.homeY, 70, dt)) {
      e.state = 'patrol';
      e.cooldown = 2;
    }
  } else {
    e.x += e.dir * 40 * dt;
    if (Math.abs(e.x - e.homeX) > PATROL) e.dir = e.x > e.homeX ? -1 : 1;
    e.y = e.homeY + Math.sin(e.time * 3) * 6;
    if (e.kind === 'hawk' && e.cooldown === 0 && Math.abs(playerX - e.x) < 90 && playerY > e.y) {
      e.state = 'dive';
      e.targetX = playerX;
      e.targetY = playerY - 10;
    }
  }
}
