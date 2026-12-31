import { expect, test } from "bun:test";
import { pausedTaskIds } from "./learner-feedback-panel";

test("R40 offline practice cancels pending status reads and rechecks pauses on reconnect", async () => {
  const saved = new Map(
    ["window", "fetch", "navigator"].map(
      (key) => [key, Object.getOwnPropertyDescriptor(globalThis, key)] as const,
    ),
  );
  const host = new EventTarget();
  const connection = { onLine: true };
  const calls: string[] = [];
  const signals: AbortSignal[] = [];
  let blocked = "/api/learner-feedback";
  const disconnect = () => {
    connection.onLine = false;
    host.dispatchEvent(new Event("offline"));
  };
  try {
    Object.defineProperties(globalThis, {
      window: { configurable: true, value: host },
      navigator: { configurable: true, value: connection },
      fetch: {
        configurable: true,
        value: async (url: string, { signal }: { signal: AbortSignal }) => {
          calls.push(url);
          if (url === blocked) {
            signals.push(signal);
            return new Promise<Response>((_, reject) => {
              signal.addEventListener(
                "abort",
                () => reject(new Error("offline")),
                { once: true },
              );
            });
          }
          return Response.json(
            url.includes("?paused=")
              ? { paused: [url.slice(-2) + ".under-review", 42] }
              : { available: true },
          );
        },
      },
    });

    const pending = pausedTaskIds("en");
    expect(pausedTaskIds("en")).toBe(pending);
    expect(calls).toEqual(["/api/learner-feedback"]);
    disconnect();
    expect(signals[0]?.aborted).toBe(true);
    expect((await pending).size).toBe(0);
    expect((await pausedTaskIds("de")).size).toBe(0);
    expect(calls).toHaveLength(1);

    connection.onLine = true;
    blocked = "/api/learner-feedback?paused=de";
    expect([...(await pausedTaskIds("en"))]).toEqual(["en.under-review"]);
    const list = pausedTaskIds("de");
    await Promise.resolve();
    expect(calls.at(-1)).toBe(blocked);
    disconnect();
    expect(signals[1]?.aborted).toBe(true);
    expect((await list).size).toBe(0);
    // A confirmed pause remains effective, including while offline.
    expect((await pausedTaskIds("en")).has("en.under-review")).toBe(true);
    connection.onLine = true;
    blocked = "";
    expect([...(await pausedTaskIds("de"))]).toEqual(["de.under-review"]);
    expect((await pausedTaskIds("de")).has("de.under-review")).toBe(true);
    expect(calls).toHaveLength(5);
  } finally {
    disconnect();
    for (const [key, descriptor] of saved) {
      if (descriptor) Object.defineProperty(globalThis, key, descriptor);
      else Reflect.deleteProperty(globalThis, key);
    }
  }
});
