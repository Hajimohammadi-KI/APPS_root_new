import { afterEach, describe, expect, test } from "bun:test";
import {
  mkdtemp,
  mkdir,
  readFile,
  rm,
  stat,
  writeFile,
} from "node:fs/promises";
// Bind the local receipt to the exact historical task rather than its array position.
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { dirname, resolve } from "node:path";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import {
  renderRoadmap,
  renderRoadmapMarkdown,
  synchronizeRoadmap,
} from "./language-apps-roadmap.mjs";

const repositoryRoot = resolve(import.meta.dir, "..");
const outputs = [
  "docs/language-apps-roadmap.html",
  "Apps/English/English-Automaticity/apps/web/public/roadmap.html",
  "Apps/Deutsch/Deutsch-Automaticity/apps/web/public/roadmap.html",
  "docs/LANGUAGE-APPS-IMPROVEMENT-ROADMAP.md",
];
const temporaryRoots = [];

test("strategy tracks the two apps separately and counts only published deliveries", () => {
  const data = fixture();
  data.work = {
    strategy: {
      goal: "Independent grammar",
      scope: "Both apps",
      statusPolicy: "Verify first",
    },
  };
  data.items[0].delivery = {
    order: 1,
    title: "Shared next step",
    workIds: ["W07"],
    outcome: "Consistent entry",
    acceptance: ["Preserve explicit choices"],
    apps: {
      en: {
        status: "tested",
        updated: "2026-11-04",
        evidence: "Local tests passed",
        next: "Deploy English",
        release: null,
        verifiedAt: null,
      },
      de: {
        status: "todo",
        updated: "2026-11-04",
        evidence: "Not implemented",
        next: "Test German",
        release: null,
        verifiedAt: null,
      },
    },
  };
  const html = renderRoadmap(data);
  expect(html).toContain('id="strategy-title"');
  expect(html).toContain('href="#strategy-title"');
  expect(html).toContain('data-language="en" data-status="tested"');
  expect(html).toContain('data-language="de" data-status="todo"');
  expect(html).toContain("انگلیسی: 0 از 1 مرحله منتشرشده");
  expect(html).toContain("آلمانی: 0 از 1 مرحله منتشرشده");
  expect(html).toContain("Deploy English");
  expect(html).toContain("Preserve explicit choices");
  const md = renderRoadmapMarkdown(data);
  expect(md).toContain("Shared next step");
  expect(md).toContain("Local tests passed");
  expect(md).toContain("Test German");
  data.items[0].delivery.apps.en = {
    status: "published",
    updated: "2026-11-04",
    evidence: "Canonical marker and browser passed",
    next: "Monitor",
    release: "2026.11.04.1",
    verifiedAt: "2026-11-04T10:00:00Z",
  };
  expect(renderRoadmap(data)).toContain("انگلیسی: 1 از 1 مرحله منتشرشده");
  expect(renderRoadmap(data)).toContain("آلمانی: 0 از 1 مرحله منتشرشده");
});

test("a published strategy delivery needs release, verification date and evidence", () => {
  const data = fixture();
  data.items[0].delivery = {
    order: 1,
    title: "Stage",
    workIds: [],
    outcome: "Goal",
    acceptance: [],
    apps: {
      en: {
        status: "published",
        evidence: "",
        release: null,
        verifiedAt: null,
      },
      de: { status: "todo", evidence: "Pending" },
    },
  };
  expect(() => renderRoadmap(data)).toThrow(
    "Published delivery R87/en requires release, verifiedAt and evidence",
  );
});
const fixture = () => ({
  release: "2026.10.11.5",
  updated: "2026-10-11",
  summary: "Test roadmap",
  apps: [
    {
      id: "en",
      name: "English",
      url: "https://english-automaticity-learn.vercel.app/",
      publication: "Tested",
    },
  ],
  items: [
    {
      id: "R87",
      title: "Guard",
      status: "tested",
      finding: "Stale files",
      action: "Check",
      evidence: "Local checks",
    },
  ],
  history: ["Initial check"],
});

async function makeRoot() {
  const root = await mkdtemp(resolve(tmpdir(), "language-roadmap-test-"));
  temporaryRoots.push(root);
  await mkdir(resolve(root, "docs"));
  await saveSource(root, fixture());
  await writeReleaseFixtures(root, fixture().release);
  return root;
}

// Release-Dateien entsprechen dem synthetischen Roadmap-Stand.
async function writeReleaseFixtures(root, release) {
  for (const [index, lang, prefix] of [[1, "en", "english-automaticity-web-"], [2, "de", "deutschflow-web-"]]) {
    const directory = dirname(resolve(root, outputs[index]));
    await mkdir(directory, { recursive: true });
    await writeFile(resolve(directory, "web-release.json"), JSON.stringify({ release, language: lang }));
    await writeFile(resolve(directory, "release-manifest.json"), JSON.stringify({ webRelease: release }));
    await writeFile(resolve(directory, "sw.js"), `const CACHE = "${prefix}${release}";`);
  }
}

async function saveSource(root, data) {
  await writeFile(
    resolve(root, "docs/language-apps-roadmap.json"),
    JSON.stringify(data),
  );
}

async function snapshot(root) {
  return Promise.all(
    outputs.map(async (path) => ({
      path,
      bytes: await readFile(resolve(root, path)),
      modified: (await stat(resolve(root, path))).mtimeMs,
    })),
  );
}

