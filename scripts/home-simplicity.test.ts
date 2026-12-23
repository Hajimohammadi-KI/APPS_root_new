import { test, expect } from "bun:test";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
const component = (name: string) =>
  readFileSync(
    new URL("../shared/language-home/" + name + ".tsx", import.meta.url),
    "utf8",
  );

test("R04: show one next step, demote the alternate route, and leave optional instructions closed", () => {
  const home = component("learning-home");
  const hero = home.slice(
    home.indexOf('<section className="lh-hero"'),
    home.indexOf("<QuickPlacement"),
  );
  expect(hero.match(/className="lh-primary"/g)).toHaveLength(1);
  expect(hero).toContain("lh-coach-link");
  expect(home).toMatch(/<details\s+className="lh-first-steps"/);
  expect(home.indexOf("<ProgressSync")).toBeGreaterThan(
    home.indexOf('className="lh-metrics"'),
  );
  expect(home).toContain("data-home-tools");
  expect(home).toContain('href="#progress-sync"');
});

test("R14: separate the original device, joining device and confirmation from offline backups and reports", () => {
  const sync = component("progress-sync");
  expect(sync.indexOf('data-sync-step="source"')).toBeGreaterThan(0);
  expect(sync.indexOf('data-sync-step="source"')).toBeLessThan(
    sync.indexOf("data-sync-create"),
  );
  expect(sync.indexOf('data-sync-step="join"')).toBeLessThan(
    sync.indexOf("data-sync-input"),
  );
  expect(sync).toContain('data-sync-step="verify"');
  expect(sync).toContain('href="/#device-report"');
  expect(sync).toContain('"/settings#backup"');
  expect(sync).toContain('"/einstellungen#backup"');
  expect(sync).toContain('addEventListener("hashchange"');
  expect(sync).toContain('removeEventListener("hashchange"');
  expect(sync).toContain("data-sync-guard");
});

for (const [lang, web] of [
  ["en", "Apps/English/English-Automaticity/apps/web"],
  ["de", "Apps/Deutsch/Deutsch-Automaticity/apps/web"],
] as const) {
  test(
    lang +
      " R04: never present a temporary observation form that loses focus on hydration",
    () => {
      // Server markup must preserve installation help, while the platform-specific form waits for detection.
      const root = resolve(import.meta.dir, "..");
      const result = Bun.spawnSync(
        [
          process.execPath,
          "-e",
          `
 import {createElement} from "react";
 import {renderToStaticMarkup} from "react-dom/server";
 import {DeviceGuide} from "./shared/language-home/device-guide";
 process.stdout.write(renderToStaticMarkup(createElement(DeviceGuide,{language:"${lang}",surface:"home"})));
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
      expect(result.exitCode, result.stderr.toString()).toBe(0);
      const html = result.stdout.toString();
      expect(html).toContain('id="install"');
      expect(html.includes("data-device-check")).toBe(false);
    },
  );
}
