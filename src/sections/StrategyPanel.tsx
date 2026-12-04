import styles from "./StrategyPanel.module.css";
import { Board } from "../components/Board.tsx";
import { IconButton } from "../components/IconButton.tsx";
import { PanelTitle } from "../components/PanelTitle.tsx";
import { ShipDock } from "../components/ShipDock.tsx";
import { ShipSprite } from "../components/ShipSprite.tsx";
import { copy } from "../data/copy.ts";
import { FLEET } from "../data/fleet.ts";
import { isFleetComplete } from "../lib/game.ts";
import type { Board as BoardData } from "../types/game.ts";

export type StrategyPanelProps = {
  board: BoardData;
  onShuffle: () => void;
  onClear: () => void;
  onStart: () => void;
};

const TITLE_ID = "strategy-title";
const HELP_ID = "strategy-help";

/** The designed screen: place the fleet, then start the battle. */
export function StrategyPanel({
  board,
  onShuffle,
  onClear,
  onStart,
}: StrategyPanelProps) {
  const ready = isFleetComplete(board);
  const placedIds = board.ships.map((placed) => placed.ship.id);

  return (
    <section className={styles.panel} aria-labelledby={TITLE_ID}>
      <div className={styles.title}>
        <PanelTitle id={TITLE_ID}>{copy.strategy.title}</PanelTitle>
      </div>

      <div className={styles.dock}>
        <ShipDock
          fleet={FLEET}
          placed={placedIds}
          label={copy.strategy.dockLabel}
        />
      </div>

      <div className={styles.board} aria-describedby={HELP_ID}>
        <Board board={board} mode="place" label={copy.strategy.boardLabel}>
          {board.ships.map((placed) => {
            const spec = FLEET.find((s) => s.id === placed.ship.id);
            return spec ? (
              <ShipSprite
                key={spec.id}
                ship={spec}
                orientation={placed.orientation}
                at={placed.origin}
              />
            ) : null;
          })}
        </Board>
      </div>

      <div className={styles.buttons}>
        <IconButton
          icon="shuffle"
          label={copy.strategy.shuffle}
          onClick={onShuffle}
        />
        <IconButton
          icon="trash"
          label={copy.strategy.clear}
          onClick={onClear}
        />
        <IconButton
          icon="start"
          label={copy.strategy.start}
          onClick={onStart}
          disabled={!ready}
        />
      </div>

      <p id={HELP_ID} className="visually-hidden">
        {copy.strategy.instructions}
      </p>
      <p className="visually-hidden" aria-live="polite">
        {ready ? copy.strategy.fleetReady : ""}
      </p>
    </section>
  );
}
