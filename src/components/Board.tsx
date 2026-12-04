import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import styles from "./Board.module.css";
import { copy } from "../data/copy.ts";
import { cellView, isShot } from "../lib/gameboard.ts";
import type { Board as BoardData, Coord } from "../types/game.ts";

/**
 * place: the Strategy Panel, ships shown, cells pressable.
 * own: the player's fleet during battle, ships shown, read only.
 * target: the enemy's waters, ships hidden until sunk, cells fire.
 */
export type BoardMode = "place" | "own" | "target";

export type BoardProps = {
  board: BoardData;
  mode: BoardMode;
  /** Accessible name for the whole board. */
  label: string;
  /** Target mode: called with an open cell the player fires on. */
  onFire?: (coord: Coord) => void;
  /** Target mode: true while the player may not fire (the enemy's turn). */
  locked?: boolean;
  /** Place mode: called when a cell is pressed. */
  onCellPress?: (coord: Coord) => void;
  /** Drawn over the cells, such as ship sprites. */
  children?: ReactNode;
};

const KEY_STEP: Record<string, Coord> = {
  ArrowUp: { row: -1, col: 0 },
  ArrowDown: { row: 1, col: 0 },
  ArrowLeft: { row: 0, col: -1 },
  ArrowRight: { row: 0, col: 1 },
};

function clamp(value: number, size: number): number {
  return Math.min(size - 1, Math.max(0, value));
}

/** A board of BOARD_SIZE x BOARD_SIZE cells, with hit, miss and sunk markers. */
export function Board({
  board,
  mode,
  label,
  onFire,
  locked = false,
  onCellPress,
  children,
}: BoardProps) {
  const [focus, setFocus] = useState<Coord>({ row: 0, col: 0 });
  const cellsRef = useRef<HTMLDivElement>(null);
  const interactive = mode !== "own";
  const revealShips = mode !== "target";

  function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
    const step = KEY_STEP[event.key];
    let next: Coord | null = null;
    if (step) {
      next = {
        row: clamp(focus.row + step.row, board.size),
        col: clamp(focus.col + step.col, board.size),
      };
    } else if (event.key === "Home") {
      next = { row: focus.row, col: 0 };
    } else if (event.key === "End") {
      next = { row: focus.row, col: board.size - 1 };
    }
    if (!next) {
      return;
    }
    event.preventDefault();
    setFocus(next);
    cellsRef.current
      ?.querySelector<HTMLElement>(
        `[data-row="${next.row}"][data-col="${next.col}"]`,
      )
      ?.focus();
  }

  function press(coord: Coord) {
    if (mode === "target") {
      if (!locked && onFire && !isShot(board, coord)) {
        onFire(coord);
      }
    } else if (mode === "place") {
      onCellPress?.(coord);
    }
  }

  const cells: ReactNode[] = [];
  for (let row = 0; row < board.size; row += 1) {
    for (let col = 0; col < board.size; col += 1) {
      const coord = { row, col };
      const view = cellView(board, coord, revealShips);
      const name = copy.board.cell(row, col, view);
      const className = `${styles.cell} ${styles[view]}`;
      const key = `${row}-${col}`;

      if (!interactive) {
        cells.push(
          <span key={key} role="img" aria-label={name} className={className} />,
        );
        continue;
      }

      const unavailable = mode === "target" && (locked || isShot(board, coord));
      cells.push(
        <button
          key={key}
          type="button"
          className={className}
          aria-label={name}
          aria-disabled={unavailable || undefined}
          tabIndex={focus.row === row && focus.col === col ? 0 : -1}
          data-row={row}
          data-col={col}
          onFocus={() => setFocus(coord)}
          onClick={() => press(coord)}
        />,
      );
    }
  }

  return (
    <div
      className={`${styles.frame} ${styles[mode]} ${locked ? styles.locked : ""}`}
      // TypeScript's CSSProperties does not know custom properties (CLAUDE.md).
      style={{ "--board-cells": board.size } as CSSProperties}
    >
      <div
        ref={cellsRef}
        className={styles.grid}
        role="group"
        aria-label={label}
        onKeyDown={interactive ? moveFocus : undefined}
      >
        {cells}
      </div>
      {children ? <div className={styles.overlay}>{children}</div> : null}
    </div>
  );
}
