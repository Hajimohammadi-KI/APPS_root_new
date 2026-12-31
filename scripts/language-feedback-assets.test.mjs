import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
// Exercise the actual ungraded preview guard without the page, storage
// or a network. Neither mixed English nor a bare fragment is sufficient.
test("conditional German drafts can keep a local preview", () => {
  const runtime = readFileSync(
    new URL(
      "../Apps/Deutsch/Deutsch-Automaticity/apps/web/public/replacements/de/grammar-runtime.js",
      import.meta.url,
    ),
    "utf8",
  );
  const start = runtime.indexOf("const thesisSubject =");
  const end = runtime.indexOf("const answerLanguageFeedback =", start);
  expect(start).toBeGreaterThan(-1);
  expect(end).toBeGreaterThan(start);
  const recognizes = runInNewContext(
    runtime.slice(start, end) + "\nhasGermanStructure",
  );
  for (const draft of [
    "Wenn mann viel lernt, hat mann Erfolg.",
    "Wenn man viel lernt, hat man Erfolg.",
    "Wenn man früh kommt, kann man helfen.",
    "Wenn man hier wohnt, muss man pünktlich sein.",
  ])
    expect(recognizes(draft)).toBe(true);
  for (const draft of [
    "Wenn man",
    "Wenn man this is English, hat man Erfolg.",
    "Wenn man viel lernt, you can learn.",
    "Wenn man viel lernt, hat man موفقیت.",
  ])
    expect(recognizes(draft)).toBe(false);
});
test("German repairs preserve word order, location, punctuation and unrelated clauses", () => {
  const script = readFileSync(
    new URL(
      "../Apps/Deutsch/Deutsch-Automaticity/apps/web/public/replacements/de/grammar-runtime.js",
      import.meta.url,
    ),
    "utf8",
  );
  const section = (start, end) => {
    const pos = script.indexOf(start);
    expect(pos).toBeGreaterThan(-1);
    expect(script.indexOf(end, pos)).toBeGreaterThan(pos);
    return script.slice(pos, script.indexOf(end, pos));
  };
  const { closed, open } = runInNewContext(
    section("const localClosedFeedback =", "const closedAnswerCheck =") +
      section("const localEsGibtFeedback =", "let progress =") +
      "({ closed: localClosedFeedback, open: localEsGibtFeedback })",
    {
      normalize: (s) => s.trim().toLowerCase(),
      localizedMessage: (m) => m.Deutsch,
      escapeHtml: (s) => s,
    },
  );
  for (const [input, output] of [
    [
      "Es gibt ein Supermarkt in meiner Straße.",
      "Es gibt einen Supermarkt in meiner Straße.",
    ],
    [
      "In meiner Straße gibt es eine Supermarkt!",
      "In meiner Straße gibt es einen Supermarkt!",
    ],
    ["Gibt es ein Supermarkt in Bonn?", "Gibt es einen Supermarkt in Bonn?"],
    [
      "In meine Straße gibt es einen Supermarkt.",
      "In meiner Straße gibt es einen Supermarkt.",
    ],
    [
      "Es gibt eine Spermarket im Strasse.",
      "Es gibt einen Supermarkt in der Straße.",
    ],
    [
      "Es gibt einen Supermarkt im Straße.",
      "Es gibt einen Supermarkt in der Straße.",
    ],
    [
      "In der Nähe gibt es ein Supermarkt und ein Café.",
      "In der Nähe gibt es einen Supermarkt und ein Café.",
    ],
  ]) {
    for (const check of [open, closed]) {
      const issue = check(input, "Es gibt einen Supermarkt in Berlin.");
      expect(issue?.corrected).toBe(output);
      expect(issue.points.length).toBeGreaterThan(0);
      expect(check(output)).toBeNull();
    }
  }
  for (const answer of [
    "Es gibt ein Supermarktgebäude in Köln.",
    "Es gibt ein Supermarkt-Angebot.",
    "Es gibt einen Supermarkt und ein Kino.",
    "Gibt es ein Problem mit dem Supermarkt?",
    "Es gibt eine Apotheke in meiner Straße.",
    "Es gibt ein Café im Straßenviertel.",
  ]) {
    expect(open(answer)).toBeNull();
    expect(closed(answer)).toBeNull();
  }
  expect(closed("Ich sehe der Mann heute.").corrected).toBe(
    "Ich sehe den Mann heute.",
  );
  expect(closed("Ich gebe der Mann dem Buch zurück!").corrected).toBe(
    "Ich gebe dem Mann das Buch zurück!",
  );
  expect(
    open("Ich weiß, dass es in meiner Stadt viele Parks gibt."),
  ).toBeNull();
  expect(open("In meiner Stadt viele Parks!").corrected).toBe(
    "In meiner Stadt gibt es viele Parks!",
  );
});

