import { afterEach, describe, expect, it, vi } from "vitest";

import {
  CANONICAL_POSES,
  POSE_MANIFEST,
  getCanonicalPose,
} from "@/src/data/poseManifest";
import {
  PoseBitmapCache,
  choosePoseWidth,
  motionEase,
  poseUrlFor,
} from "@/src/motion/poseCompositor";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("pose compositor utilities", () => {
  it("display pitch와 분리된 8개 canonical source pose ID를 정확히 해석한다", () => {
    expect(Object.keys(CANONICAL_POSES)).toEqual([
      "C3",
      "D3",
      "E3",
      "F3",
      "G3",
      "A3",
      "B3",
      "C4",
    ]);
    expect(POSE_MANIFEST).toHaveLength(35);
    expect(new Set(POSE_MANIFEST.map(({ sourcePath }) => sourcePath)).size).toBe(35);

    expect(getCanonicalPose("C3")).toMatchObject({ id: "C3", slug: "c3" });
    expect(getCanonicalPose("C4")).toMatchObject({ id: "C4", slug: "c4" });
    expect(poseUrlFor("C3", 640)).toBe("/generated/poses/c3-640.webp");
    expect(poseUrlFor("C4", 1280)).toBe("/generated/poses/c4-1280.webp");
  });

  it("caps effective DPR at 2 and selects one derivative width", () => {
    expect(choosePoseWidth(300, 1)).toBe(640);
    expect(choosePoseWidth(420, 2)).toBe(960);
    expect(choosePoseWidth(560, 3)).toBe(1280);
  });

  it("implements the specified easing without overshoot", () => {
    expect(motionEase(0)).toBe(0);
    expect(motionEase(1)).toBe(1);
    expect(motionEase(0.5)).toBeGreaterThan(0.5);
    expect(motionEase(0.5)).toBeLessThanOrEqual(1);
  });

  it("keys decoded bitmaps by canonical pose ID and closes the oldest of four", async () => {
    const closed: Array<ReturnType<typeof vi.fn>> = [];
    vi.stubGlobal("fetch", vi.fn(async () => new Response(new Blob(["pose"]))));
    vi.stubGlobal(
      "createImageBitmap",
      vi.fn(async () => {
        const close = vi.fn();
        closed.push(close);
        return { width: 960, height: 1835, close } as unknown as ImageBitmap;
      }),
    );

    const cache = new PoseBitmapCache(3);
    const c3 = await cache.load("C3", 960);
    await cache.load("D3", 960);
    await cache.load("E3", 960);
    await cache.load("F3", 960);

    expect(c3).toMatchObject({ key: "C3:960", poseId: "C3", width: 960 });
    expect(cache.size).toBe(3);
    expect(closed[0]).toHaveBeenCalledOnce();
    expect(closed.slice(1).every((close) => close.mock.calls.length === 0)).toBe(true);
  });
});
