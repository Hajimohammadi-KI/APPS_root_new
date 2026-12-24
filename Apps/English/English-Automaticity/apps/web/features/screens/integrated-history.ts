import type { IntegratedSkill, IntegratedSkillsUnit } from "@grammar/content";

/** Earlier text stays visible but is not counted as an answer to revised content. */
export function previousIntegratedResponses(
  unit: Pick<IntegratedSkillsUnit, "id" | "contentRevision">,
  skill: IntegratedSkill,
  steps: readonly { readonly stage: string; readonly title: string }[],
  responses: Readonly<Record<string, string>>,
): readonly { readonly title: string; readonly text: string }[] {
  if (!unit.contentRevision) return [];
  return steps.flatMap((step) => {
    const key = `${unit.id}:${skill}:${step.stage}`;
    const current = `${key}:${unit.contentRevision}`;
    return Object.keys(responses)
      .filter(
        (candidate) =>
          candidate !== current &&
          (candidate === key || candidate.startsWith(`${key}:content-`)),
      )
      .flatMap((candidate) => {
        const text = responses[candidate];
        return typeof text === "string"
          ? [
              {
                title:
                  candidate === key
                    ? step.title
                    : `${step.title} · ${candidate.slice(key.length + 1)}`,
                text,
              },
            ]
          : [];
      });
  });
}
