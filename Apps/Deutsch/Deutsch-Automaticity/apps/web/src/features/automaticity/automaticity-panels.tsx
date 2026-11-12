import {
  BookOpenCheck,
  Check,
  CircleAlert,
  Headphones,
  Mic,
  PenLine,
  Play,
  RotateCcw,
  Square,
  Volume2,
} from "lucide-react";
import type { GrammarUnit } from "@grammar/content";
import { persianTaskSteps } from "@automaticity/learning-core/automaticity";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { StaffOnly } from "@/components/staff-access";
import type { AutomatikAnalysis } from "@/features/automaticity/automaticity-analysis";
import { shadowingStages } from "./lesson-content";

export function Axis({
  label,
  value,
}: Readonly<{ label: string; value: number }>) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3 text-sm font-bold">
        <span>{label}</span>
        <span className="tabular-nums">{value}%</span>
      </div>
      <div className="h-2.5 overflow-hidden rounded-full bg-worksheet-cyan!">
        <div
          aria-hidden="true"
          className="h-full rounded-full bg-worksheet-teal! border-worksheet-teal! text-white! transition-[width]"
          style={{ width: `${Math.min(100, Math.max(0, value))}%` }}
        />
      </div>
    </div>
  );
}

export function Feedback({
  analysis,
}: Readonly<{ analysis: AutomatikAnalysis }>) {
  return (
    <div className="space-y-3 rounded-2xl border border-worksheet-line! bg-worksheet-cyan! p-4">
      <div className="grid grid-cols-3 gap-2 text-center text-sm">
        <div>
          <strong className="block text-lg">{analysis.sentenceCount}</strong>
          Sätze
        </div>
        <div>
          <strong className="block text-lg">{analysis.targetUses}</strong>
          Zielstrukturen
        </div>
        <div>
          <strong className="block text-lg">{analysis.score}%</strong>Übungswert
        </div>
      </div>
      {analysis.issues.length ? (
        <ul className="space-y-2 text-sm">
          {analysis.issues.map((issue) => (
            <li
              className="rounded-xl bg-white p-3"
              key={`${issue.code}-${issue.original}`}
            >
              <strong className="text-red-800">{issue.message}</strong>
              <span className="mt-1 block text-muted-foreground">
                {issue.original} → {issue.corrected}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="flex items-center gap-2 text-sm font-bold text-worksheet-teal!">
          <Check className="size-4" /> Die Prüfung hat keinen Fehler im geübten
          Muster gefunden.
        </p>
      )}
    </div>
  );
}

export function MissionHero({
  embedded,
  missionMinutes,
}: Readonly<{ embedded: boolean; missionMinutes: number }>) {
  return (
    <section className="flex flex-col gap-4 overflow-hidden rounded-3xl border border-worksheet-line! bg-worksheet-cyan! p-5 shadow-sm sm:p-7 lg:flex-row lg:items-center lg:justify-between">
      <div>
        <Badge className="mb-3 bg-worksheet-teal! border-worksheet-teal! text-white!">
          Heute · {missionMinutes} Minuten
        </Badge>
        <h2 className="font-heading text-3xl font-semibold tracking-tight sm:text-4xl">
          {embedded ? "Vertiefende Übung" : "Deine Sprachübung"}
        </h2>
        <p className="mt-2 max-w-3xl text-muted-foreground">
          Übe das Muster, schreibe eigene Sätze und wende es anschließend beim
          freien Sprechen an. Speichere danach deine Antwort.
        </p>
      </div>
      <Button
        className="bg-worksheet-teal! border-worksheet-teal! text-white! hover:bg-worksheet-teal"
        size="lg"
        onClick={() =>
          document
            .getElementById("mission")
            ?.scrollIntoView({ behavior: "smooth" })
        }
      >
        <Play /> Übung starten
      </Button>
    </section>
  );
}

export function MissionProgressCard({
  topic,
  level,
  grammar,
  progress,
  message,
}: Readonly<{
  topic: string;
  level: string;
  grammar: GrammarUnit;
  progress: number;
  message: string;
}>) {
  return (
    <Card className="border-worksheet-line! bg-worksheet-cyan/70" id="mission">
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <strong>
              {topic} · {level}
            </strong>
            <p className="text-sm text-muted-foreground">{grammar.rule}</p>
          </div>
          <Badge>{progress}% erledigt</Badge>
        </div>
        <div className="h-3 overflow-hidden rounded-full bg-white ring-1 ring-worksheet-line">
          <div
            className="h-full rounded-full bg-worksheet-teal! border-worksheet-teal! text-white! transition-[width]"
            style={{ width: `${progress}%` }}
          />
        </div>
        <p
          aria-live="polite"
          className="rounded-xl bg-white px-4 py-3 text-sm font-bold text-worksheet-teal!"
        >
          {message}
        </p>
      </CardContent>
    </Card>
  );
}

const stepCards = [
  {
    icon: BookOpenCheck,
    title: "1. Aktivieren & korrekt anwenden",
    detail: "3 Min. · drei kontrollierte Umformungen",
    persian: "۱. قاعده را با سه سؤال کوتاه تمرین کن.",
  },
  {
    icon: PenLine,
    title: "2. Automatisieren & schreiben",
    detail: "4 Min. · sechs Sätze mit vier Zielstrukturen",
    persian: "۲. چند جملهٔ مرتبط از زندگی خودت بنویس.",
  },
  {
    icon: Mic,
    title: "3. Frei sprechen & übertragen",
    detail: "5 Min. · Shadowing und 60 Sekunden ohne Vorlage",
    persian: "۳. نمونه را بشنو، سپس بدون خواندن آن صحبت کن.",
  },
] as const;

export function StepCards({
  showPersianGuide,
  completion,
  activeStep,
  onSelect,
}: Readonly<{
  showPersianGuide: boolean;
  completion: readonly boolean[];
  activeStep: number;
  onSelect: (step: number) => void;
}>) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      {stepCards.map((step, index) => (
        <button
          aria-pressed={activeStep === index}
          className="text-left"
          key={step.title}
          onClick={() => onSelect(index)}
          type="button"
        >
          <Card className={completion[index] ? "border-worksheet-teal" : ""}>
            <CardContent className="flex gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-worksheet-cyan! text-worksheet-teal">
                {completion[index] ? <Check /> : <step.icon />}
              </span>
              <div>
                <strong>{step.title}</strong>
                <p className="mt-1 text-sm text-muted-foreground">
                  {step.detail}
                </p>
                {showPersianGuide ? (
                  <p className="mt-2 text-sm font-semibold" dir="rtl" lang="fa">
                    {step.persian}
                  </p>
                ) : null}
              </div>
            </CardContent>
          </Card>
        </button>
      ))}
    </div>
  );
}

export function QualityGateCard() {
  return (
    <StaffOnly>
      <Card className="border-worksheet-line!">
        <CardHeader>
          <CardTitle>Qualitätsgrenze der Mission</CardTitle>
          <CardDescription>
            „Erledigt“ bedeutet nicht automatisch „beherrscht“. Automatik wird
            erst durch drei getrennte Nachweise sichtbar.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-2xl bg-worksheet-cyan! p-4 text-sm">
            <strong>Genau</strong>
            <p className="mt-1 text-muted-foreground">
              Zielstruktur korrekt in eigenen Sätzen.
            </p>
          </div>
          <div className="rounded-2xl bg-worksheet-cyan! p-4 text-sm">
            <strong>Spontan</strong>
            <p className="mt-1 text-muted-foreground">
              Mindestens 60 Sekunden ohne Ablesen sprechen.
            </p>
          </div>
          <div className="rounded-2xl bg-worksheet-cyan! p-4 text-sm">
            <strong>Behalten</strong>
            <p className="mt-1 text-muted-foreground">
              Die Struktur bei der nächsten Wiederholung erneut abrufen.
            </p>
          </div>
        </CardContent>
      </Card>
    </StaffOnly>
  );
}

export function PracticeStepCard({
  showPersianGuide,
  grammar,
  exercises,
  answers,
  checkedAnswers,
  onAnswer,
  onCheck,
}: Readonly<{
  showPersianGuide: boolean;
  grammar: GrammarUnit;
  exercises: readonly { readonly prompt: string; readonly expected: string }[];
  answers: readonly string[];
  checkedAnswers: readonly boolean[];
  onAnswer: (index: number, value: string) => void;
  onCheck: () => void;
}>) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Lektion und kontrollierte Übung</CardTitle>
        <CardDescription>{grammar.rule}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        <div className="grid gap-3 md:grid-cols-2">
          <div className="rounded-2xl bg-worksheet-cyan! p-4">
            <strong>Regel und Form</strong>
            <p className="mt-2">{grammar.examples[0]}</p>
          </div>
          <div className="rounded-2xl bg-amber-50 p-4">
            <strong>Typischer Fehler</strong>
            <p className="mt-2">{grammar.commonError}</p>
          </div>
        </div>
        {exercises.map((item, index) => (
          <div className="space-y-2" key={item.prompt}>
            {showPersianGuide ? (
              <section
                className="automatik-persian-exercise-guide rounded-xl border border-amber-200 bg-amber-50 p-3 text-right text-sm leading-6"
                dir="rtl"
                lang="fa"
                aria-label={`راهنمای فارسی سؤال ${index + 1}`}
              >
                <strong>سؤال {index + 1} را این‌طور انجام بده:</strong>
                <ol className="list-decimal ps-5">
                  {persianTaskSteps(
                    "de",
                    "retrieve",
                    "writing",
                    item.prompt,
                  ).map((step) => (
                    <li key={step}>{step}</li>
                  ))}
                </ol>
              </section>
            ) : null}
            <label className="block space-y-2">
              <span className="text-sm font-bold">{item.prompt}</span>
              <input
                className="min-h-11 w-full rounded-xl border bg-background px-3"
                onChange={(event) => onAnswer(index, event.target.value)}
                value={answers[index]}
              />
              {checkedAnswers.length ? (
                <span
                  className={
                    checkedAnswers[index]
                      ? "text-sm font-bold text-worksheet-teal!"
                      : "text-sm font-bold text-red-800"
                  }
                >
                  {checkedAnswers[index]
                    ? "Richtig"
                    : `Modell: ${item.expected}`}
                </span>
              ) : null}
            </label>
          </div>
        ))}
        <Button onClick={onCheck}>Alle drei prüfen</Button>
      </CardContent>
    </Card>
  );
}

