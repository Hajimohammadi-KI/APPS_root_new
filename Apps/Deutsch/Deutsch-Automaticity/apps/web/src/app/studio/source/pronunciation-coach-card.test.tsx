import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { PronunciationCoachCard } from "./pronunciation-coach-card";

test("C2 coaching gives a meaning-focused task and original recording comparison without an automatic grade", () => {
  const html = renderToStaticMarkup(
    <PronunciationCoachCard
      language="en"
      level="C2"
      target="thin"
      focus=""
      transcript="tin"
      audioBlob={null}
      audioUrl={null}
      busy={false}
      supportLanguage="fa"
    />,
  );
  expect(html).toContain("تأکید را با حفظ واقعیت‌ها تغییر بده");
  expect(html).toContain("نوک زبان");
  expect(html).toContain("نگه‌داشتن این ضبط برای مقایسه");
  expect(html).toContain("شنونده");
  expect(html).toContain("خودبازبینی");
  expect(html).not.toContain("pronunciationScore");
});

test("an empty focus asks for intended words before keeping a recording", () => {
  const html = renderToStaticMarkup(
    <PronunciationCoachCard
      language="en"
      level="A1"
      target=""
      focus=""
      transcript=""
      audioBlob={new Blob(["a"], { type: "audio/webm" })}
      audioUrl="blob:test"
      busy={false}
      supportLanguage="en"
    />,
  );
  expect(html).toContain("Choose intended words");
  expect(html).toMatch(/<button[^>]*disabled=""[^>]*>Keep this recording/);
});
