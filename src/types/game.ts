/** A square on the board. Rows and columns count from 0. */
export type Coord = {
  readonly row: number;
  readonly col: number;
};

export type Orientation = "horizontal" | "vertical";

export type ShipId =
  "patrol" | "submarine" | "frigate" | "destroyer" | "cruiser" | "carrier";

/** One entry of the fleet the game is played with (see src/data/fleet.ts). */
export type ShipSpec = {
  readonly id: ShipId;
  readonly name: string;
  readonly length: number;
  /** URL of the top-down sprite, bow up. */
  readonly sprite: string;
};

/** The brief's Ship: its length and how many times it has been hit. */
export type Ship = {
  readonly id: ShipId;
  readonly length: number;
  readonly hits: number;
};

/** A ship on a board. `origin` is its top cell (vertical) or left cell (horizontal). */
export type PlacedShip = {
  readonly ship: Ship;
  readonly origin: Coord;
  readonly orientation: Orientation;
};

/** The brief's Gameboard: the ships on it and every shot it has received. */
export type Board = {
  readonly size: number;
  readonly ships: readonly PlacedShip[];
  readonly hits: readonly Coord[];
  readonly misses: readonly Coord[];
};

export type ShotOutcome = "hit" | "miss" | "sunk";

/** What one attack on a board did. `shipId` is null for a miss. */
export type ShotResult = {
  readonly outcome: ShotOutcome;
  readonly coord: Coord;
  readonly shipId: ShipId | null;
};

/** What a single cell shows on screen. */
export type CellView = "empty" | "ship" | "hit" | "miss" | "sunk";

export type PlayerId = "p1" | "p2";

export type PlayerKind = "human" | "computer";

/** The brief's Player: a human or the computer, each with its own board. */
export type Player = {
  readonly id: PlayerId;
  readonly kind: PlayerKind;
  readonly board: Board;
};

/** Against the computer, or two people sharing one device. */
export type Mode = "computer" | "twoPlayer";

export type Phase = "mode" | "placement" | "handoff" | "battle" | "over";

/** A shot as the game remembers it: who fired and what happened. */
export type Shot = ShotResult & {
  readonly by: PlayerId;
};

export type GameState = {
  readonly mode: Mode;
  readonly phase: Phase;
  /**
   * Whose turn it is to place (placement) or to fire (battle). During a
   * handoff, the player the device is being passed to.
   */
  readonly turn: PlayerId;
  readonly players: Readonly<Record<PlayerId, Player>>;
  readonly lastShot: Shot | null;
  readonly winner: PlayerId | null;
};

/**
 * Every change to the game. Randomness arrives as `seed`, created by the
 * event handler or timer that dispatches the action, so the reducer stays pure.
 */
export type GameAction =
  | {
      readonly type: "placeShip";
      readonly shipId: ShipId;
      readonly origin: Coord;
      readonly orientation: Orientation;
    }
  | { readonly type: "removeShip"; readonly shipId: ShipId }
  | { readonly type: "shuffle"; readonly seed: number }
  | { readonly type: "clear" }
  | { readonly type: "start"; readonly seed: number }
  | { readonly type: "fire"; readonly coord: Coord }
  | { readonly type: "computerFire"; readonly seed: number }
  | { readonly type: "chooseMode"; readonly mode: Mode }
  | { readonly type: "handoffDone" }
  | { readonly type: "restart" };
