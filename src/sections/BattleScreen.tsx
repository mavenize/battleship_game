import { useEffect, useRef } from "react";
import styles from "./BattleScreen.module.css";
import { Board } from "../components/Board.tsx";
import { PanelTitle } from "../components/PanelTitle.tsx";
import { ShipSprite } from "../components/ShipSprite.tsx";
import { ShotBanner } from "../components/ShotBanner.tsx";
import { copy } from "../data/copy.ts";
import { FLEET } from "../data/fleet.ts";
import { isSunk } from "../lib/ship.ts";
import type { Board as BoardData, Coord, Shot } from "../types/game.ts";

export type BattleScreenProps = {
  /** The shooting player's own fleet, with the other side's shots on it. */
  ownBoard: BoardData;
  /** The other side's waters, where the shooting player fires. */
  targetBoard: BoardData;
  lastShot: Shot | null;
  turnText: string;
  /** True while the shooting player may not fire. */
  locked: boolean;
  onFire: (coord: Coord) => void;
  twoPlayer?: boolean;
};

const TITLE_ID = "battle-title";

/** Sprites for the ships on a board, all of them or only the sunk ones. */
function sprites(board: BoardData, onlySunk: boolean) {
  return board.ships
    .filter((placed) => !onlySunk || isSunk(placed.ship))
    .map((placed) => {
      const spec = FLEET.find((s) => s.id === placed.ship.id);
      return spec ? (
        <ShipSprite
          key={spec.id}
          ship={spec}
          orientation={placed.orientation}
          at={placed.origin}
          faded={isSunk(placed.ship)}
        />
      ) : null;
    });
}

/** The battle: the enemy's waters large in the centre, your fleet small on the left. */
export function BattleScreen({
  ownBoard,
  targetBoard,
  lastShot,
  turnText,
  locked,
  onFire,
  twoPlayer = false,
}: BattleScreenProps) {
  const targetRef = useRef<HTMLDivElement>(null);

  // The Start button that brought the player here is gone: put keyboard
  // focus on the enemy board, ready to fire.
  useEffect(() => {
    targetRef.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  }, []);

  return (
    <section className={styles.screen} aria-labelledby={TITLE_ID}>
      <div className={styles.title}>
        <PanelTitle id={TITLE_ID}>{copy.battle.title}</PanelTitle>
      </div>

      <div className={styles.side}>
        <h2 className={styles.ownLabel}>{copy.battle.ownBoardLabel}</h2>
        <div className={styles.ownBoard}>
          <Board board={ownBoard} mode="own" label={copy.battle.ownBoardLabel}>
            {sprites(ownBoard, false)}
          </Board>
        </div>
      </div>

      <div className={styles.banner}>
        <ShotBanner
          lastShot={lastShot}
          turnText={turnText}
          twoPlayer={twoPlayer}
        />
      </div>

      <div className={styles.target}>
        <Board
          board={targetBoard}
          mode="target"
          label={copy.battle.targetBoardLabel}
          locked={locked}
          onFire={onFire}
          gridRef={targetRef}
        >
          {sprites(targetBoard, true)}
        </Board>
      </div>
    </section>
  );
}
