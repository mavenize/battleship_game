import styles from "./App.module.css";
import { copy } from "./data/copy.ts";
import { useGame } from "./hooks/useGame.ts";
import { newSeed } from "./lib/random.ts";
import { opponentOf } from "./lib/game.ts";
import { BattleScreen } from "./sections/BattleScreen.tsx";
import { GameOverDialog } from "./sections/GameOverDialog.tsx";
import { StrategyPanel } from "./sections/StrategyPanel.tsx";
import type { Phase } from "./types/game.ts";

/** Placeholder headings until each phase's section is built (T-22, T-23). */
const PLACEHOLDER: Record<
  Exclude<Phase, "placement" | "battle" | "over">,
  string
> = {
  mode: copy.mode.title,
  handoff: copy.handoff.title,
};

export function App() {
  const { state, dispatch } = useGame();
  const placing = state.players[state.turn];
  // Against the computer the screen always shows the human's point of view.
  const viewer = state.mode === "computer" ? "p1" : state.turn;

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
      ) : state.phase === "battle" || state.phase === "over" ? (
        <BattleScreen
          ownBoard={state.players[viewer].board}
          targetBoard={state.players[opponentOf(viewer)].board}
          lastShot={state.lastShot}
          turnText={
            state.phase === "over"
              ? state.winner === viewer
                ? copy.gameOver.winDetail
                : copy.gameOver.loseDetail
              : state.turn === viewer
                ? copy.battle.yourTurn
                : copy.battle.enemyTurn
          }
          locked={state.phase !== "battle" || state.turn !== viewer}
          onFire={(coord) => dispatch({ type: "fire", coord })}
        />
      ) : (
        <h1 className={styles.placeholder}>{PLACEHOLDER[state.phase]}</h1>
      )}
      {state.phase === "over" && state.winner ? (
        <GameOverDialog
          winner={state.winner}
          twoPlayer={state.mode === "twoPlayer"}
          onPlayAgain={() => dispatch({ type: "restart" })}
        />
      ) : null}
    </main>
  );
}
