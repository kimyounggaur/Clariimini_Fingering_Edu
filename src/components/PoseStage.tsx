import { PhotoPoseStage } from "@/src/components/PhotoPoseStage";
import { VectorFingeringStage } from "@/src/components/VectorFingeringStage";
import { getFingerChanges, type FingeringVariant, type PitchDefinition } from "@/src/data/fingerings";
import type { CanonicalPoseId } from "@/src/data/poseManifest";
import type { PoseViewMode } from "@/src/motion/poseCompositor";

interface PoseStageProps {
  fingering: FingeringVariant;
  pitch: PitchDefinition;
  previousFingering: FingeringVariant | null;
  viewMode: PoseViewMode;
  slowMode: boolean;
  replayNonce: number;
  onTransitionEnd(fingeringId: FingeringVariant["id"]): void;
}

function isCanonicalPoseId(poseId: string | null): poseId is CanonicalPoseId {
  return poseId !== null && ["C3", "D3", "E3", "F3", "G3", "A3", "B3", "C4"].includes(poseId);
}

export function PoseStage({
  fingering,
  pitch,
  previousFingering,
  viewMode,
  slowMode,
  replayNonce,
  onTransitionEnd,
}: PoseStageProps) {
  if (fingering.poseAvailability === "verified-photo" && isCanonicalPoseId(fingering.poseId)) {
    const previousPoseId = previousFingering && isCanonicalPoseId(previousFingering.poseId)
      ? previousFingering.poseId
      : null;
    return (
      <PhotoPoseStage
        fingeringId={fingering.id}
        poseId={fingering.poseId}
        pitch={pitch}
        previousPoseId={previousPoseId}
        viewMode={viewMode}
        slowMode={slowMode}
        replayNonce={replayNonce}
        onTransitionEnd={onTransitionEnd}
      />
    );
  }

  return (
    <VectorFingeringStage
      fingering={fingering}
      pitch={pitch}
      changes={previousFingering ? getFingerChanges(previousFingering, fingering) : []}
      slowMode={slowMode}
      replayNonce={replayNonce}
      onTransitionEnd={onTransitionEnd}
    />
  );
}
