import { expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const products = [
  {
    path: "Apps/English/English-Automaticity/apps/web/public/sw.js",
    prefix: "english-automaticity-",
  },
  {
    path: "Apps/Deutsch/Deutsch-Automaticity/apps/web/public/sw.js",
    prefix: "deutschflow-",
  },
];

for (const product of products) {
  test(`${product.prefix} keeps API and external traffic outside the cache`, async () => {
    const handlers: Record<
      string,
      (event: {
        request: Request;
        respondWith: (response: unknown) => void;
      }) => void
    > = {};
    vm.runInNewContext(await readFile(product.path, "utf8"), {
      URL,
      self: {
        location: { origin: "https://app.example" },
        addEventListener: (name: string, callback: (event: never) => void) => {
          handlers[name] = callback as (typeof handlers)[string];
        },
      },
    });
    for (const request of [
      // Offline devices must not be offered a stale update or an expired pilot.
      new Request("https://app.example/release-manifest.json"),
      new Request("https://app.example/learning-core/scheduler-pilot-en.json"),
      new Request("https://app.example/learning-core/scheduler-pilot-de.json"),
      new Request("https://app.example/api/health"),
      new Request("https://app.example/api/v1/evaluate"),
      new Request("https://external.example/asset"),
      new Request("https://app.example/practice", { method: "POST" }),
    ]) {
      let intercepted = false;
      handlers.fetch!({
        request,
        respondWith() {
          intercepted = true;
        },
      });
      expect(intercepted).toBe(false);
    }
  });

  test(`${product.prefix} activation preserves unrelated caches and the current release`, async () => {
    const handlers: Record<
      string,
      (event: { waitUntil: (promise: Promise<unknown>) => void }) => void
    > = {};
    const deleted: string[] = [];
    const source = await readFile(product.path, "utf8");
    const current = source.match(/const CACHE = "([^"]+)"/)![1]!;
    vm.runInNewContext(source, {
      self: {
        addEventListener: (name: string, callback: (event: never) => void) => {
          handlers[name] = callback as (typeof handlers)[string];
        },
        clients: { claim: async () => undefined },
      },
      caches: {
        keys: async () => [current, `${product.prefix}old`, "other-app"],
        delete: async (key: string) => {
          deleted.push(key);
          return true;
        },
      },
    });
    let completion: Promise<unknown> | undefined;
    handlers.activate!({
      waitUntil(promise) {
        completion = promise;
      },
    });
    await completion;
    expect(deleted).toEqual([`${product.prefix}old`]);
  });
  test(`${product.prefix} preserves offline route identity with lesson parameters`, async () => {
    const handlers: Record<
      string,
      (event: {
        request: {
          url: string;
          method: string;
          mode: string;
          headers: Headers;
        };
        respondWith: (response: Promise<Response>) => void;
      }) => void
    > = {};
    const offline = product.prefix.startsWith("english")
      ? "/offline"
      : "/offline.html";
    const cachedRoutes = new Set([
      "/practice",
      "/coach",
      product.prefix.startsWith("english") ? "/grammar" : "/grammatik",
      product.prefix.startsWith("english") ? "/daily" : "/heute",
    ]);
    const source = await readFile(product.path, "utf8");
    const current = source.match(/const CACHE = "([^"]+)"/)![1]!;
    vm.runInNewContext(source, {
      URL,
      Response,
      self: {
        location: { origin: "https://app.example" },
        addEventListener: (
          name: string,
          handler: (typeof handlers)[string],
        ) => {
          handlers[name] = handler;
        },
      },
      fetch: async () => {
        throw new Error("offline");
      },
      caches: {
        match: async () => new Response("partial update"),
        open: async (name: string) => {
          expect(name).toBe(current);
          return {
            match: async (query: string | Request) => {
              if (typeof query === "string")
                return cachedRoutes.has(query) || query === offline
                  ? new Response(query)
                  : undefined;
              if (new URL(query.url).pathname === "/app.js")
                return new Response("current JS");
              return undefined;
            },
          };
        },
      },
    });
    for (const route of [...cachedRoutes, "/unknown", "/app.js"]) {
      let response: Promise<Response> | undefined;
      handlers.fetch!({
        request: {
          url: `https://app.example${route}?topic=New&level=A2`,
          method: "GET",
          mode: route === "/app.js" ? "cors" : "navigate",
          headers: new Headers(),
        },
        respondWith: (value) => {
          response = value;
        },
      });
      expect(await (await response!).text()).toBe(
        route === "/app.js"
          ? "current JS"
          : route === "/unknown"
            ? offline
            : route,
      );
    }
  });

  test(`${product.prefix} keeps successful downloads usable when runtime caching is unavailable`, async () => {
    type FetchEvent = {
      request: Request;
      respondWith: (response: Promise<Response>) => void;
      waitUntil: (promise: Promise<unknown>) => void;
    };
    const source = await readFile(product.path, "utf8");
    for (const mode of [
      "normal",
      "partial",
      "vary",
      "blocked",
      "full",
      "offline",
    ]) {
      let serve: ((event: FetchEvent) => void) | undefined;
      let writes = 0;
      const background: Promise<unknown>[] = [];
      vm.runInNewContext(source, {
        URL,
        Response,
        self: {
          location: { origin: "https://app.example" },
          addEventListener(name: string, handler: (event: FetchEvent) => void) {
            if (name === "fetch") serve = handler;
          },
        },
        fetch: async () => {
          if (mode === "offline") throw Error("offline");
          return new Response("download", {
            status: mode === "partial" ? 206 : 200,
            headers: mode === "vary" ? { Vary: "*" } : {},
          });
        },
        caches: {
          open: async () => {
            if (mode === "blocked" || mode === "offline")
              throw new DOMException("Unavailable", "SecurityError");
            return {
              put: async () => {
                writes++;
                if (mode === "full")
                  throw new DOMException("Full", "QuotaExceededError");
              },
            };
          },
        },
      });
      const request = new Request("https://app.example/extra");
      if (mode === "offline")
        Object.defineProperty(request, "mode", { value: "navigate" });
      let result: Promise<Response> | undefined;
      serve!({
        request,
        respondWith(value) {
          result = value;
        },
        waitUntil(value) {
          background.push(value);
        },
      });
      const response = await result!;
      expect(response.status).toBe(
        mode === "offline" ? 503 : mode === "partial" ? 206 : 200,
      );
      if (mode !== "offline") expect(await response.text()).toBe("download");
      else expect((await response.text()).length).toBeGreaterThan(10);
      await Promise.all(background);
      expect(writes).toBe(mode === "normal" || mode === "full" ? 1 : 0);
    }
  });
  test(`${product.prefix} never overwrites installed HTML with flight data or a page from a later build`, async () => {
    const handlers: Record<
      string,
      (event: {
        request: Request;
        respondWith: (response: Promise<Response>) => void;
        waitUntil: (promise: Promise<unknown>) => void;
      }) => void
    > = {};
    let writes = 0;
    const pending: Promise<unknown>[] = [];
    vm.runInNewContext(await readFile(product.path, "utf8"), {
      URL,
      Response,
      self: {
        location: { origin: "https://app.example" },
        addEventListener: (
          name: string,
          handler: (typeof handlers)[string],
        ) => {
          handlers[name] = handler;
        },
      },
      fetch: async (request: Request) =>
        request.url.endsWith("/studio")
          ? new Response('<script src="/_next/static/missing.js"></script>', {
              headers: { "content-type": "text/html" },
            })
          : new Response("flight", {
              headers: { "content-type": "text/x-component" },
            }),
      caches: {
        open: async () => ({
          put: async () => {
            writes++;
          },
        }),
      },
    });
    for (const path of ["/other", "/studio"])
      handlers.fetch!({
        request: new Request("https://app.example" + path),
        respondWith: (value) => pending.push(value),
        waitUntil: (value) => pending.push(value),
      });
    await Promise.all(pending);
    expect(writes).toBe(0);
  });
}

test("English manual update keeps the skip-waiting operation alive", async () => {
  const handlers: Array<
    (event: {
      data: { type: string };
      waitUntil(p: Promise<unknown>): void;
    }) => void
  > = [];
  let requested = false;
  vm.runInNewContext(await readFile(products[0]!.path, "utf8"), {
    self: {
      addEventListener(name: string, handler: (typeof handlers)[number]) {
        if (name === "message") handlers.push(handler);
      },
      skipWaiting: async () => {
        requested = true;
      },
    },
  });
  const pending: Promise<unknown>[] = [];
  for (const handler of handlers)
    handler({
      data: { type: "SKIP_WAITING" },
      waitUntil(p) {
        pending.push(p);
      },
    });
  expect(requested).toBe(true);
  expect(pending).toHaveLength(1);
  await Promise.all(pending);
});
