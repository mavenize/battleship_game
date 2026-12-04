// @vitest-environment jsdom
import { cleanup, render } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ShotBanner } from "./ShotBanner.tsx";
import type { Shot } from "../types/game.ts";

afterEach(cleanup);

const miss: Shot = {
  by: "p1",
  outcome: "miss",
  coord: { row: 0, col: 0 },
  shipId: null,
};
const sunk: Shot = {
  by: "p2",
  outcome: "sunk",
  coord: { row: 3, col: 4 },
  shipId: "cruiser",
};

function liveText(container: HTMLElement): string {
  return container.querySelector('[aria-live="polite"]')?.textContent ?? "";
}

/** What sighted players see: everything outside the live region. */
function shownText(container: HTMLElement): string {
  return [...container.querySelectorAll('[aria-hidden="true"]')]
    .map((el) => el.textContent)
    .join(" ");
}

describe("ShotBanner", () => {
  it("shows the turn and nothing else before the first shot", () => {
    const { container } = render(
      <ShotBanner lastShot={null} turnText="Your turn" />,
    );
    expect(shownText(container).trim()).toBe("Your turn");
    expect(liveText(container)).toBe("Your turn");
  });

  it("shows MISS and who fired", () => {
    const { container } = render(
      <ShotBanner lastShot={miss} turnText="Enemy is aiming…" />,
    );
    expect(shownText(container)).toContain("MISS");
    expect(shownText(container)).toContain("You");
    expect(liveText(container)).toBe("You: MISS. Enemy is aiming…");
  });

  it("shows SUNK with the ship's name", () => {
    const { container } = render(
      <ShotBanner lastShot={sunk} turnText="Your turn" />,
    );
    expect(shownText(container)).toContain("SUNK");
    expect(shownText(container)).toContain("Cruiser");
    expect(liveText(container)).toBe("Enemy: SUNK — Cruiser sunk. Your turn");
  });

  it("names players 1 and 2 in two-player mode", () => {
    const { container } = render(
      <ShotBanner lastShot={sunk} turnText="" twoPlayer />,
    );
    expect(liveText(container)).toContain("Player 2: SUNK");
  });

  it("replaces the announcement for every new shot, even with the same text", () => {
    const { container, rerender } = render(
      <ShotBanner lastShot={miss} turnText="t" />,
    );
    const first = container.querySelector('[aria-live="polite"] p');
    rerender(
      <ShotBanner
        lastShot={{ ...miss, coord: { row: 1, col: 1 } }}
        turnText="t"
      />,
    );
    const second = container.querySelector('[aria-live="polite"] p');
    expect(second?.textContent).toBe(first?.textContent);
    expect(second).not.toBe(first);
  });
});