export function WritingStepCard({
  showPersianGuide,
  topic,
  grammar,
  value,
  analysis,
  onChange,
  onSave,
}: Readonly<{
  showPersianGuide: boolean;
  topic: string;
  grammar: GrammarUnit;
  value: string;
  analysis: AutomatikAnalysis | null;
  onChange: (value: string) => void;
  onSave: () => void;
}>) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Grammatik-Tagebuch</CardTitle>
        <CardDescription>
          Schreibe mindestens vier zusammenhängende Sätze aus deinem Alltag und
          verwende dabei die heutige Struktur „{topic}“.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {showPersianGuide ? (
          <section
            className="automatik-persian-step-guide rounded-xl border border-amber-200 bg-amber-50 p-3 text-right leading-7"
            dir="rtl"
            lang="fa"
            aria-label="راهنمای فارسی نوشتن"
          >
            <strong>گام نوشتن</strong>
            <ol className="list-decimal ps-5">
              <li>موضوع و مثال آلمانی بالا را بخوان.</li>
              <li>
                دست‌کم چهار جملهٔ مرتبط دربارهٔ زندگی خودت به آلمانی بنویس و
                ساختار امروز را به کار ببر.
              </li>
              <li>پاسخ را ثبت کن، بازخورد را بخوان و یک خطا را اصلاح کن.</li>
            </ol>
          </section>
        ) : null}
        <Textarea
          aria-label={`${topic}-Tagebuch`}
          onChange={(event) => onChange(event.target.value)}
          placeholder={grammar.examples[0] ?? grammar.testAnswer}
          value={value}
        />
        <Button onClick={onSave}>
          <PenLine /> Schreiben analysieren und speichern
        </Button>
        {analysis ? <Feedback analysis={analysis} /> : null}
      </CardContent>
    </Card>
  );
}

