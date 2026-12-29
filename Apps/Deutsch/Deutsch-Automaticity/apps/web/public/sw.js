// Use only local, valid assets so installation can complete without unretrievable LFS media.
// Cache public improvements with the app while keeping the staff archive private.
// Refresh the ungraded writing feedback. Keep teacher requests out of offline caches.
// Refresh the device report layout without clearing saved learner observations.
// Refresh English and German review forms without touching learner choices.
const CACHE = "deutschflow-web-2026.12.29.12";
// Every Next.js document needs its own build assets.
const APP_PAGES = [
  "/",
  "/coach",
  "/studio",
  "/einstellungen",
  "/support",
  "/fortschritt",
  "/fehler",
  "/wiederholungen",
  "/ressourcen",
  "/audio",
  "/fertigkeiten",
  "/privacy",
];
const CORE = [
  ...APP_PAGES,
  "/learning-core/adherence-shadow.js",
  "/learning-core/forced-output-booster.js",
  "/icons/open-app.svg",
  "/improvements.html",
  "/learning-core/text.js",
  "/learning-core/correction-feedback.css",
  "/device-access/grammar-tutor.js",
  "/learning-core/task-guide.js",
  "/local-transcription/worker.js",
  // Keep the offline grammar preview in step with the German page.
  "/replacements/de/grammar-runtime.js?v=2026.12.24.11",
  "/replacements/de/grammar-catalog.js?v=20261102-content-2",
  "/device-access/learning-path.js",
  "/device-access/grammar-drafts.js",
  "/device-access/german-daily-session.js",
  "/device-access/writing.js",
  "/device-access/writing.css",
  "/device-access/grammar-layout.js",
  "/device-access/mobile-drawer.js",
  "/device-access/mobile-drawer.css",
  "/microphone-check.html",
  "/microphone-check.js",
  "/practice",
  "/learning-core/practice.js",
  "/learning-core/progress-sync.js",
  // The optional phoneme experiment loads on demand on the local workstation.
  // Installing the student lessons must never require this excluded worker.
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
  "/heute",
  "/grammatik",
  "/manifest.webmanifest",
  "/icons/icon-192.png",
  "/icons/icon-512.png",
  "/icons/book-maskable.png",
  "/icons/apple-touch-icon.png",
  "/offline.html",
  "/icons/deutschflow.svg",
];

// On a first launch no requests are controlled yet. Read the public HTML
// for every install entry point, since each has different Next.js chunks.
function pageAssets(html) {
  const assets = [];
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
      assets.push(url.href);
  }
  return assets;
}

function matchesPublicType(path, type) {
  if (path.endsWith(".js"))
    return type === "application/javascript" || type === "text/javascript";
  if (path.endsWith(".css")) return type === "text/css";
  if (path.endsWith(".svg")) return type === "image/svg+xml";
  if (path.endsWith(".png")) return type === "image/png";
  if (path.endsWith(".json")) return type === "application/json";
  if (path.endsWith(".webmanifest"))
    return type === "application/manifest+json" || type === "application/json";
  return type === "text/html";
}

async function fetchPublicFile(path) {
  const url = new URL(path, self.location.origin);
  const response = await fetch(url.href, {
    credentials: "omit",
    redirect: "error",
    cache: "reload",
  });
  const type = response.headers
    .get("content-type")
    ?.split(";")[0]
    .trim()
    .toLowerCase();
  if (
    response.status !== 200 ||
    /private|no-store/iu.test(response.headers.get("cache-control") ?? "") ||
    !matchesPublicType(url.pathname, type)
  ) {
    throw new Error(`Cannot install public asset ${url.pathname}`);
  }
  return { href: url.href, response, type };
}

