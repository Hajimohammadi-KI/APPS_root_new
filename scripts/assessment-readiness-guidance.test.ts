import { expect, test } from "bun:test";
import { SCOPE_INPUTS, SCOPE_OUTPUT } from "./lib/grammar-scope-files";

for (const [language, app] of [
  ["en", "English/English-Automaticity"],
  ["de", "Deutsch/Deutsch-Automaticity"],
] as const) {
  test(`${language} readiness gives the teacher exact cycle links without claiming human validation`, async () => {
    const base = `Apps/${app}/apps/web/public/`;
    const data = await Bun.file(base + "assessment-readiness.json").json();
    const catalog = await Bun.file(
      base + "learning-core/curriculum-" + data.language + ".json",
    ).json();
    expect(data.contentVersion).toBe(catalog.version);
    const html = await Bun.file(base + "assessment-readiness.html").text();
    expect(data.reviewReadiness?.status).toBe("awaiting_human_evidence");
    expect(data.reviewReadiness?.contentReviewedTasks).toBe(0);
    expect(data.reviewReadiness?.evaluatorApprovedTasks).toBe(0);
    expect(data.reviewReadiness?.selectedCycleReviewLinks).toHaveLength(6);
    // The full reference inventory is now present. Verify it directly so that
    // a stale readiness report can neither invent nor hide a missing file.
    for (const file of [...SCOPE_INPUTS, SCOPE_OUTPUT])
      expect(await Bun.file(file).exists(), file).toBeTrue();
    expect(data.reviewReadiness?.missingExpandedScopeFiles).toEqual([]);
    for (const link of data.reviewReadiness.selectedCycleReviewLinks) {
      expect(link.url).toBe(
        `/learning-core/content-review.html?unit=${link.unitId}&focus=cycle`,
      );
      expect(html).toContain(link.url.replaceAll("&", "&amp;"));
      expect(link.unitId.startsWith(language + ".")).toBe(true);
    }
    // The protected handoff is a reviewer surface. An English or German
    // teacher must be able to reach the six units without reading Persian.
    expect(html).toContain(`<html lang="${language}" dir="ltr">`);
    expect(html).not.toMatch(/\p{Script=Arabic}|lang="fa"|dir="rtl"/u);
    expect(html).toContain('src="/learning-core/staff-guard.js"');
    expect(html).toContain(
      language === "en"
        ? "Download the JSON file"
        : "Lade die JSON-Datei herunter",
    );
    expect(html).toContain(
      language === "en"
        ? "two independent reviewers"
        : "zwei unabhängige Prüfpersonen",
    );
    // A teacher should not be sent to a developer-only benchmark page.
    expect(html).not.toContain('href="/assessment-benchmarks.html"');
    expect(html.match(/<article\b/g)?.length).toBe(data.units.length);
  });
  test(`${language} study preparation is distinct from a completed study and exposes no future questions`, async () => {
    const base = `Apps/${app}/apps/web/public/`;
    const data = await Bun.file(base + "assessment-readiness.json").json();
    const study = data.personalStudyPreparation;
    expect(study?.status).toBe("awaiting_human_evidence");
    expect(study?.actualObservations).toBe(0);
    expect(study?.activePlan).toBe(false);
    expect(study?.automaticMasteryGranted).toBe(false);
    expect(study?.causalBenefitEstablished).toBe(false);
    expect(
      study?.phases.map((phase: { phase: string }) => phase.phase),
    ).toEqual(["pre", "post", "day7", "day30"]);
    expect(JSON.stringify(study)).not.toMatch(
      /"(?:prompt|acceptedAnswers|solution|response)"/u,
    );
    const html = await Bun.file(base + "assessment-readiness.html").text();
    // Follow-up names and limitations remain visible in both languages.
    const copy =
      language === "en"
        ? [
            "Prepare the writing study",
            "Day 7",
            "Day 30",
            "After practice",
            "no active study",
          ]
        : [
            "Schreibstudie vorbereiten",
            "Tag 7",
            "Tag 30",
            "Nach dem Üben",
            "keine aktive Studie",
          ];
    for (const phrase of copy) expect(html).toContain(phrase);
  });
}
