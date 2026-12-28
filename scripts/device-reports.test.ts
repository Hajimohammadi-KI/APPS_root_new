import { test, expect } from "bun:test";
import {
  checkReport,
  deviceKey,
  storeCheck,
} from "../shared/language-home/device-check-model";
import { summarizeDeviceReports } from "./device-reports";

// Use the real exporter. A browser badge is not an installation, a launch
// does not prove offline access, and a report cannot constitute approval.
const date = Date.parse("2026-12-20T12:00:00Z");
const base = checkReport(
  "en",
  "iphone",
  true,
  null,
  {
    peer: "Windows",
    answers: {
      launch: "observed",
      send: "observed",
      return: "problem",
      reader: "problem",
    },
  },
  date,
);
const legacy = {
  version: 1,
  language: "en",
  device: "mac",
  standaloneNow: false,
  peer: null,
  source: "self-report",
  exportedAt: new Date(date + 10).toISOString(),
  observations: [
    "launch",
    "start",
    "focus",
    "tomorrow",
    "send",
    "return",
    "offline",
    "conflict",
    "recovery",
  ].map((id) => ({
    id,
    result: ["start", "focus", "tomorrow"].includes(id)
      ? "observed"
      : "not-tested",
  })),
};
test("R10/R14/R36 a report is counted only in the applicable device, direction and interval", () => {
  const answers = { start: "observed" as const };
  const first = storeCheck(
    { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    deviceKey("en", "windows"),
    null,
    { peer: "iPhone", answers },
    date,
  );
  const recent = checkReport(
    "en",
    "windows",
    false,
    first,
    {
      peer: "iPhone",
      answers: {
        ...answers,
        tomorrow: "observed",
        recovery: "problem",
        upgrade: "observed",
        send: "observed",
        return: "observed",
      },
    },
    date + 86400000,
  );
  const summary = summarizeDeviceReports([base, legacy, recent]);
  expect(summary).toMatchObject({
    source: "self-report",
    language: "en",
    reports: 3,
    legacy: 1,
    byDevice: {
      iphone: {
        launch: { observed: 1 },
        offlineLaunch: { observed: 0 },
        reader: { problem: 1 },
      },
      windows: { upgrade: { observed: 1 }, recovery: { problem: 1 } },
      mac: {
        keyboard: { observed: 0 },
        reader: { observed: 0 },
        focus: { observed: 1 },
      },
    },
    returns: { nextDay: 1, later: 0, unverified: 1 },
    transfers: {
      "iphone→windows": {
        send: { observed: 1 },
        return: { problem: 1 },
        roundTrips: 0,
      },
      "windows→iphone": { roundTrips: 1 },
    },
  });
  const result = JSON.stringify(summary);
  expect(result).not.toMatch(
    /2026|exportedAt|standaloneNow|participants|approved|published|verified":true|passed/,
  );
});

// A fresh report from a later day can show a problem. Never hide it,
// silently combine unrelated trips, or present a later repeat as day two.
test("R14 observations from separate exports cannot complete one another", () => {
  const second = {
    ...base,
    exportedAt: new Date(date + 20).toISOString(),
    observations: base.observations.map((row) => ({
      ...row,
      result: row.id === "return" ? "observed" : "not-tested",
    })),
  };
  expect(
    summarizeDeviceReports([base, second]).transfers["iphone→windows"]
      ?.roundTrips,
  ).toBe(0);
  const german = checkReport(
    "de",
    "ipad",
    false,
    null,
    { peer: "", answers: { start: "observed", zoom: "observed" } },
    date,
  );
  expect(summarizeDeviceReports([german])).toMatchObject({
    language: "de",
    reports: 1,
    returns: { nextDay: 0 },
    transfers: {},
  });
});

// Privacy and consistency checks run on the whole group before emitting counts.
test("R04 device intake rejects unexpected private fields, duplicates and impossible claims", () => {
  const alter = (id: string, result: string) =>
    base.observations.map((x) => (x.id === id ? { ...x, result } : x));
  for (const rows of [
    [],
    [base, base],
    [base, { ...base, language: "de" }],
    [{ ...base, name: "private" }],
    [
      {
        ...base,
        observations: [...base.observations.slice(1), base.observations[1]],
      },
    ],
    [{ ...base, observations: base.observations.slice(1) }],
    [
      {
        ...base,
        observations: base.observations.map((x) => ({ ...x, note: "private" })),
      },
    ],
    [{ ...base, observations: alter("start", "approved") }],
    [{ ...base, device: "laptop" }],
    [{ ...base, exportedAt: "2026-02-31T12:00:00.000Z" }],
    [{ ...base, peer: null }],
    [{ ...base, observations: alter("upgrade", "observed") }],
    [
      {
        ...base,
        returnTiming: "next-day",
        observations: alter("tomorrow", "observed"),
      },
    ],
    [{ ...base, returnTiming: "next-day" }],
    [{ ...legacy, returnTiming: "next-day" }],
    [{ ...base, source: "staff" }],
    [{ ...base, standaloneNow: "yes" }],
  ])
    expect(() => summarizeDeviceReports(rows)).toThrow();
});
