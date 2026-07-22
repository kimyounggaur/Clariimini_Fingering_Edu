import { act, render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PhotoPoseStage } from "@/src/components/PhotoPoseStage";
import { getPitchById } from "@/src/data/noteCatalog";
import type { CanonicalPoseId } from "@/src/data/poseManifest";
import {
  poseBitmapCache,
  type PoseBitmap,
} from "@/src/motion/poseCompositor";

interface Deferred<T> {
  promise: Promise<T>;
  resolve(value: T): void;
}

function deferred<T>(): Deferred<T> {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return { promise, resolve };
}

function fakeBitmap(poseId: CanonicalPoseId): PoseBitmap {
  return {
    key: `${poseId}:640`,
    poseId,
    width: 640,
    source: document.createElement("canvas"),
    naturalWidth: 640,
    naturalHeight: 1223,
    close: vi.fn(),
  };
}

function installCanvasContext() {
  const drawImage = vi.fn();
  const context = {
    save: vi.fn(),
    restore: vi.fn(),
    setTransform: vi.fn(),
    clearRect: vi.fn(),
    fillRect: vi.fn(),
    drawImage,
    fillStyle: "#ffffff",
    globalAlpha: 1,
    imageSmoothingEnabled: true,
    imageSmoothingQuality: "high",
  } as unknown as CanvasRenderingContext2D;

  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(context);
  vi.stubGlobal("requestAnimationFrame", vi.fn((callback: FrameRequestCallback) => {
    callback(performance.now() + 1_000);
    return 1;
  }));
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
  vi.spyOn(globalThis, "fetch").mockResolvedValue({
    ok: true,
    json: async () => ({}),
  } as Response);

  return { drawImage };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("PhotoPoseStage async pose ownership", () => {
  it("blocks the default image context menu and drag save gestures", () => {
    installCanvasContext();
    vi.spyOn(poseBitmapCache, "load").mockResolvedValue(fakeBitmap("C3"));

    const { container } = render(
      <PhotoPoseStage
        fingeringId="low-c4"
        poseId="C3"
        pitch={getPitchById("C4")}
        previousPoseId={null}
        viewMode="focus"
        slowMode={false}
        replayNonce={0}
        onTransitionEnd={vi.fn()}
      />,
    );

    const stage = container.querySelector(".pose-stage");
    const image = container.querySelector(".pose-fallback img");
    expect(stage).toHaveAttribute("data-protected-media", "true");
    expect(image).toHaveAttribute("draggable", "false");

    const contextMenu = new MouseEvent("contextmenu", { bubbles: true, cancelable: true });
    stage?.dispatchEvent(contextMenu);
    expect(contextMenu.defaultPrevented).toBe(true);

    const dragStart = new Event("dragstart", { bubbles: true, cancelable: true });
    image?.dispatchEvent(dragStart);
    expect(dragStart.defaultPrevented).toBe(true);
  });

  it("does not let an older, slower pose load overwrite the latest pose", async () => {
    const oldPose = deferred<PoseBitmap>();
    const latestPose = deferred<PoseBitmap>();
    const { drawImage } = installCanvasContext();
    const load = vi.spyOn(poseBitmapCache, "load").mockImplementation((poseId) => {
      if (poseId === "C3") return oldPose.promise;
      if (poseId === "D3") return latestPose.promise;
      throw new Error(`Unexpected pose: ${poseId}`);
    });
    const onTransitionEnd = vi.fn();

    const { rerender } = render(
      <PhotoPoseStage
        fingeringId="low-c4"
        poseId="C3"
        pitch={getPitchById("C4")}
        previousPoseId={null}
        viewMode="focus"
        slowMode={false}
        replayNonce={0}
        onTransitionEnd={onTransitionEnd}
      />,
    );
    expect(load).toHaveBeenCalledWith("C3", 640);

    rerender(
      <PhotoPoseStage
        fingeringId="low-d4"
        poseId="D3"
        pitch={getPitchById("D4")}
        previousPoseId="C3"
        viewMode="focus"
        slowMode={false}
        replayNonce={0}
        onTransitionEnd={onTransitionEnd}
      />,
    );
    expect(load).toHaveBeenCalledWith("D3", 640);

    await act(async () => {
      latestPose.resolve(fakeBitmap("D3"));
      await latestPose.promise;
    });
    expect(onTransitionEnd).toHaveBeenCalledTimes(1);
    expect(onTransitionEnd).toHaveBeenLastCalledWith("low-d4");
    const latestDrawCount = drawImage.mock.calls.length;

    await act(async () => {
      oldPose.resolve(fakeBitmap("C3"));
      await oldPose.promise;
    });
    expect(onTransitionEnd).toHaveBeenCalledTimes(1);
    expect(drawImage).toHaveBeenCalledTimes(latestDrawCount);
  });

  it("cancels a pending pose load when its effect is cleaned up", async () => {
    const pendingPose = deferred<PoseBitmap>();
    installCanvasContext();
    vi.spyOn(poseBitmapCache, "load").mockReturnValue(pendingPose.promise);
    const onTransitionEnd = vi.fn();

    const { unmount } = render(
      <PhotoPoseStage
        fingeringId="low-c4"
        poseId="C3"
        pitch={getPitchById("C4")}
        previousPoseId={null}
        viewMode="focus"
        slowMode={false}
        replayNonce={0}
        onTransitionEnd={onTransitionEnd}
      />,
    );
    unmount();

    await act(async () => {
      pendingPose.resolve(fakeBitmap("C3"));
      await pendingPose.promise;
    });
    expect(onTransitionEnd).not.toHaveBeenCalled();
  });
});
