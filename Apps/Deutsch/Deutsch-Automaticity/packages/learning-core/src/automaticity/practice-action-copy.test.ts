import { expect, test } from "bun:test";
import {
  practiceActionCopy,
  reorderedAnswer,
  firstVerbCue,
} from "./practice-action-copy";

test("Persian support makes the primary practice controls understandable in both apps", () => {
  for (const language of ["en", "de"] as const) {
    const copy = practiceActionCopy(language, "fa");
    expect(copy.checked).toBe("ثبت و بررسی");
    expect(copy.open).toBe("ذخیرهٔ پاسخ");
    expect(copy.assistance).toContain("مترجم");
    expect(copy.hint).toContain("راهنما");
    expect(copy.explain).toContain("توضیح");
    expect(copy.solution).toContain("پاسخ نمونه");
  }
  expect(practiceActionCopy("en", "en").checked).toBe("Save and check");
  expect(practiceActionCopy("de", "de").checked).toBe("Speichern und prüfen");
});

test("reordered words are one ungraded comparison, including repeats", () => {
  expect(
    reorderedAnswer(
      "Morgen fahre ich nach München.",
      "Ich fahre morgen nach München.",
    ),
  ).toBe(true);
  expect(reorderedAnswer("Here I am.", "I am here.")).toBe(true);
  expect(reorderedAnswer("I am am here.", "I am here.")).toBe(false);
  expect(reorderedAnswer("I am here.", "I am here")).toBe(false);
  expect(reorderedAnswer("He is not ready.", "He is ready.")).toBe(false);
});
test("A1 verb hints stay attached to the supplied subject and exercise", () => {
  expect(
    firstVerbCue("en", "I is ready for the lesson.", [
      "I am ready for the lesson.",
    ]),
  ).toContain("am");
  expect(
    firstVerbCue("de", "Ich sein Studentin.", ["Ich bin Studentin."]),
  ).toContain("bin");
  expect(
    firstVerbCue("de", "Ich bin Student.", ["Ich bin Studentin."]),
  ).toBeNull();
  expect(firstVerbCue("en", "They are fine.", ["I am fine."])).toBeNull();
});
