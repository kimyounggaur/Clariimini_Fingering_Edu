import assert from "node:assert/strict";
import { access, readFile, readdir, stat } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", { headers: { accept: "text/html" } }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the complete Korean C4 expansion screen", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<html[^>]+lang="ko"/i);
  assert.match(html, /<title>클라리미니 운지 배우기<\/title>/i);
  assert.match(html, /클라리미니 운지 배우기/);
  assert.match(html, /현재 운지/);
  assert.match(html, />도</);
  assert.match(html, />C4</);
  assert.match(html, /Ctrl\+1, 도 C4, 낮은 계이름 운지 보기/);
  assert.match(html, /Ctrl\+8, 높은 도 C5, 낮은 계이름 운지 보기/);
  assert.equal((html.match(/role="radio"/g) ?? []).length, 8);
  assert.equal((html.match(/role="tab"/g) ?? []).length, 3);
  assert.match(html, /낮은 계이름/);
  assert.match(html, /높은 계이름/);
  assert.match(html, /반음/);
  assert.match(html, /aria-checked="true"/);
  assert.match(html, /generated\/poses\/c3-960\.webp/);
  assert.match(html, /fetchPriority="high"|fetchpriority="high"/);
  assert.match(html, /manifest\.webmanifest/);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton|Your site is taking shape/);
});

test("ships all canonical derivatives, valid registration, and PWA files", async () => {
  const posesRoot = new URL("../public/generated/poses/", import.meta.url);
  const poseFiles = await readdir(posesRoot);
  const webpFiles = poseFiles.filter((file) => /^(c3|d3|e3|f3|g3|a3|b3|c4)-(640|960|1280)\.webp$/.test(file));
  assert.equal(webpFiles.length, 24);

  const registration = JSON.parse(
    await readFile(new URL("registration.json", posesRoot), "utf8"),
  );
  assert.deepEqual(registration.focusRect, { x: 0, y: 460, width: 1625, height: 1680 });
  assert.deepEqual(registration.poseOrder, ["C3", "D3", "E3", "F3", "G3", "A3", "B3", "C4"]);
  assert.ok(registration.focusDetection.allCanonicalBoundsContained);

  const largePoseBytes = await Promise.all(
    webpFiles
      .filter((file) => file.endsWith("-1280.webp"))
      .map(async (file) => (await stat(new URL(file, posesRoot))).size),
  );
  assert.ok(largePoseBytes.reduce((sum, bytes) => sum + bytes, 0) <= 1.8 * 1024 * 1024);

  await Promise.all([
    access(new URL("../public/manifest.webmanifest", import.meta.url)),
    access(new URL("../public/sw.js", import.meta.url)),
    access(new URL("../public/icons/icon-192.png", import.meta.url)),
    access(new URL("../public/icons/icon-512.png", import.meta.url)),
    access(new URL("../docs/SOURCE_ASSET_AUDIT.md", import.meta.url)),
    access(new URL("../docs/VISUAL_QA.md", import.meta.url)),
    access(new URL("../docs/MOTION_SPEC.md", import.meta.url)),
    access(new URL("../docs/ROADMAP.md", import.meta.url)),
  ]);
});

test("starter preview files are fully removed", async () => {
  await assert.rejects(access(new URL("../app/_sites-preview/", import.meta.url)));
  const packageJson = await readFile(new URL("../package.json", import.meta.url), "utf8");
  assert.doesNotMatch(packageJson, /react-loading-skeleton|site-creator-vinext-starter/);
  const page = await readFile(new URL("../app/page.tsx", import.meta.url), "utf8");
  assert.match(page, /ClariminiApp/);
  assert.doesNotMatch(page, /SkeletonPreview|codex-preview/);
});