afterEach(async () => {
  for (const root of temporaryRoots.splice(0))
    await rm(root, { recursive: true, force: true });
});

describe("roadmap build guard", () => {
  for (const [app, index] of [["en", 1], ["de", 2]]) {
    for (const [file, invalid] of [
      ["web-release.json", '{"release":"2026.01.01.1","language":"en"}'],
      ["release-manifest.json", '{"webRelease":"2026.01.01.1"}'],
      ["sw.js", 'const CACHE = "wrong-web-2026.01.01.1";'],
    ]) {
      test(`${app}: build rejects ${file} with a different release`, async () => {
        const root = await makeRoot();
        await synchronizeRoadmap({ root });
        await synchronizeRoadmap({ root, app, check: true });
        const path = resolve(dirname(resolve(root, outputs[index])), file);
        await writeFile(path, invalid);
        await expect(synchronizeRoadmap({ root, app, check: true })).rejects.toThrow(file);
        expect(await readFile(path, "utf8")).toBe(invalid);
      });
    }
  }

  test("a Windows checkout with autocrlf enabled keeps generated bytes current", async () => {
    const root = await makeRoot();
    await synchronizeRoadmap({ root });
    await writeFile(
      resolve(root, ".gitattributes"),
      await readFile(resolve(repositoryRoot, ".gitattributes")),
    );
    const git = (...args) =>
      execFileSync("git", args, { cwd: root, stdio: "pipe" });
    git("init", "--quiet");
    git("config", "core.autocrlf", "true");
    git("add", ".gitattributes", ...outputs);
    git(
      "-c",
      "user.name=Roadmap test",
      "-c",
      "user.email=roadmap-test@example.invalid",
      "commit",
      "--quiet",
      "-m",
      "Synthetic checkout fixture",
    );
    for (const output of outputs) await rm(resolve(root, output));
    git("checkout", "--", ...outputs);
    await expect(synchronizeRoadmap({ root, check: true })).resolves.toEqual(
      outputs,
    );
  });
  test("generation writes all outputs and a matching check writes nothing", async () => {
    const root = await makeRoot();
    await synchronizeRoadmap({ root });
    const before = await snapshot(root);
    await synchronizeRoadmap({ root, check: true });
    expect(await snapshot(root)).toEqual(before);
  });

  for (const change of ["status", "history", "summary"]) {
    test(`rejects changed JSON ${change} without touching generated outputs`, async () => {
      const root = await makeRoot();
      await synchronizeRoadmap({ root });
      const before = await snapshot(root);
      const data = fixture();
      if (change === "status") data.items[0].status = "published";
      if (change === "history") data.history.push("Published on canonical URL");
      if (change === "summary") data.summary = "Updated JSON";
      await saveSource(root, data);
      try {
        await synchronizeRoadmap({ root, check: true });
        throw new Error("Expected stale roadmap rejection");
      } catch (error) {
        for (const output of outputs) expect(error.message).toContain(output);
        expect(error.message).toContain(
          "bun scripts/language-apps-roadmap.mjs",
        );
      }
      expect(await snapshot(root)).toEqual(before);
    });
  }

  for (const output of outputs) {
    test(`rejects missing ${output} without creating it`, async () => {
      const root = await makeRoot();
      await synchronizeRoadmap({ root });
      await rm(resolve(root, output));
      await expect(synchronizeRoadmap({ root, check: true })).rejects.toThrow(
        output,
      );
      await expect(stat(resolve(root, output))).rejects.toThrow();
    });
  }

  test("compares bytes, including a trailing newline", async () => {
    const root = await makeRoot();
    await synchronizeRoadmap({ root });
    const path = resolve(root, outputs[3]);
    await writeFile(
      path,
      Buffer.concat([await readFile(path), Buffer.from("\n")]),
    );
    await expect(synchronizeRoadmap({ root, check: true })).rejects.toThrow(
      outputs[3],
    );
  });

  for (const [app, output] of [
    ["en", outputs[1]],
    ["de", outputs[2]],
  ]) {
    test(`${app} upload needs only its own generated page and source`, async () => {
      const root = await makeRoot();
      await synchronizeRoadmap({ root });
      for (const other of outputs.filter((path) => path !== output))
        await rm(resolve(root, other));
      await synchronizeRoadmap({ root, check: true, app });
      const before = await readFile(resolve(root, output));
      await writeFile(resolve(root, output), "stale");
      await expect(
        synchronizeRoadmap({ root, check: true, app }),
      ).rejects.toThrow(output);
      expect(await readFile(resolve(root, output), "utf8")).toBe("stale");
      expect(before.length).toBeGreaterThan(0);
    });
  }

  test("unknown apps and app-scoped generation are rejected before writes", async () => {
    const root = await makeRoot();
    await expect(
      synchronizeRoadmap({ root, check: true, app: "fr" }),
    ).rejects.toThrow("Unknown app");
    await expect(synchronizeRoadmap({ root, app: "en" })).rejects.toThrow(
      "--app requires --check",
    );
    for (const output of outputs)
      await expect(stat(resolve(root, output))).rejects.toThrow();
  });

  test("CLI rejects app-scoped mutation and app-scoped serving", async () => {
    for (const flags of [
      ["--app=en"],
      ["--check", "--app=fr"],
      ["--serve", "--app=en"],
      ["--serve", "--check"],
    ]) {
      const child = Bun.spawn(
        [
          process.execPath,
          resolve(repositoryRoot, "scripts/language-apps-roadmap.mjs"),
          ...flags,
        ],
        { stdout: "pipe", stderr: "pipe" },
      );
      expect(await child.exited).toBe(1);
      expect(await new Response(child.stderr).text()).toContain("Roadmap:");
    }
  });
});

