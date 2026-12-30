import { describe, expect, test } from "bun:test";

import { conversationTopics } from "./conversation-data";
import {
  countWords,
  formatTime,
  issueSegments,
  isEvaluationResponse,
  readStudioEntry,
  recordingDownloadName,
  RecognitionSession,
  safeSameOriginPath,
  studioAudioToStore,
  unique,
} from "./studio-helpers";

const origin = "https://deutsch.example";

describe("studio helpers", () => {
  test("pause and resume do not turn one provisional word into two final words", () => {
    const session = new RecognitionSession();
    const firstRun = session.begin();
    session.accept(firstRun, {
      resultIndex: 0,
      results: [{ isFinal: false, 0: { transcript: "Hallo" } }],
    });
    expect(session.finalText).toBe("");
    const secondRun = session.begin();
    expect(
      session.accept(secondRun, {
        resultIndex: 0,
        results: [{ isFinal: true, 0: { transcript: "Hallo" } }],
      })?.finalText,
    ).toBe("Hallo");
    expect(
      session.accept(firstRun, {
        resultIndex: 0,
        results: [{ isFinal: true, 0: { transcript: "Hallo" } }],
      }),
    ).toBeNull();
  });

  test("two genuinely spoken identical final results remain two words", () => {
    const session = new RecognitionSession();
    const run = session.begin();
    expect(
      session.accept(run, {
        resultIndex: 0,
        results: [
          { isFinal: true, 0: { transcript: "Hallo" } },
          { isFinal: true, 0: { transcript: "Hallo" } },
        ],
      })?.finalText,
    ).toBe("Hallo Hallo");
    session.setManualText("Mein eigener Text");
    expect(
      session.accept(run, {
        resultIndex: 0,
        results: [{ isFinal: true, 0: { transcript: "Hallo" } }],
      }),
    ).toBeNull();
    expect(session.finalText).toBe("Mein eigener Text");
  });
  test("formats seconds and counts words with umlauts and digits", () => {
    expect(formatTime(0)).toBe("0:00");
    expect(formatTime(125)).toBe("2:05");
    expect(countWords(" Ich möchte 2 Brötchen, bitte ")).toBe(5);
    expect(unique(["B1", "B2", "B1"])).toEqual(["B1", "B2"]);
  });

  test("keeps return paths on the same origin", () => {
    expect(safeSameOriginPath("/heute?activity=2", "/", origin)).toBe(
      "/heute?activity=2",
    );
    expect(
      safeSameOriginPath("https://evil.example/heute", "/heute", origin),
    ).toBe("/heute");
    expect(safeSameOriginPath(null, "/heute", origin)).toBe("/heute");
    expect(
      safeSameOriginPath(origin + "//evil.example/x", "/heute", origin),
    ).toBe("/heute");
  });

  test("only a real LanguageTool payload counts as an evaluation", () => {
    expect(
      isEvaluationResponse({
        original: "a",
        corrected: "b",
        provider: "LanguageTool",
        checkedAt: "now",
        issues: [],
      }),
    ).toBe(true);
    expect(isEvaluationResponse({ original: "a" })).toBe(false);
  });

  test("daily deep link picks activity, level, topic and a safe return path", () => {
    const entry = readStudioEntry(
      "?from=daily&activity=3&level=A2&return=https://evil.example/x",
      origin,
    );
    expect(entry?.activity).toBe(3);
    expect(entry?.level).toBe("A2");
    expect(entry?.returnPath).toBe("/heute");
    expect(
      conversationTopics.find((topic) => topic.id === entry?.topicId)?.level,
    ).toBe("A2");
  });

  test("resource links open the selected catalog topic without daily credit", () => {
    for (const [index, topic] of conversationTopics.entries()) {
      const entry = readStudioEntry("?topic=" + index, origin);
      expect(entry?.topicId).toBe(topic.id);
      expect(entry?.activity).toBeNull();
    }
    for (const index of [
      "",
      "-1",
      "1.5",
      "1x",
      String(conversationTopics.length),
    ])
      expect(readStudioEntry("?topic=" + index, origin)).toBeNull();
  });

  test("a level-only daily link selects a real level without claiming an activity", () => {
    const entry = readStudioEntry("?from=daily&level=B1", origin);
    expect(entry?.level).toBe("B1");
    expect(entry?.activity).toBeNull();
    expect(readStudioEntry("?from=daily&level=X", origin)).toBeNull();
    expect(
      readStudioEntry("?from=daily&activity=7&level=B1", origin),
    ).toBeNull();
  });

  test("malformed or unsupported studio activity links and plain visits open normally", () => {
    expect(readStudioEntry("?from=daily&activity=abc", origin)).toBeNull();
    expect(readStudioEntry("?from=daily&activity=7", origin)).toBeNull();
    expect(readStudioEntry("", origin)).toBeNull();
  });

  test("the recording is kept only with explicit audio consent", () => {
    const audio = new Blob(["Stimme"], { type: "audio/webm" });
    expect(studioAudioToStore(audio, false, "a1")).toEqual({ audio: null });
    expect(studioAudioToStore(new Blob([]), true, "a1")).toEqual({
      audio: null,
    });
    expect(studioAudioToStore(audio, true, "a1")).toEqual({
      audio,
      audioReferenceId: "a1",
    });
  });
  test("the review download name reflects the recorded audio container", () => {
    expect(recordingDownloadName("audio/webm;codecs=opus")).toBe(
      "meine-ausspracheaufnahme.webm",
    );
    expect(recordingDownloadName("audio/ogg")).toBe(
      "meine-ausspracheaufnahme.ogg",
    );
    expect(recordingDownloadName("audio/mp4")).toBe(
      "meine-ausspracheaufnahme.m4a",
    );
    expect(recordingDownloadName("audio/wav")).toBe(
      "meine-ausspracheaufnahme.wav",
    );
    expect(recordingDownloadName("application/unknown")).toBe(
      "meine-ausspracheaufnahme.audio",
    );
  });
  test("flagged words are located exactly, without overlapping highlights", () => {
    const issue = (offset: number, length: number) => ({
      message: "m",
      offset,
      length,
      replacements: [],
      ruleId: "R",
      category: "Grammar",
    });
    const text = "I is very happy.";
    expect(
      issueSegments(text, [issue(2, 2), issue(2, 7), issue(10, 5)]),
    ).toEqual([
      { text: "I ", issue: null },
      { text: "is", issue: 0 },
      { text: " very ", issue: null },
      { text: "happy", issue: 2 },
      { text: ".", issue: null },
    ]);
    expect(issueSegments(text, [issue(0, 0), issue(40, 2)])).toEqual([
      { text, issue: null },
    ]);
    expect(issueSegments("", [])).toEqual([]);
  });
});
