import { describe, expect, it } from "vitest";
import { positionJauge } from "./jauge";

describe("positionJauge", () => {
  it.each([
    [0, 50],
    [-20, 30],
    [20, 70],
    [-50, 0],
    [50, 100],
    [-80, 0], // hors de la jauge : collé au bord
    [300, 100],
  ])("écart de %d %% : %d", (ecart, position) => {
    expect(positionJauge(ecart)).toBe(position);
  });
});
