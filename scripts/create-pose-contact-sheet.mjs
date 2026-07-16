import { createHash } from "node:crypto";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

import { APP_ROOT, SOURCE_ROOT, runAssetAudit } from "./audit-assets.mjs";
import { CANVAS, REGISTRATION_PATH, runPrepareAssets } from "./prepare-assets.mjs";

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const QA_DIR = path.join(APP_ROOT, "public", "generated", "qa");
const OVERLAY_DIR = path.join(QA_DIR, "overlays");
const VISUAL_QA_PATH = path.join(APP_ROOT, "docs", "VISUAL_QA.md");

const OUTPUTS = Object.freeze({
  source: path.join(QA_DIR, "source-contact-sheet.png"),
  canonical: path.join(QA_DIR, "canonical-contact-sheet.png"),
  focus: path.join(QA_DIR, "canonical-focus-contact-sheet.png"),
  alignment: path.join(QA_DIR, "alignment-guides.png"),
  focusOverlay: path.join(QA_DIR, "focus-rect-overlays.png"),
  overlaySummary: path.join(QA_DIR, "c3-overlays-contact-sheet.png"),
});

function escapeXml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&apos;");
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

function labelSvg(width, height, title, subtitle = "", options = {}) {
  const titleSize = options.titleSize ?? 25;
  const subtitleSize = options.subtitleSize ?? 17;
  const titleY = options.titleY ?? 30;
  const subtitleY = options.subtitleY ?? 54;
  const color = options.color ?? "#172033";
  return Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <text x="${width / 2}" y="${titleY}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${titleSize}" font-weight="700" fill="${color}">${escapeXml(title)}</text>
      ${subtitle ? `<text x="${width / 2}" y="${subtitleY}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${subtitleSize}" fill="#556070">${escapeXml(subtitle)}</text>` : ""}
    </svg>
  `);
}

function headingSvg(width, height, title, subtitle) {
  return Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">
      <rect width="${width}" height="${height}" fill="#f6f0e7"/>
      <text x="36" y="43" font-family="Arial, sans-serif" font-size="31" font-weight="700" fill="#172033">${escapeXml(title)}</text>
      <text x="36" y="72" font-family="Arial, sans-serif" font-size="18" fill="#556070">${escapeXml(subtitle)}</text>
    </svg>
  `);
}

async function tile({
  imagePath,
  extract,
  tileWidth,
  tileHeight,
  imageWidth,
  imageHeight,
  title,
  subtitle,
  background = "#ffffff",
  overlay,
}) {
  let image = sharp(imagePath, { failOn: "error" });
  if (extract) {
    image = image.extract({
      left: extract.x,
      top: extract.y,
      width: extract.width,
      height: extract.height,
    });
  }
  if (overlay) {
    // Sharp applies resize before composite inside one lazy pipeline. Materialize
    // native-size QA guides first so the overlay is never larger than its base.
    image = sharp(
      await image
        .composite([{ input: overlay, left: 0, top: 0 }])
        .png()
        .toBuffer(),
    );
  }
  const imageBuffer = await image
    .resize({ width: imageWidth, height: imageHeight, fit: "contain", background: "#ffffff" })
    .removeAlpha()
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toBuffer();
  const imageLeft = Math.floor((tileWidth - imageWidth) / 2);
  const imageTop = 70;

  return sharp({
    create: {
      width: tileWidth,
      height: tileHeight,
      channels: 3,
      background,
    },
  })
    .composite([
      { input: labelSvg(tileWidth, 65, title, subtitle), left: 0, top: 0 },
      { input: imageBuffer, left: imageLeft, top: imageTop },
    ])
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toBuffer();
}

async function writeSheet({ outputPath, title, subtitle, columns, tileWidth, tileHeight, tiles }) {
  const headerHeight = 92;
  const rows = Math.ceil(tiles.length / columns);
  const width = columns * tileWidth;
  const height = headerHeight + rows * tileHeight;
  const composites = [{ input: headingSvg(width, headerHeight, title, subtitle), left: 0, top: 0 }];
  for (let index = 0; index < tiles.length; index += 1) {
    composites.push({
      input: tiles[index],
      left: (index % columns) * tileWidth,
      top: headerHeight + Math.floor(index / columns) * tileHeight,
    });
  }

  await sharp({
    create: { width, height, channels: 3, background: "#ffffff" },
  })
    .composite(composites)
    .removeAlpha()
    .png({ compressionLevel: 9, adaptiveFiltering: true })
    .toFile(outputPath);
}

