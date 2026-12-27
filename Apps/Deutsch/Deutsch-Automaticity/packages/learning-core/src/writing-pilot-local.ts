import {
  createHash,
  createCipheriv,
  createDecipheriv,
  randomBytes,
} from "node:crypto";
import type { Language } from "./automaticity/contracts";
import { writingHost } from "./writing-pilot-contract";

export type PilotEnvironment = Record<string, string | undefined>;
export type Envelope = {
  language: Language;
  teacher: boolean;
  command: unknown;
};
export type PilotReply = { status: number; body: unknown };

// Only the dedicated local launcher supplies these process variables. Production,
// wildcard listeners and any configured account store must keep their normal path.
export function localPreview(
  language: Language,
  env: PilotEnvironment = process.env,
) {
  return (
    !env.VERCEL &&
    !env.BLOB_READ_WRITE_TOKEN &&
    !env.LANGUAGE_STAFF_SETUP_SECRET &&
    env.HOSTNAME === "127.0.0.1" &&
    env.HOSTNAME + ":" + env.PORT === writingHost(language) &&
    /^[a-f0-9]{64}$/u.test(env.LANGUAGE_WRITING_KEY ?? "") &&
    (env.LANGUAGE_WRITING_TEACHER?.length ?? 0) >= 20
  );
}

// Next and the Bun worker exchange one bounded message over a Windows named
// pipe. Its name is not an access token. The standard authenticated cipher
// keeps drafts and staff permissions private even if another local app opens it.
export const pipeAddress = (key: string) =>
  "\\\\.\\pipe\\automaticity-writing-" +
  createHash("sha256").update(key).digest("hex").slice(0, 32);
export function seal(key: string, context: string, message: unknown) {
  const nonce = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", Buffer.from(key, "hex"), nonce);
  cipher.setAAD(Buffer.from(context));
  const data = Buffer.concat([
    cipher.update(JSON.stringify(message), "utf8"),
    cipher.final(),
  ]);
  return (
    Buffer.concat([nonce, cipher.getAuthTag(), data]).toString("base64") + "\n"
  );
}
export function unseal(key: string, context: string, line: string): unknown {
  const bytes = Buffer.from(line, "base64");
  const cipher = createDecipheriv(
    "aes-256-gcm",
    Buffer.from(key, "hex"),
    bytes.subarray(0, 12),
  );
  cipher.setAAD(Buffer.from(context));
  cipher.setAuthTag(bytes.subarray(12, 28));
  const plaintext = Buffer.concat([
    cipher.update(bytes.subarray(28)),
    cipher.final(),
  ]);
  return JSON.parse(plaintext.toString("utf8")) as unknown;
}
