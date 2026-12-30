import {test, expect} from "bun:test";
import {verifyProofTarget} from "./verify-live-release-proof.mjs";

const params = {
  origin:"https://example.invalid",language:"en",release:"2026.12.30.22",
  expected:{"web-release.json":Buffer.from('{"language":"en","release":"2026.12.30.22"}'),"improvements.html":Buffer.from("<p>151 verified</p>")},
};
function fake(overrides = {}) {
  return async (url, options) => {
    expect(url.searchParams.has("qa-proof")).toBe(true);
    expect(options.cache).toBe("no-store");
    expect(options.redirect).toBe("error");
    const f=url.pathname.slice(1);
    return new Response(overrides[f] ?? params.expected[f], {status:200});
  };
}
test("exact final proof and marker are required", async()=>{
  expect((await verifyProofTarget({...params,fetcher:fake()})).release).toBe(params.release);
});
test("same release with obsolete proof cannot pass", async()=>{
  await expect(verifyProofTarget({...params,fetcher:fake({"improvements.html":"<p>145 verified</p>"})})).rejects.toThrow("stale improvements.html");
});
test("stale marker cannot pass even with latest proof", async()=>{
  await expect(verifyProofTarget({...params,fetcher:fake({"web-release.json":'{"language":"en","release":"2026.12.30.21"}'})})).rejects.toThrow("release drift");
});
test("wrong language rejected", async()=>{
  await expect(verifyProofTarget({...params,fetcher:fake({"web-release.json":'{"language":"de","release":"2026.12.30.22"}'})})).rejects.toThrow();
});
