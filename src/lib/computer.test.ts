import { describe, expect, it } from "vitest";
import { chooseShot, openCells } from "./computer.ts";
import { createBoard, isShot, receiveAttack } from "./gameboard.ts";
import { randomFleet } from "./placement.ts";
import { createRng } from "./random.ts";
import type { Board } from "../types/game.ts";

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
