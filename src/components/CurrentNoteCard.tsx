import { REGISTER_LABELS } from "@/src/data/noteCatalog";
import type { FingeringVariant, PitchDefinition } from "@/src/data/fingerings";

interface CurrentNoteCardProps {
  fingering: FingeringVariant;
  pitch: PitchDefinition;
  isInitial: boolean;
  pendingLabel: string | null;
}

export function CurrentNoteCard({ fingering, pitch, isInitial, pendingLabel }: CurrentNoteCardProps) {
  const solfege = pitch.alternateSolfege
    ? `${pitch.primarySolfege}/${pitch.alternateSolfege}`
    : pitch.primarySolfege;

  return (
    <section className={`current-note current-note--${fingering.colorToken}`} aria-labelledby="current-note-title">
      <div className="current-note__number" aria-hidden="true">{fingering.digit}</div>
      <div className="current-note__copy">
        <p className="current-note__label" id="current-note-title">
          현재 운지 · {REGISTER_LABELS[fingering.register]}
        </p>
        <div className="current-note__name-row">
          <strong>{solfege}</strong>
          <span>{pitch.displayPitch}</span>
        </div>
        <p className="current-note__variant">{fingering.variantLabel}</p>
      </div>
      <div className="current-note__status">
        <kbd>{fingering.shortcut}</kbd>
        <span>{isInitial ? "기본 자세" : fingering.poseAvailability === "verified-photo" ? "검증 사진" : "공식 도식"}</span>
        {pendingLabel ? (
          <span className="current-note__pending" role="status">
            <i aria-hidden="true" />{pendingLabel}
          </span>
        ) : null}
      </div>
    </section>
  );
}
