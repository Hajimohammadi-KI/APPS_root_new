// Produktionsnachweis: gleicher Release-Marker allein beweist keine aktuelle Roadmap.
import assert from "node:assert/strict";
import { createHash, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const targets = [
  ["en", "https://english-automaticity-learn.vercel.app", "Apps/English/English-Automaticity/apps/web/public"],
  ["de", "https://deutsch-automaticity-learn.vercel.app", "Apps/Deutsch/Deutsch-Automaticity/apps/web/public"],
];
const hash = (bytes) => createHash("sha256").update(bytes).digest("hex");

export async function verifyProofTarget({ origin, language, release, expected, fetcher = fetch }) {
  for (const filename of ["web-release.json", "improvements.html"]) {
    const url = new URL("/" + filename, origin);
    url.searchParams.set("qa-proof", randomUUID());
    const response = await fetcher(url, {cache: "no-store", redirect: "error", headers: {"Cache-Control":"no-cache"}});
    assert.equal(response.status, 200, language + " " + filename + " unavailable");
    const bytes = Buffer.from(await response.arrayBuffer());
    if (filename === "web-release.json") {
      const marker = JSON.parse(bytes.toString("utf8"));
      assert.equal(marker.language, language);
      assert.equal(marker.release, release, language + " release drift");
    }
    assert.equal(hash(bytes), hash(expected[filename]), language + " stale " + filename);
  }
  return { language, release, proofSha256: hash(expected["improvements.html"]) };
}

async function main() {
  const roadmap = JSON.parse(await readFile("docs/language-apps-roadmap.json","utf8"));
  const entry = roadmap.changes.find(c => c.ref === roadmap.release);
  assert.equal(entry?.state, "published", "Finalize publication evidence before running the live gate");
  assert.ok(entry.verified?.en && entry.verified?.de || entry.proofs?.some(p => p.verified?.en && p.verified?.de), "Missing independent canonical verification");
  for (const [language,origin,folder] of targets) {
    const expected = Object.fromEntries(await Promise.all(["web-release.json","improvements.html"].map(async f => [f,await readFile(resolve(folder,f))])));
    console.log("PASS", JSON.stringify(await verifyProofTarget({origin,language,release:roadmap.release,expected})));
  }
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) await main();
