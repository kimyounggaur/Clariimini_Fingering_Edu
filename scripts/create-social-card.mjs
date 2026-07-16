import { access, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const posePath = path.join(projectRoot, "public", "generated", "poses", "c3.png");
const outputPath = path.join(projectRoot, "public", "og.png");

await access(posePath);
await mkdir(path.dirname(outputPath), { recursive: true });

const colors = ["#ffaea4", "#ffc27d", "#f7db63", "#91d59d", "#7dd8d0", "#9bbdec", "#b7a6df", "#e5a2bc"];
const notes = ["도", "레", "미", "파", "솔", "라", "시", "도"];

const noteChips = colors
  .map((color, index) => {
    const x = 82 + index * 68;
    return `
      <circle cx="${x}" cy="518" r="25" fill="${color}" stroke="#201d19" stroke-width="2"/>
      <text x="${x}" y="525" text-anchor="middle" class="chip">${notes[index]}</text>`;
  })
  .join("");

const backdrop = Buffer.from(`
  <svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
    <rect width="1200" height="630" fill="#f6f1e8"/>
    <circle cx="85" cy="32" r="180" fill="#ffffff" opacity="0.62"/>
    <circle cx="570" cy="620" r="190" fill="#d9eeea" opacity="0.72"/>
    <rect x="640" y="30" width="520" height="570" rx="42" fill="#ffffff" stroke="#ded7cc" stroke-width="3"/>
    <rect x="70" y="66" width="112" height="52" rx="20" fill="#d9eeea" stroke="#201d19" stroke-width="3"/>
    <text x="126" y="100" text-anchor="middle" class="brand">1–8</text>
    <text x="70" y="203" class="title">클라리미니</text>
    <text x="70" y="281" class="title">운지 배우기</text>
    <text x="72" y="344" class="tagline">숫자를 누르고 손가락 움직임을 보며</text>
    <text x="72" y="384" class="tagline">도부터 높은 도까지 차근차근 익혀요.</text>
    <text x="72" y="457" class="caption">양손 확대 · 운지 도식 · 느리게 보기</text>
    ${noteChips}
    <style>
      text { font-family: "Malgun Gothic", "Noto Sans KR", sans-serif; fill: #201d19; }
      .brand { font-size: 27px; font-weight: 900; }
      .title { font-size: 67px; font-weight: 900; letter-spacing: -3px; }
      .tagline { font-size: 25px; font-weight: 700; fill: #5e5851; }
      .caption { font-size: 20px; font-weight: 800; fill: #1f5a58; }
      .chip { font-size: 15px; font-weight: 900; }
    </style>
  </svg>
`);

const pose = await sharp(posePath)
  .extract({ left: 0, top: 460, width: 1625, height: 1680 })
  .resize({ width: 480, height: 520, fit: "contain", background: "#ffffff" })
  .png()
  .toBuffer();

await sharp(backdrop)
  .composite([{ input: pose, left: 660, top: 55 }])
  .png({ compressionLevel: 9, adaptiveFiltering: true })
  .toFile(outputPath);

console.log(`Created ${path.relative(projectRoot, outputPath)}`);
