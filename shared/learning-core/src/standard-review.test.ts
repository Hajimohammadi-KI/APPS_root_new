import { expect, test } from "bun:test";
import { auditPacket } from "./review-audit";
import { makeDiscourseSheet } from "./review-sheet";
import { makeStandardReview } from "./standard-review";

type Language = "en" | "de";
// Test-only responses never leave memory. Distinct codes do not prove actual independence.
function returned(
  language: Language,
  html: string,
  reviewer: string,
  verdicts: string[] = [],
) {
  const rows = [...html.matchAll(/<article data-id="([a-f0-9]+)"/gu)].map(
    ([_, id], i) => ({
      id: id!,
      verdict: verdicts[i] ?? "useful",
      observation: "Private observation " + i,
      next: "Private revision " + i,
    }),
  );
  return {
    format: "language-review-v1",
    kind: "discourse",
    language,
    reviewer,
    independent: true,
    exposure: "opened",
    qualification: "Qualified teacher",
    rows,
  };
}

for (const language of ["en", "de"] as const) {
  const scope = { language, kind: "discourse" } as const;
  const custom = async (n: number) =>
    (await makeDiscourseSheet(
      language,
      Array.from({ length: n }, (_, i) => ({
        level: i < 6 ? "C1" : "C2",
        text:
          language === "de"
            ? `Gruppe ${i} verbesserte sich. Dennoch bleiben Fragen offen.`
            : `Group ${i} improved. However, questions remain.`,
      })),
    ))!;
  // Agreement on a bad recommendation is itself a reason to revise the guidance.
  test(
    language + " distinguishes agreed revisions from useful feedback",
    async () => {
      const html = await custom(1);
      for (const verdict of ["revise", "misleading", "uncertain"]) {
        const report = await auditPacket(
          {
            html,
            first: returned(language, html, "A1", [verdict]),
            second: returned(language, html, "A2", [verdict]),
          },
          scope,
        );
        expect(report).toMatchObject({
          agreed: verdict === "uncertain" ? 0 : 1,
          standardPacket: false,
          actionRequired: 1,
          levels: { C1: { actionRequired: 1 }, C2: { actionRequired: 0 } },
        });
        expect(report.rows[0]?.actionRequired).toBe(true);
      }
    },
  );
  // Twelve unrelated samples cannot substitute for the reviewed bank.
  test(
    language + " checks the actual sample IDs, not just the two level totals",
    async () => {
      const html = await custom(12);
      const report = await auditPacket(
        {
          html,
          first: returned(language, html, "A1"),
          second: returned(language, html, "A2"),
        },
        scope,
      );
      expect(report).toMatchObject({
        standardPacket: false,
        actionRequired: 0,
        readyForProduction: false,
      });
    },
  );
  // A single placeholder previously satisfied mandatory explanatory fields.
  test(
    language + " requires a descriptive qualification and both review notes",
    async () => {
      const html = await custom(1);
      for (const filler of [
        "x",
        "---",
        "n/a",
        "123",
        "x x x",
        "TBD",
        "....x ...",
      ]) {
        for (const field of ["qualification", "observation", "next"] as const) {
          const second = returned(language, html, "A2");
          if (field === "qualification") second.qualification = filler;
          else second.rows[0]![field] = filler;
          await expect(
            auditPacket(
              { html, first: returned(language, html, "A1"), second },
              scope,
            ),
          ).rejects.toThrow();
        }
      }
    },
  );
  // Case IDs alone survive edits to the choices a teacher actually sees.
  test(
    language + " rejects edited verdict labels as a standard review",
    async () => {
      const html = await makeStandardReview(language);
      const first = returned(language, html, "A1");
      const second = returned(language, html, "A2");
      const edited = html.replace(
        /value="useful" required>[^<]+/u,
        'value="useful" required>Misleading',
      );
      const report = await auditPacket({ html: edited, first, second }, scope);
      expect(report.standardPacket).toBe(false);
      // Text editors on Windows can change line endings without changing the form.
      const windows = html.replace(/\r?\n/gu, "\r\n");
      expect(
        (await auditPacket({ html: windows, first, second }, scope))
          .standardPacket,
      ).toBe(true);
    },
  );
  // Opposite response ordering must not change which example requires work.
  test(
    language +
      " official packet binds current C1/C2 guidance and lists actionable items",
    async () => {
      const html = await makeStandardReview(language);
      const first = returned(language, html, "A1");
      const second = returned(language, html, "A2");
      const healthy = await auditPacket({ html, first, second }, scope);
      expect(healthy).toMatchObject({
        standardPacket: true,
        actionRequired: 0,
        agreed: 12,
        readyForProduction: false,
        levels: { C1: { useful: 6 }, C2: { useful: 6 } },
      });
      first.rows[0]!.verdict = second.rows[0]!.verdict = "revise";
      second.rows[6]!.verdict = "misleading";
      second.rows.reverse();
      const report = await auditPacket({ html, first, second }, scope);
      expect(report).toMatchObject({
        standardPacket: true,
        unresolved: 1,
        agreed: 11,
        actionRequired: 2,
        levels: {
          C1: { reviewed: 6, actionRequired: 1, useful: 5, flagged: 0 },
          C2: { reviewed: 6, actionRequired: 1, useful: 5, flagged: 1 },
        },
      });
      expect(
        report.rows.filter((r) => r.actionRequired).map((r) => r.id),
      ).toEqual([first.rows[0]!.id, first.rows[6]!.id]);
      expect(JSON.stringify(report)).not.toMatch(/Private|Qualified teacher/u);
    },
  );
}
