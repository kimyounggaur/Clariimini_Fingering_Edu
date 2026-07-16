import { getCanonicalPose, type CanonicalPoseId } from "@/src/data/poseManifest";

export type PoseAssetWidth = 640 | 960 | 1280;
export type PoseViewMode = "focus" | "full";

export interface FocusRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PoseBitmap {
  readonly key: string;
  readonly poseId: CanonicalPoseId;
  readonly width: PoseAssetWidth;
  readonly source: CanvasImageSource;
  readonly naturalWidth: number;
  readonly naturalHeight: number;
  close(): void;
}

const SOURCE_WIDTH = 1625;
const SOURCE_HEIGHT = 3106;

export const DEFAULT_FOCUS_RECT: FocusRect = Object.freeze({
  x: 0,
  y: 460,
  width: 1625,
  height: 1680,
});

export function choosePoseWidth(
  cssWidth: number,
  devicePixelRatio = 1,
): PoseAssetWidth {
  const requiredWidth = Math.max(1, cssWidth) * Math.min(2, Math.max(1, devicePixelRatio));
  if (requiredWidth <= 640) return 640;
  if (requiredWidth <= 960) return 960;
  return 1280;
}

export function poseUrlFor(poseId: CanonicalPoseId, width: PoseAssetWidth): string {
  const pose = getCanonicalPose(poseId);
  return pose.derivatives[width];
}

async function decodeWithImage(url: string): Promise<{
  source: HTMLImageElement;
  naturalWidth: number;
  naturalHeight: number;
  close: () => void;
}> {
  const image = new Image();
  image.decoding = "async";
  image.src = url;
  if (typeof image.decode === "function") {
    await image.decode();
  } else {
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error(`이미지를 불러오지 못했습니다: ${url}`));
    });
  }
  return {
    source: image,
    naturalWidth: image.naturalWidth,
    naturalHeight: image.naturalHeight,
    close: () => {
      image.src = "";
    },
  };
}

async function decodePose(url: string): Promise<{
  source: CanvasImageSource;
  naturalWidth: number;
  naturalHeight: number;
  close: () => void;
}> {
  if (typeof createImageBitmap !== "function") {
    return decodeWithImage(url);
  }

  try {
    const response = await fetch(url, { cache: "force-cache" });
    if (!response.ok) {
      throw new Error(`이미지 응답 오류: ${response.status}`);
    }
    const bitmap = await createImageBitmap(await response.blob());
    return {
      source: bitmap,
      naturalWidth: bitmap.width,
      naturalHeight: bitmap.height,
      close: () => bitmap.close(),
    };
  } catch {
    return decodeWithImage(url);
  }
}

/**
 * 화면에 필요한 해상도만 decode하며, 최대 세 포즈만 메모리에 둔다.
 * 퇴출된 ImageBitmap은 즉시 close되어 모바일 메모리를 점유하지 않는다.
 */
export class PoseBitmapCache {
  private readonly entries = new Map<string, PoseBitmap>();
  private readonly pending = new Map<string, Promise<PoseBitmap>>();

  constructor(private readonly maxEntries = 3) {}

  async load(poseId: CanonicalPoseId, width: PoseAssetWidth): Promise<PoseBitmap> {
    const key = `${poseId}:${width}`;
    const cached = this.entries.get(key);
    if (cached) {
      this.touch(key, cached);
      return cached;
    }

    const inFlight = this.pending.get(key);
    if (inFlight) return inFlight;

    const task = decodePose(poseUrlFor(poseId, width)).then((decoded) => {
      const bitmap: PoseBitmap = Object.freeze({
        key,
        poseId,
        width,
        source: decoded.source,
        naturalWidth: decoded.naturalWidth,
        naturalHeight: decoded.naturalHeight,
        close: decoded.close,
      });
      this.pending.delete(key);
      this.entries.set(key, bitmap);
      this.evictIfNeeded();
      return bitmap;
    });

    this.pending.set(key, task);
    try {
      return await task;
    } catch (error) {
      this.pending.delete(key);
      throw error;
    }
  }

  peek(poseId: CanonicalPoseId, width: PoseAssetWidth): PoseBitmap | undefined {
    const key = `${poseId}:${width}`;
    const value = this.entries.get(key);
    if (value) this.touch(key, value);
    return value;
  }

  clear(): void {
    for (const bitmap of this.entries.values()) bitmap.close();
    this.entries.clear();
    this.pending.clear();
  }

  get size(): number {
    return this.entries.size;
  }

  private touch(key: string, value: PoseBitmap): void {
    this.entries.delete(key);
    this.entries.set(key, value);
  }

  private evictIfNeeded(): void {
    while (this.entries.size > this.maxEntries) {
      const oldestKey = this.entries.keys().next().value as string | undefined;
      if (!oldestKey) return;
      const oldest = this.entries.get(oldestKey);
      this.entries.delete(oldestKey);
      oldest?.close();
    }
  }
}

export const poseBitmapCache = new PoseBitmapCache(3);

function drawContained(
  context: CanvasRenderingContext2D,
  source: CanvasImageSource,
  sourceRect: FocusRect,
  destinationWidth: number,
  destinationHeight: number,
): void {
  const scale = Math.min(
    destinationWidth / sourceRect.width,
    destinationHeight / sourceRect.height,
  );
  const width = sourceRect.width * scale;
  const height = sourceRect.height * scale;
  const x = (destinationWidth - width) / 2;
  const y = (destinationHeight - height) / 2;

  context.drawImage(
    source,
    sourceRect.x,
    sourceRect.y,
    sourceRect.width,
    sourceRect.height,
    x,
    y,
    width,
    height,
  );
}

export function drawPose(
  context: CanvasRenderingContext2D,
  bitmap: PoseBitmap,
  destinationWidth: number,
  destinationHeight: number,
  viewMode: PoseViewMode,
  focusRect: FocusRect = DEFAULT_FOCUS_RECT,
): void {
  const scaleX = bitmap.naturalWidth / SOURCE_WIDTH;
  const scaleY = bitmap.naturalHeight / SOURCE_HEIGHT;
  const logicalRect = viewMode === "focus"
    ? focusRect
    : { x: 0, y: 0, width: SOURCE_WIDTH, height: SOURCE_HEIGHT };
  const decodedRect: FocusRect = {
    x: logicalRect.x * scaleX,
    y: logicalRect.y * scaleY,
    width: logicalRect.width * scaleX,
    height: logicalRect.height * scaleY,
  };

  context.save();
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = "high";
  drawContained(context, bitmap.source, decodedRect, destinationWidth, destinationHeight);
  context.restore();
}

function sampleBezier(t: number, a1: number, a2: number): number {
  const inverse = 1 - t;
  return 3 * inverse * inverse * t * a1 + 3 * inverse * t * t * a2 + t * t * t;
}

function sampleBezierDerivative(t: number, a1: number, a2: number): number {
  const inverse = 1 - t;
  return (
    3 * inverse * inverse * a1 +
    6 * inverse * t * (a2 - a1) +
    3 * t * t * (1 - a2)
  );
}

/** cubic-bezier(0.22, 1, 0.36, 1) */
export function motionEase(progress: number): number {
  const x = Math.min(1, Math.max(0, progress));
  let t = x;
  for (let index = 0; index < 5; index += 1) {
    const error = sampleBezier(t, 0.22, 0.36) - x;
    const derivative = sampleBezierDerivative(t, 0.22, 0.36);
    if (Math.abs(derivative) < 1e-6) break;
    t = Math.min(1, Math.max(0, t - error / derivative));
  }
  return sampleBezier(t, 1, 1);
}
