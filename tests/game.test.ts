import { describe, expect, it } from 'vitest';
import { LEVEL_SONG, TITLE_SONG, WATER_SONG, WIN_SONG } from '../src/audio/songs.ts';
import { noteFrequency, renderEffect, renderSong, steps } from '../src/audio/synth.ts';
import { drawBird, drawFox, FOX_POSES } from '../src/art/sprites.ts';
import { confirm, createSession, stepSession } from '../src/game/session.ts';

describe('soundtrack', () => {
  it('tunes A4 to 440 Hz', () => {
    expect(noteFrequency('A4')).toBeCloseTo(440);
    expect(noteFrequency('A5')).toBeCloseTo(880);
  });

  it.each([TITLE_SONG, LEVEL_SONG, WATER_SONG, WIN_SONG])('keeps every track the same length without clipping', (song) => {
    expect(new Set(song.tracks.map((t) => steps(t).length)).size).toBe(1);
    const peak = renderSong(song).reduce((m, s) => Math.max(m, Math.abs(s)), 0);
    expect(peak).toBeGreaterThan(0.1);
    expect(peak).toBeLessThanOrEqual(1);
  });

  it('renders sound effects', () => {
    expect(renderEffect('jump').length).toBeGreaterThan(0);
  });
});

describe('art', () => {
  it('stands the fox on the bottom of its sprite when idle', () => {
    const fox = drawFox('idle');
    expect(Array.from({ length: 32 }, (_, x) => fox.get(x, 31)[3]).some((a) => a > 0)).toBe(true);
  });

  it('gives every pose and wing beat a distinct frame', () => {
    expect(new Set(FOX_POSES.map((p) => drawFox(p).data.join())).size).toBe(FOX_POSES.length);
    expect(drawBird('crow', 0).data.join()).not.toBe(drawBird('crow', 1).data.join());
  });
});

describe('session', () => {
  it('can start directly on a chosen level', () => {
    expect(createSession(3)).toMatchObject({ screen: 'playing', levelIndex: 2 });
    expect(createSession(99).screen).toBe('title');
  });

  it('starts on the title and advances through screens', () => {
    const s = createSession();
    expect(s.screen).toBe('title');
    confirm(s);
    expect(s.screen).toBe('playing');
    s.world.status = 'won';
    stepSession(s, { left: false, right: false, jump: false }, 1 / 60);
    expect(s.screen).toBe('cleared');
    confirm(s);
    expect(s.levelIndex).toBe(1);
  });
});
