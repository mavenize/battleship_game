import type { Ship, ShipId } from "../types/game.ts";

/** A new, undamaged ship. */
export function createShip(id: ShipId, length: number): Ship {
  if (!Number.isInteger(length) || length < 1) {
    throw new RangeError(
      `Ship length must be a positive integer, got ${length}`,
    );
  }
  return { id, length, hits: 0 };
}

/** The ship after one more hit. A sunk ship takes no more hits. */
export function hitShip(ship: Ship): Ship {
  if (isSunk(ship)) {
    return ship;
  }
  return { ...ship, hits: ship.hits + 1 };
}

/** True once the ship has been hit as many times as it is long. */
export function isSunk(ship: Ship): boolean {
  return ship.hits >= ship.length;
}
