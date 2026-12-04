import { afterEach, describe, expect, it, vi } from "vitest";
import {
  gameReducer,
  handoffNext,
  initialState,
  isFleetComplete,
  newGame,
  opponentOf,
} from "./game.ts";
import {
  createBoard,
  findShip,
  isShot,
  placeShip,
  receiveAttack,
  shipCells,
} from "./gameboard.ts";
import { huntTargets, openCells } from "./computer.ts";
import { FLEET } from "../data/fleet.ts";
import type { Board, Coord, GameAction, GameState } from "../types/game.ts";

function run(state: GameState, ...actions: GameAction[]): GameState {
  return actions.reduce(gameReducer, state);
}

/** A battle against the computer, with both fleets placed from seeds. */
function battle(seed = 1): GameState {
  return run(
    initialState(),
    { type: "shuffle", seed },
    { type: "start", seed: seed + 1 },
  );
}

/** Every square holding one of the board's ships. */
function fleetCells(board: Board): Coord[] {
  return board.ships.flatMap(shipCells);
}

/** Freezes the state and everything in it, so any mutation throws. */
function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object") {
    Object.values(value).forEach(deepFreeze);
    Object.freeze(value);
  }
  return value;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("initialState", () => {
  it("opens the Strategy Panel against the computer with two empty boards", () => {
    const state = initialState();
    expect(state.mode).toBe("computer");
    expect(state.phase).toBe("placement");
    expect(state.turn).toBe("p1");
    expect(state.players.p1.kind).toBe("human");
    expect(state.players.p2.kind).toBe("computer");
    expect(state.players.p1.board).toEqual(createBoard());
    expect(state.players.p2.board).toEqual(createBoard());
    expect(state.lastShot).toBeNull();
    expect(state.winner).toBeNull();
  });

  it("makes both players human in two-player mode", () => {
    expect(initialState("twoPlayer").players.p2.kind).toBe("human");
  });
});

describe("opponentOf", () => {
  it("returns the other player", () => {
    expect(opponentOf("p1")).toBe("p2");
    expect(opponentOf("p2")).toBe("p1");
  });
});

describe("placement actions", () => {
  it("placeShip puts a fleet ship on the placing player's board", () => {
    const state = gameReducer(initialState(), {
      type: "placeShip",
      shipId: "cruiser",
      origin: { row: 2, col: 3 },
      orientation: "vertical",
    });
    const placed = findShip(state.players.p1.board, "cruiser");
    expect(placed?.ship.length).toBe(6);
    expect(placed?.origin).toEqual({ row: 2, col: 3 });
    expect(state.players.p2.board.ships).toHaveLength(0);
  });

  it("placeShip ignores a placement that does not fit", () => {
    const state = initialState();
    expect(
      gameReducer(state, {
        type: "placeShip",
        shipId: "cruiser",
        origin: { row: 10, col: 0 },
        orientation: "vertical",
      }),
    ).toBe(state);
  });

  it("removeShip takes a ship back off the board", () => {
    const state = run(
      initialState(),
      {
        type: "placeShip",
        shipId: "patrol",
        origin: { row: 0, col: 0 },
        orientation: "horizontal",
      },
      { type: "removeShip", shipId: "patrol" },
    );
    expect(state.players.p1.board.ships).toHaveLength(0);
  });

  it("shuffle places the whole fleet, the same way for the same seed", () => {
    const a = gameReducer(initialState(), { type: "shuffle", seed: 5 });
    const b = gameReducer(initialState(), { type: "shuffle", seed: 5 });
    expect(isFleetComplete(a.players.p1.board)).toBe(true);
    expect(a.players.p1.board).toEqual(b.players.p1.board);
  });

  it("clear empties the board", () => {
    const state = run(
      initialState(),
      { type: "shuffle", seed: 5 },
      { type: "clear" },
    );
    expect(state.players.p1.board).toEqual(createBoard());
  });

  it("placement actions are ignored once the battle has started", () => {
    const state = battle();
    expect(gameReducer(state, { type: "clear" })).toBe(state);
    expect(gameReducer(state, { type: "shuffle", seed: 9 })).toBe(state);
    expect(gameReducer(state, { type: "removeShip", shipId: "patrol" })).toBe(
      state,
    );
  });
});

