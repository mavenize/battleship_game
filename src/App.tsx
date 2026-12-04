import styles from "./App.module.css";
import { copy, playerName } from "./data/copy.ts";
import { useGame } from "./hooks/useGame.ts";
import { newSeed } from "./lib/random.ts";
import { handoffNext, opponentOf } from "./lib/game.ts";
import { BattleScreen } from "./sections/BattleScreen.tsx";
import { GameOverDialog } from "./sections/GameOverDialog.tsx";
import { ModeSelect } from "./sections/ModeSelect.tsx";
import { PassDeviceScreen } from "./sections/PassDeviceScreen.tsx";
import { StrategyPanel } from "./sections/StrategyPanel.tsx";
import type { GameState, PlayerId } from "./types/game.ts";

/** The line under the shot report: whose turn it is, or how the game ended. */
function turnText(state: GameState, viewer: PlayerId): string {
  const twoPlayer = state.mode === "twoPlayer";
  if (state.phase === "over" && state.winner) {
    if (twoPlayer) {
      return copy.gameOver.playerWinsDetail(playerName(state.winner, true));
    }
    return state.winner === viewer
      ? copy.gameOver.winDetail
      : copy.gameOver.loseDetail;
  }
  if (twoPlayer) {
    return copy.battle.playerTurn(playerName(state.turn, true));
  }
  return state.turn === viewer ? copy.battle.yourTurn : copy.battle.enemyTurn;
}

export function App() {
  const { state, dispatch } = useGame();
  const twoPlayer = state.mode === "twoPlayer";
  const placing = state.players[state.turn];
  // Against the computer the screen always shows the human's point of view.
  // With two players it shows the point of view of whoever holds the device.
  const viewer = twoPlayer ? state.turn : "p1";

  return (
    <main className={styles.app}>
      {state.phase === "mode" ? (
        <ModeSelect
          onChoose={(mode) => dispatch({ type: "chooseMode", mode })}
        />
      ) : state.phase === "placement" ? (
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
          turnText={turnText(state, viewer)}
          locked={state.phase !== "battle" || state.turn !== viewer}
          onFire={(coord) => dispatch({ type: "fire", coord })}
          twoPlayer={twoPlayer}
        />
      ) : (
        <PassDeviceScreen
          nextPlayer={playerName(state.turn, true)}
          next={handoffNext(state)}
          lastShot={state.lastShot}
          onContinue={() => dispatch({ type: "handoffDone" })}
        />
      )}
      {state.phase === "over" && state.winner ? (
        <GameOverDialog
          winner={state.winner}
          twoPlayer={twoPlayer}
          onPlayAgain={() => dispatch({ type: "restart" })}
        />
      ) : null}
    </main>
  );
}
