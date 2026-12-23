import { describe, expect, test } from "bun:test";
import { readFileSync } from "node:fs";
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
          import {DeviceGuide} from "./shared/language-home/device-guide";
          const render = (props) => renderToStaticMarkup(createElement(DeviceGuide, {language:"${lang}", ...props}));
          console.log(JSON.stringify([render({surface:"home", support:"fa"}),render({}), render({onOpenBackup:()=>{}})]));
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
      const [home, support, dialog] = JSON.parse(
        result.stdout.toString(),
      ) as string[];
      const url =
        lang === "en"
          ? "https://english-grammar-automaticity-pwa.vercel.app/"
          : "https://deutschflow-grammar.vercel.app/";
      for (const html of [home, support]) {
        // The shell mounts its hidden install dialog before the visible page.
        expect((dialog + html).match(/id="install"/g)).toHaveLength(1);
        expect(html).toContain('id="install"');
        expect(html).toContain(">" + url + "<");
        expect(html).toContain("data-copy-address");
        expect(html).toContain('href="/improvements.html#install"');
        expect(html).toContain('lang="fa"');
      }
      expect(home).toContain("کپی");
      expect(home).toContain("نصب روی این دستگاه");
      // The public roadmap must remain discoverable with the accordion closed.
      expect(home.split("</details>").at(-1)).toContain(
        'href="/improvements.html"',
      );
    });
    test("a standalone launcher can open Daily Coach with a real icon", () => {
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
    ["Linux", "Linux", 0, "other"],
  ] as const)
    expect(devicePlatform({ userAgent, platform, maxTouchPoints })).toBe(
      expected,
    );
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
