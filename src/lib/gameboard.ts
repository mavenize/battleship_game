import { BOARD_SIZE } from "../data/board.ts";
import type {
  Board,
  CellView,
  Coord,
  Orientation,
  PlacedShip,
  ShipId,
  ShipSpec,
  ShotResult,
} from "../types/game.ts";
import { createShip, hitShip, isSunk } from "./ship.ts";

/** The ship's id and length are all placement needs. */
type ShipShape = Pick<ShipSpec, "id" | "length">;

export type AttackOutcome = {
  readonly board: Board;
  readonly result: ShotResult;
};

/** An empty board with no ships and no shots. */
export function createBoard(size: number = BOARD_SIZE): Board {
  return { size, ships: [], hits: [], misses: [] };
}

export function sameCoord(a: Coord, b: Coord): boolean {
  return a.row === b.row && a.col === b.col;
}

export function isOnBoard(board: Board, coord: Coord): boolean {
  return (
    Number.isInteger(coord.row) &&
    Number.isInteger(coord.col) &&
    coord.row >= 0 &&
    coord.col >= 0 &&
    coord.row < board.size &&
    coord.col < board.size
  );
}

/** The cells a ship of `length` covers from `origin`, left to right or top to bottom. */
export function cellsFor(
  length: number,
  origin: Coord,
  orientation: Orientation,
): Coord[] {
  return Array.from({ length }, (_, i) =>
    orientation === "horizontal"
      ? { row: origin.row, col: origin.col + i }
      : { row: origin.row + i, col: origin.col },
  );
}

export function shipCells(placed: PlacedShip): Coord[] {
  return cellsFor(placed.ship.length, placed.origin, placed.orientation);
}

/** The placed ship covering `coord`, if any. */
export function shipAt(board: Board, coord: Coord): PlacedShip | undefined {
  return board.ships.find((placed) =>
    shipCells(placed).some((cell) => sameCoord(cell, coord)),
  );
}

export function findShip(board: Board, id: ShipId): PlacedShip | undefined {
  return board.ships.find((placed) => placed.ship.id === id);
}

/** True if `coord` has already been fired on. */
export function isShot(board: Board, coord: Coord): boolean {
  return (
    board.hits.some((c) => sameCoord(c, coord)) ||
    board.misses.some((c) => sameCoord(c, coord))
  );
}

/**
 * True if the ship fits on the board at `origin` without overlapping another ship.
 * A ship with the same id already on the board is ignored, because placing
 * it again moves it.
 */
export function canPlace(
  board: Board,
  ship: ShipShape,
  origin: Coord,
  orientation: Orientation,
): boolean {
  const others = board.ships.filter((placed) => placed.ship.id !== ship.id);
  return cellsFor(ship.length, origin, orientation).every(
    (cell) =>
      isOnBoard(board, cell) &&
      !others.some((placed) =>
        shipCells(placed).some((taken) => sameCoord(taken, cell)),
      ),
  );
}

/**
 * A new board with a fresh ship placed at `origin`. If a ship with the same id
 * is already on the board, it moves. Throws if `canPlace` would be false.
 */
export function placeShip(
  board: Board,
  ship: ShipShape,
  origin: Coord,
  orientation: Orientation,
): Board {
  if (!canPlace(board, ship, origin, orientation)) {
    throw new RangeError(
      `${ship.id} does not fit at row ${origin.row}, column ${origin.col} (${orientation})`,
    );
  }
  const placed: PlacedShip = {
    ship: createShip(ship.id, ship.length),
    origin,
    orientation,
  };
  return {
    ...board,
    ships: [...board.ships.filter((p) => p.ship.id !== ship.id), placed],
  };
}

/** A new board without the ship. Unchanged if the ship is not on it. */
export function removeShip(board: Board, id: ShipId): Board {
  if (!findShip(board, id)) {
    return board;
  }
  return { ...board, ships: board.ships.filter((p) => p.ship.id !== id) };
}

/**
 * Fires on `coord`. Hits the ship there or records a miss.
 * Returns null for a square off the board or already fired on.
 */
export function receiveAttack(
  board: Board,
  coord: Coord,
): AttackOutcome | null {
  if (!isOnBoard(board, coord) || isShot(board, coord)) {
    return null;
  }
  const target = shipAt(board, coord);
  if (!target) {
    return {
      board: { ...board, misses: [...board.misses, coord] },
      result: { outcome: "miss", coord, shipId: null },
    };
  }
  const ship = hitShip(target.ship);
  return {
    board: {
      ...board,
      ships: board.ships.map((p) => (p === target ? { ...p, ship } : p)),
      hits: [...board.hits, coord],
    },
    result: {
      outcome: isSunk(ship) ? "sunk" : "hit",
      coord,
      shipId: ship.id,
    },
  };
}

/** True when the board has ships and every one of them is sunk. */
export function allSunk(board: Board): boolean {
  return board.ships.length > 0 && board.ships.every((p) => isSunk(p.ship));
}

/**
 * What one cell shows. Ships that are not sunk only show when `revealShips`
 * is true, so the enemy's fleet stays hidden.
 */
export function cellView(
  board: Board,
  coord: Coord,
  revealShips: boolean,
): CellView {
  const placed = shipAt(board, coord);
  if (placed && isSunk(placed.ship)) {
    return "sunk";
  }
  if (board.hits.some((c) => sameCoord(c, coord))) {
    return "hit";
  }
  if (board.misses.some((c) => sameCoord(c, coord))) {
    return "miss";
  }
  return placed && revealShips ? "ship" : "empty";
}
