import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { UpdateNotes } from "./app-update-notice";
import {
  createUpdateSession,
  parseUpdateRelease,
  shouldOfferUpdate,
} from "./app-update-state";

function store() {
  const values = new Map<string, string>([
    ["learner-draft", "Keep this draft"],
  ]);
  return {
    values,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
  };
}

test("Later survives remount and reload in the same tab, but a newer web release can be offered", () => {
  const storage = store();
  const firstMount = createUpdateSession(() => storage);
  expect(firstMount.isDeferred("2026.11.11.1")).toBe(false);
  firstMount.defer("2026.11.11.1");
  const reloaded = createUpdateSession(() => storage);
  expect(reloaded.isDeferred("2026.11.11.1")).toBe(true);
  expect(reloaded.isDeferred("2026.11.11.2")).toBe(false);
  expect(storage.values.get("learner-draft")).toBe("Keep this draft");
  expect(storage.values.size).toBe(2);
});

test("a separate browser session and unavailable storage do not break updates", () => {
  const storage = store();
  const session = createUpdateSession(() => storage);
  session.defer("2026.11.11.1");
  expect(createUpdateSession(() => store()).isDeferred("2026.11.11.1")).toBe(
    false,
  );
  const denied = createUpdateSession(() => {
    throw new Error("storage denied");
  });
  expect(denied.isDeferred("2026.11.11.1")).toBe(false);
  denied.defer("2026.11.11.1");
  expect(denied.isDeferred("2026.11.11.1")).toBe(true);
  expect(denied.isDeferred("2026.11.11.2")).toBe(false);
});

test("a waiting first-install worker is not an app update, and Later never activates a worker", () => {
  const session = createUpdateSession(() => store());
  const release = parseUpdateRelease({
    version: "27.4.15",
    webRelease: "2026.11.11.1",
    changes: ["Clearer practice"],
  });
  expect(shouldOfferUpdate(release, false, true, session)).toBe(false);
  expect(shouldOfferUpdate(release, true, false, session)).toBe(false);
  expect(shouldOfferUpdate(null, true, true, session)).toBe(false);
  expect(shouldOfferUpdate(release, true, true, session)).toBe(true);
  session.defer("2026.11.11.1");
  expect(shouldOfferUpdate(release, true, true, session)).toBe(false);
});

test("notice identity and visible version use webRelease rather than the package version", () => {
  const parsed = parseUpdateRelease({
    version: "27.4.15",
    webRelease: "2026.11.11.1",
    changes: ["Clearer practice"],
  });
  expect(parsed).toEqual({
    webRelease: "2026.11.11.1",
    changes: ["Clearer practice"],
  });
  for (const invalid of [
    null,
    {},
    { version: "27.4.15", changes: [] },
    { webRelease: "", changes: [] },
    { webRelease: "2026.11.11.1", changes: [7] },
  ]) {
    expect(parseUpdateRelease(invalid)).toBeNull();
  }
  const component = readFileSync(
    new URL("./app-update-notice.tsx", import.meta.url),
    "utf8",
  );
  expect(component).toContain("release.webRelease");
  expect(component).not.toContain("Version {release.version}");
});

test("release details start collapsed but remain available to learners", () => {
  const html = renderToStaticMarkup(
    createElement(UpdateNotes, { changes: ["Technical change"] }),
  );
  expect(html).toContain("<details");
  expect(html).not.toContain("<details open");
  expect(html).toContain("What’s new");
  expect(html).toContain("Technical change");
});
