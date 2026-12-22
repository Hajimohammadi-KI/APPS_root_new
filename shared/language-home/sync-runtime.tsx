"use client";
import { useEffect } from "react";
import { progressSync } from "@automaticity/learning-core/progress-sync";

export function SyncRuntime({ language }: { language: "en" | "de" }) {
  useEffect(() => {
    progressSync(language);
  }, [language]);
  return null;
}
