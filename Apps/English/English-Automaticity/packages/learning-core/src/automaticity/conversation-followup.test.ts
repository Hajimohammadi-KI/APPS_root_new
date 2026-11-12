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

test("a learner's introductory question gets a simulated reply, not a request to answer it again", () => {
  const english = conversationFollowup(
    "en",
    "My name is Sara. I live in Berlin. I like art. How about you?",
  );
  expect(english?.kind).toBe("question");
  expect(english?.prompt).toContain("practice conversation");
  expect(english?.prompt).not.toContain("answer the question you just asked");
  const german = conversationFollowup("de", "Ich wohne in Berlin. Und du?");
  expect(german?.kind).toBe("question");
  expect(german?.prompt).toContain("Übungsgespräch");
  expect(german?.prompt).not.toContain("selbst beantworten");
});

test("directions and negative descriptions get relevant follow-ups without invented facts", () => {
  expect(
    conversationFollowup("en", "How can I get to the station?")?.prompt,
  ).toMatch(/starting|start/i);
  expect(
    conversationFollowup("en", "I live in Berlin, but I dislike it.")?.prompt,
  ).not.toMatch(/what do you like/i);
});
