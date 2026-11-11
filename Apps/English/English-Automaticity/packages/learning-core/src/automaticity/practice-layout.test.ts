import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { prioritizePracticeResponse } from "./practice-layout";

test("question and the original response nodes precede guidance without replacing the draft", () => {
  const title = { id: "title" };
  const guide = { id: "guide" };
  const prompt = { id: "prompt" };
  const response = {
    id: "response",
    value: "my unsaved draft",
    disabled: true,
  };
  const nodes = [guide, title, prompt, response];
  const panel = {
    prepend(...first: object[]) {
      const remaining = nodes.filter((node) => !first.includes(node));
      nodes.splice(0, nodes.length, ...(first as typeof nodes), ...remaining);
    },
  };
  for (let i = 0; i < 2; i++) {
    prioritizePracticeResponse(
      panel as unknown as HTMLElement,
      [title, prompt, response] as unknown as HTMLElement[],
    );
    expect(nodes.map((node) => node.id)).toEqual([
      "title",
      "prompt",
      "response",
      "guide",
    ]);
    expect(nodes[2]).toBe(response);
    expect(response.value).toBe("my unsaved draft");
    expect(response.disabled).toBe(true);
  }
});

test("both apps place the practice grid before notebook and plan panels", () => {
  const source = readFileSync(
    new URL("./practice.ts", import.meta.url),
    "utf8",
  );
  const order = source.match(/root\.replaceChildren\(([\s\S]*?)\);/)?.[1] ?? "";
  expect(order.indexOf("grid")).toBeGreaterThan(-1);
  expect(order.indexOf("grid")).toBeLessThan(order.indexOf("notebookPanel"));
  expect(order.indexOf("grid")).toBeLessThan(order.indexOf("focusSection"));
});
