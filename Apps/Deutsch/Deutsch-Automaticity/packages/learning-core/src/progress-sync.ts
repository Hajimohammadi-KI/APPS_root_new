import { isRecord, type Language } from "./automaticity/contracts";
import type { LocalStore } from "./automaticity/storage";
import { coachBlocks, type CoachState } from "./automaticity/daily-coach";
import {
  checksum,
  pairKeys,
  newCode,
  sealProgress,
  openProgress,
} from "./progress-crypto";
import {
  collectProgress,
  hashes,
  planChanges,
  readRows,
  resumeLink,
  sameRows,
  writeChanges,
  type Baseline,
  type Rows,
} from "./progress-state";

export type SyncState = {
  connected: boolean;
  status:
    | "off"
    | "busy"
    | "queued"
    | "ready"
    | "offline"
    | "pending"
    | "conflict"
    | "invalid"
    | "missing"
    | "error"
    | "limit"
    | "unsupported";
  lastSync: number | null;
  resume: string | null;
  // Show only a short comparison. Private drafts stay on the paired device.
  conflicts?: {
    kind: "coach" | "draft" | "setting" | "practice";
    local: string | null;
    remote: string | null;
  }[];
  recovery?: boolean;
  enrolling?: boolean;
};
export const connectionKey = (language: Language) =>
  `study-pair:secret:v1:${language}`;
interface Connection {
  code: string;
  base: Baseline;
  lastSync: number | null;
  route: string | null;
  etag: string;
  // A lost response must not strand an encrypted copy with no remaining code.
  creating?: true;
  pendingRoute?: string;
  // Match a lost response to an exact encrypted upload without saving a plaintext copy.
  pendingWrite?: { digest: string; incoming: string[] };
  archives?: string[];
}
type Change = "local" | "remote" | "apply";
type Pair = Awaited<ReturnType<typeof pairKeys>>;
type RequestBody =
  | { action: "read" }
  | { action: "write"; etag: string; payload: string }
  | { action: "create"; payload: string }
  | { action: "delete"; etag: string };
