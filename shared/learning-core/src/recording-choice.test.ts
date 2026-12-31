import { expect, test } from "bun:test";
import { recordingStorageAllowed } from "./recording-choice";

test("the browser requires an explicit recording choice on each read", async () => {
  let choice: string | null = null;
  const host = { localStorage: { getItem: () => choice } };
  for (const raw of [null, "{", "{}", '{"privacy":{"storeAudio":"true"}}']) {
    choice = raw;
    expect(await recordingStorageAllowed(host)).toBe(false);
  }
  choice = '{"privacy":{"storeAudio":true}}';
  expect(await recordingStorageAllowed(host)).toBe(true);
  choice = '{"privacy":{"storeAudio":false}}';
  expect(await recordingStorageAllowed(host)).toBe(false);
  expect(
    await recordingStorageAllowed({
      get localStorage(): Storage {
        throw new DOMException("Storage blocked", "SecurityError");
      },
    }),
  ).toBe(false);
});

test("a stale browser choice cannot override desktop recording settings", async () => {
  let choice: unknown = true;
  const host = {
    localStorage: { getItem: () => '{"privacy":{"storeAudio":true}}' },
    learnerProfile: {
      async read() {
        if (choice === undefined) throw Error("Profile is unavailable");
        return { privacy: { storeAudio: choice } };
      },
    },
  };
  expect(await recordingStorageAllowed(host)).toBe(true);
  for (choice of [false, null, "true", undefined]) {
    expect(await recordingStorageAllowed(host)).toBe(false);
  }
});
