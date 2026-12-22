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

type Translate = (fa: string, en: string, de: string) => string;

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
        "رضایت معتبر گویندهٔ فارسی‌زبان لازم است.",
        "Confirm current consent for a Persian L1 speaker.",
        "Bestätige die aktuelle Einwilligung und Persisch als Erstsprache.",
      );
    case "speaker":
      return t(
        "کد غیرشخصی با حروف لاتین، عدد، خط تیره یا زیرخط وارد کن. کد حذف باید در فهرست باشد.",
        "Use a code with Latin letters, digits, hyphens or underscores. Check withdrawal codes against the index.",
        "Nutze einen Code aus lateinischen Buchstaben, Ziffern, Bindestrich oder Unterstrich. Prüfe zurückgezogene Codes in der Liste.",
      );
    case "split":
      return t(
        "برای هر گوینده فقط یک گروه انتخاب کن.",
        "Assign each speaker to just one group.",
        "Ordne jede Person genau einer Gruppe zu.",
      );
    case "names":
      return t(
        "نام فایل‌ها باید یکتا، بدون مشخصات فردی و بدون پرانتز باشد.",
        "Use unique, anonymous filenames without brackets.",
        "Nutze eindeutige Dateinamen ohne Klarnamen oder Klammern.",
      );
    case "pair":
      return t(
        "فرم اصلی همین زبان و دو داوری جداگانه با تأیید شنیدن صدا لازم است.",
        "Check the language, both reviewer codes and confirmation of playback.",
        "Prüfe Sprache, zwei verschiedene Prüfcodes und die Hörbestätigungen.",
      );
    case "duplicate":
      return t(
        "این صدا قبلاً ثبت شده است.",
        "This recording was already added.",
        "Diese Aufnahme ist bereits erfasst.",
      );
    case "adjudication":
      return t(
        "نتیجه با هر دو نظر سازگار نیست. مورد را باز بگذار.",
        "Both reviews must support the decision. Leave it pending.",
        "Beide Urteile müssen die Entscheidung stützen. Lass den Fall offen.",
      );
    case "changed":
      return t(
        "فایل‌ها یا اطلاعات ثبت‌شده تغییر کرده‌اند.",
        "Files or declarations have changed.",
        "Dateien oder Angaben wurden geändert.",
      );
    case "index":
      return t(
        "فهرست معتبر همین زبان را انتخاب کن.",
        "Select a valid index in this language.",
        "Wähle die gültige Liste dieser Sprache.",
      );
    case "files":
      return t(
        "تعداد و اندازهٔ فایل‌ها را بررسی کن. برای هر ضبط یک HTML و دو JSON لازم است.",
        "Check file count and size. Each recording needs one HTML and two JSON files.",
        "Prüfe Anzahl und Größe. Jede Aufnahme braucht eine HTML- und zwei JSON-Dateien.",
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
  const pending = t(
    "در انتظار داوری نهایی",
    "Decision pending",
    "Entscheidung offen",
  );
  const calibration = t("تنظیم", "Calibration", "Kalibrierung");
  const evaluation = t(
    "ارزیابی جداگانه",
    "Held-out evaluation",
    "Unabhängige Prüfung",
  );
  const correct = t("واضح", "Clear", "Deutlich");
  const concern = t("خطای تأییدشده", "Confirmed error", "Bestätigter Fehler");
  const consent = t(
    "رضایت گویندهٔ فارسی‌زبان برای ضبط، پژوهش و داوری خصوصی معتبر است.",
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
        const parsed: unknown = JSON.parse(await index.text());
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
      clearConsent(form);
      setError(
        describe(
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
      <summary>
        {t(
          "ثبت خصوصی نمونه‌ها برای مسئول پژوهش",
          "Private research log",
          "Private Studienliste",
        )}
      </summary>
      <p>
        {t(
          "پیش از ضبط، به هر گوینده یک کد و یک گروه ثابت بده. در هر گروه دست‌کم ۶۰ گوینده با نمونهٔ واضح و ۲۰ گوینده با خطای تأییدشده لازم است.",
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
          {t("داوری نهایی", "Adjudicated", "Abschließend geprüft")}{" "}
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
            {title} ·{" "}
            {t(
              "گوینده‌های موردنیاز",
              "Speakers still needed",
              "Noch benötigte Personen",
            )}{" "}
            · {correct} {summary[key].missingCorrect} · {concern}{" "}
            {summary[key].missingError}
          </div>
        ))}
      </div>
      <p>
        {t(
          "این شمارش فقط برای داوری انسانی است. امتیازدهی خودکار خاموش است. فهرست را پیش از خروج ذخیره کن. شامل کدها و نام فایل‌هاست و باید خصوصی بماند.",
          "Counts reflect human decisions only. Automatic scoring is off. Save before leaving. Keep the index private as it contains codes and filenames.",
          "Gezählt werden nur menschliche Entscheidungen. Die automatische Bewertung bleibt aus. Speichere vor dem Verlassen die Liste mit Codes und Dateinamen und halte sie privat.",
        )}
      </p>
      {summary.submitted === 0 ? (
        <details>
          <summary>
            {t(
              "بازیابی فهرست قبلی",
              "Resume a saved list",
              "Liste wieder öffnen",
            )}
          </summary>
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
                {t("فهرست ذخیره‌شده", "Saved index", "Gespeicherte Liste")}
                <input type="file" name="index" accept=".json" required />
              </label>
              <label>
                {t(
                  "کد گویندگانی که رضایت را پس گرفته‌اند، با فاصله جدا کن",
                  "Withdrawn speaker codes, separated by spaces",
                  "Zurückgezogene Personencodes mit Leerzeichen trennen",
                )}
                <input name="exclude" dir="ltr" />
              </label>
              <label>
                {t(
                  "فقط فرم‌ها و پاسخ‌های افراد باقی‌مانده، بدون فهرست",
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
                  "رضایت گویندگان باقی‌مانده برای استفادهٔ پژوهشی همچنان معتبر است.",
                  "All remaining speakers still consent to research use.",
                  "Alle verbleibenden Einwilligungen zur Forschung gelten weiterhin.",
                )}
              </label>
              <button type="submit" disabled={busy}>
                {t(
                  "بررسی و بازیابی",
                  "Verify and restore",
                  "Prüfen und öffnen",
                )}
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
            {t(
              "کد گوینده، بدون نام واقعی",
              "Speaker code, no real names",
              "Personencode ohne Namen",
            )}
            <input name="speakerId" dir="ltr" maxLength={128} required />
          </label>
          <label>
            {t(
              "گروه از پیش تعیین‌شده",
              "Preassigned group",
              "Vorab festgelegte Gruppe",
            )}
            <select name="split" required defaultValue="">
              <option value="">—</option>
              <option value="calibration">{calibration}</option>
              <option value="evaluation">{evaluation}</option>
            </select>
          </label>
          <label>
            {t(
              "نتیجهٔ مستقل داوری نهایی",
              "Independent final decision",
              "Unabhängiges Schlussurteil",
            )}
            <select name="adjudication" defaultValue="">
              <option value="">{pending}</option>
              <option value="correct">{correct}</option>
              <option value="error">{concern}</option>
            </select>
          </label>
          <label>
            {t(
              "فرم اصلی و دو پاسخ این ضبط",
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
            {t("بررسی و افزودن", "Check and add", "Prüfen und hinzufügen")}
          </button>
        </fieldset>
      </form>
      {busy ? (
        <p role="status">
          {t("در حال بررسی…", "Checking…", "Prüfung läuft …")}
        </p>
      ) : null}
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
            {t(
              "ذخیرهٔ فهرست بدون صدا",
              "Save index without audio",
              "Liste ohne Ton speichern",
            )}
          </button>
          <p>
            {t(
              "برای اصلاح یا پس‌گرفتن رضایت، مورد را حذف کن. در صورت اصلاح، دوباره ثبت کن. نسخه‌های قبلی و فایل‌های اصلی جداگانه مدیریت می‌شوند.",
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
                        "این نمونه از فهرست باز حذف شود؟",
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
                {t("حذف از فهرست", "Remove from list", "Aus Liste entfernen")}
              </button>
            </div>
          ))}
        </>
      ) : null}
    </details>
  );
}
