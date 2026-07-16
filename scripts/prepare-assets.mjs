import { createHash } from "node:crypto";
import { access, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

import {
  APP_ROOT,
  CANONICAL_POSES,
  SOURCE_ROOT,
  runAssetAudit,
} from "./audit-assets.mjs";

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const POSE_OUTPUT_DIR = path.join(APP_ROOT, "public", "generated", "poses");
export const REGISTRATION_PATH = path.join(POSE_OUTPUT_DIR, "registration.json");

export const ALGORITHM_VERSION = "clarimini-translation-only-v1";
export const CANVAS = Object.freeze({ width: 1625, height: 3106, background: "#ffffff" });
export const WEBP_WIDTHS = Object.freeze([640, 960, 1280]);
export const WEBP_OPTIONS = Object.freeze({
  quality: 95,
  nearLossless: true,
  smartSubsample: false,
  effort: 6,
});

const CENTERLINE_THRESHOLD = 80;
const CENTERLINE_SAMPLE_RECT = Object.freeze({ x: 450, y: 2350, width: 750, height: 500 });
const ANCHOR_SAMPLE_RECTS = Object.freeze({
  mouthpiece: { x: 450, y: 100, width: 750, height: 400 },
  body: CENTERLINE_SAMPLE_RECT,
  bell: { x: 450, y: 2700, width: 750, height: 300 },
});
const FOCUS_DETECTION = Object.freeze({
  darkThreshold: 245,
  lateralDistanceFromCenterline: 300,
  minimumDarkPixelsPerRow: 3,
  searchTop: 360,
  searchBottomExclusive: 2100,
  paddingY: 40,
  roundingGrid: 20,
});

function sha256(bufferOrString) {
  return createHash("sha256").update(bufferOrString).digest("hex");
}

function round(value, digits = 6) {
  const multiplier = 10 ** digits;
  return Math.round(value * multiplier) / multiplier;
}

function median(values) {
  if (values.length === 0) throw new Error("Cannot calculate median of an empty sample");
  const ordered = [...values].sort((left, right) => left - right);
  const middle = Math.floor(ordered.length / 2);
  return ordered.length % 2 === 0 ? (ordered[middle - 1] + ordered[middle]) / 2 : ordered[middle];
}

async function fileExists(filePath) {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

async function readJsonIfPresent(filePath) {
  try {
    return JSON.parse(await readFile(filePath, "utf8"));
  } catch (error) {
    if (error?.code === "ENOENT") return null;
    throw error;
  }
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

async function fileSha256(filePath) {
  return sha256(await readFile(filePath));
}

async function detectLineCenter(absolutePath, sampleRect) {
  const { data, info } = await sharp(absolutePath, { failOn: "error" })
    .extract({
      left: sampleRect.x,
      top: sampleRect.y,
      width: sampleRect.width,
      height: sampleRect.height,
    })
    .toColourspace("b-w")
    .raw()
    .toBuffer({ resolveWithObject: true });

  const midpoints = [];
  const spans = [];
  for (let row = 0; row < info.height; row += 1) {
    let left = -1;
    let right = -1;
    for (let column = 0; column < info.width; column += 1) {
      if (data[row * info.width + column] < CENTERLINE_THRESHOLD) {
        left = column;
        break;
      }
    }
    for (let column = info.width - 1; column >= 0; column -= 1) {
      if (data[row * info.width + column] < CENTERLINE_THRESHOLD) {
        right = column;
        break;
      }
    }
    if (left >= 0 && right >= 0 && right - left >= 40) {
      midpoints.push(sampleRect.x + (left + right) / 2);
      spans.push(right - left);
    }
  }

  if (midpoints.length < sampleRect.height * 0.6) {
    throw new Error(`Instrument centerline sample is too sparse for ${absolutePath}`);
  }

  return {
    centerX: round(median(midpoints), 3),
    medianSpan: round(median(spans), 3),
    acceptedRows: midpoints.length,
  };
}

async function measureAnchors(absolutePath) {
  const entries = await Promise.all(
    Object.entries(ANCHOR_SAMPLE_RECTS).map(async ([name, sampleRect]) => [
      name,
      {
        ...(await detectLineCenter(absolutePath, sampleRect)),
        sampleRect,
      },
    ]),
  );
  return Object.fromEntries(entries);
}

function chooseOffset(sourceCenterlineX, inputWidth, targetCenterlineX) {
  const maximumOffset = CANVAS.width - inputWidth;
  if (maximumOffset < 0) throw new Error(`Input width ${inputWidth} exceeds canvas width ${CANVAS.width}`);
  const centeredPadding = maximumOffset / 2;
  const candidates = Array.from({ length: maximumOffset + 1 }, (_, offsetX) => ({
    offsetX,
    residual: Math.abs(sourceCenterlineX + offsetX - targetCenterlineX),
    paddingImbalance: Math.abs(offsetX - centeredPadding),
  }));
  candidates.sort(
    (left, right) =>
      left.residual - right.residual ||
      left.paddingImbalance - right.paddingImbalance ||
      left.offsetX - right.offsetX,
  );
  return candidates[0];
}

function chooseTargetCenterline(measurements, referencePose) {
  const centeredReference =
    referencePose.anchors.body.centerX + (CANVAS.width - referencePose.asset.width) / 2;
  const minimumCandidate = Math.floor(Math.min(...measurements.map((item) => item.anchors.body.centerX)) * 2) / 2;
  const maximumCandidate =
    Math.ceil(
      Math.max(
        ...measurements.map(
          (item) => item.anchors.body.centerX + (CANVAS.width - item.asset.width),
        ),
      ) * 2,
    ) / 2;

  const candidates = [];
  for (let candidate = minimumCandidate; candidate <= maximumCandidate; candidate += 0.5) {
    const offsets = measurements.map((measurement) =>
      chooseOffset(measurement.anchors.body.centerX, measurement.asset.width, candidate),
    );
    candidates.push({
      centerlineX: candidate,
      maximumResidual: Math.max(...offsets.map((item) => item.residual)),
      totalResidual: offsets.reduce((total, item) => total + item.residual, 0),
      referenceDistance: Math.abs(candidate - centeredReference),
    });
  }

  candidates.sort(
    (left, right) =>
      left.maximumResidual - right.maximumResidual ||
      left.totalResidual - right.totalResidual ||
      left.referenceDistance - right.referenceDistance ||
      left.centerlineX - right.centerlineX,
  );
  return candidates[0];
}

function expectedPaths(slug) {
  return {
    png: path.join(POSE_OUTPUT_DIR, `${slug}.png`),
    webp: Object.fromEntries(
      WEBP_WIDTHS.map((width) => [width, path.join(POSE_OUTPUT_DIR, `${slug}-${width}.webp`)]),
    ),
  };
}

function expectedWebpHeight(width) {
  return Math.round((CANVAS.height * width) / CANVAS.width);
}

async function cacheIsValid(previousPose, cacheKey, paths) {
  if (!previousPose || previousPose.cacheKey !== cacheKey) return false;
  const outputs = [paths.png, ...Object.values(paths.webp)];
  if (!(await Promise.all(outputs.map(fileExists))).every(Boolean)) return false;

  const pngMetadata = await sharp(paths.png).metadata();
  if (
    pngMetadata.format !== "png" ||
    pngMetadata.width !== CANVAS.width ||
    pngMetadata.height !== CANVAS.height ||
    pngMetadata.channels !== 3 ||
    pngMetadata.hasAlpha
  ) {
    return false;
  }

  for (const width of WEBP_WIDTHS) {
    const metadata = await sharp(paths.webp[width]).metadata();
    if (
      metadata.format !== "webp" ||
      metadata.width !== width ||
      metadata.height !== expectedWebpHeight(width) ||
      metadata.hasAlpha
    ) {
      return false;
    }
  }

  const previousFiles = previousPose.files;
  if (!previousFiles?.png?.sha256) return false;
  if ((await fileSha256(paths.png)) !== previousFiles.png.sha256) return false;
  for (const width of WEBP_WIDTHS) {
    if (
      !previousFiles.webp?.[width]?.sha256 ||
      (await fileSha256(paths.webp[width])) !== previousFiles.webp[width].sha256
    ) {
      return false;
    }
  }
  return true;
}

async function generatePoseFiles(sourcePath, paths, offsetX) {
  await sharp({
    create: {
      width: CANVAS.width,
      height: CANVAS.height,
      channels: 3,
      background: { r: 255, g: 255, b: 255 },
    },
  })
    .composite([{ input: sourcePath, left: offsetX, top: 0, blend: "over" }])
    .removeAlpha()
    .png({ compressionLevel: 9, adaptiveFiltering: true, palette: false })
    .toFile(paths.png);

  for (const width of WEBP_WIDTHS) {
    await sharp(paths.png, { failOn: "error" })
      .resize({ width, height: expectedWebpHeight(width), fit: "fill", kernel: sharp.kernel.lanczos3 })
      .webp(WEBP_OPTIONS)
      .toFile(paths.webp[width]);
  }
}

async function verifyPixelPreservation(sourcePath, normalizedPath, offsetX, inputSize) {
  const [sourcePixels, translatedPixels] = await Promise.all([
    sharp(sourcePath, { failOn: "error" }).raw().toBuffer(),
    sharp(normalizedPath, { failOn: "error" })
      .extract({ left: offsetX, top: 0, width: inputSize.width, height: inputSize.height })
      .raw()
      .toBuffer(),
  ]);
  const sourcePixelSha256 = sha256(sourcePixels);
  const translatedPixelSha256 = sha256(translatedPixels);
  if (sourcePixelSha256 !== translatedPixelSha256) {
    throw new Error(`Translation changed source pixels: ${sourcePath}`);
  }
  return sourcePixelSha256;
}

async function verifyWhitePadding(normalizedPath, offsetX, inputWidth) {
  const { data, info } = await sharp(normalizedPath).raw().toBuffer({ resolveWithObject: true });
  const sourceRight = offsetX + inputWidth;
  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      if (x >= offsetX && x < sourceRight) continue;
      const start = (y * info.width + x) * info.channels;
      for (let channel = 0; channel < info.channels; channel += 1) {
        if (data[start + channel] !== 255) return false;
      }
    }
  }
  return true;
}

async function describeFile(filePath, publicPath) {
  const [fileStats, metadata, checksum] = await Promise.all([
    stat(filePath),
    sharp(filePath).metadata(),
    fileSha256(filePath),
  ]);
  return {
    path: publicPath,
    width: metadata.width,
    height: metadata.height,
    channels: metadata.channels,
    hasAlpha: Boolean(metadata.hasAlpha),
    byteSize: fileStats.size,
    sha256: checksum,
  };
}

async function measureWebpError(normalizedPath, webpPath, width) {
  const height = expectedWebpHeight(width);
  const [reference, decoded] = await Promise.all([
    sharp(normalizedPath)
      .resize({ width, height, fit: "fill", kernel: sharp.kernel.lanczos3 })
      .raw()
      .toBuffer(),
    sharp(webpPath).raw().toBuffer(),
  ]);
  if (reference.length !== decoded.length) throw new Error(`WebP decode size mismatch: ${webpPath}`);
  let absoluteError = 0;
  let maximumChannelError = 0;
  for (let index = 0; index < reference.length; index += 1) {
    const error = Math.abs(reference[index] - decoded[index]);
    absoluteError += error;
    if (error > maximumChannelError) maximumChannelError = error;
  }
  return {
    meanAbsoluteChannelError: round(absoluteError / reference.length, 6),
    maximumChannelError,
  };
}

async function detectLateralInk(normalizedPath, targetCenterlineX) {
  const { data, info } = await sharp(normalizedPath)
    .toColourspace("b-w")
    .raw()
    .toBuffer({ resolveWithObject: true });
  const leftBandEnd = Math.floor(targetCenterlineX - FOCUS_DETECTION.lateralDistanceFromCenterline);
  const rightBandStart = Math.ceil(targetCenterlineX + FOCUS_DETECTION.lateralDistanceFromCenterline);
  let minimumY = Number.POSITIVE_INFINITY;
  let maximumY = Number.NEGATIVE_INFINITY;

  for (let y = FOCUS_DETECTION.searchTop; y < FOCUS_DETECTION.searchBottomExclusive; y += 1) {
    let darkPixels = 0;
    for (let x = 0; x <= leftBandEnd; x += 1) {
      if (data[y * info.width + x] < FOCUS_DETECTION.darkThreshold) darkPixels += 1;
    }
    for (let x = rightBandStart; x < info.width; x += 1) {
      if (data[y * info.width + x] < FOCUS_DETECTION.darkThreshold) darkPixels += 1;
    }
    if (darkPixels >= FOCUS_DETECTION.minimumDarkPixelsPerRow) {
      minimumY = Math.min(minimumY, y);
      maximumY = Math.max(maximumY, y);
    }
  }

  if (!Number.isFinite(minimumY) || !Number.isFinite(maximumY)) {
    throw new Error(`No lateral hand ink found in ${normalizedPath}`);
  }

  let minimumX = Number.POSITIVE_INFINITY;
  let maximumX = Number.NEGATIVE_INFINITY;
  for (let y = minimumY; y <= maximumY; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      if (data[y * info.width + x] < FOCUS_DETECTION.darkThreshold) {
        minimumX = Math.min(minimumX, x);
        maximumX = Math.max(maximumX, x);
      }
    }
  }

  return {
    x: minimumX,
    y: minimumY,
    width: maximumX - minimumX + 1,
    height: maximumY - minimumY + 1,
  };
}

