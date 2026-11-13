import {
  cefrCurriculum,
  FERTIGKEITEN,
  grammarUnits,
  receptiveSamples,
  additionalReceptiveSamples,
} from "@grammar/content";
import type { SupportLanguage } from "@automaticity/learning-core/automaticity";
import { IntegratedReceptiveSample } from "./integrated-receptive-sample";

type IntegratedSkillsPathCardsProps = {
  levels: readonly (typeof cefrCurriculum)[number][];
  skills: readonly (typeof FERTIGKEITEN)[number][];
  language: SupportLanguage;
};

export function IntegratedSkillsPathCards({
  levels,
  skills,
  language,
}: IntegratedSkillsPathCardsProps) {
  return (
    <section className="grid gap-4" aria-label="Ausgewählte Lernpfade">
      {levels.map((level) => {
        const grammarCount = grammarUnits.filter(
          (unit) => unit.level === level.stufe,
        ).length;
        const receptiveSample = receptiveSamples.find(
          (sample) => sample.level === level.stufe,
        );
        const secondReceptiveSample = additionalReceptiveSamples.find(
          (sample) => sample.level === level.stufe,
        );
        return (
          <details
            className="group overflow-hidden rounded-3xl border bg-card shadow-sm"
            data-level={level.stufe}
            key={level.stufe}
          >
            <summary className="flex cursor-pointer list-none items-center gap-4 p-5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:p-6">
              <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-primary text-xl font-black text-primary-foreground">
                {level.stufe}
              </span>
              <span className="min-w-0 flex-1">
                <strong className="block text-xl">
                  {level.themen.length} Themen · {grammarCount}{" "}
                  Grammatikbereiche
                </strong>
                <span className="mt-1 line-clamp-2 block text-sm text-muted-foreground">
                  {level.ziel}
                </span>
              </span>
              <span className="text-sm font-bold text-primary group-open:hidden">
                Öffnen
              </span>
              <span className="hidden text-sm font-bold text-primary group-open:inline">
                Schließen
              </span>
            </summary>

            <div className="border-t p-5 sm:p-6">
              <div className="grid gap-4 lg:grid-cols-2">
                <article className="rounded-2xl border bg-secondary/35 p-5">
                  <h2 className="text-lg font-bold">
                    Themen und Lebensbereiche
                  </h2>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {level.themen.map((topic) => (
                      <span
                        className="rounded-full border bg-background px-3 py-1.5 text-sm font-medium"
                        key={topic}
                      >
                        {topic}
                      </span>
                    ))}
                  </div>
                </article>
                <article className="rounded-2xl border bg-secondary/35 p-5">
                  <h2 className="text-lg font-bold">Aktiver Wortschatz</h2>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {level.wortschatz.map((word) => (
                      <span
                        className="rounded-full bg-primary/10 px-3 py-1.5 text-sm font-semibold text-primary"
                        key={word}
                      >
                        {word}
                      </span>
                    ))}
                  </div>
                  <p className="mt-5 text-sm">
                    <strong>Aussprache:</strong> {level.aussprache}
                  </p>
                </article>
              </div>

              <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {skills.map((skill) => (
                  <article className="rounded-2xl border p-4" key={skill}>
                    <p className="text-xs font-black uppercase tracking-[0.14em] text-primary">
                      {skill}
                    </p>
                    <p className="mt-2 text-sm leading-6">
                      {level.kannBeschreibungen[skill]}
                    </p>
                  </article>
                ))}
              </div>
              {receptiveSample &&
              skills.some((skill) => skill === "Hören" || skill === "Lesen") ? (
                <IntegratedReceptiveSample
                  language={language}
                  sample={receptiveSample}
                />
              ) : null}
              {secondReceptiveSample &&
              skills.some((skill) => skill === "Hören" || skill === "Lesen") ? (
                <IntegratedReceptiveSample
                  language={language}
                  sample={secondReceptiveSample}
                  ordinal={2}
                />
              ) : null}
              <p className="mt-4 text-sm leading-6 text-muted-foreground">
                {language === "fa"
                  ? "برای تمرین بیشتر مسیر تمرین یا استودیو را باز کن؛ سطح انتخاب‌شدهٔ تو تغییر نمی‌کند."
                  : language === "en"
                    ? "For more practice, open your learning path or the conversation studio; your chosen level stays unchanged."
                    : "Öffne für weitere Übungen deinen Lernweg oder das Gesprächsstudio; dein gewähltes Niveau bleibt erhalten."}
              </p>
              <nav
                className="mt-2 flex flex-wrap gap-3"
                aria-label={
                  language === "fa"
                    ? "تمرین بیشتر"
                    : language === "en"
                      ? "More practice"
                      : "Weitere Übungen"
                }
              >
                <a
                  className="inline-flex min-h-11 items-center font-semibold underline"
                  href="/practice"
                >
                  {language === "fa"
                    ? "مسیر تمرین"
                    : language === "en"
                      ? "Learning path"
                      : "Lernweg"}
                </a>
                <a
                  className="inline-flex min-h-11 items-center font-semibold underline"
                  href="/studio"
                >
                  {language === "fa"
                    ? "استودیو گفت‌وگو"
                    : language === "en"
                      ? "Conversation studio"
                      : "Gesprächsstudio"}
                </a>
              </nav>
            </div>
          </details>
        );
      })}
    </section>
  );
}
