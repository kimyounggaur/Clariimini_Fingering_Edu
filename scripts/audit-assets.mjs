import { createHash } from "node:crypto";
import { readFile, readdir, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const SCRIPT_DIR = path.dirname(SCRIPT_PATH);

export const APP_ROOT = path.resolve(SCRIPT_DIR, "..");
export const WORKSPACE_ROOT = path.resolve(APP_ROOT, "..");
export const SOURCE_ROOT = path.join(WORKSPACE_ROOT, "01 Source");
export const AUDIT_DIR = path.join(APP_ROOT, "audit");
export const AUDIT_JSON_PATH = path.join(AUDIT_DIR, "source-assets.json");
export const AUDIT_MARKDOWN_PATH = path.join(APP_ROOT, "docs", "SOURCE_ASSET_AUDIT.md");

export const ICON_BASENAME = "Clariimini(클라리미니) 아이콘.png";
const FRONT_PREFIX = "계이름 운지(크몽)[작업용]디테일01-";
const ANGLE_PREFIX = "계이름 운지(크몽)[작업용]디테일04-";

export const CANONICAL_POSES = Object.freeze([
  {
    button: 1,
    noteId: "C3",
    solfege: "도",
    slug: "c3",
    frontNumber: 20,
    basename: `${FRONT_PREFIX}20도.png`,
  },
  {
    button: 2,
    noteId: "D3",
    solfege: "레",
    slug: "d3",
    frontNumber: 19,
    basename: `${FRONT_PREFIX}19레.png`,
  },
  {
    button: 3,
    noteId: "E3",
    solfege: "미",
    slug: "e3",
    frontNumber: 17,
    basename: `${FRONT_PREFIX}17미.png`,
  },
  {
    button: 4,
    noteId: "F3",
    solfege: "파",
    slug: "f3",
    frontNumber: 16,
    basename: `${FRONT_PREFIX}16파.png`,
  },
  {
    button: 5,
    noteId: "G3",
    solfege: "솔",
    slug: "g3",
    frontNumber: 11,
    basename: `${FRONT_PREFIX}11솔.png`,
  },
  {
    button: 6,
    noteId: "A3",
    solfege: "라",
    slug: "a3",
    frontNumber: 6,
    basename: `${FRONT_PREFIX}6라.png`,
  },
  {
    button: 7,
    noteId: "B3",
    solfege: "시",
    slug: "b3",
    frontNumber: 24,
    basename: `${FRONT_PREFIX}24시.png`,
  },
  {
    button: 8,
    noteId: "C4",
    solfege: "높은 도",
    slug: "c4",
    frontNumber: 25,
    basename: `${FRONT_PREFIX}25높은도.png`,
  },
]);

const CANONICAL_BY_BASENAME = new Map(CANONICAL_POSES.map((pose) => [pose.basename, pose]));

function posixPath(...segments) {
  return segments.join("/");
}

function sha256(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

async function writeIfChanged(filePath, contents) {
  let previous = null;
  try {
    previous = await readFile(filePath, "utf8");
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }

  if (previous === contents) return false;
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, contents, "utf8");
  return true;
}

function parsePoseBasename(basename) {
  if (basename.startsWith(FRONT_PREFIX)) {
    const match = basename.slice(FRONT_PREFIX.length).match(/^(\d+)/u);
    return match ? { view: "front", number: Number(match[1]) } : null;
  }

  if (basename.startsWith(ANGLE_PREFIX)) {
    const match = basename.slice(ANGLE_PREFIX.length).match(/^(\d+)/u);
    return match ? { view: "angle", number: Number(match[1]) } : null;
  }

  return null;
}

function validateNumberSequence(items, expectedCount, label) {
  const numbers = items.map((item) => item.number).sort((a, b) => a - b);
  const expected = Array.from({ length: expectedCount }, (_, index) => index + 1);
  if (numbers.join(",") !== expected.join(",")) {
    throw new Error(`${label} numbering must be exactly 1..${expectedCount}; found ${numbers.join(", ")}`);
  }
}

async function inspectPng(absolutePath) {
  const input = await readFile(absolutePath);
  const image = sharp(input, { failOn: "error" });
  const [metadata, stats] = await Promise.all([image.metadata(), image.stats()]);

  return {
    byteSize: input.byteLength,
    sha256: sha256(input),
    format: metadata.format,
    width: metadata.width,
    height: metadata.height,
    channels: metadata.channels,
    depth: metadata.depth,
    colorSpace: metadata.space,
    hasAlpha: Boolean(metadata.hasAlpha),
    isOpaque: Boolean(stats.isOpaque),
  };
}

function validatePoseMetadata(parsed, metadata) {
  const common = metadata.format === "png" && metadata.channels === 3 && !metadata.hasAlpha && metadata.isOpaque;
  if (parsed.view === "front") {
    return (
      common &&
      metadata.width >= 1622 &&
      metadata.width <= 1625 &&
      metadata.height === 3106
    );
  }

  return (
    common &&
    metadata.width >= 1054 &&
    metadata.width <= 1055 &&
    metadata.height >= 1754 &&
    metadata.height <= 1755
  );
}

function assetSort(left, right) {
  if (left.view !== right.view) return left.view === "front" ? -1 : 1;
  return left.number - right.number;
}

function canonicalRows(audit) {
  return audit.canonical.map(
    (pose) =>
      `| ${pose.button} | ${pose.solfege} | ${pose.noteId} | \`${pose.provenancePath}\` | ${pose.sha256} |`,
  );
}

function assetRows(audit) {
  return audit.assets.map((asset) => {
    const dimensions = `${asset.width}×${asset.height}`;
    const alpha = asset.hasAlpha ? (asset.isOpaque ? "있음(완전 불투명)" : "있음") : "없음";
    return `| ${asset.id} | ${asset.view} | ${asset.role} | ${asset.status} | ${dimensions} | ${asset.channels} | ${alpha} | ${asset.byteSize} | ${asset.sha256} | \`${asset.provenancePath}\` |`;
  });
}

function renderMarkdown(audit) {
  const icon = audit.icon;
  const totalMiB = (audit.summary.totalPoseBytes / 1024 / 1024).toFixed(2);

  return `# 원본 자산 감사 보고서

> 이 문서는 \`node scripts/audit-assets.mjs\`가 결정론적으로 생성한다. \`01 Source\`는 읽기만 하며 이름 변경, 이동, 덮어쓰기, 리사이즈를 하지 않는다.

## 감사 결과

- 운지 포즈: **${audit.summary.poseCount}개** — 정면 ${audit.summary.frontCount}개 + 사선 ${audit.summary.angleCount}개. 별도 앱 아이콘은 이 수에 포함하지 않았다.
- 포즈 총용량: ${audit.summary.totalPoseBytes} bytes (${totalMiB} MiB).
- 형식 검증: ${audit.validation.allPosesValid ? "통과" : "실패"}. 정면은 1622–1625×3106 RGB, 사선은 1054–1055×1754–1755 RGB이며 35개 모두 알파가 없는 불투명 PNG다.
- 완전성 검증: ${audit.validation.manifestComplete ? "통과" : "실패"}. 각 원본 포즈가 manifest에 정확히 한 번 등장한다.
- 중복 검증: ${audit.validation.allChecksumsUnique ? "통과" : "실패"}. 35개 포즈의 SHA-256은 모두 서로 다르다.
- 기계 판독 원본: [\`audit/source-assets.json\`](../audit/source-assets.json).

## v1 canonical 8개

| 버튼 | 계이름 | 음명 | 원본 경로 | SHA-256 |
|---:|---|---|---|---|
${canonicalRows(audit).join("\n")}

\`솔\` 정면 이미지는 3개지만 v1의 G3는 반드시 \`디테일01-11솔.png\`를 사용한다. \`디테일01-1솔.png\`과 \`디테일01-2솔.png\`은 검증 전 대체 포즈다.

## 35개 포즈 manifest

\`role\`은 화면 사용 정책이고 \`status\`는 검증 단계다. \`canonical\` 8개만 v1 Hero에 사용한다. 정면 \`alternate\`와 사선 \`unmapped-view\`는 \`provisional\`로 격리한다.

| asset id | view | role | status | 크기 | 채널 | 알파 | bytes | SHA-256 | 원본 경로 |
|---|---|---|---|---:|---:|---|---:|---|---|
${assetRows(audit).join("\n")}

## 별도 아이콘

아이콘은 포즈 35개에서 제외했다. PNG 메타데이터에는 RGBA 4채널과 알파 채널이 기록되어 있지만 모든 알파 샘플이 255라서 시각적으로는 완전 불투명하다.

| 원본 경로 | 크기 | 채널 | hasAlpha | isOpaque | bytes | SHA-256 |
|---|---:|---:|---|---|---:|---|
| \`${icon.provenancePath}\` | ${icon.width}×${icon.height} | ${icon.channels} | ${icon.hasAlpha} | ${icon.isOpaque} | ${icon.byteSize} | ${icon.sha256} |

PWA 설치 아이콘에는 이 원본 로고를 재가공하지 않고 숫자 1–8 기반의 중립 아이콘을 별도로 생성한다.

## 해석과 사용 제한

- 정면 자세에서 연주자 왼손은 화면 오른쪽 위, 연주자 오른손은 화면 왼쪽 아래에서 들어온다.
- 흰 손가락이 접촉/누름, 회색 손가락이 해제/들림이라는 해석은 현재 **가설**이다. 공식 운지표 및 제작자 확인 전 반음 포즈에 확정 적용하지 않는다.
- \`angle-01\`부터 \`angle-10\`은 모두 \`pairedPoseId: null\`이다. 파일명 숫자로 정면 자세와 자동 연결하지 않는다.
- 특히 \`디테일04-7~10\`은 같은 번호의 정면 포즈와 손가락 상태가 다르므로 번호 매칭을 금지한다.
- 원본은 RGB 평면 합성 PNG라 관절 레이어가 없다. canonical 최종 자세는 원본 파생 이미지로 보존하고, 실제로 존재하지 않는 손 관절 리그를 주장하지 않는다.

## 재현 방법

\`node scripts/audit-assets.mjs\`를 다시 실행하면 모든 경로, 크기, 채널, 알파, 바이트 수와 SHA-256을 재검사한다. 포즈가 정확히 35개가 아니거나 canonical 8개가 누락되거나 번호/메타데이터/체크섬 완전성 검증이 실패하면 0이 아닌 종료 코드로 끝난다.
`;
}

export async function collectAssetAudit() {
  const directoryEntries = await readdir(SOURCE_ROOT, { withFileTypes: true });
  const pngBasenames = directoryEntries
    .filter((entry) => entry.isFile() && path.extname(entry.name).toLowerCase() === ".png")
    .map((entry) => entry.name)
    .sort((left, right) => left.localeCompare(right, "ko", { numeric: true }));

  const parsedEntries = pngBasenames
    .filter((basename) => basename !== ICON_BASENAME)
    .map((basename) => ({ basename, parsed: parsePoseBasename(basename) }));

  const unrecognized = parsedEntries.filter((entry) => !entry.parsed).map((entry) => entry.basename);
  if (unrecognized.length > 0) {
    throw new Error(`Unrecognized PNG pose files: ${unrecognized.join(", ")}`);
  }

  if (!pngBasenames.includes(ICON_BASENAME)) {
    throw new Error(`Separate source icon is missing: ${ICON_BASENAME}`);
  }

  if (parsedEntries.length !== 35) {
    throw new Error(`Expected exactly 35 pose PNGs excluding the icon; found ${parsedEntries.length}`);
  }

  const fronts = parsedEntries.filter((entry) => entry.parsed.view === "front");
  const angles = parsedEntries.filter((entry) => entry.parsed.view === "angle");
  if (fronts.length !== 25 || angles.length !== 10) {
    throw new Error(`Expected 25 front and 10 angle poses; found ${fronts.length} front and ${angles.length} angle`);
  }
  validateNumberSequence(fronts.map((entry) => entry.parsed), 25, "Front pose");
  validateNumberSequence(angles.map((entry) => entry.parsed), 10, "Angle pose");

  const basenameCounts = new Map();
  for (const entry of parsedEntries) {
    basenameCounts.set(entry.basename, (basenameCounts.get(entry.basename) ?? 0) + 1);
  }
  const duplicatePaths = [...basenameCounts.entries()]
    .filter(([, count]) => count !== 1)
    .map(([basename]) => posixPath("01 Source", basename));

  const inspected = await Promise.all(
    parsedEntries.map(async ({ basename, parsed }) => {
      const metadata = await inspectPng(path.join(SOURCE_ROOT, basename));
      const canonical = CANONICAL_BY_BASENAME.get(basename) ?? null;
      const role = parsed.view === "angle" ? "unmapped-view" : canonical ? "canonical" : "alternate";
      const id = parsed.view === "front" ? `front-${String(parsed.number).padStart(2, "0")}` : `angle-${String(parsed.number).padStart(2, "0")}`;

      return {
        id,
        number: parsed.number,
        view: parsed.view,
        role,
        status: canonical ? "mvp-canonical" : "provisional",
        canonicalNoteId: canonical?.noteId ?? null,
        pairedPoseId: parsed.view === "angle" ? null : undefined,
        basename,
        provenancePath: posixPath("01 Source", basename),
        ...metadata,
        valid: validatePoseMetadata(parsed, metadata),
        validationNote:
          parsed.view === "angle"
            ? parsed.number >= 7
              ? "독립 사선 후보. 04-7~10은 같은 번호 정면 포즈와 상태가 달라 번호 매칭 금지."
              : "독립 사선 후보. 사람 승인 전 pairedPoseId는 null."
            : canonical
              ? `v1 ${canonical.noteId} canonical 종착 자세.`
              : "검증 전 정면 대체/반음 후보. v1 기본 selector에서 제외.",
      };
    }),
  );
  inspected.sort(assetSort);

  const iconMetadata = await inspectPng(path.join(SOURCE_ROOT, ICON_BASENAME));
  const icon = {
    basename: ICON_BASENAME,
    provenancePath: posixPath("01 Source", ICON_BASENAME),
    ...iconMetadata,
    excludedFromPoseCount: true,
    valid:
      iconMetadata.format === "png" &&
      iconMetadata.channels === 4 &&
      iconMetadata.hasAlpha &&
      iconMetadata.isOpaque,
  };

  const checksumGroups = new Map();
  for (const asset of inspected) {
    const group = checksumGroups.get(asset.sha256) ?? [];
    group.push(asset.provenancePath);
    checksumGroups.set(asset.sha256, group);
  }
  const duplicateContentGroups = [...checksumGroups.entries()]
    .filter(([, paths]) => paths.length > 1)
    .map(([checksum, paths]) => ({ sha256: checksum, paths }));

  const canonical = CANONICAL_POSES.map((pose) => {
    const asset = inspected.find((candidate) => candidate.basename === pose.basename);
    if (!asset) throw new Error(`Canonical source is missing: ${pose.basename}`);
    return {
      ...pose,
      assetId: asset.id,
      provenancePath: asset.provenancePath,
      sha256: asset.sha256,
      width: asset.width,
      height: asset.height,
    };
  });

  const totalPoseBytes = inspected.reduce((total, asset) => total + asset.byteSize, 0);
  const allPosesValid = inspected.every((asset) => asset.valid);
  const manifestComplete =
    inspected.length === 35 &&
    new Set(inspected.map((asset) => asset.provenancePath)).size === 35 &&
    duplicatePaths.length === 0;
  const allChecksumsUnique = duplicateContentGroups.length === 0;

  const audit = {
    schemaVersion: 1,
    sourceLocator: "../01 Source",
    poseDefinition: "25 front + 10 angle PNGs; separate icon excluded",
    summary: {
      poseCount: inspected.length,
      frontCount: fronts.length,
      angleCount: angles.length,
      canonicalCount: canonical.length,
      provisionalCount: inspected.filter((asset) => asset.status === "provisional").length,
      totalPoseBytes,
    },
    validation: {
      manifestComplete,
      allPosesValid,
      allChecksumsUnique,
      duplicatePaths,
      duplicateContentGroups,
      sourceReadOnlyPolicy: true,
    },
    canonical,
    assets: inspected,
    icon,
  };

  if (!manifestComplete || !allPosesValid || !allChecksumsUnique || !icon.valid) {
    const failures = [];
    if (!manifestComplete) failures.push("manifest completeness");
    if (!allPosesValid) failures.push("pose metadata");
    if (!allChecksumsUnique) failures.push("unique pose checksums");
    if (!icon.valid) failures.push("opaque RGBA icon metadata");
    throw new Error(`Source asset audit failed: ${failures.join(", ")}`);
  }

  return audit;
}

export async function writeAssetAudit(audit) {
  const json = `${JSON.stringify(audit, null, 2)}\n`;
  const markdown = renderMarkdown(audit);
  const [jsonChanged, markdownChanged] = await Promise.all([
    writeIfChanged(AUDIT_JSON_PATH, json),
    writeIfChanged(AUDIT_MARKDOWN_PATH, markdown),
  ]);
  return { jsonChanged, markdownChanged };
}

export async function runAssetAudit() {
  const audit = await collectAssetAudit();
  const writes = await writeAssetAudit(audit);
  return { audit, writes };
}

function isMainModule() {
  if (!process.argv[1]) return false;
  return path.resolve(process.argv[1]).toLowerCase() === SCRIPT_PATH.toLowerCase();
}

if (isMainModule()) {
  runAssetAudit()
    .then(({ audit, writes }) => {
      const changed = [writes.jsonChanged ? "JSON" : null, writes.markdownChanged ? "Markdown" : null]
        .filter(Boolean)
        .join(" + ");
      console.log(
        `Asset audit passed: ${audit.summary.poseCount} poses (${audit.summary.frontCount} front + ${audit.summary.angleCount} angle), 8 canonical, all SHA-256 unique. ${changed ? `Updated ${changed}.` : "Outputs unchanged."}`,
      );
    })
    .catch((error) => {
      console.error(error instanceof Error ? error.message : error);
      process.exitCode = 1;
    });
}
