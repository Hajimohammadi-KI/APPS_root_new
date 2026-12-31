"use client";
import { SpeechPracticePanel } from "./speech-practice-panel";
import { ConversationFollowupCard } from "./conversation-followup-card";
import { useEffect, useMemo, useRef, useState } from "react";
import { normalizeDailySessionMinutes } from "@automaticity/learning-core";
import { useLearnerState } from "@/features/learner-state/learner-state-provider";
import { playTeacherAudioByContextKey } from "@/lib/teacher-content";
import { germanDailySession } from "@/lib/german-daily-session";
import { StaffOnly } from "@/components/staff-access";
import {
  conversationTopics,
  copy,
  type StudioLanguage,
} from "./conversation-data";
import {
  CoachCard,
  DailyCompleteDialog,
  DailyContextBar,
  RecordCard,
  StepPicker,
} from "./studio-cards";
import { SessionEvidence, StudioFooter } from "./studio-evidence";
import {
  CorrectPanel,
  ImprovePanel,
  ListenPanel,
  ReplayPanel,
  ReviewPanel,
  SavePanel,
} from "./studio-flow-panels";
import {
  type EvaluationResponse,
  type PracticeMode,
  readStudioEntry,
  returnToPriorContext,
  unique,
} from "./studio-helpers";
import { type ModeCard, TopicOptions } from "./studio-topic-options";
import { useStudioRecorder } from "./use-studio-recorder";
import { LocalStudioAdvice } from "./studio-local-advice";

const language: StudioLanguage = "de";
const path = "Komplettes Deutsch";
const stepLabels = [
  "Hören",
  "Antwort",
  "Wieder anhören",
  "Prüfen",
  "Korrigieren",
  "Verbessern",
  "Speichern",
] as const;
const modeCards: readonly ModeCard[] = [
  ["guided", "☵", "Geführtes Gespräch", "Mit Aufgabe und Korrektur üben."],
  [
    "challenge",
    "◴",
    "60-Sekunden-Challenge",
    "Flüssigkeit unter Zeitdruck trainieren.",
  ],
  [
    "pronunciation",
    "▥",
    "Aussprachetraining",
    "Aufnehmen und genau nachhören; ohne erfundene Aussprachewertung.",
  ],
];