test("Vercel upload includes only the two roadmap source files from root docs and scripts", async () => {
  const require = createRequire(
    resolve(repositoryRoot, "Apps/Deutsch/Deutsch-Automaticity/package.json"),
  );
  const ignore = require("ignore");
  const rules = ignore().add(
    await readFile(resolve(repositoryRoot, ".vercelignore"), "utf8"),
  );
  for (const path of [
    "docs/language-apps-roadmap.json",
    "scripts/language-apps-roadmap.mjs",
    outputs[1],
    outputs[2],
  ]) {
    expect(rules.ignores(path)).toBe(false);
  }
  for (const path of [
    "docs/private.md",
    "docs/nested/private.json",
    outputs[0],
    outputs[3],
    "scripts/other.mjs",
    "scripts/nested/other.mjs",
    "scripts/language-apps-roadmap.test.mjs",
  ]) {
    expect(rules.ignores(path)).toBe(true);
  }
  for (const [app, directory] of [
    ["en", "English/English-Automaticity"],
    ["de", "Deutsch/Deutsch-Automaticity"],
  ]) {
    const pkg = JSON.parse(
      await readFile(
        resolve(repositoryRoot, `Apps/${directory}/apps/web/package.json`),
        "utf8",
      ),
    );
    // The content audit may run first; the roadmap check must still gate `next build`.
    const guard = `bun ../../../../../scripts/language-apps-roadmap.mjs --check --app=${app} && `;
    expect(pkg.scripts.build).toContain(guard);
    expect(pkg.scripts.build.indexOf(guard)).toBeLessThan(
      pkg.scripts.build.indexOf("next build"),
    );
  }
});

test("each review priority is readable and escaped in the roadmap summary", () => {
  const data = fixture();
  data.summary = "Finding & context\n\nPriority <one>\n\nPriority two";
  expect(renderRoadmap(data)).toContain(
    "<p>Finding &amp; context</p><p>Priority &lt;one&gt;</p><p>Priority two</p>",
  );
});

test("the English and German checklists use verified publication, never a local build or self assessment", async () => {
  const data = JSON.parse(
    await readFile(
      resolve(repositoryRoot, "docs/language-apps-roadmap.json"),
      "utf8",
    ),
  );
  for (const language of ["en", "de"]) {
    const html = renderRoadmap(data, language);
    expect(html).toContain('<html lang="' + language + '" dir="ltr">');
    expect(html).toContain('id="checklist-en"');
    expect(html).toContain('id="checklist-de"');
    expect(html).toContain("Release checklist");
    expect(html).toContain("Checkliste zur Veröffentlichung");
    expect(html).toContain('lang="fa" dir="rtl"');
    expect(html).toContain("Tagescoach");
    expect(html).toContain("Daily coach");
  }
  const task = data.work.batches
    .flatMap((b) => b.items)
    .find((w) => w.id === "W29");
  for (const status of ["todo", "doing", "tested", "published"]) {
    task.status = status;
    const match = renderRoadmap(data, "en").match(
      /data-work="W29"[^>]*>\s*<input[^>]+>/,
    );
    expect(match).not.toBeNull();
    expect(match[0].includes(" checked")).toBe(status === "published");
  }
  const md = renderRoadmapMarkdown(data);
  expect(md).toContain("- [x] W29");
  expect(md).toContain("- [ ] W26");
  expect(md).toContain("- [ ] W32");
});

test("R86 book icon check follows the verified release", async () => {
  const data = JSON.parse(
    await readFile(
      resolve(repositoryRoot, "docs/language-apps-roadmap.json"),
      "utf8",
    ),
  );
  const item = data.items.find((i) => i.id === "R86");
  for (const [status, state, tick] of [
    ["doing", "local", false],
    ["tested", "local", false],
    ["published", "published", true],
  ]) {
    item.status = status;
    data.changes.find((change) => change.ref === data.release).state = state;
    const html = renderRoadmap(data);
    expect(
      html.includes(item.label.en) && html.includes(item.label.de),
    ).toBeTrue();
    const row = html.match(
      /<input type="checkbox" aria-label="Match the app icon to the green book"[^>]+>/,
    );
    expect(row?.[0].includes(" checked")).toBe(tick);
    expect(
      renderRoadmapMarkdown(data).includes(
        "- [" + (tick ? "x" : " ") + "] R86",
      ),
    ).toBeTrue();
  }
});

test("the public release checklist describes the sentence and connector practice in both languages", async () => {
  const data = JSON.parse(
    await readFile(
      resolve(repositoryRoot, "docs/language-apps-roadmap.json"),
      "utf8",
    ),
  );
  const html = renderRoadmap(data);
  for (const text of [
    "10 sentence",
    "10 Themen",
    "Only then",
    "obwohl",
    "Konnektoren",
    "connectors",
  ])
    expect(html.includes(text), text).toBeTrue();
});

