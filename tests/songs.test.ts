import { describe, expect, it } from 'vitest';
import { expand, SCORES, syllables, type Score } from '../src/audio/songs.ts';

const all: [string, Score][] = Object.entries(SCORES);

describe.each(all)('%s score', (_name, score) => {
  it('has exactly one note for every lyric syllable', () => {
    for (const { lyric, notes } of score.lines) {
      const sung = notes.split(/\s+/).filter((n) => !n.startsWith('.'));
      expect(sung.length, lyric).toBe(syllables(lyric).length);
    }
  });

  it('fits each lyric line into two bars', () => {
    for (const { lyric, notes } of score.lines) expect(expand(notes).length, lyric).toBe(16);
    expect(score.intro + score.lines.length * 2).toBe(score.bars.length);
  });

  it('follows the Royal Road from the first bar', () => {
    expect(score.bars.slice(0, 4)).toEqual(['Fmaj7', 'G6', 'Em7', 'Am7']);
  });
});
