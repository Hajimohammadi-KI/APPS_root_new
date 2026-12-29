import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { ConversationFollowupCard } from "./conversation-followup-card";

test("the learner sees the selected topic and eight unscored simulated turns", () => {
  const html = renderToStaticMarkup(
    <ConversationFollowupCard
      language="en"
      voiceLocale="en-US"
      topicId="test"
      level="C2"
      topic="Reliable knowledge"
      task="Compare independent sources and their limits."
      transcript="A response."
      ready
      supportLanguage="fa"
    />,
  );
  expect(html).toContain("هشت نوبت");
  expect(html).toContain(
    '<h3 id="conversation-followup-title" lang="fa" dir="rtl">ادامهٔ گفت‌وگو</h3>',
  );
  expect(html).toContain("نقش مقابل فرضی است");
  expect(html).toContain("C2");
  expect(html).toContain("Reliable knowledge");
  expect(html).toContain("Compare independent sources and their limits.");
  expect(html).toContain("نمره ندارند");
  expect(html).toContain("واژه‌های پاسخ را دنبال می‌کند");
});
