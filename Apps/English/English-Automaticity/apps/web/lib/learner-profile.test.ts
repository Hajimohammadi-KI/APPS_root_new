import { describe, expect, test } from "bun:test";
import {
  createLearnerProfile,
  writeOnlineFeedbackChoice,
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
