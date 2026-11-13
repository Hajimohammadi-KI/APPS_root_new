import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { ConversationFollowupCard } from "./conversation-followup-card";

test("the learner is told that four unscored local follow-ups are available", () => {
  const html = renderToStaticMarkup(
    <ConversationFollowupCard
      language="en"
      voiceLocale="en-US"
      topicId="test"
      transcript="A response."
      ready
      supportLanguage="fa"
    />,
  );
  expect(html).toContain("چهار سؤال پیگیری");
  expect(html).toContain("نمره ندارند");
});
