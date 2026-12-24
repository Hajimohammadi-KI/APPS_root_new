import { persianTaskSteps, persianTaskSummary } from "./persian-task-guide";
import { readSupportLanguage } from "./support-language";
import type { Language } from "./contracts";
import { promptTextParts } from "./prompt-text";

// The two existing grammar libraries own their question and draft lifecycle.
// Observe only question text; this panel never writes inputs, storage or scores.
const script = document.currentScript;
const language = script?.getAttribute("data-language");
const prompt = document.getElementById("exercisePrompt");
if ((language === "en" || language === "de") && prompt) {
  const guide = document.createElement("details");
  guide.id = "library-task-instructions";
  guide.open = false;
  guide.lang = "fa";
  guide.dir = "rtl";
  guide.style.cssText =
    "margin:10px 0;padding:6px 12px;border:1px solid #cfe2e3;border-radius:12px;background:#fff5d7;color:#08364a;text-align:right;font:16px/1.85 Tahoma,Arial,sans-serif;overflow-wrap:anywhere";
  const anchor = prompt.closest(".exercise-title") ?? prompt;
  anchor.after(guide);
  let previous = "";
  const render = () => {
    const text = prompt.textContent?.trim() ?? "";
    const source = prompt.dataset.sourcePrompt ?? text;
    const stage =
      prompt.dataset.taskStage === "produce" ? "produce" : "retrieve";
    const support = readSupportLanguage(language as Language);
    const signature = JSON.stringify([text, source, stage, support]);
    if (signature === previous) return;
    previous = signature;
    const fragments = promptTextParts(text, language as Language).map(
      (part) => {
        const span = document.createElement("span");
        span.lang = part.lang;
        span.dir = part.dir;
        span.style.cssText = `display:block;unicode-bidi:isolate;white-space:pre-line;${part.breakBefore ? "margin-top:8px" : ""}`;
        span.textContent = part.text;
        return span;
      },
    );
    prompt.replaceChildren(...fragments);
    guide.hidden = support !== "fa" || !text;
    guide.replaceChildren();
    if (guide.hidden) return;
    const heading = document.createElement("summary");
    const cue = persianTaskSummary(
      language as Language,
      stage,
      "writing",
      source,
    );
    // A generic paraphrase repeats the prompt. Leave it inside the disclosure so the
    // collapsed summary is a short, recognizable control on small screens.
    const brief =
      !cue.startsWith("با توجه به موقعیت سؤال،") &&
      !/[\u0600-\u06ff]/u.test(text) &&
      cue.length <= 72;
    heading.textContent = brief ? cue : "راهنمای پاسخ";
    heading.style.cssText =
      "cursor:pointer;font-weight:700;min-height:44px;align-content:center";
    const list = document.createElement("ol");
    list.style.cssText = "margin:8px 0 0;padding-inline-start:24px";
    for (const step of persianTaskSteps(
      language as Language,
      stage,
      "writing",
      source,
    )) {
      if (brief && step === cue) continue;
      const item = document.createElement("li");
      item.textContent = step;
      list.append(item);
    }
    guide.append(heading, list);
  };
  new MutationObserver(render).observe(prompt, {
    childList: true,
    subtree: true,
    characterData: true,
  });
  window.addEventListener("storage", render);
  window.addEventListener("automaticity:support-language", render);
  document.addEventListener("change", render);
  render();
}
