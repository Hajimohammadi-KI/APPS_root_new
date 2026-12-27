"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  addIntake,
  emptyIntake,
  intakeIndex,
  intakeSummary,
  removeIntake,
  restoreIntake,
  IntakeError,
  type IntakeErrorCode,
} from "@automaticity/learning-core/speech";

// The form is for reviewers. Its two interface languages are independent
// of the speakers' cohort code and the learner's saved help language.
type Translate = (en: string, de: string) => string;

// A browser may lose access to a selected file before reading it. Keep
// that failure separate from invalid JSON or a disagreement between raters.
export class ReviewReadError extends Error {}
export async function readReviewText(file: File) {
  try {
    return await file.text();
  } catch {
    // Never echo a local file path or a browser error into the review.
    throw new ReviewReadError();
  }
}

// Both the comparison and the log can retry without contacting a server.
export const unreadableReview = {
  en: "The browser could not read a file. Save a copy on this device and select the files again.",
  de: "Der Browser konnte eine Datei nicht lesen. Speichere eine Kopie auf diesem Gerät und wähle die Dateien erneut aus.",
};

// Export only the explicitly requested local file. No recording belongs in a profile or sync queue.
export function saveLocal(name: string, content: string, type: string) {
  const link = document.createElement("a");
  const url = URL.createObjectURL(new Blob([content], { type }));
  link.href = url;
  link.download = name;
  try {
    link.click();
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
}
function describe(code: IntakeErrorCode, t: Translate) {
  switch (code) {
    case "consent":
      return t(
        "Confirm current consent for a Persian L1 speaker.",
        "Bestätige die aktuelle Einwilligung und Persisch als Erstsprache.",
      );
    case "speaker":
      return t(
        "Use a code with Latin letters, digits, hyphens or underscores. Check withdrawal codes against the index.",
        "Nutze einen Code aus lateinischen Buchstaben, Ziffern, Bindestrich oder Unterstrich. Prüfe zurückgezogene Codes in der Liste.",
      );
    case "split":
      return t(
        "Assign each speaker to just one group.",
        "Ordne jede Person genau einer Gruppe zu.",
      );
    case "names":
      return t(
        "Use unique, anonymous filenames without brackets.",
        "Nutze eindeutige Dateinamen ohne Klarnamen oder Klammern.",
      );
    case "pair":
      return t(
        "Check the language, both reviewer codes and confirmation of playback.",
        "Prüfe Sprache, zwei verschiedene Prüfcodes und die Hörbestätigungen.",
      );
    case "duplicate":
      return t(
        "This recording was already added.",
        "Diese Aufnahme ist bereits erfasst.",
      );
    case "adjudication":
      return t(
        "Both reviews must support the decision. Leave it pending.",
        "Beide Urteile müssen die Entscheidung stützen. Lass den Fall offen.",
      );
    case "changed":
      return t(
        "Files or declarations have changed.",
        "Dateien oder Angaben wurden geändert.",
      );
    case "index":
      return t(
        "Select a valid index in this language.",
        "Wähle die gültige Liste dieser Sprache.",
      );
    case "files":
      // Intake groups unreadable files, invalid sizes and missing parts.
      // A file selection error says nothing about either reviewer's vote.
      return t(
        "Save the files on this device and check their size. Select one HTML file and two JSON files for each recording.",
        "Speichere die Dateien auf diesem Gerät und prüfe ihre Größe. Wähle je Aufnahme eine HTML- und zwei JSON-Dateien aus.",
      );
  }
}

export function ReviewCohort({
  language,
  t,
}: {
  language: "en" | "de";
  t: Translate;
}) {
  // Only keep revalidated metadata in memory. An import can never replace an active list.
  const [state, setState] = useState(() => emptyIntake(language));
  const [edited, setEdited] = useState(false);
  // A new participant or file selection invalidates the previous declaration.
  function clearConsent(form: HTMLFormElement) {
    const consent = form.querySelector<HTMLInputElement>(
      'input[name="consent"]',
    );
    if (consent) consent.checked = false;
  }
  // Keep native forms inert until preventDefault is attached. Otherwise a
  // pre-hydration submission could append private codes to the page URL.
  const [busy, setBusy] = useState(true);
  useEffect(() => setBusy(false), []);
  const lock = useRef(false);
  const [error, setError] = useState("");
  const summary = intakeSummary(state);
  const pending = t("Decision pending", "Entscheidung offen");
  const calibration = t("Calibration", "Kalibrierung");
  const evaluation = t("Held-out evaluation", "Unabhängige Prüfung");
  const correct = t("Clear", "Deutlich");
  const concern = t("Confirmed error", "Bestätigter Fehler");
  const consent = t(
    "The Persian L1 speaker consents to recording, research and private review.",
    "Die Person mit Erstsprache Persisch stimmt Aufnahme, Forschung und privater Begutachtung zu.",
  );
  async function submit(event: FormEvent<HTMLFormElement>, restore: boolean) {
    event.preventDefault();
    if (lock.current || (restore && summary.submitted)) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    // Snapshot all choices before any read and block double submissions while hashing.
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      if (data.get("consent") !== "on") throw new IntakeError("consent");
      if (restore) {
        const index = data.get("index");
        if (!(index instanceof File) || !index.size || index.size > 8000000)
          throw new IntakeError("index");
        // Only parse the index after a successful local read.
        const parsed: unknown = JSON.parse(await readReviewText(index));
        setState(
          await restoreIntake(
            language,
            parsed,
            (data.getAll("originals") as File[]).filter((f) => f.name !== ""),
            String(data.get("exclude") ?? "")
              .split(/[\s,،]+/u)
              .filter(Boolean),
          ),
        );
      } else {
        const split = data.get("split");
        if (split !== "calibration" && split !== "evaluation")
          throw new IntakeError("split");
        const label = data.get("adjudication");
        setState(
          await addIntake(state, data.getAll("files") as File[], {
            speakerId: String(data.get("speakerId") ?? ""),
            consent: true,
            group: "fa",
            split,
            adjudication:
              label === "correct" || label === "error" ? label : null,
          }),
        );
      }
      // Never carry one participant's consent or the adjudicator's choice to the next.
      form.reset();
      setEdited(true);
    } catch (e) {
      // A failed read must not enroll a speaker or reuse the last consent.
      clearConsent(form);
      setError(
        e instanceof ReviewReadError
          ? unreadableReview[language]
          : describe(
              e instanceof IntakeError ? e.code : restore ? "index" : "files",
              t,
            ),
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return (
    <details data-intake="">
      <summary>{t("Private research log", "Private Studienliste")}</summary>
      <p>
        {t(
          "Before recording, assign each speaker a code and one fixed group. Each group needs at least 60 speakers with clear samples and 20 with confirmed errors.",
          "Vergib vor der Aufnahme einen festen Code und eine Gruppe pro Person. Jede Gruppe braucht mindestens 60 Personen mit deutlichen Beispielen und 20 mit bestätigten Fehlern.",
        )}
      </p>
      <div
        className="re-progress"
        role="status"
        data-reviewed={summary.reviewed}
      >
        <strong>
          {t("Adjudicated", "Abschließend geprüft")}{" "}
          <bdi>
            {summary.reviewed} / {summary.minimum}
          </bdi>{" "}
          · {pending} {summary.unresolved}
        </strong>
        {(
          [
            ["calibration", calibration],
            ["evaluation", evaluation],
          ] as const
        ).map(([key, title]) => (
          <div key={key}>
            {title} · {t("Speakers still needed", "Noch benötigte Personen")} ·{" "}
            {correct} {summary[key].missingCorrect} · {concern}{" "}
            {summary[key].missingError}
          </div>
        ))}
      </div>
      <p>
        {t(
          "Counts reflect human decisions only. Automatic scoring is off. Save before leaving. Keep the index private as it contains codes and filenames.",
          "Gezählt werden nur menschliche Entscheidungen. Die automatische Bewertung bleibt aus. Speichere vor dem Verlassen die Liste mit Codes und Dateinamen und halte sie privat.",
        )}
      </p>
      {summary.submitted === 0 ? (
        <details>
          <summary>{t("Resume a saved list", "Liste wieder öffnen")}</summary>
          <form
            data-restore-intake=""
            onSubmit={(e) => void submit(e, true)}
            autoComplete="off"
            onChange={(e) => {
              if (!(
                e.target instanceof HTMLInputElement &&
                e.target.name === "consent"
              ))
                clearConsent(e.currentTarget);
            }}
          >
            <fieldset disabled={busy}>
              <label>
                {t("Saved index", "Gespeicherte Liste")}
                <input type="file" name="index" accept=".json" required />
              </label>
              <label>
                {t(
                  "Withdrawn speaker codes, separated by spaces",
                  "Zurückgezogene Personencodes mit Leerzeichen trennen",
                )}
                <input name="exclude" dir="ltr" />
              </label>
              <label>
                {t(
                  "Only the remaining original forms and answers, excluding the index",
                  "Nur die verbleibenden Originale und Antworten ohne die Liste",
                )}
                <input
                  type="file"
                  multiple
                  name="originals"
                  accept=".html,.json"
                />
              </label>
              <label className="re-check">
                <input name="consent" type="checkbox" required />
                {t(
                  "All remaining speakers still consent to research use.",
                  "Alle verbleibenden Einwilligungen zur Forschung gelten weiterhin.",
                )}
              </label>
              <button type="submit" disabled={busy}>
                {t("Verify and restore", "Prüfen und öffnen")}
              </button>
            </fieldset>
          </form>
        </details>
      ) : null}
      <form
        data-add-intake=""
        onSubmit={(e) => void submit(e, false)}
        autoComplete="off"
        onChange={(e) => {
          if (!(
            e.target instanceof HTMLInputElement && e.target.name === "consent"
          ))
            clearConsent(e.currentTarget);
        }}
      >
        <fieldset disabled={busy}>
          <label>
            {t("Speaker code, no real names", "Personencode ohne Namen")}
            <input name="speakerId" dir="ltr" maxLength={128} required />
          </label>
          <label>
            {t("Preassigned group", "Vorab festgelegte Gruppe")}
            <select name="split" required defaultValue="">
              <option value="">—</option>
              <option value="calibration">{calibration}</option>
              <option value="evaluation">{evaluation}</option>
            </select>
          </label>
          <label>
            {t("Independent final decision", "Unabhängiges Schlussurteil")}
            <select name="adjudication" defaultValue="">
              <option value="">{pending}</option>
              <option value="correct">{correct}</option>
              <option value="error">{concern}</option>
            </select>
          </label>
          <label>
            {t(
              "Original form and both answers for this recording",
              "Original und zwei Antworten zu dieser Aufnahme",
            )}
            <input
              type="file"
              multiple
              name="files"
              accept=".html,.json"
              required
            />
          </label>
          <label className="re-check">
            <input name="consent" type="checkbox" required />
            {consent}
          </label>
          <button type="submit" disabled={busy}>
            {t("Check and add", "Prüfen und hinzufügen")}
          </button>
        </fieldset>
      </form>
      {busy ? <p role="status">{t("Checking…", "Prüfung läuft …")}</p> : null}
      {error ? <p role="alert">{error}</p> : null}
      {edited ? (
        <>
          <button
            type="button"
            disabled={busy}
            data-index-download=""
            onClick={() =>
              saveLocal(
                language + "-speech-index.json",
                JSON.stringify(intakeIndex(state), null, 2),
                "application/json",
              )
            }
          >
            {t("Save index without audio", "Liste ohne Ton speichern")}
          </button>
          <p>
            {t(
              "Remove a case to withdraw it or re-enter a corrected decision. Manage any older copies and originals separately.",
              "Entferne einen Fall bei Widerruf oder erfasse ihn für eine Korrektur neu. Verwalte alte Kopien und Originale separat.",
            )}
          </p>
          {state.records.map((r) => (
            <div key={r.sampleId} className="re-row">
              <bdi>
                {r.speakerId} · {r.sampleId.slice(0, 12)}
              </bdi>{" "}
              · {r.split === "calibration" ? calibration : evaluation} ·{" "}
              {r.adjudication === "correct"
                ? correct
                : r.adjudication === "error"
                  ? concern
                  : pending}{" "}
              <button
                type="button"
                disabled={busy}
                data-remove-sample=""
                onClick={() => {
                  // Withdrawal is explicit and applies only to the open list, never the originals on disk.
                  if (
                    window.confirm(
                      t(
                        "Remove this sample from the open list?",
                        "Diese Aufnahme aus der offenen Liste entfernen?",
                      ),
                    )
                  ) {
                    setState(removeIntake(state, r.sampleId));
                    setError("");
                  }
                }}
              >
                {t("Remove from list", "Aus Liste entfernen")}
              </button>
            </div>
          ))}
        </>
      ) : null}
    </details>
  );
}
