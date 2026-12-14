# Ember Tail

A fox platformer: three levels, crows that patrol, hawks that dive.

    pnpm install
    pnpm start      # play
    pnpm check      # typecheck, lint, tests, build

Controls: arrows or A/D to move, Space/W/Z to jump (hold for higher), Enter to
continue, P or Esc to pause, M to mute. Stomp birds from above.

Layout: `src/game` (simulation, no DOM), `src/art` (sprites drawn in code),
`src/audio` (synth and songs), `src/render` (canvas drawing), `src/main.ts` (wiring).
