import styles from "./IconButton.module.css";

export type IconName = "shuffle" | "trash" | "start";

export type IconButtonProps = {
  icon: IconName;
  /** Accessible name and tooltip. */
  label: string;
  onClick: () => void;
  disabled?: boolean;
};

/** A square, glowing icon button, as drawn for shuffle and trash. */
export function IconButton({
  icon,
  label,
  onClick,
  disabled = false,
}: IconButtonProps) {
  return (
    <button
      type="button"
      className={styles.button}
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
    >
      <span className={`${styles.icon} ${styles[icon]}`} aria-hidden="true" />
    </button>
  );
}