export function SpeakingStepCard({
  showPersianGuide,
  modelText,
  shadowing,
  recording,
  seconds,
  browserSpeechAllowed,
  onBrowserSpeechAllowed,
  requiredSeconds,
  audioUrl,
  canSave,
  transcript,
  analysis,
  onPlayModel,
  onToggleStage,
  onRecord,
  onStop,
  onTranscript,
  onSave,
}: Readonly<{
  showPersianGuide: boolean;
  modelText: string;
  shadowing: readonly boolean[];
  recording: boolean;
  seconds: number;
  browserSpeechAllowed: boolean;
  onBrowserSpeechAllowed: (allowed: boolean) => void;
  requiredSeconds: number;
  audioUrl: string | null;
  canSave: boolean;
  transcript: string;
  analysis: AutomatikAnalysis | null;
  onPlayModel: () => void;
  onToggleStage: (index: number) => void;
  onRecord: () => void;
  onStop: () => void;
  onTranscript: (value: string) => void;
  onSave: () => void;
}>) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Fünfstufiges Shadowing und freies Sprechen</CardTitle>
        <CardDescription>
          Höre den Rhythmus, sprich mit und übertrage die Struktur danach ohne
          Ablesen in deine eigene Situation.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {showPersianGuide ? (
          <section
            className="automatik-persian-step-guide rounded-xl border border-amber-200 bg-amber-50 p-3 text-right leading-7"
            dir="rtl"
            lang="fa"
            aria-label="راهنمای فارسی گفتن"
          >
            <strong>گام گفتن</strong>
            <ol className="list-decimal ps-5">
              <li>
                نمونهٔ آلمانی را بشنو و پنج گام همراه‌گویی را به ترتیب انجام
                بده.
              </li>
              <li>
                بدون خواندن نمونه، دربارهٔ موقعیت خودت به آلمانی صحبت کن و صدایت
                را ضبط کن.
              </li>
              <li>
                متن ثبت‌شده را بررسی کن؛ سپس پاسخ را ذخیره کن و بازخورد را
                بخوان.
              </li>
            </ol>
          </section>
        ) : null}
        <div className="rounded-2xl bg-worksheet-ink! text-white! p-5">
          <p className="leading-7">{modelText}</p>
          <Button
            className="mt-4 bg-white text-worksheet-teal! hover:bg-worksheet-cyan"
            onClick={onPlayModel}
          >
            <Volume2 /> Modell abspielen
          </Button>
        </div>
        <div className="grid gap-2 md:grid-cols-5">
          {shadowingStages.map((stage, index) => (
            <button
              className={`min-h-24 rounded-2xl border p-3 text-left text-sm font-bold ${shadowing[index] ? "border-worksheet-teal bg-worksheet-cyan! text-worksheet-teal" : "bg-background"}`}
              key={stage}
              onClick={() => onToggleStage(index)}
              type="button"
            >
              <span className="mb-2 block text-xs text-muted-foreground">
                Stufe {index + 1}
              </span>
              {shadowing[index] ? (
                <Check className="mb-1 size-4" />
              ) : (
                <Headphones className="mb-1 size-4" />
              )}
              {stage}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button disabled={recording} onClick={onRecord}>
            <Mic /> Aufnehmen
          </Button>
          <Button disabled={!recording} onClick={onStop} variant="outline">
            <Square /> Stoppen
          </Button>
          <Badge>{seconds} Sek.</Badge>
        </div>
        <label className="flex items-start gap-3 rounded-xl border p-3 text-sm leading-6">
          <input
            checked={browserSpeechAllowed}
            className="mt-1 size-4 shrink-0"
            name="browserSpeechToText"
            onChange={(event) => onBrowserSpeechAllowed(event.target.checked)}
            type="checkbox"
          />
          <span>
            {showPersianGuide
              ? "تبدیل اختیاری گفتار با مرورگر ممکن است صدای شما را به سرویس سازندهٔ مرورگر بفرستد. فقط در ضبط بعدی و وقتی متن خالی است شروع می‌شود؛ ویرایش متن آن را متوقف می‌کند. ضبط و تایپ بدون این گزینه هم ممکن است. برای رونویسی محلی از استودیو استفاده کن."
              : "Die optionale Browser-Spracherkennung kann deine Stimme an den Browseranbieter senden. Sie startet erst bei der nächsten Aufnahme und nur bei leerem Transkript; Bearbeiten stoppt sie. Aufnahme und Tippen funktionieren auch ohne sie. Lokale Transkription findest du im Gesprächsstudio."}
          </span>
        </label>
        {audioUrl ? (
          <audio
            aria-label="Eigene Aufnahme anhören"
            className="w-full"
            controls
            src={audioUrl}
          />
        ) : null}
        <Textarea
          aria-label="Sprechtranskript"
          onChange={(event) => onTranscript(event.target.value)}
          placeholder="Live- oder manuell eingegebenes Transkript …"
          value={transcript}
        />
        <p className="text-sm leading-6 text-muted-foreground">
          Bearbeite alle fünf Stufen und nimm danach mindestens{" "}
          {requiredSeconds}
          Sekunden freie Sprache auf.
        </p>
        <Button disabled={!canSave} onClick={onSave}>
          Sprechen analysieren und speichern
        </Button>
        {analysis ? <Feedback analysis={analysis} /> : null}
      </CardContent>
    </Card>
  );
}

export function MasteryCard({
  recognition,
  writing,
  speaking,
  previousThreshold,
}: Readonly<{
  recognition: number;
  writing: number;
  speaking: number;
  previousThreshold: number;
}>) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Dein Übungsfortschritt</CardTitle>
        <CardDescription>
          Hier siehst du deinen gespeicherten Fortschritt beim Erkennen,
          Schreiben und Sprechen.
        </CardDescription>
        <StaffOnly>
          <CardDescription>
            Nur online oder fachlich geprüfte Versuche erhöhen den bestätigten
            Beherrschungswert.
          </CardDescription>
        </StaffOnly>
      </CardHeader>
      <CardContent className="space-y-4">
        <Axis label="Erkennen und Umformen" value={recognition} />
        <Axis label="Eigenes Schreiben" value={writing} />
        <Axis label="Freies Sprechen" value={speaking} />
        <StaffOnly>
          <div className="flex flex-wrap gap-2">
            <Badge>Offline-Übung</Badge>
            <Badge variant="outline">
              Frühere Übungsschwelle: {previousThreshold}%
            </Badge>
          </div>
        </StaffOnly>
      </CardContent>
    </Card>
  );
}

