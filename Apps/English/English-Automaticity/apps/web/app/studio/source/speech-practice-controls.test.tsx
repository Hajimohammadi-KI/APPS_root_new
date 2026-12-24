import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { SpeechPracticePanel } from "./speech-practice-panel";

test("optional read-aloud tools start collapsed without removing their controls", () => {
  const html = renderToStaticMarkup(
    <SpeechPracticePanel
      transcript="My own words"
      evidence={null}
      waveform={null}
      language="en"
      level="B1"
      voiceLocale="en-US"
    />,
  );
  expect(html).toStartWith('<details class="speech-practice-disclosure"');
  expect(html).not.toMatch(/^<details[^>]*\sopen(?:[=\s>])/);
  expect(html).toContain("Read aloud practice");
  expect(html).toContain("Target sentence (optional)");
});

test("pronunciation practice offers focused slow reference and original playback controls", () => {
  const html = renderToStaticMarkup(
    <SpeechPracticePanel
      transcript=""
      evidence={null}
      waveform={null}
      language="en"
      level="C2"
      voiceLocale="en-US"
      audioUrl="blob:test-recording"
    />,
  );
  expect(html).toContain("Focus word or phrase");
  expect(html).toContain("Hear focus slowly");
  expect(html).toContain("Original recording speed");
  expect(html).toContain("does not give a pronunciation grade");
});

test("a quiet region can be replayed without claiming it is a pronunciation error", () => {
  const html = renderToStaticMarkup(
    <SpeechPracticePanel
      transcript=""
      evidence={null}
      waveform={{
        durationSeconds: 2,
        activeSeconds: 1.6,
        quietIntervals: 1,
        quietSpans: [{ startSeconds: 0.6, endSeconds: 1 }],
        clipped: false,
        fluencyScore: null,
      }}
      language="en"
      level="B1"
      voiceLocale="en-US"
      audioUrl="blob:test-recording"
    />,
  );
  expect(html).toContain("Listen near 0.6 seconds");
  expect(html).toContain("may be quiet speech");
  expect(html).toContain("not a pronunciation diagnosis");
});

test("each reviewed contrast can be heard separately and slowly", () => {
  const html = renderToStaticMarkup(
    <SpeechPracticePanel
      transcript="I think."
      evidence={null}
      waveform={null}
      language="en"
      level="A1"
      voiceLocale="en-US"
    />,
  );
  expect(html).toContain('aria-label="Hear think slowly (device voice)"');
  expect(html).toContain('aria-label="Hear sink slowly (device voice)"');
  expect(html).toContain("no pronunciation error has been diagnosed");
});

test("W32 optional feedback uses the learner's own guided text only", () => {
  function render(
    transcript: string,
    level: string,
    mode: "guided" | "challenge" | "pronunciation" = "guided",
    busy = false,
    textReady = true,
  ) {
    return renderToStaticMarkup(
      <SpeechPracticePanel
        textReady={textReady}
        transcript={transcript}
        language="en"
        level={level}
        evidence={null}
        waveform={null}
        voiceLocale="en-US"
        practiceMode={mode}
        recordingBusy={busy}
      />,
    );
  }
  expect(render("Test", "C1")).toContain("data-discourse-review");
  expect(render("Test", "C1", "guided", false, false)).not.toContain(
    "data-discourse-tip",
  );
  expect(
    render("Test", "C1").match(/class="speech-practice-disclosure"/g),
  ).toHaveLength(1);
  expect(render("Nevertheless, it helps.", "C1")).toContain(
    "data-discourse-tip",
  );
  expect(render("Nevertheless, it helps.", "C2")).toContain("to some extent");
  expect(render("Nevertheless, it helps.", "B2")).not.toContain(
    "data-discourse-tip",
  );
  expect(render(" ", "C2")).not.toContain("data-discourse-tip");
  expect(render("Nevertheless, it helps.", "C2", "challenge")).not.toContain(
    "data-discourse-tip",
  );
  expect(
    render("Nevertheless, it helps.", "C2", "pronunciation"),
  ).not.toContain("data-discourse-tip");
  expect(render("Nevertheless, it helps.", "C2", "guided", true)).not.toContain(
    "data-discourse-tip",
  );
});
test("W26 printable review remains available and a local return form is a separate choice", () => {
  const html = renderToStaticMarkup(
    <SpeechPracticePanel
      transcript=""
      language="en"
      level="A1"
      evidence={null}
      waveform={null}
      voiceLocale="en-US"
    />,
  );
  expect(html).toContain("data-review-format");
  expect(html).toContain("JSON");
});
