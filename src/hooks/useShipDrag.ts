import {
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
} from "react";
import { copy } from "../data/copy.ts";
import { canPlace, cellsFor, findShip, shipAt } from "../lib/gameboard.ts";
import { FLEET } from "../data/fleet.ts";
import type {
  Board,
  Coord,
  Orientation,
  ShipId,
  ShipSpec,
} from "../types/game.ts";

/** How far a pointer must move before a press becomes a drag. */
const DRAG_THRESHOLD_PX = 6;

export type CarrySource = "dock" | "board";

/** A ship the player is moving, by pointer or by keyboard (or tap-to-place). */
export type Carry = {
  readonly ship: ShipSpec;
  readonly source: CarrySource;
  readonly orientation: Orientation;
  readonly input: "pointer" | "keyboard";
  /** Which cell of the ship the pointer holds, counted from the bow. */
  readonly grab: number;
  /** The bow cell the ship would drop on, or null when off the board. */
  readonly target: Coord | null;
  readonly pointer: { readonly x: number; readonly y: number } | null;
  readonly start: { readonly x: number; readonly y: number } | null;
  /** Pointer only: true once the pointer has moved past the drag threshold. */
  readonly dragging: boolean;
};

type Options = {
  board: Board;
  gridRef: RefObject<HTMLDivElement | null>;
  onPlace: (shipId: ShipId, origin: Coord, orientation: Orientation) => void;
  onRemove: (shipId: ShipId) => void;
};

function flip(orientation: Orientation): Orientation {
  return orientation === "horizontal" ? "vertical" : "horizontal";
}

function specFor(id: ShipId): ShipSpec | undefined {
  return FLEET.find((ship) => ship.id === id);
}

/**
 * Local placement state for the Strategy Panel: dragging ships from the dock
 * or around the board with Pointer Events, rotating them, and the keyboard
 * route that does the same without a pointer. Only a valid drop reaches the
 * game, through `onPlace` or `onRemove`.
 */
