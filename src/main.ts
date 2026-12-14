import { AudioPlayer } from './audio/player.ts';
import { LEVEL_SONG, TITLE_SONG, WATER_SONG, WIN_SONG } from './audio/songs.ts';
import type { Input } from './game/player.ts';
import { confirm, createSession, stepSession } from './game/session.ts';
import { createSprites, drawBackdrop, drawText, drawWorld, VIEW_H, VIEW_W } from './render/renderer.ts';

const STEP = 1 / 60;

const view = document.querySelector('canvas')!;
view.width = VIEW_W;
view.height = VIEW_H;
const ctx = view.getContext('2d')!;
ctx.imageSmoothingEnabled = false;

const sprites = createSprites();
const audio = new AudioPlayer();
// `nw . --level=3` jumps straight into a level.
const { nw } = globalThis as { nw?: { App: { argv: string[] } } };
const levelArg = nw?.App.argv.find((arg) => arg.startsWith('--level='));
const session = createSession(levelArg ? Number(levelArg.split('=')[1]) : undefined);
const held = new Set<string>();
let paused = false;

const input = (): Input => ({
  left: held.has('ArrowLeft') || held.has('KeyA'),
  right: held.has('ArrowRight') || held.has('KeyD'),
  jump: held.has('Space') || held.has('ArrowUp') || held.has('KeyW') || held.has('KeyZ'),
});

window.addEventListener('keydown', (event) => {
  event.preventDefault();
  held.add(event.code);
  if (event.repeat) return;
  if (event.code === 'Enter') confirm(session);
  if (event.code === 'KeyM') audio.toggleMute();
  if (event.code === 'KeyP' || event.code === 'Escape') paused = !paused && session.screen === 'playing';
});
window.addEventListener('keyup', (event) => held.delete(event.code));
window.addEventListener('blur', () => {
  held.clear();
  paused = session.screen === 'playing';
});

function draw(time: number): void {
  const { screen, world } = session;
  const cx = VIEW_W / 2;
  if (screen === 'title') {
    drawBackdrop(ctx, sprites, Math.floor(time * 30));
    ctx.drawImage(sprites.fox.idle[0], cx - 48, 120, 96, 96);
    drawText(ctx, 'EMBER TAIL', cx, 55, 36, '#ffd34a');
    drawText(ctx, 'Light the lanterns. Mind the birds.', cx, 88);
    drawText(ctx, 'Press ENTER', cx, 230, 14);
    drawText(ctx, 'Arrows/AD move · Space jump · P pause · M mute', cx, 254, 9);
    return;
  }
  drawWorld(ctx, sprites, world, time);
  const banner = (title: string, hint: string) => {
    ctx.fillStyle = 'rgba(26, 12, 20, 0.6)';
    ctx.fillRect(0, 90, VIEW_W, 90);
    drawText(ctx, title, cx, 120, 24, '#ffd34a');
    drawText(ctx, hint, cx, 155, 12);
  };
  if (screen === 'cleared') banner('Lantern lit!', 'ENTER for the next level');
  else if (screen === 'gameover') banner('The birds win this time', 'ENTER to retry');
  else if (screen === 'finished') banner('The forest is bright again', 'ENTER for the title screen');
  else if (paused) banner('Paused', 'P to resume');
}

let previous = performance.now();
let pending = 0;
function frame(now: number): void {
  pending += Math.min(0.1, (now - previous) / 1000);
  previous = now;
  while (pending >= STEP) {
    pending -= STEP;
    if (paused) continue;
    for (const event of stepSession(session, input(), STEP)) {
      if (event !== 'dead') audio.playEffect(event);
    }
  }
  const swimming = session.world.level.tiles.some((row) => row.includes('~'));
  const levelSong = swimming ? WATER_SONG : LEVEL_SONG;
  audio.playSong(session.screen === 'title' ? TITLE_SONG : session.screen === 'finished' ? WIN_SONG : levelSong);
  draw(now / 1000);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
