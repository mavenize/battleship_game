import styles from "./App.module.css";
import { copy } from "./data/copy.ts";
import { useGame } from "./hooks/useGame.ts";
import type { Phase } from "./types/game.ts";

/** Placeholder headings until each phase's section is built (T-16 to T-23). */
const PLACEHOLDER: Record<Phase, string> = {
  mode: copy.mode.title,
  placement: copy.strategy.title,
  handoff: copy.handoff.title,
  battle: copy.battle.title,
  over: copy.gameOver.win,
};

export function App() {
  const { state } = useGame();

  return (
    <main className={styles.app}>
      <h1 className={styles.placeholder}>{PLACEHOLDER[state.phase]}</h1>
    </main>
  );
}
