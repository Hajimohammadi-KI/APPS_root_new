import { test, expect } from "bun:test";
import { randomBytes } from "node:crypto";
import { startWorker } from "./worker";
import { writingPilotResponse } from "../../shared/learning-core/src/writing-pilot-server";
import {
  staffSessionResponse,
  staffConfigFromEnvironment,
} from "../../shared/learning-core/src/staff-access-server";

// Exercise the actual named pipe across both apps with a synthetic inference job.
// No disk credential, browser profile or network service is involved.
test("private local worker keeps the original and separates the two app queues", async () => {
  const password = randomBytes(24).toString("base64url");
  const key = randomBytes(32).toString("hex");
  const env = {
    HOSTNAME: "127.0.0.1",
    PORT: "3202",
    LANGUAGE_WRITING_KEY: key,
    LANGUAGE_WRITING_TEACHER: password,
  };
  const stop = await startWorker(key, (job) =>
    job.finish(
      { action: "keep", replacement: "" },
      { action: "keep", replacement: "" },
      null,
    ),
  );
  const make = (body: unknown, port = "3202", cookie = "") => {
    const host = "127.0.0.1:" + port;
    return new Request("http://" + host + "/api/writing-pilot", {
      method: "POST",
      headers: {
        host,
        origin: "http://" + host,
        cookie,
        "content-type": "application/json",
      },
      body: JSON.stringify(body),
    });
  };
  try {
    const text =
      "No changes should be required, even if the review takes time.";
    const token = randomBytes(32).toString("hex");
    const sent = await writingPilotResponse(
      make({ action: "request", level: "C2", text, token, consent: true }),
      "en",
      env,
    );
    expect(sent.status).toBe(202);
    const auth = await staffSessionResponse(
      make({ role: "teacher", password }),
      staffConfigFromEnvironment(env),
    );
    const cookie = auth.headers.get("set-cookie")!.split(";")[0]!;
    const rows = await writingPilotResponse(
      make({ action: "queue" }, "3202", cookie),
      "en",
      env,
    );
    expect(await rows.text()).toContain(text);
    const other = await writingPilotResponse(
      make({ action: "queue" }, "3210", cookie),
      "de",
      { ...env, PORT: "3210" },
    );
    expect(await other.json()).toEqual({ rows: [], processing: 0 });
    const withdraw = await writingPilotResponse(
      make({ action: "withdraw", token }),
      "en",
      env,
    );
    expect(withdraw.status).toBe(200);
    expect(
      (await writingPilotResponse(make({ action: "status", token }), "en", env))
        .status,
    ).toBe(404);
  } finally {
    stop();
  }
});
