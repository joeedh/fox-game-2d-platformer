/**
 * The soundtrack follows the structure described in docs/music.md:
 *
 *   A-section: the "Royal Road" (Fmaj7 G6 Em7 Am7), turning around through ii-V
 *   B-section: a chromatic bass descent (Am, Am/G#, Am/G, D7/F#), then a walk
 *              down (Fmaj7 Em7 Dm7 G7sus4 G7) back to the top
 *
 * Melodies use the omitted lyric method: each one is shaped around the rhythm of
 * a lyric, one note per syllable. The words are never sung.
 */
import type { Song, Track } from './synth.ts';

export interface Line {
  /** Words separated by spaces, syllables within a word by hyphens. */
  readonly lyric: string;
  /** "note:eighths" for each syllable; "." is a rest and takes no syllable. */
  readonly notes: string;
}

export interface Score {
  readonly bpm: number;
  /** One entry per bar; two names split the bar in half. */
  readonly bars: readonly string[];
  /** Instrumental bars before the singing would start. */
  readonly intro: number;
  /** Each line spans two bars. */
  readonly lines: readonly Line[];
  readonly lead: 'pulse' | 'triangle';
  readonly drums: boolean;
}

const STEPS_PER_BAR = 8;

/** [bass note, arpeggio tones from low to high] */
export const CHORDS: Record<string, readonly [string, readonly [string, string, string, string]]> = {
  Fmaj7: ['F2', ['F3', 'A3', 'C4', 'E4']],
  G6: ['G2', ['G3', 'B3', 'D4', 'E4']],
  Em7: ['E2', ['E3', 'G3', 'B3', 'D4']],
  Am7: ['A2', ['A3', 'C4', 'E4', 'G4']],
  Dm7: ['D2', ['D3', 'F3', 'A3', 'C4']],
  G7sus4: ['G2', ['G3', 'C4', 'D4', 'F4']],
  G7: ['G2', ['G3', 'B3', 'D4', 'F4']],
  C: ['C3', ['C3', 'E3', 'G3', 'C4']],
  Am: ['A2', ['A3', 'C4', 'E4', 'A4']],
  'Am/G#': ['G#2', ['G#3', 'C4', 'E4', 'A4']],
  'Am/G': ['G2', ['G3', 'C4', 'E4', 'A4']],
  'D7/F#': ['F#2', ['F#3', 'A3', 'C4', 'D4']],
};

const ROYAL_ROAD = ['Fmaj7', 'G6', 'Em7', 'Am7'];
/** Leads back into Fmaj7. */
const A_OPEN = [...ROYAL_ROAD, 'Fmaj7', 'G6', 'Dm7', 'G7sus4 G7'];
/** Settles on C. */
const A_CLOSED = [...ROYAL_ROAD, 'Dm7', 'G7sus4 G7', 'C', 'C'];
const BRIDGE = ['Am', 'Am/G#', 'Am/G', 'D7/F#', 'Fmaj7', 'Em7', 'Dm7', 'G7sus4 G7'];

const line = (lyric: string, notes: string): Line => ({ lyric, notes });