export default function Home() {
  const { state, updateLearnerProfile } = useLearnerState();
  const text = copy[language];
  const allLabel: string = text.all;
  const [level, setLevel] = useState<string>(allLabel);
  const [skill, setSkill] = useState<string>(allLabel);
  const [category, setCategory] = useState<string>(allLabel);
  const [topicId, setTopicId] = useState(conversationTopics[0]?.id ?? "");
  const [active, setActive] = useState(1);
  const [practiceMode, setPracticeMode] = useState<PracticeMode>("guided");
  const [showCorrections, setShowCorrections] = useState(true);
  const [dailyActivity, setDailyActivity] = useState<number | null>(null);
  const [dailyReturn, setDailyReturn] = useState("/heute");
  const [dailyComplete, setDailyComplete] = useState<{
    audioStored: boolean;
  } | null>(null);

  useEffect(() => {
    const entry = readStudioEntry(window.location.search);
    if (!entry) {
      const requested = new URLSearchParams(window.location.search).get(
        "resume",
      );
      if (
        requested &&
        conversationTopics.some(
          (topic) => topic.path === path && topic.id === requested,
        )
      )
        setTopicId(requested);
      return;
    }
    setDailyActivity(entry.activity);
    setDailyReturn(entry.returnPath);
    if (entry.level) setLevel(entry.level);
    if (entry.topicId) setTopicId(entry.topicId);
  }, []);

  const allForPath = useMemo(
    () => conversationTopics.filter((topic) => topic.path === path),
    [],
  );
  const levels = [allLabel, ...unique(allForPath.map((topic) => topic.level))];
  const byLevel = allForPath.filter(
    (topic) => level === allLabel || topic.level === level,
  );
  const skills = [allLabel, ...unique(byLevel.map((topic) => topic.skill))];
  const bySkill = byLevel.filter(
    (topic) => skill === allLabel || topic.skill === skill,
  );
  const categories = [
    allLabel,
    ...unique(bySkill.map((topic) => topic.category)),
  ];
  const filteredTopics = bySkill.filter(
    (topic) => category === allLabel || topic.category === category,
  );
  const fallbackTopic = allForPath[0] ?? conversationTopics[0];
  if (!fallbackTopic) {
    throw new Error("Das Konversationsstudio benötigt mindestens ein Thema.");
  }
  const selected =
    filteredTopics.find((topic) => topic.id === topicId) ??
    filteredTopics[0] ??
    fallbackTopic;
  const maxSeconds = practiceMode === "challenge" ? 60 : 120;

  async function finishDailyActivity(
    evaluation: EvaluationResponse,
    audioStored: boolean,
  ) {
    if (dailyActivity === null) return;
    try {
      await germanDailySession.update(localStorage, (current) => ({
        ...current,
        currentActivity: dailyActivity,
        completedActivities: [...current.completedActivities, dailyActivity],
        mistakes: [
          ...current.mistakes,
          ...evaluation.issues.map((issue) => ({
            activity: dailyActivity,
            topic: selected.topic,
            message: issue.message,
            correction: evaluation.corrected,
          })),
        ],
      }));
      setDailyComplete({ audioStored });
    } catch {
      recorder.setMessage(
        "Die Antwort wurde gespeichert, aber der Tagesfortschritt konnte nicht gespeichert werden. Exportiere zuerst eine Sicherung.",
      );
    }
  }
  const recorder = useStudioRecorder({
    language,
    selected,
    maxSeconds,
    minWords: state.settings.minWords,
    sessionMinutes: normalizeDailySessionMinutes(
      state.settings.dailyStudyMinutes,
    ),
    storeAudio: state.settings.saveAudio,
    onlineConsent: state.learner.allowOnlineAI,
    onRecordingStarted: () => setActive(1),
    onRecorded: () => setActive(2),
    onEvaluated: () => setActive(3),
    onSaved: finishDailyActivity,
  });

  const recordingBusy =
    recorder.requestingMicrophone || recorder.recordingState !== "idle";
  const teacherPlaybackRun = useRef(0);
  const teacherPlaybackAbort = useRef<AbortController | null>(null);
  useEffect(() => {
    if (!recordingBusy) return;
    teacherPlaybackRun.current++;
    teacherPlaybackAbort.current?.abort();
    teacherPlaybackAbort.current = null;
  }, [recordingBusy]);
  useEffect(
    () => () => {
      teacherPlaybackRun.current++;
      teacherPlaybackAbort.current?.abort();
    },
    [],
  );

  async function speak(contextKey?: string) {
    if (recordingBusy) return;
    const run = ++teacherPlaybackRun.current;
    teacherPlaybackAbort.current?.abort();
    const controller = new AbortController();
    teacherPlaybackAbort.current = controller;
    recorder.setMessage(null);
    const reportPlaybackFailure = () => {
      if (teacherPlaybackRun.current === run)
        recorder.setMessage(
          "Die Aufnahme konnte auf diesem Gerät nicht abgespielt werden. Prüfe die Toneinstellungen oder versuche einen anderen Browser.",
        );
    };
    const teacherKey =
      contextKey === selected.task
        ? `conversation.${selected.id}`
        : contextKey?.startsWith("conversation.")
          ? contextKey
          : undefined;
    const result = teacherKey
      ? await playTeacherAudioByContextKey(
          teacherKey,
          reportPlaybackFailure,
          controller.signal,
        )
      : "missing";
    if (teacherPlaybackRun.current !== run) return;
    if (result === "unavailable") reportPlaybackFailure();
    if (result === "missing")
      recorder.setMessage(
        "Für diesen Text ist noch keine Aufnahme zum Anhören verfügbar.",
      );
  }

  const chooseTopic = (update: () => void) => {
    teacherPlaybackRun.current++;
    teacherPlaybackAbort.current?.abort();
    teacherPlaybackAbort.current = null;
    update();
    recorder.resetSession();
  };

  return (
    <div className="conversation-page">
      <StaffOnly>
        <p className="studio-staff-note">
          Fehlende menschliche Aufnahmen können im{" "}
          <a href="/lehrkraft">Lehrkraft-Studio</a> ergänzt werden.
        </p>
      </StaffOnly>
      <div className="studio-main" data-studio-topic={selected.id}>
        <header>
          <div>
            <h1>{text.title}</h1>
            <p>{text.subtitle}</p>
          </div>
          <div className="header-actions">
            <span>
              ● <b>Deutsch</b>
            </span>
            <span>Lokal gespeichert</span>
            <div className="profile">D</div>
          </div>
        </header>

        {dailyActivity !== null && (
          <DailyContextBar
            activity={dailyActivity}
            onPrevious={() =>
              active > 0
                ? setActive((current) => current - 1)
                : returnToPriorContext(dailyReturn)
            }
            onReturn={() => returnToPriorContext(dailyReturn)}
          />
        )}

        <TopicOptions
          text={text}
          path={path}
          selected={selected}
          disabled={
            recorder.requestingMicrophone || recorder.recordingState !== "idle"
          }
          levels={levels}
          skills={skills}
          categories={categories}
          topics={filteredTopics}
          level={level}
          skill={skill}
          category={category}
          allLabel={allLabel}
          onLevel={(value) =>
            chooseTopic(() => {
              setLevel(value);
              setSkill(allLabel);
              setCategory(allLabel);
              setTopicId("");
            })
          }
          onSkill={(value) =>
            chooseTopic(() => {
              setSkill(value);
              setCategory(allLabel);
              setTopicId("");
            })
          }
          onCategory={(value) =>
            chooseTopic(() => {
              setCategory(value);
              setTopicId("");
            })
          }
          onTopic={(value) => {
            chooseTopic(() => setTopicId(value));
            recorder.setMessage(
              "Thema geändert. Die vorige Antwort wurde verworfen; es wird keine alte Bewertung übernommen.",
            );
          }}
          modeCards={modeCards}
          practiceMode={practiceMode}
          onMode={(mode) => chooseTopic(() => setPracticeMode(mode))}
        />

        <div className="workspace">
          <section className="studio">
            <StepPicker
              stepLabels={stepLabels}
              active={active}
              onSelect={setActive}
            />

            <CoachCard
              selected={selected}
              onSpeak={(value) => void speak(value)}
              audioDisabled={recordingBusy}
            />

            <RecordCard
              text={text}
              recordingState={recorder.recordingState}
              requestingMicrophone={recorder.requestingMicrophone}
              audioUrl={recorder.audioUrl}
              audioMimeType={recorder.audioMimeType}
              seconds={recorder.seconds}
              maxSeconds={maxSeconds}
              message={recorder.message}
              voiceRecoveryAvailable={recorder.voiceRecoveryAvailable}
              transcript={recorder.transcript}
              interimTranscript={recorder.interimTranscript}
              evaluating={recorder.evaluating}
              audioRef={recorder.audioRef}
              transcriptRef={recorder.transcriptRef}
              onContinueTyping={() => {
                // Tippen bleibt der kostenlose Wiederherstellungsweg,
                // wenn Mikrofon oder Spracherkennung nicht verfügbar ist.
                setActive(1);
                recorder.transcriptRef.current?.focus();
              }}
              onReplay={() => void recorder.audioRef.current?.play()}
              onRecord={() => void recorder.startRecording()}
              onPauseOrResume={recorder.pauseOrResume}
              onStop={recorder.finishRecording}
              onEvaluate={() => void recorder.evaluateTranscript()}
              consentNeeded={recorder.consentNeeded}
              onAllowOnline={() => {
                updateLearnerProfile({ allowOnlineAI: true });
                void recorder.evaluateTranscript({ consented: true });
              }}
              onTranscriptChange={recorder.editTranscript}
              browserSpeechAllowed={recorder.browserSpeechAllowed}
              onBrowserSpeechAllowedChange={recorder.setBrowserSpeechAllowed}
              localTranscriptPending={recorder.localTranscriptPending}
              localModelStatus={recorder.localModelStatus}
              localModelProgress={recorder.localModelProgress}
              onCancelLocalModel={recorder.cancelLocalTranscription}
              onTranscribeWithLocalModel={() =>
                void recorder.transcribeWithLocalModel()
              }
              onConfirmLocalTranscript={recorder.confirmLocalTranscript}
              onCancelMicrophoneRequest={recorder.cancelMicrophoneRequest}
            />

            {recorder.localAdvice?.response === recorder.transcript.trim() &&
              !recorder.evaluation && (
                <LocalStudioAdvice advice={recorder.localAdvice} />
              )}
            {recorder.draftVersions.length > 0 && (
              <details data-studio-draft-recovery lang="de" dir="ltr">
                <summary>
                  Andere gespeicherte Entwürfe ({recorder.draftVersions.length})
                </summary>
                <p>
                  Ein anderer Tab hat dieses Thema bearbeitet. Beide Versionen
                  bleiben gespeichert. Markiere einen Text zum Kopieren oder
                  stelle ihn wieder her.
                </p>
                {recorder.draftVersions.map((draft, index) => (
                  <section key={index}>
                    <label>
                      Entwurf {index + 1}
                      <textarea
                        readOnly
                        value={draft.transcript}
                        aria-label={`Gespeicherter Entwurf ${index + 1}`}
                        onFocus={(event) => event.currentTarget.select()}
                      />
                    </label>
                    <button
                      type="button"
                      disabled={
                        recordingBusy ||
                        recorder.evaluating ||
                        recorder.hasAudioBlob
                      }
                      onClick={() => recorder.restoreDraft(draft)}
                    >
                      Entwurf {index + 1} wiederherstellen
                    </button>
                  </section>
                ))}
              </details>
            )}

            <ConversationFollowupCard
              key={selected.id}
              language="de"
              voiceLocale="de-DE"
              topicId={selected.id}
              level={selected.level}
              topic={selected.topic}
              task={selected.task}
              transcript={recorder.transcript}
              ready={!recordingBusy && !recorder.localTranscriptPending}
            />

            <SpeechPracticePanel
              textReady={!recorder.localTranscriptPending}
              /* Reset the recorder controls per topic without losing the review list. */
              topicId={selected.id}
              practiceMode={practiceMode}
              transcript={recorder.transcript}
              evidence={recorder.recognitionEvidence}
              waveform={recorder.waveform}
              language={language}
              level={selected.level}
              voiceLocale="de-DE"
              audioUrl={recorder.audioUrl}
              audioBlob={recorder.audioBlob}
              recordingBusy={recordingBusy}
            />

            {active === 0 && (
              <ListenPanel
                stepLabel={stepLabels[0]}
                task={selected.task}
                onPlay={() => void speak(selected.task)}
                onReady={() => setActive(1)}
                audioDisabled={recordingBusy}
              />
            )}
            {active === 2 && (
              <ReplayPanel
                audioUrl={recorder.audioUrl}
                onRecordAgain={() => void recorder.startRecording()}
                onReview={() => setActive(3)}
              />
            )}
            {active === 3 && (
              <ReviewPanel
                stepLabel={stepLabels[3]}
                evaluation={recorder.evaluation}
                audioUrl={recorder.audioUrl}
                wordCount={recorder.wordCount}
                seconds={recorder.seconds}
                wordsPerMinute={recorder.wordsPerMinute}
                onTryAgain={() => setActive(1)}
                onCorrections={() => setActive(4)}
              />
            )}
            {active === 4 && (
              <CorrectPanel
                stepLabel={stepLabels[4]}
                evaluation={recorder.evaluation}
                providerUnavailable={text.providerUnavailable}
                onBack={() => setActive(3)}
                onImprove={() => setActive(5)}
              />
            )}
            {active === 5 && (
              <ImprovePanel
                stepLabel={stepLabels[5]}
                evaluation={recorder.evaluation}
                baseline={recorder.baseline}
                pronunciation={text.pronunciation}
                onHearModel={() => void speak(recorder.evaluation?.corrected)}
                onRecordImproved={() => void recorder.practiceImprovedVersion()}
              />
            )}
            {active === 6 && (
              <SavePanel
                stepLabel={stepLabels[6]}
                savedId={recorder.savedId}
                savedText={text.saved}
                wordCount={recorder.wordCount}
                seconds={recorder.seconds}
                evaluation={recorder.evaluation}
                canSave={
                  !recorder.savedId &&
                  Boolean(recorder.evaluation) &&
                  recorder.hasAudioBlob
                }
                onBack={() => setActive(5)}
                onSave={() => void recorder.saveSession()}
              />
            )}
          </section>

          <SessionEvidence
            seconds={recorder.seconds}
            wordsPerMinute={recorder.wordsPerMinute}
            wordCount={recorder.wordCount}
            transcript={recorder.transcript}
            evaluation={recorder.evaluation}
            pronunciation={text.pronunciation}
            attempts={recorder.attempts}
            selected={selected}
            showCorrections={showCorrections}
            onToggleCorrections={setShowCorrections}
          />
        </div>
        <StudioFooter
          attempts={recorder.attempts}
          evaluation={recorder.evaluation}
          audioUrl={recorder.audioUrl}
          savedId={recorder.savedId}
          goal={selected.goal}
          active={active}
          onSave={() => setActive(6)}
          onContinue={() => setActive((current) => Math.min(current + 1, 6))}
        />
      </div>
      {dailyComplete && (
        <DailyCompleteDialog
          audioStored={dailyComplete.audioStored}
          onReturn={() => returnToPriorContext(dailyReturn)}
          onPractiseAgain={() => {
            setDailyComplete(null);
            recorder.resetSession();
            setActive(0);
          }}
          onReviewMistakes={() => {
            setDailyComplete(null);
            setActive(4);
          }}
        />
      )}
    </div>
  );
}