function deriveFocusRect(lateralInkByPose) {
  const bounds = Object.values(lateralInkByPose);
  const raw = {
    x: Math.min(...bounds.map((item) => item.x)),
    y: Math.min(...bounds.map((item) => item.y)),
    right: Math.max(...bounds.map((item) => item.x + item.width)),
    bottom: Math.max(...bounds.map((item) => item.y + item.height)),
  };
  const grid = FOCUS_DETECTION.roundingGrid;
  const x = Math.max(0, Math.floor((raw.x - FOCUS_DETECTION.paddingY) / grid) * grid);
  const y = Math.max(0, Math.floor((raw.y - FOCUS_DETECTION.paddingY) / grid) * grid);
  const right = Math.min(CANVAS.width, Math.ceil((raw.right + FOCUS_DETECTION.paddingY) / grid) * grid);
  const bottom = Math.min(CANVAS.height, Math.ceil((raw.bottom + FOCUS_DETECTION.paddingY) / grid) * grid);
  return {
    rawBounds: { x: raw.x, y: raw.y, width: raw.right - raw.x, height: raw.bottom - raw.y },
    focusRect: { x, y, width: right - x, height: bottom - y },
  };
}

function rectContains(outer, inner) {
  return (
    inner.x >= outer.x &&
    inner.y >= outer.y &&
    inner.x + inner.width <= outer.x + outer.width &&
    inner.y + inner.height <= outer.y + outer.height
  );
}

