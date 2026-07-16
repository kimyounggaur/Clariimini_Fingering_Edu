export type PoseStatus = "mvp-canonical" | "provisional";
export type PoseKind = "canonical" | "alternate" | "unmapped-view";
export type PoseView = "front" | "angle";
export type CanonicalPoseId = "C3" | "D3" | "E3" | "F3" | "G3" | "A3" | "B3" | "C4";
export type PoseSlug = Lowercase<CanonicalPoseId>;
export type DerivativeWidth = 640 | 960 | 1280;

export interface PoseDimensions {
  width: number;
  height: number;
}

export type PoseDerivatives = Readonly<Record<DerivativeWidth, string>>;

export interface PoseManifestEntry {
  id: string;
  fileName: string;
  sourcePath: string;
  kind: PoseKind;
  view: PoseView;
  status: PoseStatus;
  noteId: CanonicalPoseId | null;
  pairedPoseId: CanonicalPoseId | null;
  meaning: string;
  dimensions: Readonly<PoseDimensions>;
  bytes: number;
  sha256: string;
  validationNote: string;
  slug: PoseSlug | null;
  derivatives: PoseDerivatives | null;
}

export interface CanonicalPoseEntry extends PoseManifestEntry {
  id: CanonicalPoseId;
  kind: "canonical";
  view: "front";
  status: "mvp-canonical";
  noteId: CanonicalPoseId;
  slug: PoseSlug;
  derivatives: PoseDerivatives;
}

interface SourceMetadata {
  number: number;
  suffix: string;
  width: number;
  height: number;
  bytes: number;
  sha256: string;
  meaning: string;
  noteId?: CanonicalPoseId;
  validationNote?: string;
}

const SOURCE_PREFIX = "계이름 운지(크몽)[작업용]";

function derivativesFor(slug: PoseSlug): PoseDerivatives {
  return Object.freeze({
    640: `/generated/poses/${slug}-640.webp`,
    960: `/generated/poses/${slug}-960.webp`,
    1280: `/generated/poses/${slug}-1280.webp`,
  });
}

function makeFrontPose(metadata: SourceMetadata): PoseManifestEntry {
  const fileName = `${SOURCE_PREFIX}디테일01-${metadata.number}${metadata.suffix}.png`;
  const noteId = metadata.noteId ?? null;
  const slug = noteId ? (noteId.toLowerCase() as PoseSlug) : null;

  return Object.freeze({
    id: noteId ?? `front-${String(metadata.number).padStart(2, "0")}`,
    fileName,
    sourcePath: `01 Source/${fileName}`,
    kind: noteId ? "canonical" : "alternate",
    view: "front",
    status: noteId ? "mvp-canonical" : "provisional",
    noteId,
    pairedPoseId: null,
    meaning: metadata.meaning,
    dimensions: Object.freeze({ width: metadata.width, height: metadata.height }),
    bytes: metadata.bytes,
    sha256: metadata.sha256,
    validationNote:
      metadata.validationNote ??
      (noteId
        ? "기본 8음의 승인된 정면 canonical 자세"
        : "v1 사용자 화면에서 제외하며 별도 검증 전에는 운지를 확정하지 않음"),
    slug,
    derivatives: slug ? derivativesFor(slug) : null,
  });
}

function makeAnglePose(metadata: Omit<SourceMetadata, "suffix" | "meaning">): PoseManifestEntry {
  const fileName = `${SOURCE_PREFIX}디테일04-${metadata.number}.png`;
  const numberMatchedWarning =
    metadata.number >= 7
      ? "같은 번호의 정면 자세와 손가락 상태가 다름. 번호로 연결하지 않음"
      : "실제 손가락 상태를 독립 검증하기 전에는 정면 자세와 연결하지 않음";

  return Object.freeze({
    id: `angle-${String(metadata.number).padStart(2, "0")}`,
    fileName,
    sourcePath: `01 Source/${fileName}`,
    kind: "unmapped-view",
    view: "angle",
    status: "provisional",
    noteId: null,
    pairedPoseId: null,
    meaning: `사선/뒷면 후보 자세 ${metadata.number}`,
    dimensions: Object.freeze({ width: metadata.width, height: metadata.height }),
    bytes: metadata.bytes,
    sha256: metadata.sha256,
    validationNote: numberMatchedWarning,
    slug: null,
    derivatives: null,
  });
}

