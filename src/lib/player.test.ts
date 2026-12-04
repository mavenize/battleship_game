import { describe, expect, it } from "vitest";
import { createPlayer } from "./player.ts";
import { createBoard, placeShip } from "./gameboard.ts";

describe("createPlayer", () => {
  it("creates a human player with an empty board", () => {
    const player = createPlayer("human");
    expect(player.kind).toBe("human");
    expect(player.id).toBe("p1");
    expect(player.board).toEqual(createBoard());
  });

  it("creates a computer player with an empty board", () => {
    const player = createPlayer("computer");
    expect(player.kind).toBe("computer");
    expect(player.id).toBe("p2");
    expect(player.board).toEqual(createBoard());
  });

  it("accepts an explicit id, for two human players", () => {
    expect(createPlayer("human", "p2").id).toBe("p2");
  });

  it("gives every player a board of its own", () => {
    const human = createPlayer("human");
    const computer = createPlayer("computer");
    expect(human.board).not.toBe(computer.board);

    const placed = placeShip(
      human.board,
      { id: "patrol", length: 3 },
      { row: 0, col: 0 },
      "horizontal",
    );
    expect(placed.ships).toHaveLength(1);
    expect(computer.board.ships).toHaveLength(0);
    expect(createPlayer("human").board.ships).toHaveLength(0);
  });
});
