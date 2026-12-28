import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import english from "../Apps/English/English-Automaticity/apps/web/next.config.mjs";
import german from "../Apps/Deutsch/Deutsch-Automaticity/apps/web/next.config";
// Exercise the exact closed-answer contract against both shipped catalogs.
import {
  activePracticeTasks,
  type CurriculumPack,
} from "../shared/learning-core/src/automaticity/curriculum";
import { checkClosedAnswer } from "../shared/learning-core/src/automaticity/closed-answer";
import { normalizeText } from "../shared/learning-core/src/text";

// Check the same upload rules as the roadmap guard. The separate offline
// evaluation machine keeps the pinned engine and both original notices.
const dev = createRequire(
  resolve("Apps/Deutsch/Deutsch-Automaticity/package.json"),
);
const ignored = dev("ignore")().add(readFileSync(".vercelignore", "utf8"));

// These mechanical changes are negative controls for exact-answer tasks.
// They do not measure free-writing quality or decide if a paraphrase is valid.
function alteredForms(text: string, language: "en" | "de") {
  const number = text.replace(/\d/u, (digit) =>
    String((Number(digit) + 1) % 10),
  );
  if (language === "en")
    return [
      number,
      text.replace(
        /\b(is|are|has|have|had|can|will|could|do|does|did|was|were|should|would|may|might|must|am)\b(?!\s+not\b)/iu,
        "$1 not",
      ),
      text.replace(/\b(not|never)\s+/iu, ""),
      text.replace(
        /\b(before|after|always|usually|sometimes|never)\b/iu,
        (word) =>
          ({ before: "after", after: "before", never: "always" })[
            word.toLowerCase()
          ] ?? "never",
      ),
    ];
  return [
    number,
    text.replace(
      /\b(ist|sind|war|waren|bleibt|darf|kann|soll|wird|hat|haben|konnte|muss|wurde|hätte|würde|hatte)\b(?!\s+nicht\b)/iu,
      "$1 nicht",
    ),
    text.replace(/\b(nicht|nie)\s+/iu, ""),
    text.replace(
      /\b(vor|nach|immer|niemals|manchmal|nie)\b/iu,
      (word) =>
        ({ vor: "nach", nach: "vor", nie: "immer" })[word.toLowerCase()] ??
        "nie",
    ),
  ];
}

// The provider's build root is the repository, not just apps/web. Keep
// personal workspace tools and unrelated local exports outside both bundles.
test("the student upload leaves editor skills and local launchers behind", () => {
  for (const file of [
    ".agents/skills/design/SKILL.md",
    ".claude/skills/design/SKILL.md",
    "Roadmap-Deutsch-2027.pdf",
    "design-qa.md",
    "AGENTS.md",
    "skills-lock.json",
    "OPEN-APPS-ROOT-IN-VSCODE.bat",
    "APPS_root_new.code-workspace",
    "START-LANGUAGE-STAFF-ADMIN.cmd",
    "Apps/English/English-Automaticity/distribution/windows/installer.ps1",
    "Apps/Deutsch/Deutsch-Automaticity/docs/internal.md",
  ])
    expect(ignored.ignores(file), file).toBe(true);
  // Protect files needed by clean builds, offline lessons and app installation.
  for (const file of [
    "docs/language-apps-roadmap.json",
    "scripts/language-apps-roadmap.mjs",
    "scripts/build-local-transcription.mjs",
    "scripts/build-german-transcription.mjs",
    // Both transcription build scripts import this shared packaging guard.
    "scripts/hosted-speech-assets.mjs",
    "Apps/English/English-Automaticity/apps/web/public/screenshots/dashboard-wide.png",
    "Apps/Deutsch/Deutsch-Automaticity/apps/web/public/legacy/service-worker.js",
    "Apps/Deutsch/Deutsch-Automaticity/apps/web/src/app/page.tsx",
  ])
    expect(ignored.ignores(file), file).toBe(false);
});

