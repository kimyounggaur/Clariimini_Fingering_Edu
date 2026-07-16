export const FINGER_ORDER = [
  "L1",
  "L2",
  "L3",
  "SHARP",
  "FLAT",
  "R1",
  "R2",
  "R3",
  "R4",
] as const;

export type FingerId = (typeof FINGER_ORDER)[number];
export type ContactState = 0 | 1;
export type RegisterId = "low" | "high" | "chromatic";
export type PoseAvailability = "verified-photo" | "diagram-only" | "provisional";
export type PitchId =
  | "C4"
  | "Cs4"
  | "D4"
  | "Ds4"
  | "E4"
  | "F4"
  | "Fs4"
  | "G4"
  | "Gs4"
  | "A4"
  | "As4"
  | "B4"
  | "C5"
  | "D5"
  | "E5"
  | "F5"
  | "G5";

export type FingeringId =
  | "low-c4"
  | "low-d4"
  | "low-e4"
  | "low-f4"
  | "low-g4"
  | "low-a4"
  | "low-b4"
  | "low-c5-default"
  | "high-c5-express-v1"
  | "high-c5-express-v2"
  | "high-c5-express-v3"
  | "high-c5-express-v4"
  | "high-c5-express-v5"
  | "high-d5-express-v1"
  | "high-d5-express-v2"
  | "high-d5-express-v3"
  | "high-d5-express-v4"
  | "high-d5-express-v5"
  | "high-e5-express-v1"
  | "high-e5-express-v2"
  | "high-e5-express-v3"
  | "high-e5-express-v4"
  | "high-e5-express-v5"
  | "high-f5-express-v1"
  | "high-f5-express-v2"
  | "high-f5-express-v3"
  | "high-f5-express-v4"
  | "high-g5-express-v1"
  | "chromatic-cs4-v1"
  | "chromatic-cs4-v2"
  | "chromatic-ds4-v1"
  | "chromatic-ds4-v2"
  | "chromatic-ds4-v3"
  | "chromatic-fs4-v1"
  | "chromatic-fs4-v2"
  | "chromatic-fs4-v3"
  | "chromatic-gs4-v1"
  | "chromatic-gs4-v2"
  | "chromatic-gs4-v3"
  | "chromatic-as4-v1"
  | "chromatic-as4-v2"
  | "chromatic-as4-v3"
  | "chromatic-as4-v4";

export interface PitchDefinition {
  id: PitchId;
  displayPitch: string;
  sourcePitch: string;
  midi: number;
  frequencyHz: number;
  primarySolfege: string;
  alternateSolfege?: string;
  notationPolicy: "education-c4-anchor";
}

export interface FingeringVariant {
  id: FingeringId;
  pitchId: PitchId;
  register: RegisterId;
  digit: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  shortcut: string;
  variantIndex: number;
  variantLabel: string;
  fingers: Readonly<Record<FingerId, ContactState>>;
  poseId: string | null;
  poseAvailability: PoseAvailability;
  sourceAssetId: string | null;
  evidence: readonly string[];
  colorToken: string;
}

export interface FingerChange {
  fingerId: FingerId;
  from: ContactState;
  to: ContactState;
  action: "press" | "release";
  description: string;
}

export const FINGER_LABELS: Readonly<Record<FingerId, string>> = Object.freeze({
  L1: "왼손 검지",
  L2: "왼손 중지",
  L3: "왼손 약지",
  SHARP: "반음 샤프 rocker",
  FLAT: "반음 플랫 rocker",
  R1: "오른손 검지",
  R2: "오른손 중지",
  R3: "오른손 약지",
  R4: "오른손 새끼",
});

export function makeFingering(
  L1: ContactState,
  L2: ContactState,
  L3: ContactState,
  SHARP: ContactState,
  FLAT: ContactState,
  R1: ContactState,
  R2: ContactState,
  R3: ContactState,
  R4: ContactState,
): Readonly<Record<FingerId, ContactState>> {
  if (SHARP === 1 && FLAT === 1) {
    throw new Error("SHARP와 FLAT rocker는 동시에 누를 수 없습니다.");
  }
  return Object.freeze({ L1, L2, L3, SHARP, FLAT, R1, R2, R3, R4 });
}

function describeAction(fingerId: FingerId, action: FingerChange["action"]): string {
  return `${FINGER_LABELS[fingerId]}를 ${action === "press" ? "누릅니다" : "뗍니다"}.`;
}

/** FINGER_ORDER 순서로 두 운지의 대칭 차이를 반환한다. */
export function getFingerChanges(
  from: Pick<FingeringVariant, "fingers">,
  to: Pick<FingeringVariant, "fingers">,
): FingerChange[] {
  return FINGER_ORDER.flatMap((fingerId): FingerChange[] => {
    const fromState = from.fingers[fingerId];
    const toState = to.fingers[fingerId];
    if (fromState === toState) return [];

    const action: FingerChange["action"] = toState === 1 ? "press" : "release";
    return [{
      fingerId,
      from: fromState,
      to: toState,
      action,
      description: describeAction(fingerId, action),
    }];
  });
}

export function describeFingerChanges(changes: readonly FingerChange[]): string {
  if (changes.length === 0) return "바뀌는 손가락이 없습니다.";

  return changes
    .map((change, index) => {
      const isLast = index === changes.length - 1;
      if (change.action === "press") {
        return `${FINGER_LABELS[change.fingerId]}를 ${isLast ? "누릅니다." : "누르고,"}`;
      }
      return `${FINGER_LABELS[change.fingerId]}를 ${isLast ? "뗍니다." : "떼고,"}`;
    })
    .join(" ");
}

export function describeFingering(
  fingering: Pick<FingeringVariant, "fingers">,
): string {
  const pressed = FINGER_ORDER.filter((fingerId) => fingering.fingers[fingerId] === 1).map(
    (fingerId) => FINGER_LABELS[fingerId],
  );
  return pressed.length === 0
    ? "모든 기본 키를 뗍니다."
    : `${pressed.join(", ")}를 누릅니다.`;
}
