import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const source = (name) =>
  readFileSync(new URL("../" + name, import.meta.url), "utf8");
const english = "Apps/English/English-Automaticity/apps/web/";
const german = "Apps/Deutsch/Deutsch-Automaticity/apps/web/src/";

test("R04: each sidebar mark accompanies one accessible home link", () => {
  const shell = source(english + "features/app-shell.tsx");
  expect(shell).toMatch(/<a\s+[^>]*className="brand-mark"[^>]*href="\/"/);
  expect(shell).toMatch(/<span aria-hidden="true" className="brand-icon" \/>/);
  expect(
    source(english + "components/standalone-learning-header.tsx"),
  ).toContain('<span aria-hidden="true" />');
  const brand = source(german + "components/brand.tsx");
  expect(brand).toContain('aria-hidden="true" className="brand-logo"');
  expect(brand).not.toMatch(/>\s*DF\s*</);
});

test("R04: pinned menu activation moves keyboard focus in both shells", () => {
  for (const file of [
    english + "features/app-shell.tsx",
    german + "components/mobile-navigation.tsx",
  ]) {
    const handler = source(file)
      .split('"[data-pinned-home-navigation]"')[1]
      ?.replace(/\s+/g, " ")
      .slice(0, 210);
    expect(handler).toContain('querySelector<HTMLAnchorElement>("a[href]")');
    expect(handler).toContain(".focus(");
  }
});

test("R04: English keyboard controls use the full mobile sidebar range", () => {
  const shell = source(english + "features/app-shell.tsx");
  const layout = source(english + "app/styles/90-responsive.css");
  const mobile = "(max-width: 899px)";
  expect(layout).toContain("@media " + mobile);
  expect(shell).toContain(mobile);
  expect(shell).not.toContain("(max-width: 860px)");
});

test("R84: assistance stays visible outside the optional tools disclosure", () => {
  const menu = source("shared/language-home/learning-navigation.tsx");
  expect(menu.indexOf('className="nav-assistance"')).toBeGreaterThan(
    menu.indexOf("</details>"),
  );
  expect(menu).toContain("!isAssistance(item.href)");
  expect(menu).toContain('href === "/support"');
  expect(menu).toContain('href === "/privacy"');
});

test("R04: active footer text gets its own light background in every theme", () => {
  const css = source("shared/language-web/learner.css");
  const current = css
    .split(".nav-assistance a[aria-current] {")[1]
    .split("}")[0];
  expect(current).toContain("background: var(--learner-tint)");
});

test("R04: both language icons share a book but have distinct silhouettes", () => {
  const en = source(english + "public/icons/automaticity.svg");
  const de = source(german + "../public/icons/deutschflow.svg");
  const paths = (svg) => svg.match(/<path [^>]+>/g);
  expect(paths(en)).not.toEqual(paths(de));
  expect(paths(en).slice(-2)).toEqual(paths(de).slice(-2));
});

test("R04: guide links use the high contrast teal and static destinations avoid framework prefetch", () => {
  const wrapper = source(
    english + "features/components/support-usage-guide.tsx",
  );
  expect(wrapper).toContain("AppHelpGuide");
  // Der tatsächliche gemeinsame Help-Renderer enthält die sichtbaren Links.
  const guide = source("shared/language-home/app-help-guide.tsx");
  expect(guide).not.toContain("text-[#007f83]");
  expect(guide).toContain("text-[#00676b]");
  const luminance = (hex) => {
    const rgb = hex
      .match(/../gu)
      .map((x) => parseInt(x, 16) / 255)
      .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
  };
  expect(1.05 / (luminance("00676b") + 0.05)).toBeGreaterThan(4.5);
  expect(guide).not.toContain('from "next/link"');
  expect(guide).toContain("<a href=");
  expect(
    source(english + "features/components/install-app-control.tsx"),
  ).toContain('installed ? "Installed" : "Install"');
});

test("returning from the studio keeps the original lesson without creating a Back loop", () => {
  for (const app of [english, german]) {
    const helpers = source(app + "app/studio/source/studio-helpers.ts");
    const start = helpers.indexOf("export function safeSameOriginPath(");
    const end = helpers.indexOf(
      "\n}",
      helpers.indexOf("export function returnToPriorContext("),
    );
    expect(start).toBeGreaterThan(-1);
    expect(end).toBeGreaterThan(start);
    const functions = new Bun.Transpiler({ loader: "ts" }).transformSync(
      helpers.slice(start, end + 2).replaceAll("export function", "function"),
    );
    const run = runInNewContext(functions + "\nreturnToPriorContext", {
      URL,
      window: {
        location: {
          origin: "https://practice.example",
          replace: (path) => actions.push(["replace", path]),
          assign: (path) => actions.push(["push", path]),
        },
        history: { length: 2, back: () => actions.push(["back"]) },
      },
      document: {
        get referrer() {
          return previous;
        },
      },
    });
    let previous = "https://practice.example/daily";
    const actions = [];
    run("/daily");
    previous = "";
    run("/practice?level=A1#lesson");
    previous = "https://practice.example/studio";
    run("/integrated-skills");
    expect(actions).toEqual([
      ["back"],
      ["replace", "/practice?level=A1#lesson"],
      ["replace", "/integrated-skills"],
    ]);
  }
});
