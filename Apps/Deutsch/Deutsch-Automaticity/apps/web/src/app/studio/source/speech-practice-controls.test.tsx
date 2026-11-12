import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { SpeechPracticePanel } from "./speech-practice-panel";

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
