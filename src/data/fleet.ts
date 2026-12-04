import type { ShipSpec } from "../types/game.ts";

/**
 * The six ships, in dock order: left to right, then top to bottom.
 * Lengths are measured from the design's dock against its board cells.
 * The names are ours, because the design has no labels (plan.md, Open questions).
 */
export const FLEET: readonly ShipSpec[] = [
  { id: "patrol", name: "Patrol boat", length: 3 },
  { id: "submarine", name: "Submarine", length: 4 },
  { id: "frigate", name: "Frigate", length: 4 },
  { id: "destroyer", name: "Destroyer", length: 5 },
  { id: "cruiser", name: "Cruiser", length: 6 },
  { id: "carrier", name: "Carrier", length: 5 },
];
