import { describe, expect, it } from "vitest";
import {
  allSunk,
  canPlace,
  cellView,
  cellsFor,
  createBoard,
  findShip,
  isShot,
  placeShip,
  receiveAttack,
  removeShip,
  shipAt,
} from "./gameboard.ts";
import type { Board, Coord, ShipSpec } from "../types/game.ts";

type Shape = Pick<ShipSpec, "id" | "length">;
const patrol: Shape = { id: "patrol", length: 3 };
const frigate: Shape = { id: "frigate", length: 4 };

/** Fires once and fails the test if the shot is refused. */
function attack(board: Board, coord: Coord) {
  const outcome = receiveAttack(board, coord);
  if (!outcome) {
    throw new Error(`shot at ${coord.row},${coord.col} was refused`);
  }
  return outcome;
}

/** Fires every coord in turn and fails the test if any shot is refused. */
function fireAll(board: Board, coords: Coord[]): Board {
  return coords.reduce((b, coord) => attack(b, coord).board, board);
}

describe("createBoard", () => {
  it("starts 14 x 14 with no ships and no shots", () => {
    expect(createBoard()).toEqual({
      size: 14,
      ships: [],
      hits: [],
      misses: [],
    });
  });

  it("accepts another size", () => {
    expect(createBoard(10).size).toBe(10);
  });
});

describe("cellsFor", () => {
  it("runs right when horizontal and down when vertical", () => {
    expect(cellsFor(3, { row: 2, col: 5 }, "horizontal")).toEqual([
      { row: 2, col: 5 },
      { row: 2, col: 6 },
      { row: 2, col: 7 },
    ]);
    expect(cellsFor(2, { row: 2, col: 5 }, "vertical")).toEqual([
      { row: 2, col: 5 },
      { row: 3, col: 5 },
    ]);
  });
});

describe("canPlace", () => {
  const board = createBoard(10);

  it("accepts a ship that fits flush against the edge", () => {
    expect(canPlace(board, frigate, { row: 0, col: 6 }, "horizontal")).toBe(
      true,
    );
    expect(canPlace(board, frigate, { row: 6, col: 0 }, "vertical")).toBe(true);
  });

  it("rejects a ship that runs off the board in either orientation", () => {
    expect(canPlace(board, frigate, { row: 0, col: 7 }, "horizontal")).toBe(
      false,
    );
    expect(canPlace(board, frigate, { row: 7, col: 0 }, "vertical")).toBe(
      false,
    );
    expect(canPlace(board, frigate, { row: -1, col: 0 }, "vertical")).toBe(
      false,
    );
  });

  it("rejects a ship that overlaps another in either orientation", () => {
    const withPatrol = placeShip(board, patrol, { row: 4, col: 4 }, "vertical");
    expect(
      canPlace(withPatrol, frigate, { row: 5, col: 2 }, "horizontal"),
    ).toBe(false);
    expect(canPlace(withPatrol, frigate, { row: 1, col: 4 }, "vertical")).toBe(
      false,
    );
  });

  it("allows ships to touch without overlapping", () => {
    const withPatrol = placeShip(board, patrol, { row: 4, col: 4 }, "vertical");
    expect(canPlace(withPatrol, frigate, { row: 4, col: 5 }, "vertical")).toBe(
      true,
    );
  });

  it("ignores the ship's own cells, so a placed ship can move or rotate in place", () => {
    const withPatrol = placeShip(
      board,
      patrol,
      { row: 4, col: 4 },
      "horizontal",
    );
    expect(canPlace(withPatrol, patrol, { row: 4, col: 4 }, "vertical")).toBe(
      true,
    );
  });
});

describe("placeShip", () => {
  it("returns a new board with an undamaged ship and leaves the input unchanged", () => {
    const board = createBoard(10);
    const next = placeShip(board, patrol, { row: 1, col: 1 }, "horizontal");
    expect(board.ships).toHaveLength(0);
    expect(next.ships).toEqual([
      {
        ship: { id: "patrol", length: 3, hits: 0 },
        origin: { row: 1, col: 1 },
        orientation: "horizontal",
      },
    ]);
    expect(shipAt(next, { row: 1, col: 3 })?.ship.id).toBe("patrol");
    expect(shipAt(next, { row: 1, col: 4 })).toBeUndefined();
  });

  it("moves a ship that is already on the board", () => {
    const board = placeShip(
      createBoard(10),
      patrol,
      { row: 1, col: 1 },
      "horizontal",
    );
    const moved = placeShip(board, patrol, { row: 5, col: 5 }, "vertical");
    expect(moved.ships).toHaveLength(1);
    expect(findShip(moved, "patrol")?.origin).toEqual({ row: 5, col: 5 });
    expect(shipAt(moved, { row: 1, col: 1 })).toBeUndefined();
  });

  it("throws when the ship does not fit", () => {
    expect(() =>
      placeShip(createBoard(10), frigate, { row: 0, col: 8 }, "horizontal"),
    ).toThrow(RangeError);
  });
});

