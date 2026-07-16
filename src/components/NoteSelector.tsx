"use client";

import { useEffect, useRef, type CSSProperties } from "react";
import {
  REGISTER_LABELS,
  getFingeringById,
  getPitchForFingering,
} from "@/src/data/noteCatalog";
import type {
  FingeringId,
  FingeringVariant,
  PitchDefinition,
  RegisterId,
} from "@/src/data/fingerings";

const SHORT_TAP_MS = 220;

interface ActivePointer {
  owner: string;
  pitch: PitchDefinition;
  startedAt: number;
}

interface NoteSelectorProps {
  register: RegisterId;
  fingerings: readonly FingeringVariant[];
  selectedFingeringId: FingeringId;
  displayedFingeringId: FingeringId;
  pending: boolean;
  onSelect(fingering: FingeringVariant): void;
  onSustainStart(pitch: PitchDefinition, owner: string): void;
  onSustainEnd(owner: string): boolean;
  onOneShot(pitch: PitchDefinition, owner: string): void;
}

export function NoteSelector({
  register,
  fingerings,
  selectedFingeringId,
  displayedFingeringId,
  pending,
  onSelect,
  onSustainStart,
  onSustainEnd,
  onOneShot,
}: NoteSelectorProps) {
  const buttonRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const gridRef = useRef<HTMLDivElement | null>(null);
  const activePointers = useRef(new Map<number, ActivePointer>());
  const selectedFingering = getFingeringById(selectedFingeringId);
  const displayedFingering = getFingeringById(displayedFingeringId);
  const baseColumns = fingerings.length === 5 ? 3 : Math.min(4, fingerings.length);

  useEffect(() => () => {
    for (const pointer of activePointers.current.values()) onSustainEnd(pointer.owner);
    activePointers.current.clear();
  }, [onSustainEnd]);

  const handleArrow = (event: React.KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (!["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;

    event.preventDefault();
    const renderedTracks = gridRef.current
      ? window.getComputedStyle(gridRef.current).gridTemplateColumns
      : "";
    const columns = renderedTracks && renderedTracks !== "none"
      ? renderedTracks.trim().split(/\s+/).length
      : baseColumns;
    let nextIndex = index;
    if (event.key === "Home") nextIndex = 0;
    if (event.key === "End") nextIndex = fingerings.length - 1;
    if (event.key === "ArrowLeft") nextIndex = (index - 1 + fingerings.length) % fingerings.length;
    if (event.key === "ArrowRight") nextIndex = (index + 1) % fingerings.length;
    if (event.key === "ArrowUp") nextIndex = (index - columns + fingerings.length) % fingerings.length;
    if (event.key === "ArrowDown") nextIndex = (index + columns) % fingerings.length;

    onSelect(fingerings[nextIndex]);
    requestAnimationFrame(() => buttonRefs.current[nextIndex]?.focus());
  };

  const gridStyle = { "--selector-columns": baseColumns } as CSSProperties;

  return (
    <div
      id="register-note-panel"
      className="note-selector-wrap"
      role="tabpanel"
      aria-labelledby={`register-tab-${register}`}
    >
      <div className="note-selector__heading">
        <h2>{REGISTER_LABELS[register]} 선택</h2>
        <p>화면 버튼은 모든 브라우저에서 사용할 수 있어요</p>
      </div>
      <div
        ref={gridRef}
        className="note-selector"
        role="radiogroup"
        aria-label={`${REGISTER_LABELS[register]} 음 선택`}
        data-count={fingerings.length}
        style={gridStyle}
      >
        {fingerings.map((fingering, index) => {
          const pitch = getPitchForFingering(fingering);
          const selected = selectedFingering.register === register && selectedFingering.pitchId === fingering.pitchId;
          const isPending = selected && pending && displayedFingering.pitchId !== fingering.pitchId;
          const solfege = pitch.alternateSolfege
            ? `${pitch.primarySolfege}/${pitch.alternateSolfege}`
            : pitch.primarySolfege;

          return (
            <button
              key={fingering.id}
              ref={(element) => { buttonRefs.current[index] = element; }}
              type="button"
              role="radio"
              aria-checked={selected}
              aria-busy={isPending || undefined}
              aria-label={`${fingering.shortcut}, ${solfege} ${pitch.displayPitch}, ${REGISTER_LABELS[register]} 운지 보기`}
              tabIndex={selected ? 0 : index === 0 && selectedFingering.register !== register ? 0 : -1}
              className={`note-button note-button--${fingering.colorToken}`}
              onKeyDown={(event) => handleArrow(event, index)}
              onClick={(event) => {
                onSelect(fingering);
                if (event.detail === 0) {
                  onOneShot(pitch, `click:${fingering.id}:${performance.now()}`);
                }
              }}
              onPointerDown={(event) => {
                const owner = `pointer:${event.pointerId}`;
                activePointers.current.set(event.pointerId, { owner, pitch, startedAt: performance.now() });
                event.currentTarget.setPointerCapture?.(event.pointerId);
                onSustainStart(pitch, owner);
              }}
              onPointerUp={(event) => {
                const activePointer = activePointers.current.get(event.pointerId);
                if (activePointer) {
                  const releasedCurrentOwner = onSustainEnd(activePointer.owner);
                  if (releasedCurrentOwner && performance.now() - activePointer.startedAt <= SHORT_TAP_MS) {
                    onOneShot(activePointer.pitch, `tap:${fingering.id}:${activePointer.startedAt}`);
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
              <span className="note-button__number">{fingering.digit}</span>
              <span className="note-button__name">{solfege}</span>
              <span className="note-button__pitch">{pitch.displayPitch}</span>
              <span className="note-button__modifier">{fingering.shortcut.split("+")[0]}</span>
              <span className="note-button__state" aria-hidden="true">{isPending ? "…" : selected ? "●" : ""}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
