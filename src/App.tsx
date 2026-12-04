import styles from "./App.module.css";
import { copy } from "./data/copy.ts";
import { useGame } from "./hooks/useGame.ts";
import { newSeed } from "./lib/random.ts";
import { StrategyPanel } from "./sections/StrategyPanel.tsx";
import type { Phase } from "./types/game.ts";

/** Placeholder headings until each phase's section is built (T-19 to T-23). */
const PLACEHOLDER: Record<Exclude<Phase, "placement">, string> = {
  mode: copy.mode.title,
  handoff: copy.handoff.title,
  battle: copy.battle.title,
  over: copy.gameOver.win,
};

export function App() {
  const { state, dispatch } = useGame();
  const placing = state.players[state.turn];

  return (
    <main className={styles.app}>
      {state.phase === "placement" ? (
        <StrategyPanel
          board={placing.board}
          onPlaceShip={(shipId, origin, orientation) =>
            dispatch({ type: "placeShip", shipId, origin, orientation })
          }
          onRemoveShip={(shipId) => dispatch({ type: "removeShip", shipId })}
          onShuffle={() => dispatch({ type: "shuffle", seed: newSeed() })}
          onClear={() => dispatch({ type: "clear" })}
          onStart={() => dispatch({ type: "start", seed: newSeed() })}
        />
      ) : (
        <h1 className={styles.placeholder}>{PLACEHOLDER[state.phase]}</h1>
      )}
    </main>
  );
}
