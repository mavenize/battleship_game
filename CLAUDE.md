# Battleship

A browser Battleship game for the client in `project_brief.md`. One player places a fleet on the Strategy Panel board, then trades shots with a computer opponent until one fleet is sunk. A two-player pass-the-device mode is optional. There is no API or data source: all game state lives in the browser. The UI is in English. It is a React + TypeScript app built with Vite + React. `project_brief.md` holds the client brief.

`design_files` is the source of truth for look, copy and behaviour. Where it disagrees with this project's setup or `plan.md`, this project's setup and `plan.md` win.

`plan.md` holds the full project plan. This file holds the working rules.

## Stack

- **React** for all UI, written as function components.
- **TypeScript** for all source and config files that support it (`.ts`, `.tsx`, `vite.config.ts`, `next.config.ts`), with `strict` mode on.
- **Vite** builds the app when it is frontend only. This is the default.
- **Next.js** (App Router) is used only when the project needs a backend. It then hosts both the React UI and the backend, so Vite is not used.

A project needs a backend when it has any of these:

- secrets or API keys that must not reach the browser
- data stored or shared on a server (accounts, saved games, leaderboards, multiplayer)
- authentication
- a third-party API that must be called server-side (CORS, rate limits, keys)

Client-only state, `localStorage` and public APIs called from the browser do not need a backend. Decide the stack from the brief before T-01 and record it in `plan.md` under **Decisions**. If the brief is unclear, ask the user. Moving from Vite to Next.js later is its own task, never a side effect of a feature task.

This project uses: **Vite + React**.

## Commands

- `npm run dev`: live dev server at http://localhost:5173
- `npm run build`: production build to `dist/`. Type-checks first.
- `npm run typecheck`: TypeScript only, no output files
- `npm run lint`: ESLint on the whole project, failing on any warning
- `npm run format`: Prettier rewrites every file
- `npm test`: Vitest unit tests, run once
- `npm run check`: lint, format check, tests and build in one go. This must pass before any task moves to `Testing`.
- `npx -y mcp-excalidraw-server start`: Excalidraw canvas at http://127.0.0.1:3000 for reviewing architecture diagrams (see [Architecture diagrams](#architecture-diagrams-excalidraw)).

## Project setup (task T-01)

Every new project starts with this as its first task, before any feature code. Skip any step the repo has already done, such as `git init` or an existing `.gitignore`.

### 1. Scaffold

```sh
npm create vite@latest . -- --template react-ts
```

Styling uses CSS Modules and `tokens.css`, so Tailwind is not installed.

The scaffolder may refuse a folder that already has files (`design_files/`, the brief, `.todo4vcode/`). If so, scaffold into a scratch folder and copy the generated files in, merging its `.gitignore` entries into the existing one rather than replacing it. Then delete the demo content (logos, counter, demo CSS) so the app starts from an empty page.

Set `"private": true` in `package.json`. Make sure `.gitignore` covers `node_modules`, `dist` and `.env*` with `!.env.example`.

### 2. TypeScript

Keep the generated `tsconfig` files and the `strict` mode they turn on. Also add to the app's `compilerOptions` (`tsconfig.app.json`):

```json
"noUncheckedIndexedAccess": true,
"noFallthroughCasesInSwitch": true
```

`noUncheckedIndexedAccess` types `array[i]` as possibly `undefined`, which catches out-of-range reads in grid and list code.

### 3. Prettier

```sh
npm install --save-dev --save-exact prettier
```

Create an empty `.prettierrc` (`{}`) and a `.prettierignore`:

```
dist
package-lock.json
.todo4vcode
docs/diagrams
design_files
```

`.todo4vcode` is ignored so Prettier never rewrites the board file the extension owns. `docs/diagrams` is ignored because the Excalidraw MCP writes those files. The design source is ignored because it is reference material, not our code.

### 4. ESLint

The scaffolder generates an ESLint flat config (`eslint.config.js`) with TypeScript and React rules. Keep it and extend it rather than replacing it:

```sh
npm install --save-dev eslint-config-prettier
```

Then add to the generated config:

```js
import eslintConfigPrettier from "eslint-config-prettier/flat";

// 1. Add "design_files" and "docs/diagrams" to the existing ignores
//    (globalIgnores([...]) or { ignores: [...] }).

// 2. Add this block after the existing ones:
{
  files: ["src/**/*.{ts,tsx}"],
  rules: {
    // Enforces the no-raw-HTML rule below, so lint catches it instead of a manual grep.
    "no-restricted-syntax": [
      "error",
      {
        selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
        message: "Render text as JSX children so React escapes it.",
      },
      {
        selector:
          "AssignmentExpression > MemberExpression[property.name=/^(innerHTML|outerHTML)$/]",
        message: "Let React render the DOM.",
      },
      {
        selector: "CallExpression[callee.property.name='insertAdjacentHTML']",
        message: "Let React render the DOM.",
      },
    ],
  },
},

// 3. Put this last, so it switches off every rule that would fight Prettier:
eslintConfigPrettier,
```

Leave formatting to Prettier and correctness to ESLint and TypeScript.

### 5. Tests

The brief requires unit tests for the game logic, so Vitest is part of setup:

```sh
npm install --save-dev vitest
```

Vitest reads `vite.config.ts`, so it needs no config file of its own. Tests sit beside the code they test as `*.test.ts` (for example `src/lib/ship.test.ts`) and import `describe`, `it` and `expect` from `vitest` explicitly, with no globals. They test public interfaces only. `--passWithNoTests` keeps `npm run check` green until the first test exists.

### 6. Scripts

```json
"scripts": {
  "dev": "vite",
  "build": "tsc -b && vite build",
  "preview": "vite preview",
  "typecheck": "tsc -b",
  "lint": "eslint . --max-warnings 0",
  "lint:fix": "eslint . --fix",
  "format": "prettier . --write",
  "format:check": "prettier . --check",
  "test": "vitest run --passWithNoTests",
  "test:watch": "vitest",
  "check": "npm run lint && npm run format:check && npm test && npm run build"
}
```

### 7. Build config

`vite.config.ts`:

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // Relative asset paths, so the build also works from a GitHub Pages sub-path.
  base: "./",
});
```

### 8. Finish

Run `npm run format` once so the first commit is already formatted, then `npm run check`.

## Code rules

General:

- Copy, URLs and other content live only in `src/data/`, as typed `.ts` modules. Copy stays verbatim from the design.
- Use one DOM for all screen widths and adapt it with CSS. Breakpoints: ≤767, 768–1023, ≥1024.
- Write code that passes `npm run lint` and `npm run typecheck` with no warnings. Do not disable a rule or add `@ts-expect-error` inline without saying why in the same comment.
- Install a package only when a task needs it, and say which task in the proposal.
- Never start a code comment with the words TODO, FIXME or NOTE, in any letter case. The task board extension scans every workspace file and imports those comments onto the board as tasks.

TypeScript:

- No `any`. Use `unknown` and narrow it, or write the type.
- No `as` casts or non-null `!` assertions unless the type system cannot know what the code knows. Say why in a comment.
- Shared types live in `src/types/`. Types used by one module stay in that module.
- Model fixed sets of values as string literal unions (`type Cell = "empty" | "ship" | "hit" | "miss"`), not enums.
- Validate anything that crosses a boundary (API responses, request bodies, `localStorage`) before treating it as typed.

React:

- Function components only, one component per file, named exports. File name matches the component: `ScoreBoard.tsx`.
- Props are a `type` named `<Component>Props` declared above the component.
- Keep logic that does not need React (rules, calculations, parsing) in `src/lib/` as pure functions, so components stay thin and the logic can be tested on its own.
- State starts local (`useState`). Use `useReducer` once a component's state has several related fields or transitions. Lift state only as far as the nearest component that needs it. Use context for state that many distant components read. Add a state library only through a task that justifies it.
- Custom hooks go in `src/hooks/` and are named `useX`.
- Every list item gets a stable `key` from the data, never the array index if the list can reorder.
- Effects are for syncing with things outside React (timers, subscriptions, the DOM). Do not use `useEffect` to derive state from props or other state; compute it during render.

Styling:

- Style with CSS Modules (`ScoreBoard.module.css` beside `ScoreBoard.tsx`) and the tokens in `src/styles/tokens.css`. No hard-coded colours outside that file.
- No inline `style` props, except to pass a computed value into CSS as a custom property. TypeScript's `CSSProperties` does not know custom properties, so this is the one standing exception to the no-`as` rule: `style={{ "--progress": pct } as CSSProperties}`.

Project layout:

```
index.html          <head> plus an empty <div id="root">
src/
  main.tsx          mounts <App /> into #root, imports global CSS
  App.tsx           composes the page from sections
  data/             all copy, URLs and other content (.ts)
  types/            shared types
  lib/              pure logic, no React
  hooks/            custom hooks
  components/       shared pieces (.tsx + .module.css pairs)
  sections/         one .tsx + .module.css pair per page section or feature
  styles/           tokens.css, fonts.css, base.css
  assets/           images, fonts, icons
