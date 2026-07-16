import type {
  FingerChange,
  FingerId,
  FingeringVariant,
  PitchDefinition,
} from "@/src/data/fingerings";

interface FingeringDiagramProps {
  fingering: FingeringVariant;
  pitch: PitchDefinition;
  changes: readonly FingerChange[];
  animationKey: string;
}

const ROUND_KEYS: ReadonlyArray<{
  id: Exclude<FingerId, "SHARP" | "FLAT">;
  x: number;
  y: number;
  radius: number;
  labelX: number;
  labelAnchor: "start" | "end";
}> = [
  { id: "L1", x: 72, y: 44, radius: 12, labelX: 99, labelAnchor: "start" },
  { id: "L2", x: 72, y: 76, radius: 12, labelX: 99, labelAnchor: "start" },
  { id: "L3", x: 72, y: 108, radius: 12, labelX: 99, labelAnchor: "start" },
  { id: "R1", x: 72, y: 168, radius: 12, labelX: 45, labelAnchor: "end" },
  { id: "R2", x: 72, y: 200, radius: 12, labelX: 45, labelAnchor: "end" },
  { id: "R3", x: 72, y: 232, radius: 12, labelX: 45, labelAnchor: "end" },
  { id: "R4", x: 52, y: 264, radius: 10, labelX: 35, labelAnchor: "end" },
];

export function FingeringDiagram({
  fingering,
  pitch,
  changes,
  animationKey,
}: FingeringDiagramProps) {
  const changeMap = new Map(changes.map((change) => [change.fingerId, change.action]));
  const sharpAction = changeMap.get("SHARP");
  const flatAction = changeMap.get("FLAT");

  return (
    <div className="diagram-card">
      <div className="diagram-card__heading">
        <span>운지 도식</span>
        <span className="diagram-card__pitch">{pitch.displayPitch}</span>
      </div>
      <svg className="fingering-diagram" viewBox="0 0 144 300" aria-hidden="true" focusable="false">
        <path className="diagram-instrument" d="M72 20 V282" />
        <path className="diagram-mouthpiece" d="M63 20 Q72 7 81 20" />
        <path className="diagram-bell" d="M58 282 Q72 293 86 282" />
        <text x="112" y="22" className="diagram-hand-label" textAnchor="middle">왼손</text>
        <text x="27" y="286" className="diagram-hand-label" textAnchor="middle">오른손</text>
        <g key={`${fingering.id}-${animationKey}`}>
          {ROUND_KEYS.map((key) => {
            const pressed = fingering.fingers[key.id] === 1;
            const action = changeMap.get(key.id);
            return (
              <g key={key.id} className={`diagram-key-group ${action ? `is-${action}` : ""}`}>
                {action ? <circle className="diagram-change-ring" cx={key.x} cy={key.y} r={key.radius + 5} /> : null}
                <circle className={`diagram-key ${pressed ? "is-pressed" : "is-open"}`} cx={key.x} cy={key.y} r={key.radius} />
                <text x={key.labelX} y={key.y + 4} textAnchor={key.labelAnchor} className="diagram-key-label">{key.id}</text>
              </g>
            );
          })}
          <g className="diagram-rocker" aria-hidden="true">
            {(sharpAction || flatAction) ? <rect className="diagram-change-ring diagram-change-ring--rocker" x="47" y="123" width="50" height="26" rx="13" /> : null}
            <path className={`diagram-key diagram-rocker__half ${fingering.fingers.SHARP ? "is-pressed" : "is-open"} ${sharpAction ? `is-${sharpAction}` : ""}`} d="M59 126 H72 V146 H59 A10 10 0 0 1 59 126 Z" />
            <path className={`diagram-key diagram-rocker__half ${fingering.fingers.FLAT ? "is-pressed" : "is-open"} ${flatAction ? `is-${flatAction}` : ""}`} d="M72 126 H85 A10 10 0 0 1 85 146 H72 Z" />
            <line className="diagram-rocker__divider" x1="72" y1="127" x2="72" y2="145" />
            <text className="diagram-rocker__label" x="62" y="140" textAnchor="middle">♯</text>
            <text className="diagram-rocker__label" x="82" y="140" textAnchor="middle">♭</text>
          </g>
        </g>
      </svg>
      <div className="diagram-legend" aria-hidden="true">
        <span><i className="legend-dot legend-dot--pressed" /> 막음</span>
        <span><i className="legend-dot legend-dot--open" /> 뗌</span>
      </div>
    </div>
  );
}
