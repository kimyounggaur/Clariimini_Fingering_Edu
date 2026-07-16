import { describe, expect, it } from "vitest";

import {
  FINGER_ORDER,
  describeFingerChanges,
  describeFingering,
  getFingerChanges,
  makeFingering,
  type FingeringVariant,
  type PitchId,
} from "../../src/data/fingerings";
import {
  CHROMATIC_FINGERINGS,
  FINGERINGS,
  HIGH_FINGERINGS,
  LOW_FINGERINGS,
  PITCHES,
  SHORTCUT_BINDINGS,
  getFingeringById,
  getPitchForFingering,
  getVariants,
} from "../../src/data/noteCatalog";

function fingeringBits(fingering: Pick<FingeringVariant, "fingers">): string {
  const bits = FINGER_ORDER.map((fingerId) => fingering.fingers[fingerId]).join("");
  return `${bits.slice(0, 3)}|${bits.slice(3, 5)}|${bits.slice(5)}`;
}

const LOW_EXPECTED = [
  { id: "low-c4", pitchId: "C4", sourcePitch: "C3", displayPitch: "C4", midi: 60, hz: 261.63, bits: "111|00|1111", poseId: "C3" },
  { id: "low-d4", pitchId: "D4", sourcePitch: "D3", displayPitch: "D4", midi: 62, hz: 293.66, bits: "111|00|1110", poseId: "D3" },
  { id: "low-e4", pitchId: "E4", sourcePitch: "E3", displayPitch: "E4", midi: 64, hz: 329.63, bits: "111|00|1100", poseId: "E3" },
  { id: "low-f4", pitchId: "F4", sourcePitch: "F3", displayPitch: "F4", midi: 65, hz: 349.23, bits: "111|00|1000", poseId: "F3" },
  { id: "low-g4", pitchId: "G4", sourcePitch: "G3", displayPitch: "G4", midi: 67, hz: 392, bits: "111|00|0000", poseId: "G3" },
  { id: "low-a4", pitchId: "A4", sourcePitch: "A3", displayPitch: "A4", midi: 69, hz: 440, bits: "110|00|0000", poseId: "A3" },
  { id: "low-b4", pitchId: "B4", sourcePitch: "B3", displayPitch: "B4", midi: 71, hz: 493.88, bits: "100|00|0000", poseId: "B3" },
  { id: "low-c5-default", pitchId: "C5", sourcePitch: "C4", displayPitch: "C5", midi: 72, hz: 523.25, bits: "010|00|0000", poseId: "C4" },
] as const;

const HIGH_EXPECTED = [
  ["high-c5-express-v1", "C5", "000|00|1111"],
  ["high-c5-express-v2", "C5", "001|00|1111"],
  ["high-c5-express-v3", "C5", "010|00|1111"],
  ["high-c5-express-v4", "C5", "100|00|1111"],
  ["high-c5-express-v5", "C5", "011|00|1111"],
  ["high-d5-express-v1", "D5", "000|00|1110"],
  ["high-d5-express-v2", "D5", "001|00|1110"],
  ["high-d5-express-v3", "D5", "010|00|1110"],
  ["high-d5-express-v4", "D5", "100|00|1110"],
  ["high-d5-express-v5", "D5", "011|00|1110"],
  ["high-e5-express-v1", "E5", "000|00|1100"],
  ["high-e5-express-v2", "E5", "001|00|1100"],
  ["high-e5-express-v3", "E5", "010|00|1100"],
  ["high-e5-express-v4", "E5", "100|00|1100"],
  ["high-e5-express-v5", "E5", "011|00|1100"],
  ["high-f5-express-v1", "F5", "000|00|1000"],
  ["high-f5-express-v2", "F5", "001|00|1000"],
  ["high-f5-express-v3", "F5", "010|00|1000"],
  ["high-f5-express-v4", "F5", "011|00|1000"],
  ["high-g5-express-v1", "G5", "001|00|0000"],
] as const;

