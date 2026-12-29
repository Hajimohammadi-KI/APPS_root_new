import { expect, test } from "bun:test";
import { renderToStaticMarkup } from "react-dom/server";
import { CoachCard, RecordCard, StepPicker } from "./studio-cards";
import { conversationTopics, copy } from "./conversation-data";
import { StudioFooter } from "./studio-evidence";

test("a German conversation question has visible Persian steps", () => {
  const topic = conversationTopics[0];
  if (!topic) throw new Error("German conversation catalog is empty");
  const html = renderToStaticMarkup(
    <CoachCard selected={topic} onSpeak={() => {}} supportLanguage="fa" />,
  );
  expect(html).toContain("این گفت‌وگو را چگونه انجام دهم؟");
  expect(html).toContain('dir="rtl"');
  expect(html).toContain(topic.task);
});

test("the speaking prompt offers a direct recording link and optional guidance", () => {
  const topic = conversationTopics[0];
  if (!topic) throw new Error("German conversation catalog is empty");
  const html = renderToStaticMarkup(
    <CoachCard selected={topic} onSpeak={() => {}} supportLanguage="fa" />,
  );
  expect(html).toContain('href="#studio-recording"');
  expect(html).toContain('<details class="studio-persian-task-guide"');
  expect(html).toContain(topic.task);
});

test("German recorder actions and recording states use German labels", () => {
  for (const state of ["idle", "recording", "paused"] as const) {
    const html = renderToStaticMarkup(
      <RecordCard
        text={copy.de}
        recordingState={state}
        requestingMicrophone={false}
        audioUrl="blob:test-recording"
        audioMimeType="audio/webm;codecs=opus"
        seconds={12}
        maxSeconds={120}
        message={null}
        voiceRecoveryAvailable={false}
        transcript=""
        interimTranscript=""
        evaluating={false}
        audioRef={{ current: null }}
        transcriptRef={{ current: null }}
        onContinueTyping={() => {}}
        onReplay={() => {}}
        onRecord={() => {}}
        onPauseOrResume={() => {}}
        onStop={() => {}}
        onEvaluate={() => {}}
        consentNeeded={false}
        onAllowOnline={() => {}}
        onTranscriptChange={() => {}}
        browserSpeechAllowed={false}
        onBrowserSpeechAllowedChange={() => {}}
        localTranscriptPending={false}
        localModelStatus="idle"
        onTranscribeWithLocalModel={() => {}}
        onConfirmLocalTranscript={() => {}}
        onCancelMicrophoneRequest={() => {}}
      />,
    );
    expect(html).toContain("Abspielen");
    expect(html).toContain("Aufnehmen");
    expect(html).toContain("Stoppen");
    expect(html).toContain('aria-label="Aufgezeichnete Antwort"');
    expect(html).toMatch(/<textarea[^>]*data-no-context-help/);
    expect(html).not.toMatch(/\b(?:Replay|Record|Resume|Paused|Listening)\b/);
    if (state === "recording") expect(html).toContain("Aufnahme läuft");
    if (state === "paused") {
      expect(html).toContain("Pausiert");
      expect(html).toContain("Fortsetzen");
    }
  }
});

test("Persian support makes recording actions and transcript label understandable", () => {
  const html = renderToStaticMarkup(
    <RecordCard
      supportLanguage="fa"
      text={copy.de}
      recordingState="idle"
      requestingMicrophone={false}
      audioUrl={null}
      audioMimeType="audio/webm"
      seconds={0}
      maxSeconds={120}
      message={null}
      voiceRecoveryAvailable={false}
      transcript=""
      interimTranscript=""
      evaluating={false}
      audioRef={{ current: null }}
      transcriptRef={{ current: null }}
      onContinueTyping={() => {}}
      onReplay={() => {}}
      onRecord={() => {}}
      onPauseOrResume={() => {}}
      onStop={() => {}}
      onEvaluate={() => {}}
      consentNeeded={false}
      onAllowOnline={() => {}}
      onTranscriptChange={() => {}}
      browserSpeechAllowed={false}
      onBrowserSpeechAllowedChange={() => {}}
      localTranscriptPending={false}
      localModelStatus="idle"
      onTranscribeWithLocalModel={() => {}}
      onConfirmLocalTranscript={() => {}}
      onCancelMicrophoneRequest={() => {}}
    />,
  );
  expect(html).toContain("ضبط پاسخ");
  expect(html).toContain('<h3 lang="fa" dir="rtl">ضبط پاسخ</h3>');
  expect(html).toContain(
    '<span class="ready" lang="fa" dir="rtl">آماده</span>',
  );
  expect(html).toContain("شروع ضبط");
  expect(html).toContain("توقف ضبط");
  expect(html).toContain("متن گفتار");
  expect(html).toContain("بررسی دستور متن");
});

