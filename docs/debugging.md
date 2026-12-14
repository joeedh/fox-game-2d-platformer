# Debugging guide

## Driving the running game over CDP

    pnpm start:debug        # builds, then serves CDP on port 47813 (not the default 9222)
    curl http://127.0.0.1:47813/json/list

- Pick the target whose URL contains `index.html`; the first one listed early in
  startup is NW.js's background page.
- Useful methods: `Page.captureScreenshot`, `Runtime.evaluate`, `Runtime.exceptionThrown`.
- Send input with `Runtime.evaluate`:
  `window.dispatchEvent(new KeyboardEvent('keydown', { code: 'ArrowRight' }))`.
- Pass `--user-data-dir=<temp dir>` for a clean profile.
- The window pauses on blur, so clicking elsewhere during a run shows "Paused" (press P).

## NW.js flavor

CDP and DevTools need the **SDK** build (`nw@0.121.0-sdk`). The normal build ignores
`--remote-debugging-port` and opens no port. When switching flavors, `pnpm remove nw`
first: pnpm treats `0.121.0-sdk` as already satisfied by `0.121.0`.

## Toolchain traps

- pnpm blocks install scripts; `pnpm-workspace.yaml` allows `esbuild` and `nw`.
- TypeScript is held at 6.x because `typescript-eslint` 8 does not support 7.
- `scripts/*.ts` run directly in Node, which only strips types: no parameter
  properties or enums, and relative imports need the `.ts` extension.

## Art, audio and levels

- `pnpm art` writes sprite sheets and whole-level overviews to `art-preview/`.
- `pnpm music` writes each song there as a WAV.
- `tests/levels.test.ts` searches the real physics for the goal and every ember.
  "stuck around column N" means a gap or wall near column N is too big. It ignores birds.

## Running and stopping instances

- `pnpm start --level=3` skips the title screen and opens that level.
- Reload a running game after `pnpm build` with the CDP method `Page.reload`.
- `node_modules/.bin/nw` is a launcher script. Killing its PID can leave NW.js running;
  quit with `nw.App.quit()` over CDP, or check `ps` for processes under `node_modules`.
