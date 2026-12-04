import type { Player, PlayerId, PlayerKind } from "../types/game.ts";
import { createBoard } from "./gameboard.ts";

/** A human or computer player with its own empty board. */
export function createPlayer(
  kind: PlayerKind,
  id: PlayerId = kind === "human" ? "p1" : "p2",
  size?: number,
): Player {
  return { id, kind, board: createBoard(size) };
}
