// Use only local, valid assets so installation can complete without unretrievable LFS media.
const CACHE = "english-automaticity-web-2026.12.22.1";
const PRECACHE = [
  "/learning-core/text.js",
  "/learning-core/correction-feedback.css",
  "/device-access/grammar-tutor.js",
  "/learning-core/task-guide.js",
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
  "/learning-core/curriculum-en.json",
  "/",
  "/daily",
  "/studio",
  "/grammar",
  "/replacements/en/grammar-curriculum.js",
  "/offline",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/book-maskable.png",
  "/icons/apple-touch-icon.png",
  "/icons/automaticity.svg",
  "/dashboard-banner.svg",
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
      await cache.addAll(PRECACHE);
      await cacheCoachAssets(cache);
    }),
  );
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter(
              (key) =>
                (key !== CACHE && key.startsWith("english-automaticity-")) ||
                key === "english-local-transcription-pinned-v1",
            )
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  if (event.request.method !== "GET") return;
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
        return (
          (await caches.match(event.request)) ??
          (event.request.mode === "navigate"
            ? ((await caches.match("/offline")) ?? Response.error())
            : Response.error())
        );
      }),
  );
});