type Remote = { etag: string; payload?: string };
type Environment = {
  db: LocalStore;
  send: (bearer: string, body: RequestBody) => Promise<Remote>;
  path: () => string;
  // Called immediately before applying an incoming snapshot. Editors may hold unsaved text.
  editing: () => boolean;
  practiceInAnotherTab?: () => Promise<boolean>;
  refresh: (changed: string[], force: boolean) => void;
};
// Injected transports must distinguish an authoritative missing copy from a timeout.
export class SyncFailure extends Error {
  constructor(readonly status: SyncState["status"] | "retry") {
    super(status);
  }
}
const disconnected: SyncState = {
  connected: false,
  lastSync: null,
  resume: null,
  status: "off",
};
function readConnection(db: LocalStore, key: string): Connection | null {
  const raw = db.getItem(key);
  if (raw === null) return null;
  const data: unknown = JSON.parse(raw);
  if (
    !isRecord(data) ||
    typeof data.code !== "string" ||
    !/^[a-zA-Z0-9_-]{32}$/u.test(data.code) ||
    !isRecord(data.base) ||
    (data.creating !== undefined &&
      (data.creating !== true || data.etag !== "" || data.lastSync !== null)) ||
    (data.archives !== undefined &&
      (!Array.isArray(data.archives) ||
        !data.archives.every((v) => typeof v === "string"))) ||
    (data.pendingRoute !== undefined &&
      typeof data.pendingRoute !== "string") ||
    (data.pendingWrite !== undefined &&
      (!isRecord(data.pendingWrite) ||
        typeof data.pendingWrite.digest !== "string" ||
        !Array.isArray(data.pendingWrite.incoming) ||
        !data.pendingWrite.incoming.every((v) => typeof v === "string"))) ||
    typeof data.etag !== "string" ||
    !(data.route === null || typeof data.route === "string") ||
    !(data.lastSync === null || typeof data.lastSync === "number")
  )
    throw Error("connection");
  return data as unknown as Connection;
}
function routeFor(
  local: Rows,
  lang: Language,
  path: string,
  previous: string | null,
) {
  if (path === "/integrated-skills" && lang === "en") return path;
  if (path.startsWith("/studio?") || path.startsWith("/grammatik?"))
    return resumeLink(local, lang, path);
  const supported = [
    "/coach",
    "/studio",
    "/practice",
    lang === "en" ? "/daily" : "/heute",
    lang === "en" ? "/grammar" : "/grammatik",
  ];
  return supported.includes(path)
    ? path
    : (previous ?? resumeLink(local, lang, null)?.split("?")[0] ?? null);
}
function changedKeys(a: Rows, b: Rows) {
  return [...new Set([...a.keys(), ...b.keys()])].filter(
    (k) => a.get(k) !== b.get(k),
  );
}
// A write confirms outgoing rows only. A draft held back while editing still
// needs its old baseline so the next pull can apply it or request review.
function acknowledgedBase(
  uploaded: Baseline,
  incoming: string[],
  before: Baseline,
) {
  const result = { ...uploaded };
  for (const key of incoming) {
    if (before[key] === undefined) delete result[key];
    else result[key] = before[key]!;
  }
  return result;
}
// Show which personal check would be kept. Summarize only the differing
// phases and their recorded outcomes, without exposing prompts or answers.
function personalPreview(state: CoachState, other: CoachState | undefined) {
  const de = state.language === "de";
  const same = (a: unknown, b: unknown) =>
    JSON.stringify(a) === JSON.stringify(b);
  const values: string[] = [];
  const personal = state.personal,
    comparison = other?.personal;
  if (!personal && !comparison) return values;
  const enabled = de ? ["aus", "an"] : ["off", "on"];
  if (
    personal?.enabled !== comparison?.enabled ||
    personal?.deferred !== comparison?.deferred
  )
    values.push(
      [
        de ? "Kurztests" : "Short checks",
        personal ? enabled[Number(personal.enabled)] : "—",
        personal?.deferred,
      ]
        .filter(Boolean)
        .join(" · "),
    );
  const phases = de
    ? { pre: "Vortest", post: "Nachtest", day7: "Tag 7", day30: "Tag 30" }
    : { pre: "Pre-test", post: "Post-test", day7: "Day 7", day30: "Day 30" };
  const labels = de
    ? {
        match: "Treffer",
        other: "ungeprüft",
        assisted: "mit Hilfe",
        skip: "übersprungen",
      }
    : {
        match: "match",
        other: "unconfirmed",
        assisted: "assisted",
        skip: "skipped",
      };
  for (const date of new Set([
    ...Object.keys(personal?.cycles ?? {}),
    ...Object.keys(comparison?.cycles ?? {}),
  ])) {
    const here = personal?.cycles[date],
      there = comparison?.cycles[date];
    if (same(here, there)) continue;
    const parts = [date, here?.skill ?? "—"];
    if (here?.endedAt !== there?.endedAt)
      parts.push(
        (de ? "Ende " : "End ") +
          (here?.endedAt === undefined
            ? "—"
            : new Date(here.endedAt).toISOString()),
      );
    for (const phase of ["pre", "post", "day7", "day30"] as const) {
      const marks = here?.[phase],
        compared = there?.[phase];
      if (same(marks, compared)) continue;
      if (!marks?.length) {
        parts.push(phases[phase] + " —");
        continue;
      }
      const count = marks.filter((m) => m.result === "match").length;
      const entries = marks.map((mark, i) => {
        const counterpart = compared?.[i];
        const time =
          counterpart && counterpart.at !== mark.at
            ? " " + new Date(mark.at).toISOString()
            : "";
        return labels[mark.result] + time;
      });
      parts.push(
        `${phases[phase]} ${count}/${marks.length} (${entries.join(", ")})`,
      );
    }
    values.push(parts.join(" · "));
  }
  return values;
}

