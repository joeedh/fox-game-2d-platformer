import { renderEffect, renderSong, SAMPLE_RATE, type Effect, type Song } from './synth.ts';

export class AudioPlayer {
  private readonly context = new AudioContext();
  private readonly master = this.context.createGain();
  private readonly buffers = new Map<Song | Effect, AudioBuffer>();
  private music: AudioBufferSourceNode | undefined;
  private song: Song | undefined;
  muted = false;

  constructor() {
    this.master.connect(this.context.destination);
  }

  private buffer(key: Song | Effect): AudioBuffer {
    let buffer = this.buffers.get(key);
    if (!buffer) {
      const samples = typeof key === 'string' ? renderEffect(key) : renderSong(key);
      buffer = this.context.createBuffer(1, samples.length, SAMPLE_RATE);
      buffer.copyToChannel(samples, 0);
      this.buffers.set(key, buffer);
    }
    return buffer;
  }

  private source(key: Song | Effect): AudioBufferSourceNode {
    const node = this.context.createBufferSource();
    node.buffer = this.buffer(key);
    node.connect(this.master);
    return node;
  }

  /** Starts a looping song; does nothing if it is already playing. */
  playSong(song: Song): void {
    void this.context.resume();
    if (song === this.song) return;
    this.music?.stop();
    this.song = song;
    this.music = this.source(song);
    this.music.loop = true;
    this.music.start();
  }

  playEffect(effect: Effect): void {
    this.source(effect).start();
  }

  toggleMute(): void {
    this.muted = !this.muted;
    this.master.gain.value = this.muted ? 0 : 1;
  }
}
