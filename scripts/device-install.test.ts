import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
// Execute only the checked-in, constant page bootstrap in a disposable DOM stub.
import { runInNewContext } from "node:vm";
import { resolve } from "node:path";
import deManifest from "../Apps/Deutsch/Deutsch-Automaticity/apps/web/src/app/manifest";
import enManifest from "../Apps/English/English-Automaticity/apps/web/app/manifest";
const root = resolve(import.meta.dir, "..");
const read = (path: string) => readFileSync(resolve(root, path), "utf8");

for (const [lang, web, manifest] of [
  ["de", "Apps/Deutsch/Deutsch-Automaticity/apps/web", deManifest],
  ["en", "Apps/English/English-Automaticity/apps/web", enManifest],
] as const)
  describe(lang, () => {
    const src = web + (lang === "de" ? "/src" : "");
    // Test the actual worker without a browser or network. A registration
    // alone says nothing about an evicted lesson, page or Next.js script.
    test("offline check is read-only and explicit recovery fills only missing files in this release", async () => {
      const origin = "https://course.test";
      const href = (path: string) => new URL(path, origin).href;
      const listeners: ((event: unknown) => void)[] = [];
      const files = new Set<string>();
      const script = "/_next/static/home.js?v=3";
      const style = "/_next/static/lesson.css";
      let exists = true;
      let accessible = true;
      let html =
        '<script src="' + script + '"></script><link href="' + style + '">';
      const opened: string[] = [];
      // Only a separate, explicit restore may download missing public files.
      const requested: string[] = [];
      const writes: string[] = [];
      let release = "old";
      let assetType = "text/javascript";
      const context = {
        URL,
        fetch: async (url: string, init: RequestInit) => {
          expect(new URL(url).origin).toBe(origin);
          expect(init.credentials).toBe("omit");
          expect(init.redirect).toBe("error");
          const path = new URL(url).pathname;
          requested.push(path);
          return path === "/web-release.json"
            ? Response.json({ release, language: lang })
            : new Response("fixture", {
                headers: { "content-type": assetType },
              });
        },
        self: {
          location: { origin },
          addEventListener(type: string, handler: (event: unknown) => void) {
            if (type === "message") listeners.push(handler);
          },
        },
        // Record every write, so even a silent overwrite fails the test.
        caches: {
          has: async () => {
            if (!accessible) throw new Error("storage denied");
            return exists;
          },
          open: async (name: string) => {
            opened.push(name);
            return {
              keys: async () => [...files].map((url) => ({ url })),
              put: async (url: string) => {
                writes.push(url);
                files.add(url);
              },
              match: async (path: string) =>
                files.has(href(path)) ? { text: async () => html } : undefined,
            };
          },
        },
      };
      const list = lang === "en" ? "PRECACHE" : "CORE";
      const { name, paths } = runInNewContext(
        read(web + "/public/sw.js") + "\n;({name: CACHE, paths: " + list + "})",
        context,
      ) as { name: string; paths: string[] };
      for (const asset of [...paths, script, style]) files.add(href(asset));
      // Only a private reply channel receives the answer to an explicit check.
      async function probe(type = "LESSON_CACHE_STATUS", source = href("/")) {
        const pending: Promise<unknown>[] = [];
        const replies: unknown[] = [];
        for (const send of listeners)
          send({
            // The page cannot supply a repair URL or request a private path.
            data: { type, path: "/staff/private.js" },
            source: { url: source },
            ports: [{ postMessage: (reply: unknown) => replies.push(reply) }],
            waitUntil: (p: Promise<unknown>) => pending.push(p),
          });
        await Promise.all(pending);
        return replies;
      }
      expect(await probe("UNRELATED")).toEqual([]);
      expect(opened).toEqual([]);
      expect(await probe()).toEqual(["ready"]);
      expect(opened).toEqual([name]);
      for (const file of [
        "/",
        "/practice",
        "/learning-core/curriculum-" + lang + ".json",
        script,
        style,
      ]) {
        expect(files.delete(href(file))).toBe(true);
        expect(await probe()).toEqual(["missing"]);
        files.add(href(file));
      }
      // Checking never downloads or edits anything. Restoration must refuse
      // a replacement release and a response disguised as a script.
      expect(requested).toEqual([]);
      expect(writes).toEqual([]);
      const path = "/learning-core/practice.js";
      const repair = "RESTORE_LESSON_FILES";
      files.delete(href(path));
      // A foreign document cannot request any storage change or download.
      expect(await probe(repair, "https://other.invalid/")).toEqual([]);
      expect(requested).toEqual([]);
      expect(await probe(repair)).toEqual(["failed"]);
      expect(requested).toEqual(["/web-release.json"]);
      expect(writes).toEqual([]);
      release = name.split("-").pop()!;
      assetType = "text/html";
      expect(await probe(repair)).toEqual(["failed"]);
      expect(writes).toEqual([]);
      requested.length = 0;
      assetType = "text/javascript";
      expect(await probe(repair)).toEqual(["ready"]);
      expect(writes).toEqual([href(path)]);
      expect(requested.filter((p) => p !== "/web-release.json")).toEqual([
        path,
      ]);
      // Missing chunks are read from cached HTML, including the query string.
      files.delete(href(script));
      expect(await probe(repair)).toEqual(["ready"]);
      expect(writes).toEqual([href(path), href(script)]);
      expect(await probe()).toEqual(["ready"]);
      html = "<html></html>";
      expect(await probe()).toEqual(["missing"]);
      exists = false;
      opened.length = 0;
      expect(await probe()).toEqual(["missing"]);
      accessible = false;
      expect(await probe()).toEqual(["unavailable"]);
      expect(opened).toEqual([]);
    });
    test("the public address and direct installation help work on one device without a QR reader", () => {
      // Exercise shared UI before rebuilding both mirrors. Server markup must also
      // offer a usable address before hydration or if clipboard access is denied.
      const result = Bun.spawnSync(
        [
          process.execPath,
          "-e",
          `
          import {createElement} from "react";
          import {renderToStaticMarkup} from "react-dom/server";
          // Check both the optional shortcut and its destination before hydration.
          import {DeviceGuide,InstallShortcut} from "./shared/language-home/device-guide";
          const jump = renderToStaticMarkup(createElement(InstallShortcut,{support:"${lang}"}));
          const render = (props) => renderToStaticMarkup(createElement(DeviceGuide, {language:"${lang}", ...props}));
          console.log(JSON.stringify([render({surface:"home", support:"fa"}),render({}), render({onOpenBackup:()=>{}}),jump]));
          `,
        ],
        {
          cwd: root,
          env: {
            ...process.env,
            NODE_PATH: [
              resolve(root, web, "node_modules"),
              resolve(root, web, "../../node_modules"),
            ].join(process.platform === "win32" ? ";" : ":"),
          },
        },
      );
      if (result.exitCode) throw Error(result.stderr.toString().slice(-440));
      const [home, support, dialog, shortcut] = JSON.parse(
        result.stdout.toString(),
      ) as string[];
      const url =
        lang === "en"
          ? "https://english-automaticity-learn.vercel.app/"
          : "https://deutsch-automaticity-learn.vercel.app/";
      for (const html of [home, support]) {
        // The shell mounts its hidden install dialog before the visible page.
        expect((dialog + html).match(/id="install"/g)).toHaveLength(1);
        expect(html).toContain('id="install"');
        expect(html).toContain(">" + url + "<");
        expect(html).toContain("data-copy-address");
        expect(html).toContain('href="/improvements.html#install"');
        expect(html).toContain('lang="fa"');
      }
      // The server starts in the course language. The browser test verifies
      // that the selected Persian support language is respected after hydration.
      expect(shortcut).toContain('href="#install"');
      expect(shortcut).toContain('aria-controls="install"');
      expect(shortcut).toContain(
        lang === "en" ? ">Install<" : ">Installieren<",
      );
      expect(home).toContain("کپی");
      // The first task on a phone is installation. Transfer and QR codes can
      // follow, but neither a file download nor an account should be needed.
      for (const markup of [home, support, dialog]) {
        expect(markup.indexOf("<select")).toBeLessThan(
          markup.indexOf("data-copy-address"),
        );
        expect(markup.indexOf("<ol")).toBeLessThan(
          markup.indexOf("device-code"),
        );
        expect(markup).not.toMatch(/\.payload\.zip|\.exe\b/i);
      }
      expect(home).toContain("تبلت");
      expect(home).toContain("گوشی");
      expect(home).toContain("نصب روی این دستگاه");
      // The public roadmap must remain discoverable with the accordion closed.
      expect(home.split("</details>").at(-1)).toContain(
        'href="/improvements.html"',
      );
    });
    test("a standalone launcher can open Daily Coach with a real icon", () => {
      // Real Chromium offers installation before React hydrates. An effect
      // mounted in a provider cannot capture that first page event on its own.
      expect(read(src + "/app/layout.tsx")).toMatch(
        /<head>[\s\S]*?<script id="install-offer">\{installBootstrap\}<\/script>[\s\S]*?<\/head>/,
      );
      const app = manifest();
      expect(app.start_url).toBe("/");
      expect(app.orientation).toBe("any");
      expect(app.display).toBe("standalone");
      expect(app.shortcuts?.[0]?.url).toBe("/coach");
      expect(app.shortcuts?.[0]?.icons?.[0]?.src).toBe("/icons/icon-192.png");
      expect(read(src + "/app/layout.tsx")).toContain(
        "/icons/apple-touch-icon.png",
      );
    });
    test("home, settings and support offer a local install and transfer guide", () => {
      for (const path of [
        "components/learning-home.tsx",
        "app/support/page.tsx",
        lang === "de"
          ? "features/settings/settings-screen.tsx"
          : "features/components/install-app-control.tsx",
      ])
        expect(read(src + "/" + path)).toContain("<DeviceGuide");
      const svg = read(web + "/public/icons/open-app.svg");
      expect(svg).toContain("viewBox");
      expect(svg).not.toMatch(/<script|<image|href=|onload=/i);
    });
    test("backup download keeps the blob alive for the mobile save dialog", () => {
      expect(
        read(
          src +
            (lang === "de"
              ? "/features/settings/settings-screen.tsx"
              : "/lib/backup-directory.ts"),
        ),
      ).toContain("requestBackupDownload(");
    });
    test("download requests need confirmation before the protection gate opens", () => {
      const card = read(src + "/features/settings/delete-all-data-card.tsx");
      expect(card).not.toContain("setBackedUp(await onExport())");
      expect(card).toContain("data-confirm-backup");
      const screen = read(
        src +
          (lang === "de"
            ? "/features/settings/settings-screen.tsx"
            : "/features/screens/settings-screen.tsx"),
      );
      expect(screen).toContain('return "requested"');
      expect(screen).toContain("data-confirm-backup");
    });
    test("touch pages have an unobstructed viewport and do not disable zoom", () => {
      const layout = read(src + "/app/layout.tsx");
      expect(layout).toContain('viewportFit: "cover"');
      expect(layout).not.toContain("userScalable: false");
      for (const path of [
        "shared/learning-core/browser/practice-" + lang + ".html",
        web +
          "/public/replacements/" +
          lang +
          "/" +
          (lang === "en" ? "grammar" : "grammatik") +
          ".html",
      ]) {
        const viewport = read(path).match(/<meta\s+name="viewport"[^>]+>/)?.[0];
        expect(viewport).toContain("viewport-fit=cover");
        expect(viewport).not.toMatch(/user-scalable=no|maximum-scale=1/);
      }
    });
  });