const CHROMATIC_EXPECTED = [
  ["chromatic-cs4-v1", "Cs4", "111|10|1111"],
  ["chromatic-cs4-v2", "Cs4", "111|01|1110"],
  ["chromatic-ds4-v1", "Ds4", "111|00|1101"],
  ["chromatic-ds4-v2", "Ds4", "111|10|1110"],
  ["chromatic-ds4-v3", "Ds4", "111|01|1100"],
  ["chromatic-fs4-v1", "Fs4", "111|00|0100"],
  ["chromatic-fs4-v2", "Fs4", "111|10|1000"],
  ["chromatic-fs4-v3", "Fs4", "111|01|0000"],
  ["chromatic-gs4-v1", "Gs4", "110|00|1000"],
  ["chromatic-gs4-v2", "Gs4", "111|10|0000"],
  ["chromatic-gs4-v3", "Gs4", "110|01|0000"],
  ["chromatic-as4-v1", "As4", "101|00|0000"],
  ["chromatic-as4-v2", "As4", "100|00|1000"],
  ["chromatic-as4-v3", "As4", "110|10|0000"],
  ["chromatic-as4-v4", "As4", "100|01|0000"],
] as const;

const SOURCE_MIDI: Readonly<Record<PitchId, number>> = Object.freeze({
  C4: 48,
  Cs4: 49,
  D4: 50,
  Ds4: 51,
  E4: 52,
  F4: 53,
  Fs4: 54,
  G4: 55,
  Gs4: 56,
  A4: 57,
  As4: 58,
  B4: 59,
  C5: 60,
  D5: 62,
  E5: 64,
  F5: 65,
  G5: 67,
});

