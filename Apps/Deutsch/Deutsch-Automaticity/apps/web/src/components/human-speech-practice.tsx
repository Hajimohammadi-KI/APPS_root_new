"use client";

import { useEffect, useRef } from "react";
import {
  HumanSpeechAnswers,
  mountHumanSpeechPractice,
} from "@automaticity/learning-core/human-speech";

export function HumanSpeechPractice({ level }: Readonly<{ level: string }>) {
  const root = useRef<HTMLDivElement>(null);
  const answers = useRef<HumanSpeechAnswers | null>(null);
  const firstLevel = useRef(level);
  const levelChanged = useRef(false);
  useEffect(() => {
    if (!root.current) return;
    if (level !== firstLevel.current) levelChanged.current = true;
    answers.current ??= new HumanSpeechAnswers(() => window.localStorage);
    const linkedLesson = levelChanged.current
      ? null
      : new URLSearchParams(window.location.search).get("human");
    const dispose = mountHumanSpeechPractice(root.current, {
      language: "de",
      level,
      answers: answers.current,
      ...(linkedLesson ? { lessonId: linkedLesson } : {}),
    });
    if (linkedLesson) root.current.scrollIntoView({ block: "start" });
    return dispose;
  }, [level]);
  return (
    <div
      ref={root}
      id="human-speech-practice"
      data-human-speech-host="de"
      style={{ scrollMarginTop: "5rem" }}
    />
  );
}