// A teacher sharing a progress link may switch languages by changing just
// the origin. Mirror the existing grammar and settings aliases, and keep
// the actual, localized progress document as the offline destination.
for (const [language, root, config, alias, destination] of [
  [
    "en",
    "Apps/English/English-Automaticity",
    english,
    "/fortschritt",
    "/progress",
  ],
  [
    "de",
    "Apps/Deutsch/Deutsch-Automaticity",
    german,
    "/progress",
    "/fortschritt",
  ],
] as const) {
  // Both install manifests offer this exact 512 px icon. A Git LFS pointer
  // can return HTTP 200 yet still leave an installed app without its artwork.
  test(
    language + " ships a real 512px maskable PNG in a fresh checkout",
    () => {
      const path = root + "/apps/web/public/icons/book-maskable.png";
      expect(ignored.ignores(path)).toBe(false);
      const file = readFileSync(path);
      expect(file.subarray(0, 8).toString("hex")).toBe("89504e470d0a1a0a");
      expect(file.toString("ascii", 12, 16)).toBe("IHDR");
      expect(file.readUInt32BE(16)).toBe(512);
      expect(file.readUInt32BE(20)).toBe(512);
    },
  );

  test(
    language +
      " student release omits the experimental phoneme engine and still installs",
    () => {
      // Test the app assets AND the package mirror. A failed optional
      // download must not prevent the core practice service worker installing.
      for (const prefix of [
        "apps/web/public/learning-core",
        "packages/learning-core/browser",
      ]) {
        for (const file of [
          "local-pronunciation-worker.js",
          "local-phoneme/assets/hama.wasm",
          "local-phoneme/assets/asr_waveform.hama",
          "local-phoneme/assets/g2p_vocab.json",
        ]) {
          expect(ignored.ignores(root + "/" + prefix + "/" + file), file).toBe(
            true,
          );
        }
        for (const file of [
          "practice.js",
          "text.js",
          "local-phoneme/NOTICE.txt",
        ])
          expect(ignored.ignores(root + "/" + prefix + "/" + file), file).toBe(
            false,
          );
      }
      expect(
        ignored.ignores(
          root + "/packages/learning-core/src/vendor/hama-js/engine.js",
        ),
      ).toBe(true);
      expect(
        readFileSync(root + "/apps/web/public/sw.js", "utf8"),
      ).not.toContain('"/learning-core/local-pronunciation-worker.js"');
    },
  );
  // Avoid accidentally shipping local evaluation weights, signing
  // material, environment overrides or teacher login files.
  test(language + " local-only artifacts do not accompany web uploads", () => {
    // Both build commands pin the model and regenerate this worker. A local
    // copy could come from a different machine or a stale package tree.
    expect(
      ignored.ignores(root + "/apps/web/public/local-transcription/worker.js"),
    ).toBe(true);
    expect(
      ignored.ignores(
        root +
          "/apps/web/public/local-transcription/wasm/ort-wasm-simd-threaded.asyncify.wasm",
      ),
    ).toBe(false);
    for (const file of [
      ".env.local",
      "teacher.local",
      "signing.pfx",
      "model.gguf",
      "backup.sqlite",
      // Local incremental compiler state changes between check and build.
      // Both student packages must compile against their own source tree.
      "tsconfig.tsbuildinfo",
      "cache-extra/tsconfig.app.tsbuildinfo",
    ]) {
      expect(ignored.ignores(root + "/apps/web/" + file), file).toBe(true);
    }
  });

  test(
    language +
      " student progress links use the local course, even after a language switch",
    async () => {
      const redirects = await config.redirects!();
      expect(redirects.find((rule) => rule.source === alias)?.destination).toBe(
        destination,
      );
      expect(redirects.some((rule) => rule.source === destination)).toBe(false);
      const worker = readFileSync(root + "/apps/web/public/sw.js", "utf8");
      expect(worker).toContain(JSON.stringify(destination));
    },
  );

  // Keep authored alternatives and harmless keyboard variations. Do not
  // give points for a changed number, time expression or negation.
  test(
    language +
      " distinguishes keyboard variants from changed content across all levels",
    () => {
      const pack: CurriculumPack = JSON.parse(
        readFileSync(
          root +
            "/apps/web/public/learning-core/curriculum-" +
            language +
            ".json",
          "utf8",
        ),
      );
      const covered = new Set<string>();
      for (const unit of pack.units)
        for (const task of activePracticeTasks(unit)) {
          if (task.answerPolicy !== "closed") continue;
          const terminalFullStop = task.normalisation.terminalFullStop;
          const evaluate = (value: string) =>
            checkClosedAnswer({ ...task, terminalFullStop }, value, language)
              .verdict;
          const canonical = (s: string) =>
            normalizeText(s, { allowOptionalFinalPeriod: terminalFullStop });
          const keys = new Set(task.acceptedAnswers.map(canonical));
          for (const text of task.acceptedAnswers) {
            const keyboard = text
              .normalize("NFD")
              .replace(/\s+/gu, "\u00a0")
              .replace(/'/gu, "’");
            expect(evaluate(" " + keyboard + " "), task.id).toBe("pass");
            for (const candidate of alteredForms(text, language)) {
              if (keys.has(canonical(candidate))) continue;
              covered.add(unit.level);
              expect(evaluate(candidate), task.id).not.toBe("pass");
            }
          }
        }
      expect([...covered].sort()).toEqual(["A1", "A2", "B1", "B2", "C1", "C2"]);
    },
  );

  // Release checks must be runnable without opening an API listener to
  // students' networks. Also preserve the existing hosted server default.
  test(
    language + " release preflight can bind the API exclusively to loopback",
    () => {
      const boot = readFileSync(root + "/apps/api/src/main.ts", "utf8");
      expect(boot).toMatch(
        /const host\s*=\s*process\.env\.API_LOOPBACK_ONLY\s*===\s*["']1["']\s*\?\s*["']127\.0\.0\.1["']\s*:\s*["']0\.0\.0\.0["']/u,
      );
      expect(boot).toContain("app.listen(port, host)");
    },
  );
}
