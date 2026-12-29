// Stress the deterministic placement algorithm; synthetic choices are not CEFR validation.
import assert from "node:assert/strict";
import {
  placementStep,
  placementResult,
  type PlacementRound,
} from "../shared/learning-core/src/automaticity/placement";
import { placementLevels } from "../shared/learning-core/src/automaticity/placement-bank";
let seed = 0x5eed2026;
const random = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 2 ** 32;
};
let total = 0;
for (const lang of ["en", "de"] as const) {
  for (const variant of [0, 1] as const) {
    let checked = 0;
    for (let i = 0; i < 200; i++) {
      const answers: (number | null)[] = [];
      const round: PlacementRound = { variant, method: "extended-v1", answers };
      const expectedRank = (i % 7) - 1;
      const skipRate = (i % 5) * 0.15;
      const seen = new Set<string>();
      for (let q; (q = placementStep(lang, round));) {
        assert.ok(!seen.has(q.prompt));
        seen.add(q.prompt);
        assert.equal(q.options.length, 3);
        assert.ok([0, 1, 2].includes(q.correct));
        assert.equal(placementResult(lang, round), null);
        const rank = placementLevels.indexOf(q.level);
        const choice =
          random() < skipRate
            ? null
            : random() < (rank <= expectedRank ? 0.9 : 0.2)
              ? q.correct
              : (q.correct + 1 + Math.floor(random() * 2)) % 3;
        answers.push(choice);
        assert.ok(answers.length <= 36);
        const resumed = JSON.parse(JSON.stringify(round));
        assert.deepEqual(
          placementStep(lang, resumed),
          placementStep(lang, round),
        );
      }
      assert.ok(answers.length >= 24 && answers.length <= 36);
      const result = placementResult(lang, round)!;
      assert.equal(result.rows.length, answers.length);
      assert.equal(result.graded, answers.filter((x) => x !== null).length);
      assert.equal(result.correct + result.errors.length, result.graded);
      assert.equal(result.unknown.length, answers.length - result.graded);
      assert.equal(
        result.domains!.reduce((sum, d) => sum + d.asked, 0),
        answers.length,
      );
      assert.equal(
        result.domains!.reduce((sum, d) => sum + d.correct, 0),
        result.correct,
      );
      assert.equal(
        result.levels!.reduce((sum, d) => sum + d.asked, 0),
        answers.length,
      );
      assert.ok(result.levels!.every((d) => d.asked === 4 || d.asked === 6));
      if (result.estimatedLevel) {
        const n = placementLevels.indexOf(result.estimatedLevel);
        assert.ok(result.levels!.slice(0, n + 1).every((d) => d.supported));
        assert.ok(!result.mixed);
        assert.ok(!result.levels![n + 1] || result.levels![n + 1]!.known >= 3);
      } else assert.equal(result.band, null);
      assert.deepEqual(
        placementResult(lang, JSON.parse(JSON.stringify(round))),
        result,
      );
      assert.throws(() =>
        placementStep(lang, { ...round, answers: [...answers, 0] }),
      );
      checked++;
      total++;
    }
    console.log(
      lang,
      `variant ${variant}: ${checked}/200 deterministic paths, resume, counts, boundary and invalid-extra-response invariants`,
    );
  }
}
console.log(
  `PASS ${total}/800 synthetic placement paths (not measurement accuracy)`,
);