test("distinguish iPad desktop browsing from macOS and preserve platform fallbacks", async () => {
  const { devicePlatform } =
    await import("../shared/language-home/device-platform");
  for (const [userAgent, platform, maxTouchPoints, expected] of [
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)", "MacIntel", 5, "ipad"],
    ["Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15)", "MacIntel", 0, "mac"],
    [
      "Mozilla/5.0 (iPhone; CPU iPhone OS like Mac OS X)",
      "iPhone",
      5,
      "iphone",
    ],
    ["Mozilla/5.0 (iPad; CPU OS like Mac OS X)", "iPad", 5, "ipad"],
    ["Android", "Linux", 5, "android"],
    ["Windows NT", "Win32", 10, "windows"],
    // Older phones can advertise Android compatibility, but cannot run
    // current Windows desktop or Android installation flows.
    ["Windows Phone 10.0; Android 6.0; Windows NT", "Win32", 5, "other"],
    ["Linux", "Linux", 0, "other"],
  ] as const)
    expect(devicePlatform({ userAgent, platform, maxTouchPoints })).toBe(
      expected,
    );
});

// Desktop mode on a tablet can strip “Android” from the user agent. Only
// a supported platform hint should override the ambiguous Linux desktop UA.
test("tablet desktop view can use a platform hint without guessing from screen size", async () => {
  const { devicePlatform } =
    await import("../shared/language-home/device-platform");
  const desktop = {
    userAgent: "Mozilla/5.0 (X11; Linux x86_64)",
    platform: "Linux x86_64",
    maxTouchPoints: 5,
  };
  expect(
    devicePlatform({ ...desktop, userAgentData: { platform: "Android" } }),
  ).toBe("android");
  expect(devicePlatform(desktop)).toBe("other");
});

