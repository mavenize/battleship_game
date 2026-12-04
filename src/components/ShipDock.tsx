import styles from "./ShipDock.module.css";
import { ShipSprite } from "./ShipSprite.tsx";
import type { ShipId, ShipSpec } from "../types/game.ts";

export type ShipDockProps = {
  /** The whole fleet, in dock order. */
  fleet: readonly ShipSpec[];
  /** Ships already on the board. Their slots stay, empty, so the dock never reflows. */
  placed: readonly ShipId[];
  label: string;
};

/** The ships still to place, in the design's two columns. */
export function ShipDock({ fleet, placed, label }: ShipDockProps) {
  return (
    <ul className={styles.dock} aria-label={label}>
      {fleet.map((ship) => {
        const isPlaced = placed.includes(ship.id);
        return (
          <li
            key={ship.id}
            className={`${styles.slot} ${isPlaced ? styles.empty : ""}`}
            aria-hidden={isPlaced || undefined}
          >
            <ShipSprite ship={ship} orientation="vertical" />
            <span className="visually-hidden">{ship.name}</span>
          </li>
        );
      })}
    </ul>
  );
}
