const PROFILE_KEY = "study-suite:learner-profile:v1";

type SettingsHost = {
  readonly localStorage: Pick<Storage, "getItem">;
  readonly learnerProfile?: { read(): Promise<unknown> };
};

function optedIn(profile: unknown): boolean {
  if (!profile || typeof profile !== "object" || !("privacy" in profile))
    return false;
  const { privacy } = profile;
  return (
    typeof privacy === "object" &&
    privacy !== null &&
    "storeAudio" in privacy &&
    privacy.storeAudio === true
  );
}

export function readAudioStorageConsent(
  storage: Pick<Storage, "getItem">,
): boolean {
  try {
    return optedIn(JSON.parse(storage.getItem(PROFILE_KEY) ?? "null"));
  } catch {
    return false;
  }
}

// Each recording needs permission at capture and again before a durable write.
// The desktop apps share a profile, so their browser copy can be out of date.
export async function recordingStorageAllowed(
  host: SettingsHost = globalThis,
): Promise<boolean> {
  try {
    if (host.learnerProfile) return optedIn(await host.learnerProfile.read());
    return readAudioStorageConsent(host.localStorage);
  } catch {
    return false;
  }
}