// Links sent by a teacher may open inside a messenger instead of Safari or
// Chrome. Detect only explicit app markers so normal mobile browsing stays simple.
test("embedded browsers get an early handoff without misclassifying Safari, Chrome or Edge", async () => {
  const { insideMessageBrowser } =
    await import("../shared/language-home/device-platform");
  expect(
    insideMessageBrowser(
      "Mozilla/5.0 (Linux; Android 13; SM-G975F; wv) Version/4.0 Chrome/140",
    ),
  ).toBe(true);
  expect(
    insideMessageBrowser(
      "Mozilla/5.0 (iPhone) AppleWebKit/605.1 Instagram 375.0",
    ),
  ).toBe(true);
  expect(
    insideMessageBrowser(
      "Mozilla/5.0 (iPad) AppleWebKit/605.1 [FBAN/MessengerForiOS]",
    ),
  ).toBe(true);
  expect(
    insideMessageBrowser("Mozilla/5.0 (iPhone) Version/18 Mobile Safari/605.1"),
  ).toBe(false);
  expect(
    insideMessageBrowser(
      "Mozilla/5.0 (Linux; Android 13) Chrome/133.0 Mobile Safari/537.36",
    ),
  ).toBe(false);
  expect(insideMessageBrowser("Mozilla/5.0 (Windows NT 10.0) Edg/137.0")).toBe(
    false,
  );
});