describe("start", () => {
  it("is refused until all six ships are placed", () => {
    let state = initialState();
    expect(gameReducer(state, { type: "start", seed: 1 })).toBe(state);

    const fleet = FLEET.slice(0, 5);
    fleet.forEach((spec, i) => {
      state = gameReducer(state, {
        type: "placeShip",
        shipId: spec.id,
        origin: { row: i * 2, col: 0 },
        orientation: "horizontal",
      });
    });
    expect(state.players.p1.board.ships).toHaveLength(5);
    expect(gameReducer(state, { type: "start", seed: 1 })).toBe(state);

    state = gameReducer(state, {
      type: "placeShip",
      shipId: "carrier",
      origin: { row: 12, col: 0 },
      orientation: "horizontal",
    });
    expect(gameReducer(state, { type: "start", seed: 1 }).phase).toBe("battle");
  });

  it("places the computer's fleet from the action's seed and gives the player the first shot", () => {
    const placed = gameReducer(initialState(), { type: "shuffle", seed: 3 });
    const a = gameReducer(placed, { type: "start", seed: 10 });
    const b = gameReducer(placed, { type: "start", seed: 10 });
    const c = gameReducer(placed, { type: "start", seed: 11 });
    expect(isFleetComplete(a.players.p2.board)).toBe(true);
    expect(a.players.p2.board).toEqual(b.players.p2.board);
    expect(a.players.p2.board).not.toEqual(c.players.p2.board);
    expect(a.players.p1.board).toEqual(placed.players.p1.board);
    expect(a.turn).toBe("p1");
  });
});

describe("fire", () => {
  it("records the shot on the enemy board and sets lastShot", () => {
    const state = battle();
    const target = fleetCells(state.players.p2.board)[0] ?? { row: 0, col: 0 };
    const next = gameReducer(state, { type: "fire", coord: target });
    expect(isShot(next.players.p2.board, target)).toBe(true);
    expect(next.lastShot).toMatchObject({
      by: "p1",
      outcome: "hit",
      coord: target,
    });
  });

  it("passes the turn to the computer even after a hit", () => {
    const state = battle();
    const target = fleetCells(state.players.p2.board)[0] ?? { row: 0, col: 0 };
    expect(gameReducer(state, { type: "fire", coord: target }).turn).toBe("p2");
  });

  it("ignores a shot out of turn", () => {
    const afterShot = gameReducer(battle(), {
      type: "fire",
      coord: { row: 0, col: 0 },
    });
    expect(afterShot.turn).toBe("p2");
    expect(
      gameReducer(afterShot, { type: "fire", coord: { row: 1, col: 1 } }),
    ).toBe(afterShot);
  });

  it("ignores a repeat shot on the same square", () => {
    const state = run(
      battle(),
      { type: "fire", coord: { row: 0, col: 0 } },
      { type: "computerFire", seed: 1 },
    );
    expect(state.turn).toBe("p1");
    expect(
      gameReducer(state, { type: "fire", coord: { row: 0, col: 0 } }),
    ).toBe(state);
  });

  it("ignores shots before the battle", () => {
    const state = gameReducer(initialState(), { type: "shuffle", seed: 1 });
    expect(
      gameReducer(state, { type: "fire", coord: { row: 0, col: 0 } }),
    ).toBe(state);
  });
});

describe("computerFire", () => {
  it("fires one legal shot at the player's board and hands the turn back", () => {
    const afterPlayer = gameReducer(battle(), {
      type: "fire",
      coord: { row: 0, col: 0 },
    });
    const next = gameReducer(afterPlayer, { type: "computerFire", seed: 4 });
    const shots =
      next.players.p1.board.hits.length + next.players.p1.board.misses.length;
    expect(shots).toBe(1);
    expect(next.lastShot?.by).toBe("p2");
    expect(next.turn).toBe("p1");
  });

  it("is ignored on the player's turn", () => {
    const state = battle();
    expect(gameReducer(state, { type: "computerFire", seed: 4 })).toBe(state);
  });

  it("after a hit, fires next to it until that ship sinks", () => {
    let state = battle(3);
    let hunted = 0;
    for (let turn = 0; state.phase === "battle"; turn += 1) {
      const free = openCells(state.players.p2.board)[0];
      if (!free) break;
      state = gameReducer(state, { type: "fire", coord: free });
      if (state.phase !== "battle") break;
      const before = state.players.p1.board;
      const targets = huntTargets(before);
      state = gameReducer(state, { type: "computerFire", seed: 100 + turn });
      const shot = state.lastShot;
      if (targets.length > 0 && shot) {
        expect(targets).toContainEqual(shot.coord);
        hunted += 1;
      }
    }
    // The computer did hunt in this game, not only fire at random.
    expect(hunted).toBeGreaterThan(0);
  });
});

