import { useEffect, useRef } from "react";
import styles from "./PassDeviceScreen.module.css";
import { IconButton } from "../components/IconButton.tsx";
import { PanelTitle } from "../components/PanelTitle.tsx";
import { ShotBanner } from "../components/ShotBanner.tsx";
import { copy } from "../data/copy.ts";
import type { Shot } from "../types/game.ts";

export type PassDeviceScreenProps = {
  /** The player taking the device, such as "Player 2". */
  nextPlayer: string;
  /** What they do next: place their fleet or fire. */
  next: "placement" | "battle";
  /** The shot just fired, so the player handing over sees its result. */
  lastShot: Shot | null;
  onContinue: () => void;
};

const TITLE_ID = "handoff-title";

/**
 * Shown between turns with two players on one device. It replaces both boards,
 * so neither fleet is on screen while the device changes hands.
 */
export function PassDeviceScreen({
  nextPlayer,
  next,
  lastShot,
  onContinue,
}: PassDeviceScreenProps) {
  const actionRef = useRef<HTMLDivElement>(null);

  // The board the player fired from is gone: put focus on Continue.
  useEffect(() => {
    actionRef.current?.querySelector("button")?.focus();
  }, []);

  const instruction =
    next === "placement"
      ? copy.handoff.placeNext(nextPlayer)
      : copy.handoff.fireNext(nextPlayer);

  return (
    <section className={styles.screen} aria-labelledby={TITLE_ID}>
      <PanelTitle id={TITLE_ID}>{copy.handoff.title}</PanelTitle>
      <ShotBanner lastShot={lastShot} turnText={instruction} twoPlayer />
      <p className={styles.hint}>{copy.handoff.hint}</p>
      <div ref={actionRef} className={styles.action}>
        <IconButton
          icon="start"
          label={copy.handoff.continue}
          onClick={onContinue}
        />
        {/* The button already carries this as its accessible name. */}
        <span className={styles.caption} aria-hidden="true">
          {copy.handoff.continue}
        </span>
      </div>
    </section>
  );
}
