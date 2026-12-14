import { LEVELS } from './levels.ts';
import type { Input } from './player.ts';
import { createWorld, stepWorld, type GameEvent, type World } from './world.ts';

export type Screen = 'title' | 'playing' | 'cleared' | 'gameover' | 'finished';

/** Which screen is showing and which level is loaded. */
export interface Session {
  screen: Screen;
  levelIndex: number;
  world: World;
}

/** Given a level number (from 1), skips the title and starts there. */
export function createSession(startLevel?: number): Session {
  const session: Session = { screen: 'title', levelIndex: 0, world: createWorld(LEVELS[0]!) };
  if (startLevel !== undefined && LEVELS[startLevel - 1]) load(session, startLevel - 1);
  return session;
}

function load(s: Session, index: number): void {
  s.levelIndex = index;
  s.world = createWorld(LEVELS[index]!);
  s.screen = 'playing';
}

/** The confirm key (Enter) moves between screens. */
export function confirm(s: Session): void {
  if (s.screen === 'title') load(s, 0);
  else if (s.screen === 'cleared') load(s, s.levelIndex + 1);
  else if (s.screen === 'gameover') load(s, s.levelIndex);
  else if (s.screen === 'finished') s.screen = 'title';
}

export function stepSession(s: Session, input: Input, dt: number): GameEvent[] {
  if (s.screen !== 'playing') return [];
  const events = stepWorld(s.world, input, dt);
  if (s.world.status === 'dead') s.screen = 'gameover';
  else if (s.world.status === 'won') s.screen = s.levelIndex + 1 < LEVELS.length ? 'cleared' : 'finished';
  return events;
}
