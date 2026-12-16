import { expect, it } from "bun:test";
import { personalAI } from "./personal-ai";

it("keeps personal credentials off unencrypted network origins and reserves at most three confirmed attempts", async () => {
  const restore = new Map<string, PropertyDescriptor | undefined>();
  function stub(name: string, value: unknown) {
    if (!restore.has(name))
      restore.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
    Object.defineProperty(globalThis, name, { value, configurable: true });
  }
  const fake = "sk-proj-synthetic-only-not-a-real-credential";
  const storage = new Map<string, string>();
  const methods: string[] = [];
  let permitted = true;
  try {
    stub("isSecureContext", false);
    stub("sessionStorage", {
      getItem: (k: string) => storage.get(k) ?? null,
      setItem: (k: string, v: string) => storage.set(k, v),
      removeItem: (k: string) => storage.delete(k),
    });
    stub("fetch", async (_url: string, options: RequestInit) => {
      methods.push(options.method ?? "GET");
      if (options.method === "PUT")
        return Response.json({
          proof: "a".repeat(64),
          remaining: 3,
          expires: Date.now() + 3600000,
        });
      if (options.method === "POST")
        return Response.json({ text: "synthetic" });
      return Response.json({ connected: true, remaining: 3 });
    });
    await expect(personalAI.connect(fake)).rejects.toThrow("secure");
    expect(methods).toEqual([]);
    stub("isSecureContext", true);
    await personalAI.connect(fake);
    expect(methods).toEqual(["PUT", "GET"]);
    expect([...storage.values()].join("")).not.toContain(fake);
    const revoked = personalAI.review({}, () => permitted);
    permitted = false;
    await revoked;
    expect(methods).not.toContain("POST");
    const first = personalAI.review({}, () => true);
    await personalAI.review({}, () => true);
    await first;
    expect(methods.filter((m) => m === "POST")).toHaveLength(1);
    for (let i = 0; i < 5; i++) await personalAI.review({}, () => true);
    expect(methods.filter((m) => m === "POST")).toHaveLength(3);
    await personalAI.disconnect();
    expect(storage.size).toBe(0);
    expect(personalAI.info()).toBeNull();
  } finally {
    for (const [k, d] of restore) {
      if (d) Object.defineProperty(globalThis, k, d);
      else Reflect.deleteProperty(globalThis, k);
    }
  }
});