// The planned duration is unrelated to a learner's manual time correction.
// Compare the affected days and grading evidence, never the full diary text.
function coachPreview(state: CoachState, other: CoachState | undefined) {
  const de = state.language === "de";
  const same = (a: unknown, b: unknown) =>
    JSON.stringify(a) === JSON.stringify(b);
  const values = personalPreview(state, other);
  if (!same(state.prefs, other?.prefs)) {
    const p = state.prefs;
    values.push(
      [
        p.goal,
        p.deadline,
        p.time,
        p.minutes + " min",
        p.available + " min",
        p.starter ? (de ? "Einstieg" : "Starter") : "",
      ]
        .filter(Boolean)
        .join(" · "),
    );
  }
  if (state.training?.timer !== other?.training?.timer)
    values.push(
      "Timer " +
        (state.training?.timer ? (de ? "an" : "on") : de ? "aus" : "off"),
    );
  function byDay(coach: CoachState | undefined) {
    const groups = new Map<string, string[]>();
    for (const a of coach?.training?.attempts ?? []) {
      if (!groups.has(a.day)) groups.set(a.day, []);
      groups
        .get(a.day)!
        .push(
          a.taskId +
            " · " +
            a.phase +
            " · " +
            a.outcome +
            (a.assisted ? (de ? " (mit Hilfe)" : " (assisted)") : ""),
        );
    }
    return groups;
  }
  const local = byDay(state),
    remote = byDay(other);
  const days = new Set([
    ...Object.keys(state.days),
    ...Object.keys(other?.days ?? {}),
    ...Object.keys(state.training?.minutes ?? {}),
    ...Object.keys(other?.training?.minutes ?? {}),
    ...local.keys(),
    ...remote.keys(),
  ]);
  for (const day of [...days].sort()) {
    const parts: string[] = [];
    const minutes = state.training?.minutes?.[day],
      entry = state.days[day];
    if (minutes !== other?.training?.minutes?.[day])
      parts.push(
        (de ? "Eingetragen " : "Recorded ") +
          (minutes === undefined ? "—" : minutes + " min"),
      );
    if (!same(entry, other?.days[day])) {
      if (entry) {
        const blocks = coachBlocks[entry.plan];
        const total = blocks.reduce((sum, item) => sum + item[1], 0);
        parts.push(
          entry.plan +
            " (" +
            total +
            " min) · " +
            (de ? "Erledigt " : "Completed ") +
            entry.done.length +
            "/" +
            blocks.length,
        );
      } else parts.push("—");
    }
    const before = local.get(day) ?? [],
      after = remote.get(day) ?? [];
    if (!same(before, after))
      parts.push(before.filter((v, i) => v !== after[i]).join(", ") || "—");
    if (parts.length) values.push(day + " · " + parts.join(" · "));
  }
  return (
    values.join(" / ") ||
    [
      state.started,
      state.prefs.goal,
      state.training?.attempts.length ?? 0,
    ].join(" · ")
  );
}

// Compare the actual disputed fields, never the connection record or the full diary.
function preview(
  keys: string[],
  local: Rows,
  remote: Rows,
): NonNullable<SyncState["conflicts"]> {
  return keys.map((k) => {
    const kind = k.endsWith(":daily-coach")
      ? "coach"
      : k.includes("draft")
        ? "draft"
        : /:(?:level|choice)$/u.test(k)
          ? "setting"
          : "practice";
    function summary(raw: string | undefined, other: string | undefined) {
      if (raw === undefined) return null;
      if (!raw.startsWith("{")) return raw.slice(0, 120);
      const data = JSON.parse(raw);
      if (kind === "coach")
        return coachPreview(data, other ? JSON.parse(other) : undefined);
      return String(
        data.answer ??
          data.transcript ??
          data.text ??
          data.level ??
          data.draft ??
          raw,
      ).slice(0, 120);
    }
    return {
      kind,
      local: summary(local.get(k), remote.get(k)),
      remote: summary(remote.get(k), local.get(k)),
    };
  });
}
async function encode(
  pair: Pair,
  language: Language,
  rows: Rows,
  route: string | null,
) {
  return sealProgress(
    pair,
    JSON.stringify({ version: 1, language, rows: [...rows], route }),
  );
}
async function decode(pair: Pair, language: Language, remote: Remote) {
  if (!remote.payload) throw Error("missing_data");
  const parsed: unknown = JSON.parse(await openProgress(pair, remote.payload));
  if (
    !isRecord(parsed) ||
    parsed.version !== 1 ||
    parsed.language !== language ||
    !(parsed.route === null || typeof parsed.route === "string")
  )
    throw Error("invalid_progress");
  const rows = readRows(parsed.rows, language);
  return { rows, route: routeFor(rows, language, parsed.route ?? "", null) };
}

