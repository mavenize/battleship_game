import { FLEET } from "../data/fleet.ts";
import type {
  Board,
  Coord,
  GameAction,
  GameState,
  Mode,
  Player,
  PlayerId,
} from "../types/game.ts";
import { chooseShot } from "./computer.ts";
import {
  allSunk,
  canPlace,
  createBoard,
  findShip,
  placeShip,
  receiveAttack,
  removeShip,
} from "./gameboard.ts";
import { randomFleet } from "./placement.ts";
import { createPlayer } from "./player.ts";
import { createRng } from "./random.ts";

/** A new game at the Strategy Panel with two empty boards. */
export function initialState(mode: Mode = "computer"): GameState {
  return {
    mode,
    phase: "placement",
    turn: "p1",
    players: {
      p1: createPlayer("human", "p1"),
      p2: createPlayer(mode === "computer" ? "computer" : "human", "p2"),
    },
    lastShot: null,
    winner: null,
  };
}

/** The opening screen: choose to play the computer or a second person. */
export function newGame(): GameState {
  return { ...initialState(), phase: "mode" };
}

/**
 * Where a handoff leads: the player taking the device places a fleet if
 * theirs is not complete yet, and fires otherwise.
 */
export function handoffNext(state: GameState): "placement" | "battle" {
  return isFleetComplete(state.players[state.turn].board)
    ? "battle"
    : "placement";
}

export function opponentOf(id: PlayerId): PlayerId {
  return id === "p1" ? "p2" : "p1";
}

/** True once every ship of the fleet is on the board. */
export function isFleetComplete(board: Board): boolean {
  return FLEET.every((spec) => findShip(board, spec.id) !== undefined);
}

function withBoard(state: GameState, id: PlayerId, board: Board): GameState {
  const player: Player = { ...state.players[id], board };
  return { ...state, players: { ...state.players, [id]: player } };
}

/** Change the placing player's board, but only during placement. */
function updatePlacement(
  state: GameState,
  update: (board: Board) => Board,
): GameState {
  if (state.phase !== "placement") {
    return state;
  }
  const board = state.players[state.turn].board;
  const next = update(board);
  return next === board ? state : withBoard(state, state.turn, next);
}

/**
 * `shooter` fires on the opponent's board. A refused shot leaves the state
 * unchanged. The turn passes after every shot, hit or miss. With two people
 * on one device, the device is handed over before the next shot.
 */
function fireAt(state: GameState, shooter: PlayerId, coord: Coord): GameState {
  const target = opponentOf(shooter);
  const outcome = receiveAttack(state.players[target].board, coord);
  if (!outcome) {
    return state;
  }
  const next: GameState = {
    ...withBoard(state, target, outcome.board),
    lastShot: { ...outcome.result, by: shooter },
  };
  if (allSunk(outcome.board)) {
    return { ...next, phase: "over", winner: shooter };
  }
  return {
    ...next,
    phase: state.mode === "twoPlayer" ? "handoff" : "battle",
    turn: target,
  };
}

/** The game loop. Pure: randomness only comes from an action's `seed`. */
export function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "placeShip": {
      const spec = FLEET.find((s) => s.id === action.shipId);
      if (!spec) {
        return state;
      }
      return updatePlacement(state, (board) =>
        canPlace(board, spec, action.origin, action.orientation)
          ? placeShip(board, spec, action.origin, action.orientation)
          : board,
      );
    }

    case "removeShip":
      return updatePlacement(state, (board) =>
        removeShip(board, action.shipId),
      );

    case "shuffle":
      return updatePlacement(state, () => randomFleet(createRng(action.seed)));

    case "clear":
      return updatePlacement(state, (board) =>
        board.ships.length === 0 ? board : createBoard(board.size),
      );

    case "start": {
      if (
        state.phase !== "placement" ||
        !isFleetComplete(state.players[state.turn].board)
      ) {
        return state;
      }
      if (state.mode === "twoPlayer") {
        // Player 1 hands over so Player 2 can place, then Player 2 hands
        // back for the first shot.
        return { ...state, phase: "handoff", turn: opponentOf(state.turn) };
      }
      const ready = withBoard(state, "p2", randomFleet(createRng(action.seed)));
      return { ...ready, phase: "battle", turn: "p1", lastShot: null };
    }

    case "fire":
      if (
        state.phase !== "battle" ||
        state.players[state.turn].kind !== "human"
      ) {
        return state;
      }
      return fireAt(state, state.turn, action.coord);

    case "computerFire": {
      if (
        state.phase !== "battle" ||
        state.players[state.turn].kind !== "computer"
      ) {
        return state;
      }
      const targetBoard = state.players[opponentOf(state.turn)].board;
      const coord = chooseShot(targetBoard, createRng(action.seed));
      return fireAt(state, state.turn, coord);
    }

    case "chooseMode":
      return state.phase === "mode" ? initialState(action.mode) : state;

    case "handoffDone":
      return state.phase === "handoff"
        ? { ...state, phase: handoffNext(state) }
        : state;

    case "restart":
      return initialState(state.mode);
  }
}
