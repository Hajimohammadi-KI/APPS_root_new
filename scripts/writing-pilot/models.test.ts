import { expect, test } from "bun:test";
import { WritingDesk } from "./queue";
import {
  runBatch,
  requestFor,
  parseCompletion,
  serverArguments,
  type LocalRunner,
} from "./models";
import { system as directPrompt } from "./protocol";
import { votePrompt } from "../../research/assessment-benchmark/paired-verdict";
// Always use synthetic text; the test does not need a GPU, a key or a network.
const original =
  "Die Ergebnisse, die wir gestern präsentiert haben, überzeugt alle Beteiligten.";
const fixed = original.replace(" überzeugt ", " überzeugen ");
const change = { action: "edit", replacement: fixed };
const proposal = () => ({
  choices: [
    { finish_reason: "stop", message: { content: JSON.stringify(change) } },
  ],
});
test("isolated local model sessions preserve the evaluated prompt and exclude extra context", () => {
  const direct = requestFor("qwen", "de", original),
    review = requestFor("gemma", "de", original, fixed);
  expect(direct.messages).toEqual([
    { role: "system", content: directPrompt },
    {
      role: "user",
      content: JSON.stringify({ language: "de", response: original }),
    },
  ]);
  expect(review.messages).toEqual([
    { role: "system", content: votePrompt },
    {
      role: "user",
      content: JSON.stringify({ language: "de", original, proposal: fixed }),
    },
  ]);
  expect(direct).toMatchObject({
    temperature: 0,
    seed: 59,
    chat_template_kwargs: { enable_thinking: false },
    response_format: { type: "json_schema" },
  });
  expect(requestFor("qwen", "en", "x".repeat(1450)).max_tokens).toBeGreaterThan(
    300,
  );
  for (const id of ["qwen", "gemma"] as const) {
    const args = serverArguments(id);
    expect(args[args.indexOf("--host") + 1]).toBe("127.0.0.1");
    for (const flag of [
      "--no-slots",
      "--no-webui",
      "--no-agent",
      "--offline",
      "--log-disable",
      "--api-key-file",
      "--no-context-shift",
    ])
      expect(args).toContain(flag);
    expect(args).not.toContain("--api-key");
  }
});
test("cutoff, leaked reasoning and broken JSON are never accepted as valid model replies", () => {
  expect(parseCompletion(proposal())).toEqual(change);
  for (const body of [
    null,
    {},
    { choices: [] },
    { choices: [{ ...proposal().choices[0], finish_reason: "length" }] },
    {
      choices: [
        {
          finish_reason: "stop",
          message: { content: "{}", reasoning_content: "private" },
        },
      ],
    },
    { choices: [{ finish_reason: "stop", message: { content: "{bad" } }] },
  ])
    expect(parseCompletion(body)).toBeNull();
});
test("paired review always follows independent direct calls, skips keep and honours withdrawal", async () => {
  const work: import("./queue").Work[] = [];
  const desk = new WritingDesk((job) => work.push(job));
  const ask = (token: string, text: string) =>
    desk.handle("de", false, {
      action: "request",
      level: "C1",
      consent: true,
      text,
      token,
    });
  const a = "a".repeat(64),
    b = "b".repeat(64),
    c = "c".repeat(64);
  ask(a, original);
  ask(b, fixed);
  ask(c, "Do not send this.");
  desk.handle("de", false, { action: "withdraw", token: c });
  const calls: string[] = [];
  const run: LocalRunner = async (id, execute) => {
    calls.push("start " + id);
    await execute(async (job, suggestion) => {
      calls.push(id + (suggestion ? " vote" : " direct"));
      expect(job.text).not.toContain("Do not send");
      if (suggestion) {
        expect(suggestion).toBe(fixed);
        return { decision: "accept" };
      }
      return job.text === original
        ? change
        : { action: "keep", replacement: "" };
    });
    calls.push("stop " + id);
  };
  await runBatch(work, run);
  expect(calls).toEqual([
    "start qwen",
    "qwen direct",
    "qwen direct",
    "stop qwen",
    "start gemma",
    "gemma direct",
    "gemma vote",
    "gemma direct",
    "stop gemma",
  ]);
  expect(
    desk.handle("de", false, { action: "status", token: a }).body,
  ).toMatchObject({ stage: "teacher" });
  expect(
    desk.handle("de", false, { action: "status", token: b }).body,
  ).toMatchObject({ stage: "teacher" });
});
test("loss of the second model fails closed for every pending request", async () => {
  const work: import("./queue").Work[] = [];
  const desk = new WritingDesk((job) => work.push(job));
  const token = "c".repeat(64);
  desk.handle("de", false, {
    action: "request",
    level: "C2",
    text: original,
    token,
    consent: true,
  });
  await runBatch(work, async (id, execute) => {
    if (id === "gemma") throw Error("offline");
    await execute(async () => change);
  });
  expect(
    desk.handle("de", false, { action: "status", token }).body,
  ).toMatchObject({ stage: "unavailable" });
  expect(desk.handle("de", true, { action: "queue" }).body).toEqual({
    rows: [],
    processing: 0,
  });
});
