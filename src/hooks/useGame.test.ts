// @vitest-environment jsdom
import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { COMPUTER_DELAY_MS, useGame } from "./useGame.ts";
import { newGame } from "../lib/game.ts";

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

/** Picks the computer, places the fleet, starts and fires the first shot. */
function startAndFire(result: { current: ReturnType<typeof useGame> }) {
  act(() => {
    result.current.dispatch({ type: "chooseMode", mode: "computer" });
  });
  act(() => {
    result.current.dispatch({ type: "shuffle", seed: 1 });
  });
  act(() => {
    result.current.dispatch({ type: "start", seed: 2 });
  });
  act(() => {
    result.current.dispatch({ type: "fire", coord: { row: 0, col: 0 } });
  });
}

function shotsOnPlayer(state: ReturnType<typeof useGame>["state"]): number {
  return (
    state.players.p1.board.hits.length + state.players.p1.board.misses.length
  );
}

describe("useGame", () => {
  it("opens on the mode choice", () => {
    const { result } = renderHook(() => useGame());
    expect(result.current.state).toEqual(newGame());
  });

  it("dispatches computerFire after the delay on the computer's turn", () => {
    const { result } = renderHook(() => useGame());
    startAndFire(result);
    expect(result.current.state.turn).toBe("p2");

    act(() => {
      vi.advanceTimersByTime(COMPUTER_DELAY_MS - 1);
    });
    expect(shotsOnPlayer(result.current.state)).toBe(0);

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(shotsOnPlayer(result.current.state)).toBe(1);
    expect(result.current.state.lastShot?.by).toBe("p2");
    expect(result.current.state.turn).toBe("p1");
  });

  it("uses a fresh seed for each computer shot", () => {
    const random = vi.spyOn(Math, "random");
    const { result } = renderHook(() => useGame());
    startAndFire(result);
    act(() => {
      vi.advanceTimersByTime(COMPUTER_DELAY_MS);
    });
    expect(random).toHaveBeenCalled();
    random.mockRestore();
  });

  it("does not fire on the player's turn", () => {
    const { result } = renderHook(() => useGame());
    act(() => {
      result.current.dispatch({ type: "chooseMode", mode: "computer" });
    });
    act(() => {
      result.current.dispatch({ type: "shuffle", seed: 1 });
    });
    act(() => {
      result.current.dispatch({ type: "start", seed: 2 });
    });
    act(() => {
      vi.advanceTimersByTime(COMPUTER_DELAY_MS * 5);
    });
    expect(shotsOnPlayer(result.current.state)).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("clears the pending timer on unmount", () => {
    const { result, unmount } = renderHook(() => useGame());
    startAndFire(result);
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