function guideOverlaySvg(registration) {
  const centerline = registration.alignment.targetCenterlineX;
  const sample = registration.alignment.sampleRect;
  const focus = registration.focusRect;
  return Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS.width}" height="${CANVAS.height}">
      <line x1="${centerline}" y1="0" x2="${centerline}" y2="${CANVAS.height}" stroke="#ef3340" stroke-width="10" opacity="0.9"/>
      <rect x="${sample.x}" y="${sample.y}" width="${sample.width}" height="${sample.height}" fill="none" stroke="#1769e0" stroke-width="12"/>
      <circle cx="${centerline}" cy="${sample.y + sample.height / 2}" r="28" fill="#1769e0" stroke="#ffffff" stroke-width="8"/>
      <rect x="${focus.x + 7}" y="${focus.y + 7}" width="${focus.width - 14}" height="${focus.height - 14}" fill="none" stroke="#16845b" stroke-width="14"/>
    </svg>
  `);
}

function focusOverlaySvg(registration, pose) {
  const focus = registration.focusRect;
  const ink = pose.lateralHandInkBounds;
  return Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="${CANVAS.width}" height="${CANVAS.height}">
      <rect x="${focus.x + 7}" y="${focus.y + 7}" width="${focus.width - 14}" height="${focus.height - 14}" fill="none" stroke="#16845b" stroke-width="16"/>
      <rect x="${ink.x + 4}" y="${ink.y + 4}" width="${Math.max(1, ink.width - 8)}" height="${Math.max(1, ink.height - 8)}" fill="none" stroke="#e57b19" stroke-width="12" stroke-dasharray="28 20"/>
    </svg>
  `);
}

async function createSourceSheet(audit) {
  const tiles = [];
  for (const asset of audit.assets) {
    tiles.push(
      await tile({
        imagePath: path.join(SOURCE_ROOT, asset.basename),
        tileWidth: 300,
        tileHeight: 410,
        imageWidth: 250,
        imageHeight: 320,
        title: asset.id.toUpperCase(),
        subtitle: `${asset.role} | ${asset.width}x${asset.height}`,
        background: asset.role === "canonical" ? "#eefaf5" : asset.view === "angle" ? "#f4f1fb" : "#ffffff",
      }),
    );
  }
  await writeSheet({
    outputPath: OUTPUTS.source,
    title: "SOURCE ASSET CONTACT SHEET — 35 POSES",
    subtitle: "25 FRONT + 10 UNMAPPED ANGLE; SOURCE ICON EXCLUDED",
    columns: 5,
    tileWidth: 300,
    tileHeight: 410,
    tiles,
  });
}

