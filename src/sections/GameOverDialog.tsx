import { useEffect, useRef, type SyntheticEvent } from "react";
import styles from "./GameOverDialog.module.css";
import { IconButton } from "../components/IconButton.tsx";
import { PanelTitle } from "../components/PanelTitle.tsx";
import { copy, playerName } from "../data/copy.ts";
import type { PlayerId } from "../types/game.ts";

export type GameOverDialogProps = {
  winner: PlayerId;
  /** Against the computer, p1 is always the person at the screen. */
  twoPlayer: boolean;
  onPlayAgain: () => void;
};

const TITLE_ID = "game-over-title";
const DETAIL_ID = "game-over-detail";

/** A modal over the battle view that names the winner and starts a new game. */
export function GameOverDialog({
  winner,
  twoPlayer,
  onPlayAgain,
}: GameOverDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // showModal() makes the battle view inert and moves focus to Play again.
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) {
      return;
    }
    dialog.showModal();
    return () => dialog.close();
  }, []);

  // The game is over, so Escape has nothing to go back to: Play again is the way on.
  const keepOpen = (event: SyntheticEvent) => event.preventDefault();

  const name = playerName(winner, twoPlayer);
  const title = twoPlayer
    ? copy.gameOver.playerWins(name)
    : winner === "p1"
      ? copy.gameOver.win
      : copy.gameOver.lose;
  const detail = twoPlayer
    ? copy.gameOver.playerWinsDetail(name)
    : winner === "p1"
      ? copy.gameOver.winDetail
      : copy.gameOver.loseDetail;

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={TITLE_ID}
      aria-describedby={DETAIL_ID}
      onCancel={keepOpen}
    >
      <PanelTitle level={2} id={TITLE_ID}>
        {title}
      </PanelTitle>
      <p id={DETAIL_ID} className={styles.detail}>
        {detail}
      </p>
      <div className={styles.action}>
        <IconButton
          icon="start"
          label={copy.gameOver.playAgain}
          onClick={onPlayAgain}
        />
        {/* The button already carries this as its accessible name. */}
        <span className={styles.caption} aria-hidden="true">
          {copy.gameOver.playAgain}
        </span>
      </div>
    </dialog>
  );
}
