import { describe, expect, it } from "vitest";
import { createLayout, getComposition } from "../src/lib/layout";

const customOptions = {
  mode: "custom" as const,
  direction: "vertical" as const,
  count: 7,
  format: "portrait" as const,
  rows: 1,
  fitMode: "cover" as const,
};

describe("createLayout", () => {
  it("splits a 7560 by 1080 panorama into seven exact square panels", () => {
    const layout = createLayout(7560, 1080, customOptions);

    expect(layout.panels).toHaveLength(7);
    expect(layout.panels.map(({ width, height }) => [width, height])).toEqual(
      Array.from({ length: 7 }, () => [1080, 1080]),
    );
    expect(layout.panels[6].x + layout.panels[6].width).toBe(7560);
  });

  it("distributes remainder pixels without losing source rows", () => {
    const layout = createLayout(7560, 1080, { ...customOptions, direction: "horizontal" });

    expect(layout.panels.map(({ height }) => height)).toEqual([155, 155, 154, 154, 154, 154, 154]);
    expect(layout.panels.reduce((total, panel) => total + panel.height, 0)).toBe(1080);
  });

  it.each([
    ["portrait", 1350],
    ["tall", 1440],
    ["square", 1080],
    ["landscape", 566],
  ] as const)("creates same-sized %s carousel slides", (format, height) => {
    const layout = createLayout(7560, 1080, {
      ...customOptions,
      mode: "carousel",
      format,
    });

    expect(layout.panels).toHaveLength(7);
    expect(layout.panels.every((panel) => panel.width === 1080 && panel.height === height)).toBe(true);
  });

  it("numbers profile grid tiles in reverse visual order for posting", () => {
    const layout = createLayout(3000, 3000, {
      ...customOptions,
      mode: "profile-grid",
      rows: 3,
    });

    expect(layout.panels).toHaveLength(9);
    expect(layout.panels[0]).toMatchObject({ row: 2, column: 2, x: 2160, y: 2880 });
    expect(layout.panels[8]).toMatchObject({ row: 0, column: 0, x: 0, y: 0 });
    expect(layout.panels.every((panel) => panel.width === 1080 && panel.height === 1440)).toBe(true);
  });

  it("rejects a custom split that would create empty panels", () => {
    expect(() => createLayout(4, 4, { ...customOptions, count: 5 })).toThrow(RangeError);
  });
});

describe("getComposition", () => {
  it("crops a wide source to fill the panorama canvas", () => {
    const composition = getComposition(7560, 1080, 7560, 1350, "cover");

    expect(composition.source.width).toBeCloseTo(6048);
    expect(composition.source.x).toBeCloseTo(756);
    expect(composition.destination).toEqual({ x: 0, y: 0, width: 7560, height: 1350 });
  });

  it("fits the full image and centers it within the slide canvas", () => {
    const composition = getComposition(7560, 1080, 7560, 1350, "contain");

    expect(composition.source).toEqual({ x: 0, y: 0, width: 7560, height: 1080 });
    expect(composition.destination).toEqual({ x: 0, y: 135, width: 7560, height: 1080 });
  });
});
