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
    if (!Object.hasOwn(responses, key)) return [];
    const text = responses[key];
    return typeof text === "string" ? [{ title: step.title, text }] : [];
  });
}