// Reject an incomplete update so the active worker keeps its usable cache.
async function installApp(restore = false) {
  // Stage missing files in memory while checking the release at both ends.
  // Existing lesson files and all saved answers survive a failed download.
  if (restore) await requireCurrentRelease();
  const recovered = new Map();
  const cache = await caches.open(CACHE);
  const pages = new Map();
  const chunks = new Set();
  async function collectChunks(path, response) {
    const assets = pageAssets(await response.text());
    if (!assets.some((asset) => new URL(asset).pathname.endsWith(".js"))) {
      throw new Error(`Missing scripts for ${path}`);
    }
    for (const asset of assets) chunks.add(asset);
  }
  async function prepare(path) {
    // Reuse cached documents for their exact chunk names. Never rewrite a
    // healthy entry or store the user's personal queries as installation URLs.
    if (restore) {
      const stored = await cache.match(path);
      if (stored) {
        if (APP_PAGES.includes(path)) await collectChunks(path, stored);
        return;
      }
    }
    const { href, response, type } = await fetchPublicFile(path);
    if (type !== "text/html") {
      if (restore) recovered.set(href, response);
      else await cache.put(href, response);
      return;
    }
    if (APP_PAGES.includes(path)) await collectChunks(path, response.clone());
    pages.set(href, response);
  }
  await Promise.all(CORE.map(prepare));
  await Promise.all([...chunks].map(prepare));
  // A concurrent online visit can fill a gap while the download runs.
  async function save([href, file]) {
    if (!restore || !(await cache.match(href))) await cache.put(href, file);
  }
  if (restore) {
    await requireCurrentRelease();
    await Promise.all([...recovered].map(save));
  }
  // An installed page is only usable after its scripts and styles are stored.
  await Promise.all([...pages].map(save));
}

// Ask only the controlling worker about its own release. An installation
// event, an old cache or an online response cannot confirm offline files.
async function lessonCacheReady() {
  if (!(await caches.has(CACHE))) return false;
  const cache = await caches.open(CACHE);
  const files = new Set((await cache.keys()).map((request) => request.url));
  if (
    !CORE.every((path) => files.has(new URL(path, self.location.origin).href))
  )
    return false;

  // A page kept without its scripts or styles can show a shell that cannot
  // open a lesson. Use the same asset parser as installation, including queries.
  for (const path of APP_PAGES) {
    const page = await cache.match(path);
    if (!page) return false;
    const assets = pageAssets(await page.text());
    if (
      !assets.some((url) => new URL(url).pathname.endsWith(".js")) ||
      !assets.every((url) => files.has(url))
    )
      return false;
  }
  return true;
}

// Restore only after an explicit request. When a new release is available,
// do not mix it into the active cache. The normal update handles that case.
async function requireCurrentRelease() {
  const marker = await fetch(
    new URL("/web-release.json", self.location.origin).href,
    {
      credentials: "omit",
      redirect: "error",
      cache: "no-store",
    },
  );
  if (marker.status !== 200) throw new Error("Cannot verify current release");
  const { release, language } = await marker.json();
  if (language !== "de" || release !== CACHE.split("-").pop())
    throw new Error("Release changed");
}

// Coalesce simultaneous requests from multiple tabs. The worker chooses its
// own allowlist, never a URL supplied by the page. No learner storage is used.
let restoration;
async function restoreLessonFiles() {
  if (!restoration) {
    restoration = installApp(true)
      .then(lessonCacheReady)
      .finally(() => {
        restoration = undefined;
      });
  }
  return restoration;
}

// Keep this check read-only and local. Return no paths, device information,
// draft data or learner observations, even if the storage API is blocked.
self.addEventListener("message", (event) => {
  const reply = event.ports?.[0];
  if (!reply) return;
  // A check never starts a download. Accept a repair only from the same
  // origin with its own reply port and confirm the cache again afterwards.
  if (event.data?.type === "RESTORE_LESSON_FILES") {
    if (
      !event.source?.url ||
      new URL(event.source.url).origin !== self.location.origin
    )
      return;
    event.waitUntil(
      restoreLessonFiles().then(
        (complete) => reply.postMessage(complete ? "ready" : "failed"),
        () => reply.postMessage("failed"),
      ),
    );
    return;
  }
  if (event.data?.type !== "LESSON_CACHE_STATUS") return;
  event.waitUntil(
    lessonCacheReady().then(
      (complete) => reply.postMessage(complete ? "ready" : "missing"),
      () => reply.postMessage("unavailable"),
    ),
  );
});

self.addEventListener("install", (event) => {
  event.waitUntil(installApp());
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
    // Never serve an old pilot document after a local review session ends.
    url.pathname === "/writing" ||
    // These optional checks require fresh data, even in an installed app.
    url.pathname === "/release-manifest.json" ||
    /^\/learning-core\/scheduler-pilot-(?:en|de)\.json$/u.test(url.pathname) ||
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
          // A newer page must only replace the installed shell with its own chunks.
          !APP_PAGES.includes(url.pathname) &&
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
        // A failed or pending install can have another cache on this origin.
        const cache = await caches.open(CACHE);
        const exact = await cache.match(event.request);
        if (exact) return exact;
        // Lesson parameters select local content inside the same route shell.
        if (event.request.mode === "navigate") {
          const page = await cache.match(url.pathname);
          if (page) return page;
          return (
            (await cache.match("/offline.html")) ??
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
