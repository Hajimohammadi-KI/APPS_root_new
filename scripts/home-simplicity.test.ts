import { test, expect } from "bun:test";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { homeStartupBootstrap } from "../shared/language-home/home-startup";
const component = (name: string) =>
  readFileSync(
    new URL("../shared/language-home/" + name + ".tsx", import.meta.url),
    "utf8",
  );

test("R04: startup resumes after cancellation or Back and leaves no unload handler", async () => {
  const browser = Object.assign(new EventTarget(), {
    location: { pathname: "/support" },
    languageHomeStartup: undefined as Window["languageHomeStartup"],
  });
  let wake: (() => void) | undefined;
  const context = {
    window: browser,
    setTimeout: (callback: () => void) => {
      wake = callback;
      return 1;
    },
    clearTimeout: () => {
      wake = undefined;
    },
  };
  runInNewContext(homeStartupBootstrap, context);
  expect(browser.languageHomeStartup).toBeUndefined();
  browser.location.pathname = "/";
  runInNewContext(homeStartupBootstrap, context);
  const gate = browser.languageHomeStartup;
  if (!gate) throw Error("Home startup guard missing");
  expect(gate.pending).toBeUndefined();
  const leave = () =>
    browser.dispatchEvent(new Event("beforeunload", { cancelable: true }));
  expect(leave()).toBe(true);
  const first = gate.pending;
  expect(first).toBeDefined();
  // An initial pageshow is not the return from a cached navigation.
  browser.dispatchEvent(new Event("pageshow"));
  expect(gate.pending).toBe(first);
  browser.dispatchEvent(new Event("pagehide"));
  expect(wake).toBeUndefined();
  browser.dispatchEvent(
    Object.assign(new Event("pageshow"), { persisted: true }),
  );
  await first;
  expect(gate.pending).toBeUndefined();
  leave();
  const cancelled = gate.pending;
  browser.dispatchEvent(new Event("focus"));
  await cancelled;
  expect(gate.pending).toBeUndefined();
  expect(wake).toBeUndefined();
  leave();
  const stopped = gate.pending;
  wake?.();
  await stopped;
  expect(gate.pending).toBeUndefined();
  gate.finish();
  expect(browser.languageHomeStartup).toBeUndefined();
  expect(leave()).toBe(true);
  expect(gate.pending).toBeUndefined();
  expect(wake).toBeUndefined();
});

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

