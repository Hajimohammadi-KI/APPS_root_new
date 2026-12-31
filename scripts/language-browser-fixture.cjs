// Preloaded only in a temporary standalone server by verify-language-end-to-end.mjs.
// Simulate private staff storage. Keep real session verification and cookies.
const { createRequire } = require("node:module");
const { resolve } = require("node:path");
const { HOSTNAME, VERCEL, BLOB_READ_WRITE_TOKEN, LANGUAGE_TEST_ROOT } =
  process.env;
if (
  HOSTNAME !== "127.0.0.1" ||
  VERCEL ||
  !LANGUAGE_TEST_ROOT ||
  BLOB_READ_WRITE_TOKEN !== "vercel_blob_rw_localteststore_offlinefixture"
) {
  throw new Error(
    "The browser fixture requires an isolated local test server.",
  );
}
const original = globalThis.fetch;
const fixtureHost = "localteststore.private.blob.vercel-storage.com";
const pathname = "language-staff/accounts-v1.json";
const writes =
  process.env.VERCEL_BLOB_API_URL === "https://staff-fixture.invalid";
// One private document per temporary server. Nothing is written to disk.
let data;
let revision = 0;
const etag = () => '"rev-' + revision + '"';
const read = () =>
  data
    ? {
        statusCode: 200,
        data,
        responseOptions: {
          headers: { etag: etag(), "content-type": "application/json" },
        },
      }
    : { statusCode: 404, data: "" };
function write({ body, headers }) {
  const h = new Headers(headers);
  if (
    !writes ||
    (data ? h.get("x-if-match") !== etag() : h.get("x-allow-overwrite") !== "0")
  )
    return {
      statusCode: 412,
      data: { error: { code: "precondition_failed" } },
    };
  const text = Buffer.from(body).toString();
  if (!Array.isArray(JSON.parse(text).accounts))
    throw Error("Invalid test document");
  data = text;
  revision++;
  const url = "https://" + fixtureHost + "/" + pathname;
  return {
    statusCode: 200,
    data: {
      url,
      pathname,
      downloadUrl: url,
      etag: etag(),
      contentType: "application/json",
    },
  };
}
globalThis.fetch = (input, options) => {
  const url = new URL(input?.url ?? input);
  const method = options?.method ?? input?.method ?? "GET";
  if (
    url.hostname === fixtureHost &&
    url.pathname === "/" + pathname &&
    method === "GET"
  ) {
    const result = read();
    return Promise.resolve(
      new Response(result.data, {
        status: result.statusCode,
        ...result.responseOptions,
      }),
    );
  }
  if (
    writes &&
    method === "PUT" &&
    url.origin === "https://staff-fixture.invalid" &&
    url.searchParams.get("pathname") === pathname
  ) {
    const result = write(options);
    return Promise.resolve(
      Response.json(result.data, { status: result.statusCode }),
    );
  }
  if (!["127.0.0.1", "localhost", "[::1]"].includes(url.hostname))
    throw new Error(
      "External requests are disabled in the local browser fixture.",
    );
  return original(input, options);
};

// The server SDK may use its own Undici client instead of global fetch.
const app = createRequire(
  resolve(LANGUAGE_TEST_ROOT, "packages/learning-core/package.json"),
);
const { MockAgent, setGlobalDispatcher } = createRequire(
  app.resolve("@vercel/blob"),
)("undici");
const mock = new MockAgent();
mock.disableNetConnect();
mock.enableNetConnect(/^(localhost|127\.0\.0\.1)(:|$)/);
mock
  .get("https://" + fixtureHost)
  .intercept({
    method: "GET",
    path: /^\/language-staff\/accounts-v1\.json(?:\?|$)/,
  })
  .reply(read)
  .persist();
if (writes) {
  mock
    .get("https://staff-fixture.invalid")
    .intercept({
      method: "PUT",
      path: "/?pathname=" + encodeURIComponent(pathname),
    })
    .reply(write)
    .persist();
}
setGlobalDispatcher(mock);