export function createProgressSync(language: Language, env: Environment) {
  const key = connectionKey(language),
    { db } = env;
  const listeners = new Set<() => void>();
  let view = disconnected;
  // Keep the reviewed account in memory only. A storage event can arrive
  // after a stale tab's confirmation click, even when both tabs are open.
  let reviewedCode: string | undefined;
  // A second tab can finish an upload without changing accounts. Bind destructive
  // confirmation to both the acknowledged revision and any unacknowledged write.
  let reviewedTag: string | undefined;
  let reviewedWrite: string | undefined;
  function changedRevision(current: Connection | null) {
    return (
      current?.code !== reviewedCode ||
      current?.etag !== reviewedTag ||
      current?.pendingWrite?.digest !== reviewedWrite
    );
  }
  let running = false,
    epoch = 0;
  let waiting: {
    etag: string;
    local: Rows;
    remote: Rows;
    conflicts: string[];
  } | null = null;
  let lastLocal: Rows | null = null;
  let observed: Rows | null = null;
  // If the device refuses to remove the pairing key, do not claim unlink
  // succeeded or send further synchronization requests from this instance.
  let disconnectPending = false;
  const connection = () => readConnection(db, key);
  function set(
    status: SyncState["status"],
    current: Connection | null = connection(),
  ) {
    reviewedCode = current?.code;
    reviewedTag = current?.etag;
    reviewedWrite = current?.pendingWrite?.digest;
    view = {
      connected: !!current,
      enrolling: !!current?.creating,
      status,
      lastSync: current?.lastSync ?? null,
      recovery: !!current?.archives?.length,
      ...(status === "conflict" && waiting
        ? {
            conflicts: preview(
              waiting.conflicts,
              waiting.local,
              waiting.remote,
            ),
          }
        : {}),
      resume: current
        ? resumeLink(
            observed ?? lastLocal ?? new Map(),
            language,
            current.pendingRoute ?? current.route,
          )
        : null,
    };
    for (const listener of listeners) listener();
  }
  // Storage access can be revoked while the panel is open. Notify the UI
  // without reading the failed store again or forgetting which pairing was
  // reviewed. A retry must still check that the same revision is present.
  function reportStorageFailure() {
    view = { ...view, status: "error", resume: null };
    delete view.conflicts;
    for (const listener of listeners) listener();
  }
  function disconnect() {
    epoch++;
    try {
      if (changedRevision(connection())) {
        restore();
        return;
      }
      db.removeItem(key);
      if (db.getItem(key) !== null) throw Error("unlink_not_retained");
    } catch {
      disconnectPending = true;
      reportStorageFailure();
      return;
    }
    disconnectPending = false;
    waiting = null;
    lastLocal = null;
    observed = null;
    set("off", null);
  }
  // Capture the route synchronously, before pagehide or a failed network read.
  // Simply visiting another screen must not steal an offline draft's resume link.
  function remember() {
    if (disconnectPending) return;
    const current = connection();
    // pagehide may arrive before another tab's pairing change is delivered.
    if (!current || current.code !== reviewedCode) return;
    const rows = collectProgress(db, language);
    if (observed && sameRows(observed, rows)) return;
    const path = routeFor(
      rows,
      language,
      env.path(),
      current.pendingRoute ?? current.route,
    );
    if (path && path !== current.pendingRoute) {
      const value = JSON.stringify({ ...current, pendingRoute: path });
      try {
        db.setItem(key, value);
        if (db.getItem(key) !== value) throw Error("route_not_retained");
      } catch {
        set("error");
        return;
      }
    }
    observed = rows;
  }
  async function recovery() {
    const current = connection();
    // Only the account already reviewed in this tab may release an archive.
    if (!current?.archives?.length || current.code !== reviewedCode)
      throw Error("no_recovery");
    const keys = await pairKeys(current.code, language);
    // Export only authenticated learner rows on demand, without a key or recording.
    const copies = await Promise.all(
      current.archives.map(async (item) =>
        JSON.parse(await openProgress(keys, item)),
      ),
    );
    if (current.code !== connection()?.code) throw Error("disconnected");
    return JSON.stringify({ language, copies }, null, 2);
  }
  async function run(
    method: "create" | "join" | "sync" | "erase",
    code?: string,
    decision?: Change,
  ) {
    if (running || disconnectPending) return;
    running = true;
    const version = epoch;
    try {
      if (
        reviewedCode !== connection()?.code ||
        ((method === "erase" || decision) && changedRevision(connection()))
      ) {
        restore();
        return;
      }
      // Automatic retries only probe the old account. A fresh code requires
      // an explicit action after a verified missing result and another read.
      const restart =
        method === "create" &&
        connection()?.creating &&
        view.status === "missing";
      if (method === "create" && connection()?.creating) method = "sync";
      if (method === "sync") remember();
      let original = db.getItem(key);
      const current = connection();
      if (method === "create" || method === "join") {
        if (current) return;
      } else if (!current) {
        set("off", null);
        return;
      }
      const secret = current?.code ?? code ?? "";
      if (!/^[a-zA-Z0-9_-]{32}$/u.test(secret)) {
        set("invalid");
        return;
      }
      set("busy");
      const keys = await pairKeys(secret, language);
      const check = () => {
        if (version !== epoch || db.getItem(key) !== original)
          throw new SyncFailure("retry");
      };
      let archives = current?.archives;
      const persist = (c: Connection) => {
        const value = JSON.stringify({
          ...c,
          ...(archives?.length ? { archives } : {}),
        });
        db.setItem(key, value);
        if (db.getItem(key) !== value) throw Error("pairing_not_retained");
        original = value;
      };
      if (method === "erase" && current) {
        check();
        // A dropped create response leaves no reviewed revision to delete.
        // A sync and a new confirmation are required before erasing.
        if (current.creating) {
          set("queued");
          return;
        }
        try {
          let etag = waiting?.etag ?? current.etag;
          if (current.pendingWrite) {
            const found = await env.send(keys.bearer, { action: "read" });
            // A new remote revision still requires fresh consent before deletion.
            if (
              found.payload &&
              (await checksum(found.payload)) === current.pendingWrite?.digest
            )
              etag = found.etag;
          }
          check();
          await env.send(keys.bearer, {
            action: "delete",
            etag,
          });
        } catch (e) {
          if (!(e instanceof SyncFailure && e.status === "missing")) throw e;
        }
        check();
        disconnect();
        return;
      }
      const local = collectProgress(db, language);
      const verifyLocal = () => {
        check();
        if (!sameRows(local, collectProgress(db, language)))
          throw new SyncFailure("retry");
      };
      const localRoute = current?.pendingRoute
        ? routeFor(local, language, current.pendingRoute, null)
        : routeFor(local, language, env.path(), current?.route ?? null);
      async function enroll(enrollmentCode: string, enrollmentKeys: Pair) {
        const payload = await encode(
          enrollmentKeys,
          language,
          local,
          localRoute,
        );
        const base = await hashes(local);
        verifyLocal();
        // Store the code before the first byte leaves this device. On a timeout,
        // another launch can read the original copy with the same capability.
        persist({
          code: enrollmentCode,
          etag: "",
          base,
          route: localRoute,
          lastSync: null,
          creating: true,
        });
        const { etag } = await env.send(enrollmentKeys.bearer, {
          action: "create",
          payload,
        });
        check();
        persist({
          code: enrollmentCode,
          etag,
          base,
          route: localRoute,
          lastSync: Date.now(),
        });
        lastLocal = observed = local;
        set("ready");
      }
      if (method === "create") {
        await enroll(secret, keys);
        return;
      }
      check();
      let remote: Remote;
      try {
        remote = await env.send(keys.bearer, { action: "read" });
      } catch (error) {
        // Never recreate an established or deliberately deleted sync copy.
        if (
          !restart ||
          !code ||
          !(error instanceof SyncFailure && error.status === "missing")
        )
          throw error;
        await enroll(code, await pairKeys(code, language));
        return;
      }
      const cloud = await decode(keys, language, remote);
      let baseline = current?.base ?? {};
      // Reconcile an interrupted write only with the exact encrypted payload.
      // Any other revision is an independent change and still needs normal review.
      if (
        current?.pendingWrite &&
        remote.payload &&
        (await checksum(remote.payload)) === current.pendingWrite.digest
      ) {
        baseline = acknowledgedBase(
          await hashes(cloud.rows),
          current.pendingWrite.incoming,
          baseline,
        );
      }
      const approved =
        !!decision &&
        !!waiting &&
        waiting.etag === remote.etag &&
        sameRows(waiting.local, local);
      const choice = approved && decision !== "apply" ? decision : undefined;
      const { rows, conflicts } = await planChanges(
        local,
        cloud.rows,
        baseline,
        language,
        choice,
      );
      verifyLocal();
      const incoming = changedKeys(local, rows);
      const otherTab =
        incoming.some((k) =>
          k.startsWith("automaticity:v2:" + language + ":session"),
        ) && (await env.practiceInAnotherTab?.());
      verifyLocal();
      if (
        conflicts.length ||
        otherTab ||
        (incoming.length && env.editing() && !approved)
      ) {
        if (!current || current.creating || baseline !== current.base)
          persist({
            code: secret,
            etag: remote.etag,
            base: baseline,
            lastSync: current?.lastSync ?? null,
            route: current?.pendingRoute ?? current?.route ?? null,
          });
        waiting = { etag: remote.etag, local, remote: cloud.rows, conflicts };
        set(conflicts.length ? "conflict" : "pending");
        return;
      }
      const outgoing = !sameRows(rows, cloud.rows);
      const route = outgoing ? (localRoute ?? cloud.route) : cloud.route;
      const base = await hashes(rows);
      if (current && choice && waiting?.conflicts.length) {
        // Archive both versions before any overwrite. A quota error here leaves
        // the local and remote originals untouched, even after confirmation.
        const disputed = waiting.conflicts.map((k) => ({
          key: k,
          local: local.get(k) ?? null,
          remote: cloud.rows.get(k) ?? null,
        }));
        const sealed = await sealProgress(
          keys,
          JSON.stringify({ time: new Date().toISOString(), choice, disputed }),
        );
        verifyLocal();
        archives = [...(archives ?? []), sealed];
        persist(current);
      }
      let etag = remote.etag;
      if (outgoing) {
        const payload = await encode(keys, language, rows, route);
        const digest = await checksum(payload);
        verifyLocal();
        // Persist before sending so a closed tab cannot orphan an accepted edit.
        persist({
          code: secret,
          etag,
          base: baseline,
          route,
          lastSync: current?.lastSync ?? null,
          pendingWrite: { digest, incoming },
        });
        etag = (await env.send(keys.bearer, { action: "write", payload, etag }))
          .etag;
      }
      check();
      if (
        outgoing &&
        (!sameRows(local, collectProgress(db, language)) ||
          (incoming.length && env.editing() && !approved))
      ) {
        // Only the outgoing rows were acknowledged. A concurrent keystroke is a new local edit.
        persist({
          code: secret,
          etag,
          base: acknowledgedBase(base, incoming, baseline),
          route,
          lastSync: current?.lastSync ?? null,
        });
        throw new SyncFailure("retry");
      }
      verifyLocal();
      if (incoming.length && env.editing() && !approved)
        throw new SyncFailure("retry");
      if (incoming.length) writeChanges(db, local, rows, language);
      persist({ code: secret, etag, base, route, lastSync: Date.now() });
      lastLocal = observed = rows;
      waiting = null;
      set("ready");
      if (incoming.length) env.refresh(incoming, approved);
    } catch (error) {
      if (version !== epoch) return;
      let status: SyncState["status"] = "error";
      let retry = false;
      if (error instanceof SyncFailure) {
        if (error.status === "retry") {
          // A stale confirmation never authorizes a different revision.
          status = "error";
          retry = method === "sync";
        } else status = error.status;
      } else if (
        error instanceof TypeError ||
        (error instanceof Error && error.name === "AbortError")
      )
        status = "offline";
      else if (
        error instanceof Error &&
        (error.message === "limit" || error.name === "QuotaExceededError")
      )
        status = "limit";
      try {
        const current = connection();
        if (retry && current)
          setTimeout(() => {
            if (version === epoch) void run("sync");
          }, 1500);
        set(status, current);
      } catch {
        reportStorageFailure();
      }
    } finally {
      running = false;
    }
  }
  function changed() {
    if (disconnectPending) return false;
    try {
      return (
        db.getItem(key) !== null &&
        (!lastLocal || !sameRows(lastLocal, collectProgress(db, language)))
      );
    } catch {
      // The edit check runs before a network sync. A failed read is not
      // evidence that the on-device data is up to date.
      reportStorageFailure();
      return false;
    }
  }
  function restore() {
    waiting = null;
    lastLocal = observed = null;
    let previous: Connection | null = null;
    try {
      previous = connection();
      if (disconnectPending && previous) {
        set("error", previous);
        return;
      }
      disconnectPending = false;
      if (previous) lastLocal = observed = collectProgress(db, language);
      // Only a completed round trip merits a connected status after reload.
      set(
        previous
          ? previous.lastSync === null ||
            previous.pendingRoute ||
            previous.pendingWrite
            ? "queued"
            : "ready"
          : "off",
        previous,
      );
    } catch {
      if (previous) set("error", previous);
      else reportStorageFailure();
    }
  }
  restore();
  return {
    state: () => view,
    subscribe(fn: () => void) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    create: async () => run("create", newCode()),
    join: async (code: string) => run("join", code.trim()),
    sync: async () => run("sync"),
    erase: async () => run("erase"),
    resolve: async (choice: "local" | "remote") =>
      run("sync", undefined, choice),
    apply: async () => run("sync", undefined, "apply"),
    disconnect,
    recovery,
    remember,
    // Keep an old reveal button from reading a replacement account's secret.
    code: () => {
      try {
        return reviewedCode && connection()?.code === reviewedCode
          ? reviewedCode
          : "";
      } catch {
        reportStorageFailure();
        return "";
      }
    },
    changed,
    restore,
  };
}

