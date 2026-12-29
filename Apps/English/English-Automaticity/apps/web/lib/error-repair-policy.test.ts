import { expect, test } from "bun:test";
import { repairIdentity, verifiedRepair } from "./error-repair-policy";
test("offline practice passes cannot establish verified repair", () =>
	expect(
		verifiedRepair({ pass: true, masteryEligible: false }, [true, true]),
	).toBe(false));
test("verified pass needs both repair confirmations and no unresolved evaluation", () => {
	expect(
		verifiedRepair({ pass: true, masteryEligible: true }, [true, true]),
	).toBe(true);
	expect(
		verifiedRepair({ pass: true, masteryEligible: true }, [true, false]),
	).toBe(false);
	expect(
		verifiedRepair({ pass: true, masteryEligible: true, unresolved: true }, [
			true,
			true,
		]),
	).toBe(false);
	expect(
		verifiedRepair({ pass: false, masteryEligible: true }, [true, true]),
	).toBe(false);
	expect(verifiedRepair({ pass: true, masteryEligible: true }, [])).toBe(false);
});
test("changing error, sentence or confirmation invalidates async result identity", () => {
	const prior = repairIdentity("old", "I agree.", [true, true]);
	expect(repairIdentity("new", "I agree.", [true, true])).not.toBe(prior);
	expect(repairIdentity("old", "I am agree.", [true, true])).not.toBe(prior);
	expect(repairIdentity("old", "I agree.", [true, false])).not.toBe(prior);
});
