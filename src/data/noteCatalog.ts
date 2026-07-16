import {
  makeFingering,
  type ContactState,
  type FingeringId,
  type FingeringVariant,
  type PitchDefinition,
  type PitchId,
  type RegisterId,
} from "./fingerings";

export const REGISTER_LABELS: Readonly<Record<RegisterId, string>> = Object.freeze({
  low: "낮은 계이름",
  high: "높은 계이름",
  chromatic: "반음",
});

export const REGISTER_SHORT_LABELS: Readonly<Record<RegisterId, string>> = Object.freeze({
  low: "Ctrl",
  high: "Shift",
  chromatic: "Alt",
});

function pitch(definition: Omit<PitchDefinition, "notationPolicy">): PitchDefinition {
  return Object.freeze({ ...definition, notationPolicy: "education-c4-anchor" });
}

export const PITCHES: readonly PitchDefinition[] = Object.freeze([
  pitch({ id: "C4", displayPitch: "C4", sourcePitch: "C3", midi: 60, frequencyHz: 261.63, primarySolfege: "도" }),
  pitch({ id: "Cs4", displayPitch: "C♯4/D♭4", sourcePitch: "C♯3/D♭3", midi: 61, frequencyHz: 277.18, primarySolfege: "도♯", alternateSolfege: "레♭" }),
  pitch({ id: "D4", displayPitch: "D4", sourcePitch: "D3", midi: 62, frequencyHz: 293.66, primarySolfege: "레" }),
  pitch({ id: "Ds4", displayPitch: "D♯4/E♭4", sourcePitch: "D♯3/E♭3", midi: 63, frequencyHz: 311.13, primarySolfege: "레♯", alternateSolfege: "미♭" }),
  pitch({ id: "E4", displayPitch: "E4", sourcePitch: "E3", midi: 64, frequencyHz: 329.63, primarySolfege: "미" }),
  pitch({ id: "F4", displayPitch: "F4", sourcePitch: "F3", midi: 65, frequencyHz: 349.23, primarySolfege: "파" }),
  pitch({ id: "Fs4", displayPitch: "F♯4/G♭4", sourcePitch: "F♯3/G♭3", midi: 66, frequencyHz: 369.99, primarySolfege: "파♯", alternateSolfege: "솔♭" }),
  pitch({ id: "G4", displayPitch: "G4", sourcePitch: "G3", midi: 67, frequencyHz: 392, primarySolfege: "솔" }),
  pitch({ id: "Gs4", displayPitch: "G♯4/A♭4", sourcePitch: "G♯3/A♭3", midi: 68, frequencyHz: 415.3, primarySolfege: "솔♯", alternateSolfege: "라♭" }),
  pitch({ id: "A4", displayPitch: "A4", sourcePitch: "A3", midi: 69, frequencyHz: 440, primarySolfege: "라" }),
  pitch({ id: "As4", displayPitch: "A♯4/B♭4", sourcePitch: "A♯3/B♭3", midi: 70, frequencyHz: 466.16, primarySolfege: "라♯", alternateSolfege: "시♭" }),
  pitch({ id: "B4", displayPitch: "B4", sourcePitch: "B3", midi: 71, frequencyHz: 493.88, primarySolfege: "시" }),
  pitch({ id: "C5", displayPitch: "C5", sourcePitch: "C4", midi: 72, frequencyHz: 523.25, primarySolfege: "높은 도" }),
  pitch({ id: "D5", displayPitch: "D5", sourcePitch: "D4 Express", midi: 74, frequencyHz: 587.33, primarySolfege: "높은 레" }),
  pitch({ id: "E5", displayPitch: "E5", sourcePitch: "E4 Express", midi: 76, frequencyHz: 659.25, primarySolfege: "높은 미" }),
  pitch({ id: "F5", displayPitch: "F5", sourcePitch: "F4 Express", midi: 77, frequencyHz: 698.46, primarySolfege: "높은 파" }),
  pitch({ id: "G5", displayPitch: "G5", sourcePitch: "G4 Express", midi: 79, frequencyHz: 783.99, primarySolfege: "높은 솔" }),
]);

