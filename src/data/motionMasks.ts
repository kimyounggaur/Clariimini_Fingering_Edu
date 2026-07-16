import type { FingerId } from "./fingerings";
import type { CanonicalPoseId } from "./poseManifest";

export interface MaskBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface MotionVector {
  x: number;
  y: number;
}

export interface PoseFingerMask {
  id: string;
  poseId: CanonicalPoseId;
  fingerId: FingerId;
  maskSrc: string;
  bounds: Readonly<MaskBounds>;
  releaseVector: Readonly<MotionVector>;
  status: "verified" | "disabled";
}

export interface TransitionMask {
  fromPoseId: CanonicalPoseId;
  toPoseId: CanonicalPoseId;
  fingerId: FingerId;
  sourceMaskId: string;
  targetMaskId: string;
  status: "verified" | "disabled";
}

/**
 * 국소 mask는 pose-pair별 시각 QA를 통과한 뒤에만 추가한다.
 * 현재 검증된 mask가 없으므로 전체 crossfade와 SVG 변화가 항상 안전한 fallback이다.
 */
export const POSE_FINGER_MASKS: readonly PoseFingerMask[] = Object.freeze([]);
export const TRANSITION_MASKS: readonly TransitionMask[] = Object.freeze([]);

export const MOTION_MASKS = Object.freeze({
  poseFingerMasks: POSE_FINGER_MASKS,
  transitionMasks: TRANSITION_MASKS,
});

export function getVerifiedTransitionMasks(
  fromPoseId: CanonicalPoseId,
  toPoseId: CanonicalPoseId,
  fingerIds?: readonly FingerId[],
): readonly TransitionMask[] {
  const allowedFingers = fingerIds ? new Set(fingerIds) : null;
  return TRANSITION_MASKS.filter(
    (mask) =>
      mask.status === "verified" &&
      mask.fromPoseId === fromPoseId &&
      mask.toPoseId === toPoseId &&
      (allowedFingers === null || allowedFingers.has(mask.fingerId)),
  );
}

export function getPoseFingerMask(maskId: string): PoseFingerMask | undefined {
  return POSE_FINGER_MASKS.find((mask) => mask.id === maskId && mask.status === "verified");
}

export function hasVerifiedTransitionMask(fromPoseId: CanonicalPoseId, toPoseId: CanonicalPoseId): boolean {
  return getVerifiedTransitionMasks(fromPoseId, toPoseId).length > 0;
}