export const SCORES = {
  /** "Lantern Road": the title theme. */
  title: {
    bpm: 128, intro: 0, lead: 'triangle', drums: false,
    bars: [...A_OPEN, ...BRIDGE],
    lines: [
      line('The lan-terns are wait-ing,', 'A4 C5:3 E5:2 E5:2 D5:6 B4:2'),
      line('fox, will you go?', 'G4:4 B4:2 D5:2 C5:8'),
      line('The night has been long-er', 'A4 C5:3 E5:2 F5:2 G5:6 D5:2'),
      line('than an-y I know.', 'D5:2 F5:4 E5:2 D5:4 B4:4'),
      line('Lit-tle red trav-el-ler,', 'E5:2 D5:2 C5:4 E5:4 D5:2 B4:2'),
      line('car-ry a flame', 'C5:4 E5:2 D5:2 F#5:8'),
      line('o-ver the mead-ow', 'A5:4 G5:2 E5:2 G5:4 B4:4'),
      line('and call them by name.', 'D5 F5:3 E5:2 D5:2 G4:8'),
    ],
  },
  /** "Ember Run": the in-level theme. Intro, A, A closing on C, then the bridge. */
  level: {
    bpm: 172, intro: 4, lead: 'pulse', drums: true,
    bars: [...ROYAL_ROAD, ...A_OPEN, ...A_CLOSED, ...BRIDGE],
    lines: [
      line('Run, lit-tle fox, while the eve-ning is gold,', 'A4:2 C5 C5 E5:3 . D5 D5 E5:2 D5 B4 G4:2'),
      line('light ev-ery lan-tern the crows left cold.', 'G4:2 B4 B4 D5:2 B4:2 C5 E5:2 D5 C5:3 .'),
      line('O-ver the riv-er and un-der the pine,', 'C5:2 A4 C5 F5:2 E5 C5 D5:2 B4 D5 G5:3 .'),
      line('noth-ing can dim such a bright lit-tle shine.', 'F5:2 D5 A4 D5:2 C5 D5 F5:2 E5 D5 B4:3 .'),
      line('Quick on your paws with the wind at your back,', 'A4 C5 E5 F5:2 E5 C5 . D5:2 E5 D5 B4:3 .'),
      line('leap past the hawk when it dives to at-tack.', 'B4:2 B4 D5 G5:2 E5 D5 E5:2 C5 C5 A4:3 .'),
      line('Car-ry the fire and car-ry it far,', 'D5 E5 F5 A5:3 F5:2 D5 C5 D5:2 G5:4'),
      line('home to the place where the sleep-y ones are.', 'E5:2 D5 C5 G4:2 A4 B4 D5 C5 D5 C5:4 .'),
      line('Shad-ows are fall-ing, the roost is a-wake,', 'A4 B4 C5 E5:2 D5 C5:2 E5:2 D5 C5 B4:3 .'),
      line('black wings are beat-ing and branch-es will break,', 'C5 C5 D5 E5:2 G5 E5:2 F#5:2 E5 D5 A5:3 .'),
      line('but I have a spark that they nev-er can take,', 'C5 C5 E5 F5:2 A5 G5:2 G5 E5 D5 B4 D5:3 .'),
      line('so up I go, up for ev-ery-one\'s sake!', 'D5 F5 A5 F5:3 . D5 C5 D5 D5 F5:2 D5:3'),
    ],
  },
  /** "Still Water": the swimming theme. */
  water: {
    bpm: 112, intro: 0, lead: 'triangle', drums: false,
    bars: [...A_OPEN, ...BRIDGE],
    lines: [
      line('Down where the qui-et is', 'C5:4 A4:2 C5:2 D5:4 B4:2 G4:2'),
      line('blue as a dream,', 'B4:6 D5:2 C5:2 E5:6'),
      line('si-lence keeps sing-ing', 'A4:4 C5:2 E5:2 D5:4 B4:4'),
      line('be-neath the old stream.', 'D5:2 F5:4 A4:2 C5:2 B4:6'),
      line('Kick through the dark-ness', 'E5:4 C5:2 E5:2 E5:4 B4:4'),
      line('and drift with the tide,', 'G4:2 C5:4 E5:2 F#5:6 D5:2'),
      line('one lit-tle em-ber', 'E5:4 C5:2 A4:2 B4:4 G4:4'),
      line('still glow-ing in-side.', 'D5:4 F5:2 E5:2 D5:4 B4:4'),
    ],
  },
  /** "Home Fire": plays when the last lantern is lit. */
  win: {
    bpm: 152, intro: 0, lead: 'pulse', drums: true,
    bars: A_CLOSED,
    lines: [
      line('Ev-ery lan-tern burns to-night,', 'C5:2 C5 E5 F5:4 D5:2 E5:2 G5:4'),
      line('sing, the sleep-ing woods are bright.', 'G5:2 E5:2 D5:2 C5:2 E5:2 G5:2 A5:4'),
      line('Birds have flown be-yond the hill,', 'F5:2 E5:2 D5:2 A4:2 D5:2 F5:2 D5:4'),
      line('home, the for-est, warm and still.', 'E5:4 D5 C5 G4:2 A4:2 B4:2 C5:4'),
    ],
  },
} satisfies Record<string, Score>;

export function syllables(lyric: string): string[] {
  return lyric.split(/[\s-]+/).filter(Boolean);
}

/** Expands "C5:3 ." into the synth's one-token-per-eighth form. */
export function expand(notes: string): string[] {
  return notes.split(/\s+/).flatMap((token) => {
    const [note = '.', length = '1'] = token.split(':');
    return [note, ...Array<string>(Number(length) - 1).fill(note === '.' ? '.' : '-')];
  });
}

function arrange(score: Score): Song {
  // The chord sounding at each eighth note.
  const harmony = score.bars.flatMap((bar) => {
    const names = bar.split(' ');
    return Array.from({ length: STEPS_PER_BAR }, (_, i) => {
      const chord = CHORDS[names[Math.floor((i * names.length) / STEPS_PER_BAR)]!];
      if (!chord) throw new Error(`unknown chord in bar: ${bar}`);
      return chord;
    });
  });
  const melody = [
    ...Array<string>(score.intro * STEPS_PER_BAR).fill('.'),
    ...score.lines.flatMap((l) => expand(l.notes)),
  ];
  const up = [0, 1, 2, 3, 2, 1, 2, 1];
  const tracks: Track[] = [
    { wave: score.lead, volume: score.lead === 'pulse' ? 0.11 : 0.2, notes: melody.join(' ') },
    { wave: 'square', volume: 0.035, notes: harmony.map(([, tones], i) => tones[up[i % 8]!]!).join(' ') },
    // Bass hits on beats one and three.
    { wave: 'triangle', volume: 0.22, notes: harmony.map(([root], i) => (i % 4 === 0 ? root : i % 4 === 3 ? '.' : '-')).join(' ') },
  ];
  if (score.drums) {
    const beat = ['C3', '.', 'A8', '.', 'E6', '.', 'A8', 'A8'];
    tracks.push({ wave: 'noise', volume: 0.12, notes: harmony.map((_, i) => beat[i % 8]!).join(' ') });
  }
  return { bpm: score.bpm, tracks };
}

export const TITLE_SONG = arrange(SCORES.title);
export const LEVEL_SONG = arrange(SCORES.level);
export const WATER_SONG = arrange(SCORES.water);
export const WIN_SONG = arrange(SCORES.win);