describe("확장 운지 단일 진실 공급원", () => {
  it("낮은 C4-C5 8개의 표기, 음높이, 사진 포즈와 비트가 정확하다", () => {
    expect(LOW_FINGERINGS).toHaveLength(8);

    for (const expected of LOW_EXPECTED) {
      const fingering = getFingeringById(expected.id);
      const pitch = getPitchForFingering(fingering);

      expect(fingering).toMatchObject({
        id: expected.id,
        pitchId: expected.pitchId,
        register: "low",
        poseId: expected.poseId,
        poseAvailability: "verified-photo",
        variantIndex: 1,
      });
      expect(pitch).toMatchObject({
        sourcePitch: expected.sourcePitch,
        displayPitch: expected.displayPitch,
        midi: expected.midi,
        frequencyHz: expected.hz,
      });
      expect(fingeringBits(fingering)).toBe(expected.bits);
    }
  });

  it("Express High 자유 조합 20개의 ID와 비트를 빠짐없이 보존한다", () => {
    expect(HIGH_FINGERINGS).toHaveLength(20);
    expect(HIGH_FINGERINGS.map(({ id, pitchId }) => [id, pitchId, fingeringBits(getFingeringById(id))])).toEqual(
      HIGH_EXPECTED,
    );

    for (const fingering of HIGH_FINGERINGS) {
      expect(fingering).toMatchObject({
        register: "high",
        poseId: null,
        poseAvailability: "diagram-only",
      });
    }
    expect(["C5", "D5", "E5", "F5", "G5"].map((pitchId) =>
      getVariants("high", pitchId as PitchId).length,
    )).toEqual([5, 5, 5, 4, 1]);
  });

  it("다섯 반음의 15개 variant 비트와 rocker 상태가 정확하다", () => {
    expect(CHROMATIC_FINGERINGS).toHaveLength(15);
    expect(CHROMATIC_FINGERINGS.map(({ id, pitchId }) => [id, pitchId, fingeringBits(getFingeringById(id))])).toEqual(
      CHROMATIC_EXPECTED,
    );
    expect(["Cs4", "Ds4", "Fs4", "Gs4", "As4"].map((pitchId) =>
      getVariants("chromatic", pitchId as PitchId).length,
    )).toEqual([2, 3, 3, 3, 4]);
  });

  it("43개 FingeringId와 18개 주 단축키 signature가 모두 유일하다", () => {
    expect(FINGERINGS).toHaveLength(43);
    expect(new Set(FINGERINGS.map((fingering) => fingering.id)).size).toBe(43);
    expect(SHORTCUT_BINDINGS).toHaveLength(18);

    const signatures = SHORTCUT_BINDINGS.map(
      ({ ctrl, shift, alt, digit }) => `${Number(ctrl)}${Number(shift)}${Number(alt)}:${digit}`,
    );
    expect(new Set(signatures).size).toBe(signatures.length);
    expect(new Set(SHORTCUT_BINDINGS.map(({ defaultFingeringId }) => defaultFingeringId)).size).toBe(18);
  });

  it("모든 음높이는 source보다 정확히 12 semitone 높고 A4=440 12-TET와 일치한다", () => {
    expect(PITCHES).toHaveLength(17);
    for (const pitch of PITCHES) {
      expect(pitch.midi - SOURCE_MIDI[pitch.id]).toBe(12);
      const calculatedHz = Number((440 * 2 ** ((pitch.midi - 69) / 12)).toFixed(2));
      // 공식 표는 일부 경계값(E5 659.25)을 JS 반올림값(659.26)과
      // 0.01Hz 다르게 적으므로, 표의 두 자리 정밀도 안에서 검증한다.
      expect(Math.abs(pitch.frequencyHz - calculatedHz)).toBeLessThanOrEqual(0.01);
      expect(pitch.notationPolicy).toBe("education-c4-anchor");
    }
  });

  it("모든 운지는 9개 접점과 유효 상태를 가지며 두 rocker를 동시에 누르지 않는다", () => {
    for (const fingering of FINGERINGS) {
      expect(Object.keys(fingering.fingers)).toEqual(FINGER_ORDER);
      expect(FINGER_ORDER.map((fingerId) => fingering.fingers[fingerId]).every((state) => state === 0 || state === 1)).toBe(true);
      expect(fingering.fingers.SHARP + fingering.fingers.FLAT).toBeLessThanOrEqual(1);
    }

    expect(() => makeFingering(0, 0, 0, 1, 1, 0, 0, 0, 0)).toThrow(/동시에/);
  });

  it("low C5와 high C5는 같은 음높이·소리지만 서로 다른 운지다", () => {
    const low = getFingeringById("low-c5-default");
    const high = getFingeringById("high-c5-express-v1");
    const lowPitch = getPitchForFingering(low);
    const highPitch = getPitchForFingering(high);

    expect(low.pitchId).toBe("C5");
    expect(high.pitchId).toBe("C5");
    expect(lowPitch).toBe(highPitch);
    expect(lowPitch).toMatchObject({ midi: 72, frequencyHz: 523.25 });
    expect(fingeringBits(low)).toBe("010|00|0000");
    expect(fingeringBits(high)).toBe("000|00|1111");
  });

  it("같은 high pitch의 모든 variant가 동일 MIDI와 Hz를 공유한다", () => {
    for (const pitchId of ["C5", "D5", "E5", "F5", "G5"] as const) {
      const variants = getVariants("high", pitchId);
      const pitches = variants.map(getPitchForFingering);
      expect(new Set(pitches.map(({ midi }) => midi)).size).toBe(1);
      expect(new Set(pitches.map(({ frequencyHz }) => frequencyHz)).size).toBe(1);
    }
  });

  it("자연음·같은 음 variant·rocker 전환의 다중 접점 변화를 계산한다", () => {
    const c5Changes = getFingerChanges(
      getFingeringById("low-c5-default"),
      getFingeringById("high-c5-express-v1"),
    );
    expect(c5Changes.map(({ fingerId, action }) => [fingerId, action])).toEqual([
      ["L2", "release"],
      ["R1", "press"],
      ["R2", "press"],
      ["R3", "press"],
      ["R4", "press"],
    ]);

    const rockerChanges = getFingerChanges(
      getFingeringById("chromatic-cs4-v1"),
      getFingeringById("chromatic-cs4-v2"),
    );
    expect(rockerChanges.map(({ fingerId, action }) => [fingerId, action])).toEqual([
      ["SHARP", "release"],
      ["FLAT", "press"],
      ["R4", "release"],
    ]);
    expect(describeFingerChanges(rockerChanges)).toContain("반음 샤프 rocker");
    expect(describeFingering(getFingeringById("chromatic-cs4-v1"))).toContain("반음 샤프 rocker");
  });
});
