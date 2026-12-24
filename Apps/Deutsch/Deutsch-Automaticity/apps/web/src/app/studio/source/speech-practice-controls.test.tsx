import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { SpeechPracticePanel } from "./speech-practice-panel";

test("optional read-aloud tools start collapsed without removing their controls", () => {
  const html = renderToStaticMarkup(
    <SpeechPracticePanel
      transcript="Meine eigenen Worte"
      evidence={null}
      waveform={null}
      language="de"
      level="B1"
      voiceLocale="de-DE"
    />,
  );
  expect(html).toStartWith('<details class="speech-practice-disclosure"');
  expect(html).not.toMatch(/^<details[^>]*\sopen(?:[=\s>])/);
  expect(html).toContain("Laut lesen");
  expect(html).toContain("Zielsatz (optional)");
});

test("pronunciation practice offers focused slow reference and original playback controls", () => {
  const html = renderToStaticMarkup(
    <SpeechPracticePanel
      transcript=""
      evidence={null}
      waveform={null}
      language="de"
      level="C2"
      voiceLocale="de-DE"
      audioUrl="blob:test-recording"
    />,
  );
  expect(html).toContain("Fokuswort oder kurze Phrase");
  expect(html).toContain("Fokus langsam anhören");
  expect(html).toContain("Geschwindigkeit der Originalaufnahme");
  expect(html).toContain("bewertet keine Aussprache");
});

test("quiet recording sections offer replay without an acoustic error verdict", () => {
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
      language="de"
      level="B1"
      voiceLocale="de-DE"
      audioUrl="blob:test-recording"
    />,
  );
  expect(html).toContain("0.6");
  expect(html).toContain("keine Aussprachediagnose");
  expect(html).toContain("leise Sprache");
});

test("each reviewed contrast can be heard separately and slowly", () => {
  const html = renderToStaticMarkup(
    <SpeechPracticePanel
      transcript="schön"
      evidence={null}
      waveform={null}
      language="de"
      level="A1"
      voiceLocale="de-DE"
    />,
  );
  expect(html).toContain('aria-label="schön langsam anhören (Gerätestimme)"');
  expect(html).toContain('aria-label="schon langsam anhören (Gerätestimme)"');
  expect(html).toContain("kein Aussprachefehler festgestellt");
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
        language="de"
        level={level}
        evidence={null}
        waveform={null}
        voiceLocale="de-DE"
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
  expect(render("Dennoch hilft es.", "C1")).toContain("data-discourse-tip");
  expect(render("Dennoch hilft es.", "C2")).toContain("möglicherweise");
  expect(render("Dennoch hilft es.", "B2")).not.toContain("data-discourse-tip");
  expect(render(" ", "C2")).not.toContain("data-discourse-tip");
  expect(render("Dennoch hilft es.", "C2", "challenge")).not.toContain(
    "data-discourse-tip",
  );
  expect(render("Dennoch hilft es.", "C2", "pronunciation")).not.toContain(
    "data-discourse-tip",
  );
  expect(render("Dennoch hilft es.", "C2", "guided", true)).not.toContain(
    "data-discourse-tip",
  );
});
test("W26 printable review remains available and a local return form is a separate choice", () => {
  const html = renderToStaticMarkup(
    <SpeechPracticePanel
      transcript=""
      language="de"
      level="A1"
      evidence={null}
      waveform={null}
      voiceLocale="de-DE"
    />,
  );
  expect(html).toContain("data-review-format");
  expect(html).toContain("JSON");
});
