"use client";
import { useState, type FormEvent } from "react";
import {
  addDays,
  addRecall,
  rateRecall,
  recordSnapshot,
  nextSnapshotDay,
  weeklyTarget,
  type CoachState,
  type CoachPreferences,
  type Language,
} from "@automaticity/learning-core/automaticity";
import { coachText } from "./coach-copy";
export function displayDay(day: string, language: Language) {
  return new Intl.DateTimeFormat(language === "de" ? "de-DE" : "en-GB", {
    dateStyle: "medium",
    timeZone: "UTC",
  }).format(new Date(day));
}
type CoachSection = {
  state: CoachState;
  day: string;
  save: (update: () => CoachState) => boolean;
};
const field = (data: FormData, key: string) =>
  String(data.get(key) ?? "").trim();
export function CoachForm({
  language,
  day,
  prefs,
  onSave,
}: {
  language: Language;
  day: string;
  prefs?: CoachPreferences | undefined;
  onSave: (prefs: CoachPreferences) => void;
}) {
  const t = coachText[language];
  const [available, setAvailable] = useState(prefs?.available ?? 200);
  const [duration, setDuration] = useState(prefs?.minutes ?? 30);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    onSave({
      goal: field(f, "goal"),
      deadline: field(f, "deadline"),
      time: field(f, "time"),
      minutes: duration,
      starter: f.has("starter"),
      available,
    });
  }
  return (
    <form data-coach-form onSubmit={submit} className="dc-form">
      <label>
        {t.goal}
        <textarea
          name="goal"
          dir="auto"
          rows={2}
          maxLength={180}
          required
          defaultValue={prefs?.goal ?? t.example}
        />
      </label>
      <div className="dc-grid">
        <label>
          {t.deadline}
          <input
            type="date"
            name="deadline"
            required
            min={prefs ? undefined : day}
            defaultValue={prefs?.deadline ?? addDays(day, 28)}
          />
        </label>
        <label>
          {t.time}
          <input
            type="time"
            required
            name="time"
            defaultValue={prefs?.time ?? "18:30"}
          />
        </label>
        <label>
          {t.minutes}
          <select
            name="minutes"
            value={duration}
            onChange={(event) =>
              setDuration(
                Number(
                  event.currentTarget.value,
                ) as CoachPreferences["minutes"],
              )
            }
          >
            {[30, 60, 90].map((n) => (
              <option key={n} value={n}>
                {n} min
              </option>
            ))}
          </select>
        </label>
        <label>
          {t.available}
          <input
            name="available"
            type="number"
            min={10}
            max={10080}
            required
            defaultValue={available}
            onChange={(e) => setAvailable(Number(e.target.value))}
          />
        </label>
      </div>
      <output className="dc-budget">
        {t.buffer} · <strong>{weeklyTarget(Math.max(0, available))} min</strong>
      </output>
      <div>
        <label className="dc-option">
          <input
            name="starter"
            type="checkbox"
            defaultChecked={prefs?.starter ?? true}
          />
          {t.starter}
        </label>
        <p className="dc-muted">{t.starterNote}</p>
      </div>
      <button className="dc-main" type="submit">
        {prefs ? t.save : t.begin}
      </button>
    </form>
  );
}
export function CoachCards({ state, day, save }: CoachSection) {
  const t = coachText[state.language];
  const [reveal, setReveal] = useState(false);
  const due = state.cards
    .flatMap((card, index) =>
      card.due === null ? [] : [{ ...card, due: card.due, index }],
    )
    .sort((a, b) => a.due.localeCompare(b.due));
  const current = due.find((c) => c.due <= day);
  function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (save(() => addRecall(state, day, field(f, "cue"), field(f, "answer"))))
      e.currentTarget.reset();
  }
  return (
    <section
      tabIndex={-1}
      className="dc-card"
      id="coach-cards"
      aria-labelledby="dc-recall"
    >
      <h2 id="dc-recall">{t.review}</h2>
      <p>{t.reviewNote}</p>
      {current ? (
        <div className="dc-review" data-card-review>
          <strong dir="auto">{current.cue}</strong>
          {reveal ? (
            <>
              <p dir="auto">{current.answer}</p>
              <div className="dc-row">
                {(["again", "hard", "easy"] as const).map((key) => (
                  <button
                    type="button"
                    key={key}
                    data-rating={key}
                    onClick={() => {
                      if (
                        save(() => rateRecall(state, day, current.index, key))
                      )
                        setReveal(false);
                    }}
                  >
                    {t[key]}
                  </button>
                ))}
              </div>
            </>
          ) : (
            <button type="button" onClick={() => setReveal(true)}>
              {t.reveal}
            </button>
          )}
        </div>
      ) : (
        <p className="dc-budget" role="status">
          {due[0]?.due
            ? `${t.next} · ${displayDay(due[0].due, state.language)}`
            : t.none}
        </p>
      )}
      <form onSubmit={create} className="dc-form">
        <label>
          {t.cue}
          <input
            name="cue"
            maxLength={180}
            required
            dir="auto"
            pattern={".*\\S.*"}
          />
        </label>
        <label>
          {t.answer}
          <input
            name="answer"
            maxLength={320}
            required
            dir="auto"
            pattern={".*\\S.*"}
          />
        </label>
        <button type="submit">{t.add}</button>
      </form>
      {state.cards.length ? (
        <details>
          <summary>
            {t.collection} · {state.cards.length}
          </summary>
          <ul className="dc-history">
            {state.cards.map((c, index) => (
              <li key={index}>
                <bdi>{c.cue}</bdi> · <bdi>{c.answer}</bdi>
                {c.due ? (
                  <small>{displayDay(c.due, state.language)}</small>
                ) : null}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </section>
  );
}
const skills = ["listening", "speaking", "reading", "writing"] as const;
export function CoachSnapshots({ state, day, save }: CoachSection) {
  const t = coachText[state.language],
    next = nextSnapshotDay(state);
  const snapshots = state.snapshots.slice(-2);
  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    save(() =>
      recordSnapshot(
        state,
        day,
        skills.map((s) => Number(field(f, s))),
        field(f, "sample"),
      ),
    );
  }
  return (
    <section
      tabIndex={-1}
      className="dc-card"
      id="coach-snapshot"
      aria-labelledby="dc-samples"
    >
      <h2 id="dc-samples">{t.baseline}</h2>
      <p>{t.measure}</p>
      <p className="dc-budget">{t.prompt}</p>
      {snapshots.length > 0 ? (
        <div className="dc-grid">
          {snapshots.map((s, i) => (
            <article key={s.day} className="dc-sample">
              <h3>{i === snapshots.length - 1 ? t.current : t.previous}</h3>
              <time dateTime={s.day}>{displayDay(s.day, state.language)}</time>
              <p dir="auto">{s.sample}</p>
              <strong>
                {t.estimated} · {s.ratings.reduce((sum, n) => sum + n, 0)}/8
              </strong>
              <dl>
                {t.skills.map((skill, j) => (
                  <div key={skill}>
                    <dt>{skill}</dt>
                    <dd>
                      {s.ratings[j] === undefined
                        ? "–"
                        : t.scores[s.ratings[j]]}
                    </dd>
                  </div>
                ))}
              </dl>
            </article>
          ))}
        </div>
      ) : null}
      {next > day ? (
        <p role="status">
          {t.nextSample} · {displayDay(next, state.language)}
        </p>
      ) : (
        <form className="dc-form" onSubmit={submit}>
          <div className="dc-grid">
            {skills.map((skill, i) => (
              <label key={skill}>
                {t.skills[i]}
                <select name={skill} defaultValue="" required>
                  <option disabled value="">
                    {t.choose}
                  </option>
                  {t.scores.map((value, score) => (
                    <option key={value} value={score}>
                      {score} · {value}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>
          <label>
            {t.sample}
            <textarea
              name="sample"
              dir="auto"
              rows={4}
              maxLength={1600}
              required
            />
          </label>
          <button type="submit">{t.record}</button>
        </form>
      )}
    </section>
  );
}
