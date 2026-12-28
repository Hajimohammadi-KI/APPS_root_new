import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { mkdtemp, readFile, writeFile, symlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { spawnSync } from "node:child_process";
const root = resolve(import.meta.dirname, "..");
const en = join(root, "Apps/English/English-Automaticity/apps/web");
const require = createRequire(join(en, "package.json"));
const { chromium, expect } = require("@playwright/test");
const folder = await mkdtemp(join(tmpdir(), "language-components-"));
await symlink(
  join(en, "node_modules"),
  join(folder, "node_modules"),
  process.platform === "win32" ? "junction" : "dir",
);
const browser = await chromium.launch({ channel: "msedge", headless: true });
try {
  for (const language of ["en", "de"]) {
    const web =
      language === "en"
        ? en
        : join(root, "Apps/Deutsch/Deutsch-Automaticity/apps/web");
    const component = join(
      web,
      language === "en"
        ? "app/studio/source/human-speech-review.tsx"
        : "src/app/studio/source/human-speech-review.tsx",
    );
    const summary = join(
      web,
      language === "en"
        ? "features/components/receptive-review-summary.tsx"
        : "src/components/receptive-review-summary.tsx",
    );
    const hook = join(
      web,
      language === "en"
        ? "features/screens/use-receptive-practice.ts"
        : "src/components/use-receptive-practice.ts",
    );
    const quoted = (p) => JSON.stringify(p.replaceAll("\\", "/"));
    const source = `import React,{useState} from ${quoted(createRequire(join(web, "package.json")).resolve("react"))};import{createRoot}from ${quoted(createRequire(join(web, "package.json")).resolve("react-dom/client"))};import{HumanSpeechReview}from ${quoted(component)};import{ReceptiveReviewSummary}from ${quoted(summary)};import{useReceptivePractice}from ${quoted(hook)};const blob=new Blob(['synthetic test audio'],{type:'audio/webm'});function Choice(){const p=useReceptivePractice({language:'${language}',id:'q',revision:'text',title:'Test',destination:'/fertigkeiten',prompt:'Question?',options:[{id:'a',label:'A'},{id:'b',label:'B'}],correctId:'a'});return <div id="choice">{p.saveError?'Storage unavailable':'Ready'}</div>}function App(){const[busy,setBusy]=useState(false);return <><button id="toggle" onClick={()=>setBusy(!busy)}>Toggle recording</button><HumanSpeechReview audioBlob={blob} intendedWords="test" language="${language}" supportLanguage="fa" disabled={busy}/><Choice/><ReceptiveReviewSummary language="${language}"/></>}createRoot(document.getElementById('root')).render(<App/>);`;
    const fixture = join(folder, language + ".tsx");
    const bundle = join(folder, language + ".js");
    await writeFile(fixture, source);
    const built = spawnSync(
      "bun",
      [
        "build",
        fixture,
        "--target=browser",
        "--format=iife",
        "--outfile",
        bundle,
      ],
      { cwd: web, encoding: "utf8" },
    );
    assert.equal(built.status, 0, built.stderr);
    const context = await browser.newContext({ serviceWorkers: "block" });
    await context.setOffline(true);
    const page = await context.newPage();
    const errors = [];
    const downloads = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("download", (d) => downloads.push(d));
    await page.setContent(
      '<meta http-equiv="Content-Security-Policy" content="connect-src &#39;none&#39;"><main id="root"></main>',
    );
    await page.evaluate(() => {
      Object.defineProperty(window, "localStorage", {
        configurable: true,
        get() {
          throw Error("blocked browser storage");
        },
      });
      const Native = window.FileReader;
      window.FileReader = class extends Native {
        readAsDataURL(blob) {
          this.timer = setTimeout(() => super.readAsDataURL(blob), 350);
        }
        abort() {
          clearTimeout(this.timer);
          super.abort();
        }
      };
    });
    await page.addScriptTag({ content: await readFile(bundle, "utf8") });
    await expect(page.locator("#choice")).toHaveText("Storage unavailable");
    // A Persian learner interface must still emit a course-language form.
    const review = page.locator(".human-speech-review");
    await expect(review).toHaveAttribute("lang", language);
    await expect(review).toHaveAttribute("dir", "ltr");
    await expect(review).not.toContainText(/\p{Script=Arabic}/u);
    const reviewButton = review.getByRole("button", {
      name:
        language === "de"
          ? "Paket für die Lehrkraft herunterladen"
          : "Download audio review packet",
    });
    await page.locator(".human-speech-review > summary").click();
    await reviewButton.click();
    await page.locator("#toggle").click();
    await page.waitForTimeout(650);
    assert.equal(
      downloads.length,
      0,
      `${language}: a disabled/changed recording still downloaded`,
    );
    await page.locator("#toggle").click();
    await expect(reviewButton).toBeEnabled();
    await reviewButton.click();
    await expect.poll(() => downloads.length).toBe(1);
    const html = await readFile(await downloads[0].path(), "utf8");
    assert.ok(html.includes("data:audio/webm;base64,"));
    // The exported document must also work on its own on a second device.
    assert.ok(
      html.includes(
        language === "de"
          ? "Keine automatische Aussprachebewertung"
          : "No automatic pronunciation grade",
      ),
    );
    assert.doesNotMatch(html, /lang="fa"|dir="rtl"|\p{Script=Arabic}/u);
    assert.deepEqual(errors, []);
    console.log(
      `${language}: blocked storage, export cancellation and selected-audio download passed offline.`,
    );
    await context.close();
  }
} finally {
  await browser.close();
}
