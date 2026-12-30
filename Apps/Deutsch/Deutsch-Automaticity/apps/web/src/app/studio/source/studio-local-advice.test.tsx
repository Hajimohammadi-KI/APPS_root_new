import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { LocalStudioAdvice, studioLocalAdvice } from "./studio-local-advice";
import { isEvaluationResponse } from "./studio-helpers";

test("local fallback supplies a correction while explicitly withholding assessment and evidence", () => {
  const text = "Ich sehe der Mann.";
  const advice = studioLocalAdvice(text);
  expect(advice.response).toBe(text);
  expect(advice.correction).toBe("Ich sehe den Mann.");
  expect(advice.verdict).toBe("not_assessed");
  expect(isEvaluationResponse(advice)).toBe(false);
  const html = renderToStaticMarkup(<LocalStudioAdvice advice={advice} />);
  expect(html).toContain("ohne Bewertung");
  expect(html).toContain("kein Aussprache- oder Lernnachweis");
  expect(html).toContain("Ich sehe den Mann.");
});
test("local fallback never converts a correct or role-ambiguous sentence into a pass or forced rewrite", () => {
  for (const text of [
    "Tom haben gestern fünf Kinder eingeladen.",
    "Ich sehe den Mann.",
  ]) {
    const advice = studioLocalAdvice(text);
    expect(advice.verdict).toBe("not_assessed");
    expect(advice.correction).toBeNull();
    expect(isEvaluationResponse(advice)).toBe(false);
    expect(
      renderToStaticMarkup(<LocalStudioAdvice advice={advice} />),
    ).toContain("nicht als richtig bestätigt");
  }
});
