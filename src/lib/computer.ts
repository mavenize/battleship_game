import type { Board, Coord } from "../types/game.ts";
import { isOnBoard, isShot, sameCoord, shipAt } from "./gameboard.ts";
import { isSunk } from "./ship.ts";
import { pick, type Rng } from "./random.ts";

const AXES = [
  { row: 0, col: 1 },
  { row: 1, col: 0 },
] as const;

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
 * Hits on ships that are still afloat. The computer was told HIT for each of
 * these and has not yet heard SUNK for the ship, so it keeps hunting there.
 */
export function openHits(board: Board): Coord[] {
  return board.hits.filter((coord) => {
    const placed = shipAt(board, coord);
    return placed !== undefined && !isSunk(placed.ship);
  });
}

function step(coord: Coord, by: Coord, times: number): Coord {
  return { row: coord.row + by.row * times, col: coord.col + by.col * times };
}

function isOpen(board: Board, coord: Coord): boolean {
  return isOnBoard(board, coord) && !isShot(board, coord);
}

function addUnique(cells: Coord[], coord: Coord) {
  if (!cells.some((cell) => sameCoord(cell, coord))) {
    cells.push(coord);
  }
}

/**
 * The squares the computer hunts next, in order of preference:
 * 1. Two or more open hits in a line: the open square at either end of it.
 * 2. Otherwise: every open square next to an open hit.
 * Empty when there is nothing to hunt.
 */
export function huntTargets(board: Board): Coord[] {
  const hits = openHits(board);
  const isOpenHit = (coord: Coord) => hits.some((hit) => sameCoord(hit, coord));

  const lineEnds: Coord[] = [];
  for (const hit of hits) {
    for (const axis of AXES) {
      const back = step(hit, axis, -1);
      const forward = step(hit, axis, 1);
      // Start each line at its first hit, so every line is walked once.
      if (isOpenHit(back) || !isOpenHit(forward)) {
        continue;
      }
      let length = 1;
      while (isOpenHit(step(hit, axis, length))) {
        length += 1;
      }
      for (const end of [back, step(hit, axis, length)]) {
        if (isOpen(board, end)) {
          addUnique(lineEnds, end);
        }
      }
    }
  }
  if (lineEnds.length > 0) {
    return lineEnds;
  }

  const neighbours: Coord[] = [];
  for (const hit of hits) {
    for (const axis of AXES) {
      for (const next of [step(hit, axis, -1), step(hit, axis, 1)]) {
        if (isOpen(board, next)) {
          addUnique(neighbours, next);
        }
      }
    }
  }
  return neighbours;
}

/**
 * The computer's next target on the opponent's board. After a hit it tries
 * the neighbouring squares until that ship sinks, then goes back to random
 * squares that have not been fired on. Throws if every square has been shot.
 */
export function chooseShot(board: Board, rng: Rng): Coord {
  const hunt = huntTargets(board);
  if (hunt.length > 0) {
    return pick(rng, hunt);
  }
  const open = openCells(board);
  if (open.length === 0) {
    throw new RangeError("Every square has already been fired on");
  }
  return pick(rng, open);
}
