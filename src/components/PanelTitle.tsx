import styles from "./PanelTitle.module.css";

export type PanelTitleProps = {
  children: string;
  /** h1 for a screen's title, h2 inside a dialog. */
  level?: 1 | 2;
  id?: string;
};

/** The green stencil title, as drawn for STRATEGY PANEL. */
export function PanelTitle({ children, level = 1, id }: PanelTitleProps) {
  const Heading = level === 1 ? "h1" : "h2";
  return (
    <Heading id={id} className={styles.title}>
      {children}
    </Heading>
  );
}
