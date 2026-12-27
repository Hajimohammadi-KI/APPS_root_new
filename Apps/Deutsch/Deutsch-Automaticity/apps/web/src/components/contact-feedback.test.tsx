import { expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FEEDBACK_EMAIL } from "@automaticity/learning-core/feedback";

import PrivacyPage from "@/app/privacy/page";
import SupportPage from "@/app/support/page";
import { ContactFeedback } from "@/components/contact-feedback";

test("das Kontaktformular benennt Felder, Grenze und Adresse", () => {
  const html = renderToStaticMarkup(
    createElement(ContactFeedback, {
      address: "feedback@example.org",
      release: "2026.12.19.1",
    }),
  );
  expect(html).toContain('id="contact"');
  // The fragment target must announce the heading without giving the
  // textarea focus or opening the keyboard on a touch device.
  expect(html).toMatch(/<h2[^>]*id="contact-title"[^>]*tabindex="-1"/iu);
  expect(html).toContain("Kontakt");
  expect(html).toContain('for="contact-category"');
  expect(html).toContain('for="contact-message"');
  expect(html).toContain('maxLength="1500"');
  expect(html).toContain('href="mailto:feedback@example.org"');
  expect(html).toContain("E-Mail schreiben");
  expect(html).toContain("Nachricht kopieren");
});

test("Support und Datenschutz zeigen Kontakt erst mit konfigurierter Adresse", () => {
  const support = renderToStaticMarkup(createElement(SupportPage));
  const privacy = renderToStaticMarkup(createElement(PrivacyPage));
  if (FEEDBACK_EMAIL) {
    expect(support).toContain('id="contact"');
    expect(privacy).toContain(FEEDBACK_EMAIL);
  } else {
    expect(support).not.toContain('id="contact"');
    expect(support).toContain('id="local-report"');
    expect(support).toContain('id="download-feedback"');
    expect(privacy).toContain("/support#local-report");
    expect(support).not.toContain("mailto:");
    expect(privacy).not.toContain("mailto:");
    expect(privacy).toContain("Installations- und Supporthilfe öffnen");
  }
});
