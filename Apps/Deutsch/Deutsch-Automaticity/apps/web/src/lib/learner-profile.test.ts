import { describe, expect, test } from "bun:test";
import {
  createLearnerProfile,
  writeOnlineFeedbackChoice,
  writeRecordingChoice,
  recordingStorageAllowed,
  normalizeLearnerProfile,
  reconcileOnlineFeedbackChoice,
} from "./learner-profile";

describe("online text feedback preference", () => {
  test("hydration preserves current refusals and a later explicit enable can be reconciled", () => {
    expect(reconcileOnlineFeedbackChoice(false, true)).toBe(false);
    expect(reconcileOnlineFeedbackChoice(true, false)).toBe(false);
    const enabled = normalizeLearnerProfile({
      privacy: { allowOnlineAI: true },
    });
    expect(
      reconcileOnlineFeedbackChoice(true, enabled.privacy.allowOnlineAI),
    ).toBe(true);
  });
  test("new and incomplete profiles use the enabled default without enabling audio storage", () => {
    expect(createLearnerProfile().privacy.allowOnlineAI).toBe(true);
    expect(normalizeLearnerProfile({ privacy: {} }).privacy.allowOnlineAI).toBe(
      true,
    );
    expect(createLearnerProfile().privacy.storeAudio).toBe(false);
  });

  test("a saved refusal and a legacy app refusal survive profile migration", () => {
    expect(
      normalizeLearnerProfile({ privacy: { allowOnlineAI: false } }).privacy
        .allowOnlineAI,
    ).toBe(false);
    expect(
      normalizeLearnerProfile({ privacy: {} }, false).privacy.allowOnlineAI,
    ).toBe(false);
    expect(normalizeLearnerProfile(null, false).privacy.allowOnlineAI).toBe(
      false,
    );
    expect(
      normalizeLearnerProfile({ privacy: { allowOnlineAI: true } }, false)
        .privacy.allowOnlineAI,
    ).toBe(true);
  });
});

describe("explicit online choice survives immediate reload", () => {
  test("an enable writes portable privacy synchronously and preserves all other fields", () => {
    let raw = JSON.stringify({
      schemaVersion: 1,
      profileId: "keep-id",
      displayName: "Keep me",
      extra: { privateNote: "keep" },
      privacy: {
        allowOnlineAI: false,
        storeAudio: false,
        extraPrivacy: "keep",
      },
      languages: {
        english: { custom: "keep-en" },
        german: { custom: "keep-de" },
      },
    });
    const before = JSON.parse(raw);
    const storage = {
      getItem: () => raw,
      setItem: (_key: string, value: string) => {
        raw = value;
      },
    };
    expect(writeOnlineFeedbackChoice(true, storage)).toBe(true);
    const immediatelyReloaded = JSON.parse(raw);
    expect(immediatelyReloaded).toEqual({
      ...before,
      privacy: { ...before.privacy, allowOnlineAI: true },
    });
    expect(
      reconcileOnlineFeedbackChoice(
        true,
        normalizeLearnerProfile(immediatelyReloaded).privacy.allowOnlineAI,
      ),
    ).toBe(true);
    expect(writeOnlineFeedbackChoice(false, storage)).toBe(true);
    expect(normalizeLearnerProfile(JSON.parse(raw)).privacy.allowOnlineAI).toBe(
      false,
    );
  });

  test("corrupt portable records are never overwritten by the toggle", () => {
    for (const raw of ["{broken", "[]", '{"privacy":[]}']) {
      let writes = 0;
      expect(
        writeOnlineFeedbackChoice(true, {
          getItem: () => raw,
          setItem: () => {
            writes++;
          },
        }),
      ).toBe(false);
      expect(writes).toBe(0);
    }
  });

  test("storage failure is reported and an existing refusal stays untouched", () => {
    const raw = '{"privacy":{"allowOnlineAI":false}}';
    expect(
      writeOnlineFeedbackChoice(true, {
        getItem: () => raw,
        setItem: () => {
          throw new Error("quota");
        },
      }),
    ).toBe(false);
    expect(JSON.parse(raw).privacy.allowOnlineAI).toBe(false);
  });
});

describe("the recording preference is independent of online checking", () => {
  test("a change is immediate and preserves existing learning and privacy data", () => {
    const original = {
      displayName: "Learner",
      languages: { english: { custom: 1 }, german: { custom: 2 } },
      privacy: { allowOnlineAI: false, storeAudio: false, other: "keep" },
    };
    let raw = JSON.stringify(original);
    const storage = {
      getItem: () => raw,
      setItem: (_key: string, value: string) => {
        raw = value;
      },
    };
    for (const enabled of [true, false]) {
      expect(writeRecordingChoice(enabled, storage)).toBe(true);
      expect(JSON.parse(raw)).toEqual({
        ...original,
        privacy: { ...original.privacy, storeAudio: enabled },
      });
    }
  });
  test("missing data cannot opt into text uploads and damaged data stays intact", () => {
    let raw: string | null = null;
    const storage = {
      getItem: () => raw,
      setItem: (_key: string, value: string) => {
        raw = value;
      },
    };
    expect(writeRecordingChoice(true, storage)).toBe(true);
    expect(JSON.parse(raw ?? "{}").privacy).toMatchObject({
      storeAudio: true,
      allowOnlineAI: false,
    });
    for (const damaged of ["{broken", "[]", '{"privacy":[]}']) {
      raw = damaged;
      expect(writeRecordingChoice(false, storage)).toBe(false);
      expect(raw).toBe(damaged);
    }
    expect(
      writeRecordingChoice(true, {
        ...storage,
        getItem: () => null,
        setItem: () => {
          throw new Error("storage full");
        },
      }),
    ).toBe(false);
  });
});

test("an earlier recording opt-in cannot overrule a later refusal during assessment", async () => {
  const enabled = {
    getItem: () => JSON.stringify({ privacy: { storeAudio: true } }),
  };
  expect(await recordingStorageAllowed(true, enabled)).toBe(true);
  expect(await recordingStorageAllowed(false, enabled)).toBe(false);
  for (const raw of [
    null,
    "{broken",
    "{}",
    '{"privacy":{"storeAudio":false}}',
    '{"privacy":{"storeAudio":"true"}}',
  ]) {
    expect(await recordingStorageAllowed(true, { getItem: () => raw })).toBe(
      false,
    );
  }
  expect(
    await recordingStorageAllowed(true, {
      getItem: () => {
        throw new Error("storage disabled");
      },
    }),
  ).toBe(false);
});

test("a desktop save rechecks the shared profile after the recording began", async () => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, "window");
  let consent: unknown = true;
  let unreadable = false;
  const learnerProfile = {
    read: async () => {
      if (unreadable) throw new Error("Profile is locked");
      return { privacy: { storeAudio: consent } };
    },
  };
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { learnerProfile },
  });
  try {
    expect(await recordingStorageAllowed(true)).toBe(true);
    expect(await recordingStorageAllowed(false)).toBe(false);
    consent = false;
    expect(await recordingStorageAllowed(true)).toBe(false);
    consent = "true";
    expect(await recordingStorageAllowed(true)).toBe(false);
    unreadable = true;
    expect(await recordingStorageAllowed(true)).toBe(false);
  } finally {
    if (descriptor) Object.defineProperty(globalThis, "window", descriptor);
    else Reflect.deleteProperty(globalThis, "window");
  }
});
