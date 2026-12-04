import { describe, expect, it } from "vitest";
import { chooseShot, huntTargets, openCells, openHits } from "./computer.ts";
import { createBoard, isShot, placeShip, receiveAttack } from "./gameboard.ts";
import { randomFleet } from "./placement.ts";
import { createRng } from "./random.ts";
import type { Board, Coord } from "../types/game.ts";

/** Fires on each square in turn and returns the board after the last shot. */
function fire(board: Board, ...coords: Coord[]): Board {
  return coords.reduce((current, coord) => {
    const outcome = receiveAttack(current, coord);
    if (!outcome) throw new Error(`Refused shot at ${coord.row},${coord.col}`);
    return outcome.board;
  }, board);
}

const key = (c: Coord) => `${c.row},${c.col}`;
const keys = (cells: readonly Coord[]) => cells.map(key).sort();

/** An 8 x 8 board with a horizontal 4-long ship at row 3, columns 2 to 5. */
const withShip = placeShip(
  createBoard(8),
  { id: "submarine", length: 4 },
  { row: 3, col: 2 },
  "horizontal",
);

describe("chooseShot", () => {
  it("only returns squares that have not been shot", () => {
    const rng = createRng(11);
    let board: Board = createBoard(4);
    // Shoot every square but one, then the only choice left is that square.
    for (const coord of openCells(board).slice(0, 15)) {
      const outcome = receiveAttack(board, coord);
      if (outcome) board = outcome.board;
    }
    for (let i = 0; i < 20; i += 1) {
      expect(chooseShot(board, rng)).toEqual({ row: 3, col: 3 });
    }
  });

  it("fires until the board is full and never repeats a square", () => {
    const rng = createRng(2024);
    let board = randomFleet(createRng(1));
    const fired = new Set<string>();
    const total = board.size * board.size;
    for (let i = 0; i < total; i += 1) {
      const coord = chooseShot(board, rng);
      const key = `${coord.row},${coord.col}`;
      expect(fired.has(key)).toBe(false);
      fired.add(key);
      const outcome = receiveAttack(board, coord);
      expect(outcome).not.toBeNull();
      if (outcome) board = outcome.board;
    }
    expect(fired.size).toBe(total);
    expect(openCells(board)).toHaveLength(0);
    expect(() => chooseShot(board, rng)).toThrow(RangeError);
  });

  it("is repeatable for the same seed", () => {
    const board = createBoard();
    expect(chooseShot(board, createRng(8))).toEqual(
      chooseShot(board, createRng(8)),
    );
  });
});

describe("openCells", () => {
  it("lists every square that has not been fired on", () => {
    const board = createBoard(3);
    expect(openCells(board)).toHaveLength(9);
    const outcome = receiveAttack(board, { row: 1, col: 1 });
    const shot = outcome ? outcome.board : board;
    expect(openCells(shot)).toHaveLength(8);
    expect(openCells(shot).some((c) => isShot(shot, c))).toBe(false);
  });
});

describe("huntTargets", () => {
  it("is empty with no hits, so the computer fires at random", () => {
    expect(huntTargets(withShip)).toEqual([]);
    expect(huntTargets(fire(withShip, { row: 0, col: 0 }))).toEqual([]);
  });

  it("after one hit, lists the open squares next to it", () => {
    const board = fire(withShip, { row: 3, col: 3 });
    expect(keys(huntTargets(board))).toEqual(["2,3", "3,2", "3,4", "4,3"]);
  });

  it("skips neighbours that were already fired on or are off the board", () => {
    const corner = placeShip(
      createBoard(8),
      { id: "patrol", length: 3 },
      { row: 0, col: 0 },
      "vertical",
    );
    const board = fire(corner, { row: 0, col: 1 }, { row: 0, col: 0 });
    expect(keys(huntTargets(board))).toEqual(["1,0"]);
  });

  it("after two hits in a line, fires only at the ends of that line", () => {
    const board = fire(withShip, { row: 3, col: 3 }, { row: 3, col: 4 });
    expect(keys(huntTargets(board))).toEqual(["3,2", "3,5"]);
  });

  it("follows the line past a miss at one end", () => {
    const board = fire(
      withShip,
      { row: 3, col: 4 },
      { row: 3, col: 5 },
      { row: 3, col: 6 },
    );
    expect(keys(huntTargets(board))).toEqual(["3,3"]);
  });

  it("goes back to random shots once the ship is sunk", () => {
    const board = fire(
      withShip,
      { row: 3, col: 2 },
      { row: 3, col: 3 },
      { row: 3, col: 4 },
      { row: 3, col: 5 },
    );
    expect(openHits(board)).toEqual([]);
    expect(huntTargets(board)).toEqual([]);
  });

  it("falls back to neighbours when a line is blocked at both ends", () => {
    // Two vertical ships side by side: hits across them form a line whose
    // ends are misses, so the hunt turns to the squares above and below.
    let board = placeShip(
      createBoard(8),
      { id: "patrol", length: 3 },
      { row: 2, col: 3 },
      "vertical",
    );
    board = placeShip(
      board,
      { id: "frigate", length: 4 },
      { row: 2, col: 4 },
      "vertical",
    );
    board = fire(
      board,
      { row: 3, col: 2 },
      { row: 3, col: 5 },
      { row: 3, col: 3 },
      { row: 3, col: 4 },
    );
    expect(keys(huntTargets(board))).toEqual(["2,3", "2,4", "4,3", "4,4"]);
  });
});

describe("chooseShot hunting", () => {
  it("fires next to a hit until the ship sinks", () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      const rng = createRng(seed);
      let board = fire(withShip, { row: 3, col: 3 });
      let shots = 0;
      while (openHits(board).length > 0) {
        const coord = chooseShot(board, rng);
        // Every hunting shot stays on the ship's row or column 3.
        expect(coord.row === 3 || coord.col === 3).toBe(true);
        board = fire(board, coord);
        shots += 1;
      }
      // At most two misses beside the first hit, one past an end, and the
      // ship's three other squares.
      expect(shots).toBeLessThanOrEqual(6);
      expect(board.hits).toHaveLength(4);
    }
  });

  it("sinks a whole random fleet and never repeats a shot", () => {
    for (const seed of [1, 2, 3, 4, 5]) {
      const rng = createRng(seed * 101);
      let board = randomFleet(createRng(seed));
      const fired = new Set<string>();
      while (!board.ships.every((p) => p.ship.hits === p.ship.length)) {
        const coord = chooseShot(board, rng);
        expect(fired.has(key(coord))).toBe(false);
        fired.add(key(coord));
        board = fire(board, coord);
      }
      // Hunting sinks the fleet well before the board runs out.
      expect(fired.size).toBeLessThan(board.size * board.size);
    }
  });
});