test("W26 and W32 distinguish deployed tools from independent validation in both checklists", async () => {
  const data = JSON.parse(
    await readFile(
      resolve(repositoryRoot, "docs/language-apps-roadmap.json"),
      "utf8",
    ),
  );
  for (const item of data.work.batches
    .flatMap((b) => b.items)
    .filter((w) => ["W26", "W32"].includes(w.id))) {
    item.status = "doing";
    for (const [status, state, tick] of [
      ["tested", "local", false],
      ["published", "local", false],
      ["published", "published", true],
    ]) {
      item.implementation = { release: data.release, status };
      data.changes.find((change) => change.ref === data.release).state = state;
      const html = renderRoadmap(data);
      const tools = [
        ...html.matchAll(
          new RegExp(
            'data-implementation="' + item.id + '"[^>]*>\\s*<input[^>]+>',
            "gu",
          ),
        ),
      ];
      // A checked tool should land on the action, even on a small Studio screen.
      const hash = item.id === "W26" ? "review-speech" : "review-writing";
      for (const app of data.apps) {
        expect(html.includes(app.url + "studio#" + hash)).toBe(tick);
        if (item.id === "W32")
          expect(html.includes(app.url + "studio#review-days")).toBe(tick);
      }
      expect(tools.length).toBe(2);
      expect(tools.every((t) => t[0].includes(" checked") === tick)).toBe(true);
      expect(renderRoadmapMarkdown(data)).toContain("- [ ] " + item.id);
      expect(
        html.includes("Persian-speaking") && html.includes("persischsprachig"),
      ).toBe(true);
    }
  }
});

test("W04 eight coach criteria use their verified release, apart from the parent and research statuses", async () => {
  const data = JSON.parse(
    await readFile(
      resolve(repositoryRoot, "docs/language-apps-roadmap.json"),
      "utf8",
    ),
  );
  const checks = data.work.batches
    .flatMap((b) => b.items)
    .find((w) => w.id === "W04").coachChecks;
  expect(checks).toHaveLength(8);
  const change = data.changes.find((ch) => ch.ref === checks[0].release);
  for (const [state, tick] of [
    ["local", 0],
    ["published", 7],
  ]) {
    change.state = state;
    checks.forEach((v, i) => {
      v.status = i === 7 ? "tested" : "published";
    });
    for (const language of ["en", "de"]) {
      const html = renderRoadmap(data, language);
      const rows = [
        ...html.matchAll(/data-coach-check="[1-8]"[^>]*>\s*<input[^>]+>/gu),
      ];
      expect(rows.length).toBe(16);
      expect(rows.filter((r) => r[0].includes(" checked"))).toHaveLength(
        tick * 2,
      );
    }
    const lines = renderRoadmapMarkdown(data)
      .split("\n")
      .filter((l) => l.includes("W04 · ") && l.includes(checks[0].en));
    expect(lines.some((l) => l.startsWith("- [x]"))).toBe(tick > 0);
  }
});

// Mark the personal tool only when its own release is live, apart from the still-open research goal.
test("W32 links directly to the four personal coach checks only after verification", async () => {
  const data = JSON.parse(
    await readFile(
      resolve(repositoryRoot, "docs/language-apps-roadmap.json"),
      "utf8",
    ),
  );
  const item = data.work.batches
    .flatMap((b) => b.items)
    .find((w) => w.id === "W32");
  item.personalCoach = { release: data.release, status: "published" };
  for (const state of ["local", "published"]) {
    data.changes.find((change) => change.ref === data.release).state = state;
    const html = renderRoadmap(data);
    const matches = [
      ...html.matchAll(/data-personal-tool="W32"[^>]*>\s*<input[^>]+>/gu),
    ];
    expect(matches.length).toBe(2);
    expect(
      matches.every(
        (m) => m[0].includes(" checked") === (state === "published"),
      ),
    ).toBeTrue();
    for (const app of data.apps)
      expect(html.includes(app.url + "coach#personal-check")).toBe(
        state === "published",
      );
  }
});

// Explain each open entry beside the item. Publishing one app must not silently
// remove the other app's blocker or expose the private evidence in the process.
test("open reasons remain readable in both languages and follow the actual verification state", async () => {
  const root = await makeRoot();
  const data = fixture();
  const gap = "نصب روی دستگاه";
  data.items[0].review = {
    order: 1,
    anchor: "install",
    label: "نصب",
    score: 3,
    issue: "دسترسی",
    gaps: [gap],
    gapReasons: { [gap]: "آزمون روی آیپد <واقعی> انجام نشده است." },
    related: [],
  };
  data.items[0].publicLabel = "یادگیری";
  data.items[0].publicReason = "تأیید نهایی ثبت نشده است.";
  data.changes = [
    {
      date: data.updated,
      ref: data.release,
      state: "local",
      title: "hidden",
      detail: "hidden",
      proofs: [
        {
          area: "R87",
          fix: "نمونه",
          proof: "private proof",
          openReason: "چیدمان فقط در مرورگر محلی بررسی شده است.",
        },
      ],
    },
  ];
  const pages = async () => {
    await saveSource(root, data);
    await synchronizeRoadmap({ root });
    return Promise.all(
      outputs
        .slice(1, 3)
        .map((p) =>
          readFile(
            resolve(root, p.replace("/roadmap.html", "/improvements.html")),
            "utf8",
          ),
        ),
    );
  };
  // The text carries the meaning even when colors are disabled or unavailable.
  for (const html of await pages()) {
    expect(html.match(/class="open-reason"/gu)).toHaveLength(3);
    expect(html.match(/چرا باز است؟/gu)).toHaveLength(3);
    expect(html).toContain("آیپد &lt;واقعی&gt;");
    expect(html).toContain("تأیید نهایی ثبت نشده است.");
    expect(html).toContain("چیدمان فقط در مرورگر محلی");
    expect(html).not.toContain("private proof");
  }
  // A stale local explanation must disappear as soon as the release changes state.
  data.changes[0].state = "published";
  data.changes[0].proofs[0].verified = { en: data.updated };
  for (const html of await pages()) {
    expect(html).toContain("تأیید نسخهٔ عمومی آلمانی");
    expect(html).not.toContain("چیدمان فقط در مرورگر محلی");
  }
  data.changes[0].proofs[0].verified.de = data.updated;
  data.items[0].status = "published";
  for (const html of await pages()) {
    expect(html.match(/class="open-reason"/gu)).toHaveLength(1);
    expect(html).toContain("private proof");
    expect(html).not.toContain("تأیید نهایی ثبت نشده است.");
  }
});

