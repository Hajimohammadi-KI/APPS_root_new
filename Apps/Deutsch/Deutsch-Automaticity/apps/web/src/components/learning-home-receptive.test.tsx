import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { LearningHome } from "./learning-home";
import { ReceptiveReviewSummary } from "./receptive-review-summary";
test("a due receptive question is counted and has a direct next action on home", () => {
  const html = renderToStaticMarkup(
    <LearningHome
      language="de"
      name="Learner"
      level="A1"
      ready
      daily={{
        responses: 0,
        goal: 3,
        paused: false,
        streak: 0,
        week: [],
        hasHistory: true,
        dueReviews: 1,
        repairs: 0,
        percentage: 0,
        receptiveNext: {
          title: "A1 · Library",
          href: "/fortschritt#receptive-reviews",
        },
      }}
    >
      <p>Evidence</p>
    </LearningHome>,
  );
  expect(html.match(/<a[^>]+class="lh-primary"[^>]+>/u)?.[0]).toContain(
    'href="/fortschritt#receptive-reviews"',
  );
  expect(html).toContain("A1 · Library");
  expect(html.match(/<a class="lh-metric"[^>]+>/u)?.[0]).toContain(
    'href="/fortschritt#receptive-reviews"',
  );
});

for (const priority of ["paused", "repair"])
  test(`a receptive review does not displace ${priority}`, () => {
    const html = renderToStaticMarkup(
      <LearningHome
        language="de"
        name="Learner"
        level="A1"
        ready
        daily={{
          responses: 0,
          goal: 3,
          paused: priority === "paused",
          streak: 0,
          week: [],
          hasHistory: true,
          dueReviews: 1,
          repairs: priority === "repair" ? 1 : 0,
          percentage: 0,
          receptiveNext: {
            title: "A1 · Library",
            href: "/fortschritt#receptive-reviews",
          },
        }}
      >
        <p>Evidence</p>
      </LearningHome>,
    );
    expect(html.match(/<a[^>]+class="lh-primary"[^>]+>/u)?.[0]).toContain(
      'href="/practice"',
    );
  });

test("German receptive review summary declares its Persian support language", () => {
  const html = renderToStaticMarkup(<ReceptiveReviewSummary language="de" />);
  expect(html).toMatch(/<summary[^>]*lang="fa"[^>]*>مرور خواندن و شنیدن/u);
});
