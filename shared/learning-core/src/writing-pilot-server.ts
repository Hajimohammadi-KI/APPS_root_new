import { randomUUID } from "node:crypto";
import { createConnection } from "node:net";
import { isRecord, type Language } from "./automaticity/contracts";
import { writingHost } from "./writing-pilot-contract";
import {
  localPreview,
  pipeAddress,
  seal,
  unseal,
  type Envelope,
  type PilotEnvironment,
  type PilotReply,
} from "./writing-pilot-local";
import {
  staffConfigFromEnvironment,
  writingTeacher,
} from "./staff-access-server";
export { localPreview };

// A separate exchange per request makes cancellation and role separation
// independent of browser timing. Never use a URL supplied by the learner.
function exchange(key: string, command: Envelope): Promise<PilotReply> {
  const id = randomUUID();
  const line = seal(key, "request", { id, ...command });
  return new Promise((ok, fail) => {
    const socket = createConnection(pipeAddress(key));
    let data = "";
    const stop = () => {
      socket.destroy();
      fail(Error("Unavailable"));
    };
    socket.setEncoding("utf8");
    socket.setTimeout(5000, stop);
    socket.once("error", stop);
    socket.once("connect", () => socket.write(line));
    socket.once("close", () => {
      if (!data.endsWith("\n")) stop();
    });
    socket.on("data", (chunk) => {
      data += chunk;
      if (data.length > 900000) return stop();
      if (!data.endsWith("\n")) return;
      socket.destroy();
      try {
        const reply = unseal(key, id, data);
        if (
          !isRecord(reply) ||
          typeof reply.status !== "number" ||
          !Number.isInteger(reply.status) ||
          reply.status < 200 ||
          reply.status > 599 ||
          !isRecord(reply.body)
        )
          return stop();
        ok({ status: reply.status, body: reply.body });
      } catch {
        stop();
      }
    });
  });
}

// Limit the stream itself. A missing or understated Content-Length does not
// authorize an arbitrary upload of text, recordings, keys or other metadata.
async function readCommand(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) throw new Error("Missing");
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const part = await reader.read();
      if (part.done) break;
      bytes += part.value.byteLength;
      if (bytes > 12000) {
        await reader.cancel();
        throw new RangeError("Large");
      }
      chunks.push(part.value);
    }
    return JSON.parse(
      new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks)),
    ) as unknown;
  } finally {
    reader.releaseLock();
  }
}

const respond = (body: unknown, status: number) =>
  Response.json(body, {
    status,
    headers: {
      "Cache-Control": "private, no-store, max-age=0",
      Vary: "Origin, Cookie",
      "X-Content-Type-Options": "nosniff",
    },
  });

// Navigation probes reveal no queue, identity or draft information. Keep links
// hidden when this source is built without the local worker launcher.
export function writingAvailability(request: Request, language: Language) {
  return respond(
    {
      available:
        localPreview(language) &&
        request.headers.get("host") === writingHost(language),
    },
    200,
  );
}

// Keep this private writing surface out of the normal lesson shell. No sync,
// third-party tool, tracking script, inline code or service worker is loaded.
export async function writingPilotPage(
  request: Request,
  language: Language,
  teacher: boolean,
  env: PilotEnvironment = process.env,
) {
  if (
    !localPreview(language, env) ||
    request.headers.get("host") !== writingHost(language)
  )
    return respond({ error: "unavailable" }, 404);
  if (
    teacher &&
    !(await writingTeacher(request, staffConfigFromEnvironment(env)))
  )
    return respond({ error: "teacher_required" }, 403);
  const en = language === "en",
    name = en ? "English Automaticity" : "DeutschFlow";
  const title = teacher
    ? en
      ? "Writing review"
      : "Texte prüfen"
    : en
      ? "Writing with a teacher"
      : "Schreiben mit Feedback";
  const icon = en ? "automaticity" : "deutschflow";
  return new Response(
    `<!doctype html>
 <html lang="${language}"><head>
 <meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <meta name="robots" content="noindex,nofollow"><meta name="theme-color" content="#075f54">
 <title>${title} · ${name}</title><link rel="icon" href="/icons/${icon}.svg">
 <link rel="stylesheet" href="/learning-core/writing-pilot.css">
 <script defer src="/learning-core/writing-pilot.js"></script></head>
 <body data-mode="${teacher ? "teacher" : "writer"}"><header><nav>
 <a class="brand" href="/"><img src="/icons/${icon}.svg" width="38" height="38" alt="">${name}</a>
 <a href="${teacher ? "/staff" : "/"}" id="back">${teacher ? (en ? "Staff menu" : "Teammenü") : en ? "Home" : "Start"}</a>
 </nav></header><main id="writing"><h1>${title}</h1>
 <noscript>${en ? "Enable JavaScript for this local review." : "Für diese lokale Prüfung ist JavaScript erforderlich."}</noscript>
 </main></body></html>`,
    {
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "private, no-store, max-age=0",
        Vary: "Cookie",
        "Referrer-Policy": "no-referrer",
        "X-Robots-Tag": "noindex, nofollow",
        "Content-Security-Policy":
          "default-src 'self'; connect-src 'self'; script-src 'self'; style-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
      },
    },
  );
}
export async function writingPilotResponse(
  request: Request,
  language: Language,
  env: PilotEnvironment = process.env,
  send: (e: Envelope) => Promise<PilotReply> = (e) =>
    exchange(env.LANGUAGE_WRITING_KEY!, e),
) {
  // Require the real local listener and same origin even for a status check.
  // A public build or a different service on localhost cannot opt itself in.
  const host = writingHost(language),
    origin = "http://" + host,
    h = request.headers;
  if (!localPreview(language, env))
    return respond({ error: "unavailable" }, 404);
  if (
    request.method !== "POST" ||
    h.get("host") !== host ||
    h.get("origin") !== origin ||
    (h.has("x-forwarded-host") && h.get("x-forwarded-host") !== host) ||
    (h.has("x-forwarded-for") &&
      !["127.0.0.1", "::ffff:127.0.0.1"].includes(h.get("x-forwarded-for")!)) ||
    (h.has("sec-fetch-site") && h.get("sec-fetch-site") !== "same-origin") ||
    h.get("content-type")?.split(";")[0]?.trim() !== "application/json"
  )
    return respond({ error: "forbidden" }, 403);
  let command: unknown;
  try {
    command = await readCommand(request);
  } catch (e) {
    return respond({ error: "invalid" }, e instanceof RangeError ? 413 : 400);
  }
  if (!isRecord(command) || typeof command.action !== "string")
    return respond({ error: "invalid" }, 400);
  try {
    // Worker privileges come only from the server-validated teacher cookie. The
    // request body always stays inside the unprivileged command object.
    const teacher = ["queue", "reveal", "decide"].includes(command.action);
    if (
      teacher &&
      !(await writingTeacher(request, staffConfigFromEnvironment(env)))
    )
      return respond({ error: "teacher_required" }, 403);
    const reply = await send({ language, teacher, command });
    return respond(reply.body, reply.status);
  } catch {
    return respond({ error: "unavailable" }, 503);
  }
}
