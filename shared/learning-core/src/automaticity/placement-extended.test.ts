import { expect, test } from "bun:test";
import {
  placementStep,
  placementResult,
  readPlacement,
  savePlacement,
  placementKey,
  type PlacementRound,
} from "./placement";
import { placementLevels } from "./placement-bank";
import { readRows } from "../progress-state";
for (const language of ["en", "de"] as const) {
  function take(maxRank: number, variant: 0 | 1 = 0) {
    const round: PlacementRound = {
      variant,
      method: "extended-v1",
      answers: [],
    };
    const seen = new Set<string>();
    const answers: (number | null)[] = [];
    for (let i = 0; i < 37; i++) {
      const q = placementStep(language, { ...round, answers });
      if (!q)
        return {
          round: { ...round, answers },
          result: placementResult(language, { ...round, answers })!,
          seen,
        };
      expect(seen.has(q.prompt)).toBe(false);
      seen.add(q.prompt);
      answers.push(
        placementLevels.indexOf(q.level) <= maxRank
          ? q.correct
          : (q.correct + 1) % 3,
      );
    }
    throw Error("Placement did not terminate");
  }
  test(
    language +
      " extended routes require multiple levels and correctly estimate idealized ordered profiles",
    () => {
      for (const variant of [0, 1] as const)
        for (let rank = -1; rank < 6; rank++) {
          const { round, result } = take(rank, variant);
          expect(round.answers.length).toBeGreaterThanOrEqual(24);
          expect(round.answers.length).toBeLessThanOrEqual(36);
          if (rank >= 0) expect(result.focus.level).toBe(placementLevels[rank]);
          expect(result.estimatedLevel).toBe(
            rank < 0 ? null : placementLevels[rank],
          );
          expect(result.domains?.map((d) => d.domain)).toEqual([
            "grammar",
            "vocabulary",
            "reading",
          ]);
          expect(result.domains?.every((d) => d.asked >= 6)).toBe(true);
        }
    },
  );
  test(
    language + " advanced lucky answers cannot override missing basic evidence",
    () => {
      const answers: (number | null)[] = [];
      for (let i = 0; i < 37; i++) {
        const q = placementStep(language, {
          variant: 0,
          method: "extended-v1",
          answers,
        });
        if (!q) break;
        answers.push(q.level === "C2" ? q.correct : (q.correct + 1) % 3);
      }
      const result = placementResult(language, {
        variant: 0,
        method: "extended-v1",
        answers,
      })!;
      expect(result.estimatedLevel).toBeNull();
      expect(result.band).toBeNull();
    },
  );
  test(
    language +
      " fixed-position guessing never creates an advanced recommendation",
    () => {
      for (const variant of [0, 1] as const)
        for (const choice of [0, 1, 2]) {
          const answers: number[] = [];
          while (
            placementStep(language, { variant, method: "extended-v1", answers })
          )
            answers.push(choice);
          const result = placementResult(language, {
            variant,
            method: "extended-v1",
            answers,
          })!;
          expect(result.band).not.toBe("C1-C2");
        }
    },
  );
  test(
    language +
      " unknown responses yield insufficient evidence and old short results survive a new paused round",
    () => {
      const answers: (number | null)[] = [];
      while (
        placementStep(language, { variant: 0, method: "extended-v1", answers })
      )
        answers.push(null);
      const result = placementResult(language, {
        variant: 0,
        method: "extended-v1",
        answers,
      })!;
      expect(result.estimatedLevel).toBeNull();
      expect(result.graded).toBe(0);
      expect(result.errors).toHaveLength(0);
      const storage = new Map<string, string>();
      const store = {
        getItem: (k: string) => storage.get(k) ?? null,
        setItem: (k: string, v: string) => storage.set(k, v),
      };
      const legacy = {
        version: 1 as const,
        language,
        completed: { variant: 0 as const, answers: [0, 1, 0] },
      };
      storage.set(placementKey(language), JSON.stringify(legacy));
      const previous = readPlacement(store, language);
      savePlacement(store, previous, {
        ...previous,
        pending: { variant: 1, method: "extended-v1", answers: [null] },
      });
      const restored = readPlacement(store, language);
      expect(restored.completed).toEqual(legacy.completed);
      expect(restored.pending?.method).toBe("extended-v1");
      const completed = take(3, 1).round;
      savePlacement(store, restored, { version: 1, language, completed });
      const final = readPlacement(store, language);
      expect(final.completed).toEqual(completed);
      expect(
        readRows(
          [[placementKey(language), storage.get(placementKey(language))!]],
          language,
        ).get(placementKey(language)),
      ).toBe(storage.get(placementKey(language)));
      expect(placementResult(language, final.completed!)?.estimatedLevel).toBe(
        "B2",
      );
    },
  );
}
