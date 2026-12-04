# Battleship: project plan

## Overview

A single-page Battleship game in the browser. One player places a fleet on a grid and then trades shots with a computer opponent until one fleet is sunk. The UI follows `design_files/battleship_screen.png`. `project_brief.md` describes the game logic (Ship, Gameboard and Player, unit-tested before any UI) and some extra credit. The brief says it is advisory, so the design wins wherever the two differ.

The design shows one screen, the **Strategy Panel**, where ships are placed:

- a dark, textured background with a faint green grid behind everything
- the title `STRATEGY PANEL` in a green stencil typeface
- a **14 × 14** placement board with a bright green border (15 grid lines, about 64 px per cell at 1886 px wide)
- a **ship dock** on the left with six top-down ship sprites in two columns
- two square icon buttons on the right: **shuffle** (random placement) and **trash** (clear the board)

No other screens are drawn: no battle view, no hit or miss markers, no game-over screen and no mode select. See [Open questions](#open-questions).

## Decisions

### Stack

**Vite + React + TypeScript.** None of the backend triggers in `CLAUDE.md` apply. The game runs on one device, the computer opponent runs in the browser, and nothing is stored on a server: no accounts, saved games, leaderboards or online multiplayer. The build is a static `dist/` that deploys to GitHub Pages.

**Tooling versions (T-01).** The current `create-vite` React template ships oxlint and TypeScript 7. `CLAUDE.md` requires ESLint, and `typescript-eslint` supports TypeScript only up to 6.0, so oxlint is replaced by the standard ESLint flat config (`@eslint/js`, `typescript-eslint`, `react-hooks`, `react-refresh`) and TypeScript is pinned to `~6.0`. Move to TypeScript 7 once `typescript-eslint` supports it.

### Game logic

- **Pure data and functions instead of mutating classes.** The brief suggests a `Ship` or `Gameboard` class whose `hit()` mutates the object. React state must not be mutated, so `src/lib/` uses factories that return readonly plain data, plus pure functions that return new values. The public interface the brief asks for stays the same:
  - `ship.ts`: `createShip`, `hitShip`, `isSunk`
  - `gameboard.ts`: `createBoard`, `canPlace`, `placeShip`, `removeShip`, `receiveAttack`, `allSunk`
  - `player.ts`: `createPlayer("human" | "computer")`, each with its own board
- **The game loop lives in a reducer.** `src/lib/game.ts` holds `gameReducer`, which tracks the phase, whose turn it is and the winner. The brief places turn tracking and the end-of-game check in the "game module", and this reducer is that module. `src/hooks/useGame.ts` wraps it in `useReducer` and runs the computer's turn on a short timer.
- **Unit tests with Vitest.** The brief asks for tests of the public interface of Ship, Gameboard and Player, with no UI. Vitest is installed in T-01 with the rest of the tooling. `npm test` runs it, and `npm run check` runs lint, format check, tests and build, so every task has to keep the tests green. Agreed with the user and recorded in `CLAUDE.md`.

### Game flow (agreed with the user)

1. **Strategy Panel.** The player places all six ships by dragging, rotating or shuffling. A third icon button, **Start**, sits under shuffle and trash. It is disabled until every ship is on the board, so the last placement can still be adjusted.
2. **Battle view.** It uses the same layout as the Strategy Panel. The **enemy board** is large in the centre and is where the player picks a square. The player's **own board** is shown smaller in the left column, where the dock was, with the computer's hits and misses marked on it.
3. **One shot per turn.** The player picks a square, and the game reports **HIT**, **MISS** or **SUNK** in a `ShotBanner`, which is also announced to screen readers. The turn then passes, even after a hit. The computer fires after a short pause, its result is reported the same way, and the turn comes back to the player.
4. **Game over** when every ship in one fleet is sunk, with a way to play again.

### Scope

| Feature                                                     | Source           | Priority |
| ----------------------------------------------------------- | ---------------- | -------- |
| Ship, Gameboard and Player logic with unit tests            | Brief            | Must     |
| Strategy Panel layout, as drawn                             | Design           | Must     |
| Random placement (shuffle) and clear board (trash)          | Design and brief | Must     |
| Battle against the computer, which makes random legal shots | Brief            | Must     |
| Game over when one fleet is sunk, with a way to play again  | Brief            | Must     |
| Drag-and-drop placement from the dock                       | Design (implied) | Must     |
| Computer tries neighbouring cells after a hit               | Extra credit     | Should   |
| Two players on one device, with a pass-device screen        | Extra credit     | Could    |

Drag and drop is a Must because the design shows a dock of ships beside an empty board. Shuffle on its own would not explain the dock. Drag uses **Pointer Events** rather than the HTML5 drag-and-drop API, because the HTML5 API does not fire on touch screens and the layout has to work at ≤767 px.

### Board and fleet (as drawn)

- **Board:** 14 × 14. The size is a single constant in `src/data/board.ts`, so a change to 10 × 10 is a one-line edit.
- **Fleet:** six ships. Lengths are measured from the dock against the board's cell size. Working names are ours, because the design has no labels:

  | Dock position | Working name | Length (cells) |
  | ------------- | ------------ | -------------- |
  | Top left      | Patrol boat  | 3              |
  | Top right     | Submarine    | 4              |
  | Middle left   | Frigate      | 4              |
  | Middle right  | Destroyer    | 5              |
  | Bottom left   | Cruiser      | 6              |
  | Bottom right  | Carrier      | 5              |

  The carrier is drawn about 1.6 cells wide. It takes one column of cells, and the sprite may overhang (see Open questions).

### Screens not in the design

The battle view, hit, miss and sunk markers, the game-over dialog and the 2-player screens are built in the Strategy Panel's visual language: green neon on near-black, the stencil title and the square icon buttons. Their copy is ours. It lives in `src/data/copy.ts` and is listed in Open questions for the client to confirm.

### Assets and sources

| Asset                       | Source                                                                                                                                                                                                                        |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Ship sprites (6)            | Cut out of `battleship_screen.png` as transparent PNGs, unless the client sends originals                                                                                                                                     |
| Shuffle and trash icons     | Redrawn as inline SVG, coloured from `tokens.css`                                                                                                                                                                             |
| Title typeface              | **Stardos Stencil Bold** (Vernon Adams, SIL Open Font License 1.1), self-hosted as woff2 from the Fontsource package, with its licence in `src/assets/fonts/StardosStencil-OFL.txt`. Used until the client names the original |
| Background texture and glow | CSS gradients and a grid built from tokens, with the texture cut from the design if CSS cannot match it                                                                                                                       |

No third-party embeds, analytics or network calls.

### Deploy (agreed with the user, T-25)

`dist/` stays out of `main`. Each deploy pushes the build as a single fresh commit to the `gh-pages` branch, which GitHub Pages serves from its root. This replaces the `git add dist -f` and `git subtree push` steps in `CLAUDE.md`. The commands are in the README.

### Accessibility

- Board cells are `<button>`s with labels such as `Row 3, column 7, miss`.
- Shuffle is the keyboard alternative to dragging. Placed ships can also be rotated from the keyboard.
- Turn changes and shot results are announced through an `aria-live` region.

## Architecture

Approved by the user. The sources are `docs/diagrams/*.excalidraw`. A deploy diagram is not needed, because the build is a static `dist/` on GitHub Pages.

![Module map](docs/diagrams/module-map.svg)

![Data flow](docs/diagrams/data-flow.svg)

### Folder tree

```
index.html
src/
  main.tsx                 mounts <App />, imports styles/*.css
  App.tsx                  calls useGame(), renders the screen for state.phase
  App.module.css
  types/
    game.ts                Coord, Orientation, ShipId, Ship, PlacedShip, Board,
                           ShotResult, Phase, Mode, PlayerId, GameState, GameAction
  data/
    board.ts               BOARD_SIZE = 14
    fleet.ts               FLEET: id, name, length, sprite for the six ships
    copy.ts                "STRATEGY PANEL" and every other UI string and aria-label
  lib/                     pure, no React, each file has a *.test.ts beside it
    ship.ts                createShip, hitShip, isSunk
    gameboard.ts           createBoard, canPlace, placeShip, removeShip, receiveAttack, allSunk
    player.ts              createPlayer
    random.ts              createRng(seed)
    placement.ts           randomFleet
    computer.ts            chooseShot (random, then hunting next to hits)
    game.ts                initialState, gameReducer
  hooks/
    useGame.ts             useReducer(gameReducer) + the computer-turn timer
    useShipDrag.ts         pointer drag, hover cell, rotation (local state)
  components/              each .tsx has a .module.css beside it
    Board.tsx              grid of cell buttons, mode: place | own | target
    ShipSprite.tsx         a ship image to board scale, h or v
    ShipDock.tsx           unplaced ships, two columns
    ShotBanner.tsx         HIT / MISS / SUNK and whose turn, aria-live
    IconButton.tsx         square glowing icon button
    PanelTitle.tsx         stencil h1
  sections/                each .tsx has a .module.css beside it
    StrategyPanel.tsx      phase placement (the designed screen)
    BattleScreen.tsx       phase battle
    GameOverDialog.tsx     phase over, shown over BattleScreen
    ModeSelect.tsx         phase mode (Could, 2-player)
    PassDeviceScreen.tsx   phase handoff (Could, 2-player)
  styles/
    tokens.css  fonts.css  base.css
  assets/
    ships/*.png  icons/*.svg  fonts/*.woff2  background
docs/diagrams/             module-map and data-flow (.excalidraw + .svg)
```

### Component tree

```
App                              useGame() → { state, dispatch }
├─ ModeSelect                    phase "mode" (Could)
├─ StrategyPanel                 phase "placement", useShipDrag()
│  ├─ PanelTitle
│  ├─ ShipDock → ShipSprite × unplaced ships
│  ├─ Board mode="place" → ShipSprite × placed ships
│  └─ IconButton × 3             shuffle · trash · start
├─ BattleScreen                  phase "battle" and "over"
│  ├─ PanelTitle
│  ├─ Board mode="own"           small, left column
│  ├─ Board mode="target"        large, centre
│  └─ ShotBanner
├─ GameOverDialog                phase "over", over BattleScreen → PanelTitle, IconButton
└─ PassDeviceScreen              phase "handoff" (Could) → PanelTitle, IconButton
```

### Where state lives

- **Game state:** one `GameState` object, held by `useGame()` in `App`. It holds the mode, phase, turn, both players' boards, `lastShot` and the winner. The computer keeps no memory of its own: `chooseShot` reads its hunt targets from the hits on ships the board has not yet reported sunk (T-21). Screens get the slices they need as props, plus `dispatch` or named callbacks. The tree is only three levels deep, so there is no context.
- **Every change is an action** handled by `gameReducer` in `src/lib/game.ts`. The reducer is pure and unit-tested. Randomness (shuffle, the computer's fleet, computer shots) arrives as `action.seed`, which `createRng` turns into a deterministic generator. Event handlers and the timer create the seed. This keeps the reducer pure under React StrictMode, which calls reducers twice, and lets tests replay any game.
- **The computer's turn:** an effect in `useGame` watches `turn`. When it is the computer's turn, it waits about 700 ms, so the player can read the banner, then dispatches `computerFire`. The cleanup clears the timeout.
- **Drag state stays local:** `useShipDrag` (pointer position, hover cell, orientation) lives in `StrategyPanel`, and only a valid drop dispatches `placeShip`. In-progress drags never touch the reducer.
- **Nothing is persisted.** There is no server and no `localStorage`, so a reload starts a new game.

### Styling notes

- `tokens.css` holds the neon green, glow, panel and background colours, the cell size and the breakpoints' spacing.
- Icons are SVG files used as CSS `mask-image`, coloured with `background-color: var(--color-neon)`. That keeps every colour in tokens and needs no SVG component.
- The board's cell size is a CSS custom property, so `ShipSprite` lengths and the small "own" board scale from one value.
- **Strategy Panel layout.** Everything is measured in board cells from the design at 1886 × 1280: dock 3.7 cells, gap 2.7, board 14, gap 1, buttons 3.3. `--cell-size` is the largest value up to 64 px that fits both the width and the height, so the designed screen fits a desktop viewport without scrolling. At 768–1023 px the title sits on top, the dock becomes one row of six smaller ships, and the buttons stand in a column beside the board. At 767 px and below the order is title, dock row, a row of buttons, then the board at full width (24 px cells at 360 px). The trash button stays enabled on an empty board, as drawn.
- The page background in `base.css` is the dark diagonal-stripe texture with a lighter centre. The faint green grid that continues past the board's edge (about four cells, fading out) is drawn by `Board` as a halo in its own coordinate space, so it always lines up with the cells at every width.

## Tasks

Every task also carries the implicit Definition of Done from `CLAUDE.md`: `npm run check` (lint, format check, Vitest, type-check and build) passes with no errors or warnings, and the task's files are formatted. Each task is on the board in `.todo4vcode/shared-tasks.json`, with its DoD items as subtasks.

### Phase 0: Setup

| ID   | Task                                                                                                                                                                                                                                                                                                                    | Priority | Definition of Done                                                                                                                                                                                                                                                                                                                       |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T-01 | **Project setup**. Vite + React + TypeScript with strict TS, ESLint, Prettier and Vitest, as set out in `CLAUDE.md`.<br>Files: `package.json`, `package-lock.json`, `index.html`, `vite.config.ts`, `tsconfig*.json`, `eslint.config.js`, `.prettierrc`, `.prettierignore`, `.gitignore`, `src/main.tsx`, `src/App.tsx` | Must     | • npm run dev serves an empty page with no console errors<br>• npm run typecheck, npm run lint and npm run format:check pass<br>• npm test runs Vitest, and npm run check runs lint, format check, tests and build<br>• node_modules, build output and .env files are git-ignored<br>• npm run build compiles with no errors or warnings |
| T-02 | **Plan and architecture diagrams**. This file and the Excalidraw diagrams.<br>Files: `plan.md`, `CLAUDE.md`, `docs/diagrams/*`, `.mcp.json`, `.gitignore`                                                                                                                                                               | Must     | • Overview, Decisions (stack named) and Open questions written<br>• module-map and data-flow drawn, rendered and exported to SVG<br>• User has approved the diagrams<br>• Architecture, Tasks and Verification written from the approved diagrams<br>• Every task in plan.md is on the board                                             |

### Phase 1: Foundation

| ID   | Task                                                                                                                                                                                                                                                                        | Priority | Definition of Done                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ---- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T-03 | **Types and data**. Shared game types and every content constant the app reads.<br>Files: `src/types/game.ts`, `src/data/board.ts`, `src/data/fleet.ts`, `src/data/copy.ts`                                                                                                 | Must     | • src/types/game.ts exports Coord, Orientation, ShipId, Ship, PlacedShip, Board, ShotResult, Phase, Mode, PlayerId, GameState and GameAction, as string-literal unions with no enums<br>• src/data/board.ts exports BOARD_SIZE = 14<br>• src/data/fleet.ts exports FLEET with the six ships and lengths from plan.md<br>• src/data/copy.ts holds STRATEGY PANEL verbatim plus every other UI string and aria-label                                                                                   |
| T-04 | **Ship**. The brief's Ship factory as pure functions, unit-tested.<br>Files: `src/lib/ship.ts`, `src/lib/ship.test.ts`                                                                                                                                                      | Must     | • createShip(id, length) returns a ship with 0 hits<br>• hitShip returns a new ship with one more hit and leaves the original unchanged<br>• isSunk is true only once hits reach the ship's length<br>• Vitest covers createShip, hitShip and isSunk                                                                                                                                                                                                                                                 |
| T-05 | **Gameboard**. The brief's Gameboard as pure functions: placement, attacks, missed shots and the all-sunk check.<br>Files: `src/lib/gameboard.ts`, `src/lib/gameboard.test.ts`                                                                                              | Must     | • canPlace rejects off-board and overlapping placements in both orientations<br>• placeShip and removeShip return new boards and leave the input unchanged<br>• receiveAttack returns hit, miss or sunk, hits the right ship, records misses, and refuses a repeat shot<br>• allSunk is true only when every ship on the board is sunk<br>• Vitest covers every function above                                                                                                                       |
| T-06 | **Player**. The brief's Player factory: human or computer, each with its own board.<br>Files: `src/lib/player.ts`, `src/lib/player.test.ts`                                                                                                                                 | Must     | • createPlayer(kind) returns a human or computer player with its own empty board<br>• Vitest covers both kinds and shows two players never share a board                                                                                                                                                                                                                                                                                                                                             |
| T-07 | **Seeded random and random placement**. A seeded RNG so reducers stay pure, and randomFleet for the shuffle button and the computer's fleet.<br>Files: `src/lib/random.ts`, `src/lib/random.test.ts`, `src/lib/placement.ts`, `src/lib/placement.test.ts`                   | Must     | • createRng(seed) returns the same sequence for the same seed<br>• randomFleet places all six ships legally on a 14 x 14 board, tested across 1000 seeds                                                                                                                                                                                                                                                                                                                                             |
| T-08 | **Computer player**. chooseShot: random legal shots for the computer.<br>Files: `src/lib/computer.ts`, `src/lib/computer.test.ts`                                                                                                                                           | Must     | • chooseShot only returns cells that have not been shot<br>• A test fires chooseShot until the board is full and finds no repeats                                                                                                                                                                                                                                                                                                                                                                    |
| T-09 | **Game reducer**. gameReducer: phases, turns, shot results and the winner for a game against the computer.<br>Files: `src/lib/game.ts`, `src/lib/game.test.ts`                                                                                                              | Must     | • initialState plus the actions placeShip, removeShip, shuffle, clear, start, fire, computerFire and restart<br>• start is refused until all six ships are placed, and places the computer's fleet from the action's seed<br>• fire sets lastShot, ignores repeat and out-of-turn shots, and passes the turn even after a hit<br>• phase becomes over with the right winner once a fleet is sunk<br>• The reducer is pure: no Math.random or Date inside, and randomness comes only from action.seed |
| T-10 | **Styles: tokens, fonts, base**. Design tokens, the self-hosted stencil font and the page background, taken from the design.<br>Files: `src/styles/tokens.css`, `src/styles/fonts.css`, `src/styles/base.css`, `src/assets/fonts/`, `src/assets/background`, `src/main.tsx` | Must     | • Every colour is a token in tokens.css, sampled from battleship_screen.png<br>• The stencil title font is self-hosted, and its name and licence are recorded in plan.md<br>• The page background (dark texture with a faint green grid) matches the design at 1024 px and wider                                                                                                                                                                                                                     |
| T-11 | **Ship sprites**. The six ship images cut from the design and linked to the fleet data.<br>Files: `src/assets/ships/`, `src/data/fleet.ts`                                                                                                                                  | Must     | • Six transparent PNGs cut from the design and trimmed to the hull<br>• fleet.ts links each ship to its sprite                                                                                                                                                                                                                                                                                                                                                                                       |
| T-12 | **App shell and useGame**. useGame wraps gameReducer and runs the computer's turn. App switches screens on phase.<br>Files: `src/hooks/useGame.ts`, `src/App.tsx`, `src/App.module.css`, `src/main.tsx`                                                                     | Must     | • useGame returns { state, dispatch } from useReducer(gameReducer)<br>• On the computer's turn a timeout dispatches computerFire with a fresh seed, and the timeout is cleared on unmount<br>• App renders a placeholder for each phase, with no console errors in dev                                                                                                                                                                                                                               |

### Phase 2: Features

| ID   | Task                                                                                                                                                                                                                                                       | Priority | Definition of Done                                                                                                                                                                                                                                                                                                                              |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| T-13 | **PanelTitle and IconButton**. The two shared UI pieces every screen uses.<br>Files: `src/components/PanelTitle.tsx`, `src/components/PanelTitle.module.css`, `src/components/IconButton.tsx`, `src/components/IconButton.module.css`, `src/assets/icons/` | Must     | • PanelTitle renders an h1 in the stencil font with the green glow<br>• IconButton is a button with an aria-label, a visible focus ring and a disabled state<br>• Icons are SVG masks coloured from tokens, and shuffle and trash match the design                                                                                              |
| T-14 | **Board**. The grid component in place, own and target modes.<br>Files: `src/components/Board.tsx`, `src/components/Board.module.css`                                                                                                                      | Must     | • Renders BOARD_SIZE x BOARD_SIZE cell buttons in a CSS grid with the design's border and glow<br>• In place and own modes ships are shown. In target mode they stay hidden until sunk<br>• Hit, miss and sunk markers, and each cell has an aria-label such as Row 3, column 7, miss<br>• Target mode calls onFire only for cells not yet shot |
| T-15 | **ShipSprite and ShipDock**. Ship images drawn to board scale, and the dock of unplaced ships.<br>Files: `src/components/ShipSprite.tsx`, `src/components/ShipSprite.module.css`, `src/components/ShipDock.tsx`, `src/components/ShipDock.module.css`      | Must     | • ShipSprite draws a ship to scale with the board's cell size, horizontal or vertical<br>• ShipDock shows unplaced ships in the design's two-column layout                                                                                                                                                                                      |
| T-16 | **Strategy Panel**. The designed screen: title, dock, board and the shuffle, trash and start buttons.<br>Files: `src/sections/StrategyPanel.tsx`, `src/sections/StrategyPanel.module.css`, `src/App.tsx`                                                   | Must     | • At 1024 px and wider the layout matches the design: dock left, board centre, buttons right, title above<br>• Shuffle fills the board randomly and trash clears it<br>• Start stays disabled until all six ships are placed, then opens the battle view<br>• Layout adapts at 768-1023 and at 767 and below, as set out in plan.md             |
| T-17 | **Drag-and-drop placement**. Drag ships from the dock to the board with Pointer Events, and rotate them.<br>Files: `src/hooks/useShipDrag.ts`, `src/sections/StrategyPanel.tsx`, `src/components/ShipDock.tsx`, `src/components/Board.tsx`                 | Must     | • Ships drag from the dock to the board with both mouse and touch<br>• A preview shows whether the drop is valid, and an invalid drop snaps back to the dock<br>• Placed ships can be dragged again, rotated by click, tap or the R key, and dragged back to the dock<br>• A keyboard user can place a ship without dragging                    |
| T-18 | **ShotBanner**. Reports each shot's result and whose turn it is.<br>Files: `src/components/ShotBanner.tsx`, `src/components/ShotBanner.module.css`                                                                                                         | Must     | • Shows HIT, MISS or SUNK (with the ship's name) for lastShot, and whose turn it is<br>• An aria-live polite region announces each result                                                                                                                                                                                                       |
| T-19 | **Battle screen**. Enemy board large in the centre, own board small on the left, one shot per turn.<br>Files: `src/sections/BattleScreen.tsx`, `src/sections/BattleScreen.module.css`, `src/App.tsx`                                                       | Must     | • The enemy board is large in the centre, and the player's own board is small in the left column showing the computer's shots<br>• The player fires by clicking a cell. The enemy board is locked during the computer's turn, and the computer fires after a short pause<br>• A full game against the computer can be played to the end         |
| T-20 | **Game over dialog**. Announces the winner and restarts the game.<br>Files: `src/sections/GameOverDialog.tsx`, `src/sections/GameOverDialog.module.css`, `src/App.tsx`                                                                                     | Must     | • When the phase is over, a dialog over the battle view names the winner and takes focus<br>• Play again returns to the Strategy Panel with empty boards                                                                                                                                                                                        |
| T-21 | **Computer hunts after a hit**. Extra credit: after a hit, the computer tries neighbouring cells.<br>Files: `src/lib/computer.ts`, `src/lib/computer.test.ts`, `src/lib/game.ts`, `src/lib/game.test.ts`                                                   | Should   | • After a hit the computer tries neighbouring cells until that ship sinks, then goes back to random shots<br>• Vitest covers the hunt queue and shows it never repeats a shot                                                                                                                                                                   |
| T-22 | **Two-player mode: mode select and turns**. Extra credit: choose vs computer or two players on one device.<br>Files: `src/sections/ModeSelect.tsx`, `src/sections/ModeSelect.module.css`, `src/lib/game.ts`, `src/lib/game.test.ts`, `src/App.tsx`         | Could    | • ModeSelect offers vs computer or 2 players, and in 2-player mode both players place a fleet<br>• The reducer adds a handoff phase between turns, covered by Vitest                                                                                                                                                                            |
| T-23 | **Pass-device screen**. Extra credit: hides both boards between turns in 2-player mode.<br>Files: `src/sections/PassDeviceScreen.tsx`, `src/sections/PassDeviceScreen.module.css`, `src/App.tsx`                                                           | Could    | • Covers both boards between turns and names the next player<br>• Continue dispatches handoffDone, and no board content is visible during the handoff                                                                                                                                                                                           |

### Phase 3: Finish

| ID   | Task                                                                                                                                                                                | Priority | Definition of Done                                                                                                                                                                                                                                           |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| T-24 | **Responsive and accessibility pass**. Check the whole game at every breakpoint, with the keyboard, and with reduced motion.<br>Files: `src/**/*.module.css`, `src/styles/base.css` | Should   | • Checked at 360, 768, 1024 and 1440 px wide, with no horizontal scroll and board cells at least 24 px<br>• A whole game can be played by keyboard, with visible focus and WCAG AA contrast<br>• prefers-reduced-motion turns off glow and banner animations |
| T-25 | **Deploy to GitHub Pages**. Publish the static build and document the project.<br>Files: `README.md`                                                                                | Should   | • The built site works from the /battleship_game/ sub-path, checked locally first<br>• The gh-pages branch is deployed, and the README has the live link, the scripts and how to play                                                                        |

## Open questions

Until the client answers, we build as drawn, or with the default given here.

1. **Board size.** The design shows 14 × 14, but classic Battleship uses 10 × 10. _Default: 14 × 14._
2. **Fleet.** Are the six ships and the lengths in the table above right? What are their names? Does the carrier take one column or two? _Default: the table above, carrier one column wide._
3. **Start button art.** The user has agreed to a Start button (see Game flow), but the design has no icon for it. _Default: a play or crosshair icon in the same square, glowing style._
4. **Rotating ships.** The design has no rotate control. _Default: tap or click a placed ship, or press `R` while dragging._
5. **Touching ships.** May ships sit next to each other? _Default: yes, they only must not overlap._
6. **Missing screens.** The battle view's layout and flow are agreed (see Game flow), but nothing is drawn for it. The same goes for the hit, miss and sunk markers, game over, and (for 2-player) mode select and pass-device. _Default: built in the Strategy Panel's style, as set out in Decisions._
7. **Copy.** Only `STRATEGY PANEL` is in the design. Every other piece of text needs the client's approval.
8. **Original assets.** Can the client send the ship sprites, icons, background and the name of the title typeface? _Default: cut from the PNG and matched, as set out in Assets and sources._
9. **Small screens.** On a 360 px phone a 14 × 14 board gives cells of about 24 px. _Default: dock above the board, buttons in a row, board at full width._

## Verification

### Per task

1. `npm run format`, then `npm run check`. Lint, the format check, Vitest, the type-check and the build must all pass with no warnings.
2. **`lib/` tasks (T-04 to T-09, T-21):** every DoD item has at least one Vitest test that exercises it through the public interface only. `npm test` shows the new tests passing.
3. **UI tasks (T-12 to T-20, T-22, T-23):** run `npm run dev` and check the screen at 360, 768, 1024 and 1440 px wide, with no console errors or warnings. The Strategy Panel (T-16) is compared side by side with `design_files/battleship_screen.png` at 1886 px wide.
4. Each DoD item is ticked on the board only after it was actually checked. Items that need a human in a browser (look, feel, touch drag) are reported to the user to check before the task moves from `Testing` to `Done`.

### Whole project

1. `npm run check` passes on a clean clone after `npm ci`.
2. Play a full game against the computer to a win and to a loss at 1440 px. Ships placed by drag, by shuffle and by keyboard all work, and no square can be shot twice.
3. Play the placement and the first turns on a phone-sized viewport with touch emulation, and on a real phone if one is available.
4. Play a full game with the keyboard only, with a screen reader announcing each shot result.
5. `npm run build`, then serve `dist/` from a folder named `battleship_game` and open `/battleship_game/`. All fonts, sprites and icons load.
6. Every open question is either answered by the client or listed in the README as a known gap.
