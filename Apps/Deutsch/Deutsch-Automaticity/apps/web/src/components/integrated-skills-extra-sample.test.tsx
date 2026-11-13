import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { cefrCurriculum } from "@grammar/content";
import { IntegratedSkillsPathCards } from "./integrated-skills-path-cards";

test("four samples on one level have distinct labels and independent radio groups", () => {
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
  expect(html).toContain("نمونهٔ خواندن و شنیدن · 3");
  expect(html).toContain("نمونهٔ خواندن و شنیدن · 4");
  const names = [...html.matchAll(/name="(receptive-[^"]+)"/gu)].map(
    (match) => match[1],
  );
  // Four samples × two modes × two questions, each with three authored options.
  expect(names).toHaveLength(48);
  expect(new Set(names).size).toBe(16);
  for (const name of new Set(names))
    expect(names.filter((value) => value === name)).toHaveLength(3);
});
