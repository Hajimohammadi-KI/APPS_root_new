export function repairIdentity(
	errorId: string | undefined,
	text: string,
	checks: readonly boolean[],
) {
	return JSON.stringify([errorId, text, checks]);
}

/** A local/unscored practice pass is not evidence that the error is fixed. */
export function verifiedRepair(
	result: { pass: boolean; masteryEligible: boolean; unresolved?: boolean },
	checks: readonly boolean[],
) {
	return (
		result.pass &&
		result.masteryEligible &&
		!result.unresolved &&
		checks.length === 2 &&
		checks.every(Boolean)
	);
}