export const PITCH_CATALOG = Object.freeze(
  Object.fromEntries(PITCHES.map((definition) => [definition.id, definition])) as Record<PitchId, PitchDefinition>,
);

const NATURAL_EVIDENCE = Object.freeze([
  "01 Source canonical 정면 포즈",
  "Clarii Mini 공식 기본 운지표",
]);
const EXPRESS_EVIDENCE = Object.freeze([
  "Clarii Mini 공식 Express High 운지표",
  "docs/EXPRESS_HIGH_EVIDENCE.md",
]);
const CHROMATIC_EVIDENCE = Object.freeze([
  "Clarii Mini 공식 기본 반음 운지표",
  "사진은 실기 검증 전이므로 diagram-only",
]);

function variant(definition: FingeringVariant): FingeringVariant {
  return Object.freeze(definition);
}

export const LOW_FINGERINGS: readonly FingeringVariant[] = Object.freeze([
  variant({ id: "low-c4", pitchId: "C4", register: "low", digit: 1, shortcut: "Ctrl+1", variantIndex: 1, variantLabel: "기본 운지", fingers: makeFingering(1,1,1,0,0,1,1,1,1), poseId: "C3", poseAvailability: "verified-photo", sourceAssetId: "front-20", evidence: NATURAL_EVIDENCE, colorToken: "note-c3" }),
  variant({ id: "low-d4", pitchId: "D4", register: "low", digit: 2, shortcut: "Ctrl+2", variantIndex: 1, variantLabel: "기본 운지", fingers: makeFingering(1,1,1,0,0,1,1,1,0), poseId: "D3", poseAvailability: "verified-photo", sourceAssetId: "front-19", evidence: NATURAL_EVIDENCE, colorToken: "note-d3" }),
  variant({ id: "low-e4", pitchId: "E4", register: "low", digit: 3, shortcut: "Ctrl+3", variantIndex: 1, variantLabel: "기본 운지", fingers: makeFingering(1,1,1,0,0,1,1,0,0), poseId: "E3", poseAvailability: "verified-photo", sourceAssetId: "front-17", evidence: NATURAL_EVIDENCE, colorToken: "note-e3" }),
  variant({ id: "low-f4", pitchId: "F4", register: "low", digit: 4, shortcut: "Ctrl+4", variantIndex: 1, variantLabel: "기본 운지", fingers: makeFingering(1,1,1,0,0,1,0,0,0), poseId: "F3", poseAvailability: "verified-photo", sourceAssetId: "front-16", evidence: NATURAL_EVIDENCE, colorToken: "note-f3" }),
  variant({ id: "low-g4", pitchId: "G4", register: "low", digit: 5, shortcut: "Ctrl+5", variantIndex: 1, variantLabel: "기본 운지", fingers: makeFingering(1,1,1,0,0,0,0,0,0), poseId: "G3", poseAvailability: "verified-photo", sourceAssetId: "front-11", evidence: NATURAL_EVIDENCE, colorToken: "note-g3" }),
  variant({ id: "low-a4", pitchId: "A4", register: "low", digit: 6, shortcut: "Ctrl+6", variantIndex: 1, variantLabel: "기본 운지", fingers: makeFingering(1,1,0,0,0,0,0,0,0), poseId: "A3", poseAvailability: "verified-photo", sourceAssetId: "front-06", evidence: NATURAL_EVIDENCE, colorToken: "note-a3" }),
  variant({ id: "low-b4", pitchId: "B4", register: "low", digit: 7, shortcut: "Ctrl+7", variantIndex: 1, variantLabel: "기본 운지", fingers: makeFingering(1,0,0,0,0,0,0,0,0), poseId: "B3", poseAvailability: "verified-photo", sourceAssetId: "front-24", evidence: NATURAL_EVIDENCE, colorToken: "note-b3" }),
  variant({ id: "low-c5-default", pitchId: "C5", register: "low", digit: 8, shortcut: "Ctrl+8", variantIndex: 1, variantLabel: "기본 음역 종점", fingers: makeFingering(0,1,0,0,0,0,0,0,0), poseId: "C4", poseAvailability: "verified-photo", sourceAssetId: "front-25", evidence: NATURAL_EVIDENCE, colorToken: "note-c4" }),
]);

