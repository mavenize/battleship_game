import type { CellView, PlayerId, ShotOutcome } from "../types/game.ts";

/*
 * Every piece of text the UI shows or announces.
 * Only "STRATEGY PANEL" comes from the design. The rest is ours and waits for
 * the client's approval (plan.md, Open questions 7).
 */

const CELL_STATE: Record<CellView, string> = {
  empty: "empty",
  ship: "ship",
  hit: "hit",
  miss: "miss",
  sunk: "sunk",
};

const OUTCOME_WORD: Record<ShotOutcome, string> = {
  hit: "HIT",
  miss: "MISS",
  sunk: "SUNK",
};

export const copy = {
  documentTitle: "Battleship",

  strategy: {
    title: "STRATEGY PANEL",
    dockLabel: "Ships to place",
    boardLabel: "Your board",
    shuffle: "Shuffle ships",
    clear: "Clear board",
    start: "Start battle",
    instructions:
      "Drag each ship onto the board. Tap a placed ship to rotate it, or press R while dragging. Drag a ship off the board to return it to the dock. With the keyboard, press Enter on a ship to pick it up, move it with the arrow keys, press R to rotate it and Enter to drop it. On a placed ship, Enter picks it up again, R rotates it and Delete returns it to the dock. Shuffle places the whole fleet at random.",
    dockShip: (name: string, length: number) =>
      `${name}, ${length} squares. Press Enter to pick it up.`,
    keyboardPlacing: (name: string) =>
      `Placing the ${name}. Move with the arrow keys, R to rotate, Enter to drop, Escape to cancel.`,
    shipPlaced: (name: string) => `${name} placed.`,
    shipReturned: (name: string) => `${name} returned to the dock.`,
    cannotPlace: "That ship does not fit there.",
    fleetReady: "Fleet ready. Start the battle when you are.",
  },

  battle: {
    title: "BATTLE PANEL",
    ownBoardLabel: "Your fleet",
    targetBoardLabel: "Enemy waters",
    yourTurn: "Your turn: pick a square to fire on",
    enemyTurn: "Enemy is aiming…",
    playerTurn: (name: string) => `${name}: pick a square to fire on`,
    shot: (
      shooter: string,
      outcome: ShotOutcome,
      shipName: string | null,
    ): string =>
      outcome === "sunk" && shipName
        ? `${shooter}: ${OUTCOME_WORD[outcome]} — ${shipName} sunk`
        : `${shooter}: ${OUTCOME_WORD[outcome]}`,
    outcomeWord: (outcome: ShotOutcome) => OUTCOME_WORD[outcome],
  },

  board: {
    cell: (row: number, col: number, state: CellView) =>
      `Row ${row + 1}, column ${col + 1}, ${CELL_STATE[state]}`,
  },

  players: {
    you: "You",
    computer: "Enemy",
    p1: "Player 1",
    p2: "Player 2",
  },

  gameOver: {
    win: "VICTORY",
    lose: "DEFEAT",
    winDetail: "You sank the enemy fleet.",
    loseDetail: "The enemy sank your fleet.",
    playerWins: (name: string) => `${name.toUpperCase()} WINS`,
    playerWinsDetail: (name: string) => `${name} sank the other fleet.`,
    playAgain: "Play again",
  },

  mode: {
    title: "CHOOSE MODE",
    vsComputer: "Play the computer",
    twoPlayer: "Two players, one device",
  },

  handoff: {
    title: "PASS THE DEVICE",
    placeNext: (name: string) => `${name}, place your fleet.`,
    fireNext: (name: string) => `${name}, it is your turn to fire.`,
    hint: "The other player should look away.",
    continue: "Continue",
  },
} as const;

/** Display name for a player in the given mode. */
export function playerName(id: PlayerId, twoPlayer: boolean): string {
  if (twoPlayer) {
    return copy.players[id];
  }
  return id === "p1" ? copy.players.you : copy.players.computer;
}
