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
  // The new section captures the requested current-lesson study. Keep
  // its evidence separate from the older six navigation timings.
  expect(html).toContain("language-navigation-v2");
  expect(html.match(/data-today-device=/gu)).toHaveLength(2);
  expect(html).toContain("صفحه‌خوان");
  expect(html).toContain("صفحه‌کلید");
  // The instruction must identify the volunteer and accept listening to a prompt.
  expect(html).toContain("از داوطلب بخواهید از صفحهٔ خانه");
  expect(html).toContain("دیدن یا شنیدن سؤال");
});

// Keep anonymous forms anonymous at both levels, including legacy imports.
// Reported times are checked before a missing or bogus trial can skew counts.
test("R04 rejects identity fields and invalid timing in both observation versions", () => {
  const group = Array.from({ length: 5 }, (_, i) => participant(i + 1));
  const person = group[0]!;
  const rows = person.rows;
  for (const entry of [
    { ...person, email: "private" },
    {
      ...person,
      rows: [{ ...rows[0], freeText: "private" }, ...rows.slice(1)],
    },
    { ...person, rows: [{ ...rows[0], seconds: 0.0001 }, ...rows.slice(1)] },
    {
      ...person,
      version: "language-navigation-v2",
      realName: "private",
      today: ["mobile", "desktop"].map((device) => ({
        device,
        method: "",
        outcome: "",
        seconds: null,
        barrier: "",
      })),
    },
  ]) {
    expect(() => summarizeObservations([entry, ...group.slice(1)])).toThrow();
  }
});

// A legacy session, a missing test and assisted use must never turn into
// evidence of an unaided return or coverage with assistive technology.
test("R04 records today's exercise and feedback separately for each device", () => {
  const legacy = Array.from({ length: 5 }, (_, i) => participant(i + 1));
  expect(summarizeObservations(legacy).today).toMatchObject({
    reported: 0,
    independent: 0,
  });
  const current = {
    ...legacy[0],
    version: "language-navigation-v2",
    today: [
      {
        device: "mobile",
        method: "reader",
        outcome: "alone",
        seconds: 42,
        barrier: "none",
      },
      {
        device: "desktop",
        method: "keyboard",
        outcome: "help",
        seconds: 12,
        barrier: "focus",
      },
    ],
  };
  const group = [current, ...legacy.slice(1)];
  const stats = summarizeObservations(group);
  expect(stats.complete).toBe(5);
  expect(stats.today).toMatchObject({
    reported: 2,
    independent: 1,
    methods: { reader: 1, keyboard: 1 },
    barriers: { focus: 1 },
    devices: { mobile: { medianSeconds: 42 }, desktop: { medianSeconds: 12 } },
  });
  expect(JSON.stringify(stats)).not.toContain("P01");
  // Extra text, ambiguous identity, duplicate device and impossible
  // timings must be rejected before reporting any aggregate.
  const [first, second] = current.today;
  for (const today of [
    [first],
    [first, first],
    [{ ...first, name: "private" }, second],
    [{ ...first, method: "other" }, second],
    [first, { ...second, seconds: 0 }],
    [first, { ...second, barrier: "private" }],
  ]) {
    expect(() =>
      summarizeObservations([{ ...current, today }, ...legacy.slice(1)]),
    ).toThrow();
  }
});