describe("removeShip", () => {
  it("returns a new board without the ship and leaves the input unchanged", () => {
    const board = placeShip(
      createBoard(10),
      patrol,
      { row: 1, col: 1 },
      "horizontal",
    );
    const next = removeShip(board, "patrol");
    expect(next.ships).toHaveLength(0);
    expect(board.ships).toHaveLength(1);
  });

  it("returns the same board when the ship is not on it", () => {
    const board = createBoard(10);
    expect(removeShip(board, "carrier")).toBe(board);
  });
});

describe("receiveAttack", () => {
  const board = placeShip(
    createBoard(10),
    patrol,
    { row: 2, col: 2 },
    "horizontal",
  );

  it("records a miss on empty water", () => {
    const outcome = receiveAttack(board, { row: 0, col: 0 });
    expect(outcome?.result).toEqual({
      outcome: "miss",
      coord: { row: 0, col: 0 },
      shipId: null,
    });
    expect(outcome?.board.misses).toEqual([{ row: 0, col: 0 }]);
    expect(board.misses).toHaveLength(0);
  });

  it("hits the ship on that square and records the hit", () => {
    const withFrigate = placeShip(
      board,
      frigate,
      { row: 5, col: 5 },
      "vertical",
    );
    const outcome = attack(withFrigate, { row: 6, col: 5 });
    expect(outcome.result).toEqual({
      outcome: "hit",
      coord: { row: 6, col: 5 },
      shipId: "frigate",
    });
    expect(findShip(outcome.board, "frigate")?.ship.hits).toBe(1);
    expect(findShip(outcome.board, "patrol")?.ship.hits).toBe(0);
    expect(outcome.board.hits).toEqual([{ row: 6, col: 5 }]);
  });

  it("reports sunk on the shot that sinks the ship", () => {
    const twoHits = fireAll(board, [
      { row: 2, col: 2 },
      { row: 2, col: 3 },
    ]);
    const outcome = receiveAttack(twoHits, { row: 2, col: 4 });
    expect(outcome?.result.outcome).toBe("sunk");
    expect(outcome?.result.shipId).toBe("patrol");
  });

  it("refuses a repeat shot, on a hit or a miss", () => {
    const shot = fireAll(board, [
      { row: 2, col: 2 },
      { row: 0, col: 0 },
    ]);
    expect(receiveAttack(shot, { row: 2, col: 2 })).toBeNull();
    expect(receiveAttack(shot, { row: 0, col: 0 })).toBeNull();
    expect(isShot(shot, { row: 2, col: 2 })).toBe(true);
    expect(isShot(shot, { row: 9, col: 9 })).toBe(false);
  });

  it("refuses a shot off the board", () => {
    expect(receiveAttack(board, { row: 10, col: 0 })).toBeNull();
    expect(receiveAttack(board, { row: 0, col: -1 })).toBeNull();
  });
});

describe("allSunk", () => {
  const board = placeShip(
    placeShip(createBoard(10), patrol, { row: 0, col: 0 }, "horizontal"),
    { id: "submarine", length: 1 },
    { row: 5, col: 5 },
    "horizontal",
  );

  it("is false while any ship is afloat", () => {
    const patrolSunk = fireAll(
      board,
      cellsFor(3, { row: 0, col: 0 }, "horizontal"),
    );
    expect(allSunk(board)).toBe(false);
    expect(allSunk(patrolSunk)).toBe(false);
  });

  it("is true once every ship is sunk", () => {
    const all = fireAll(board, [
      ...cellsFor(3, { row: 0, col: 0 }, "horizontal"),
      { row: 5, col: 5 },
    ]);
    expect(allSunk(all)).toBe(true);
  });

  it("is false for a board with no ships", () => {
    expect(allSunk(createBoard())).toBe(false);
  });
});

describe("cellView", () => {
  const board = fireAll(
    placeShip(
      placeShip(createBoard(10), patrol, { row: 0, col: 0 }, "horizontal"),
      { id: "submarine", length: 1 },
      { row: 5, col: 5 },
      "horizontal",
    ),
    [
      { row: 0, col: 0 },
      { row: 9, col: 9 },
      { row: 5, col: 5 },
    ],
  );

  it("shows hit, miss and sunk squares to both sides", () => {
    for (const reveal of [true, false]) {
      expect(cellView(board, { row: 0, col: 0 }, reveal)).toBe("hit");
      expect(cellView(board, { row: 9, col: 9 }, reveal)).toBe("miss");
      expect(cellView(board, { row: 5, col: 5 }, reveal)).toBe("sunk");
    }
  });

  it("shows unhit ships only when revealed", () => {
    expect(cellView(board, { row: 0, col: 1 }, true)).toBe("ship");
    expect(cellView(board, { row: 0, col: 1 }, false)).toBe("empty");
    expect(cellView(board, { row: 3, col: 3 }, true)).toBe("empty");
  });
});
