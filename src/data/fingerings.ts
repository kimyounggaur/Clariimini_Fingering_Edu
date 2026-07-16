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

export type NoteId = "C3" | "D3" | "E3" | "F3" | "G3" | "A3" | "B3" | "C4";
export type FingerId = (typeof FINGER_ORDER)[number];
export type ContactState = 0 | 1;
export type Solfege = "도" | "레" | "미" | "파" | "솔" | "라" | "시" | "높은 도";

export interface NoteDefinition {
  id: NoteId;
  button: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  solfege: Solfege;
  scientificPitch: NoteId;
  midi: number;
  frequencyHz: number;
  poseId: NoteId;
  fingers: Readonly<Record<FingerId, ContactState>>;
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
  SHARP: "반음 샤프 키",
  FLAT: "반음 플랫 키",
  R1: "오른손 검지",
  R2: "오른손 중지",
  R3: "오른손 약지",
  R4: "오른손 새끼",
});

function makeFingering(
  L1: ContactState,
  L2: ContactState,
  L3: ContactState,
  R1: ContactState,
  R2: ContactState,
  R3: ContactState,
  R4: ContactState,
): Readonly<Record<FingerId, ContactState>> {
  return Object.freeze({
    L1,
    L2,
    L3,
    SHARP: 0,
    FLAT: 0,
    R1,
    R2,
    R3,
    R4,
  });
}

function makeNote(note: NoteDefinition): NoteDefinition {
  return Object.freeze(note);
}

/** 기본 자연음 8개의 단일 진실 공급원. */
export const NOTES: readonly NoteDefinition[] = Object.freeze([
  makeNote({
    id: "C3",
    button: 1,
    solfege: "도",
    scientificPitch: "C3",
    midi: 48,
    frequencyHz: 130.81,
    poseId: "C3",
    fingers: makeFingering(1, 1, 1, 1, 1, 1, 1),
    colorToken: "note-c3",
  }),
  makeNote({
    id: "D3",
    button: 2,
    solfege: "레",
    scientificPitch: "D3",
    midi: 50,
    frequencyHz: 146.83,
    poseId: "D3",
    fingers: makeFingering(1, 1, 1, 1, 1, 1, 0),
    colorToken: "note-d3",
  }),
  makeNote({
    id: "E3",
    button: 3,
    solfege: "미",
    scientificPitch: "E3",
    midi: 52,
    frequencyHz: 164.81,
    poseId: "E3",
    fingers: makeFingering(1, 1, 1, 1, 1, 0, 0),
    colorToken: "note-e3",
  }),
  makeNote({
    id: "F3",
    button: 4,
    solfege: "파",
    scientificPitch: "F3",
    midi: 53,
    frequencyHz: 174.61,
    poseId: "F3",
    fingers: makeFingering(1, 1, 1, 1, 0, 0, 0),
    colorToken: "note-f3",
  }),
  makeNote({
    id: "G3",
    button: 5,
    solfege: "솔",
    scientificPitch: "G3",
    midi: 55,
    frequencyHz: 196,
    poseId: "G3",
    fingers: makeFingering(1, 1, 1, 0, 0, 0, 0),
    colorToken: "note-g3",
  }),
  makeNote({
    id: "A3",
    button: 6,
    solfege: "라",
    scientificPitch: "A3",
    midi: 57,
    frequencyHz: 220,
    poseId: "A3",
    fingers: makeFingering(1, 1, 0, 0, 0, 0, 0),
    colorToken: "note-a3",
  }),
  makeNote({
    id: "B3",
    button: 7,
    solfege: "시",
    scientificPitch: "B3",
    midi: 59,
    frequencyHz: 246.94,
    poseId: "B3",
    fingers: makeFingering(1, 0, 0, 0, 0, 0, 0),
    colorToken: "note-b3",
  }),
  makeNote({
    id: "C4",
    button: 8,
    solfege: "높은 도",
    scientificPitch: "C4",
    midi: 60,
    frequencyHz: 261.63,
    poseId: "C4",
    fingers: makeFingering(0, 1, 0, 0, 0, 0, 0),
    colorToken: "note-c4",
  }),
]);

export const NOTES_BY_ID: Readonly<Record<NoteId, NoteDefinition>> = Object.freeze(
  Object.fromEntries(NOTES.map((note) => [note.id, note])) as Record<NoteId, NoteDefinition>,
);

export function getNoteById(id: NoteId): NoteDefinition {
  return NOTES_BY_ID[id];
}

function describeAction(fingerId: FingerId, action: FingerChange["action"]): string {
  return `${FINGER_LABELS[fingerId]}를 ${action === "press" ? "누릅니다" : "뗍니다"}.`;
}

/** FINGER_ORDER 순서로 두 운지의 대칭 차이를 반환한다. */
export function getFingerChanges(
  from: NoteDefinition | NoteId,
  to: NoteDefinition | NoteId,
): FingerChange[] {
  const fromNote = typeof from === "string" ? getNoteById(from) : from;
  const toNote = typeof to === "string" ? getNoteById(to) : to;

  return FINGER_ORDER.flatMap((fingerId): FingerChange[] => {
    const fromState = fromNote.fingers[fingerId];
    const toState = toNote.fingers[fingerId];

    if (fromState === toState) {
      return [];
    }

    const action: FingerChange["action"] = toState === 1 ? "press" : "release";
    return [
      {
        fingerId,
        from: fromState,
        to: toState,
        action,
        description: describeAction(fingerId, action),
      },
    ];
  });
}

/** 여러 손가락의 변화를 한 문장으로 묶는다. */
export function describeFingerChanges(changes: readonly FingerChange[]): string {
  if (changes.length === 0) {
    return "바뀌는 손가락이 없습니다.";
  }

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

/** 현재 눌린 접점을 색에 의존하지 않는 문장으로 설명한다. */
export function describeFingering(note: NoteDefinition | NoteId): string {
  const definition = typeof note === "string" ? getNoteById(note) : note;
  const pressed = FINGER_ORDER.filter((fingerId) => definition.fingers[fingerId] === 1).map(
    (fingerId) => FINGER_LABELS[fingerId],
  );

  return pressed.length === 0
    ? "모든 기본 키를 뗍니다."
    : `${pressed.join(", ")}를 누릅니다.`;
}
