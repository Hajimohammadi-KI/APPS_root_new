import { expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import vm from "node:vm";

const origin = "https://app.example";
const href = (path: string) => new URL(path, origin).href;
const products = [
  ["en", "Apps/English/English-Automaticity/apps/web/public/sw.js", "PRECACHE"],
  ["de", "Apps/Deutsch/Deutsch-Automaticity/apps/web/public/sw.js", "CORE"],
] as const;

for (const [language, path, list] of products) {
  // Nur künstliche Serverantworten und Cache-Namen im isolierten VM-Kontext.
  async function harness(releases: string[], repair = false, priorSameRelease = false) {
    type Entry = Map<string, Response>;
    const cacheStore = new Map<string, Entry>();
    const source = await readFile(path, "utf8");
    const releaseName = source.match(/const CACHE = "([^"]+)"/)![1]!;
    const release = releaseName.split("-").pop()!;
    const stage = releaseName + "-install-stage";
    const previous = releaseName.substring(0, releaseName.lastIndexOf("-")) + "-old";
    const old = new Map([[href("/previous"), new Response("prior release")]]);
    cacheStore.set(previous, old);
    let markerReads = 0;
    let assetReads = 0;
    let failPromotion = false;
    let failDownload = false;
    const context = vm.createContext({
      URL, Request, Response,
      self: { location: { origin }, addEventListener() {} },
      caches: {
        has: async (name: string) => cacheStore.has(name),
        delete: async (name: string) => cacheStore.delete(name),
        open: async (name: string) => {
          if (!cacheStore.has(name)) cacheStore.set(name, new Map());
          const files = cacheStore.get(name)!;
          return {
            keys: async () => [...files.keys()].map((url) => new Request(url)),
            match: async (key: string) => files.get(href(key))?.clone(),
            delete: async (key: string) => files.delete(href(key)),
            put: async (key: string, value: Response) => {
              if (failPromotion && name === releaseName && key.includes("practice.js"))
                throw Error("synthetic quota");
              files.set(href(key), value.clone());
            },
          };
        },
      },
      fetch: async (url: string, init: RequestInit) => {
        expect(init.credentials).toBe("omit");
        expect(init.redirect).toBe("error");
        const p = new URL(url).pathname;
        if (p === "/web-release.json") {
          expect(init.cache).toBe("no-store");
          const selected = releases[markerReads++] ?? release;
          return Response.json({ release: selected === "same" ? release : selected, language });
        }
        assetReads++;
        if (failDownload && p.endsWith("practice.js"))
          return new Response("broken", { status: 500 });
        const ext = p.split(".").pop()!;
        const mime = ({
          js: "application/javascript", css: "text/css", png: "image/png",
          svg: "image/svg+xml", json: "application/json", webmanifest: "application/manifest+json",
        } as Record<string, string>)[ext] ?? "text/html";
        return new Response(mime === "text/html" ? '<script src="/_next/static/release.js"></script>' : "fixture",
          { headers: { "content-type": mime } });
      },
    });
    const paths = vm.runInContext(source + "\n;" + list, context) as string[];
    if (repair || priorSameRelease) {
      // Eine Lücke im aktiven Cache, aber alle anderen Dateien bleiben erhalten.
      const current: Entry = new Map();
      for (const p of [...paths, "/_next/static/release.js"]) {
        if (!repair || p !== "/learning-core/practice.js")
          current.set(href(p), new Response('<script src="/_next/static/release.js"></script>'));
      }
      cacheStore.set(releaseName, current);
    }
    return {
      releaseName, stage, previous, old, cacheStore,
      counts: () => ({ markers: markerReads, assets: assetReads }),
      run: () => vm.runInContext("installApp(" + repair + ")", context) as Promise<void>,
      ready: () => vm.runInContext("lessonCacheReady()", context) as Promise<boolean>,
      failPromotion: () => { failPromotion = true; },
      failDownload: () => { failDownload = true; },
    };
  }

  for (const [when, markers] of [
    ["before", ["next"]],
    ["during", ["same", "next"]],
    ["after promotion", ["same", "same", "next"]],
  ] as const) {
    test(language + " rejects release change " + when + " install", async () => {
      const fx = await harness([...markers]);
      await expect(fx.run()).rejects.toThrow("Release changed");
      expect(await fx.ready()).toBeFalse();
      expect(fx.cacheStore.has(fx.releaseName)).toBeFalse();
      expect(fx.cacheStore.has(fx.stage)).toBeFalse();
      expect(await fx.cacheStore.get(fx.previous)!.get(href("/previous"))!.text()).toBe("prior release");
      expect(fx.counts().markers).toBe(markers.length);
      expect(fx.counts().assets > 0).toBe(when !== "before");
    });
  }

  test(language + " complete same-release install is ready; old cache survives until activation", async () => {
    const fx = await harness(["same","same","same"]);
    await fx.run();
    expect(await fx.ready()).toBeTrue();
    expect(fx.cacheStore.has(fx.stage)).toBeFalse();
    expect(fx.cacheStore.has(fx.previous)).toBeTrue();
    expect(fx.counts().markers).toBe(3);
  });

  for (const fault of ["download", "quota"] as const) {
    test(language + " failed " + fault + " cannot leave a ready partial cache", async () => {
      const fx = await harness(["same","same","same"]);
      fault === "download" ? fx.failDownload() : fx.failPromotion();
      await expect(fx.run()).rejects.toThrow();
      expect(await fx.ready()).toBeFalse();
      expect(fx.cacheStore.has(fx.releaseName)).toBeFalse();
      expect(fx.cacheStore.has(fx.stage)).toBeFalse();
      expect(fx.cacheStore.has(fx.previous)).toBeTrue();
    });
  }

  test(language + " an existing same-release cache survives a failed replacement", async () => {
    const fx = await harness(["same","same","next"], false, true);
    const snapshot = [...fx.cacheStore.get(fx.releaseName)!.keys()].sort();
    await expect(fx.run()).rejects.toThrow("Release changed");
    expect(await fx.ready()).toBeTrue();
    expect([...fx.cacheStore.get(fx.releaseName)!.keys()].sort()).toEqual(snapshot);
    expect(await fx.cacheStore.get(fx.releaseName)!.get(href("/learning-core/practice.js"))!.text()).toContain("<script");
  });

  test(language + " repair rolls back only its added files if release changes after promotion", async () => {
    const fx = await harness(["same","same","next"], true);
    const previous = [...fx.cacheStore.get(fx.releaseName)!.keys()].sort();
    await expect(fx.run()).rejects.toThrow("Release changed");
    expect(await fx.ready()).toBeFalse();
    expect([...fx.cacheStore.get(fx.releaseName)!.keys()].sort()).toEqual(previous);
    expect(fx.cacheStore.has(fx.previous)).toBeTrue();
  });
}