test("R66: one first sentence, no duplicate start link, and no loss of routes or draft priority", () => {
  const root = resolve(import.meta.dir, "..");
  const app = resolve(root, "Apps/English/English-Automaticity");
  const rendered = Bun.spawnSync(
    [
      process.execPath,
      "-e",
      `
      import {createElement} from "react";
      import {renderToStaticMarkup} from "react-dom/server";
      import {mock} from "bun:test";
      // Resolve the workspace aliases directly against the shared source before sync.
      mock.module("@automaticity/learning-core/automaticity", () => require("./shared/learning-core/src/automaticity"));
      mock.module("@automaticity/learning-core/progress-sync", () => require("./shared/learning-core/src/progress-sync"));
      const {LearningHome} = await import("./shared/language-home/learning-home");
      const home = (language, source, responses = 0) => renderToStaticMarkup(createElement(LearningHome, {
        language, name: "", level: "A1", ready: true,
        nextStep: {level: "A1", unit: {title: "Be"}, href: "/practice?task=begin", source},
        daily: {responses, paused: false, percentage: 0, repairs: 0, dueReviews: 0, streak: 0, week: [], goal: 3}
      }));
      const week = (language, active, changes={}) => renderToStaticMarkup(createElement(LearningHome, {
        language, name: "", level: "A1", ready: true,
        daily: {responses: 0, paused: false, percentage: 0, repairs: 0, dueReviews: 0, streak: 0, hasHistory: true, goal: 3,
          week: Array.from({length:7},(_,i)=>({date:"2026-10-0"+(1+i),weekday:(i+4)%7,count:i<active ? 18 : 0})),...changes}
      }));
      process.stdout.write(JSON.stringify([home("en"), home("de"), home("en", "draft"), home("en", "path", 1),
        week("en",0), week("en",1),week("de",3),week("en",5),week("en",7),week("en",1,{paused:true}),week("en",1,{percentage:null}),week("en",0,{paused:true})]));
      `,
    ],
    {
      cwd: root,
      env: {
        ...process.env,
        NODE_PATH: [
          resolve(app, "apps/web/node_modules"),
          resolve(app, "node_modules"),
        ].join(process.platform === "win32" ? ";" : ":"),
      },
    },
  );
  expect(rendered.exitCode, rendered.stderr.toString()).toBe(0);
  const [
    english,
    german,
    draft,
    returning,
    comeback,
    one,
    three,
    five,
    seven,
    paused,
    missing,
    quietPause,
  ] = JSON.parse(rendered.stdout.toString()) as string[];
  // Old codes belong to a separate private store. Hand off to the matching
  // original app without adding a code, a draft, or any referral parameters.
  for (const [html, previous, settings] of [
    [english, "english-grammar-automaticity-pwa.vercel.app", "/settings"],
    [german, "deutschflow-grammar.vercel.app", "/einstellungen"],
  ] as const) {
    const links = Array.from(html.matchAll(/<a\b[^>]+>/g), (match) => match[0]);
    const source = links.filter((tag) => tag.includes(previous));
    expect(source).toHaveLength(2);
    for (const [i, path] of [
      "/#progress-sync",
      settings + "#backup",
    ].entries()) {
      expect(source[i]).toContain(`href="https://${previous}${path}"`);
      expect(source[i]).toContain('rel="noopener noreferrer"');
    }
    expect(html).toContain('id="recover-progress"');
    expect(html).toContain(`href="${settings}#import-backup"`);
  }
  for (const html of [english, german]) {
    expect(html.match(/href="\/practice\?task=begin"/g)).toHaveLength(1);
    expect(html).toContain('href="/coach"');
    expect(html).toContain("data-learning-path-primary");
    // On a first visit the calendar is optional. Its activity explanation
    // belongs inside that disclosure and must not compete with Start.
    const preview = html.match(
      /<details class="lh-week-preview"[^>]*>[\s\S]*?<\/details>/,
    )?.[0];
    expect(preview).toContain('id="lh-activity-note"');
  }
  // Saved activity and draft-only visits must never duplicate this note.
  for (const html of [
    english,
    german,
    draft,
    returning,
    one,
    three,
    quietPause,
  ])
    expect(html.match(/id="lh-activity-note"/g)).toHaveLength(1);
  // An empty week can also mean a returning learner took a break.
  expect(english).toContain("One sentence to start");
  expect(german).toContain("Ein Satz zum Einstieg");
  expect(german).toContain('href="/practice"');
  expect(draft).toContain("Resume this exercise");
  expect(draft).not.toContain("One sentence to start");
  expect(returning).toContain("Daily response goal");
  expect(comeback).toContain("Welcome back!");
  expect(comeback).not.toContain("One sentence to start");
  expect(comeback).toContain("Pick up where you left off");
  for (const [html, count, next] of [
    [one, 1, 3],
    [three, 3, 5],
    [five, 5, 7],
    [seven, 7, null],
  ] as const) {
    expect(html.match(/<time /g)).toHaveLength(7);
    expect(html.match(/data-practised="true"/g)).toHaveLength(count);
    expect(html).toContain('data-week-milestone="' + count + '"');
    expect(html).toContain('class="lh-day-count">18');
    expect(html.indexOf('class="lh-week"')).toBeLessThan(
      html.indexOf('class="lh-today"'),
    );
    if (next) expect(html).toContain('data-next-milestone="' + next + '"');
    else expect(html).not.toContain("data-next-milestone=");
  }
  expect(three).toContain("3 Übungstage");
  expect(seven).toContain("All 7 days");
  expect(paused).not.toContain("data-next-milestone");
  expect(quietPause).not.toContain("lh-week-caption");
  expect(quietPause).toContain('id="lh-week-title">Last 7 days');
  expect(quietPause).not.toContain("data-next-milestone");
  expect(missing).not.toContain("data-week-milestone");
  expect(draft).not.toContain("data-first-visit=");
});

test("R04: all six desktop navigation containers share link and content offsets", () => {
  // Both static lesson documents and React pages render the primary links.
  // A subset of selectors shifts their positions on route changes.
  const css = readFileSync(
    new URL("../shared/language-web/learner.css", import.meta.url),
    "utf8",
  );
  const compact = css.slice(css.indexOf("--study-nav-width: 240px;"));
  const rail = compact
    .split("--rail-width: var(--study-nav-width)")[0]!
    .split("}")
    .at(-1)!;
  for (const selector of [
    ".app-sidebar",
    ".german-app-sidebar",
    ".calm-practice-sidebar",
    ".standalone-learning-sidebar",
    "aside#sidebar",
    "nav#side",
  ])
    expect(rail).toContain(selector);
  expect(compact).toContain("--sidebar: var(--study-nav-width)");
  expect(compact).toContain("body:has(.standalone-learning-sidebar)");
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

test("R14: imports explain damaged and wrong-language files without echoing private input", async () => {
  const { backupImportError } =
    await import("../shared/language-home/backup-download");
  const invalid = new SyntaxError("Unexpected token in PRIVATE-ANSWER");
  for (const language of ["en", "de"] as const) {
    const message = backupImportError(invalid, language);
    expect(message).not.toContain("PRIVATE-ANSWER");
    expect(message).toContain("JSON");
    expect(
      backupImportError(
        new Error("Backup checksum mismatch; nothing was restored."),
        language,
      ),
    ).toContain(language === "de" ? "beschädigt" : "damaged");
    expect(
      backupImportError(
        new Error("This is not a compatible backup for this language."),
        language,
      ),
    ).toContain(language === "de" ? "Deutsch" : "English");
    expect(
      backupImportError(
        new Error(
          "Restore was interrupted. The recovery copy is saved; reopen this page to recover.",
        ),
        language,
      ),
    ).toContain(
      language === "de" ? "Wiederherstellungskopie" : "recovery copy",
    );
  }
});