describe("game over", () => {
  it("ends with the player as winner once the enemy fleet is sunk", () => {
    let state = battle(7);
    const targets = fleetCells(state.players.p2.board);
    targets.forEach((coord, i) => {
      state = gameReducer(state, { type: "fire", coord });
      if (state.phase === "battle") {
        state = gameReducer(state, { type: "computerFire", seed: 100 + i });
      }
    });
    expect(state.phase).toBe("over");
    expect(state.winner).toBe("p1");
    expect(state.lastShot).toMatchObject({ by: "p1", outcome: "sunk" });
  });

  it("ends with the computer as winner once the player's fleet is sunk", () => {
    // Every square of the player's board is shot except the patrol boat's
    // last one, so the computer's next shot must sink the last ship.
    const lastCell = { row: 0, col: 2 };
    const withPatrol = placeShip(
      createBoard(),
      { id: "patrol", length: 3 },
      { row: 0, col: 0 },
      "horizontal",
    );
    const ownBoard = openCells(withPatrol)
      .filter((c) => c.row !== lastCell.row || c.col !== lastCell.col)
      .reduce(
        (board, coord) => receiveAttack(board, coord)?.board ?? board,
        withPatrol,
      );
    expect(openCells(ownBoard)).toEqual([lastCell]);

    const ready = battle();
    const state: GameState = {
      ...ready,
      turn: "p2",
      players: {
        ...ready.players,
        p1: { ...ready.players.p1, board: ownBoard },
      },
    };
    const next = gameReducer(state, { type: "computerFire", seed: 1 });
    expect(next.phase).toBe("over");
    expect(next.winner).toBe("p2");
    expect(next.lastShot).toMatchObject({
      by: "p2",
      outcome: "sunk",
      coord: lastCell,
    });
  });

  it("accepts no more shots once the game is over", () => {
    let state = battle(7);
    for (const coord of fleetCells(state.players.p2.board)) {
      state = run(
        state,
        { type: "fire", coord },
        { type: "computerFire", seed: coord.row * 14 + coord.col },
      );
    }
    expect(state.phase).toBe("over");
    expect(gameReducer(state, { type: "computerFire", seed: 1 })).toBe(state);
    const open = openCells(state.players.p2.board)[0] ?? { row: 0, col: 0 };
    expect(gameReducer(state, { type: "fire", coord: open })).toBe(state);
  });
});

describe("restart", () => {
  it("returns to the Strategy Panel with empty boards in the same mode", () => {
    const state = gameReducer(battle(), { type: "restart" });
    expect(state).toEqual(initialState());
  });
});

describe("mode choice", () => {
  it("a new game opens on the mode choice", () => {
    expect(newGame().phase).toBe("mode");
  });

  it("chooseMode starts placement in the chosen mode", () => {
    const vsComputer = gameReducer(newGame(), {
      type: "chooseMode",
      mode: "computer",
    });
    expect(vsComputer).toEqual(initialState("computer"));
    const twoPlayer = gameReducer(newGame(), {
      type: "chooseMode",
      mode: "twoPlayer",
    });
    expect(twoPlayer).toEqual(initialState("twoPlayer"));
    expect(twoPlayer.players.p2.kind).toBe("human");
  });

  it("placement is ignored until a mode is chosen, and chooseMode after", () => {
    const state = newGame();
    expect(gameReducer(state, { type: "shuffle", seed: 1 })).toBe(state);
    const placing = initialState("twoPlayer");
    expect(gameReducer(placing, { type: "chooseMode", mode: "computer" })).toBe(
      placing,
    );
  });
});