// Several local revisions may ship in one web release. Historical checks stay
// attached to their own revision, including entries intentionally kept offline.
test("both sites credit only the verified web release and keep private or desktop evidence out", async () => {
  const root = await makeRoot();
  const data = fixture();
  data.items[0].review = {
    order: 1,
    anchor: "feedback",
    label: "بازخورد",
    issue: "بررسی",
    gaps: [],
    related: [],
  };
  const web = {
    area: "R87",
    fix: "بازخورد تمرین",
    proof: "بررسی شد.",
    // Keep historical local measurements separate from the public result.
    verified: {
      release: data.release,
      en: data.updated,
      de: data.updated,
      summary: "متن اصلی در هر دو سایت حفظ شد.",
    },
  };
  // Even erroneous verification dates cannot publish a private report.
  const restricted = ["private", "desktop"].map((scope) => ({
    ...web,
    scope,
    fix: "خارج از وب " + scope,
    proof: "PRIVATE RESULTS",
    verified: { ...web.verified, summary: "PRIVATE CHECK" },
    openReason: "این بخش در نسخهٔ وب ارائه نمی‌شود.",
  }));
  data.changes = [
    {
      date: data.updated,
      ref: data.release,
      title: "وب",
      detail: "",
      state: "published",
    },
    {
      date: "2026-10-10",
      ref: "2026.10.10.1",
      title: "داخلی",
      detail: "",
      state: "local",
      proofs: [web, ...restricted],
    },
  ];
  const pages = async () => {
    await saveSource(root, data);
    await synchronizeRoadmap({ root });
    return Promise.all(
      outputs
        .slice(1, 3)
        .map((path) =>
          readFile(
            resolve(root, path.replace("/roadmap.html", "/improvements.html")),
            "utf8",
          ),
        ),
    );
  };
  for (const html of await pages()) {
    expect(html.match(/<li data-done="true"/gu)).toHaveLength(1);
    expect(html).toContain(`نسخهٔ <bdi dir="ltr">${data.release}</bdi>`);
    // A public receipt must describe what happened on the two actual sites.
    expect(html).toContain("متن اصلی در هر دو سایت حفظ شد.");
    expect(html).not.toContain("PRIVATE CHECK");
    expect(html).toContain("خارج از نسخهٔ وب (۲)");
    expect(html.match(/این بخش در نسخهٔ وب ارائه نمی‌شود/gu)).toHaveLength(2);
    expect(html).not.toContain("در انتظار انتشار");
    expect(html).not.toContain("PRIVATE RESULTS");
  }
  // A date from the earlier local revision must not certify a later build.
  web.verified.de = "2026-10-10";
  for (const html of await pages()) {
    expect(html).not.toContain('<li data-done="true"');
    expect(html).toContain("تأیید نسخهٔ عمومی آلمانی");
    // The verified wording is not available until the second site passes.
    expect(html).not.toContain("متن اصلی در هر دو سایت حفظ شد.");
  }
  // Keep the remaining two groups distinct if a future local change is added.
  data.changes[1].proofs.push({
    area: "R87",
    fix: "تغییر تازه",
    proof: "UNRELEASED",
  });
  for (const html of await pages()) {
    expect(html).toContain("۱ تغییر محلی منتظر انتشار");
    expect(html).toContain("۲ مورد خارج از نسخهٔ وب");
    expect(html).not.toContain("UNRELEASED");
  }
});

// Check the source too so a new or reworded gap cannot inherit its neighbour's reason.
test("each live gap, local change and unfinished reference has a specific public reason", async () => {
  const data = JSON.parse(
    await readFile(
      resolve(repositoryRoot, "docs/language-apps-roadmap.json"),
      "utf8",
    ),
  );
  const all = [...data.items, ...data.work.batches.flatMap((b) => b.items)];
  for (const item of all) {
    if (item.publicLabel && item.status !== "published")
      expect(item.publicReason?.trim().length ?? 0).toBeGreaterThan(20);
    if (item.review?.gaps.length)
      expect(Object.keys(item.review.gapReasons ?? {}).sort()).toEqual(
        [...item.review.gaps].sort(),
      );
  }
  for (const entry of data.changes.filter((c) => c.state === "local"))
    for (const proof of entry.proofs ?? [])
      expect(proof.openReason?.trim().length ?? 0).toBeGreaterThan(20);
});

