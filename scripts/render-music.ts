// Renders each song to art-preview/*.wav so it can be heard outside the game.
import { mkdirSync, writeFileSync } from 'node:fs';
import { LEVEL_SONG, TITLE_SONG, WATER_SONG, WIN_SONG } from '../src/audio/songs.ts';
import { renderSong, SAMPLE_RATE } from '../src/audio/synth.ts';

function wav(samples: Float32Array): Buffer {
  const out = Buffer.alloc(44 + samples.length * 2);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + samples.length * 2, 4);
  out.write('WAVEfmt ', 8);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(1, 22);
  out.writeUInt32LE(SAMPLE_RATE, 24);
  out.writeUInt32LE(SAMPLE_RATE * 2, 28);
  out.writeUInt16LE(2, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(samples.length * 2, 40);
  samples.forEach((s, i) => out.writeInt16LE(Math.round(Math.max(-1, Math.min(1, s)) * 32767), 44 + i * 2));
  return out;
}

mkdirSync('art-preview', { recursive: true });
for (const [name, song] of Object.entries({ title: TITLE_SONG, level: LEVEL_SONG, water: WATER_SONG, win: WIN_SONG })) {
  const samples = renderSong(song);
  const peak = samples.reduce((max, s) => Math.max(max, Math.abs(s)), 0);
  writeFileSync(`art-preview/${name}.wav`, wav(samples));
  console.log(`${name}: ${(samples.length / SAMPLE_RATE).toFixed(1)}s, peak ${peak.toFixed(2)}`);
}
