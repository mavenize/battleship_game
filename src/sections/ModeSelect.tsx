import { useEffect, useRef } from "react";
import styles from "./ModeSelect.module.css";
import { PanelTitle } from "../components/PanelTitle.tsx";
import { copy } from "../data/copy.ts";
import type { Mode } from "../types/game.ts";

export type ModeSelectProps = {
  onChoose: (mode: Mode) => void;
};

const TITLE_ID = "mode-title";

const OPTIONS: readonly { mode: Mode; label: string }[] = [
  { mode: "computer", label: copy.mode.vsComputer },
  { mode: "twoPlayer", label: copy.mode.twoPlayer },
];

/** The opening screen: play the computer, or two people on one device. */
export function ModeSelect({ onChoose }: ModeSelectProps) {
  const firstRef = useRef<HTMLButtonElement>(null);

  // The only thing to do here is choose, so start keyboard focus on it.
  useEffect(() => {
    firstRef.current?.focus();
  }, []);

  return (
    <section className={styles.screen} aria-labelledby={TITLE_ID}>
      <PanelTitle id={TITLE_ID}>{copy.mode.title}</PanelTitle>
      <div className={styles.options}>
        {OPTIONS.map((option, index) => (
          <button
            key={option.mode}
            ref={index === 0 ? firstRef : undefined}
            type="button"
            className={styles.option}
            onClick={() => onChoose(option.mode)}
          >
            {option.label}
          </button>
        ))}
      </div>
    </section>
  );
}