test("publishing the review refreshes the offline page without changing cache identity", async () => {
  const root = await makeRoot();
  const data = fixture();
  data.items[0].review = {
    order: 1,
    anchor: "install",
    label: "نصب",
    score: 3,
    issue: "دسترسی",
    gaps: ["بررسی روی دستگاه واقعی"],
    related: [],
  };
  data.changes = [
    {
      date: data.updated,
      ref: data.release,
      title: "Not public",
      detail: "Not public",
      state: "local",
      proofs: [
        {
          area: "R87",
          fix: "نمایش آفلاین",
          proof: "بررسی نسخه",
          verified: { en: data.updated, de: data.updated },
        },
      ],
    },
  ];
  const sites = [];
  for (const [index, lang] of [[1, "en"], [2, "de"]]) {
    const directory = dirname(resolve(root, outputs[index]));
    const worker = resolve(directory, "sw.js");
    const page = resolve(directory, "improvements.html");
    const source =
      (await readFile(worker, "utf8")) +
      '\r\nconst pages = ["/improvements.html"];\r\n';
    await writeFile(worker, source);
    sites.push({ lang, worker, page, source });
  }
  await saveSource(root, data);
  await synchronizeRoadmap({ root });
  const first = await Promise.all(sites.map(({ worker }) => readFile(worker, "utf8")));
  data.changes[0].state = "published";
  await saveSource(root, data);
  await synchronizeRoadmap({ root });
  for (const [i, { lang, worker, page, source }] of sites.entries()) {
    const published = await readFile(worker, "utf8");
    expect(published).not.toBe(first[i]);
    const html = await readFile(page);
    const digest = createHash("sha256").update(html).digest("hex");
    expect(published).toBe(`// Offline improvements SHA-256: ${digest}\r\n${source}`);
    await synchronizeRoadmap({ root, app: lang, check: true });
    await writeFile(worker, first[i]);
    await expect(synchronizeRoadmap({ root, app: lang, check: true })).rejects.toThrow("sw.js");
    expect(await readFile(worker, "utf8")).toBe(first[i]);
    await synchronizeRoadmap({ root });
    expect(await readFile(worker, "utf8")).toBe(published);
  }
});

// The public view must never inherit staff notes, paths or unchecked claims.
test("a learner can follow the same review on either site without staff access", async () => {
  const root = await makeRoot();
  const data = fixture();
  data.items[0].review = {
    order: 1,
    anchor: "install",
    label: "نصب",
    score: 3,
    issue: "دسترسی",
    gaps: ["بررسی روی دستگاه واقعی"],
    related: [],
  };
  data.changes = [
    {
      date: data.updated,
      ref: data.release,
      title: "SECRET TITLE",
      detail: "STAFF ONLY",
      state: "local",
      proofs: [
        {
          area: "R87",
          fix: "<i>راهنما</i>",
          proof: "بررسی لینک",
          verified: { en: data.updated, de: data.updated },
        },
      ],
    },
  ];
  data.handoff = { prompt: "PRIVATE HANDOFF" };
  await saveSource(root, data);
  const pages = outputs
    .slice(1, 3)
    .map((p) => p.replace("/roadmap.html", "/improvements.html"));
  const rendered = await synchronizeRoadmap({ root });
  for (const p of pages) {
    expect(rendered).toContain(p);
    const html = await readFile(resolve(root, p), "utf8");
    expect(html).toContain('id="install"');
    expect(html).toContain("&lt;i&gt;راهنما&lt;/i&gt;");
    expect(html).not.toMatch(
      /PRIVATE HANDOFF|STAFF ONLY|SECRET TITLE|<script|<i>|data-score=|Stale files|Check\s*<\//,
    );
    expect(html).not.toContain('data-done="true"');
  }
  // The last verified fix may leave a criterion with no remaining gaps.
  data.items[0].review.gaps = [];
  data.changes[0].state = "published";
  await saveSource(root, data);
  await synchronizeRoadmap({ root });
  const p = resolve(root, pages[0]);
  expect(await readFile(p, "utf8")).toContain('data-done="true"');
  expect(renderRoadmap(data)).toContain('data-score="3"');
  expect(renderRoadmapMarkdown(data)).toContain("- [x] <i>راهنما</i>");
  expect(await readFile(p, "utf8")).not.toContain('class="pending"');
  const badOrder = structuredClone(data);
  badOrder.items[0].review.order = "<i>not a number</i>";
  expect(() => renderRoadmap(badOrder)).toThrow("Invalid review mapping");
  delete data.changes[0].proofs[0].verified.de;
  await saveSource(root, data);
  await synchronizeRoadmap({ root });
  expect(await readFile(p, "utf8")).not.toContain('data-done="true"');
  await writeFile(p, "stale");
  await expect(
    synchronizeRoadmap({ root, app: "en", check: true }),
  ).rejects.toThrow("improvements.html");
  await synchronizeRoadmap({ root, app: "de", check: true });
});

