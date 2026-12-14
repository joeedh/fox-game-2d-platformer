import { TILE, isSolid, tileAt, type Level } from './level.ts';

export interface Input {
  left: boolean;
  right: boolean;
  jump: boolean;
}

export const PLAYER_W = 12;
export const PLAYER_H = 22;
export const GRAVITY = 900;
export const JUMP_SPEED = 330;
const RUN_SPEED = 140;
const ACCEL = 900;
const MAX_FALL = 380;
const COYOTE = 0.1;
const BUFFER = 0.12;

/** x is the horizontal centre, y is the feet. */
export interface Player {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  coyote: number;
  buffer: number;
  jumpHeld: boolean;
}

export function createPlayer(x: number, y: number): Player {
  return { x, y, vx: 0, vy: 0, facing: 1, grounded: true, coyote: 0, buffer: 0, jumpHeld: false };
}

function collides(level: Level, x: number, y: number): boolean {
  const left = Math.floor((x - PLAYER_W / 2) / TILE);
  const right = Math.floor((x + PLAYER_W / 2 - 0.001) / TILE);
  const top = Math.floor((y - PLAYER_H) / TILE);
  const bottom = Math.floor((y - 0.001) / TILE);
  for (let r = top; r <= bottom; r++) {
    for (let c = left; c <= right; c++) if (isSolid(tileAt(level, c, r))) return true;
  }
  return false;
}

/** Advances the player by dt seconds. Returns true if a jump started. */
export function stepPlayer(p: Player, input: Input, level: Level, dt: number): boolean {
  const dir = Number(input.right) - Number(input.left);
  if (dir !== 0) p.facing = dir > 0 ? 1 : -1;
  const target = dir * RUN_SPEED;
  const change = ACCEL * dt;
  p.vx += Math.max(-change, Math.min(change, target - p.vx));

  const pressed = input.jump && !p.jumpHeld;
  p.buffer = pressed ? BUFFER : Math.max(0, p.buffer - dt);
  p.coyote = p.grounded ? COYOTE : Math.max(0, p.coyote - dt);
  let jumped = false;
  if (p.buffer > 0 && p.coyote > 0) {
    p.vy = -JUMP_SPEED;
    p.buffer = 0;
    p.coyote = 0;
    jumped = true;
  }
  // Releasing jump early gives a shorter hop.
  if (!input.jump && p.jumpHeld && p.vy < 0) p.vy *= 0.5;
  p.jumpHeld = input.jump;
  p.vy = Math.min(MAX_FALL, p.vy + GRAVITY * dt);

  const nx = p.x + p.vx * dt;
  if (collides(level, nx, p.y)) {
    p.x = p.vx > 0
      ? Math.floor((nx + PLAYER_W / 2) / TILE) * TILE - PLAYER_W / 2
      : Math.ceil((nx - PLAYER_W / 2) / TILE) * TILE + PLAYER_W / 2;
    p.vx = 0;
  } else p.x = nx;

  p.grounded = false;
  const ny = p.y + p.vy * dt;
  if (collides(level, p.x, ny)) {
    if (p.vy > 0) {
      p.y = Math.floor(ny / TILE) * TILE;
      p.grounded = true;
    } else {
      p.y = Math.ceil((ny - PLAYER_H) / TILE) * TILE + PLAYER_H;
    }
    p.vy = 0;
  } else p.y = ny;

  return jumped;
}

export function touchesSpikes(p: Player, level: Level): boolean {
  const left = Math.floor((p.x - PLAYER_W / 2) / TILE);
  const right = Math.floor((p.x + PLAYER_W / 2 - 0.001) / TILE);
  const row = Math.floor((p.y - 0.001) / TILE);
  // Only the lower, pointed part of a spike tile hurts.
  if (p.y - row * TILE <= 8) return false;
  for (let c = left; c <= right; c++) if (tileAt(level, c, row) === '^') return true;
  return false;
}
