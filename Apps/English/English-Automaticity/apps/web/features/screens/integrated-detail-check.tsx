"use client";

import { useId, useState } from "react";
import {
  checkIntegratedDetail,
  type IntegratedDetailCheck,
} from "@grammar/content";

/** This local check concerns one authored detail and does not update mastery. */
export function IntegratedDetailCheckCard({
  check,
}: Readonly<{ check: IntegratedDetailCheck }>) {
  const groupName = `integrated-detail-${useId()}`;
  const [selected, setSelected] = useState("");
  const [result, setResult] = useState<ReturnType<
    typeof checkIntegratedDetail
  > | null>(null);
  return (
    <section
      className="mt-4 rounded-xl border p-4"
      aria-label="Check one detail"
    >
      <p className="text-sm leading-6 text-slate-700">
        This checks one detail, not your language level. Your choice stays on
        this page.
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
              onChange={() => {
                setSelected(option.id);
                setResult(null);
              }}
            />
            {option.label}
          </label>
        ))}
      </fieldset>
      <button
        className="mt-3 min-h-11 rounded-xl border px-4 font-semibold"
        type="button"
        onClick={() => setResult(checkIntegratedDetail(check, selected))}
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
    </section>
  );
}
