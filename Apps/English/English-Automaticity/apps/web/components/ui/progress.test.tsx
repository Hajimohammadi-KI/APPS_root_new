import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { Progress } from "./progress";

test("a known progress value is exposed to assistive technology, including zero", () => {
  for (const value of [0, 50, 100]) {
    const html = renderToStaticMarkup(
      <Progress value={value} aria-label="Practice progress" />,
    );
    expect(html).toContain(`aria-valuenow="${value}"`);
    expect(html).not.toContain('data-state="indeterminate"');
  }
});