test("ten review areas keep their original ratings private and separate open work from released fixes", async () => {
  const data = JSON.parse(
    await readFile(
      resolve(repositoryRoot, "docs/language-apps-roadmap.json"),
      "utf8",
    ),
  );
  const areas = [
    ...data.items,
    ...data.work.batches.flatMap((b) => b.items),
  ].filter((x) => x.review);
  expect(areas).toHaveLength(10);
  expect(areas.map((x) => x.review.score).sort((a, b) => a - b)).toEqual([
    3, 4, 5.5, 6, 6.5, 7, 7, 7.5, 8, 8.5,
  ]);
  expect(new Set(areas.map((x) => x.review.anchor)).size).toBe(10);
  for (const a of areas) {
    expect(a.review.gaps.every((gap) => gap.trim().length > 0)).toBe(true);
    expect(
      data.changes.some((c) => c.proofs?.some((p) => p.area === a.id)),
    ).toBe(true);
  }
  const rows = renderRoadmap(data);
  expect(rows).toContain('id="quality"');
  expect(rows).toContain("improvements.html");
  expect(rows).toContain("W26");
  expect(rows).toContain("W32");
});

// The owner should be able to isolate real requests without having to sort
// through publication-only notes. No staff data belongs on this public page.
test("owner requests follow their exact gaps, disappear on closure and never attach to a proof", async () => {
  const root = await makeRoot();
  const data = fixture();
  const first = "نمونهٔ نوشتاری",
    second = "زمان بررسی";
  const a = (data.items[0].review = {
    order: 1,
    anchor: "install",
    label: "نصب",
    score: 3,
    issue: "آغاز",
    gaps: [second, first],
    related: [],
    gapReasons: {
      [first]: "دادهٔ تازه لازم است.",
      [second]: "نتیجهٔ بازگشت لازم است.",
    },
    ownerRequests: {
      [first]: "از دو مدرس <مستقل> کمک بگیر.",
      [second]: "فردای تمرین برگرد.",
    },
  });
  data.changes = [
    {
      date: "2026-01-02",
      ref: "2026.01.02.1",
      title: "کار محلی",
      state: "local",
      detail: "STAFF ONLY",
      proofs: [
        {
          area: "R87",
          fix: "مرحلهٔ اجرا",
          proof: "PRIVATE",
          openReason: "بررسی محلی انجام شد.",
        },
      ],
    },
  ];
  const pages = outputs
    .slice(1, 3)
    .map((p) => p.replace("/roadmap.html", "/improvements.html"));
  const read = async () => {
    await saveSource(root, data);
    await synchronizeRoadmap({ root });
    return Promise.all(pages.map((p) => readFile(resolve(root, p), "utf8")));
  };
  for (const html of await read()) {
    expect(html).toContain('id="show-owner"');
    // Sharing a preview needs its own release checks. Keep those rows
    // separate from actions that require the owner and from public ticks.
    expect(html).toContain('id="show-local"');
    expect(html.match(/data-local-change="true"/gu)).toHaveLength(1);
    expect(html).toContain("در انتظار انتشار (۱)");
    expect(html).toContain("۱ تغییر محلی منتظر انتشار و بررسی در هر دو سایت");
    expect(html).toContain("۲ مورد به کمک شما نیاز دارد");
    expect(html.match(/data-owner-request="true"/gu)).toHaveLength(2);
    expect(html.match(/class="owner-request"/gu)).toHaveLength(2);
    expect(html).toContain("نیاز به شما (۲)");
    // People can record evidence later without sending files via the site.
    expect(html).toContain("مسئول و مدرک لازم برای ثبت");
    expect(html).toContain("از دو مدرس &lt;مستقل&gt; کمک بگیر.");
    expect(html).not.toMatch(/PRIVATE|STAFF ONLY|<مستقل>|<script/u);
    const asks = html
      .split('<li data-done="false"')
      .slice(1)
      .map((x) => x.split("</li>")[0]);
    expect(asks[0]).not.toContain("owner-request");
    expect(asks[1]).toContain("فردای تمرین برگرد.");
    expect(asks[2]).toContain("از دو مدرس");
  }
  expect(renderRoadmap(data)).toContain("فردای تمرین برگرد.");
  expect(renderRoadmapMarkdown(data)).toContain("فردای تمرین برگرد.");
  a.gaps = [];
  for (const html of await read()) {
    expect(html).not.toContain('id="show-owner"');
    expect(html).not.toContain("از دو مدرس");
  }
  // After deployment one site can still be waiting for confirmation.
  // It is no longer a local build and must not be presented as complete.
  data.changes[0].state = "published";
  data.changes[0].proofs[0].verified = { de: "2026-01-02" };
  for (const html of await read()) {
    expect(html).not.toContain('id="show-local"');
    expect(html).not.toContain('data-local-change="true"');
    expect(html).not.toContain('data-done="true"');
    expect(html).toContain("تأیید نسخهٔ عمومی انگلیسی هنوز ثبت نشده است.");
  }
});

// Keep private evidence, teacher passwords and local paths out of requests.
// The test follows remaining gaps, so closing one removes its requirement.
test("each remaining gap has its own public, actionable Persian owner request", async () => {
  const data = JSON.parse(
    await readFile(
      resolve(repositoryRoot, "docs/language-apps-roadmap.json"),
      "utf8",
    ),
  );
  const asks = new Set();
  // Closing a sibling gap must never renumber an existing evidence record.
  const recordKeys = new Set();
  for (const item of [
    ...data.items,
    ...data.work.batches.flatMap((b) => b.items),
  ]) {
    const review = item.review;
    if (!review?.gaps.length) continue;
    expect(Object.keys(review.ownerRequests ?? {}).sort(), item.id).toEqual(
      [...review.gaps].sort(),
    );
    // Keep a stable public reference to each private log row. The entry
    // identifies the responsible role and the evidence, never personal data.
    for (const gap of review.gaps) {
      const message = review.ownerRequests[gap];
      const key = message.match(/^\[([RW]\d+-[1-9]\d*)\]/)?.[1];
      expect(key?.startsWith(item.id + "-")).toBeTrue();
      expect(recordKeys.has(key)).toBeFalse();
      recordKeys.add(key);
      expect(message).toContain("ثبت");
      expect(message).not.toContain("داور مسلط به فارسی");
      expect(message).toMatch(/\p{Script=Arabic}/u);
      expect(message).not.toMatch(
        /https?:|@|[A-Z]:[\\/]|127\.0\.0\.1|artifacts\/|teacher\.local|password|token/iu,
      );
      expect(message.length).toBeLessThanOrEqual(245);
      expect(asks.has(message)).toBeFalse();
      asks.add(message);
    }
  }
});

