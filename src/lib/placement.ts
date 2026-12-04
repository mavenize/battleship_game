import { BOARD_SIZE } from "../data/board.ts";
import { FLEET } from "../data/fleet.ts";
import type { Board, Coord, Orientation, ShipSpec } from "../types/game.ts";
import { cellsFor, createBoard, placeShip, shipCells } from "./gameboard.ts";
import { pick, type Rng } from "./random.ts";

type Placement = { readonly origin: Coord; readonly orientation: Orientation };

const ORIENTATIONS: readonly Orientation[] = ["horizontal", "vertical"];
const MAX_ATTEMPTS = 100;

/**
 * Every legal position for `ship` on `board`: the same rule as `canPlace`,
 * with the taken cells looked up once instead of once per candidate.
 */
export function legalPlacements(
  board: Board,
  ship: Pick<ShipSpec, "id" | "length">,
): Placement[] {
  const taken = new Set(
    board.ships
      .filter((placed) => placed.ship.id !== ship.id)
      .flatMap(shipCells)
      .map(({ row, col }) => row * board.size + col),
  );
  const placements: Placement[] = [];
  for (const orientation of ORIENTATIONS) {
    const rows =
      orientation === "vertical" ? board.size - ship.length + 1 : board.size;
    const cols =
      orientation === "horizontal" ? board.size - ship.length + 1 : board.size;
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < cols; col += 1) {
        const origin = { row, col };
        const free = cellsFor(ship.length, origin, orientation).every(
          (cell) => !taken.has(cell.row * board.size + cell.col),
        );
        if (free) {
          placements.push({ origin, orientation });
        }
      }
    }
  }
  return placements;
}

/**
 * A new board with the whole fleet placed at random. Each ship picks from the
 * positions still legal after the ships before it. If one ever has none left,
 * the fleet starts over.
 */
export function randomFleet(
  rng: Rng,
  fleet: readonly ShipSpec[] = FLEET,
  size: number = BOARD_SIZE,
): Board {
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt += 1) {
    let board = createBoard(size);
    for (const ship of fleet) {
      const options = legalPlacements(board, ship);
      if (options.length === 0) {
        break;
      }
      const { origin, orientation } = pick(rng, options);
      board = placeShip(board, ship, origin, orientation);
    }
    if (board.ships.length === fleet.length) {
      return board;
    }
  }
  throw new RangeError(`The fleet does not fit on a ${size} x ${size} board`);
}
