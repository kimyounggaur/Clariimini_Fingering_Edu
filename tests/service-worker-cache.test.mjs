import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import vm from "node:vm";

const ORIGIN = "https://clarimini.test";

class WorkerRequest extends Request {
  constructor(input, init) {
    super(typeof input === "string" ? new URL(input, ORIGIN) : input, init);
  }
}

function absoluteUrl(input) {
  if (input instanceof Request) return input.url;
  return new URL(String(input), ORIGIN).href;
}

class MemoryCache {
  constructor(fetchImpl) {
    this.entries = new Map();
    this.fetchImpl = fetchImpl;
  }

  async add(input) {
    const request = new Request(absoluteUrl(input));
    const response = await this.fetchImpl(request);
    if (!response.ok) throw new Error(`Unable to cache ${request.url}`);
    await this.put(request, response);
  }

  async put(input, response) {
    this.entries.set(absoluteUrl(input), response.clone());
  }

  async match(input) {
    return this.entries.get(absoluteUrl(input))?.clone();
  }

  async keys() {
    return [...this.entries.keys()].map((url) => new Request(url));
  }

  async delete(input) {
    return this.entries.delete(absoluteUrl(input));
  }
}

function createCacheStorage(fetchImpl) {
  const stores = new Map();

  return {
    stores,
    async open(name) {
      if (!stores.has(name)) stores.set(name, new MemoryCache(fetchImpl));
      return stores.get(name);
    },
    async keys() {
      return [...stores.keys()];
    },
    async delete(name) {
      return stores.delete(name);
    },
    async match(input) {
      for (const cache of stores.values()) {
        const response = await cache.match(input);
        if (response) return response;
      }
      return undefined;
    },
  };
}

async function loadServiceWorker() {
  const handlers = new Map();
  const fetchImpl = async (request) => {
    const pathname = new URL(request.url).pathname;
    const body = pathname === "/" ? "<!doctype html><html><body></body></html>" : pathname;
    return new Response(body, { status: 200 });
  };
  const caches = createCacheStorage(fetchImpl);
  const self = {
    location: { origin: ORIGIN },
    clients: { claim: async () => undefined },
    skipWaiting: async () => undefined,
    addEventListener(type, handler) {
      handlers.set(type, handler);
    },
  };
  const source = await readFile(new URL("../public/sw.js", import.meta.url), "utf8");

  vm.runInNewContext(source, {
    Request: WorkerRequest,
    Response,
    URL,
    caches,
    fetch: fetchImpl,
    self,
    console,
    Promise,
    Set,
  }, { filename: "public/sw.js" });

  return { caches, handlers };
}

async function dispatchExtendable(handler, extra = {}) {
  let work;
  handler({
    ...extra,
    waitUntil(promise) {
      work = promise;
    },
  });
  await work;
}

async function dispatchFetch(handler, pathname) {
  let responsePromise;
  handler({
    request: new Request(`${ORIGIN}${pathname}`),
    respondWith(promise) {
      responsePromise = promise;
    },
  });
  assert.ok(responsePromise, `fetch handler did not respond to ${pathname}`);
  return responsePromise;
}

test("runtime pose trimming never evicts core offline poses or registration", async () => {
  const { caches, handlers } = await loadServiceWorker();
  await dispatchExtendable(handlers.get("install"));

  const [coreCacheName] = await caches.keys();
  assert.match(coreCacheName, /-core$/);
  const coreCache = await caches.open(coreCacheName);
  const corePosePaths = [
    "/generated/poses/registration.json",
    "/generated/poses/c3-640.webp",
    "/generated/poses/c3-960.webp",
    "/generated/poses/c3-1280.webp",
  ];
  for (const pathname of corePosePaths) {
    assert.ok(await coreCache.match(pathname), `${pathname} must be installed in the core cache`);
  }

  for (let index = 1; index <= 15; index += 1) {
    const response = await dispatchFetch(handlers.get("fetch"), `/generated/poses/runtime-${index}.webp`);
    assert.equal(response.status, 200);
  }

  const cacheNames = await caches.keys();
  const runtimeCacheName = cacheNames.find((name) => name.endsWith("-runtime-poses"));
  assert.ok(runtimeCacheName);
  const runtimeCache = await caches.open(runtimeCacheName);
  assert.equal((await runtimeCache.keys()).length, 12, "runtime pose cache keeps its size limit");

  for (const pathname of corePosePaths) {
    assert.ok(await coreCache.match(pathname), `${pathname} must survive runtime trimming`);
    assert.equal(await runtimeCache.match(pathname), undefined, `${pathname} must not enter the runtime cache`);
  }
});

test("activation removes legacy caches while preserving both current cache partitions", async () => {
  const { caches, handlers } = await loadServiceWorker();
  await dispatchExtendable(handlers.get("install"));
  await dispatchFetch(handlers.get("fetch"), "/generated/poses/runtime-1.webp");
  await caches.open("clarimini-c4-c5-v2-20260716");
  await caches.open("unrelated-stale-cache");

  await dispatchExtendable(handlers.get("activate"));

  const cacheNames = await caches.keys();
  assert.equal(cacheNames.length, 2);
  assert.ok(cacheNames.some((name) => name.endsWith("-core")));
  assert.ok(cacheNames.some((name) => name.endsWith("-runtime-poses")));
  assert.ok(!cacheNames.includes("clarimini-c4-c5-v2-20260716"));
  assert.ok(!cacheNames.includes("unrelated-stale-cache"));
});