const instances = new Map<Language, ReturnType<typeof createProgressSync>>();
function endpoint(language: Language) {
  const desktop =
    language === "en"
      ? "EnglishGrammarAutomaticityDesktop/"
      : "DeutschFlowDesktop/";
  const port = language === "en" ? "3202" : "3210";
  const remote =
    language === "en"
      ? "https://english-automaticity-learn.vercel.app"
      : "https://deutsch-automaticity-learn.vercel.app";
  return (
    (navigator.userAgent.includes(desktop) &&
    location.origin === "http://127.0.0.1:" + port
      ? remote
      : "") + "/api/progress-sync"
  );
}
async function request(
  language: Language,
  bearer: string,
  body: RequestBody,
): Promise<Remote> {
  const signal = new AbortController();
  const timeout = setTimeout(() => signal.abort(), 20000);
  try {
    const response = await fetch(endpoint(language), {
      method: "POST",
      headers: {
        authorization: "Bearer " + bearer,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
      credentials: "omit",
      cache: "no-store",
      redirect: "error",
      referrerPolicy: "no-referrer",
      signal: signal.signal,
    });
    if (!response.ok) {
      switch (response.status) {
        case 404:
          throw new SyncFailure("missing");
        case 409:
          throw new SyncFailure("retry");
        case 413:
          throw new SyncFailure("limit");
        default:
          throw new SyncFailure("error");
      }
    }
    const result: unknown = await response.json();
    if (body.action === "delete" && isRecord(result) && result.deleted === true)
      return { etag: body.etag };
    if (!isRecord(result) || typeof result.etag !== "string")
      throw new SyncFailure("error");
    return typeof result.payload === "string"
      ? { etag: result.etag, payload: result.payload }
      : { etag: result.etag };
  } finally {
    clearTimeout(timeout);
  }
}

// Only start in the foreground. Credential entry and opening the help panel are
// local operations. Never poll a store until the learner has explicitly paired.
export function progressSync(language: Language) {
  const existing = instances.get(language);
  if (existing) return existing;
  const db: LocalStore = {
    get length() {
      return localStorage.length;
    },
    key: (i) => localStorage.key(i),
    getItem: (k) => localStorage.getItem(k),
    setItem: (k, v) => localStorage.setItem(k, v),
    removeItem: (k) => localStorage.removeItem(k),
  };
  let touchedPath = "";
  const editing = () => {
    const active = document.activeElement;
    if (active?.closest("[data-progress-sync]")) return false;
    if (
      active?.matches("textarea,input,[contenteditable=true]") ||
      document.querySelector("[data-placement] dialog[open]")
    )
      return true;
    return location.pathname !== "/" && touchedPath === location.pathname;
  };
  const instance = createProgressSync(language, {
    db,
    send: (access, body) => request(language, access, body),
    path: () => {
      const { syncUnit, syncExercise } = document.documentElement.dataset;
      if (
        language === "de" &&
        location.pathname === "/grammatik" &&
        syncUnit &&
        syncExercise
      )
        return (
          "/grammatik?" +
          new URLSearchParams({ unit: syncUnit, exercise: syncExercise })
        );
      const studio = document.querySelector<HTMLElement>("[data-studio-topic]")
        ?.dataset.studioTopic;
      return location.pathname === "/studio" && studio
        ? "/studio?" + new URLSearchParams({ resume: studio })
        : location.pathname;
    },
    practiceInAnotherTab: async () => {
      if (location.pathname === "/practice" || !navigator.locks?.query)
        return false;
      const state = await navigator.locks.query();
      return !!state.held?.some(
        (lock) => lock.name === "automaticity-practice-" + language,
      );
    },
    editing,
    refresh(keys) {
      if (
        !document.querySelector("[data-progress-sync]") ||
        keys.some((k) => k.startsWith("legacy:"))
      ) {
        if (document.querySelector("[data-progress-sync] details[open]"))
          location.hash = "progress-sync";
        location.reload();
        return;
      }
      for (const key of keys)
        window.dispatchEvent(
          new StorageEvent("storage", { key, newValue: db.getItem(key) }),
        );
      window.dispatchEvent(new Event("automaticity-history-updated"));
      window.dispatchEvent(new Event("automaticity-choice-updated"));
    },
  });
  instances.set(language, instance);
  try {
    db.getItem(connectionKey(language));
    if (!window.isSecureContext || !crypto.subtle) throw Error("unsupported");
  } catch {
    const blocked: SyncState = { ...disconnected, status: "unsupported" };
    instance.state = () => blocked;
    return instance;
  }
  let timer: number | undefined;
  const auto = (onlyDirty = false) => {
    const { connected, status } = instance.state();
    // A closing tab cannot wait for an in-flight read before saving its route.
    if (
      connected &&
      onlyDirty &&
      ["busy", "conflict", "pending", "missing"].includes(status)
    ) {
      try {
        instance.remember();
      } catch {
        /* The next visible sync reports storage failures. */
      }
    }
    if (
      !connected ||
      status === "busy" ||
      status === "missing" ||
      status === "conflict" ||
      status === "pending"
    )
      return;
    if (!onlyDirty || instance.changed()) void instance.sync();
  };
  const change = (e: Event) => {
    if (
      !instance.state().connected ||
      (e.target instanceof Element && e.target.closest("[data-progress-sync]"))
    )
      return;
    if (e.type === "input" || e.type === "change" || e.type === "click")
      touchedPath = location.pathname;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => auto(true), 1000);
  };
  const wake = () => auto();
  document.addEventListener(
    "close",
    () => {
      if (instance.state().status === "pending" && !editing())
        void instance.sync();
    },
    true,
  );
  document.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a[href]"))
      touchedPath = "";
  });
  window.addEventListener("popstate", () => {
    touchedPath = "";
  });
  for (const event of [
    "click",
    "input",
    "change",
    "automaticity-history-updated",
    "automaticity-choice-updated",
  ])
    document.addEventListener(event, change, true);
  document.addEventListener("visibilitychange", () => auto(document.hidden));
  window.addEventListener("pagehide", () => auto(true));
  window.addEventListener("online", wake);
  window.addEventListener("focus", wake);
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      instance.restore();
      wake();
    }
  });
  window.addEventListener("storage", (e) => {
    if (!e.isTrusted) return;
    if (e.key === connectionKey(language) || e.key === null) instance.restore();
    else change(e);
  });
  window.setInterval(() => {
    if (!document.hidden) wake();
  }, 45000);
  function showNotice() {
    const { status } = instance.state();
    const id = "progress-sync-notice";
    document.getElementById(id)?.remove();
    if (
      !["pending", "conflict"].includes(status) ||
      document.querySelector("[data-progress-sync]")
    )
      return;
    const link = document.createElement("a");
    link.href = "/#progress-sync";
    link.id = id;
    link.textContent =
      language === "en"
        ? "Review changes from another device"
        : "Änderungen von einem anderen Gerät prüfen";
    link.style.cssText =
      "position:fixed;bottom:calc(12px + env(safe-area-inset-bottom));inset-inline-end:12px;max-width:min(23rem,85vw);z-index:500;padding:12px 16px;background:#113f42;color:white;font:600 16px/1.35 system-ui;border-radius:12px;box-shadow:0 2px 12px #0003";
    document.body.appendChild(link);
  }
  instance.subscribe(showNotice);
  wake();
  return instance;
}
