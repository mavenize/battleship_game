import { useRef, type CSSProperties } from "react";
import styles from "./StrategyPanel.module.css";
import { Board } from "../components/Board.tsx";
import { IconButton } from "../components/IconButton.tsx";
import { PanelTitle } from "../components/PanelTitle.tsx";
import { ShipDock } from "../components/ShipDock.tsx";
import { ShipSprite } from "../components/ShipSprite.tsx";
import { copy } from "../data/copy.ts";
import { FLEET } from "../data/fleet.ts";
import { useShipDrag } from "../hooks/useShipDrag.ts";
import { isFleetComplete } from "../lib/game.ts";
import type {
  Board as BoardData,
  Coord,
  Orientation,
  ShipId,
} from "../types/game.ts";

export type StrategyPanelProps = {
  board: BoardData;
  onPlaceShip: (
    shipId: ShipId,
    origin: Coord,
    orientation: Orientation,
  ) => void;
  onRemoveShip: (shipId: ShipId) => void;
  onShuffle: () => void;
  onClear: () => void;
  onStart: () => void;
};

const TITLE_ID = "strategy-title";
const HELP_ID = "strategy-help";

/** The designed screen: place the fleet, then start the battle. */
export function StrategyPanel({
  board,
  onPlaceShip,
  onRemoveShip,
  onShuffle,
  onClear,
  onStart,
}: StrategyPanelProps) {
  const gridRef = useRef<HTMLDivElement>(null);
  const drag = useShipDrag({
    board,
    gridRef,
    onPlace: onPlaceShip,
    onRemove: onRemoveShip,
  });
  const { carry, preview } = drag;
  const ready = isFleetComplete(board);
  const placedIds = board.ships.map((placed) => placed.ship.id);
  const showGhost =
    carry?.input === "pointer" &&
    carry.dragging &&
    carry.target === null &&
    carry.pointer !== null;

  return (
    <section className={styles.panel} aria-labelledby={TITLE_ID}>
      <div className={styles.title}>
        <PanelTitle id={TITLE_ID} focusOnMount>
          {copy.strategy.title}
        </PanelTitle>
      </div>

      <div className={styles.dock}>
        <ShipDock
          fleet={FLEET}
          placed={placedIds}
          label={copy.strategy.dockLabel}
          carrying={carry?.source === "dock" ? carry.ship.id : null}
          onShipPointerDown={(ship, event) =>
            drag.pointerDown(ship, "dock", event)
          }
          onShipPick={(ship) => drag.pickUp(ship, "dock")}
        />
      </div>

      <div className={styles.board} aria-describedby={HELP_ID}>
        <Board
          board={board}
          mode="place"
          label={copy.strategy.boardLabel}
          gridRef={gridRef}
          preview={preview}
          onCellPress={drag.cellPress}
          onCellFocus={drag.cellFocus}
          onCellKeyDown={drag.cellKeyDown}
        >
          {board.ships.map((placed) => {
            const spec = FLEET.find((s) => s.id === placed.ship.id);
            return spec ? (
              <ShipSprite
                key={spec.id}
                ship={spec}
                orientation={placed.orientation}
                at={placed.origin}
                faded={
                  carry?.ship.id === spec.id &&
                  (carry.input === "keyboard" || carry.dragging)
                }
                onPointerDown={(event) =>
                  drag.pointerDown(spec, "board", event)
                }
              />
            ) : null;
          })}
          {carry && carry.target && preview ? (
            <ShipSprite
              ship={carry.ship}
              orientation={carry.orientation}
              at={carry.target}
              preview={preview.valid ? "ok" : "bad"}
            />
          ) : null}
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

      {showGhost && carry.pointer ? (
        <div
          className={`${styles.ghost} ${styles[carry.orientation]}`}
          // TypeScript's CSSProperties does not know custom properties (CLAUDE.md).
          style={
            {
              "--x": `${carry.pointer.x}px`,
              "--y": `${carry.pointer.y}px`,
              "--grab": carry.grab,
            } as CSSProperties
          }
          aria-hidden="true"
        >
          <ShipSprite ship={carry.ship} orientation={carry.orientation} />
        </div>
      ) : null}

      <p id={HELP_ID} className="visually-hidden">
        {copy.strategy.instructions}
      </p>
      <p className="visually-hidden" aria-live="polite">
        {drag.message || (ready ? copy.strategy.fleetReady : "")}
      </p>
    </section>
  );
}
