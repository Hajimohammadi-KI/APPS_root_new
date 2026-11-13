import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { cefrCurriculum } from "@grammar/content";
import { IntegratedSkillsPathCards } from "./integrated-skills-path-cards";

test("two samples on one level have distinct labels and independent radio groups", () => {
  const level = cefrCurriculum.find((entry) => entry.stufe === "A1");
  if (!level) throw new Error("A1 is missing");
  const html = renderToStaticMarkup(
    <IntegratedSkillsPathCards
      levels={[level]}
      skills={["Hören", "Lesen"]}
      language="fa"
    />,
  );
  expect(html).toContain("نمونهٔ خواندن و شنیدن");
  expect(html).toContain("نمونهٔ دوم خواندن و شنیدن");
  const names = [...html.matchAll(/name="(receptive-[^"]+)"/gu)].map(
    (match) => match[1],
  );
  expect(names).toHaveLength(6);
  expect(new Set(names).size).toBe(2);
});
