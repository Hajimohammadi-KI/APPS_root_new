import { isRecord, type Language } from "./automaticity/contracts";
import type { LocalStore } from "./automaticity/storage";
import {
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
};
export const connectionKey = (language: Language) =>
  `study-pair:secret:v1:${language}`;
interface Connection {
  code: string;
  base: Baseline;
  lastSync: number | null;
  route: string | null;
  etag: string;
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
class SyncFailure extends Error {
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
  let running = false,
    epoch = 0;
  let waiting: { etag: string; local: Rows } | null = null;
  let lastLocal: Rows | null = null;
  const connection = () => readConnection(db, key);
  function set(
    status: SyncState["status"],
    current: Connection | null = connection(),
  ) {
    view = {
      connected: !!current,
      status,
      lastSync: current?.lastSync ?? null,
      resume: current
        ? resumeLink(lastLocal ?? new Map(), language, current.route)
        : null,
    };
    for (const listener of listeners) listener();
  }
  function disconnect() {
    epoch++;
    db.removeItem(key);
    waiting = null;
    lastLocal = null;
    set("off", null);
  }
  async function run(
    method: "create" | "join" | "sync" | "erase",
    code?: string,
    decision?: Change,
  ) {
    if (running) return;
    running = true;
    const version = epoch;
    try {
      const original = db.getItem(key);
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
      const persist = (c: Connection) => db.setItem(key, JSON.stringify(c));
      if (method === "erase" && current) {
        check();
        try {
          await env.send(keys.bearer, {
            action: "delete",
            etag: waiting?.etag ?? current.etag,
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
      const localRoute = routeFor(
        local,
        language,
        env.path(),
        current?.route ?? null,
      );
      if (method === "create") {
        const payload = await encode(keys, language, local, localRoute);
        const base = await hashes(local);
        verifyLocal();
        const { etag } = await env.send(keys.bearer, {
          action: "create",
          payload,
        });
        check();
        try {
          persist({
            code: secret,
            etag,
            base,
            route: localRoute,
            lastSync: Date.now(),
          });
        } catch (error) {
          await env
            .send(keys.bearer, { action: "delete", etag })
            .catch(() => undefined);
          throw error;
        }
        lastLocal = local;
        set("ready");
        return;
      }
      check();
      const remote = await env.send(keys.bearer, { action: "read" });
      const cloud = await decode(keys, language, remote);
      const approved =
        !!decision &&
        !!waiting &&
        waiting.etag === remote.etag &&
        sameRows(waiting.local, local);
      const choice = approved && decision !== "apply" ? decision : undefined;
      const { rows, conflicts } = await planChanges(
        local,
        cloud.rows,
        current?.base ?? {},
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
        if (!current)
          persist({
            code: secret,
            etag: remote.etag,
            base: {},
            lastSync: null,
            route: null,
          });
        waiting = { etag: remote.etag, local };
        set(conflicts.length ? "conflict" : "pending");
        return;
      }
      const outgoing = !sameRows(rows, cloud.rows);
      const route = outgoing ? (localRoute ?? cloud.route) : cloud.route;
      const base = await hashes(rows);
      let etag = remote.etag;
      if (outgoing) {
        const payload = await encode(keys, language, rows, route);
        verifyLocal();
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
        const acknowledged = { ...base };
        for (const k of incoming) {
          const old = current?.base[k];
          if (old === undefined) delete acknowledged[k];
          else acknowledged[k] = old;
        }
        persist({
          code: secret,
          etag,
          base: acknowledged,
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
      lastLocal = rows;
      waiting = null;
      set("ready");
      if (incoming.length) env.refresh(incoming, approved);
    } catch (error) {
      if (version !== epoch) return;
      let status: SyncState["status"] = "error";
      if (error instanceof SyncFailure) {
        if (error.status === "retry") {
          // A stale confirmation never authorizes a different revision.
          status = "error";
          if (method === "sync" && db.getItem(key))
            setTimeout(() => {
              if (version === epoch) void run("sync");
            }, 1500);
        } else status = error.status;
      } else if (error instanceof TypeError) status = "offline";
      else if (
        error instanceof Error &&
        (error.message === "limit" || error.name === "QuotaExceededError")
      )
        status = "limit";
      try {
        set(status);
      } catch {
        set("error", null);
      }
    } finally {
      running = false;
    }
  }
  function changed() {
    try {
      return (
        db.getItem(key) !== null &&
        (!lastLocal || !sameRows(lastLocal, collectProgress(db, language)))
      );
    } catch {
      return false;
    }
  }
  function restore() {
    waiting = null;
    lastLocal = null;
    let previous: Connection | null = null;
    try {
      previous = connection();
      if (previous) lastLocal = collectProgress(db, language);
      set(previous ? "ready" : "off", previous);
    } catch {
      set("error", previous);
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
    code: () => connection()?.code ?? "",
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
      ? "https://english-grammar-automaticity-pwa.vercel.app"
      : "https://deutschflow-grammar.vercel.app";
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
