/** A small chiptune synthesiser that renders to plain sample buffers. */
export const SAMPLE_RATE = 22050;

export type Wave = 'square' | 'pulse' | 'triangle' | 'noise';

export interface Track {
  readonly wave: Wave;
  readonly volume: number;
  /** Space-separated steps: a note such as "E4", "-" to hold, "." to rest. */
  readonly notes: string;
}

export interface Song {
  readonly bpm: number;
  readonly tracks: readonly Track[];
}

const SEMITONES: Record<string, number> = { C: -9, D: -7, E: -5, F: -4, G: -2, A: 0, B: 2 };

export function noteFrequency(note: string): number {
  const match = /^([A-G])(#?)(\d)$/.exec(note);
  if (!match) throw new Error(`bad note: ${note}`);
  const semitone = SEMITONES[match[1]!]! + (match[2] ? 1 : 0) + (Number(match[3]) - 4) * 12;
  return 440 * 2 ** (semitone / 12);
}

export function steps(track: Track): string[] {
  return track.notes.trim().split(/\s+/);
}

export function renderTone(
  out: Float32Array, start: number, length: number, wave: Wave, from: number, to: number, volume: number,
): void {
  let phase = 0;
  let seed = 1;
  let held = 0;
  const attack = SAMPLE_RATE * 0.005;
  const release = Math.min(length / 2, SAMPLE_RATE * 0.03);
  for (let i = 0; i < length && start + i < out.length; i++) {
    const freq = from + ((to - from) * i) / length;
    const previous = phase;
    phase = (phase + freq / SAMPLE_RATE) % 1;
    let value: number;
    if (wave === 'square') value = phase < 0.5 ? 1 : -1;
    else if (wave === 'pulse') value = phase < 0.25 ? 1 : -1;
    else if (wave === 'triangle') value = 1 - 4 * Math.abs(phase - 0.5);
    else {
      // Noise is re-sampled at the note's pitch, so low notes sound like kicks.
      if (phase < previous || i === 0) {
        seed = (seed * 48271) % 2147483647;
        held = (seed / 2147483647) * 2 - 1;
      }
      value = held;
    }
    const envelope = Math.min(1, i / attack, (length - i) / release);
    // Drums die away quickly; melodic voices fade gently.
    const decay = wave === 'noise' ? Math.exp(-i / (SAMPLE_RATE * 0.04)) : 1 - 0.4 * (i / length);
    out[start + i] = out[start + i]! + value * envelope * decay * volume;
  }
}

/** Renders one loop of a song. Each step is an eighth note. */
export function renderSong(song: Song): Float32Array<ArrayBuffer> {
  const stepLength = Math.round((SAMPLE_RATE * 60) / song.bpm / 2);
  const total = Math.max(...song.tracks.map((t) => steps(t).length));
  const out = new Float32Array(total * stepLength);
  for (const track of song.tracks) {
    const list = steps(track);
    list.forEach((note, i) => {
      if (note === '.' || note === '-') return;
      let held = 1;
      while (list[i + held] === '-') held++;
      const freq = noteFrequency(note);
      renderTone(out, i * stepLength, held * stepLength, track.wave, freq, freq, track.volume);
    });
  }
  return out;
}

export type Effect = 'jump' | 'ember' | 'stomp' | 'hurt' | 'goal';

const EFFECTS: Record<Effect, readonly (readonly [Wave, number, number, number])[]> = {
  // [wave, from Hz, to Hz, seconds], played in order
  jump: [['square', 260, 620, 0.12]],
  ember: [['pulse', 988, 988, 0.06], ['pulse', 1319, 1319, 0.12]],
  stomp: [['noise', 900, 200, 0.08], ['square', 300, 90, 0.1]],
  hurt: [['square', 330, 80, 0.3]],
  goal: [['pulse', 523, 523, 0.1], ['pulse', 659, 659, 0.1], ['pulse', 784, 784, 0.1], ['pulse', 1047, 1047, 0.35]],
};

export function renderEffect(effect: Effect): Float32Array<ArrayBuffer> {
  const parts = EFFECTS[effect];
  const out = new Float32Array(parts.reduce((sum, p) => sum + Math.round(p[3] * SAMPLE_RATE), 0));
  let at = 0;
  for (const [wave, from, to, seconds] of parts) {
    const length = Math.round(seconds * SAMPLE_RATE);
    renderTone(out, at, length, wave, from, to, 0.2);
    at += length;
  }
  return out;
}