docs/
  diagrams/         architecture diagrams (.excalidraw sources + .svg exports)
```

If the project needs more folders, such as `api/` for client-side request helpers or `state/` for app-wide context, add them in `plan.md` under **Decisions** and show them in the module map.

## plan.md

Write `plan.md` before any feature code (task T-02). Planning runs in this order:

1. Read the design source and write **Overview**, **Decisions** and **Open questions**. **Decisions** names the stack (Vite + React or Next.js) and why.
2. Draw the architecture diagrams in Excalidraw (see [Architecture diagrams](#architecture-diagrams-excalidraw)). Ask the user to review them on the canvas or in the exported SVGs. Revise until they approve.
3. Write **Architecture** from the approved diagrams. Then write **Tasks**, with one task per box in the module map, plus setup and finish tasks.
4. Write **Verification**.

Do not write the task tables until the user has approved the diagrams. Tasks drawn from an unreviewed architecture get thrown away when it changes.

`plan.md` holds:

- **Overview**: what is being built and from which source.
- **Decisions**: stack, scope, assets and their sources, third-party embeds, anything agreed with the user.
- **Architecture**: the embedded diagram exports (`![Module map](docs/diagrams/module-map.svg)`), the folder tree, the component tree, where state lives, and (Next.js) the API endpoints with their request and response types.
- **Tasks**: one table per phase (`Phase 0: Setup`, `Phase 1: Foundation`, `Phase 2: Features`, `Phase 3: Finish`) with ID, task, priority and Definition of Done.
- **Open questions**: gaps in the design to confirm with the client. Build as drawn until they answer.
- **Verification**: how each task and the whole project are checked.

Every task carries these implicit DoD items: `npm run check` passes with no errors or warnings, and the task's files are formatted.

## Architecture diagrams (Excalidraw)

Architecture is drawn before it is written down. Diagrams are drawn during planning (T-02) with two tools:

- The **[excalidraw-diagram skill](https://github.com/coleam00/excalidraw-diagram-skill)** (`.claude/skills/excalidraw-diagram/`) sets how diagrams are designed: diagrams that argue rather than display, real names and evidence, a fixed colour palette, and a mandatory render, view and fix loop. Claude follows its `SKILL.md` for every diagram and writes the `.excalidraw` JSON by hand, one section per edit.
- The **[`mcp-excalidraw-server`](https://github.com/yctimlin/mcp_excalidraw)** package (Node 20+) renders `.excalidraw` files to PNG and SVG and runs the live canvas. Claude drives it from the terminal with `npx -y mcp-excalidraw-server <command>`. It is also registered as an MCP server in `.mcp.json`, but the CLI does the same work and needs no restart.

The official Excalidraw MCP (`https://mcp.excalidraw.com`) is not used. It is a chat widget for apps that render MCP Apps, and its README documents no way to save files to the project.

### Setup (once per project, part of T-02)

1. Install the skill at project level. It has no licence file, so it stays out of git (`.claude/skills/excalidraw-diagram/` is in `.gitignore`):
   ```sh
   git clone --depth 1 https://github.com/coleam00/excalidraw-diagram-skill.git /tmp/excalidraw-diagram-skill
   mkdir -p .claude/skills/excalidraw-diagram
   rsync -a --exclude .git /tmp/excalidraw-diagram-skill/ .claude/skills/excalidraw-diagram/
   ```
   The skill's own Python renderer (`uv`, Python 3.11+, Playwright Chromium) is not set up. Its render step uses `mcp-excalidraw-server render` instead (see below), which needs nothing beyond Node.
