import { afterEach, describe, expect, it, vi } from "vitest";
import {
  PoseBitmapCache,
  choosePoseWidth,
  motionEase,
} from "@/src/motion/poseCompositor";

afterEach(() => {
  vi.unstubAllGlobals();
});
describe("pose compositor utilities", () => {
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

  it("keeps three decoded poses and closes the oldest bitmap", async () => {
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
    await cache.load("C3", 960);
    await cache.load("D3", 960);
    await cache.load("E3", 960);
    await cache.load("F3", 960);

    expect(cache.size).toBe(3);
    expect(closed[0]).toHaveBeenCalledOnce();
    expect(closed.slice(1).every((close) => close.mock.calls.length === 0)).toBe(true);
  });
});
