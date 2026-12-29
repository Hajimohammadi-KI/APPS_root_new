import { expect, test } from "bun:test";
import { getAppHelpManual } from "./app-usage-guide";
for (const target of ["en", "de"] as const) {
  for (const locale of [target, "fa"] as const) {
    test(
      target +
        " " +
        locale +
        " complete help has real routes, placement limits and troubleshooting",
      () => {
        const manual = getAppHelpManual(target, locale);
        expect(manual.chapters.map((c) => c.id)).toEqual([
          "help-start",
          "help-placement",
          "help-practice",
          "help-skills",
          "help-progress",
          "help-settings",
          "help-offline",
          "help-troubleshooting",
        ]);
        expect(
          manual.chapters.find((c) => c.id === "help-placement")?.actions[0]
            ?.href,
        ).toBe("/#placement-check");
        expect(
          manual.chapters.find((c) => c.id === "help-offline")?.actions[0]
            ?.href,
        ).toBe("/#offline-ready");
        expect(
          manual.chapters
            .find((c) => c.id === "help-placement")
            ?.body.join(" "),
        ).toContain("CEFR");
        expect(
          manual.chapters
            .find((c) => c.id === "help-placement")
            ?.body.join(" "),
        ).toMatch(/24.36|۲۴.{1,8}۳۶/);
        expect(
          manual.chapters
            .find((c) => c.id === "help-troubleshooting")
            ?.actions.some((a) => a.href === "#local-report"),
        ).toBe(true);
        for (const c of manual.chapters) {
          expect(c.body.length).toBeGreaterThan(1);
          expect(c.actions.length).toBeGreaterThan(0);
          expect(new Set(c.actions.map((a) => a.href)).size).toBe(
            c.actions.length,
          );
        }
      },
    );
  }
}
