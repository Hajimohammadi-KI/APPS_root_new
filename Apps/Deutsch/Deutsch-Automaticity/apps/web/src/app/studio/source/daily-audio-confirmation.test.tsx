import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { DailyCompleteDialog } from "./studio-cards";

test("the completion dialog reports the saved audio, not just microphone capture", () => {
  for (const audioStored of [false, true]) {
    const close = () => undefined;
    const html = renderToStaticMarkup(
      <DailyCompleteDialog
        audioStored={audioStored}
        onReturn={close}
        onPractiseAgain={close}
        onReviewMistakes={close}
      />,
    );
    expect(html).toContain(
      audioStored
        ? "Aufnahme, Transkript"
        : "Die Aufnahme wurde nicht gespeichert.",
    );
  }
});
