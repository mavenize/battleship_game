import { describe, expect, it } from "vitest";
import { createRng, newSeed, pick } from "./random.ts";

function take(seed: number, count: number): number[] {
  const rng = createRng(seed);
  return Array.from({ length: count }, () => rng.next());
}

describe("createRng", () => {
  it("returns the same sequence for the same seed", () => {
    expect(take(42, 20)).toEqual(take(42, 20));
  });

  it("returns a different sequence for a different seed", () => {
    expect(take(42, 20)).not.toEqual(take(43, 20));
  });

  it("returns floats in [0, 1)", () => {
    for (const value of take(7, 1000)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it("int(max) returns integers in [0, max) and reaches both ends", () => {
    const rng = createRng(1);
    const seen = new Set<number>();
    for (let i = 0; i < 1000; i += 1) {
      const value = rng.int(5);
      expect(Number.isInteger(value)).toBe(true);
      seen.add(value);
    }
    expect([...seen].sort()).toEqual([0, 1, 2, 3, 4]);
  });
});

describe("pick", () => {
  it("returns an element of the list", () => {
    const rng = createRng(3);
    const items = ["a", "b", "c"];
    for (let i = 0; i < 50; i += 1) {
      expect(items).toContain(pick(rng, items));
    }
  });

  it("throws on an empty list", () => {
    expect(() => pick(createRng(3), [])).toThrow(RangeError);
  });
});

describe("newSeed", () => {
  it("returns a 32-bit unsigned integer", () => {
    const seed = newSeed();
    expect(Number.isInteger(seed)).toBe(true);
    expect(seed).toBeGreaterThanOrEqual(0);
    expect(seed).toBeLessThan(2 ** 32);
  });
});
