import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { SpeechPracticePanel } from "./speech-practice-panel";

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