export function useShipDrag({ board, gridRef, onPlace, onRemove }: Options) {
  const [carry, setCarry] = useState<Carry | null>(null);
  const [message, setMessage] = useState("");
  /** Removes the window listeners of a pointer drag in progress. */
  const detachRef = useRef<(() => void) | null>(null);

  // Never leave window listeners behind when the panel unmounts mid-drag.
  useEffect(() => () => detachRef.current?.(), []);

  function focusCell(coord: Coord) {
    gridRef.current
      ?.querySelector<HTMLElement>(
        `[data-row="${coord.row}"][data-col="${coord.col}"]`,
      )
      ?.focus();
  }

  /** The board cell under a viewport point, or null when off the board. */
  function cellAt(x: number, y: number): Coord | null {
    const rect = gridRef.current?.getBoundingClientRect();
    if (!rect || x < rect.left || y < rect.top) {
      return null;
    }
    const size = rect.width / board.size;
    const cell = {
      row: Math.floor((y - rect.top) / size),
      col: Math.floor((x - rect.left) / size),
    };
    return cell.row < board.size && cell.col < board.size ? cell : null;
  }

  /** The bow cell when `held` is the ship's `grab`-th cell. */
  function originFor(held: Coord, grab: number, orientation: Orientation) {
    return orientation === "horizontal"
      ? { row: held.row, col: held.col - grab }
      : { row: held.row - grab, col: held.col };
  }

  function fits(c: Carry, origin: Coord | null): boolean {
    return origin !== null && canPlace(board, c.ship, origin, c.orientation);
  }

  /** Drops the carried ship at `origin` if it fits, or says why not. */
  function drop(c: Carry, origin: Coord) {
    if (!fits(c, origin)) {
      setMessage(copy.strategy.cannotPlace);
      return;
    }
    onPlace(c.ship.id, origin, c.orientation);
    setMessage(copy.strategy.shipPlaced(c.ship.name));
    setCarry(null);
  }

  /** Turns a placed ship about its bow, if it still fits. */
  function rotatePlaced(id: ShipId) {
    const placed = findShip(board, id);
    const spec = specFor(id);
    if (!placed || !spec) {
      return;
    }
    const orientation = flip(placed.orientation);
    if (canPlace(board, spec, placed.origin, orientation)) {
      onPlace(id, placed.origin, orientation);
      setMessage(copy.strategy.shipPlaced(spec.name));
    } else {
      setMessage(copy.strategy.cannotPlace);
    }
  }

  function returnToDock(id: ShipId) {
    const spec = specFor(id);
    onRemove(id);
    if (spec) {
      setMessage(copy.strategy.shipReturned(spec.name));
    }
  }

  /** Keyboard or tap: hold the ship and move it with focus or a tap on a cell. */
  function pickUp(ship: ShipSpec, source: CarrySource) {
    const placed = findShip(board, ship.id);
    const target = placed?.origin ?? { row: 0, col: 0 };
    setCarry({
      ship,
      source,
      orientation: placed?.orientation ?? "vertical",
      input: "keyboard",
      grab: 0,
      target,
      pointer: null,
      start: null,
      dragging: false,
    });
    setMessage(copy.strategy.keyboardPlacing(ship.name));
    focusCell(target);
  }

  function cancel() {
    if (carry?.input === "keyboard" && carry.source === "dock") {
      document
        .querySelector<HTMLElement>(`[data-dock-ship="${carry.ship.id}"]`)
        ?.focus();
    }
    setCarry(null);
  }

  /**
   * Pointer pressed on a ship in the dock or on the board. Listens on the
   * window from this moment, so a fast tap's pointerup is never missed.
   */
  function pointerDown(
    ship: ShipSpec,
    source: CarrySource,
    event: ReactPointerEvent<HTMLElement>,
  ) {
    if (event.button !== 0) {
      return;
    }
    event.preventDefault();
    detachRef.current?.();
    const placed = findShip(board, ship.id);
    const orientation = placed?.orientation ?? "vertical";
    // Hold the ship by the cell under the pointer, so it does not jump.
    const rect = event.currentTarget.getBoundingClientRect();
    const fraction =
      orientation === "horizontal"
        ? (event.clientX - rect.left) / rect.width
        : (event.clientY - rect.top) / rect.height;
    const grab = Math.min(
      ship.length - 1,
      Math.max(0, Math.floor(fraction * ship.length)),
    );
    const start = { x: event.clientX, y: event.clientY };
    let session: Carry = {
      ship,
      source,
      orientation,
      input: "pointer",
      grab,
      target: null,
      pointer: start,
      start,
      dragging: false,
    };
    setCarry(session);

    function update(next: Carry) {
      session = next;
      setCarry(next);
    }

    function targetAt(point: { x: number; y: number }, o: Orientation) {
      const held = cellAt(point.x, point.y);
      return held ? originFor(held, grab, o) : null;
    }

    function move(e: PointerEvent) {
      const pointer = { x: e.clientX, y: e.clientY };
      update({
        ...session,
        pointer,
        dragging:
          session.dragging ||
          Math.hypot(pointer.x - start.x, pointer.y - start.y) >
            DRAG_THRESHOLD_PX,
        target: targetAt(pointer, session.orientation),
      });
    }

    function up(e: PointerEvent) {
      detach();
      const c = session;
      setCarry(null);
      if (!c.dragging) {
        // A press without a drag: rotate a placed ship, or pick up a dock
        // ship so a tap on a cell places it.
        if (c.source === "board") {
          rotatePlaced(c.ship.id);
        } else {
          pickUp(c.ship, "dock");
        }
        return;
      }
      const target = targetAt({ x: e.clientX, y: e.clientY }, c.orientation);
      if (target) {
        drop(c, target);
      } else if (c.source === "board") {
        returnToDock(c.ship.id);
      }
    }

    function key(e: globalThis.KeyboardEvent) {
      if (e.key === "r" || e.key === "R") {
        e.preventDefault();
        const next = flip(session.orientation);
        update({
          ...session,
          orientation: next,
          target: session.pointer ? targetAt(session.pointer, next) : null,
        });
      } else if (e.key === "Escape") {
        stop();
      }
    }

    function stop() {
      detach();
      setCarry(null);
    }

    function detach() {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", stop);
      window.removeEventListener("keydown", key);
      detachRef.current = null;
    }

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", stop);
    window.addEventListener("keydown", key);
    detachRef.current = detach;
  }

  /**
   * A board cell was pressed: drop a held ship there, or, from the keyboard,
   * pick up the ship on it. Pointer presses on ships are handled by the
   * sprites, so a pointer click on a cell never picks a ship up. On touch
   * screens that click can land on a cell after a tap has rotated a ship.
   */
  function cellPress(coord: Coord, viaKeyboard: boolean) {
    if (carry?.input === "keyboard") {
      drop(carry, coord);
      return;
    }
    if (!viaKeyboard) {
      return;
    }
    const placed = shipAt(board, coord);
    const spec = placed && specFor(placed.ship.id);
    if (spec) {
      pickUp(spec, "board");
    }
  }

  /** Keyboard focus moved to a cell: a held ship follows it. */
  function cellFocus(coord: Coord) {
    if (carry?.input === "keyboard") {
      setCarry({ ...carry, target: coord });
    }
  }

  /** R, Delete and Escape on a board cell. Arrows and Enter are handled by Board. */
  function cellKeyDown(event: KeyboardEvent<HTMLElement>, coord: Coord) {
    const key = event.key;
    if (key === "r" || key === "R") {
      event.preventDefault();
      if (carry?.input === "keyboard") {
        setCarry({ ...carry, orientation: flip(carry.orientation) });
      } else {
        const placed = shipAt(board, coord);
        if (placed) {
          rotatePlaced(placed.ship.id);
        }
      }
    } else if (key === "Escape" && carry) {
      event.preventDefault();
      cancel();
    } else if ((key === "Delete" || key === "Backspace") && !carry) {
      const placed = shipAt(board, coord);
      if (placed) {
        event.preventDefault();
        returnToDock(placed.ship.id);
      }
    }
  }

  const showPreview =
    carry !== null &&
    carry.target !== null &&
    (carry.input === "keyboard" || carry.dragging);
  const preview =
    showPreview && carry.target
      ? {
          cells: cellsFor(
            carry.ship.length,
            carry.target,
            carry.orientation,
          ).filter(
            (cell) =>
              cell.row >= 0 &&
              cell.col >= 0 &&
              cell.row < board.size &&
              cell.col < board.size,
          ),
          valid: fits(carry, carry.target),
        }
      : null;

  return {
    carry,
    preview,
    message,
    pickUp,
    pointerDown,
    cellPress,
    cellFocus,
    cellKeyDown,
  };
}
