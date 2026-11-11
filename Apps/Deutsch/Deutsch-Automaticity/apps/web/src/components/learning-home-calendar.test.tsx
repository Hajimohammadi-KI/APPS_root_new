import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { dailyDashboard } from "@automaticity/learning-core/automaticity";
import { LearningHome } from "./learning-home";

test("German home shows seven dated calendar cells before the first response", () => {
  const values = new Map<string, string>();
  const store = {
    get length() {
      return values.size;
    },
    key: (index: number) => [...values.keys()][index] ?? null,
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => {
      values.set(key, value);
    },
    removeItem: (key: string) => {
      values.delete(key);
    },
  };
  const daily = dailyDashboard(store, "de", "2026-11-05T12:00:00.000Z");
  const html = renderToStaticMarkup(
    <LearningHome language="de" name="" level="A1" daily={daily} ready>
      {null}
    </LearningHome>,
  );
  expect((html.match(/<time dateTime=/g) ?? []).length).toBe(7);
  expect(html).toContain("05.11");
  expect(html).toContain("In diesen sieben Tagen");
  expect(html).toContain('href="/practice?options=1#practice-options"');
  expect(html).toContain("Niveau ändern");
  expect(html).toContain("Hilfe &amp; Werkzeuge");
});