// Every existing reference remains discoverable; internal titles stay private.
test("a public release shows only approved reference names, with the original scope and status", async () => {
  const root = await makeRoot();
  const data = fixture();
  data.items[0].review = {
    order: 1,
    anchor: "install",
    label: "نصب",
    score: 3,
    issue: "آغاز",
    gaps: [],
    related: [],
  };
  data.items[0].publicLabel = "نمونهٔ قابل نمایش";
  data.items[0].title = "internal-only note";
  data.work = {
    batches: [
      {
        title: "Archive",
        items: [
          {
            id: "W03",
            status: "published",
            app: "en",
            publicLabel: "دامنهٔ انگلیسی",
            title: "hidden note",
            detail: "STAFF",
            label: { en: "label", de: "label" },
          },
        ],
      },
    ],
  };
  await saveSource(root, data);
  await synchronizeRoadmap({ root });
  const html = await readFile(
    resolve(root, outputs[1].replace("/roadmap.html", "/improvements.html")),
    "utf8",
  );
  expect(html).toContain('data-ref="R87" data-status="tested"');
  expect(html).toContain('data-ref="W03" data-status="published"');
  expect(html).toContain("دامنهٔ انگلیسی");
  expect(html).not.toMatch(/internal-only note|hidden note|STAFF/);
});

// A private study or desktop maintenance test can end without becoming a
// public web feature. Keep unverified, altered or one-sided checks pending.
test("local completion requires two valid dates and the original evidence, never earns a web tick", async () => {
  const root = await makeRoot(),
    data = fixture();
  data.items[0].review = {
    order: 1,
    anchor: "feedback",
    label: "بازخورد",
    issue: "بررسی",
    gaps: ["بررسی مستقل"],
    related: [],
  };
  const verified = (scope) => {
    const p = {
      area: "R87",
      scope,
      fix: "تغییر " + scope,
      proof: "PRIVATE_PROOF_" + scope,
      openReason: "این بررسی در محیط جداگانه انجام می‌شود.",
    };
    const check = {
      en: data.updated,
      de: data.updated,
      evidence: "PRIVATE_RESULT_" + scope,
      result: "passed",
    };
    // The fingerprint is an integrity check, not a credential or signature.
    check.digest = createHash("sha256")
      .update(
        JSON.stringify([
          data.release,
          p.area,
          p.scope,
          p.fix,
          p.proof,
          check.en,
          check.de,
          check.evidence,
        ]),
      )
      .digest("hex");
    return { ...p, localCheck: check };
  };
  const study = verified("private"),
    desktop = verified("desktop");
  data.changes = [
    {
      date: data.updated,
      ref: data.release,
      title: "پژوهش",
      detail: "",
      state: "published",
      proofs: [study, desktop],
    },
  ];
  const pages = async () => {
    await saveSource(root, data);
    await synchronizeRoadmap({ root });
    return Promise.all(
      outputs
        .slice(1, 3)
        .map((path) =>
          readFile(
            resolve(root, path.replace("/roadmap.html", "/improvements.html")),
            "utf8",
          ),
        ),
    );
  };
  for (const html of await pages()) {
    expect(html.match(/data-local-check="true"/gu)).toHaveLength(2);
    expect(html.match(/data-local-change="true"/gu)).toHaveLength(2);
    expect(html).toContain("<strong>۱</strong> کار باز");
    expect(html).toContain("<strong>۲</strong> تکمیل محلی");
    expect(html).not.toContain('data-done="true"');
    expect(html.match(/چرا باز است؟/gu)).toHaveLength(1);
    expect(html).not.toContain("PRIVATE_");
    expect(html).not.toContain(study.localCheck.digest);
  }
  expect(renderRoadmapMarkdown(data)).toContain("تکمیل محلی");
  for (const altered of [
    { ...study, fix: "یک کار دیگر" },
    { ...study, proof: "Another report" },
    { ...study, localCheck: undefined },
    { ...study, localCheck: desktop.localCheck },
    ...[
      { en: "" },
      { de: null },
      { de: "2026-02-31" },
      { en: "1999-01-01" },
      { de: "2126-01-01" },
      { evidence: "changed" },
      { result: "partial" },
    ].map((fields) => ({
      ...study,
      localCheck: { ...study.localCheck, ...fields },
    })),
  ]) {
    data.changes[0].proofs = [altered, desktop];
    for (const html of await pages()) {
      expect(html).toContain("<strong>۲</strong> کار باز");
      expect(html.match(/data-local-check="true"/gu)).toHaveLength(1);
      expect(html).not.toContain('data-done="true"');
      expect(html).not.toContain("PRIVATE_");
    }
  }
});
