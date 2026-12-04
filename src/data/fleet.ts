import type { ShipSpec } from "../types/game.ts";
import carrier from "../assets/ships/carrier.png";
import cruiser from "../assets/ships/cruiser.png";
import destroyer from "../assets/ships/destroyer.png";
import frigate from "../assets/ships/frigate.png";
import patrol from "../assets/ships/patrol.png";
import submarine from "../assets/ships/submarine.png";

/**
 * The six ships, in dock order: left to right, then top to bottom.
 * Lengths are measured from the design's dock against its board cells.
 * The names are ours, because the design has no labels (plan.md, Open questions).
 * Sprites are cut from the design, bow up, at the design's scale of 64 px a cell.
 */
export const FLEET: readonly ShipSpec[] = [
  { id: "patrol", name: "Patrol boat", length: 3, sprite: patrol },
  { id: "submarine", name: "Submarine", length: 4, sprite: submarine },
  { id: "frigate", name: "Frigate", length: 4, sprite: frigate },
  { id: "destroyer", name: "Destroyer", length: 5, sprite: destroyer },
  { id: "cruiser", name: "Cruiser", length: 6, sprite: cruiser },
  { id: "carrier", name: "Carrier", length: 5, sprite: carrier },
];
