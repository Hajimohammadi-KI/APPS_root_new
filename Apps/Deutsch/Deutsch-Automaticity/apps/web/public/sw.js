// Offline improvements SHA-256: 7ba21354a543c072ae92b76a57d4be74eb50d8ba9d14b82ca394ddeb14eee12a
// Use only local, valid assets so installation can complete without unretrievable LFS media.
// Cache public improvements with the app while keeping the staff archive private.
// Refresh the ungraded writing feedback. Keep teacher requests out of offline caches.
// Refresh the device report layout without clearing saved learner observations.
// Refresh English and German review forms without touching learner choices.
const CACHE = "deutschflow-web-2026.12.31.3";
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
  "/replacements/de/grammar-runtime.js?v=2026.12.31.3",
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

// Neue Installationen und Reparaturen müssen zu genau diesem Release gehören.
async function installApp(restore = false) {
  await requireCurrentRelease();
  const existed = await caches.has(CACHE);
  const oldCache = restore ? await caches.open(CACHE) : null;
  const stageName = `${CACHE}-install-stage`;
  // Staging hat einen eigenen Cache. Ein alter aktiver Worker erhält niemals
  // eine teilweise heruntergeladene neue Installation.
  if (!restore) await caches.delete(stageName);
  const stage = restore ? null : await caches.open(stageName);
  const recovered = new Map();
  const chunks = new Set();
  async function collectChunks(path, response) {
    const assets = pageAssets(await response.text());
    if (!assets.some((asset) => new URL(asset).pathname.endsWith(".js")))
      throw new Error(`Missing scripts for ${path}`);
    for (const asset of assets) chunks.add(asset);
  }
  async function prepare(path) {
    if (oldCache) {
      const stored = await oldCache.match(path);
      if (stored) {
        if (APP_PAGES.includes(path)) await collectChunks(path, stored);
        return;
      }
    }
    const { href, response, type } = await fetchPublicFile(path);
    if (type === "text/html" && APP_PAGES.includes(path))
      await collectChunks(path, response.clone());
    if (stage) await stage.put(href, response);
    else recovered.set(href, response);
  }
  // Auch bei einem fehlgeschlagenen Download alle laufenden Schreibvorgänge
  // abwarten, bevor der getrennte Staging-Cache entfernt wird.
  async function prepareAll(paths) {
    const results = await Promise.allSettled(paths.map(prepare));
    const failed = results.find((result) => result.status === "rejected");
    if (failed) throw failed.reason;
  }
  let target;
  const written = [];
  try {
    await prepareAll(CORE);
    await prepareAll([...chunks]);
    if (stage && !(await lessonCacheReady(stageName)))
      throw new Error("Incomplete installation stage");
    await requireCurrentRelease();

    // Erst nach vollständigem Download und Release-Prüfung veröffentlichen.
    // Bei einer Reparatur bleiben bereits vorhandene Dateien unverändert.
    target = oldCache ?? (await caches.open(CACHE));
    const stagedKeys = stage
      ? (await stage.keys()).map((request) => request.url)
      : [...recovered.keys()];
    for (const href of stagedKeys) {
      const before = await target.match(href);
      if (restore && before) continue;
      const response = stage ? await stage.match(href) : recovered.get(href);
      if (!response) throw new Error("Missing staged asset");
      await target.put(href, response);
      written.push({ href, before });
    }
    if (!(await lessonCacheReady())) throw new Error("Incomplete installation");
    // Ein Deployment kann auch während der Übernahme wechseln; erst danach
    // ist der install-Event erfolgreich und der neue Worker aktivierbar.
    await requireCurrentRelease();
  } catch (error) {
    if (target) {
      if (!existed) {
        // Nur den neu angelegten Release-Cache entfernen, nie den Altcache.
        await caches.delete(CACHE);
      } else {
        for (const { href, before } of written.reverse()) {
          if (before) await target.put(href, before);
          else await target.delete(href);
        }
      }
    }
    throw error;
  } finally {
    if (stage) await caches.delete(stageName);
  }
}

// Ask only the controlling worker about its own release. An installation
// event, an old cache or an online response cannot confirm offline files.
async function lessonCacheReady(cacheName = CACHE) {
  if (!(await caches.has(cacheName))) return false;
  const cache = await caches.open(cacheName);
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
let installing = false;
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
    // Während der Übernahme ist die Release-Prüfung noch nicht bestätigt.
    (installing || restoration
      ? Promise.resolve(false)
      : lessonCacheReady()
    ).then(
      (complete) => reply.postMessage(complete ? "ready" : "missing"),
      () => reply.postMessage("unavailable"),
    ),
  );
});

self.addEventListener("install", (event) => {
  installing = true;
  event.waitUntil(
    installApp().finally(() => {
      installing = false;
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

// Runtime downloads are optional. A full or disabled cache must not
// reject the fetch event or invalidate the installed offline release.
async function cacheDownload(request, copy) {
  try {
    const cache = await caches.open(CACHE);
    await cache.put(request, copy);
  } catch {
    // The original network response is still available to the learner.
  }
}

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
    url.pathname === "/web-release.json" ||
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
          response.status === 200 &&
          !response.headers.get("vary")?.includes("*") &&
          // Auch die statischen Grammatikseiten und ihre Skripte gehören zum
          // installierten Release und dürfen online nicht überschrieben werden.
          !CORE.some((path) => path.split("?")[0] === url.pathname) &&
          !/private|no-store/iu.test(
            response.headers.get("cache-control") ?? "",
          ) &&
          !response.headers.get("content-type")?.includes("text/x-component") &&
          new URL(event.request.url).origin === self.location.origin
        ) {
          event.waitUntil(cacheDownload(event.request, response.clone()));
        }
        return response;
      })
      .catch(async () => {
        const navigation = event.request.mode === "navigate";
        try {
          // A failed or pending install can have another cache on this origin.
          const cache = await caches.open(CACHE);
          const exact = await cache.match(event.request);
          if (exact) return exact;
          // Lesson parameters select local content inside the same route shell.
          if (navigation) {
            const page = await cache.match(url.pathname);
            if (page) return page;
            const offline = await cache.match("/offline.html");
            if (offline) return offline;
          }
        } catch {
          // A browser can withdraw cache access after installation.
        }
        if (navigation)
          return new Response(
            "Diese Seite ist offline nicht verfügbar. Verbinde dich erneut und versuche es noch einmal. Behalte deine gespeicherten Websitedaten.",
            {
              status: 503,
              headers: {
                "content-type": "text/plain; charset=utf-8",
                "cache-control": "no-store",
              },
            },
          );
        return new Response("", { status: 503 });
      }),
  );
});