// In installed Edge and Chrome on Windows the first offer arrived 190–231 ms
// before the React listener. Replay both orderings without launching an OS app.
test("the parser catches an early offer and hands it off exactly once", async () => {
  const { installBootstrap } =
    await import("../shared/language-home/install-bootstrap");
  const { createInstallController } =
    await import("../shared/language-home/install-controller");
  const browser = new EventTarget();
  runInNewContext(installBootstrap, { window: browser });
  let calls = 0;
  const event = Object.assign(
    new Event("beforeinstallprompt", { cancelable: true }),
    {
      prompt: async () => {
        calls++;
      },
      userChoice: Promise.resolve({ outcome: "dismissed" }),
    },
  );
  browser.dispatchEvent(event);
  expect(event.defaultPrevented).toBe(true);
  expect(calls).toBe(0);
  const controller = createInstallController();
  const stop = controller.watch(browser, () => false);
  expect(controller.getSnapshot()).toBe("ready");
  expect(await controller.request()).toBe("dismissed");
  expect(calls).toBe(1);
  stop();
  const second = createInstallController();
  const remove = second.watch(browser, () => false);
  expect(await second.request()).toBe("unavailable");
  remove();
  // A pre-hydration installation supersedes a pending prompt. No listener
  // from the bootstrap should remain after the live controller takes over.
  runInNewContext(installBootstrap, { window: browser });
  browser.dispatchEvent(event);
  browser.dispatchEvent(new Event("appinstalled"));
  const installed = createInstallController();
  const end = installed.watch(browser, () => false);
  expect(installed.getSnapshot()).toBe("installed");
  expect(await installed.request()).toBe("unavailable");
  end();
  const unused = Object.assign(
    new Event("beforeinstallprompt", { cancelable: true }),
    {
      prompt: async () => {},
      userChoice: Promise.resolve({ outcome: "dismissed" }),
    },
  );
  browser.dispatchEvent(unused);
  expect(unused.defaultPrevented).toBe(false);
});

