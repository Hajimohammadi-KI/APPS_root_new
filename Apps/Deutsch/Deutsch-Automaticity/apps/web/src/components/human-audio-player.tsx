"use client";

import {
  TeacherAudioPlayer,
  TeacherAudioRecorder,
} from "./teacher-audio-components";

export function HumanAudioPlayer(props: {
  contentId: string;
  compact?: boolean;
}) {
  return <TeacherAudioPlayer {...props} language="de" />;
}
export function HumanAudioRecorder(props: {
  onRecorded: (blob: Blob) => void;
}) {
  return <TeacherAudioRecorder {...props} language="de" />;
}