const FRONT_POSES: readonly PoseManifestEntry[] = Object.freeze([
  makeFrontPose({
    number: 1,
    suffix: "솔",
    width: 1623,
    height: 3106,
    bytes: 176973,
    sha256: "0c43faacf3d6c470dcb8a16fff4d187f60c69072fd265fa2b434830bfee5429a",
    meaning: "솔 대체 자세 A",
  }),
  makeFrontPose({
    number: 2,
    suffix: "솔",
    width: 1623,
    height: 3106,
    bytes: 176393,
    sha256: "69ba4a1d67280b4b24a48df19a9648d6358ac728943d3b08882a84bd7d29b7e1",
    meaning: "솔 대체 자세 B",
  }),
  makeFrontPose({
    number: 3,
    suffix: "시b",
    width: 1623,
    height: 3106,
    bytes: 183676,
    sha256: "b5cc02df14b96a8e5f496ae9bbb7f48a5799dd2c8d109f2f39731c7adcedbb05",
    meaning: "B♭ 후보 A",
  }),
  makeFrontPose({
    number: 4,
    suffix: "라b",
    width: 1624,
    height: 3106,
    bytes: 180329,
    sha256: "556f2d4bca81cba45270460aecf24c545654401f0439ab47279de6e2084b0458",
    meaning: "A♭ 후보 A",
  }),
  makeFrontPose({
    number: 5,
    suffix: "라#시b",
    width: 1623,
    height: 3106,
    bytes: 180159,
    sha256: "c4a81311159500c38f1a0126487070fd9c96cc84c1f08fe6b8fd2119f837b8ab",
    meaning: "A♯/B♭ 후보 B",
  }),
  makeFrontPose({
    number: 6,
    suffix: "라",
    width: 1622,
    height: 3106,
    bytes: 179994,
    sha256: "c9161787a11c8436d96a35231f52d152af05c55c3f8a7e8f6de9f1a5909edf8d",
    meaning: "라 canonical",
    noteId: "A3",
  }),
  makeFrontPose({
    number: 7,
    suffix: "라#시b",
    width: 1623,
    height: 3106,
    bytes: 180747,
    sha256: "8d8a0720ceb15fcfdf1ef1f6b35bba379c27a93bb2e62c26ac5e92f1dfd231b7",
    meaning: "A♯/B♭ 후보 C",
    validationNote: "사선 디테일04-7과 불일치. 번호로 연결하지 않음",
  }),
  makeFrontPose({
    number: 8,
    suffix: "솔#라b",
    width: 1623,
    height: 3106,
    bytes: 173882,
    sha256: "b1b1c2621efe4ff691f7cca87d623f266cba07aec30e4492839e8aa1c9295a6f",
    meaning: "G♯/A♭ 후보 B",
    validationNote: "사선 디테일04-8과 불일치. 번호로 연결하지 않음",
  }),
  makeFrontPose({
    number: 9,
    suffix: "솔#라b",
    width: 1623,
    height: 3106,
    bytes: 178020,
    sha256: "64c68fb0ef6d504dd0af23f88b24a79114406ea7bde53dee9727b676d86a5b07",
    meaning: "G♯/A♭ 후보 C",
    validationNote: "사선 디테일04-9와 불일치. 번호로 연결하지 않음",
  }),
  makeFrontPose({
    number: 10,
    suffix: "라#시b",
    width: 1623,
    height: 3106,
    bytes: 180887,
    sha256: "174da07f227a6d7c23a02ac34969d155b05b604284b2c39353ce21b77cc0a45c",
    meaning: "A♯/B♭ 후보 D",
    validationNote: "사선 디테일04-10과 불일치. 번호로 연결하지 않음",
  }),
  makeFrontPose({
    number: 11,
    suffix: "솔",
    width: 1625,
    height: 3106,
    bytes: 174445,
    sha256: "75bb8743f1a3e898a4b15deadfc1c1e29c57cd746e8bfdbf078cabdcb47bc269",
    meaning: "솔 canonical",
    noteId: "G3",
  }),
  makeFrontPose({
    number: 12,
    suffix: "파#",
    width: 1623,
    height: 3106,
    bytes: 171919,
    sha256: "0c5f1ddc7d450f404ebeaf389a61f2612f58fc8d85ef64feba9633d68c2b05b5",
    meaning: "F♯ 후보 A",
  }),
  makeFrontPose({
    number: 13,
    suffix: "도#",
    width: 1623,
    height: 3106,
    bytes: 160087,
    sha256: "74df18ec326982caff5bd263853fd6dd6d194eac6259c6a8e0094bc55dd950da",
    meaning: "C♯ 후보 A",
  }),
  makeFrontPose({
    number: 14,
    suffix: "파#솔b",
    width: 1623,
    height: 3106,
    bytes: 172957,
    sha256: "2f89001a2c28dd615695150687306b0cf5bda01760ab7731830bd46cbb1f0798",
    meaning: "F♯/G♭ 후보 B",
  }),
  makeFrontPose({
    number: 15,
    suffix: "솔b",
    width: 1622,
    height: 3106,
    bytes: 174453,
    sha256: "54331178dc823bf0d95147eb5de5bb68a623f10e9acb6cc870d8cfb88b75a48d",
    meaning: "G♭ 후보 C",
  }),
  makeFrontPose({
    number: 16,
    suffix: "파",
    width: 1622,
    height: 3106,
    bytes: 174346,
    sha256: "d16f707386a10080b17a06017fa48a31ce6bd301c643e7fd4db10882943b0003",
    meaning: "파 canonical",
    noteId: "F3",
  }),
  makeFrontPose({
    number: 17,
    suffix: "미",
    width: 1623,
    height: 3106,
    bytes: 170681,
    sha256: "058dd55a913e9d49e2b23a6cf9b054a6f4fcd863dee00a67964328e7535e708c",
    meaning: "미 canonical",
    noteId: "E3",
  }),
  makeFrontPose({
    number: 18,
    suffix: "미b",
    width: 1623,
    height: 3106,
    bytes: 170099,
    sha256: "2fa952eca0f035ee75e1930a09e7485a8bcb9fd1481d080defc60978c5d462af",
    meaning: "E♭ 후보 A",
  }),
  makeFrontPose({
    number: 19,
    suffix: "레",
    width: 1623,
    height: 3106,
    bytes: 165895,
    sha256: "b772cf0deaf1aca5f92da11ae7c957882b72087c9a7c5de69d728d7683707b42",
    meaning: "레 canonical",
    noteId: "D3",
  }),
  makeFrontPose({
    number: 20,
    suffix: "도",
    width: 1623,
    height: 3106,
    bytes: 160299,
    sha256: "f4666bbd63726b425a821209a5cb629cf2fb45f8c48f3b5ecb823e61fdb4f222",
    meaning: "도 canonical",
    noteId: "C3",
  }),
  makeFrontPose({
    number: 21,
    suffix: "레#",
    width: 1623,
    height: 3106,
    bytes: 165117,
    sha256: "4f13d33f4c4c88767e1ec7bf5538d495d7f7ba3366d6093d010eee6b9858eca3",
    meaning: "D♯ 후보 B",
  }),
  makeFrontPose({
    number: 22,
    suffix: "레b",
    width: 1623,
    height: 3106,
    bytes: 165800,
    sha256: "6958c041a61f2147c6fa9fb028008d216eb9ff9bf6d8542fb6dae7c9c81e7f32",
    meaning: "D♭ 후보 B",
  }),
  makeFrontPose({
    number: 23,
    suffix: "레#미b",
    width: 1622,
    height: 3106,
    bytes: 165719,
    sha256: "a77b89436eb24598981539d1f11d7ced236cc35fec71cbd85ee15bbe0de0d888",
    meaning: "D♯/E♭ 후보 C",
  }),
  makeFrontPose({
    number: 24,
    suffix: "시",
    width: 1623,
    height: 3106,
    bytes: 180291,
    sha256: "f164407bfde9b32865d1b9be9249f41a841970279f67e89acd933c679e1ad8ef",
    meaning: "시 canonical",
    noteId: "B3",
  }),
  makeFrontPose({
    number: 25,
    suffix: "높은도",
    width: 1622,
    height: 3106,
    bytes: 184467,
    sha256: "70352111961139ef335521cc0a1906f5c33061e5a260d782593dc954b8731096",
    meaning: "높은 도 canonical",
    noteId: "C4",
  }),
]);

