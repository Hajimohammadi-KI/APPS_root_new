import { expect, test } from "bun:test";
import {
  CoachRecorder,
  type CaptureState,
} from "../shared/language-home/coach-recorder";

function fixture() {
  const states: CaptureState[] = [],
    revoked: string[] = [];
  let time = 0,
    closed = 0,
    deny = false,
    fail = false,
    blank = false;
  const media = {
    state: "inactive",
    mimeType: "audio/webm",
    ondataavailable: null as null | ((event: { data: Blob }) => void),
    onstop: null as null | (() => void),
    onerror: null as null | (() => void),
    start() {
      if (fail) throw Error("not available");
      this.state = "recording";
    },
    stop() {
      this.state = "inactive";
      const data = this.ondataavailable,
        end = this.onstop;
      queueMicrotask(() => {
        data?.({ data: new Blob(blank ? [] : ["test audio"]) });
        end?.();
      });
    },
  };
  const flow = new CoachRecorder((state) => states.push(state), {
    async request() {
      if (deny) throw Error("denied");
      return {
        getTracks: () => [{ stop: () => closed++ }],
      } as unknown as MediaStream;
    },
    open: () => media as unknown as MediaRecorder,
    timestamp: () => time,
    url: () => "blob:local",
    release: (url) => revoked.push(url),
  });
  return {
    flow,
    media,
    revoked,
    state: () => states.at(-1),
    closed: () => closed,
    at: (n: number) => {
      time = n;
    },
    deny: () => {
      deny = true;
    },
    fail: () => {
      fail = true;
    },
    blank: () => {
      blank = true;
    },
  };
}
test("W27 voice records actual capture time only, excluding permission, replay and confirmation", async () => {
  const f = fixture();
  const start = f.flow.start();
  expect(f.state()?.status).toBe("requesting");
  f.at(8500);
  await start;
  expect(f.state()?.status).toBe("recording");
  expect(f.flow.submit()).toBeNull();
  f.at(11234);
  f.flow.stop();
  expect(f.closed()).toBe(1);
  expect(f.flow.submit()).toBeNull();
  f.at(19000);
  await Promise.resolve();
  expect(f.state()).toEqual({
    status: "ready",
    url: "blob:local",
    durationMs: 2734,
  });
  expect(f.revoked).toEqual([]);
  expect(f.flow.submit()).toBe(2734);
  expect(f.flow.submit()).toBeNull();
  expect(f.revoked).toEqual(["blob:local"]);
});
test("W27/W28 cancelling during permission or encoding invalidates late callbacks and releases the mic", async () => {
  const a = fixture(),
    b = fixture();
  const pending = a.flow.start();
  a.flow.discard();
  await pending;
  expect(a.closed()).toBe(1);
  expect(a.state()?.status).toBe("idle");
  await b.flow.start();
  b.at(500);
  b.flow.stop();
  b.flow.discard();
  await Promise.resolve();
  expect(b.closed()).toBe(1);
  expect(b.state()?.status).toBe("idle");
  expect(b.flow.submit()).toBeNull();
});
test("W28 microphone, encoder, empty recording and clock failures never count as a spoken sample", async () => {
  for (const issue of [
    "deny",
    "fail",
    "blank",
    "interrupted",
    "clock",
  ] as const) {
    const f = fixture();
    if (issue === "deny" || issue === "fail" || issue === "blank") f[issue]();
    await f.flow.start();
    f.at(issue === "clock" ? 0 : 500);
    if (issue === "interrupted") f.media.onerror?.();
    f.flow.stop();
    await Promise.resolve();
    expect(f.state()?.status).toBe("error");
    expect(f.closed()).toBe(issue === "deny" ? 0 : 1);
    expect(f.flow.submit()).toBeNull();
  }
});
test("W28 deleting a take or leaving the page clears playback without submitting", async () => {
  const f = fixture();
  await f.flow.start();
  f.at(250);
  f.flow.stop();
  await Promise.resolve();
  f.flow.discard();
  expect(f.flow.submit()).toBeNull();
  expect(f.revoked).toEqual(["blob:local"]);
  await f.flow.start();
  f.flow.dispose();
  await Promise.resolve();
  expect(f.closed()).toBe(2);
  expect(f.flow.submit()).toBeNull();
});

test("W28 backgrounding during permission never starts a hidden microphone", async () => {
  const f = fixture();
  const pending = f.flow.start();
  f.flow.hide();
  await pending;
  expect(f.state()?.status).toBe("idle");
  expect(f.closed()).toBe(1);
  expect(f.media.state).toBe("inactive");
  await f.flow.start();
  f.at(650);
  f.flow.hide();
  await Promise.resolve();
  expect(f.closed()).toBe(2);
  expect(f.state()?.status).toBe("ready");
  f.flow.discard();
});