type LeftPattern = "000" | "001" | "010" | "100" | "011";

const LEFT_LABELS: Readonly<Record<LeftPattern, string>> = Object.freeze({
  "000": "왼손 열림",
  "001": "왼손 약지 보조",
  "010": "왼손 중지 보조",
  "100": "왼손 검지 보조",
  "011": "왼손 중지+약지 보조",
});

interface ExpressSpec {
  slug: "c5" | "d5" | "e5" | "f5" | "g5";
  pitchId: "C5" | "D5" | "E5" | "F5" | "G5";
  digit: 1 | 2 | 3 | 4 | 5;
  right: readonly [ContactState, ContactState, ContactState, ContactState];
  left: readonly LeftPattern[];
}

const EXPRESS_SPECS: readonly ExpressSpec[] = Object.freeze([
  { slug: "c5", pitchId: "C5", digit: 1, right: [1,1,1,1], left: ["000","001","010","100","011"] },
  { slug: "d5", pitchId: "D5", digit: 2, right: [1,1,1,0], left: ["000","001","010","100","011"] },
  { slug: "e5", pitchId: "E5", digit: 3, right: [1,1,0,0], left: ["000","001","010","100","011"] },
  { slug: "f5", pitchId: "F5", digit: 4, right: [1,0,0,0], left: ["000","001","010","011"] },
  { slug: "g5", pitchId: "G5", digit: 5, right: [0,0,0,0], left: ["001"] },
]);

export const HIGH_FINGERINGS: readonly FingeringVariant[] = Object.freeze(
  EXPRESS_SPECS.flatMap((spec) => spec.left.map((left, index) => {
    const [L1, L2, L3] = [...left].map(Number) as [ContactState, ContactState, ContactState];
    const [R1, R2, R3, R4] = spec.right;
    const variantIndex = index + 1;
    const id = `high-${spec.slug}-express-v${variantIndex}` as FingeringId;
    return variant({
      id,
      pitchId: spec.pitchId,
      register: "high",
      digit: spec.digit,
      shortcut: `Shift+${spec.digit}`,
      variantIndex,
      variantLabel: `${variantIndex === 1 ? "대표 · " : "대체 · "}${LEFT_LABELS[left]}`,
      fingers: makeFingering(L1,L2,L3,0,0,R1,R2,R3,R4),
      poseId: null,
      poseAvailability: "diagram-only",
      sourceAssetId: null,
      evidence: EXPRESS_EVIDENCE,
      colorToken: "note-high",
    });
  })),
);