describe("two players on one device", () => {
  /** Both fleets placed, with the device handed back to Player 1. */
  function twoPlayerBattle(): GameState {
    return run(
      initialState("twoPlayer"),
      { type: "shuffle", seed: 1 },
      { type: "start", seed: 0 },
      { type: "handoffDone" },
      { type: "shuffle", seed: 2 },
      { type: "start", seed: 0 },
      { type: "handoffDone" },
    );
  }

  it("Player 1 places, then hands over for Player 2 to place", () => {
    const afterP1 = run(
      initialState("twoPlayer"),
      { type: "shuffle", seed: 1 },
      { type: "start", seed: 0 },
    );
    expect(afterP1.phase).toBe("handoff");
    expect(afterP1.turn).toBe("p2");
    expect(handoffNext(afterP1)).toBe("placement");
    // Player 2's board is untouched by Player 1's placement.
    expect(afterP1.players.p2.board).toEqual(createBoard());

    const p2Placing = gameReducer(afterP1, { type: "handoffDone" });
    expect(p2Placing.phase).toBe("placement");
    expect(p2Placing.turn).toBe("p2");
    const shuffled = gameReducer(p2Placing, { type: "shuffle", seed: 2 });
    expect(isFleetComplete(shuffled.players.p2.board)).toBe(true);
    expect(shuffled.players.p1.board).toEqual(afterP1.players.p1.board);
  });

  it("after both fleets are placed, Player 1 fires first", () => {
    const afterP2 = run(
      initialState("twoPlayer"),
      { type: "shuffle", seed: 1 },
      { type: "start", seed: 0 },
      { type: "handoffDone" },
      { type: "shuffle", seed: 2 },
      { type: "start", seed: 0 },
    );
    expect(afterP2.phase).toBe("handoff");
    expect(afterP2.turn).toBe("p1");
    expect(handoffNext(afterP2)).toBe("battle");

    const state = twoPlayerBattle();
    expect(state.phase).toBe("battle");
    expect(state.turn).toBe("p1");
    expect(state.lastShot).toBeNull();
  });

  it("hands the device over after every shot, keeping the shot to report", () => {
    const fired = gameReducer(twoPlayerBattle(), {
      type: "fire",
      coord: { row: 0, col: 0 },
    });
    expect(fired.phase).toBe("handoff");
    expect(fired.turn).toBe("p2");
    expect(fired.lastShot?.by).toBe("p1");
    // No shots during the handoff.
    expect(
      gameReducer(fired, { type: "fire", coord: { row: 1, col: 1 } }),
    ).toBe(fired);

    const p2Turn = gameReducer(fired, { type: "handoffDone" });
    expect(p2Turn.phase).toBe("battle");
    expect(p2Turn.turn).toBe("p2");
    expect(p2Turn.lastShot).toEqual(fired.lastShot);

    const back = run(
      p2Turn,
      { type: "fire", coord: { row: 5, col: 5 } },
      { type: "handoffDone" },
    );
    expect(back.turn).toBe("p1");
    expect(
      back.players.p1.board.hits.length + back.players.p1.board.misses.length,
    ).toBe(1);
  });

  it("the computer never fires in two-player mode", () => {
    const state = twoPlayerBattle();
    const after = gameReducer(state, {
      type: "fire",
      coord: { row: 0, col: 0 },
    });
    const handedOver = gameReducer(after, { type: "handoffDone" });
    expect(gameReducer(handedOver, { type: "computerFire", seed: 1 })).toBe(
      handedOver,
    );
  });

  it("ends the game on the winning shot without a handoff", () => {
    let state = twoPlayerBattle();
    const p2Cells = fleetCells(state.players.p2.board);
    const p1Free = openCells(state.players.p1.board).filter(
      (c) =>
        !fleetCells(state.players.p1.board).some(
          (f) => f.row === c.row && f.col === c.col,
        ),
    );
    p2Cells.forEach((coord, i) => {
      if (state.phase === "over") return;
      state = run(state, { type: "fire", coord }, { type: "handoffDone" });
      const miss = p1Free[i];
      if (state.phase === "battle" && miss) {
        state = run(
          state,
          { type: "fire", coord: miss },
          { type: "handoffDone" },
        );
      }
    });
    expect(state.phase).toBe("over");
    expect(state.winner).toBe("p1");
  });

  it("handoffDone is ignored outside a handoff", () => {
    const state = twoPlayerBattle();
    expect(gameReducer(state, { type: "handoffDone" })).toBe(state);
  });

  it("restart keeps two-player mode", () => {
    const state = gameReducer(twoPlayerBattle(), { type: "restart" });
    expect(state).toEqual(initialState("twoPlayer"));
  });
});

describe("purity", () => {
  const script: GameAction[] = [
    { type: "shuffle", seed: 1 },
    { type: "start", seed: 2 },
    { type: "fire", coord: { row: 3, col: 3 } },
    { type: "computerFire", seed: 3 },
    { type: "fire", coord: { row: 4, col: 4 } },
    { type: "computerFire", seed: 4 },
    { type: "restart" },
  ];

  it("never mutates the state it is given", () => {
    let state = deepFreeze(initialState());
    for (const action of script) {
      state = deepFreeze(gameReducer(state, action));
    }
    expect(state.phase).toBe("placement");
  });

  it("gives the same result for the same state and action", () => {
    let a = initialState();
    let b = initialState();
    for (const action of script.slice(0, -1)) {
      a = gameReducer(a, action);
      b = gameReducer(b, action);
      expect(a).toEqual(b);
    }
  });

  it("does not call Math.random or Date", () => {
    const random = vi.spyOn(Math, "random");
    const now = vi.spyOn(Date, "now");
    run(initialState(), ...script);
    expect(random).not.toHaveBeenCalled();
    expect(now).not.toHaveBeenCalled();
  });
});