test("local transcription exposes real loading progress and a cancel action", () => {
  const html = renderToStaticMarkup(
    <RecordCard
      text={copy.de}
      recordingState="idle"
      requestingMicrophone={false}
      audioUrl="blob:test-recording"
      audioMimeType="audio/webm"
      seconds={12}
      maxSeconds={120}
      message={null}
      voiceRecoveryAvailable={false}
      transcript=""
      interimTranscript=""
      evaluating={false}
      audioRef={{ current: null }}
      transcriptRef={{ current: null }}
      onContinueTyping={() => {}}
      onReplay={() => {}}
      onRecord={() => {}}
      onPauseOrResume={() => {}}
      onStop={() => {}}
      onEvaluate={() => {}}
      consentNeeded={false}
      onAllowOnline={() => {}}
      onTranscriptChange={() => {}}
      browserSpeechAllowed={false}
      onBrowserSpeechAllowedChange={() => {}}
      localTranscriptPending={false}
      localModelStatus="loading"
      localModelProgress={25}
      onTranscribeWithLocalModel={() => {}}
      onCancelLocalModel={() => {}}
      onConfirmLocalTranscript={() => {}}
      onCancelMicrophoneRequest={() => {}}
    />,
  );
  expect(html).toContain('value="25"');
  expect(html).toContain("Transkription abbrechen");
  expect(html).toContain("25%");
});

test("the seven studio steps have clear Persian action labels", () => {
  const html = renderToStaticMarkup(
    <StepPicker
      stepLabels={[
        "Hören",
        "Antwort",
        "Replay",
        "Prüfen",
        "Korrigieren",
        "Verbessern",
        "Speichern",
      ]}
      active={1}
      onSelect={() => {}}
      supportLanguage="fa"
    />,
  );
  expect(html).toContain("پاسخ بده");
  expect(html).toContain("ذخیره کن");
});

test("German studio step accessibility stays in the product language", () => {
  const steps = renderToStaticMarkup(
    <StepPicker
      stepLabels={["Hören", "Antwort"]}
      active={1}
      onSelect={() => {}}
      supportLanguage="de"
    />,
  );
  expect(steps).toContain('aria-label="Übungsschritte"');
});

test("German studio footer actions and counters stay in the product language", () => {
  for (const savedId of [null, "saved-response"]) {
    const footer = renderToStaticMarkup(
      <StudioFooter
        attempts={2}
        evaluation={null}
        audioUrl={null}
        savedId={savedId}
        goal="Ziel"
        active={6}
        onSave={() => {}}
        onContinue={() => {}}
      />,
    );
    expect(footer).toContain("2 Versuche");
    expect(footer).toContain(
      savedId ? "Sitzung gespeichert" : "Sitzung speichern",
    );
    expect(footer).not.toMatch(/\b(?:attempts|Session|session)\b/);
  }
});

test("Persian studio progress uses an unambiguous RTL phrase and keeps product-language progress", () => {
  const labels = [
    "Listen",
    "Answer",
    "Replay",
    "Check",
    "Correct",
    "Improve",
    "Save",
  ];
  const persian = renderToStaticMarkup(
    <StepPicker
      stepLabels={labels}
      active={1}
      onSelect={() => {}}
      supportLanguage="fa"
    />,
  );
  expect(persian).toContain("گام 2 از 7");
  expect(persian).not.toContain("گام 2 / 7");
  expect(persian).toContain('aria-label="گام‌های تمرین"');
  const localized = renderToStaticMarkup(
    <StepPicker
      stepLabels={labels}
      active={1}
      onSelect={() => {}}
      supportLanguage="de"
    />,
  );
  expect(localized).toContain("Schritt 2 / 7");
  expect(localized).toContain("Answer");
});
