import { describe, expect, it } from "vitest";

import {
  FINGER_ORDER,
  NOTES,
  describeFingerChanges,
  describeFingering,
  getFingerChanges,
  getNoteById,
  type ContactState,
  type FingerId,
  type NoteId,
} from "../../src/data/fingerings";
import {
  CANONICAL_POSES,
  POSE_MANIFEST,
  getCanonicalPose,
} from "../../src/data/poseManifest";

const EXPECTED = [
  ["C3", 1, "도", 48, 130.81, [1, 1, 1, 0, 0, 1, 1, 1, 1]],
  ["D3", 2, "레", 50, 146.83, [1, 1, 1, 0, 0, 1, 1, 1, 0]],
  ["E3", 3, "미", 52, 164.81, [1, 1, 1, 0, 0, 1, 1, 0, 0]],
  ["F3", 4, "파", 53, 174.61, [1, 1, 1, 0, 0, 1, 0, 0, 0]],
  ["G3", 5, "솔", 55, 196, [1, 1, 1, 0, 0, 0, 0, 0, 0]],
  ["A3", 6, "라", 57, 220, [1, 1, 0, 0, 0, 0, 0, 0, 0]],
  ["B3", 7, "시", 59, 246.94, [1, 0, 0, 0, 0, 0, 0, 0, 0]],
  ["C4", 8, "높은 도", 60, 261.63, [0, 1, 0, 0, 0, 0, 0, 0, 0]],
] as const;

const ADJACENT_RELEASES: readonly [NoteId, NoteId, readonly FingerId[]][] = [
  ["C3", "D3", ["R4"]],
  ["D3", "E3", ["R3"]],
  ["E3", "F3", ["R2"]],
  ["F3", "G3", ["R1"]],
  ["G3", "A3", ["L3"]],
  ["A3", "B3", ["L2"]],
  ["B3", "C4", ["L1", "L2"]],
];

describe("기본 운지 데이터", () => {
  it("1~8의 음명, 주파수와 손가락 패턴이 명세와 정확히 일치한다", () => {
    expect(NOTES).toHaveLength(8);

    EXPECTED.forEach(([id, button, solfege, midi, frequencyHz, pattern], index) => {
      const note = NOTES[index];
      expect(note).toMatchObject({
        id,
        button,
        solfege,
        scientificPitch: id,
        midi,
        frequencyHz,
        poseId: id,
      });
      expect(FINGER_ORDER.map((fingerId) => note.fingers[fingerId])).toEqual(pattern);
      expect(note.fingers.SHARP).toBe(0);
      expect(note.fingers.FLAT).toBe(0);
      expect(getNoteById(id)).toBe(note);
    });
  });

  it("인접 음계의 정방향과 역방향 변화를 모두 계산한다", () => {
    for (const [from, to, fingerIds] of ADJACENT_RELEASES) {
      const forward = getFingerChanges(from, to);
      const backward = getFingerChanges(to, from);

      expect(forward.map((change) => change.fingerId)).toEqual(fingerIds);
      expect(backward.map((change) => change.fingerId)).toEqual(fingerIds);

      forward.forEach((change, index) => {
        expect(backward[index]).toMatchObject({
          fingerId: change.fingerId,
          from: change.to,
          to: change.from,
          action: change.action === "press" ? "release" : "press",
        });
      });
    }
  });

  it("비인접 전환과 같은 음 전환을 올바르게 처리한다", () => {
    expect(getFingerChanges("C3", "C4").map(({ fingerId, action }) => [fingerId, action])).toEqual([
      ["L1", "release"],
      ["L3", "release"],
      ["R1", "release"],
      ["R2", "release"],
      ["R3", "release"],
      ["R4", "release"],
    ]);
    expect(getFingerChanges("E3", "E3")).toEqual([]);
  });

  it("접촉 상태와 변화를 자연스러운 한국어 문장으로 설명한다", () => {
    expect(getFingerChanges("C3", "D3")[0].description).toBe("오른손 새끼를 뗍니다.");
    expect(describeFingerChanges(getFingerChanges("B3", "C4"))).toBe(
      "왼손 검지를 떼고, 왼손 중지를 누릅니다.",
    );
    expect(describeFingerChanges([])).toBe("바뀌는 손가락이 없습니다.");
    expect(describeFingering("C4")).toBe("왼손 중지를 누릅니다.");
  });

  it("모든 상태 값은 0 또는 1이다", () => {
    const validStates = new Set<ContactState>([0, 1]);
    for (const note of NOTES) {
      for (const fingerId of FINGER_ORDER) {
        expect(validStates.has(note.fingers[fingerId])).toBe(true);
      }
    }
  });
});

describe("pose manifest", () => {
  it("정면 25장과 독립 사선 10장을 빠짐없이 격리한다", () => {
    expect(POSE_MANIFEST).toHaveLength(35);
    expect(new Set(POSE_MANIFEST.map((pose) => pose.sourcePath)).size).toBe(35);
    expect(POSE_MANIFEST.filter((pose) => pose.view === "front")).toHaveLength(25);

    const anglePoses = POSE_MANIFEST.filter((pose) => pose.kind === "unmapped-view");
    expect(anglePoses).toHaveLength(10);
    anglePoses.forEach((pose) => {
      expect(pose).toMatchObject({ status: "provisional", pairedPoseId: null, noteId: null });
    });
  });

  it("기본 8음만 canonical selector에 들어간다", () => {
    expect(Object.keys(CANONICAL_POSES)).toEqual([
      "C3",
      "D3",
      "E3",
      "F3",
      "G3",
      "A3",
      "B3",
      "C4",
    ]);

    for (const note of NOTES) {
      const pose = getCanonicalPose(note.id);
      expect(pose).toMatchObject({
        id: note.poseId,
        noteId: note.id,
        slug: note.id.toLowerCase(),
        status: "mvp-canonical",
      });
      expect(pose.derivatives[640]).toBe(`/generated/poses/${pose.slug}-640.webp`);
      expect(pose.derivatives[960]).toBe(`/generated/poses/${pose.slug}-960.webp`);
      expect(pose.derivatives[1280]).toBe(`/generated/poses/${pose.slug}-1280.webp`);
      expect(pose.sourcePath.startsWith("01 Source/")).toBe(true);
    }
  });
});
