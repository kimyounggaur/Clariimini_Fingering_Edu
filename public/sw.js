const CACHE_VERSION = "clarimini-c4-c5-v3-20260716";
const CORE_CACHE_NAME = `${CACHE_VERSION}-core`;
const RUNTIME_POSE_CACHE_NAME = `${CACHE_VERSION}-runtime-poses`;
const ACTIVE_CACHE_NAMES = new Set([CORE_CACHE_NAME, RUNTIME_POSE_CACHE_NAME]);
const RUNTIME_POSE_LIMIT = 12;
const CORE_ASSETS = [
  "/",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/generated/poses/registration.json",
  "/generated/poses/c3-640.webp",
  "/generated/poses/c3-960.webp",
  "/generated/poses/c3-1280.webp",
];
const CORE_ASSET_PATHS = new Set(CORE_ASSETS);

async function cachePageDependencies(cache) {
  const response = await fetch(new Request("/", { cache: "reload" }));
  if (!response.ok) return;
  await cache.put("/", response.clone());
  const html = await response.text();
  const paths = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)]
    .map((match) => match[1])
    .filter((path) => path.startsWith("/") && !path.startsWith("//"));
  await Promise.allSettled(paths.map((path) => cache.add(path)));
}

async function trimRuntimePoses(cache) {
  const poseRequests = (await cache.keys()).filter((request) =>
    new URL(request.url).pathname.startsWith("/generated/poses/"),
  );
  const removableCount = Math.max(0, poseRequests.length - RUNTIME_POSE_LIMIT);
  await Promise.all(poseRequests.slice(0, removableCount).map((request) => cache.delete(request)));
}

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CORE_CACHE_NAME);
    await Promise.allSettled(CORE_ASSETS.map((asset) => cache.add(asset)));
    await cachePageDependencies(cache);
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter((key) => !ACTIVE_CACHE_NAMES.has(key)).map((key) => caches.delete(key)));
    await self.clients.claim();
  })());
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          if (response.ok) {
            const cache = await caches.open(CORE_CACHE_NAME);
            await cache.put("/", response.clone());
          }
          return response;
        })
        .catch(async () => (await caches.match("/")) || Response.error()),
    );
    return;
  }

  if (url.pathname.startsWith("/generated/poses/") || url.pathname.startsWith("/icons/") || url.pathname === "/manifest.webmanifest") {
    event.respondWith(
      (async () => {
        const isRuntimePose = url.pathname.startsWith("/generated/poses/") && !CORE_ASSET_PATHS.has(url.pathname);
        const cache = await caches.open(isRuntimePose ? RUNTIME_POSE_CACHE_NAME : CORE_CACHE_NAME);
        const cached = await cache.match(request);
        if (cached) return cached;
        const response = await fetch(request);
        if (response.ok) {
          await cache.put(request, response.clone());
          if (isRuntimePose) await trimRuntimePoses(cache);
        }
        return response;
      })(),
    );
    return;
  }

  event.respondWith(
    fetch(request)
      .then(async (response) => {
        if (response.ok && ["script", "style", "font"].includes(request.destination)) {
          const cache = await caches.open(CORE_CACHE_NAME);
          await cache.put(request, response.clone());
        }
        return response;
      })
      .catch(async () => (await caches.match(request)) || Response.error()),
  );
});