2. Register the canvas server at project scope so it is stored in `.mcp.json` and shared through git:
   ```sh
   claude mcp add excalidraw --scope project -- npx -y mcp-excalidraw-server
   ```
   The MCP tools appear after a Claude Code restart. Nothing in the workflow below depends on them.
3. Create `docs/diagrams/` and add it to `.prettierignore` (already shown in T-01).
4. Optional: watch or review on the live canvas. Run `npx -y mcp-excalidraw-server start` and open http://127.0.0.1:3000.
5. Optional: to edit diagrams by hand, install the VS Code extension **Excalidraw** (`pomdtr.excalidraw-editor`). It opens `.excalidraw` files in an editor tab. Opening them at excalidraw.com also works.

Notes:

- The canvas has no authentication. Keep it on the default `127.0.0.1`, and never start it with `HOST=0.0.0.0`.
- To remove the server: `claude mcp remove excalidraw --scope project`.

### Diagrams to draw

| File         | Shows                                                                                                                                                   | When                                                                  |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| `module-map` | The entry point (`main.tsx` / `app/layout.tsx`), each section and component, and their imports from `hooks/`, `lib/`, `data/`, `types/` and `styles/`   | Always                                                                |
| `data-flow`  | Where state lives, how it moves through props, context and hooks, external APIs, fetch and caching, and (Next.js) the client/server boundary and routes | When the app keeps non-trivial state or fetches data                  |
| `deploy`     | Build output, hosting, and environment or secrets handling                                                                                              | Always for Next.js; for Vite when there is more than a static `dist/` |

Every diagram is saved twice: `docs/diagrams/<name>.excalidraw` is the editable source, and `docs/diagrams/<name>.svg` is the export that `plan.md` embeds.

### How Claude draws

1. Read `.claude/skills/excalidraw-diagram/SKILL.md` and `references/color-palette.md` once per session before drawing.
2. Plan the diagram with the skill's design process (depth, concepts, patterns, eye flow), then write `docs/diagrams/<name>.excalidraw` by hand, one section per edit, using the templates in `references/element-templates.md`.
3. Run the skill's render and validate loop. Render with `npx -y mcp-excalidraw-server render docs/diagrams/<name>.excalidraw --out <scratchpad>/<name>.png`, view the PNG, fix the JSON and repeat until the skill's quality checklist passes. Keep PNGs out of the repo.
4. Export the SVG with `npx -y mcp-excalidraw-server render docs/diagrams/<name>.excalidraw --format svg --out docs/diagrams/<name>.svg`.
5. For review on the canvas, load it with `npx -y mcp-excalidraw-server import docs/diagrams/<name>.excalidraw --replace`. If the user edits it there, save it back with `export --out docs/diagrams/<name>.excalidraw`, then export the SVG again.
6. To revise later, edit the `.excalidraw` file, re-render and export the SVG again. Never hand-edit the SVG.

