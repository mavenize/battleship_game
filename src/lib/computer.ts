import type { Board, Coord } from "../types/game.ts";
import { isShot } from "./gameboard.ts";
import { pick, type Rng } from "./random.ts";

/** Every square of `board` that has not been fired on yet. */
export function openCells(board: Board): Coord[] {
  const cells: Coord[] = [];
  for (let row = 0; row < board.size; row += 1) {
    for (let col = 0; col < board.size; col += 1) {
      if (!isShot(board, { row, col })) {
        cells.push({ row, col });
      }
    }
  }
  return cells;
}

/**
 * The computer's next target on the opponent's board: a random square that has
 * not been fired on. Throws if every square has been shot.
 */
export function chooseShot(board: Board, rng: Rng): Coord {
  const open = openCells(board);
  if (open.length === 0) {
    throw new RangeError("Every square has already been fired on");
  }
  return pick(rng, open);
}
