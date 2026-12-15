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
