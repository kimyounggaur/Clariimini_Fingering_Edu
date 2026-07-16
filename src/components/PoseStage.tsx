"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { NoteDefinition, NoteId } from "@/src/data/fingerings";
import {
  DEFAULT_FOCUS_RECT,
  choosePoseWidth,
  drawPose,
  motionEase,
  poseBitmapCache,
  poseUrlFor,
  type FocusRect,
  type PoseBitmap,
  type PoseViewMode,
} from "@/src/motion/poseCompositor";

interface PoseStageProps {
  note: NoteDefinition;
  previousNoteId: NoteId | null;
  viewMode: PoseViewMode;
  slowMode: boolean;
  replayNonce: number;
  onTransitionEnd(noteId: NoteId): void;
}

interface StageSize {
  width: number;
  height: number;
  dpr: number;
}

function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener?.("change", update);
    return () => media.removeEventListener?.("change", update);
  }, []);

  return reduced;
}

function clearCanvas(
  context: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  dpr: number,
): void {
  context.save();
  context.setTransform(1, 0, 0, 1, 0, 0);
  context.clearRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.restore();
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
}

export function PoseStage({
  note,
  previousNoteId,
  viewMode,
  slowMode,
  replayNonce,
  onTransitionEnd,
}: PoseStageProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationFrameRef = useRef<number | null>(null);
  const animationGenerationRef = useRef(0);
  const currentNoteRef = useRef<NoteId>(note.id);
  const replayNonceRef = useRef(replayNonce);
  const hasDrawnRef = useRef(false);
  const reducedMotion = useReducedMotion();
  const [canvasReady, setCanvasReady] = useState(false);
  const [focusRect, setFocusRect] = useState<FocusRect>(DEFAULT_FOCUS_RECT);
  const [size, setSize] = useState<StageSize>({ width: 0, height: 0, dpr: 1 });

  const cancelAnimation = useCallback(() => {
    animationGenerationRef.current += 1;
    if (animationFrameRef.current !== null) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
  }, []);

  const getContext = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    return { canvas, context: canvas.getContext("2d", { alpha: false }) };
  }, []);

  const drawStill = useCallback(
    (bitmap: PoseBitmap) => {
      const result = getContext();
      if (!result || !result.context || size.width <= 0 || size.height <= 0) return;
      clearCanvas(result.context, result.canvas, size.dpr);
      drawPose(
        result.context,
        bitmap,
        size.width,
        size.height,
        viewMode,
        focusRect,
      );
      hasDrawnRef.current = true;
      setCanvasReady(true);
    },
    [focusRect, getContext, size, viewMode],
  );

  const transitionTo = useCallback(
    async (targetNoteId: NoteId, forceFromNoteId?: NoteId) => {
      if (size.width <= 0 || size.height <= 0) return;
      const result = getContext();
      if (!result || !result.context) return;

      const assetWidth = choosePoseWidth(size.width, size.dpr);
      const target = await poseBitmapCache.load(targetNoteId, assetWidth);
      const generation = animationGenerationRef.current + 1;
      cancelAnimation();
      animationGenerationRef.current = generation;

      if (forceFromNoteId) {
        const source = await poseBitmapCache.load(forceFromNoteId, assetWidth);
        if (generation !== animationGenerationRef.current) return;
        drawStill(source);
      }

      if (!hasDrawnRef.current || reducedMotion) {
        drawStill(target);
        currentNoteRef.current = targetNoteId;
        onTransitionEnd(targetNoteId);
        return;
      }

      const snapshot = document.createElement("canvas");
      snapshot.width = result.canvas.width;
      snapshot.height = result.canvas.height;
      snapshot.getContext("2d", { alpha: false })?.drawImage(result.canvas, 0, 0);

      const duration = slowMode ? 720 : 240;
      const start = performance.now();
      const renderFrame = (time: number) => {
        if (generation !== animationGenerationRef.current) return;
        const progress = Math.min(1, (time - start) / duration);
        const eased = motionEase(progress);

        clearCanvas(result.context!, result.canvas, size.dpr);
        result.context!.drawImage(snapshot, 0, 0, size.width, size.height);
        result.context!.save();
        result.context!.globalAlpha = eased;
        drawPose(
          result.context!,
          target,
          size.width,
          size.height,
          viewMode,
          focusRect,
        );
        result.context!.restore();

        if (progress < 1) {
          animationFrameRef.current = requestAnimationFrame(renderFrame);
          return;
        }

        clearCanvas(result.context!, result.canvas, size.dpr);
        drawPose(
          result.context!,
          target,
          size.width,
          size.height,
          viewMode,
          focusRect,
        );
        animationFrameRef.current = null;
        currentNoteRef.current = targetNoteId;
        onTransitionEnd(targetNoteId);
      };

      animationFrameRef.current = requestAnimationFrame(renderFrame);
    },
    [
      cancelAnimation,
      drawStill,
      focusRect,
      getContext,
      onTransitionEnd,
      reducedMotion,
      size,
      slowMode,
      viewMode,
    ],
  );

  useEffect(() => {
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    if (!stage || !canvas) return;

    const resize = () => {
      const bounds = stage.getBoundingClientRect();
      const dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
      const width = Math.max(1, Math.round(bounds.width));
      const height = Math.max(1, Math.round(bounds.height));
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      setSize({ width, height, dpr });
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(stage);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/generated/poses/registration.json", { cache: "force-cache" })
      .then(async (response) => {
        if (!response.ok) throw new Error("registration metadata unavailable");
        return (await response.json()) as { focusRect?: FocusRect };
      })
      .then((registration) => {
        if (active && registration.focusRect) setFocusRect(registration.focusRect);
      })
      .catch(() => {
        // The built-in verified rectangle keeps the core usable if metadata is unavailable.
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (size.width <= 0 || size.height <= 0) return;
    void transitionTo(note.id);
  }, [note.id, size.width, size.height, transitionTo]);

  useEffect(() => {
    if (replayNonceRef.current === replayNonce || size.width <= 0) return;
    replayNonceRef.current = replayNonce;
    void transitionTo(note.id, previousNoteId ?? undefined);
  }, [note.id, previousNoteId, replayNonce, size.width, transitionTo]);

  useEffect(
    () => () => {
      cancelAnimation();
    },
    [cancelAnimation],
  );

  const alt = `클라리미니 ${note.solfege} ${note.scientificPitch} 운지 자세`;

  return (
    <figure className={`pose-figure pose-figure--${viewMode}`}>
      <div className="pose-stage" ref={stageRef}>
        <picture
          className={`pose-fallback ${canvasReady ? "pose-fallback--hidden" : ""}`}
        >
          <source
            type="image/webp"
            srcSet={`${poseUrlFor(note.id, 640)} 640w, ${poseUrlFor(note.id, 960)} 960w, ${poseUrlFor(note.id, 1280)} 1280w`}
            sizes="(max-width: 560px) 100vw, 560px"
          />
          <img
            src={poseUrlFor(note.id, 960)}
            width={1625}
            height={3106}
            fetchPriority={note.id === "C3" ? "high" : "auto"}
            decoding={note.id === "C3" ? "sync" : "async"}
            aria-hidden={canvasReady}
            alt={canvasReady ? "" : alt}
          />
        </picture>
        <canvas
          ref={canvasRef}
          className={`pose-canvas ${canvasReady ? "pose-canvas--ready" : ""}`}
          aria-hidden="true"
        />
        <div className="pose-stage__badge" aria-hidden="true">
          {viewMode === "focus" ? "양손 확대" : "전체 자세"}
        </div>
      </div>
      <figcaption className="sr-only">{alt}</figcaption>
    </figure>
  );
}
