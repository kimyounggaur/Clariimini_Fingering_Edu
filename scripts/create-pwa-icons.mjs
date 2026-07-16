import { createHash } from "node:crypto";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

import sharp from "sharp";

import { APP_ROOT } from "./audit-assets.mjs";

const SCRIPT_PATH = fileURLToPath(import.meta.url);
const ICON_DIR = path.join(APP_ROOT, "public", "icons");
const MANIFEST_PATH = path.join(APP_ROOT, "public", "manifest.webmanifest");

const ICONS = Object.freeze([
  { basename: "apple-touch-icon.png", size: 180, maskable: false },
  { basename: "icon-192.png", size: 192, maskable: false },
  { basename: "icon-512.png", size: 512, maskable: false },
  { basename: "icon-maskable-512.png", size: 512, maskable: true },
]);

const COLORS = Object.freeze([
  ["#e4574f", "#ffffff"],
  ["#f29e4c", "#172033"],
  ["#f6d45f", "#172033"],
  ["#62b06f", "#172033"],
  ["#4fb9bd", "#172033"],
  ["#4c7fce", "#ffffff"],
  ["#7559b8", "#ffffff"],
  ["#d85b9d", "#ffffff"],
]);

function sha256(buffer) {
  return createHash("sha256").update(buffer).digest("hex");
}

function iconSvg(maskable) {
  const cardInset = maskable ? 82 : 48;
  const cardSize = 512 - cardInset * 2;
  const xPositions = maskable ? [184, 328] : [166, 346];
  const yPositions = maskable ? [137, 216, 295, 374] : [117, 215, 313, 411];
  const radius = maskable ? 34 : 43;
  const fontSize = maskable ? 29 : 36;
  const circles = COLORS.map(([fill, text], index) => {
    const column = index % 2;
    const row = Math.floor(index / 2);
    const x = xPositions[column];
    const y = yPositions[row];
    return `
      <circle cx="${x}" cy="${y}" r="${radius}" fill="${fill}"/>
      <text x="${x}" y="${y + fontSize * 0.34}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${fontSize}" font-weight="700" fill="${text}">${index + 1}</text>
    `;
  }).join("");

  return Buffer.from(`
    <svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
      <rect width="512" height="512" fill="#f7efe2"/>
      <rect x="${cardInset}" y="${cardInset}" width="${cardSize}" height="${cardSize}" rx="${maskable ? 72 : 88}" fill="#ffffff" stroke="#172033" stroke-width="10"/>
      <line x1="256" y1="${cardInset + 36}" x2="256" y2="${512 - cardInset - 36}" stroke="#172033" stroke-width="8" stroke-linecap="round" opacity="0.18"/>
      ${circles}
    </svg>
  `);
}

async function writeBufferIfChanged(filePath, buffer) {
  let previous = null;
  try {
    previous = await readFile(filePath);
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  if (previous && previous.equals(buffer)) return false;
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, buffer);
  return true;
}

async function writeTextIfChanged(filePath, text) {
  let previous = null;
  try {
    previous = await readFile(filePath, "utf8");
  } catch (error) {
    if (error?.code !== "ENOENT") throw error;
  }
  if (previous === text) return false;
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, text, "utf8");
  return true;
}

export async function runCreatePwaIcons() {
  await mkdir(ICON_DIR, { recursive: true });
  const descriptors = [];
  let changedCount = 0;

  for (const definition of ICONS) {
    const buffer = await sharp(iconSvg(definition.maskable), { density: 192 })
      .resize({ width: definition.size, height: definition.size, fit: "fill" })
      .flatten({ background: "#f7efe2" })
      .removeAlpha()
      .png({ compressionLevel: 9, adaptiveFiltering: true, palette: false })
      .toBuffer();
    const outputPath = path.join(ICON_DIR, definition.basename);
    if (await writeBufferIfChanged(outputPath, buffer)) changedCount += 1;

    const metadata = await sharp(buffer).metadata();
    if (
      metadata.format !== "png" ||
      metadata.width !== definition.size ||
      metadata.height !== definition.size ||
      metadata.channels !== 3 ||
      metadata.hasAlpha
    ) {
      throw new Error(`Generated PWA icon failed RGB square validation: ${definition.basename}`);
    }
    descriptors.push({
      ...definition,
      byteSize: buffer.byteLength,
      sha256: sha256(buffer),
    });
  }

  const manifest = {
    id: "/",
    name: "클라리미니 운지 배우기",
    short_name: "클라리미니",
    description: "숫자 1–8로 클라리미니의 기본 운지를 익히는 모바일 학습 앱",
    lang: "ko",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#fffaf2",
    theme_color: "#f7efe2",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
  const manifestText = `${JSON.stringify(manifest, null, 2)}\n`;
  JSON.parse(manifestText);
  const manifestChanged = await writeTextIfChanged(MANIFEST_PATH, manifestText);
  return { descriptors, changedCount, manifestChanged };
}

function isMainModule() {
  if (!process.argv[1]) return false;
  return path.resolve(process.argv[1]).toLowerCase() === SCRIPT_PATH.toLowerCase();
}

if (isMainModule()) {
  runCreatePwaIcons()
    .then(({ descriptors, changedCount, manifestChanged }) => {
      console.log(
        `Generated ${descriptors.length} neutral RGB square icons (${changedCount} changed); manifest ${manifestChanged ? "updated" : "unchanged"}.`,
      );
    })
    .catch((error) => {
      console.error(error instanceof Error ? error.stack : error);
      process.exitCode = 1;
    });
}