// Model two install controls sharing one browser event. Both need immediate
// feedback, but only one may consume it, even when the first call is pending.
test("only a browser installation event confirms success, even for rapid double taps", async () => {
  const { createInstallController } =
    await import("../shared/language-home/install-controller");
  const controller = createInstallController();
  const browser = new EventTarget();
  const states: string[] = [];
  const detach = controller.watch(browser, () => false);
  const stop = controller.subscribe(() =>
    states.push(controller.getSnapshot()),
  );
  let count = 0;
  const prompt = Object.assign(
    new Event("beforeinstallprompt", { cancelable: true }),
    {
      prompt: async () => {
        count++;
      },
      userChoice: Promise.resolve({ outcome: "accepted" }),
    },
  );
  browser.dispatchEvent(prompt);
  expect(prompt.defaultPrevented).toBe(true);
  expect(count).toBe(0);
  const first = controller.request();
  expect(await controller.request()).toBe("unavailable");
  expect(await first).toBe("accepted");
  expect(count).toBe(1);
  expect(states).toEqual(["ready", "waiting", "accepted"]);
  browser.dispatchEvent(new Event("appinstalled"));
  expect(controller.getSnapshot()).toBe("installed");
  stop();
  detach();
});

// Stale, declined and unavailable prompts must leave a usable manual route.
// Completion can also arrive before userChoice resolves on a slow browser.
test("a stale prompt falls back safely, and late responses cannot undo installation", async () => {
  const { createInstallController } =
    await import("../shared/language-home/install-controller");
  const controller = createInstallController();
  const browser = new EventTarget();
  const detach = controller.watch(browser, () => false);
  const offer = (prompt: () => Promise<void>) =>
    browser.dispatchEvent(
      Object.assign(new Event("beforeinstallprompt"), {
        prompt,
        userChoice: Promise.resolve({ outcome: "dismissed" }),
      }),
    );
  offer(async () => {
    throw Error("already consumed");
  });
  expect(await controller.request()).toBe("unavailable");
  expect(controller.getSnapshot()).toBe("failed");
  offer(async () => {});
  expect(await controller.request()).toBe("dismissed");
  expect(controller.getSnapshot()).toBe("dismissed");
  offer(async () => {
    browser.dispatchEvent(new Event("appinstalled"));
  });
  await controller.request();
  expect(controller.getSnapshot()).toBe("installed");
  detach();
  const standalone = createInstallController();
  const unwatch = standalone.watch(browser, () => true);
  offer(async () => {});
  expect(standalone.getSnapshot()).toBe("installed");
  expect(await standalone.request()).toBe("unavailable");
  unwatch();
});

test("static launch pages and English support register for offline use", () => {
  expect(read("shared/language-web/page-chrome.js")).toContain(
    '.register("/sw.js"',
  );
  expect(
    read("Apps/English/English-Automaticity/apps/web/app/support/page.tsx"),
  ).toContain("<AppUpdateNotice");
});
test("cancelling the English folder picker cannot silently write the previous file", () => {
  const source = read(
    "Apps/English/English-Automaticity/apps/web/features/screens/settings-screen.tsx",
  );
  expect(
    source.slice(
      source.indexOf("async function selectFolderAndExport"),
      source.indexOf("async function importData"),
    ),
  ).toContain("AbortError");
});
