import type { IntegratedSkill } from "@grammar/content";

/** Listening starts without a visible transcript; learners may reveal it. */
export function defaultIntegratedSupport(
  skill: IntegratedSkill,
  supportAvailable: boolean,
): boolean {
  return supportAvailable && skill !== "listening";
}