Diagram conventions (these win where the skill's general advice differs):

- Labels match real names: file names, component names, hook names and API routes.
- One colour per layer, taken from the skill's palette, with a small legend:
  | Layer                                                              | Palette entry | Fill / stroke         |
  | ------------------------------------------------------------------ | ------------- | --------------------- |
  | Entry point (`main.tsx`, `App.tsx` / `app/layout.tsx`, `page.tsx`) | Start/Trigger | `#fed7aa` / `#c2410c` |
  | Sections                                                           | Tertiary      | `#93c5fd` / `#1e3a5f` |
  | Components                                                         | AI/LLM        | `#ddd6fe` / `#6d28d9` |
  | State, hooks, context, route handlers, `server/`                   | Decision      | `#fef3c7` / `#b45309` |
  | Data, types, lib, styles, assets                                   | End/Success   | `#a7f3d0` / `#047857` |
  | External services                                                  | Warning       | `#fee2e2` / `#dc2626` |
- Arrows point from importer to imported, or from data source to consumer. Label any arrow whose meaning is not obvious.
- On Next.js projects, draw the client/server boundary as a dashed line, and mark every `"use client"` component.

The diagrams are part of the architecture. If a task changes how modules connect, update the affected diagram in the same task and commit.

## Task board (todo4vcode)

The ToDo4VCode extension is in shared-file mode and watches `.todo4vcode/shared-tasks.json`, so edits to that file appear on the board. `plan.md` defines the tasks, and the board tracks their state. All code must belong to a task on the board. If work has no task, add one first.

Every task has:

- `text`: an ID and title, such as `T-07 · Shared components`
- `description`: goal and planned files, in plain text because the field does not render Markdown. When the commit is proposed, add a `Changed:` line listing every file in the proposed `git add`, one path per line, so the task records exactly which code belongs to it. The planned `Files:` line stays as written. `Changed:` lists what was actually touched.
- `priority`: `Must`, `Should`, `Could` or `Wont`
- `tags`: its phase, such as `phase-1`
- `subtasks`: its **Definition of Done**, one item per subtask, each prefixed `DoD:`, so progress shows as checkboxes

File shape (Vite example):

```json
{
  "format": "todo4vcode-shared-tasks",
  "version": "1.0.0",
  "tasks": [
    {
      "id": "T-01",
      "text": "T-01 · Project setup",
      "description": "Goal: React + TypeScript app on Vite with strict TypeScript, ESLint and Prettier.\nFiles: package.json, package-lock.json, index.html, vite.config.ts, tsconfig.json, tsconfig.app.json, tsconfig.node.json, eslint.config.js, .prettierrc, .prettierignore, .gitignore, src/main.tsx, src/App.tsx",
      "tags": ["phase-0"],
      "priority": "Must",
      "status": "Todo",
      "completed": false,
      "createdAt": 0,
      "order": 1000,
      "subtasks": [
        {
          "id": "T-01-d1",
          "text": "DoD: npm run dev serves an empty page with no console errors",
          "completed": false
        },
        {
          "id": "T-01-d2",
          "text": "DoD: npm run typecheck, npm run lint and npm run format:check pass",
          "completed": false
        },
        {
          "id": "T-01-d3",
          "text": "DoD: node_modules, build output and .env files are git-ignored",
          "completed": false
        },
        {
          "id": "T-01-d4",
          "text": "DoD: npm run build compiles with no errors or warnings",
          "completed": false
        }
      ]
    }
  ]
}
```

Set `createdAt` to the current time in milliseconds (`Date.now()`).

When editing the file by hand:

- Keep the JSON valid, or the extension falls back to its last valid copy.
- Keep `completed` true only when `status` is `Done`.
- Give new tasks an `order` 1000 above the highest existing value, and the next free `T-` number.
- Re-read the file before each edit, because the user may have changed it in the extension.

Status flow:

- `Todo`: not started
- `In Progress`: being built, one task at a time
- `Testing`: Definition of Done checked and commit proposed, waiting on the user
- `Done`: the user has confirmed it

## Working loop

Build one task at a time, in plan order:

1. Set the task to `In Progress`.
2. Build only that task's scope. Anything else that turns up becomes a new task. If the build moves away from the module map, update the diagram as part of this task.
3. Run `npm run format`, then check every Definition of Done item, including `npm run check`. Tick only what was actually verified.
4. Set the task to `Testing` and stop. Report which items were verified and which need the user's eyes in a browser.
5. Propose the exact `git add <files>` list and the commit message alongside the code. In the same edit, write those files into the task's `description` under `Changed:`, leaving out `.todo4vcode/shared-tasks.json`. If the user changes the file list before committing, update `Changed:` to match.
6. When the user confirms, set the task to `Done`. That status change goes in with the next task's commit. Only then start the next task.

## Commits

The user commits and pushes. Do not run `git commit` or `git push` unless asked.

Every commit covers one task, names its ID, and stages `.todo4vcode/shared-tasks.json` with the code:

```
feat(T-07): add shared hours table component

Why it was needed, in one or two lines.

Task: T-07 · Shared components
```

Types: `feat`, `fix`, `style`, `refactor`, `chore`, `docs`.

## Deploying (optional)

### Vite: GitHub Pages

`dist/` is git-ignored, so the build is force-added and pushed to the `gh-pages` branch as a subtree:

```sh
npm run build
git add dist -f
git commit -m "chore: deploy"
git push origin main
git subtree push --prefix dist origin gh-pages
```

The site is served from a sub-path such as `/battleship_game/`. The Vite config above already handles this: `base: "./"` makes the page, scripts, fonts and images load from relative paths. Before deploying, check it by serving `dist/` from a folder named `battleship_game` and opening `/battleship_game/`, or with `npm run preview`.
