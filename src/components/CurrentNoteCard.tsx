import type { NoteDefinition } from "@/src/data/fingerings";

interface CurrentNoteCardProps {
  note: NoteDefinition;
  isInitial: boolean;
  pendingLabel: string | null;
}
export function CurrentNoteCard({ note, isInitial, pendingLabel }: CurrentNoteCardProps) {
  return (
    <section
      className={`current-note current-note--${note.colorToken}`}
      aria-labelledby="current-note-title"
    >
      <div className="current-note__number" aria-hidden="true">
        {note.button}
      </div>
      <div className="current-note__copy">
        <p className="current-note__label" id="current-note-title">
          현재 운지
        </p>
        <div className="current-note__name-row">
          <strong>{note.solfege}</strong>
          <span>{note.scientificPitch}</span>
        </div>
      </div>
      <div className="current-note__status">
        <span>{isInitial ? "기본 자세" : "선택한 자세"}</span>
        {pendingLabel ? (
          <span className="current-note__pending" role="status">
            <i aria-hidden="true" />
            {pendingLabel}
          </span>
        ) : null}
      </div>
    </section>
  );
}
