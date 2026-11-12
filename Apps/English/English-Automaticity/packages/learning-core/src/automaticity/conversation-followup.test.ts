import { expect, test } from "bun:test";
import { conversationFollowup } from "./conversation-followup";

test("a follow-up responds to a learner's local text and asks for more detail", () => {
  expect(conversationFollowup("en", "I live in Berlin.")?.kind).toBe("place");
  expect(
    conversationFollowup("en", "I like it because the parks are nearby.")?.kind,
  ).toBe("reason");
  expect(conversationFollowup("de", "Ich wohne in Berlin.")?.kind).toBe(
    "place",
  );
  expect(
    conversationFollowup("de", "Ich mag das, weil ich Freunde treffe.")?.kind,
  ).toBe("reason");
  expect(conversationFollowup("en", "What do you like?")?.kind).toBe(
    "question",
  );
  expect(conversationFollowup("de", "?")).toBeNull();
  expect(conversationFollowup("en", "   ")).toBeNull();
});
