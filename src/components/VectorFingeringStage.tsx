"use client";

import { useEffect } from "react";
import { preventMediaDownload } from "@/src/components/mediaProtection";
import { FINGER_ORDER, type FingerChange, type FingeringVariant, type PitchDefinition } from "@/src/data/fingerings";
import { useReducedMotion } from "@/src/motion/useReducedMotion";

interface VectorFingeringStageProps {
  fingering: FingeringVariant;
  pitch: PitchDefinition;
  changes: readonly FingerChange[];
  slowMode: boolean;
  replayNonce: number;
  onTransitionEnd(fingeringId: FingeringVariant["id"]): void;
}

const CONTACTS = Object.freeze({
  L1: { x: 190, y: 130, r: 23 },
  L2: { x: 190, y: 190, r: 23 },
  L3: { x: 190, y: 250, r: 23 },
  SHARP: { x: 170, y: 310, r: 15 },
  FLAT: { x: 210, y: 310, r: 15 },
  R1: { x: 190, y: 370, r: 23 },
  R2: { x: 190, y: 430, r: 23 },
  R3: { x: 190, y: 490, r: 23 },
  R4: { x: 150, y: 530, r: 19 },
} as const);

export function VectorFingeringStage({
  fingering,
  pitch,
  changes,
  slowMode,
  replayNonce,
  onTransitionEnd,
}: VectorFingeringStageProps) {
  const reducedMotion = useReducedMotion();
  const changeMap = new Map(changes.map((change) => [change.fingerId, change.action]));

  useEffect(() => {
    const duration = reducedMotion ? 0 : slowMode ? 720 : 250;
    const timer = window.setTimeout(() => onTransitionEnd(fingering.id), duration);
    return () => window.clearTimeout(timer);
  }, [fingering.id, onTransitionEnd, reducedMotion, replayNonce, slowMode]);

  return (
    <figure className="pose-figure vector-figure">
      <div
        className={`pose-stage vector-stage ${slowMode ? "is-slow" : ""}`}
        data-protected-media="true"
        onContextMenuCapture={preventMediaDownload}
        onDragStartCapture={preventMediaDownload}
      >
        <div className="vector-stage__label">공식 운지표 기반 도식</div>
        <svg
          key={`${fingering.id}-${replayNonce}`}
          className="vector-instrument"
          viewBox="0 0 380 590"
          role="img"
          aria-label={`${pitch.primarySolfege} ${pitch.displayPitch} 확대 운지 도식`}
        >
          <title>{pitch.primarySolfege} {pitch.displayPitch} 운지</title>
          <defs>
            <linearGradient id="instrument-body" x1="0" x2="1">
              <stop offset="0" stopColor="#d7d0c5" />
              <stop offset="0.5" stopColor="#faf8f4" />
              <stop offset="1" stopColor="#b9b0a4" />
            </linearGradient>
          </defs>
          <path className="vector-mouthpiece" d="M168 72 Q190 31 212 72 L207 100 H173 Z" />
          <rect className="vector-body" x="166" y="92" width="48" height="455" rx="23" />
          <path className="vector-bell" d="M151 535 Q190 570 229 535 L218 562 Q190 581 162 562 Z" />
          <text className="vector-hand-label" x="292" y="118">왼손 · 화면 오른쪽</text>
          <text className="vector-hand-label" x="24" y="462">오른손 · 화면 왼쪽</text>
          {FINGER_ORDER.map((fingerId, index) => {
            const contact = CONTACTS[fingerId];
            const pressed = fingering.fingers[fingerId] === 1;
            const action = changeMap.get(fingerId);
            const delay = Math.min(index * 5, 40);
            return (
              <g
                key={fingerId}
                className={`vector-contact ${pressed ? "is-pressed" : "is-open"} ${action ? `is-${action}` : ""}`}
                style={{ "--contact-delay": `${delay}ms` } as React.CSSProperties}
              >
                {action ? <circle className="vector-contact__motion" cx={contact.x} cy={contact.y} r={contact.r + 12} /> : null}
                <circle className="vector-contact__key" cx={contact.x} cy={contact.y} r={contact.r} />
                <text className="vector-contact__label" x={contact.x} y={contact.y + 5} textAnchor="middle">
                  {fingerId === "SHARP" ? "♯" : fingerId === "FLAT" ? "♭" : fingerId}
                </text>
              </g>
            );
          })}
          <path className="vector-rocker-outline" d="M155 310 Q190 282 225 310 Q190 338 155 310 Z" />
        </svg>
        <div className="vector-stage__status" aria-hidden="true">
          <span>{fingering.poseAvailability === "diagram-only" ? "도식 모드" : "검증 대기"}</span>
          <b>{fingering.variantLabel}</b>
        </div>
      </div>
      <figcaption className="sr-only">
        검증된 사진 포즈가 없어 공식 운지표의 접점 상태를 확대 도식으로 표시합니다.
      </figcaption>
    </figure>
  );
}