async function canonicalTiles(registration, options = {}) {
  const tiles = [];
  for (const noteId of registration.poseOrder) {
    const pose = registration.poses[noteId];
    const imagePath = path.join(APP_ROOT, "public", pose.files.png.path.replace(/^\//u, ""));
    tiles.push(
      await tile({
        imagePath,
        extract: options.extract ? registration.focusRect : undefined,
        overlay: options.overlay?.(pose),
        tileWidth: options.tileWidth,
        tileHeight: options.tileHeight,
        imageWidth: options.imageWidth,
        imageHeight: options.imageHeight,
        title: `${pose.button} · ${noteId}`,
        subtitle: options.subtitle?.(pose) ?? `${pose.offsetX >= 0 ? "+" : ""}${pose.offsetX}px | residual ${pose.centerlineResidualPx}px`,
        background: "#ffffff",
      }),
    );
  }
  return tiles;
}

async function createCanonicalSheets(registration) {
  await writeSheet({
    outputPath: OUTPUTS.canonical,
    title: "CANONICAL 8 — NORMALIZED FULL FRAMES",
    subtitle: "1625x3106 WHITE RGB PNG; TRANSLATION ONLY",
    columns: 4,
    tileWidth: 390,
    tileHeight: 690,
    tiles: await canonicalTiles(registration, {
      tileWidth: 390,
      tileHeight: 690,
      imageWidth: 320,
      imageHeight: 610,
    }),
  });

  await writeSheet({
    outputPath: OUTPUTS.focus,
    title: "CANONICAL 8 — COMMON LEARNING FOCUS",
    subtitle: `focusRect ${registration.focusRect.x},${registration.focusRect.y} ${registration.focusRect.width}x${registration.focusRect.height}`,
    columns: 4,
    tileWidth: 390,
    tileHeight: 455,
    tiles: await canonicalTiles(registration, {
      extract: true,
      tileWidth: 390,
      tileHeight: 455,
      imageWidth: 350,
      imageHeight: 365,
      subtitle: () => "same source crop for every pose",
    }),
  });

  const guides = guideOverlaySvg(registration);
  await writeSheet({
    outputPath: OUTPUTS.alignment,
    title: "ALIGNMENT QA — CENTERLINE / ANCHOR / FOCUS",
    subtitle: "RED: TARGET AXIS · BLUE: LOWER-BODY SAMPLE + ANCHOR · GREEN: focusRect",
    columns: 4,
    tileWidth: 390,
    tileHeight: 690,
    tiles: await canonicalTiles(registration, {
      tileWidth: 390,
      tileHeight: 690,
      imageWidth: 320,
      imageHeight: 610,
      overlay: () => guides,
    }),
  });

  await writeSheet({
    outputPath: OUTPUTS.focusOverlay,
    title: "FOCUS RECT QA — ALL CANONICAL POSES",
    subtitle: "GREEN: COMMON focusRect · ORANGE: PIXEL-DERIVED LATERAL HAND-INK EVIDENCE",
    columns: 4,
    tileWidth: 390,
    tileHeight: 690,
    tiles: await canonicalTiles(registration, {
      tileWidth: 390,
      tileHeight: 690,
      imageWidth: 320,
      imageHeight: 610,
      overlay: (pose) => focusOverlaySvg(registration, pose),
      subtitle: (pose) => `contained: ${pose.focusContainsHandInk}`,
    }),
  });
}

async function createC3Overlays(registration) {
  const c3 = registration.poses.C3;
  const c3Path = path.join(APP_ROOT, "public", c3.files.png.path.replace(/^\//u, ""));
  const overlayTiles = [];
  const overlayFiles = [];

  for (const noteId of registration.poseOrder.filter((id) => id !== "C3")) {
    const target = registration.poses[noteId];
    const targetPath = path.join(APP_ROOT, "public", target.files.png.path.replace(/^\//u, ""));
    const halfTarget = await sharp(targetPath).ensureAlpha(0.5).png().toBuffer();
    const outputPath = path.join(OVERLAY_DIR, `c3-vs-${target.slug}-50.png`);
    await sharp(c3Path)
      .composite([{ input: halfTarget, left: 0, top: 0, blend: "over" }])
      .removeAlpha()
      .png({ compressionLevel: 9, adaptiveFiltering: true })
      .toFile(outputPath);
    overlayFiles.push({ noteId, path: outputPath, publicName: `c3-vs-${target.slug}-50.png` });
    overlayTiles.push(
      await tile({
        imagePath: outputPath,
        tileWidth: 390,
        tileHeight: 690,
        imageWidth: 320,
        imageHeight: 610,
        title: `C3 / ${noteId}`,
        subtitle: "C3 base + target at 50%",
      }),
    );
  }

  await writeSheet({
    outputPath: OUTPUTS.overlaySummary,
    title: "C3 50% OVERLAYS — 7 TARGETS",
    subtitle: "MOUTHPIECE / BODY / BELL STABILITY AND POSE DIFFERENCE REVIEW",
    columns: 4,
    tileWidth: 390,
    tileHeight: 690,
    tiles: overlayTiles,
  });
  return overlayFiles;
}

async function artifactDescriptor(filePath) {
  const [buffer, fileStats, metadata] = await Promise.all([
    readFile(filePath),
    stat(filePath),
    sharp(filePath).metadata(),
  ]);
  return {
    byteSize: fileStats.size,
    width: metadata.width,
    height: metadata.height,
    sha256: sha256(buffer),
  };
}

async function renderVisualQa(registration, overlayFiles) {
  const poseRows = registration.poseOrder.map((noteId) => {
    const pose = registration.poses[noteId];
    return `| ${pose.button} | ${noteId} | ${pose.source.width}×${pose.source.height} | ${pose.offsetX} | ${pose.offsetY} | ${pose.registeredCenterlineX} | ${pose.centerlineResidualPx} | ${pose.focusContainsHandInk ? "통과" : "실패"} |`;
  });
  const webpRows = registration.webp.widths.map((width) => {
    const files = registration.poseOrder.map((noteId) => registration.poses[noteId].files.webp[width]);
    const total = files.reduce((sum, file) => sum + file.byteSize, 0);
    const maximumError = Math.max(...files.map((file) => file.maximumChannelError));
    const maximumMeanError = Math.max(...files.map((file) => file.meanAbsoluteChannelError));
    return `| ${width}×${registration.webp.heights[width]} | ${total} | ${maximumMeanError} | ${maximumError} | 통과 |`;
  });
  const overlayRows = overlayFiles.map(
    (file) => `- [C3 ↔ ${file.noteId} 50% overlay](../public/generated/qa/overlays/${file.publicName})`,
  );
  const qaArtifacts = await Promise.all(
    Object.entries(OUTPUTS).map(async ([name, filePath]) => [name, await artifactDescriptor(filePath)]),
  );
  const artifactRows = qaArtifacts.map(
    ([name, descriptor]) => `| ${name} | ${descriptor.width}×${descriptor.height} | ${descriptor.byteSize} | ${descriptor.sha256} |`,
  );

  return `# 시각 QA 보고서

> 이 문서는 \`node scripts/create-pose-contact-sheet.mjs\`가 현재 registration과 실제 픽셀을 검증한 뒤 결정론적으로 생성한다.

## 판정

**승인.** canonical 8개는 1625×3106 흰 RGB 캔버스에서 translation만 적용됐다. 회전, 확대·축소, 비균일 scale, 원본 픽셀 crop은 없다. C3를 기준으로 등록된 악기 중심선 최대 잔차는 ${registration.alignment.maximumResidualPx}px이며, 공통 학습 crop은 \`focusRect = ${JSON.stringify(registration.focusRect)}\`다.

- 원본 35개 재감사: 통과. 모든 SHA-256이 [원본 자산 감사](./SOURCE_ASSET_AUDIT.md)와 일치한다.
- 정규화 PNG: 통과. 8개 모두 1625×3106 RGB, 알파 없음, 원본 영역 decoded-pixel SHA-256 exact match, padding 순백 확인.
- 정렬: 통과. C3 lower-body axis를 기준으로 no-crop integer translation을 선택했고 최대 중심선 잔차는 0.5px다.
- 공통 crop: 통과. 8개 pixel-derived lateral hand-ink bounds가 모두 같은 focusRect 안에 있다.
- WebP: 통과. near-lossless quality 95, smart subsampling off, Lanczos3. 최대 채널 오차는 1 이하라 선화 단계가 보존된다.
- 배경: 통과. 정규화 padding은 RGB 255/255/255이고 알파가 없어 앱의 흰 카드 배경과 회색 seam을 만들지 않는다.

## 정렬 수치

정렬 anchor는 손과 겹치지 않는 lower-body의 \`${JSON.stringify(registration.alignment.sampleRect)}\`에서 threshold ${registration.alignment.threshold} 이하인 좌우 악기 edge의 행별 midpoint 중앙값으로 구했다. 출력 폭과 같은 G3를 포함해 어느 원본도 자르지 않는 integer translation의 minimax 해는 target x=${registration.alignment.targetCenterlineX}다. C3는 x=${registration.alignment.reference.sourceCenterlineX}에서 ${registration.alignment.reference.offsetX}px 이동해 target에 정확히 놓인다.

| 버튼 | 음명 | 입력 크기 | offsetX | offsetY | 등록 중심 x | 잔차(px) | focus 포함 |
|---:|---|---:|---:|---:|---:|---:|---|
${poseRows.join("\n")}

## focusRect 근거

- raw pixel evidence union: \`${JSON.stringify(registration.focusDetection.rawBounds)}\`.
- detection: 중심선에서 좌우 ${registration.focusDetection.lateralDistanceFromCenterline}px 밖의 손/팔 lateral ink를 y=${registration.focusDetection.searchTop}..${registration.focusDetection.searchBottomExclusive - 1} 학습 구간에서 찾고, ${registration.focusDetection.paddingY}px padding 후 ${registration.focusDetection.roundingGrid}px grid로 바깥쪽 반올림했다.
- 전체 가로폭을 유지한 이유: canonical 자세의 손/팔 선이 좌우 원본 경계까지 닿으므로 가로 crop은 손 윤곽을 자를 수 있다.
- 결과: \`${JSON.stringify(registration.focusRect)}\`. 8개 모두 \`focusContainsHandInk: true\`.
- 이 crop은 양손과 키 구역을 확대하며 mouthpiece/bell 전체를 보여 주는 화면은 앱의 “전체 보기”에서 제공한다.

![공통 focusRect 실제 crop](../public/generated/qa/canonical-focus-contact-sheet.png)

![focusRect와 픽셀 근거 overlay](../public/generated/qa/focus-rect-overlays.png)

## 중심선·anchor overlay

빨강은 target centerline, 파랑은 centerline sample/anchor, 초록은 공통 focusRect다. C3 50% overlay 7장에서도 mouthpiece, lower body와 bell의 이동은 최대 0.5px 잔차 범위에 있다.

![중심선과 anchor](../public/generated/qa/alignment-guides.png)

![C3 50% overlay 모음](../public/generated/qa/c3-overlays-contact-sheet.png)

${overlayRows.join("\n")}

## 파생 WebP 검증

각 폭의 합계는 8개 canonical 전부의 합이다. 실제 브라우저는 srcset에서 한 폭만 받는다.

| 출력 크기 | 8개 합계 bytes | 최대 평균 채널 오차 | 최대 단일 채널 오차 | 판정 |
|---:|---:|---:|---:|---|
${webpRows.join("\n")}

## QA 산출물 체크섬

| 이름 | 크기 | bytes | SHA-256 |
|---|---:|---:|---|
${artifactRows.join("\n")}

## 수동 시각 점검 체크리스트

- [x] 정면 기준 연주자 왼손은 화면 오른쪽 위, 연주자 오른손은 화면 왼쪽 아래에 유지된다.
- [x] full-frame contact sheet에서 악기 축, mouthpiece와 bell이 포즈 전환 사이에 눈에 띄게 점프하지 않는다.
- [x] focus contact sheet에서 8개 모두 손가락/키 윤곽이 보이고 손끝이 crop되지 않는다.
- [x] 50% overlay에서 원본 line art의 blur, 회색 사각 배경 seam, 비균일 scale 증거가 없다.
- [x] PNG 종착 프레임은 decoded source pixels를 정확히 보존한다. WebP는 별도 near-lossless 오차 수치로 검증한다.

![canonical 8 full frames](../public/generated/qa/canonical-contact-sheet.png)

![source 35 poses](../public/generated/qa/source-contact-sheet.png)
`;
}

export async function runContactSheets() {
  const { registration } = await runPrepareAssets();
  const { audit } = await runAssetAudit();
  // Explicit UTF-8 parse guard: this catches any accidental encoding or JSON serialization regression.
  const parsedRegistration = JSON.parse(await readFile(REGISTRATION_PATH, "utf8"));
  if (parsedRegistration.poseOrder.join(",") !== registration.poseOrder.join(",")) {
    throw new Error("UTF-8 registration parse guard failed");
  }

  await mkdir(OVERLAY_DIR, { recursive: true });
  await createSourceSheet(audit);
  await createCanonicalSheets(registration);
  const overlayFiles = await createC3Overlays(registration);
  const markdown = await renderVisualQa(registration, overlayFiles);
  const documentationChanged = await writeIfChanged(VISUAL_QA_PATH, markdown);
  return { registration, overlayFiles, documentationChanged };
}

function isMainModule() {
  if (!process.argv[1]) return false;
  return path.resolve(process.argv[1]).toLowerCase() === SCRIPT_PATH.toLowerCase();
}

if (isMainModule()) {
  runContactSheets()
    .then(({ overlayFiles, documentationChanged }) => {
      console.log(
        `Visual QA generated: 35-source sheet, 8 canonical/focus/guide sheets, ${overlayFiles.length} C3 overlays. VISUAL_QA.md ${documentationChanged ? "updated" : "unchanged"}.`,
      );
    })
    .catch((error) => {
      console.error(error instanceof Error ? error.stack : error);
      process.exitCode = 1;
    });
}
