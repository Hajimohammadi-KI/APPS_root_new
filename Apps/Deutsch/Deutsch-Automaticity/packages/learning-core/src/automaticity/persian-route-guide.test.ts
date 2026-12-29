import { expect, test } from "bun:test";
import {
  persianRouteGuide,
  persianRouteGuideHref,
} from "./persian-route-guide";

test("every learner activity route has a short Persian path", () => {
  for (const [language, routes] of [
    [
      "de",
      [
        "/",
        "/heute",
        "/grammatik",
        "/studio",
        "/fortschritt",
        "/fehler",
        "/wiederholungen",
        "/fertigkeiten",
        "/audio",
        "/ressourcen",
        "/automatik",
        "/einstellungen",
        "/lehrkraft",
      ],
    ],
    [
      "en",
      [
        "/",
        "/daily",
        "/grammar",
        "/studio",
        "/progress",
        "/errors",
        "/notebook",
        "/integrated-skills",
        "/library",
        "/resources",
        "/flashcards",
        "/settings",
        "/teacher",
      ],
    ],
  ] as const) {
    for (const route of routes) {
      const guide = persianRouteGuide(route, language);
      expect(guide?.steps.length).toBeGreaterThanOrEqual(3);
      expect(guide?.title.length).toBeGreaterThan(5);
    }
  }
});

test("practice and non-learner routes do not add a duplicate learning path", () => {
  expect(persianRouteGuide("/practice", "de")).toBeNull();
  expect(persianRouteGuide("/privacy", "en")).toBeNull();
});

test("home guidance names the actual primary action in each app", () => {
  for (const lang of ["en", "de"] as const) {
    const steps = persianRouteGuide("/", lang)?.steps.join(" ");
    expect(steps).toContain("شروع اولین تمرین");
    expect(steps).toContain("ادامهٔ تمرین نیمه‌کاره");
  }
  expect(persianRouteGuide("/", "de")?.steps.join(" ")).toContain(
    "Plan fortsetzen",
  );
  expect(persianRouteGuide("/", "en")?.steps.join(" ")).toContain(
    "Continue my plan",
  );
  expect(persianRouteGuide("/", "en")?.steps.join(" ")).not.toContain(
    "Plan fortsetzen",
  );
});

test("topic guide links to the selected grammar lesson in both apps", () => {
  for (const [path, lang, topic, level] of [
    ["/grammatik", "de", "haben", "A1"],
    ["/grammar", "en", "Past simple: regular verbs", "A2"],
  ] as const) {
    const guide = persianRouteGuide(path, lang)!;
    const href = persianRouteGuideHref(path, guide, topic, level);
    const url = new URL(href, "https://local.invalid");
    expect(url.pathname).toBe("/practice");
    expect(url.searchParams.get("topic")).toBe(topic);
    expect(url.searchParams.get("level")).toBe(level);
  }
  expect(
    persianRouteGuideHref(
      "/grammatik",
      persianRouteGuide("/grammatik", "de")!,
      "  ",
      "A1",
    ),
  ).toBe("/practice");
  expect(
    persianRouteGuideHref(
      "/heute",
      persianRouteGuide("/heute", "de")!,
      "haben",
      "A1",
    ),
  ).toBe("/practice");
});
