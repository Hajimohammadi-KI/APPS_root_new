import {
  devices,
  observationIds,
  pairIds,
  type Result,
} from "../shared/language-home/device-check-model";

// Aggregate a volunteer's exported fixed choices offline. These are counts
// of reports, not verified installations, unique people or a release gate.
const legacyIds = [
  "launch",
  "start",
  "focus",
  "tomorrow",
  ...pairIds,
  "recovery",
];
const platforms = new Set([...devices.map((d) => d.toLowerCase()), "other"]);
const options = new Set(["not-tested", "observed", "problem"]);
const isRow = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v);
const keys = (v: Record<string, unknown>) => Object.keys(v).sort().join();
const stats = () => ({ observed: 0, problem: 0, "not-tested": 0 });
const newDevice = () =>
  Object.fromEntries(observationIds.map((id) => [id, stats()]));
const newTransfer = () => ({
  send: stats(),
  return: stats(),
  offline: stats(),
  conflict: stats(),
  roundTrips: 0,
});

export function summarizeDeviceReports(records: unknown[]) {
  if (!records.length) throw Error("Provide device reports for one language");
  const exports = new Set<string>();
  const byDevice: Record<string, ReturnType<typeof newDevice>> = {};
  const transfers: Record<string, ReturnType<typeof newTransfer>> = {};
  const returns = { nextDay: 0, later: 0, unverified: 0, problem: 0 };
  let language = "",
    legacy = 0;
  for (const row of records) {
    // Fail without echoing the file, the contents or a field supplied by a user.
    if (
      !isRow(row) ||
      (row.version !== 1 && row.version !== 2) ||
      keys(row) !==
        (row.version === 2
          ? "device,exportedAt,language,observations,peer,returnTiming,source,standaloneNow,version"
          : "device,exportedAt,language,observations,peer,source,standaloneNow,version") ||
      row.source !== "self-report" ||
      typeof row.standaloneNow !== "boolean" ||
      (row.language !== "en" && row.language !== "de") ||
      (language && row.language !== language) ||
      typeof row.device !== "string" ||
      !platforms.has(row.device) ||
      !(row.peer === null || devices.some((d) => d === row.peer)) ||
      typeof row.exportedAt !== "string" ||
      !Number.isFinite(Date.parse(row.exportedAt)) ||
      new Date(row.exportedAt).toISOString() !== row.exportedAt ||
      !Array.isArray(row.observations)
    )
      throw Error("Invalid device report");
    language = row.language;
    const source = row.device,
      peer = typeof row.peer === "string" ? row.peer.toLowerCase() : null;
    const key = [language, source, peer, row.exportedAt].join("|");
    if (exports.has(key)) throw Error("Repeated device export");
    exports.add(key);

    // A previous focus check says nothing about a particular input method.
    // Preserve missing trials as missing and reject fabricated fields in V1.
    const old = row.version === 1;
    if (old) legacy++;
    const wanted = new Set(old ? legacyIds : observationIds),
      answers = new Map<string, Result>();
    for (const v of row.observations) {
      if (
        !isRow(v) ||
        keys(v) !== "id,result" ||
        typeof v.id !== "string" ||
        !wanted.delete(v.id) ||
        typeof v.result !== "string" ||
        !options.has(v.result) ||
        (v.result !== "not-tested" &&
          ((pairIds.includes(v.id) && !peer) ||
            (v.id === "upgrade" && source !== "windows")))
      )
        throw Error("Invalid device observation");
      answers.set(v.id, v.result as Result);
    }
    if (wanted.size) throw Error("Incomplete device report");

    // A problem on return is a problem, even if it occurred on day two.
    const returned = answers.get("tomorrow") !== "not-tested";
    const timing = old
      ? returned
        ? "unverified"
        : "not-tested"
      : row.returnTiming;
    if (
      !["not-tested", "next-day", "later", "unverified"].some(
        (opt) => opt === timing,
      ) ||
      returned === (timing === "not-tested") ||
      (returned &&
        timing !== "unverified" &&
        answers.get("start") !== "observed")
    )
      throw Error("Invalid return interval");
    if (answers.get("tomorrow") === "problem") returns.problem++;
    else if (timing === "next-day") returns.nextDay++;
    else if (timing === "later") returns.later++;
    else if (timing === "unverified") returns.unverified++;

    // Summarize both directions separately. Only two successful observations
    // within this same report count as a round trip, never a partial pair.
    const device = (byDevice[source] ??= newDevice());
    for (const [id, result] of answers) device[id]![result]++;
    if (peer) {
      const transfer = (transfers[source + "→" + peer] ??= newTransfer());
      for (const id of ["send", "return", "offline", "conflict"] as const)
        transfer[id][answers.get(id)!]++;
      if (
        answers.get("send") === "observed" &&
        answers.get("return") === "observed"
      )
        transfer.roundTrips++;
    }
  }
  return {
    source: "self-report",
    language,
    reports: records.length,
    legacy,
    byDevice,
    returns,
    transfers,
  };
}
