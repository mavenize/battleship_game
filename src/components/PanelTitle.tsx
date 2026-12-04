import { useEffect, useRef } from "react";
import styles from "./PanelTitle.module.css";

export type PanelTitleProps = {
  children: string;
  /** h1 for a screen's title, h2 inside a dialog. */
  level?: 1 | 2;
  id?: string;
  /**
   * Move focus to the title when it appears, for screens with no control to
   * start on. Screen readers then announce the new screen, and Tab continues
   * from it instead of from the top of the page.
   */
  focusOnMount?: boolean;
};

/** The green stencil title, as drawn for STRATEGY PANEL. */
export function PanelTitle({
  children,
  level = 1,
  id,
  focusOnMount = false,
}: PanelTitleProps) {
  const ref = useRef<HTMLHeadingElement>(null);
  const Heading = level === 1 ? "h1" : "h2";

  useEffect(() => {
    if (focusOnMount) {
      ref.current?.focus();
    }
  }, [focusOnMount]);

  return (
    <Heading
      ref={ref}
      id={id}
      className={styles.title}
      tabIndex={focusOnMount ? -1 : undefined}
    >
      {children}
    </Heading>
  );
}
