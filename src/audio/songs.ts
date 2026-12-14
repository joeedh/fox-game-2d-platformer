import type { Song, Track } from './synth.ts';

const bars = (...lines: string[]) => lines.join(' ');
const repeat = (line: string, times: number) => Array<string>(times).fill(line).join(' ');
/** Bass that bounces between the root and its octave, one bar per root. */
const bounce = (...roots: string[]) =>
  roots.map((r) => `${r}2 . ${r}3 . ${r}2 . ${r}3 .`).join(' ');

const drums = (times: number): Track => ({
  wave: 'noise',
  volume: 0.14,
  notes: repeat('C3 . A8 . E6 . A8 A8', times),
});

/** "Lantern Road": the title theme. C major, unhurried. */
export const TITLE_SONG: Song = {
  bpm: 92,
  tracks: [
    {
      wave: 'triangle', volume: 0.22, notes: bars(
        'E4 - G4 - C5 - B4 -', 'A4 - - G4 E4 - - .', 'F4 - A4 - D5 - C5 -', 'B4 - - - G4 - - .'),
    },
    { wave: 'triangle', volume: 0.25, notes: bars('C3 - - - G3 - - -', 'A2 - - - E3 - - -', 'F2 - - - C3 - - -', 'G2 - - - D3 - - -') },
  ],
};

/** "Ember Run": the in-level theme. A minor, 16 bars. */
export const LEVEL_SONG: Song = {
  bpm: 138,
  tracks: [
    {
      wave: 'pulse', volume: 0.11, notes: bars(
        'A4 . C5 E5 - D5 C5 .', 'F4 . A4 C5 - B4 A4 .', 'G4 . C5 E5 - G5 E5 .', 'D5 - B4 G4 - . B4 -',
        'A4 . C5 E5 - D5 C5 .', 'F4 . A4 C5 - D5 E5 .', 'G5 - E5 C5 D5 - E5 -', 'B4 - - - G#4 - - .',
        'C5 - A4 . F5 - E5 D5', 'E5 - C5 . A4 - - .', 'D5 - B4 . G5 - F5 E5', 'E5 - - D5 C5 - - .',
        'C5 - A4 . F5 - E5 D5', 'E5 - C5 . A5 - - G5', 'F5 E5 D5 C5 B4 C5 D5 B4', 'E5 - G#4 - B4 - E5 .'),
    },
    {
      wave: 'triangle', volume: 0.24, notes: bounce(
        'A', 'F', 'C', 'G', 'A', 'F', 'C', 'E', 'F', 'A', 'G', 'C', 'F', 'A', 'D', 'E'),
    },
    drums(16),
  ],
};

/** "Home Fire": plays when the last lantern is lit. */
export const WIN_SONG: Song = {
  bpm: 120,
  tracks: [
    { wave: 'pulse', volume: 0.12, notes: bars('C5 E5 G5 - E5 G5 C6 -', 'A5 - F5 - G5 - - .', 'F5 E5 D5 - B4 D5 G5 -', 'C5 - - - - - . .') },
    { wave: 'triangle', volume: 0.24, notes: bounce('C', 'F', 'G', 'C') },
    drums(4),
  ],
};
