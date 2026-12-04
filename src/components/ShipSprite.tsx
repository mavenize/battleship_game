import type { CSSProperties, PointerEvent } from "react";
import styles from "./ShipSprite.module.css";
import type { Coord, Orientation, ShipSpec } from "../types/game.ts";

export type ShipSpriteProps = {
  ship: ShipSpec;
  orientation: Orientation;
  /** Board cell of the bow. When set, the sprite is positioned on the board. */
  at?: Coord;
  /** Dim the sprite, for a sunk ship or one being dragged away. */
  faded?: boolean;
  /** Show the sprite as a placement preview: green if it fits, red if not. */
  preview?: "ok" | "bad";
  /** Makes the sprite a drag handle. */
  onPointerDown?: (event: PointerEvent<HTMLElement>) => void;
  className?: string;
};

/**
 * A ship image at board scale: `length` cells long and one cell wide.
 * The image is drawn bow up and turned for a horizontal ship.
 */
export function ShipSprite({
  ship,
  orientation,
  at,
  faded = false,
  preview,
  onPointerDown,
  className = "",
}: ShipSpriteProps) {
  const vars = {
    "--length": ship.length,
    ...(at ? { "--row": at.row, "--col": at.col } : {}),
  };
  return (
    <span
      className={[
        styles.sprite,
        styles[orientation],
        at ? styles.placed : "",
        faded ? styles.faded : "",
        preview === "ok" ? styles.previewOk : "",
        preview === "bad" ? styles.previewBad : "",
        onPointerDown ? styles.handle : "",
        className,
      ].join(" ")}
      onPointerDown={onPointerDown}
      // TypeScript's CSSProperties does not know custom properties (CLAUDE.md).
      style={vars as CSSProperties}
    >
      <img
        className={styles.image}
        src={ship.sprite}
        alt=""
        draggable={false}
      />
    </span>
  );
}
