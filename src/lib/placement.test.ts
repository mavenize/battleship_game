import { describe, expect, it } from "vitest";
import { legalPlacements, randomFleet } from "./placement.ts";
import { canPlace, createBoard, placeShip, shipCells } from "./gameboard.ts";
import { createRng } from "./random.ts";
import { FLEET } from "../data/fleet.ts";
import { BOARD_SIZE } from "../data/board.ts";
import type { Board } from "../types/game.ts";

const FLEET_IDS = FLEET.map((s) => s.id)
  .sort()
  .join();

/** Every rule a random fleet breaks: missing ships, wrong lengths, off-board cells, overlaps. */
function fleetProblems(board: Board): string[] {
  const problems: string[] = [];
  if (board.size !== BOARD_SIZE) problems.push(`size ${board.size}`);
  if (board.hits.length + board.misses.length > 0) problems.push("has shots");
  const ids = board.ships
    .map((p) => p.ship.id)
    .sort()
    .join();
  if (ids !== FLEET_IDS) problems.push(`ships ${ids}`);
  const taken = new Set<string>();
  for (const placed of board.ships) {
    const spec = FLEET.find((s) => s.id === placed.ship.id);
    if (placed.ship.length !== spec?.length)
      problems.push(`${placed.ship.id} length`);
    if (placed.ship.hits !== 0) problems.push(`${placed.ship.id} hit`);
    for (const { row, col } of shipCells(placed)) {
      const key = `${row},${col}`;
      if (row < 0 || col < 0 || row >= BOARD_SIZE || col >= BOARD_SIZE) {
        problems.push(`${placed.ship.id} off board at ${key}`);
      }
      if (taken.has(key)) problems.push(`overlap at ${key}`);
      taken.add(key);
    }
  }
  return problems;
}

describe("randomFleet", () => {
  it("places all six ships legally on a 14 x 14 board, across 1000 seeds", () => {
    const failures: string[] = [];
    for (let seed = 0; seed < 1000; seed += 1) {
      const problems = fleetProblems(randomFleet(createRng(seed)));
      if (problems.length > 0)
        failures.push(`seed ${seed}: ${problems.join(", ")}`);
    }
    expect(failures).toEqual([]);
  });

  it("gives the same board for the same seed", () => {
    expect(randomFleet(createRng(99))).toEqual(randomFleet(createRng(99)));
  });

  it("uses both orientations across seeds", () => {
    const orientations = new Set(
      Array.from({ length: 20 }, (_, seed) => randomFleet(createRng(seed)))
        .flatMap((board) => board.ships)
        .map((placed) => placed.orientation),
    );
    expect(orientations).toEqual(new Set(["horizontal", "vertical"]));
  });

  it("throws when the fleet cannot fit", () => {
    expect(() => randomFleet(createRng(1), FLEET, 3)).toThrow(RangeError);
  });
});

describe("legalPlacements", () => {
  it("counts every position a ship fits in both orientations", () => {
    // A 3-long ship on a 4 x 4 board: 2 starts per line, 4 lines, 2 orientations.
    expect(
      legalPlacements(createBoard(4), { id: "patrol", length: 3 }),
    ).toHaveLength(16);
  });

  it("leaves out positions that overlap a placed ship", () => {
    const board = placeShip(
      createBoard(4),
      { id: "submarine", length: 4 },
      { row: 0, col: 0 },
      "horizontal",
    );
    // Row 0 is taken: 3 rows x 2 horizontal starts, plus 4 columns x 1 vertical start.
    expect(legalPlacements(board, { id: "patrol", length: 3 })).toHaveLength(
      10,
    );
  });

  it("agrees with canPlace on every square, for every ship of a crowded board", () => {
    const board = randomFleet(createRng(5));
    for (const ship of [...FLEET, { id: "patrol" as const, length: 9 }]) {
      const fromCanPlace: string[] = [];
      for (const orientation of ["horizontal", "vertical"] as const) {
        for (let row = 0; row < board.size; row += 1) {
          for (let col = 0; col < board.size; col += 1) {
            if (canPlace(board, ship, { row, col }, orientation)) {
              fromCanPlace.push(`${orientation} ${row},${col}`);
            }
          }
        }
      }
      const fromLegal = legalPlacements(board, ship).map(
        (p) => `${p.orientation} ${p.origin.row},${p.origin.col}`,
      );
      expect(fromLegal.sort()).toEqual(fromCanPlace.sort());
    }
  });
});
