// Use only local, valid assets so installation can complete without unretrievable LFS media.
const CACHE = "deutschflow-web-2026.12.22.1";
const CORE = [
  "/learning-core/text.js",
  "/learning-core/correction-feedback.css",
  "/device-access/grammar-tutor.js",
  "/learning-core/task-guide.js",
  "/local-transcription/worker.js",
  "/replacements/de/grammar-runtime.js?v=2026.12.22.1",
  "/replacements/de/grammar-catalog.js?v=20261102-content-2",
  "/device-access/learning-path.js",
  "/device-access/grammar-drafts.js",
  "/device-access/writing.js",
  "/device-access/writing.css",
  "/device-access/grammar-layout.js",
  "/device-access/mobile-drawer.js",
  "/device-access/mobile-drawer.css",
  "/microphone-check.html",
  "/microphone-check.js",
  "/practice",
  "/coach",
  "/learning-core/practice.js",
  "/learning-core/local-pronunciation-worker.js",
  "/learning-core/overview.js",
  "/learning-core/practice.css",
  "/learning-core/support-language.js",
  "/device-access/explanation-language.css",
  "/device-access/worksheet.css",
  "/device-access/learner.css",
  "/icons/learning-city.svg",
  "/device-access/calm-theme.css",
  "/device-access/page-chrome.css",
  "/device-access/navigation-config.js",
  "/device-access/page-chrome.js",
  "/learning-core/curriculum-de.json",
  "/",
  "/audio",
  "/fehler",
  "/heute",
  "/studio",
  "/grammatik",
  "/wiederholungen",
  "/ressourcen",
  "/einstellungen",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/book-maskable.png",
  "/icons/apple-touch-icon.png",
  "/offline.html",
  "/icons/deutschflow.svg",
];

// The first visit loads the app before the new worker controls any requests.
// Fetch only the public, hashed scripts and styles used by the coach page.
async function cacheCoachAssets(cache) {
  const page = await cache.match("/coach");
  if (!page?.ok || !page.headers.get("content-type")?.includes("text/html"))
    return;
  const html = await page.text();
  const assets = new Set();
  for (const match of html.matchAll(
    /<(?:script|link)\b[^>]*?\s(?:src|href)=["'](\/_next\/static\/[^"'\s#]+?\.(?:js|css)(?:\?[^"'\s#]*)?)["']/giu,
  )) {
    const url = new URL(
      match[1].replaceAll("&amp;", "&"),
      self.location.origin,
    );
    if (
      url.origin === self.location.origin &&
      url.pathname.startsWith("/_next/static/")
    )
      assets.add(url.href);
  }
  await Promise.allSettled(
    [...assets].map((asset) =>
      cache.add(new Request(asset, { credentials: "omit", redirect: "error" })),
    ),
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches.open(CACHE).then(async (cache) => {
      await Promise.allSettled(CORE.map((asset) => cache.add(asset)));
      await cacheCoachAssets(cache);
    }),
  );
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE && key.startsWith("deutschflow-"))
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") {
    return;
  }
  const url = new URL(event.request.url);
  // Professional sessions are network-only: never cache or replay them after logout.
  let protectedPath;
  try {
    protectedPath = decodeURIComponent(url.pathname).toLowerCase();
  } catch {
    return;
  }
  if (
    /^\/(?:staff|teacher|lehrkraft)(?:\/|$)/u.test(protectedPath) ||
    [
      "/roadmap.html",
      "/assessment-readiness.html",
      "/assessment-readiness.json",
      "/assessment-benchmarks.html",
      "/assessment-benchmarks.json",
      "/learning-core/content-review.html",
      "/learning-core/feedback-review.html",
    ].includes(protectedPath)
  )
    return;

  if (
    url.origin !== self.location.origin ||
    url.pathname.startsWith("/api/") ||
    url.pathname.startsWith("/local-transcription/models/") ||
    url.pathname.startsWith("/local-transcription/wasm/") ||
    url.searchParams.has("_rsc") ||
    event.request.headers.get("RSC") === "1"
  )
    return;
  event.respondWith(
    fetch(event.request)
      .then((response) => {
        if (
          response.ok &&
          !/private|no-store/iu.test(
            response.headers.get("cache-control") ?? "",
          ) &&
          !response.headers.get("content-type")?.includes("text/x-component") &&
          new URL(event.request.url).origin === self.location.origin
        ) {
          const copy = response.clone();
          event.waitUntil(
            caches.open(CACHE).then((cache) => cache.put(event.request, copy)),
          );
        }
        return response;
      })
      .catch(async () => {
        // Lesson parameters select local content inside the same route shell.
        if (event.request.mode === "navigate") {
          const page =
            (await caches.match(event.request)) ??
            (await caches.match(url.pathname));
          if (page) return page;
        }
        const cached = await caches.match(event.request);
        if (cached) {
          return cached;
        }
        if (event.request.mode === "navigate") {
          return (
            (await caches.match("/offline.html")) ??
            new Response("Offline", {
              status: 503,
              headers: { "content-type": "text/plain; charset=utf-8" },
            })
          );
        }
        return new Response("", { status: 503 });
      }),
  );
});
