import { existsSync, mkdtempSync, realpathSync, renameSync } from "node:fs";
import { basename, join } from "node:path";

// Git builds may start from the complete repository. Match the CLI exclusions
// before Next enumerates public files, keeping the notices and ordinary ASR.
function experimentalFiles(web) {
  const core = join(web, "public", "learning-core");
  return [
    join(core, "local-pronunciation-worker.js"),
    join(core, "local-phoneme", "assets"),
  ].filter(existsSync);
}

// Move just these two entries outside the disposable web root. No deletion,
// no changes to the package mirror, and no directory for an already clean build.
export function isolateExperimentalSpeech(web) {
  const files = experimentalFiles(web);
  if (!files.length) return [];
  const staging = mkdtempSync(join(web, "..", ".private-speech-"));
  return files.map((source) => {
    const target = join(staging, basename(source));
    renameSync(source, target);
    return target;
  });
}

export function isHostedWebCheckout(root, env) {
  return (
    env.VERCEL === "1" &&
    (env.VERCEL_ENV === "preview" || env.VERCEL_ENV === "production") &&
    /^\/vercel\/(?:build|path\d+)\/Apps\/(?:English\/English|Deutsch\/Deutsch)-Automaticity\/apps\/web$/u.test(
      root,
    )
  );
}

// A developer can run vercel build locally. Only the provider's disposable
// checkout may be changed. Elsewhere require the already filtered upload.
export function prepareHostedSpeech(web, env = process.env) {
  if (!experimentalFiles(web).length) return;
  const root = realpathSync(web);
  if (isHostedWebCheckout(root, env)) {
    isolateExperimentalSpeech(root);
    return;
  }
  if (env.VERCEL === "1" && env.VERCEL_ENV !== "development")
    throw new Error("Use a filtered upload for hosted speech assets.");
}
