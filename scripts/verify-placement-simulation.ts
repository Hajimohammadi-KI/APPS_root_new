// Bun: repeat a synthetic stress check. These assumed abilities are not
// learner data, psychometric calibration, or evidence of CEFR accuracy.
import {
  placementStep,
  placementResult,
  type PlacementRound,
} from "../shared/learning-core/src/automaticity/placement";
import { placementLevels } from "../shared/learning-core/src/automaticity/placement-bank";
let seed = 123456;
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
for (const language of ["en", "de"] as const) {
  let guesses = 0,
    adv = 0,
    total = 300;
  for (let run = 0; run < total; run++) {
    const answers: number[] = [];
    const round: PlacementRound = {
      variant: run % 2 === 0 ? 0 : 1,
      method: "extended-v1",
      answers,
    };
    while (placementStep(language, round)) answers.push(Math.floor(rand() * 3));
    const result = placementResult(language, round)!;
    if (result.estimatedLevel) guesses++;
    if (result.band === "C1-C2") adv++;
  }
  console.log(language, {
    uniformRandom: { n: total, anyEstimate: guesses, advanced: adv },
  });
  const outcomes = [];
  for (let rank = 0; rank < 6; rank++) {
    let exact = 0,
      within = 0,
      none = 0,
      over = 0;
    for (let run = 0; run < 100; run++) {
      const answers: number[] = [];
      const round: PlacementRound = {
        variant: run % 2 === 0 ? 0 : 1,
        method: "extended-v1",
        answers,
      };
      for (let q; (q = placementStep(language, round));) {
        const qr = placementLevels.indexOf(q.level),
          p = qr < rank ? 0.97 : qr === rank ? 0.9 : 0.2;
        answers.push(
          rand() < p ? q.correct : (q.correct + 1 + Math.floor(rand() * 2)) % 3,
        );
      }
      const result = placementResult(language, round)!;
      const got = result.estimatedLevel
        ? placementLevels.indexOf(result.estimatedLevel)
        : -1;
      if (got < 0) none++;
      else {
        if (got === rank) exact++;
        if (Math.abs(got - rank) <= 1) within++;
        if (got > rank) over++;
      }
    }
    outcomes.push({
      hypotheticalLevel: placementLevels[rank],
      n: 100,
      exact,
      withinOne: within,
      withheld: none,
      overEstimated: over,
    });
  }
  console.log(
    JSON.stringify(
      {
        language,
        assumptions: { below: 0.97, target: 0.9, above: 0.2 },
        outcomes,
      },
      null,
      2,
    ),
  );
}
