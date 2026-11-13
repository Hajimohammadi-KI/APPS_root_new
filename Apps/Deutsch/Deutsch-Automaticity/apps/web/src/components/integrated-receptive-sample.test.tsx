import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { getReceptiveSamples, receptiveSamples } from "@grammar/content";
import {
  readReceptivePractice,
  saveReceptiveChoice,
} from "@automaticity/learning-core/automaticity";
import { IntegratedReceptiveSample } from "./integrated-receptive-sample";

test("advanced sample separates reading and listening and renders three independent reading questions", () => {
  const sample = getReceptiveSamples("C1")[0]!;
  const html = renderToStaticMarkup(
    <IntegratedReceptiveSample sample={sample} language="fa" />,
  );
  expect(html).toContain("خواندن");
  expect(html).toContain("شنیدن");
  expect(html).toContain("جداگانه");
  const readingPanel = html
    .split('data-receptive-mode="reading"')[1]!
    .split('data-receptive-mode="listening"')[0]!;
  expect(readingPanel.match(/<fieldset/g) ?? []).toHaveLength(3);
  const listeningPanel = html
    .split('data-receptive-mode="listening"')[1]!
    .split("</section>")[0]!;
  expect(listeningPanel.match(/<fieldset/g) ?? []).toHaveLength(3);
  expect(html).toContain('data-receptive-question="C1:1"');
  expect(html).toContain('data-receptive-question="C1:1:listening:1"');
  const names = [...html.matchAll(/name="(receptive-[^"]+)"/g)].map(
    (row) => row[1],
  );
  expect(new Set(names).size).toBe(6);
});

test("expanded material preserves the old explicit choice and keeps new checks independent", () => {
  const data = new Map<string, string>();
  const store = {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
  const old = receptiveSamples.find((sample) => sample.level === "B2")!;
  const current = getReceptiveSamples("B2")[0]!;
  const definition = (sample: typeof old, id = "B2:1") => ({
    language: "de" as const,
    id,
    revision: sample.passage,
    title: "B2 · 1",
    destination: "/fertigkeiten?level=B2",
    prompt: sample.question,
    options: sample.options,
    correctId: sample.correctId,
  });
  const previous = definition(old);
  expect(saveReceptiveChoice(store, previous, "preliminary", 1, true)).toBe(
    true,
  );
  expect(readReceptivePractice(store, definition(current))).toBeNull();
  expect(
    saveReceptiveChoice(store, definition(current), "proven", 2, true),
  ).toBe(true);
  const listening = current.listeningChecks![0]!;
  const heard = {
    ...definition(current, "B2:1:listening:1"),
    revision: current.listeningPassage!,
    prompt: listening.question,
    options: listening.options,
    correctId: listening.correctId,
  };
  expect(saveReceptiveChoice(store, heard, "preliminary", 3, true)).toBe(true);
  expect(readReceptivePractice(store, previous)?.selectedId).toBe(
    "preliminary",
  );
  expect(readReceptivePractice(store, definition(current))?.selectedId).toBe(
    "proven",
  );
  expect(readReceptivePractice(store, heard)?.selectedId).toBe("preliminary");
});