export const CHROMATIC_FINGERINGS: readonly FingeringVariant[] = Object.freeze([
  variant({ id:"chromatic-cs4-v1", pitchId:"Cs4", register:"chromatic", digit:1, shortcut:"Alt+1", variantIndex:1, variantLabel:"대표 · 아래 음 + 샤프 rocker", fingers:makeFingering(1,1,1,1,0,1,1,1,1), poseId:null, poseAvailability:"diagram-only", sourceAssetId:null, evidence:CHROMATIC_EVIDENCE, colorToken:"note-chromatic" }),
  variant({ id:"chromatic-cs4-v2", pitchId:"Cs4", register:"chromatic", digit:1, shortcut:"Alt+1", variantIndex:2, variantLabel:"대체 · 위 음 + 플랫 rocker", fingers:makeFingering(1,1,1,0,1,1,1,1,0), poseId:null, poseAvailability:"diagram-only", sourceAssetId:null, evidence:CHROMATIC_EVIDENCE, colorToken:"note-chromatic" }),
  variant({ id:"chromatic-ds4-v1", pitchId:"Ds4", register:"chromatic", digit:2, shortcut:"Alt+2", variantIndex:1, variantLabel:"대표 · 포크", fingers:makeFingering(1,1,1,0,0,1,1,0,1), poseId:null, poseAvailability:"diagram-only", sourceAssetId:null, evidence:CHROMATIC_EVIDENCE, colorToken:"note-chromatic" }),
  variant({ id:"chromatic-ds4-v2", pitchId:"Ds4", register:"chromatic", digit:2, shortcut:"Alt+2", variantIndex:2, variantLabel:"대체 · 아래 음 + 샤프 rocker", fingers:makeFingering(1,1,1,1,0,1,1,1,0), poseId:null, poseAvailability:"diagram-only", sourceAssetId:null, evidence:CHROMATIC_EVIDENCE, colorToken:"note-chromatic" }),
  variant({ id:"chromatic-ds4-v3", pitchId:"Ds4", register:"chromatic", digit:2, shortcut:"Alt+2", variantIndex:3, variantLabel:"대체 · 위 음 + 플랫 rocker", fingers:makeFingering(1,1,1,0,1,1,1,0,0), poseId:null, poseAvailability:"diagram-only", sourceAssetId:null, evidence:CHROMATIC_EVIDENCE, colorToken:"note-chromatic" }),
  variant({ id:"chromatic-fs4-v1", pitchId:"Fs4", register:"chromatic", digit:3, shortcut:"Alt+3", variantIndex:1, variantLabel:"대표 · 포크", fingers:makeFingering(1,1,1,0,0,0,1,0,0), poseId:null, poseAvailability:"diagram-only", sourceAssetId:null, evidence:CHROMATIC_EVIDENCE, colorToken:"note-chromatic" }),
  variant({ id:"chromatic-fs4-v2", pitchId:"Fs4", register:"chromatic", digit:3, shortcut:"Alt+3", variantIndex:2, variantLabel:"대체 · 아래 음 + 샤프 rocker", fingers:makeFingering(1,1,1,1,0,1,0,0,0), poseId:null, poseAvailability:"diagram-only", sourceAssetId:null, evidence:CHROMATIC_EVIDENCE, colorToken:"note-chromatic" }),
  variant({ id:"chromatic-fs4-v3", pitchId:"Fs4", register:"chromatic", digit:3, shortcut:"Alt+3", variantIndex:3, variantLabel:"대체 · 위 음 + 플랫 rocker", fingers:makeFingering(1,1,1,0,1,0,0,0,0), poseId:null, poseAvailability:"diagram-only", sourceAssetId:null, evidence:CHROMATIC_EVIDENCE, colorToken:"note-chromatic" }),
  variant({ id:"chromatic-gs4-v1", pitchId:"Gs4", register:"chromatic", digit:4, shortcut:"Alt+4", variantIndex:1, variantLabel:"대표 · 포크", fingers:makeFingering(1,1,0,0,0,1,0,0,0), poseId:null, poseAvailability:"diagram-only", sourceAssetId:null, evidence:CHROMATIC_EVIDENCE, colorToken:"note-chromatic" }),
  variant({ id:"chromatic-gs4-v2", pitchId:"Gs4", register:"chromatic", digit:4, shortcut:"Alt+4", variantIndex:2, variantLabel:"대체 · 아래 음 + 샤프 rocker", fingers:makeFingering(1,1,1,1,0,0,0,0,0), poseId:null, poseAvailability:"diagram-only", sourceAssetId:null, evidence:CHROMATIC_EVIDENCE, colorToken:"note-chromatic" }),
  variant({ id:"chromatic-gs4-v3", pitchId:"Gs4", register:"chromatic", digit:4, shortcut:"Alt+4", variantIndex:3, variantLabel:"대체 · 위 음 + 플랫 rocker", fingers:makeFingering(1,1,0,0,1,0,0,0,0), poseId:null, poseAvailability:"diagram-only", sourceAssetId:null, evidence:CHROMATIC_EVIDENCE, colorToken:"note-chromatic" }),
  variant({ id:"chromatic-as4-v1", pitchId:"As4", register:"chromatic", digit:5, shortcut:"Alt+5", variantIndex:1, variantLabel:"대표 · 포크 1+3", fingers:makeFingering(1,0,1,0,0,0,0,0,0), poseId:null, poseAvailability:"diagram-only", sourceAssetId:null, evidence:CHROMATIC_EVIDENCE, colorToken:"note-chromatic" }),
  variant({ id:"chromatic-as4-v2", pitchId:"As4", register:"chromatic", digit:5, shortcut:"Alt+5", variantIndex:2, variantLabel:"대체 · 1&1", fingers:makeFingering(1,0,0,0,0,1,0,0,0), poseId:null, poseAvailability:"diagram-only", sourceAssetId:null, evidence:CHROMATIC_EVIDENCE, colorToken:"note-chromatic" }),
  variant({ id:"chromatic-as4-v3", pitchId:"As4", register:"chromatic", digit:5, shortcut:"Alt+5", variantIndex:3, variantLabel:"대체 · 아래 음 + 샤프 rocker", fingers:makeFingering(1,1,0,1,0,0,0,0,0), poseId:null, poseAvailability:"diagram-only", sourceAssetId:null, evidence:CHROMATIC_EVIDENCE, colorToken:"note-chromatic" }),
  variant({ id:"chromatic-as4-v4", pitchId:"As4", register:"chromatic", digit:5, shortcut:"Alt+5", variantIndex:4, variantLabel:"대체 · 위 음 + 플랫 rocker", fingers:makeFingering(1,0,0,0,1,0,0,0,0), poseId:null, poseAvailability:"diagram-only", sourceAssetId:null, evidence:CHROMATIC_EVIDENCE, colorToken:"note-chromatic" }),
]);

