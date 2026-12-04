import { useEffect, useReducer, type Dispatch } from "react";
import { gameReducer, initialState } from "../lib/game.ts";
import { newSeed } from "../lib/random.ts";
import type { GameAction, GameState } from "../types/game.ts";

/** How long the computer "aims", so the player can read the last result first. */
export const COMPUTER_DELAY_MS = 700;

export type UseGame = {
  readonly state: GameState;
  readonly dispatch: Dispatch<GameAction>;
};

/** The whole game: the reducer, plus a timer that plays the computer's turns. */
export function useGame(): UseGame {
  const [state, dispatch] = useReducer(gameReducer, undefined, () =>
    initialState(),
  );

  const computerToFire =
    state.phase === "battle" && state.players[state.turn].kind === "computer";

  useEffect(() => {
    if (!computerToFire) {
      return;
    }
    const timer = window.setTimeout(() => {
      dispatch({ type: "computerFire", seed: newSeed() });
    }, COMPUTER_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [computerToFire]);

  return { state, dispatch };
}
