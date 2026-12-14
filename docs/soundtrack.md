# Soundtrack

The songs live in `src/audio/songs.ts` and are synthesised at run time by `src/audio/synth.ts`.

## Structure

Taken from the chord structure in [music.md](music.md):

- A-section: Royal Road (Fmaj7 G6 Em7 Am7), either turning around through Dm7 G7sus4 G7
  or settling on C.
- Bridge: Am, Am/G#, Am/G, D7/F#, then Fmaj7 Em7 Dm7 G7sus4 G7.

| Theme | Constant | BPM | Form |
|---|---|---|---|
| Lantern Road (title) | `TITLE_SONG` | 128 | A turnaround, bridge |
| Ember Run (dry levels) | `LEVEL_SONG` | 172 | 4-bar intro, A turnaround, A on C, bridge |
| Still Water (water level) | `WATER_SONG` | 112 | A turnaround, bridge |
| Home Fire (victory) | `WIN_SONG` | 152 | A on C |

## Omitted lyric method

Each melody follows the rhythm of a lyric that is never sung: one note per syllable,
each line spanning two bars (16 eighths). The lyrics are original and stored beside
their notes in `SCORES`.

To edit a line, separate syllables with spaces or hyphens in `lyric`, and give each one a
`note:eighths` entry in `notes` (`.` is a rest). `tests/songs.test.ts` checks that the
syllables and notes match and that the lengths add up.

Chords, arpeggio, bass and drums are generated from each score's `bars`.