const ANGLE_POSES: readonly PoseManifestEntry[] = Object.freeze([
  makeAnglePose({ number: 1, width: 1054, height: 1754, bytes: 82336, sha256: "36e958932e8896fa460f3486a0bf28e36cd570ef7dc90d395ae2510a61a534c8" }),
  makeAnglePose({ number: 2, width: 1054, height: 1754, bytes: 80850, sha256: "30c82b5f731e38445baae21f24bfeb72a9f000d44752ac1d628b84015257252b" }),
  makeAnglePose({ number: 3, width: 1055, height: 1754, bytes: 82756, sha256: "2e36b4271222f4da16c308685bb27ec2d5dab5dcb3aed22eea20d0ad850667a2" }),
  makeAnglePose({ number: 4, width: 1054, height: 1754, bytes: 83976, sha256: "a111cc5a82e7e4643c5650b3b799dec7bc0b9b2aa4bcfe9145a7aafef7352211" }),
  makeAnglePose({ number: 5, width: 1054, height: 1754, bytes: 80741, sha256: "16a8bd5db9ed00ad29bdbd117d533447dca2a84612bc499405f7ff8709df8455" }),
  makeAnglePose({ number: 6, width: 1054, height: 1754, bytes: 81170, sha256: "4b066b0fe7c26a68a5b6d1ad9475275f0af302876bea1561cb0265f11c30761d" }),
  makeAnglePose({ number: 7, width: 1054, height: 1755, bytes: 75681, sha256: "3418c4b99db895f786d2b2f4b48d3dca7ee28ea3b9d32c1e37528b49dec33979" }),
  makeAnglePose({ number: 8, width: 1054, height: 1754, bytes: 78583, sha256: "ac46931d6d0ad1c77021f0cd9a428ff361e3b4da96fae433e5a624205f3e5074" }),
  makeAnglePose({ number: 9, width: 1055, height: 1754, bytes: 79109, sha256: "d58d7c2db4be7a6c93261ae9e6bd851b4aa523d8ff738af4895833c4ccd03e26" }),
  makeAnglePose({ number: 10, width: 1055, height: 1754, bytes: 81072, sha256: "dc4731724f6186a61ffd18d34c3a08f2a2d2ef39404d1db9a6c08fa620fcbbaa" }),
]);

