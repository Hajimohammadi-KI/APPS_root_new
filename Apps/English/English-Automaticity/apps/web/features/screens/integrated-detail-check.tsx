"use client";

import { useId } from "react";
import { type IntegratedDetailCheck } from "@grammar/content";
import { useReceptivePractice } from "./use-receptive-practice";

/** This local check concerns one authored detail and does not update mastery. */
export function IntegratedDetailCheckCard({
  check,
  unitId,
  revision,
  title,
  skill,
}: Readonly<{
  check: IntegratedDetailCheck;
  unitId: string;
  revision: string;
  title: string;
  skill: string;
}>) {
  const groupName = `integrated-detail-${useId()}`;
  const practice = useReceptivePractice({
    language: "en",
    id: `${unitId}:${skill}:${check.question}`,
    revision,
    title,
    destination: `/integrated-skills?unit=${encodeURIComponent(unitId)}&skill=${encodeURIComponent(skill)}`,
    prompt: check.question,
    options: check.options,
    correctId: check.correctId,
  });
  const { selected, result } = practice;
  return (
    <section
      className="mt-4 rounded-xl border p-4"
      aria-label="Check one detail"
    >
      <p className="text-sm leading-6 text-slate-700">
        This checks one detail, not your language level. Your choice and checked
        attempts are saved on this device for review.
      </p>
      <fieldset className="mt-3 space-y-2">
        <legend className="font-bold">{check.question}</legend>
        {check.options.map((option) => (
          <label
            className="flex min-h-11 items-center gap-3 rounded-xl border px-3"
            key={option.id}
          >
            <input
              type="radio"
              name={groupName}
              value={option.id}
              checked={selected === option.id}
              onChange={() => practice.select(option.id)}
            />
            {option.label}
          </label>
        ))}
      </fieldset>
      <button
        className="mt-3 min-h-11 rounded-xl border px-4 font-semibold"
        type="button"
        onClick={practice.check}
      >
        Check detail
      </button>
      {result && (
        <p className="mt-3 text-sm" role="status">
          {result === "correct"
            ? `Correct. ${check.explanation}`
            : result === "try_again"
              ? "Not yet. Listen or read again and compare this detail with the options."
              : "Choose an answer first."}
        </p>
      )}
      {practice.dueAt !== null && (
        <p>
          {practice.dueAt <= Date.now()
            ? "Ready for another try in Reading and listening reviews."
            : `Next retrieval: ${new Date(practice.dueAt).toLocaleDateString("en-GB")}.`}
        </p>
      )}
      {practice.saveError && (
        <p role="alert">
          This choice could not be saved. Keep this page open and copy your
          answer before leaving.
        </p>
      )}
    </section>
  );
}
