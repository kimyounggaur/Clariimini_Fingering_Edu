"use client";

import { useRef } from "react";
import type { NoteDefinition, NoteId } from "@/src/data/fingerings";

const SHORT_TAP_MS = 220;

interface ActivePointer {
  owner: string;
  note: NoteDefinition;
  startedAt: number;
}

interface NoteSelectorProps {
  notes: readonly NoteDefinition[];
  selectedNoteId: NoteId;
  displayedNoteId: NoteId;
  pending: boolean;
  onSelect(note: NoteDefinition): void;
  onSustainStart(note: NoteDefinition, owner: string): void;
  onSustainEnd(owner: string): void;
  onOneShot(note: NoteDefinition, owner: string): void;
}
export function NoteSelector({
  notes,
  selectedNoteId,
  displayedNoteId,
  pending,
  onSelect,
  onSustainStart,
  onSustainEnd,
  onOneShot,
}: NoteSelectorProps) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const activePointers = useRef(new Map<number, ActivePointer>());

  const handleArrow = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) {
      return;
    }

    event.preventDefault();
    let nextIndex = index;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = notes.length - 1;
    if (event.key === "ArrowLeft") nextIndex = (index - 1 + notes.length) % notes.length;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % notes.length;
    if (event.key === "ArrowUp") nextIndex = (index - 4 + notes.length) % notes.length;
    if (event.key === "ArrowDown") nextIndex = (index + 4) % notes.length;

    const nextNote = notes[nextIndex];
    onSelect(nextNote);
    requestAnimationFrame(() => buttonRefs.current[nextIndex]?.focus());
  };

  return (
    <div className="note-selector-wrap">
      <div className="note-selector__heading">
        <h2>숫자로 음을 골라 보세요</h2>
        <p>키보드 1–8도 사용할 수 있어요</p>
      </div>
      <div className="note-selector" role="radiogroup" aria-label="계이름 선택">
        {notes.map((note, index) => {
          const selected = selectedNoteId === note.id;
          const isPending = selected && pending && displayedNoteId !== note.id;
          return (
            <button
              key={note.id}
              ref={(element) => {
                buttonRefs.current[index] = element;
              }}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-busy={isPending || undefined}
              aria-label={`${note.button}번 ${note.solfege} ${note.scientificPitch} 운지 보기`}
              tabIndex={selected ? 0 : -1}
              className={`note-button note-button--${note.colorToken}`}
              onKeyDown={(event) => handleArrow(event, index)}
              onClick={(event) => {
                onSelect(note);
                if (event.detail === 0) {
                  onOneShot(note, `click:${note.id}:${performance.now()}`);
                }
              }}
              onPointerDown={(event) => {
                const owner = `pointer:${event.pointerId}`;
                activePointers.current.set(event.pointerId, {
                  owner,
                  note,
                  startedAt: performance.now(),
                });
                event.currentTarget.setPointerCapture?.(event.pointerId);
                onSustainStart(note, owner);
              }}
              onPointerUp={(event) => {
                const activePointer = activePointers.current.get(event.pointerId);
                if (activePointer) {
                  onSustainEnd(activePointer.owner);
                  if (performance.now() - activePointer.startedAt <= SHORT_TAP_MS) {
                    onOneShot(
                      activePointer.note,
                      `tap:${activePointer.note.id}:${activePointer.startedAt}`,
                    );
                  }
                }
                activePointers.current.delete(event.pointerId);
              }}
              onPointerCancel={(event) => {
                const activePointer = activePointers.current.get(event.pointerId);
                if (activePointer) onSustainEnd(activePointer.owner);
                activePointers.current.delete(event.pointerId);
              }}
              onLostPointerCapture={(event) => {
                const activePointer = activePointers.current.get(event.pointerId);
                if (activePointer) onSustainEnd(activePointer.owner);
                activePointers.current.delete(event.pointerId);
              }}
            >
              <span className="note-button__number">{note.button}</span>
              <span className="note-button__name">{note.solfege}</span>
              <span className="note-button__pitch">{note.scientificPitch}</span>
              <span className="note-button__state" aria-hidden="true">
                {isPending ? "…" : selected ? "●" : ""}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
