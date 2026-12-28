import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import test from "node:test";
import {
  deviceKey,
  observationIds,
  storeCheck,
  readCheck,
} from "../shared/language-home/device-check-model.ts";

const root = resolve(import.meta.dirname, "..");
const read = (file) => readFile(resolve(root, file), "utf8");

// The retired event catalog and observation worksheet described planned telemetry.
// Exercise what the pilot actually stores and publishes in both languages instead.
test("only explicit, anonymous, fixed device observations are retained locally", async () => {
  const panel = await read("shared/language-home/device-check.tsx");
  const storage = await read("shared/language-home/device-check-model.ts");
  assert.doesNotMatch(
    panel + storage,
    /fetch\s*\(|sendBeacon|XMLHttpRequest|navigator\.|syncCode|sessionId|accountId/,
  );
  assert.equal(panel.match(/storeCheck\(/g)?.length, 1);
  assert.match(panel, /onClick=\{save\}/);
  assert.match(panel, /onClick=\{forget\}/);
  assert.deepEqual(observationIds, [
    "launch",
    // Cold offline launch and signed upgrade carry no identifiers.
    "offlineLaunch",
    "upgrade",
    "start",
    "focus",
    // Never derive these independent results from the earlier focus choice.
    "keyboard",
    "reader",
    "zoom",
    "tomorrow",
    "send",
    "return",
    "offline",
    "conflict",
    "recovery",
  ]);
  for (const lang of ["en", "de"]) {
    const key = deviceKey(lang, "ipad");
    const rows = new Map();
    const local = {
      getItem: (k) => rows.get(k) ?? null,
      setItem: (k, v) => rows.set(k, v),
      removeItem: (k) => rows.delete(k),
    };
    assert.equal(readCheck(local, key), null);
    assert.equal(rows.size, 0);
    for (const field of [
      "name",
      "email",
      "id",
      "deviceId",
      "text",
      "answer",
      "recording",
      "audio",
      "transcript",
      "ip",
      "userAgent",
      "teacherId",
      "token",
      "syncCode",
    ]) {
      for (const obj of [
        { peer: "", answers: {}, [field]: "secret" },
        { peer: "", answers: { [field]: "observed" } },
      ]) {
        assert.throws(() => storeCheck(local, key, null, obj));
      }
    }
    assert.equal(rows.size, 0);
    storeCheck(local, key, null, { peer: "", answers: { focus: "problem" } });
    const result = readCheck(local, key);
    assert.deepEqual(Object.keys(result).sort(), [
      "answers",
      "peer",
      "savedAt",
    ]);
    assert.deepEqual(result.answers, { focus: "problem" });
  }
});

test("canonical map names every active release target and keeps human ownership honest", async () => {
  const manifest = JSON.parse(await read("scripts/release-targets.json"));
  const map = await read("docs/CANONICAL-APP-MAP.md");
  // The target manifest owns review dates. A past due date is not a new sign-off.
  assert.deepEqual(
    manifest.targets.map((t) => t.projectDir).sort(),
    [
      "Apps/English/English-Automaticity",
      "Apps/Deutsch/Deutsch-Automaticity",
      "Apps/Apps-For-Integeration/Einstellungen-APP",
      "Apps/Apps-For-Integeration/Reader-PDF-App",
    ].sort(),
  );
  for (const target of manifest.targets) {
    assert.ok(map.includes("`" + target.projectDir + "`"), target.projectDir);
    assert.equal(target.owner?.name, "Elahe Hajimohammadi");
    assert.equal(target.owner?.status, "assigned");
    for (const d of [target.owner.assignedOn, target.owner.reviewBy])
      assert.equal(new Date(d).toISOString().slice(0, 10), d);
    assert.ok(target.owner.assignedOn <= target.owner.reviewBy);
    if (target.deployment?.provider === "vercel")
      assert.ok(map.includes(target.deployment.projectName));
  }
  assert.doesNotMatch(
    manifest.targets.map((t) => t.name).join("\n"),
    /LingoBridge/,
  );
  assert.match(map, /Apps\/Starter-App/);
  const roadmap = JSON.parse(await read("docs/language-apps-roadmap.json"));
  const items = [
    ...roadmap.items,
    ...roadmap.work.batches.flatMap((b) => b.items),
  ];
  // A technical proof, a self-report or an owner assignment cannot close the human study.
  for (const id of ["W26", "W32", "R36"]) {
    const item = items.find((i) => i.id === id);
    assert.ok(item.review.gaps.length > 0, id);
    assert.ok(item.review.score < item.review.target, id);
    if (id.startsWith("W")) assert.equal(item.status, "doing", id);
  }
});