for (const app of [
  "English/English-Automaticity",
  "Deutsch/Deutsch-Automaticity",
]) {
  const origin = "https://app.example";
  const de = app.startsWith("Deutsch");
  const pages = [
    "/",
    "/coach",
    "/studio",
    de ? "/einstellungen" : "/settings",
    "/support",
    ...(de
      ? [
          "/fortschritt",
          "/fehler",
          "/wiederholungen",
          "/ressourcen",
          "/audio",
          "/fertigkeiten",
        ]
      : [
          "/progress",
          "/errors",
          "/offline",
          "/resources",
          "/flashcards",
          "/integrated-skills",
          "/library",
        ]),
    "/privacy",
  ];
  const chunkFor = (path) =>
    "/_next/static/chunks/" + (path.slice(1) || "home") + ".js";

  async function install(overrides = new Map(), cached = []) {
    const listeners = new Map();
    const pending = [];
    const key = (url) => new URL(url, origin).href.slice(origin.length);
    const marker = JSON.parse(
      readFileSync(
        new URL(
          `../Apps/${app}/apps/web/public/web-release.json`,
          import.meta.url,
        ),
        "utf8",
      ),
    );
    const current =
      (de ? "deutschflow-web-" : "english-automaticity-web-") + marker.release;
    const staging = current + "-install-stage";
    const stores = new Map();
    async function fetchAsset(request) {
      const file = key(request);
      if (overrides.has(file)) return overrides.get(file);
      if (file === "/web-release.json") return Response.json(marker);
      const html =
        '<link href="/_next/static/css/coach.css?b=1&amp;v=2" rel="stylesheet"><script src="' +
        chunkFor(file) +
        '"></script><script src="/_next/static/../../staff/not-public.js"></script><link href="/staff/private.css"><script src="https://outside.example/script.js"></script>';
      const path = file.split("?")[0];
      const types = {
        js: "application/javascript",
        css: "text/css",
        json: "application/json",
        svg: "image/svg+xml",
        png: "image/png",
        webmanifest: "application/manifest+json",
      };
      return new Response(pages.includes(file) ? html : "fixture", {
        headers: {
          "content-type": types[path.split(".").pop()] ?? "text/html",
        },
      });
    }
    const source = readFileSync(
      new URL(`../Apps/${app}/apps/web/public/sw.js`, import.meta.url),
      "utf8",
    );
    runInNewContext(source, {
      URL,
      fetch: async (url, options) => {
        expect(new URL(url).origin).toBe(origin);
        expect(options.credentials).toBe("omit");
        expect(options.redirect).toBe("error");
        return fetchAsset(url);
      },
      self: {
        location: { origin },
        addEventListener: (type, listener) => listeners.set(type, listener),
        skipWaiting() {},
      },
      caches: {
        has: async (name) => stores.has(name),
        delete: async (name) => stores.delete(name),
        open: async (name) => {
          if (!stores.has(name)) stores.set(name, new Map());
          const entries = stores.get(name);
          return {
            keys: async () =>
              [...entries.keys()].map((path) => ({
                url: new URL(path, origin).href,
              })),
            match: async (req) => entries.get(key(req))?.clone(),
            delete: async (req) => entries.delete(key(req)),
            put: async (req, response) => {
              if (name === current && cached.length === 0) {
                // Erst der vollstaendige Staging-Cache darf aktiviert werden.
                const prepared = stores.get(staging);
                for (const page of pages) {
                  expect(prepared.has(page)).toBe(true);
                  expect(prepared.has(chunkFor(page))).toBe(true);
                }
              }
              entries.set(key(req), response.clone());
              if (name === current) cached.push(key(req));
            },
          };
        },
      },
    });
    listeners.get("install")({ waitUntil: (promise) => pending.push(promise) });
    expect(pending.length).toBeGreaterThan(0);
    await Promise.all(pending);
    expect(stores.has(staging)).toBe(false);
    expect(stores.has(current)).toBe(true);
    return cached;
  }
  test(`${app}: PWA installation caches the shared text dependency before offline grammar practice`, async () => {
    const cached = await install();
    expect(cached).toContain("/learning-core/text.js");
    expect(cached).toContain("/learning-core/task-guide.js");
    expect(cached).toContain("/learning-core/correction-feedback.css");
    expect(cached).toContain("/device-access/grammar-tutor.js");
    if (de) {
      const html = readFileSync(
        new URL(
          `../Apps/${app}/apps/web/public/replacements/de/grammatik.html`,
          import.meta.url,
        ),
        "utf8",
      );
      const scripts = Array.from(
        html.matchAll(
          /src="(\/replacements\/de\/grammar-[^"]+\.js\?v=[^"]+)"/g,
        ),
        (match) => match[1],
      );
      expect(scripts.some((src) => src.includes("/grammar-runtime.js?"))).toBe(
        true,
      );
      for (const script of scripts) expect(cached).toContain(script);
    }
  });
  test(`${app}: cold launch caches all public page chunks once, never staff or unrelated scripts`, async () => {
    const cached = await install();
    expect(
      cached.filter((asset) => asset.startsWith("/_next/")).sort(),
    ).toEqual(
      ["/_next/static/css/coach.css?b=1&v=2", ...pages.map(chunkFor)].sort(),
    );
    // Die Reihenfolge im Zielcache ist unerheblich, weil der vollstaendige
    // Staging-Cache vor der Promotion in der Fixture geprueft wird.
    for (const path of pages) expect(cached).toContain(path);
    for (const path of [
      ...pages,
      de ? "/heute" : "/daily",
      "/icons/open-app.svg",
      // The public review must survive an offline return without caching the staff archive.
      "/improvements.html",
      "/learning-core/adherence-shadow.js",
      "/learning-core/forced-output-booster.js",
    ])
      expect(cached).toContain(path);
    expect(cached).not.toContain("/assessment-benchmarks.html");
    expect(cached).not.toContain("/roadmap.html");
    expect(cached.some((path) => /staff|outside\.example/.test(path))).toBe(
      false,
    );
  });
  for (const [file, response] of [
    [
      "/studio",
      new Response("private", {
        headers: {
          "content-type": "text/html",
          "cache-control": "private, no-store",
        },
      }),
    ],
    ["/coach", new Response("unavailable", { status: 503 })],
    ["/", new Response("empty", { headers: { "content-type": "text/html" } })],
    [
      chunkFor("/"),
      new Response("login", { headers: { "content-type": "text/html" } }),
    ],
    [chunkFor("/studio"), new Response("missing", { status: 404 })],
    [
      de ? "/heute" : "/daily",
      new Response("missing", { headers: { "content-type": "text/plain" } }),
    ],
    [
      "/icons/open-app.svg",
      new Response("missing", { headers: { "content-type": "text/html" } }),
    ],
  ]) {
    test(`${app}: a broken or private ${file} cannot replace a working offline installation`, async () => {
      const cached = [];
      await expect(
        install(new Map([[file, response]]), cached),
      ).rejects.toThrow(file);
      expect(cached).not.toContain(file);
      for (const page of pages) expect(cached).not.toContain(page);
    });
  }
  test(`${app}: the grammar library loads shared question guidance`, () => {
    const file = app.startsWith("English")
      ? "en/grammar.html"
      : "de/grammatik.html";
    const html = readFileSync(
      new URL(
        `../Apps/${app}/apps/web/public/replacements/${file}`,
        import.meta.url,
      ),
      "utf8",
    );
    expect(html).toContain('src="/learning-core/task-guide.js"');
    expect(html).toContain('src="/device-access/grammar-tutor.js"');
    expect(html).toContain('href="/learning-core/correction-feedback.css"');
  });
  test(`${app}: R86 desktop, install and browser icons use the actual sidebar artwork`, () => {
    const isDe = app.startsWith("Deutsch");
    const root = new URL(`../Apps/${app}/`, import.meta.url);
    const read = (p) => readFileSync(new URL(p, root), "utf8");
    const icon = isDe ? "deutschflow" : "automaticity";
    const css = readFileSync(
      new URL("../shared/language-web/learner.css", import.meta.url),
      "utf8",
    );
    const teal = css.match(/--learner-teal:\s*(#[\da-f]+)/i)[1];
    const url = `/icons/${icon}.svg`;
    const selector = isDe ? ':root[lang="de"]' : ":root";
    const declarations = css.split(selector + " {")[1].split("}")[0];
    expect(declarations).toContain(`--learner-book: url("${url}")`);
    expect(css).toContain("var(--learner-book) center/contain no-repeat");
    expect(read("apps/web/public/sw.js")).toContain(`"${url}"`);
    const svg = read(`apps/web/public/icons/${icon}.svg`);
    expect(svg).toContain(teal);
    const appDir = isDe ? "apps/web/src/app" : "apps/web/app";
    const manifest = read(appDir + "/manifest.ts");
    expect(manifest).toContain(teal);
    expect(manifest).toContain(url);
    expect(read(appDir + "/layout.tsx")).toContain(teal);
    for (const [file, size] of [
      ["icon-512-generated.png", 512],
      ["icon-512.png", 512],
      ["icon-192.png", 192],
      ["apple-touch-icon.png", 180],
    ]) {
      const png = readFileSync(new URL("apps/web/public/icons/" + file, root));
      expect(png.toString("ascii", 1, 4)).toBe("PNG");
      expect(png.readUInt32BE(16)).toBe(size);
      expect(png.readUInt32BE(20)).toBe(size);
      if (file === "icon-512.png" || file === "icon-192.png")
        expect(manifest).toContain("/icons/" + file);
    }
    const desktop = JSON.parse(
      read("distribution/windows-desktop/package.json"),
    );
    const installer = JSON.parse(
      read("distribution/windows-modern/setup.config.json"),
    );
    expect(desktop.build.win.icon).toBe(installer.iconSource);
    expect(desktop.build.extraResources).toContainEqual({
      from: installer.iconSource,
      to: "learner-book.png",
    });
    expect(read("distribution/windows-desktop/main.cjs")).toContain(
      'icon: path.join(process.resourcesPath, "learner-book.png")',
    );
  });
}