export async function runPrepareAssets() {
  const { audit } = await runAssetAudit();
  await mkdir(POSE_OUTPUT_DIR, { recursive: true });
  const previousRegistration = await readJsonIfPresent(REGISTRATION_PATH);

  const measurements = [];
  for (const definition of CANONICAL_POSES) {
    const asset = audit.assets.find((candidate) => candidate.basename === definition.basename);
    if (!asset) throw new Error(`Audited canonical asset is missing: ${definition.basename}`);
    const sourcePath = path.join(SOURCE_ROOT, definition.basename);
    measurements.push({
      definition,
      asset,
      sourcePath,
      anchors: await measureAnchors(sourcePath),
    });
  }

  const referencePose = measurements.find((item) => item.definition.noteId === "C3");
  const targetChoice = chooseTargetCenterline(measurements, referencePose);
  const targetCenterlineX = targetChoice.centerlineX;

  const plans = measurements.map((measurement) => {
    if (measurement.asset.height !== CANVAS.height) {
      throw new Error(`Canonical height must be ${CANVAS.height}: ${measurement.definition.basename}`);
    }
    const offset = chooseOffset(
      measurement.anchors.body.centerX,
      measurement.asset.width,
      targetCenterlineX,
    );
    const paths = expectedPaths(measurement.definition.slug);
    const cacheKey = sha256(
      JSON.stringify({
        algorithmVersion: ALGORITHM_VERSION,
        sourceSha256: measurement.asset.sha256,
        canvas: CANVAS,
        offsetX: offset.offsetX,
        offsetY: 0,
        webpWidths: WEBP_WIDTHS,
        webpOptions: WEBP_OPTIONS,
      }),
    );
    return { ...measurement, ...offset, paths, cacheKey };
  });

  for (const plan of plans) {
    const previousPose = previousRegistration?.poses?.[plan.definition.noteId];
    if (!(await cacheIsValid(previousPose, plan.cacheKey, plan.paths))) {
      await generatePoseFiles(plan.sourcePath, plan.paths, plan.offsetX);
    }
  }

  const lateralInkByPose = {};
  for (const plan of plans) {
    lateralInkByPose[plan.definition.noteId] = await detectLateralInk(
      plan.paths.png,
      targetCenterlineX,
    );
  }
  const { rawBounds, focusRect } = deriveFocusRect(lateralInkByPose);
  const coverage = Object.fromEntries(
    Object.entries(lateralInkByPose).map(([noteId, bounds]) => [noteId, rectContains(focusRect, bounds)]),
  );
  if (!Object.values(coverage).every(Boolean)) {
    throw new Error("Derived focusRect does not contain every canonical lateral hand-ink bound");
  }

  const poses = {};
  for (const plan of plans) {
    const sourcePixelSha256 = await verifyPixelPreservation(
      plan.sourcePath,
      plan.paths.png,
      plan.offsetX,
      { width: plan.asset.width, height: plan.asset.height },
    );
    const whitePaddingVerified = await verifyWhitePadding(
      plan.paths.png,
      plan.offsetX,
      plan.asset.width,
    );
    if (!whitePaddingVerified) throw new Error(`Non-white normalized padding: ${plan.definition.noteId}`);

    const png = await describeFile(
      plan.paths.png,
      `/generated/poses/${plan.definition.slug}.png`,
    );
    const webp = {};
    for (const width of WEBP_WIDTHS) {
      webp[width] = {
        ...(await describeFile(
          plan.paths.webp[width],
          `/generated/poses/${plan.definition.slug}-${width}.webp`,
        )),
        ...(await measureWebpError(plan.paths.png, plan.paths.webp[width], width)),
      };
    }

    const registeredAnchors = Object.fromEntries(
      Object.entries(plan.anchors).map(([name, anchor]) => [
        name,
        {
          sourceCenterX: anchor.centerX,
          registeredCenterX: round(anchor.centerX + plan.offsetX, 3),
          sampleRect: anchor.sampleRect,
          acceptedRows: anchor.acceptedRows,
          medianSpan: anchor.medianSpan,
        },
      ]),
    );
    const registeredCenterlineX = round(plan.anchors.body.centerX + plan.offsetX, 3);

    poses[plan.definition.noteId] = {
      id: plan.definition.noteId,
      slug: plan.definition.slug,
      button: plan.definition.button,
      solfege: plan.definition.solfege,
      status: "verified",
      source: {
        assetId: plan.asset.id,
        path: plan.asset.provenancePath,
        sha256: plan.asset.sha256,
        byteSize: plan.asset.byteSize,
        width: plan.asset.width,
        height: plan.asset.height,
        channels: plan.asset.channels,
        hasAlpha: plan.asset.hasAlpha,
        decodedPixelSha256: sourcePixelSha256,
      },
      inputSize: { width: plan.asset.width, height: plan.asset.height },
      outputSize: { width: CANVAS.width, height: CANVAS.height },
      offsetX: plan.offsetX,
      offsetY: 0,
      transform: {
        translateX: plan.offsetX,
        translateY: 0,
        rotationDegrees: 0,
        scaleX: 1,
        scaleY: 1,
      },
      sourceCenterlineX: plan.anchors.body.centerX,
      registeredCenterlineX,
      centerlineResidualPx: round(Math.abs(registeredCenterlineX - targetCenterlineX), 3),
      anchors: registeredAnchors,
      focusRect,
      lateralHandInkBounds: lateralInkByPose[plan.definition.noteId],
      focusContainsHandInk: coverage[plan.definition.noteId],
      whitePaddingVerified,
      pixelPreservationVerified: true,
      cacheKey: plan.cacheKey,
      files: { png, webp },
    };
  }

  const maximumResidualPx = Math.max(
    ...Object.values(poses).map((pose) => pose.centerlineResidualPx),
  );
  if (maximumResidualPx > 0.5) {
    throw new Error(`Instrument centerline residual ${maximumResidualPx}px exceeds 0.5px`);
  }

  const registration = {
    schemaVersion: 1,
    algorithmVersion: ALGORITHM_VERSION,
    referencePoseId: "C3",
    transformPolicy: "translation-only; no rotation; no scaling; no source-pixel crop",
    canvas: CANVAS,
    alignment: {
      method: "median midpoint of dark instrument edges in a stable lower-body strip",
      threshold: CENTERLINE_THRESHOLD,
      sampleRect: CENTERLINE_SAMPLE_RECT,
      targetCenterlineX,
      targetSelection: "minimax integer no-crop translation with C3 as the exact reference",
      maximumResidualPx,
      reference: {
        poseId: "C3",
        sourceCenterlineX: poses.C3.sourceCenterlineX,
        offsetX: poses.C3.offsetX,
        registeredCenterlineX: poses.C3.registeredCenterlineX,
      },
      anchorSampleRects: ANCHOR_SAMPLE_RECTS,
    },
    focusRect,
    focusDetection: {
      method: "union of canonical lateral hand ink, padded and rounded outward",
      ...FOCUS_DETECTION,
      leftBandEnd: Math.floor(
        targetCenterlineX - FOCUS_DETECTION.lateralDistanceFromCenterline,
      ),
      rightBandStart: Math.ceil(
        targetCenterlineX + FOCUS_DETECTION.lateralDistanceFromCenterline,
      ),
      rawBounds,
      perPoseBounds: lateralInkByPose,
      coverage,
      allCanonicalBoundsContained: Object.values(coverage).every(Boolean),
    },
    webp: {
      widths: WEBP_WIDTHS,
      heights: Object.fromEntries(WEBP_WIDTHS.map((width) => [width, expectedWebpHeight(width)])),
      resizeKernel: "lanczos3",
      ...WEBP_OPTIONS,
    },
    poseOrder: CANONICAL_POSES.map((pose) => pose.noteId),
    poses,
  };

  const changed = await writeIfChanged(
    REGISTRATION_PATH,
    `${JSON.stringify(registration, null, 2)}\n`,
  );
  return { registration, changed };
}

function isMainModule() {
  if (!process.argv[1]) return false;
  return path.resolve(process.argv[1]).toLowerCase() === SCRIPT_PATH.toLowerCase();
}

if (isMainModule()) {
  runPrepareAssets()
    .then(({ registration, changed }) => {
      const totalWebpBytes = Object.values(registration.poses).reduce(
        (sum, pose) =>
          sum + Object.values(pose.files.webp).reduce((poseSum, file) => poseSum + file.byteSize, 0),
        0,
      );
      console.log(
        `Prepared 8 canonical poses on ${CANVAS.width}x${CANVAS.height}: centerline residual <= ${registration.alignment.maximumResidualPx}px, focusRect ${JSON.stringify(registration.focusRect)}, WebP total ${totalWebpBytes} bytes. Registration ${changed ? "updated" : "unchanged"}.`,
      );
    })
    .catch((error) => {
      console.error(error instanceof Error ? error.stack : error);
      process.exitCode = 1;
    });
}
