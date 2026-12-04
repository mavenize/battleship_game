import type { PointerEvent } from "react";
import styles from "./ShipDock.module.css";
import { ShipSprite } from "./ShipSprite.tsx";
import { copy } from "../data/copy.ts";
import type { ShipId, ShipSpec } from "../types/game.ts";

export type ShipDockProps = {
  /** The whole fleet, in dock order. */
  fleet: readonly ShipSpec[];
  /** Ships already on the board. Their slots stay, empty, so the dock never reflows. */
  placed: readonly ShipId[];
  label: string;
  /** The ship being moved, shown faded in its slot. */
  carrying?: ShipId | null;
  /** Pointer pressed on a ship: the start of a drag or a tap. */
  onShipPointerDown?: (
    ship: ShipSpec,
    event: PointerEvent<HTMLElement>,
  ) => void;
  /** A ship chosen from the keyboard. */
  onShipPick?: (ship: ShipSpec) => void;
};

/** The ships still to place, in the design's two columns. */
export function ShipDock({
  fleet,
  placed,
  label,
  carrying = null,
  onShipPointerDown,
  onShipPick,
}: ShipDockProps) {
  return (
    <ul className={styles.dock} aria-label={label}>
      {fleet.map((ship) => {
        const isPlaced = placed.includes(ship.id);
        return (
          <li
            key={ship.id}
            className={`${styles.slot} ${isPlaced ? styles.empty : ""}`}
          >
            <button
              type="button"
              className={styles.ship}
              aria-label={copy.strategy.dockShip(ship.name, ship.length)}
              data-dock-ship={ship.id}
              disabled={isPlaced}
              onPointerDown={(event) => onShipPointerDown?.(ship, event)}
              onClick={(event) => {
                // Pointer taps are handled on pointerdown; detail is 0 for Enter and Space.
                if (event.detail === 0) {
                  onShipPick?.(ship);
                }
              }}
            >
              <ShipSprite
                ship={ship}
                orientation="vertical"
                faded={carrying === ship.id}
              />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