for (const [language,path] of products) {
  test(language + " online visits cannot replace a coherent installed lesson or cache a release marker",async()=>{
    type FetchHandler = (event: {request:Request;respondWith(p:Promise<Response>):void;waitUntil(p:Promise<unknown>):void})=>void;
    let handler: FetchHandler;
    let writes = 0;
    vm.runInNewContext(await readFile(path,"utf8"),{
      URL, Request, Response,
      self:{location:{origin},addEventListener(name:string,fn:FetchHandler){if(name==="fetch") handler=fn}},
      fetch:async()=>new Response("new release",{headers:{"content-type":"text/javascript"}}),
      caches:{open:async()=>({put:async()=>{writes++}})},
    });
    const check = async(requestPath:string)=>{
      const pending:Promise<unknown>[]=[];
      let intercepted=false;
      handler!({request:new Request(href(requestPath)),respondWith(p){intercepted=true;pending.push(p)},waitUntil(p){pending.push(p)}});
      for(let i=0;i<pending.length;i++) await pending[i];
      return intercepted;
    };
    for(const p of ["/practice?level=A1",language==="en"?"/grammar":"/grammatik","/learning-core/practice.js","/learning-core/curriculum-"+language+".json"])
      expect(await check(p)).toBeTrue();
    expect(await check("/web-release.json")).toBeFalse();
    expect(writes).toBe(0);
    // Ein zusätzliches öffentliches Asset bleibt normal online abrufbar.
    expect(await check("/_next/static/other-test.js")).toBeTrue();
    expect(writes).toBe(1);
  });
}
