import { test, expect } from "bun:test";
import { summarizeObservations, observationForm } from "./learner-observation";

const participant = (id: number) => ({
  code: "P0" + id,
  language: "en",
  consented: true,
  version: "language-navigation-v1",
  rows: ["mobile", "desktop"].flatMap((device) =>
    ["backup", "review", "repair"].map((task) => ({
      device,
      task,
      outcome: "alone",
      seconds: 29.9,
    })),
  ),
});
test("W04 one participant must independently find all three destinations on both devices within the limit", () => {
  const group = Array.from({ length: 5 }, (_, i) => participant(i + 1));
  expect(summarizeObservations(group)).toMatchObject({
    language: "en",
    complete: 5,
    met: true,
  });
  group[0]!.rows[3]!.seconds = 30;
  expect(summarizeObservations(group)).toMatchObject({
    complete: 4,
    met: true,
  });
  group[1]!.rows[2]!.outcome = "help";
  expect(summarizeObservations(group)).toMatchObject({
    complete: 3,
    met: false,
  });
  expect(() => summarizeObservations(group.slice(1))).toThrow();
  for (const invalid of [
    { code: "P02" },
    { consented: false },
    { language: "de" },
    { rows: Array(6).fill(group[2]!.rows[0]) },
  ]) {
    expect(() =>
      summarizeObservations([{ ...group[0], ...invalid }, ...group.slice(1)]),
    ).toThrow();
  }
});
test("W04 observation tool is local only and asks for no diagnosis or identity", () => {
  const html = observationForm();
  expect(html).toContain('dir="rtl"');
  expect(html).toContain("default-src 'none'");
  expect(html).not.toMatch(/fetch\(|https?:|localStorage|type="text"/);
  expect(html.match(/<fieldset /g)).toHaveLength(6);
});
