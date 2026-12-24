import type { Language } from "./automaticity/contracts";

const encoder = new TextEncoder();
const maxBytes = 6_000_000;
const maxEncoded = 2_500_000;
const bytes = (length: number) =>
  crypto.getRandomValues(new Uint8Array(length));
function encode(value: Uint8Array) {
  let binary = "";
  for (let pos = 0; pos < value.length; pos += 8192)
    binary += String.fromCharCode(...value.subarray(pos, pos + 8192));
  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/u, "");
}
function decode(value: string) {
  if (!/^[a-zA-Z0-9_-]+$/u.test(value) || value.length % 4 === 1)
    throw Error("invalid");
  return Uint8Array.from(
    atob(value.replaceAll("-", "+").replaceAll("_", "/")),
    (x) => x.charCodeAt(0),
  );
}
export const newCode = () => encode(bytes(24));
export async function checksum(value: string) {
  return encode(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", encoder.encode(value)),
    ),
  );
}

// The server receives a separate access capability, never the pairing code or the data key.
export async function pairKeys(code: string, lang: Language) {
  if (code.length !== 32) throw Error("invalid");
  const root = await crypto.subtle.importKey(
    "raw",
    decode(code),
    "HKDF",
    false,
    ["deriveBits", "deriveKey"],
  );
  const scope = encoder.encode("automaticity/progress/v1/" + lang);
  const parameters = (purpose: string) => ({
    name: "HKDF",
    hash: "SHA-256",
    salt: scope,
    info: encoder.encode(purpose),
  });
  const key = await crypto.subtle.deriveKey(
    parameters("data"),
    root,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
  const bearer = encode(
    new Uint8Array(
      await crypto.subtle.deriveBits(parameters("access"), root, 256),
    ),
  );
  return { bearer, key, scope };
}
type Keys = Awaited<ReturnType<typeof pairKeys>>;
async function transform(
  data: Uint8Array<ArrayBuffer>,
  mode: "compress" | "decompress",
) {
  const stream = new Blob([data])
    .stream()
    .pipeThrough(
      mode === "compress"
        ? new CompressionStream("gzip")
        : new DecompressionStream("gzip"),
    );
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  for (;;) {
    const chunk = await reader.read();
    if (chunk.done) break;
    length += chunk.value.byteLength;
    if (length > maxBytes) {
      await reader.cancel();
      throw Error("limit");
    }
    chunks.push(chunk.value);
  }
  const content = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) {
    content.set(chunk, offset);
    offset += chunk.length;
  }
  return content;
}
export async function sealProgress(keys: Keys, message: string) {
  const plain = encoder.encode(message);
  if (plain.length > maxBytes) throw Error("limit");
  const compress =
    plain.length > 2048 &&
    typeof CompressionStream !== "undefined" &&
    typeof DecompressionStream !== "undefined";
  const iv = bytes(12);
  const body = compress ? await transform(plain, "compress") : plain;
  const encrypted = new Uint8Array(
    await crypto.subtle.encrypt(
      { name: "AES-GCM", iv, additionalData: keys.scope },
      keys.key,
      new Uint8Array([compress ? 1 : 0, ...body]),
    ),
  );
  const envelope = new Uint8Array(12 + encrypted.length);
  envelope.set(iv);
  envelope.set(encrypted, 12);
  const result = encode(envelope);
  if (result.length > maxEncoded) throw Error("limit");
  return result;
}
export async function openProgress(keys: Keys, encoded: string) {
  if (encoded.length > maxEncoded) throw Error("limit");
  const data = decode(encoded);
  const message = new Uint8Array(
    await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: data.slice(0, 12), additionalData: keys.scope },
      keys.key,
      data.slice(12),
    ),
  );
  if (message[0] !== 0 && message[0] !== 1) throw Error("invalid");
  const content =
    message[0] === 1
      ? await transform(message.slice(1), "decompress")
      : message.slice(1);
  return new TextDecoder("utf-8", { fatal: true }).decode(content);
}