export const FINGERINGS: readonly FingeringVariant[] = Object.freeze([
  ...LOW_FINGERINGS,
  ...HIGH_FINGERINGS,
  ...CHROMATIC_FINGERINGS,
]);

export const FINGERING_CATALOG = Object.freeze(
  Object.fromEntries(FINGERINGS.map((fingering) => [fingering.id, fingering])) as Record<FingeringId, FingeringVariant>,
);

export const DEFAULT_FINGERING_IDS: Readonly<Record<RegisterId, readonly FingeringId[]>> = Object.freeze({
  low: Object.freeze(LOW_FINGERINGS.map((item) => item.id)),
  high: Object.freeze(EXPRESS_SPECS.map((spec) => `high-${spec.slug}-express-v1` as FingeringId)),
  chromatic: Object.freeze([
    "chromatic-cs4-v1",
    "chromatic-ds4-v1",
    "chromatic-fs4-v1",
    "chromatic-gs4-v1",
    "chromatic-as4-v1",
  ] as FingeringId[]),
});

export interface ShortcutBinding {
  register: RegisterId;
  digit: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  ctrl: boolean;
  shift: boolean;
  alt: boolean;
  defaultFingeringId: FingeringId;
}

export const SHORTCUT_BINDINGS: readonly ShortcutBinding[] = Object.freeze([
  ...DEFAULT_FINGERING_IDS.low.map((defaultFingeringId, index) => ({ register:"low" as const, digit:(index + 1) as ShortcutBinding["digit"], ctrl:true, shift:false, alt:false, defaultFingeringId })),
  ...DEFAULT_FINGERING_IDS.high.map((defaultFingeringId, index) => ({ register:"high" as const, digit:(index + 1) as ShortcutBinding["digit"], ctrl:false, shift:true, alt:false, defaultFingeringId })),
  ...DEFAULT_FINGERING_IDS.chromatic.map((defaultFingeringId, index) => ({ register:"chromatic" as const, digit:(index + 1) as ShortcutBinding["digit"], ctrl:false, shift:false, alt:true, defaultFingeringId })),
]);

export function getPitchById(id: PitchId): PitchDefinition {
  return PITCH_CATALOG[id];
}

export function getFingeringById(id: FingeringId): FingeringVariant {
  return FINGERING_CATALOG[id];
}

export function getPitchForFingering(
  fingering: FingeringVariant | FingeringId,
): PitchDefinition {
  const definition = typeof fingering === "string" ? getFingeringById(fingering) : fingering;
  return getPitchById(definition.pitchId);
}

export function getDefaultFingerings(register: RegisterId): readonly FingeringVariant[] {
  return DEFAULT_FINGERING_IDS[register].map(getFingeringById);
}

export function getVariants(
  register: RegisterId,
  pitchId: PitchId,
): readonly FingeringVariant[] {
  return FINGERINGS.filter((item) => item.register === register && item.pitchId === pitchId);
}
