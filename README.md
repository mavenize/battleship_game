# Battleship

A browser Battleship game. Place your fleet on the Strategy Panel, then trade shots with the computer, or with a friend on the same device, until one fleet is sunk.

**Play it:** https://mavenize.github.io/battleship_game/

Built with React, TypeScript and Vite. Everything runs in the browser: there is no server, and a reload starts a new game.

## How to play

1. **Choose a mode.** Play the computer, or two players on one device.
2. **Place your fleet.** Six ships go on a 14 × 14 board.
   - Drag a ship from the dock onto the board. Tap a placed ship to rotate it, or press R while dragging. Drag it off the board to send it back to the dock.
   - **Shuffle** places the whole fleet at random. **Trash** clears the board.
   - **Start** unlocks once every ship is on the board.
3. **Fire.** Pick a square on the enemy board. The game reports **HIT**, **MISS** or **SUNK**, and the turn passes, even after a hit. The computer fires back after a short pause, and after a hit it works along the ship until it sinks.
4. **Win** by sinking every enemy ship. **Play again** starts a new game in the same mode.

In two-player mode a **Pass the device** screen hides both boards between turns, so neither player sees the other's fleet.

### Keyboard

Everything works without a mouse:

- **Placing:** press Enter on a ship in the dock to pick it up. Move it with the arrow keys, press R to rotate it, Enter to drop it and Escape to cancel. On a placed ship, Enter picks it up again, R rotates it and Delete returns it to the dock.
- **Firing:** use the arrow keys to move around the enemy board and Enter to fire.

Shot results and turns are announced to screen readers.

## Development

Requires Node 20 or later.

```sh
npm install
npm run dev
```

| Script              | What it does                                  |
| ------------------- | --------------------------------------------- |
| `npm run dev`       | Dev server at http://localhost:5173           |
| `npm run build`     | Type-checks, then builds to `dist/`           |
| `npm run preview`   | Serves the production build locally           |
| `npm run typecheck` | TypeScript only, no output files              |
| `npm run lint`      | ESLint, failing on any warning                |
| `npm run format`    | Prettier rewrites every file                  |
| `npm test`          | Vitest unit tests, run once                   |
| `npm run check`     | Lint, format check, tests and build in one go |

### Project layout

```
src/
  lib/         game logic as pure functions, with Vitest tests:
               ship, gameboard, player, computer, placement, game (the reducer)
  hooks/       useGame (reducer + computer turn timer), useShipDrag
  components/  Board, ShipSprite, ShipDock, ShotBanner, IconButton, PanelTitle
  sections/    ModeSelect, StrategyPanel, BattleScreen, PassDeviceScreen, GameOverDialog
  data/        board size, fleet and every piece of UI text
  types/       shared game types
  styles/      design tokens, fonts and base styles
docs/diagrams/ module map and data flow (Excalidraw sources and SVG exports)
```

`plan.md` has the full plan, decisions and architecture.

## Deploying

The site is a static build served from GitHub Pages at `/battleship_game/`. `vite.config.ts` uses relative asset paths (`base: "./"`), so the same build works from any sub-path.

`dist/` is git-ignored and never committed to `main`. Each deploy publishes it as a fresh single commit on the `gh-pages` branch:

```sh
npm run build
touch dist/.nojekyll
git -C dist init -q -b gh-pages
git -C dist add -A
git -C dist commit -q -m "chore: deploy"
git -C dist push -f "$(git remote get-url origin)" gh-pages
rm -rf dist/.git
```

GitHub Pages serves the `gh-pages` branch from its root (Settings → Pages).

## Credits

- Title typeface: [Stardos Stencil](https://fonts.google.com/specimen/Stardos+Stencil) by Vernon Adams, SIL Open Font License 1.1 (`src/assets/fonts/StardosStencil-OFL.txt`).
- Screen design and ship artwork from the client's design files.
