import { describe, expect, it } from "vitest";
import { createShip, hitShip, isSunk } from "./ship.ts";

describe("createShip", () => {
  it("returns a ship with its id, length and no hits", () => {
    expect(createShip("frigate", 4)).toEqual({
      id: "frigate",
      length: 4,
      hits: 0,
    });
  });

  it("rejects a length that is not a positive integer", () => {
    expect(() => createShip("patrol", 0)).toThrow(RangeError);
    expect(() => createShip("patrol", 2.5)).toThrow(RangeError);
  });
});

describe("hitShip", () => {
  it("returns a new ship with one more hit", () => {
    const ship = createShip("patrol", 3);
    const hit = hitShip(ship);
    expect(hit.hits).toBe(1);
    expect(hitShip(hit).hits).toBe(2);
  });

  it("leaves the original ship unchanged", () => {
    const ship = createShip("patrol", 3);
    hitShip(ship);
    expect(ship.hits).toBe(0);
  });

  it("does not count hits past the ship's length", () => {
    let ship = createShip("patrol", 3);
    for (let i = 0; i < 5; i += 1) {
      ship = hitShip(ship);
    }
    expect(ship.hits).toBe(3);
  });
});

describe("isSunk", () => {
  it("is false until hits reach the ship's length, then true", () => {
    let ship = createShip("submarine", 4);
    for (let i = 0; i < 4; i += 1) {
      expect(isSunk(ship)).toBe(false);
      ship = hitShip(ship);
    }
    expect(isSunk(ship)).toBe(true);
  });
});
