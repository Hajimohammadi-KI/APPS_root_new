import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
for (const app of [
  "English/English-Automaticity",
  "Deutsch/Deutsch-Automaticity",
]) {
  test(`${app}: PWA installation caches the shared text dependency before offline grammar practice`, async () => {
    const listeners = new Map();
    const cached = [];
    const pending = [];
    const origin = "https://app.example";
    const coach =
      '<link href="/_next/static/css/coach.css?b=1&amp;v=2" rel="stylesheet"><script src="/_next/static/chunks/coach.js"></script><script src="/_next/static/../../staff/not-public.js"></script><link href="/staff/private.css"><script src="https://outside.example/script.js"></script>';
    const source = readFileSync(
      new URL(`../Apps/${app}/apps/web/public/sw.js`, import.meta.url),
      "utf8",
    );
    runInNewContext(source, {
      URL,
      Request,
      self: {
        location: { origin },
        addEventListener: (type, listener) => listeners.set(type, listener),
        skipWaiting() {},
      },
      caches: {
        open: async () => ({
          add: async (path) =>
            cached.push(typeof path === "string" ? path : path.url),
          addAll: async (paths) => cached.push(...paths),
          match: async (path) =>
            path === "/coach" && cached.includes(path)
              ? new Response(coach, {
                  headers: { "content-type": "text/html" },
                })
              : undefined,
        }),
      },
    });
    listeners.get("install")({ waitUntil: (promise) => pending.push(promise) });
    await Promise.all(pending);
    expect(cached).toContain("/learning-core/text.js");
    expect(cached).toContain("/learning-core/task-guide.js");
    expect(cached).toContain("/learning-core/correction-feedback.css");
    expect(cached).toContain("/device-access/grammar-tutor.js");
    expect(cached).toContain("/coach");
    expect(cached.filter((asset) => asset.startsWith("https://"))).toEqual([
      origin + "/_next/static/css/coach.css?b=1&v=2",
      origin + "/_next/static/chunks/coach.js",
    ]);
  });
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
    const book = decodeURIComponent(
      css.match(/--learner-book: url\("data:image\/svg\+xml,([^"]+)"/)[1],
    );
    const svg = read(`apps/web/public/icons/${icon}.svg`);
    expect(svg).toContain(teal);
    for (const shape of book.matchAll(/<path [^>]+>/g))
      expect(svg).toContain(shape[0]);
    const appDir = isDe ? "apps/web/src/app" : "apps/web/app";
    const manifest = read(appDir + "/manifest.ts");
    expect(manifest).toContain(teal);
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
