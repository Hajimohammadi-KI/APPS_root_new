import { expect, it } from "bun:test";
import { personalTutor } from "./personal-tutor";

const origin = "https://learn.example";
const key = "sk-proj-synthetic-only-not-a-real-credential";
const sample = {
  topic: "Conditionals",
  learnerInput: "If it rains, I will stay home.",
  learnerIntentFa: "اگر باران ببارد خانه می‌مانم.",
  language: "فارسی",
  content: "Use a conditional",
  purpose: "grammar-evaluation",
  consent: true,
  personalRequest: true,
};
function req(
  method: string,
  body?: unknown,
  cookie = "",
  proof = "",
  site = origin,
) {
  return new Request(origin + "/api/ai", {
    method,
    headers: {
      "content-type": "application/json",
      origin: site,
      cookie,
      "x-learner-session": proof,
    },
    ...(body ? { body: JSON.stringify(body) } : {}),
  });
}
for (const lang of ["en", "de"] as const) {
  it(
    lang +
      " needs the matching tab and sealed cookie, never a site or a different learner key",
    async () => {
      let calls = 0;
      let auth = "",
        endpoint = "",
        json = "";
      const transport = (async (url, init) => {
        calls++;
        auth = new Headers(init?.headers).get("authorization") || "";
        endpoint = String(url);
        json = String(init?.body);
        return Response.json(
          { error: { message: "Private " + key } },
          { status: 401 },
        );
      }) as typeof fetch;
      const call = (r: Request) => personalTutor(r, lang, transport);
      expect((await (await call(req("GET"))).json()).connected).toBe(false);
      expect(
        (
          await call(
            req("PUT", { apiKey: key }, "", "", "https://elsewhere.test"),
          )
        ).ok,
      ).toBe(false);
      expect((await call(req("PUT", { apiKey: "bad" }))).ok).toBe(false);
      const saved = await call(req("PUT", { apiKey: key }));
      const cookie = saved.headers.get("set-cookie") || "";
      expect(cookie).toContain("HttpOnly");
      expect(cookie).toContain("SameSite=Strict");
      expect(cookie).toContain("Secure");
      expect(cookie).not.toContain(key);
      const session = await saved.json();
      expect(JSON.stringify(session)).not.toContain(key);
      const proof = String(session.proof);
      expect(proof).toHaveLength(64);
      const creds = cookie.split(";")[0]!;
      expect(
        (await (await call(req("GET", undefined, creds, proof))).json())
          .connected,
      ).toBe(true);
      for (const r of [
        req("POST", sample),
        req("POST", sample, creds, "1".repeat(64)),
        req("POST", sample, creds + "xx", proof),
        req("POST", { ...sample, consent: false }, creds, proof),
        req("POST", { ...sample, personalRequest: false }, creds, proof),
        req("POST", sample, creds, proof, "https://elsewhere.test"),
        req("POST", { ...sample, learnerIntentFa: "" }, creds, proof),
      ])
        expect((await call(r)).ok).toBe(false);
      expect(calls).toBe(0);
      const res = await call(req("POST", sample, creds, proof));
      expect(res.ok).toBe(false);
      expect(calls).toBe(1);
      expect(endpoint).toBe("https://api.openai.com/v1/chat/completions");
      expect(auth).toBe("Bearer " + key);
      expect(json).not.toContain(key);
      expect(JSON.parse(json).max_completion_tokens).toBeLessThanOrEqual(2000);
      expect(await res.text()).not.toContain(key);
      const del = await call(req("DELETE", undefined, creds, proof));
      expect(del.headers.get("set-cookie")).toContain("Max-Age=0");
      expect(calls).toBe(1);
    },
  );
}

it("uses the browser host when Next rewrites its internal URL to localhost, including feedback authorization", async () => {
  const base = "http://127.0.0.1:3202";
  const internal = "http://localhost:3202/api/ai";
  const headers = {
    host: "127.0.0.1:3202",
    origin: base,
    "content-type": "application/json",
  };
  const saved = await personalTutor(
    new Request(internal, {
      method: "PUT",
      headers,
      body: JSON.stringify({ apiKey: key }),
    }),
    "en",
  );
  expect(saved.status).toBe(200);
  const { proof } = await saved.json();
  let cookie = saved.headers.get("set-cookie")!.split(";")[0]!;
  let calls = 0;
  const unavailable = (async () => {
    calls++;
    return Response.json({}, { status: 429 });
  }) as typeof fetch;
  for (let i = 0; i < 4; i++) {
    const response = await personalTutor(
      new Request(internal, {
        method: "POST",
        headers: { ...headers, cookie, "x-learner-session": proof },
        body: JSON.stringify(sample),
      }),
      "en",
      unavailable,
    );
    expect(response.status).toBe(429);
    cookie = response.headers.get("set-cookie")?.split(";")[0] ?? cookie;
  }
  expect(calls).toBe(3);
});
