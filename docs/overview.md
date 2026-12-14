# Ember Tail

A fox platformer: four levels, crows that patrol, hawks that dive, cormorants underwater.

    pnpm install
    pnpm start      # play
    pnpm start --level=3   # jump straight to a level
    pnpm check      # typecheck, lint, tests, build

Controls: arrows or A/D to move, Space/W/Z to jump (hold for higher), Enter to
continue, P or Esc to pause, M to mute. Stomp birds from above.
In water, tap or hold jump to swim up, let go to sink, and kick up through the surface to hop out.
There is no air limit.

Layout: `src/game` (simulation, no DOM), `src/art` (sprites drawn in code),
`src/audio` (synth and songs), `src/render` (canvas drawing), `src/main.ts` (wiring).

## Water

`~` tiles are water, made from a level's `water` entry. Swimming physics are in
`src/game/player.ts`. The renderer tints submerged tiles and draws embers on top.

See [soundtrack.md](soundtrack.md) for the music and [debugging.md](debugging.md) for tooling.
