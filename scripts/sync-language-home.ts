import { resolve } from "node:path";
const root = resolve(import.meta.dir, "..");
const targets = [
  "Apps/English/English-Automaticity/apps/web",
  "Apps/Deutsch/Deutsch-Automaticity/apps/web/src",
];
const files = {
  // Bundle the same voluntary device check in both courses.
  "device-check-model.ts": "components/device-check-model.ts",
  "device-check.tsx": "components/device-check.tsx",
  "device-platform.ts": "components/device-platform.ts",
  // Keep the single-use browser prompt shared by Home, Settings and the shell.
  "install-bootstrap.ts": "components/install-bootstrap.ts",
  "install-controller.ts": "components/install-controller.ts",
  "use-device-install.ts": "components/use-device-install.ts",
  "placement.tsx": "components/placement.tsx",
  "placement.css": "components/placement.css",
  "progress-sync.tsx": "components/progress-sync.tsx",
  "progress-sync.css": "components/progress-sync.css",
  "sync-runtime.tsx": "components/sync-runtime.tsx",
  "device-guide.tsx": "components/device-guide.tsx",
  "device-guide.css": "components/device-guide.css",
  "backup-download.ts": "components/backup-download.ts",
  "coach-session.tsx": "components/coach-session.tsx",
  "coach-session.css": "components/coach-session.css",
  "coach-conversation.tsx": "components/coach-conversation.tsx",
  // Keep the blind retry, transfer prompts and recording summaries identical on both deployments.
  "coach-transfer.tsx": "components/coach-transfer.tsx",
  "coach-transfer-model.ts": "components/coach-transfer-model.ts",
  // Deliver identical personal test controls and accessible layouts to both languages.
  "personal-check.tsx": "components/personal-check.tsx",
  "personal-check.css": "components/personal-check.css",
  "adaptive-coach.tsx": "components/adaptive-coach.tsx",
  "coach-analysis.tsx": "components/coach-analysis.tsx",
  "coach-progress.tsx": "components/coach-progress.tsx",
  "adaptive-coach.css": "components/adaptive-coach.css",
  "coach-voice.tsx": "components/coach-voice.tsx",
  "coach-recorder.ts": "components/coach-recorder.ts",
  "coach-reference.tsx": "components/coach-reference.tsx",
  "coach-reference.css": "components/coach-reference.css",
  "daily-coach.tsx": "components/daily-coach.tsx",
  "sentence-practice.tsx": "components/sentence-practice.tsx",
  "daily-coach.css": "components/daily-coach.css",
  "coach-sections.tsx": "components/coach-sections.tsx",
  "coach-copy.ts": "components/coach-copy.ts",
  // Keep the pairing rules and consent workflow identical across both Studios.
  "human-speech-review.tsx": "app/studio/source/human-speech-review.tsx",
  "review-evidence.tsx": "app/studio/source/review-evidence.tsx",
  "review-cohort.tsx": "app/studio/source/review-cohort.tsx",
  "review-returns.tsx": "app/studio/source/review-returns.tsx",
  "discourse-review.tsx": "app/studio/source/discourse-review.tsx",
  "learning-home.css": "app/styles/pages/learning-home.css",
  "learning-support.tsx": "components/learning-support.tsx",
  "learning-home.tsx": "components/learning-home.tsx",
  "learning-navigation.tsx": "components/learning-navigation.tsx",
  "navigation-config.ts": "components/navigation-config.ts",
  "learning-chrome.css": "app/styles/pages/learning-chrome.css",
  "studio-calm.css": "app/studio/source/calm.css",
};
const check = Bun.argv.includes("--check");
// Limit installation work to the header, device guide and its browser helpers.
const installOnly = Bun.argv.includes("--install");
const installFiles = new Set([
  // The head script must be delivered together with its one-shot consumer.
  "install-bootstrap.ts",
  "install-controller.ts",
  "use-device-install.ts",
  "device-platform.ts",
  "device-guide.tsx",
  "device-guide.css",
  "learning-home.tsx",
  "learning-home.css",
]);

// shared/navigation-config.json is the one list of learner routes; the React
// navigation reads it through this generated module.
const navigation = await Bun.file(
  resolve(root, "shared/navigation-config.json"),
).text();
const generated = `// Generated from shared/navigation-config.json by scripts/sync-language-home.ts. Do not edit.\nexport const navigationConfig = ${navigation.trim()} as const;\n`;
const generatedPath = resolve(
  root,
  "shared/language-home/navigation-config.ts",
);
if (check) {
  if (
    !(await Bun.file(generatedPath).exists()) ||
    (await Bun.file(generatedPath).text()) !== generated
  )
    throw Error(
      "Home mirror differs: shared/language-home/navigation-config.ts",
    );
} else if (!installOnly) await Bun.write(generatedPath, generated);

for (const target of targets)
  for (const [source, destination] of Object.entries(files)) {
    // Keep write and verification scopes identical.
    if (installOnly && !installFiles.has(source)) continue;
    const bytes = await Bun.file(
      resolve(root, "shared/language-home", source),
    ).text();
    const path = resolve(root, target, destination);
    if (check) {
      if (
        !(await Bun.file(path).exists()) ||
        (await Bun.file(path).text()) !== bytes
      )
        throw Error(`Home mirror differs: ${target}/${destination}`);
    } else await Bun.write(path, bytes);
  }
console.log("Language home mirrors match.");