export function PatternPlanCard({
  topic,
  issueCount,
  onReset,
}: Readonly<{ topic: string; issueCount: number; onReset: () => void }>) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Mein Grammatik-Musterplan</CardTitle>
        <CardDescription>
          Aus den heutigen Schreib- und Sprechfehlern erzeugt.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ol className="space-y-3 text-sm">
          <li className="rounded-xl bg-worksheet-cyan! p-3">
            <b>1. Reparieren:</b> fünf ähnliche Sätze korrigieren.
          </li>
          <li className="rounded-xl bg-worksheet-cyan! p-3">
            <b>2. Übertragen:</b> fünf neue eigene Sätze mit „{topic}“ bilden.
          </li>
          <li className="rounded-xl bg-worksheet-cyan! p-3">
            <b>3. Automatisieren:</b> einmal shadowen und frei nacherzählen.
          </li>
        </ol>
        <Button className="mt-4" onClick={onReset} variant="outline">
          <RotateCcw /> Neue Wiederholung
        </Button>
        {issueCount > 0 ? (
          <p className="mt-3 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-sm">
            <CircleAlert className="mt-0.5 size-4 shrink-0" /> Erkannte Fehler
            wurden zusätzlich im Fehlermotor für die verteilte Reparatur
            gespeichert.
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
