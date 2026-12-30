import { expect, test } from "bun:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { FEEDBACK_EMAIL } from "@automaticity/learning-core/feedback";
import SupportPage from "@/app/support/page";
import PrivacyPage from "@/app/privacy/page";
import { ContactFeedback } from "@/features/components/contact-feedback";

test("the contact form names its fields, limit and address", () => {
  const html = renderToStaticMarkup(
    createElement(ContactFeedback, {
      address: "feedback@example.org",
      release: "2026.12.19.1",
    }),
  );
  expect(html).toContain('id="contact"');
  // Die CSS-Korrektur muss auf das lokale Formular begrenzt bleiben.
  expect(html).toContain("contact-report-form");
  // The fragment target must announce the heading without giving the
  // textarea focus or opening the keyboard on a touch device.
  expect(html).toMatch(/<h2[^>]*id="contact-title"[^>]*tabindex="-1"/iu);
  expect(html).toContain("Contact us");
  expect(html).toContain('for="contact-category"');
  expect(html).toContain('for="contact-message"');
  expect(html).toContain('maxLength="1500"');
  expect(html).toContain('href="mailto:feedback@example.org"');
  expect(html).toContain("Write email");
  expect(html).toContain("Copy message");
});

test("support and privacy pages hide contact until an address is configured", () => {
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
    expect(privacy).toContain("Open installation and support guide");
  }
});