/** 원본 정면 25장과 독립 사선 10장을 각각 정확히 한 번 등록한다. */
export const POSE_MANIFEST: readonly PoseManifestEntry[] = Object.freeze([
  ...FRONT_POSES,
  ...ANGLE_POSES,
]);

export type ChromaticPoseGroup = "Cs4" | "Ds4" | "Fs4" | "Gs4" | "As4";

function requireProvisionalFrontPose(number: number): PoseManifestEntry {
  const id = `front-${String(number).padStart(2, "0")}`;
  const pose = POSE_MANIFEST.find((entry) => entry.id === id);
  if (!pose || pose.view !== "front" || pose.status !== "provisional") {
    throw new Error(`반음 후보 포즈가 없습니다: ${id}`);
  }
  return pose;
}

/** 파일명으로 음 그룹만 분류하며, 실제 variant에는 연결하지 않는다. */
export const CHROMATIC_POSE_CANDIDATES: Readonly<Record<ChromaticPoseGroup, readonly PoseManifestEntry[]>> = Object.freeze({
  Cs4: Object.freeze([13, 22].map(requireProvisionalFrontPose)),
  Ds4: Object.freeze([18, 21, 23].map(requireProvisionalFrontPose)),
  Fs4: Object.freeze([12, 14, 15].map(requireProvisionalFrontPose)),
  Gs4: Object.freeze([4, 8, 9].map(requireProvisionalFrontPose)),
  As4: Object.freeze([3, 5, 7, 10].map(requireProvisionalFrontPose)),
});

/** 제작자·연주자 또는 동등한 실기 검증 기록이 없어 현재 승격된 반음 사진은 없다. */
export const VERIFIED_CHROMATIC_POSES: readonly PoseManifestEntry[] = Object.freeze([]);

function isCanonicalPose(entry: PoseManifestEntry): entry is CanonicalPoseEntry {
  return entry.status === "mvp-canonical" && entry.noteId !== null;
}

const canonicalEntries = POSE_MANIFEST.filter(isCanonicalPose);

function requireCanonicalPose(noteId: CanonicalPoseId): CanonicalPoseEntry {
  const pose = canonicalEntries.find((entry) => entry.noteId === noteId);
  if (!pose) {
    throw new Error(`Canonical pose가 없습니다: ${noteId}`);
  }
  return pose;
}

export const CANONICAL_POSES: Readonly<Record<CanonicalPoseId, CanonicalPoseEntry>> = Object.freeze({
  C3: requireCanonicalPose("C3"),
  D3: requireCanonicalPose("D3"),
  E3: requireCanonicalPose("E3"),
  F3: requireCanonicalPose("F3"),
  G3: requireCanonicalPose("G3"),
  A3: requireCanonicalPose("A3"),
  B3: requireCanonicalPose("B3"),
  C4: requireCanonicalPose("C4"),
});

export function getCanonicalPose(poseId: CanonicalPoseId): CanonicalPoseEntry {
  return CANONICAL_POSES[poseId];
}
