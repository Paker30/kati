import { describe, test, expect } from "vitest";
import { computeCropRect } from "./crop";

describe("computeCropRect", () => {
  test("maps a centered guide from CSS pixels to video pixels", () => {
    const crop = computeCropRect({
      videoRect: { left: 0, top: 0, width: 400, height: 300 },
      guideRect: { left: 40, top: 120, width: 320, height: 60 },
      videoWidth: 1280,
      videoHeight: 960,
    });

    expect(crop).toEqual({ x: 128, y: 384, width: 1024, height: 192 });
  });

  test("accounts for the video's offset on screen", () => {
    const crop = computeCropRect({
      videoRect: { left: 10, top: 20, width: 400, height: 300 },
      guideRect: { left: 50, top: 80, width: 200, height: 40 },
      videoWidth: 800,
      videoHeight: 600,
    });

    expect(crop).toEqual({ x: 80, y: 120, width: 400, height: 80 });
  });

  test("clamps the crop to the video bounds", () => {
    const crop = computeCropRect({
      videoRect: { left: 0, top: 0, width: 400, height: 300 },
      guideRect: { left: 300, top: 270, width: 200, height: 100 },
      videoWidth: 1280,
      videoHeight: 960,
    });

    expect(crop).toEqual({ x: 960, y: 864, width: 320, height: 96 });
  });

  test("falls back to the whole frame when the video has no size", () => {
    const crop = computeCropRect({
      videoRect: { left: 0, top: 0, width: 0, height: 0 },
      guideRect: { left: 0, top: 0, width: 0, height: 0 },
      videoWidth: 1280,
      videoHeight: 960,
    });

    expect(crop).toEqual({ x: 0, y: 0, width: 1280, height: 960 });
  });
});
