import { expect, test } from "bun:test";
import { practiceActionCopy } from "./practice-action-copy";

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
