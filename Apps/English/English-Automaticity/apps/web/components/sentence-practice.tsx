"use client";
import { useRef, useState } from "react";
import { Check, ArrowRight } from "lucide-react";
import {
  sentenceTopics,
  sentencePick,
  trySentence,
  sentenceOptions,
  type SentenceItem,
  type CoachState,
} from "@automaticity/learning-core/automaticity";

const labels = {
  de: {
    title: "Satzbau",
    basic: "10 Themen",
    links: "Konnektoren und Verbstellung",
    today: "Für heute",
    practice: "Übung",
    topic: "Thema",
    find: "Wort oder Ausdruck suchen",
    placeholder: "z. B. obwohl, trotzdem, wenn",
    empty: "Kein Treffer. Versuche ein kürzeres Wort.",
    ask: "Welcher Satz passt im geschriebenen Standard besser?",
    rule: "Regel ansehen",
    right: "Richtig gewählt",
    retry: "Versuche es noch einmal",
    next: "Weiter",
    solved: "gelöst",
    saved: "Schon gelöst",
    note: "Nur hier gespeichert. Diese Übungen ändern weder dein Niveau noch deine Tagesziele.",
  },
  en: {
    title: "Sentence building",
    basic: "10 topics",
    links: "Connectors and word order",
    today: "Today’s pick",
    practice: "Exercise",
    topic: "Topic",
    find: "Find a word or phrase",
    placeholder: "Try although, only then, if",
    empty: "No match. Try a shorter word.",
    ask: "Which sentence fits standard written English better?",
    rule: "Show the rule",
    right: "Right choice",
    retry: "Try again",
    next: "Next",
    solved: "solved",
    saved: "Already solved",
    note: "Saved on this device. These exercises do not change your level or daily goals.",
  },
};
export function SentencePractice({
  state,
  day,
  save,
}: {
  state: CoachState;
  day: string;
  save: (change: () => CoachState) => boolean;
}) {
  const { language, sentenceWins } = state;
  const t = labels[language];
  const [links, setLinks] = useState(false);
  const [query, setQuery] = useState("");
  const [item, setItem] = useState(() => sentencePick(state, day, false));
  const [expanded, setExpanded] = useState(false);
  const [picked, setPicked] = useState("");
  const question = useRef<HTMLHeadingElement>(null);
  const groups = sentenceTopics(language).filter((g) => g.basic !== links);
  const active =
    groups.find((g) => g.items.some((i) => i.id === item.id)) ?? groups[0];
  if (!active) return null;
  const all = groups.flatMap((g) => g.items);
  const done = all.filter((i) => sentenceWins?.[i.id]).length;
  const filter = query.trim().toLowerCase();
  const results = filter
    ? groups
        .map((g) => ({
          ...g,
          items: g.items.filter((i) =>
            [i.term, g.title, g.fa].some((v) =>
              v.toLowerCase().includes(filter),
            ),
          ),
        }))
        .filter((g) => g.items.length)
    : [active];
  const solved = picked === item.correct;
  function choose(i: SentenceItem | undefined, focus = false) {
    if (!i) return;
    setItem(i);
    setExpanded(false);
    setPicked("");
    setQuery("");
    if (focus) requestAnimationFrame(() => question.current?.focus());
  }
  function mode(connectors: boolean) {
    if (links === connectors) return;
    setLinks(connectors);
    choose(sentencePick(state, day, connectors));
  }
  function answer(text: string) {
    if (solved) return;
    const next = trySentence(state, day, item.id, text);
    if (!next || next === state || save(() => next)) setPicked(text);
  }
  const explanation = (
    <>
      <p>{active.rule}</p>
      <p lang="fa" dir="rtl">
        {active.ruleFa}
      </p>
    </>
  );
  return (
    <section
      className="dc-card dc-sentences"
      id="coach-sentences"
      tabIndex={-1}
      aria-labelledby="dc-s-title"
    >
      <div className="dc-date">
        <h2 id="dc-s-title">{t.title}</h2>
        <span data-sentence-count>
          {done} / {all.length} {t.solved}
        </span>
      </div>
      <fieldset className="dc-modes" aria-label={t.practice}>
        <button type="button" aria-pressed={!links} onClick={() => mode(false)}>
          {t.basic}
        </button>
        <button
          type="button"
          data-connectors
          aria-pressed={links}
          onClick={() => mode(true)}
        >
          {t.links}
        </button>
      </fieldset>
      <div className="dc-tools dc-sentence-grid">
        <div className="dc-form">
          {links ? (
            <label>
              {t.find}
              <input
                type="search"
                dir="auto"
                value={query}
                placeholder={t.placeholder}
                onChange={(e) => setQuery(e.currentTarget.value)}
              />
            </label>
          ) : null}
          {!filter ? (
            <label>
              {t.topic}
              <select
                value={active.id}
                onChange={(e) => {
                  const group = groups.find(
                    (g) => g.id === e.currentTarget.value,
                  );
                  if (group)
                    choose(
                      group.items.find((i) => !sentenceWins?.[i.id]) ??
                        group.items[0],
                    );
                }}
              >
                {groups.map((g, i) => (
                  <option key={g.id} value={g.id}>
                    {g.items.every((x) => sentenceWins?.[x.id]) ? "✓ " : ""}
                    {i + 1}. {g.title}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          {!results.length ? <p role="status">{t.empty}</p> : null}
          <div
            id="dc-s-terms"
            className="dc-index"
            data-expanded={!!filter || expanded}
            key={filter || active.id}
          >
            {results.map((g) => (
              <div key={g.id}>
                {filter ? <h3>{g.title}</h3> : null}
                <fieldset className="dc-terms" aria-label={g.title}>
                  {(expanded || filter ? g.items : g.items.slice(0, 6)).map(
                    (i) => (
                      <button
                        type="button"
                        key={i.id}
                        aria-pressed={i.id === item.id}
                        onClick={() => choose(i, true)}
                      >
                        {sentenceWins?.[i.id] ? (
                          <Check aria-hidden="true" />
                        ) : null}
                        {i.term}
                      </button>
                    ),
                  )}
                </fieldset>
              </div>
            ))}
          </div>
          {!filter && active.items.length > 6 ? (
            <button
              type="button"
              aria-controls="dc-s-terms"
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}
            >
              {expanded
                ? language === "de"
                  ? "Weniger anzeigen"
                  : "Show fewer"
                : (language === "de" ? "Alle anzeigen" : "Show all") +
                  " (" +
                  active.items.length +
                  ")"}
            </button>
          ) : null}
          <button
            type="button"
            className="dc-pick"
            onClick={() => choose(sentencePick(state, day, links), true)}
          >
            {t.today}
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
        <div className="dc-question">
          <div>
            <h3 ref={question} tabIndex={-1}>
              {active.title} · {item.term}
            </h3>
            <p lang="fa" dir="rtl">
              {active.fa}
            </p>
          </div>
          <p id="dc-s-prompt">{t.ask}</p>
          <fieldset className="dc-answers" aria-labelledby="dc-s-prompt">
            {sentenceOptions(item, day).map((value, index) => (
              <button
                type="button"
                key={value}
                onClick={() => answer(value)}
                aria-disabled={solved}
                data-choice={
                  picked === value ? (solved ? "right" : "retry") : undefined
                }
              >
                <span aria-hidden="true">{index ? "B" : "A"}</span>
                {value}
              </button>
            ))}
          </fieldset>
          <div aria-live="polite" aria-atomic="true">
            {picked ? (
              <div
                className="dc-explain"
                data-result={solved ? "right" : "retry"}
              >
                <strong>{solved ? t.right : t.retry}</strong>
                {explanation}
              </div>
            ) : sentenceWins?.[item.id] ? (
              <span className="dc-muted">✓ {t.saved}</span>
            ) : null}
          </div>
          {!picked ? (
            <details key={item.id}>
              <summary>{t.rule}</summary>
              {explanation}
            </details>
          ) : null}
          <button
            type="button"
            className={solved ? "dc-main" : ""}
            onClick={() =>
              choose(all[(all.indexOf(item) + 1) % all.length], true)
            }
          >
            {t.next}
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      </div>
      <p className="dc-muted">{t.note}</p>
    </section>
  );
}
