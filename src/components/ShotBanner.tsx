import styles from "./ShotBanner.module.css";
import { copy, playerName } from "../data/copy.ts";
import { FLEET } from "../data/fleet.ts";
import type { Shot } from "../types/game.ts";

export type ShotBannerProps = {
  /** The last shot fired by either side, or null before the first. */
  lastShot: Shot | null;
  /** Whose turn it is, already worded, such as "Your turn: pick a square". */
  turnText: string;
  /** True in two-player mode, where players are named Player 1 and 2. */
  twoPlayer?: boolean;
};

/** Reports the last shot as HIT, MISS or SUNK, and whose turn it is. */
export function ShotBanner({
  lastShot,
  turnText,
  twoPlayer = false,
}: ShotBannerProps) {
  const shooter = lastShot ? playerName(lastShot.by, twoPlayer) : null;
  const shipName =
    FLEET.find((ship) => ship.id === lastShot?.shipId)?.name ?? null;
  const sentence =
    lastShot && shooter
      ? copy.battle.shot(shooter, lastShot.outcome, shipName)
      : null;
  // A new key per shot, so the same result twice in a row is announced twice.
  const shotKey = lastShot
    ? `${lastShot.by}-${lastShot.coord.row}-${lastShot.coord.col}`
    : "none";

  return (
    <div className={styles.banner}>
      <div className={styles.result} aria-hidden="true">
        {lastShot ? (
          <>
            <span
              key={shotKey}
              className={`${styles.word} ${styles[lastShot.outcome]}`}
            >
              {copy.battle.outcomeWord(lastShot.outcome)}
            </span>
            <span className={styles.detail}>
              {shooter}
              {lastShot.outcome === "sunk" && shipName ? ` · ${shipName}` : ""}
            </span>
          </>
        ) : null}
      </div>
      <p className={styles.turn} aria-hidden="true">
        {turnText}
      </p>
      <div className="visually-hidden" aria-live="polite" aria-atomic="true">
        <p key={shotKey}>
          {sentence ? `${sentence}. ` : ""}
          {turnText}
        </p>
      </div>
    </div>
  );
}
