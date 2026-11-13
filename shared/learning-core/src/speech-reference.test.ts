import { expect, test } from "bun:test";
import { playLocalSpeechReference } from "./speech";

function speechFixture() {
  const calls: { text: string; lang: string; voice: unknown }[] = [];
  let voices: { lang: string; localService: boolean; name: string }[] = [];
  let cancellations = 0;
  let lastUtterance: FakeUtterance | null = null;
  const utterances: FakeUtterance[] = [];
  const voiceListeners = new Set<() => void>();
  class FakeUtterance {
    readonly text: string;
    lang = "";
    voice: unknown = null;
    rate = 1;
    onerror: ((event: { error: string }) => void) | null = null;
    onend: (() => void) | null = null;
    constructor(text: string) {
      this.text = text;
      lastUtterance = this;
      utterances.push(this);
    }
  }
  const env = {
    speechSynthesis: {
      getVoices: () => voices,
      addEventListener: (_event: string, listener: () => void) =>
        voiceListeners.add(listener),
      removeEventListener: (_event: string, listener: () => void) =>
        voiceListeners.delete(listener),
      cancel: () => cancellations++,
      speak: (utterance: FakeUtterance) =>
        calls.push({
          text: utterance.text,
          lang: utterance.lang,
          voice: utterance.voice,
        }),
    },
    SpeechSynthesisUtterance: FakeUtterance,
  } as unknown as Window;
  return {
    env,
    calls,
    setVoices: (next: typeof voices) => (voices = next),
    emitVoicesChanged: () => voiceListeners.forEach((listener) => listener()),
    listenerCount: () => voiceListeners.size,
    cancellations: () => cancellations,
    lastRate: () => (lastUtterance as FakeUtterance | null)?.rate,
    error: (error: string) =>
      (lastUtterance as FakeUtterance | null)?.onerror?.({ error }),
    end: () => (lastUtterance as FakeUtterance | null)?.onend?.(),
    endAt: (index: number) => utterances[index]?.onend?.(),
    errorAt: (index: number, error: string) =>
      utterances[index]?.onerror?.({ error }),
  };
}

test("long authored passages require a bounded explicit text limit, while the default stays 500", () => {
  const fake = speechFixture();
  fake.setVoices([{ lang: "de-DE", localService: true, name: "local" }]);
  const long = "a".repeat(10000);
  expect(playLocalSpeechReference(long, "de-DE", () => {}, fake.env)).toBe(
    false,
  );
  expect(
    playLocalSpeechReference(long, "de-DE", () => {}, fake.env, {
      maxTextLength: 10000,
    }),
  ).toBe(true);
  expect(fake.calls.at(-1)?.text).toBe(long);
  for (const limit of [0, 10001, Number.NaN, 1.5])
    expect(
      playLocalSpeechReference("A", "de-DE", () => {}, fake.env, {
        maxTextLength: limit,
      }),
    ).toBe(false);
  expect(
    playLocalSpeechReference("AA", "de-DE", () => {}, fake.env, {
      maxTextLength: 1,
    }),
  ).toBe(false);
  expect(
    playLocalSpeechReference("A", "de-DE", () => {}, fake.env, {
      maxTextLength: 1,
    }),
  ).toBe(true);
});

test("only the current non-aborted utterance can notify completion, once", () => {
  const fake = speechFixture();
  fake.setVoices([{ lang: "de-DE", localService: true, name: "local" }]);
  let oldEnds = 0,
    newEnds = 0;
  const old = new AbortController();
  playLocalSpeechReference("Old", "de-DE", () => {}, fake.env, {
    signal: old.signal,
    onEnd: () => oldEnds++,
  });
  playLocalSpeechReference("New", "de-DE", () => {}, fake.env, {
    onEnd: () => newEnds++,
  });
  fake.endAt(0);
  expect(oldEnds).toBe(0);
  old.abort();
  expect(fake.cancellations()).toBe(2);
  fake.end();
  fake.end();
  expect(newEnds).toBe(1);
  const aborted = new AbortController();
  playLocalSpeechReference("Canceled", "de-DE", () => {}, fake.env, {
    signal: aborted.signal,
    onEnd: () => newEnds++,
  });
  aborted.abort();
  fake.end();
  expect(newEnds).toBe(1);
});

test("local reference can be played slowly without selecting a network voice", () => {
  const fake = speechFixture();
  fake.setVoices([
    { lang: "en-US", localService: false, name: "network" },
    { lang: "en-US", localService: true, name: "local" },
  ]);
  expect(
    playLocalSpeechReference("A short phrase", "en-US", () => {}, fake.env, {
      rate: 0.75,
    }),
  ).toBe(true);
  expect(fake.lastRate()).toBe(0.75);
  expect(fake.calls[0]?.voice).toMatchObject({ localService: true });
  expect(
    playLocalSpeechReference("A short phrase", "en-US", () => {}, fake.env, {
      rate: Number.NaN,
    }),
  ).toBe(false);
});

test("one click waits for local voices announced after initial enumeration", () => {
  const fake = speechFixture();
  const local = { lang: "de-DE", localService: true, name: "local" };
  let errors = 0;
  expect(
    playLocalSpeechReference("Das ist gut", "de-DE", () => errors++, fake.env),
  ).toBe(true);
  expect(fake.calls).toEqual([]);
  fake.setVoices([local]);
  fake.emitVoicesChanged();
  fake.emitVoicesChanged();
  expect(fake.calls).toEqual([
    { text: "Das ist gut", lang: "de-DE", voice: local },
  ]);
  expect(fake.cancellations()).toBe(1);
  expect(fake.listenerCount()).toBe(0);
  expect(errors).toBe(0);
});

test("aborting an already playing reference stops it without reporting a failure", () => {
  const fake = speechFixture();
  const controller = new AbortController();
  fake.setVoices([{ lang: "en-US", localService: true, name: "local" }]);
  let errors = 0;
  expect(
    playLocalSpeechReference("Old target", "en-US", () => errors++, fake.env, {
      signal: controller.signal,
    }),
  ).toBe(true);
  expect(fake.cancellations()).toBe(1);
  controller.abort();
  expect(fake.cancellations()).toBe(2);
  fake.error("interrupted");
  expect(errors).toBe(0);
});

test("an old reference cannot cancel a newer one or audio after it ended", () => {
  const fake = speechFixture();
  const old = new AbortController();
  const current = new AbortController();
  fake.setVoices([{ lang: "en-US", localService: true, name: "local" }]);
  expect(
    playLocalSpeechReference("Old", "en-US", () => {}, fake.env, {
      signal: old.signal,
    }),
  ).toBe(true);
  expect(
    playLocalSpeechReference("New", "en-US", () => {}, fake.env, {
      signal: current.signal,
    }),
  ).toBe(true);
  expect(fake.cancellations()).toBe(2);
  old.abort();
  expect(fake.cancellations()).toBe(2);
  fake.end();
  current.abort();
  expect(fake.cancellations()).toBe(2);
});

test("an older utterance's late error cannot take ownership from a newer one", () => {
  const fake = speechFixture();
  const old = new AbortController();
  const current = new AbortController();
  fake.setVoices([{ lang: "en-US", localService: true, name: "local" }]);
  playLocalSpeechReference("Old", "en-US", () => {}, fake.env, {
    signal: old.signal,
  });
  playLocalSpeechReference("New", "en-US", () => {}, fake.env, {
    signal: current.signal,
  });
  fake.errorAt(0, "interrupted");
  old.abort();
  expect(fake.cancellations()).toBe(2);
  current.abort();
  expect(fake.cancellations()).toBe(3);
});

test("a reference found after delayed voice discovery also stops on abort", () => {
  const fake = speechFixture();
  const controller = new AbortController();
  expect(
    playLocalSpeechReference("Waited target", "en-US", () => {}, fake.env, {
      signal: controller.signal,
    }),
  ).toBe(true);
  fake.setVoices([{ lang: "en-US", localService: true, name: "local" }]);
  fake.emitVoicesChanged();
  expect(fake.cancellations()).toBe(1);
  controller.abort();
  expect(fake.cancellations()).toBe(2);
});

test("a partial voice list waits for the requested local voice", () => {
  const fake = speechFixture();
  const local = { lang: "en-US", localService: true, name: "late local" };
  fake.setVoices([
    { lang: "en-GB", localService: true, name: "other local" },
    { lang: "en-US", localService: false, name: "remote" },
  ]);
  let errors = 0;
  expect(
    playLocalSpeechReference("Hello", "en-US", () => errors++, fake.env),
  ).toBe(true);
  expect(fake.calls).toEqual([]);
  fake.setVoices([local]);
  fake.emitVoicesChanged();
  expect(fake.calls).toEqual([{ text: "Hello", lang: "en-US", voice: local }]);
  expect(fake.listenerCount()).toBe(0);
  expect(errors).toBe(0);
});

test("an aborted voice lookup cannot play after a newer user action", () => {
  const fake = speechFixture();
  const controller = new AbortController();
  let errors = 0;
  expect(
    playLocalSpeechReference("Hello", "en-US", () => errors++, fake.env, {
      signal: controller.signal,
    }),
  ).toBe(true);
  controller.abort();
  fake.setVoices([{ lang: "en-US", localService: true, name: "local" }]);
  fake.emitVoicesChanged();
  expect(fake.calls).toEqual([]);
  expect(fake.cancellations()).toBe(0);
  expect(fake.listenerCount()).toBe(0);
  expect(errors).toBe(0);
});

test("voice lookup reports a timeout when no matching local voice appears", async () => {
  const fake = speechFixture();
  let errors = 0;
  expect(
    playLocalSpeechReference("Hello", "en-US", () => errors++, fake.env, {
      waitForVoicesMs: 10,
    }),
  ).toBe(true);
  fake.setVoices([{ lang: "en-US", localService: false, name: "remote" }]);
  fake.emitVoicesChanged();
  await Bun.sleep(30);
  expect(fake.calls).toEqual([]);
  expect(fake.cancellations()).toBe(0);
  expect(fake.listenerCount()).toBe(0);
  expect(errors).toBe(1);
});

test("a matching local voice reads the exact target without using remote voices", () => {
  const fake = speechFixture();
  const remote = { lang: "en-US", localService: false, name: "cloud" };
  const british = { lang: "en-GB", localService: true, name: "British" };
  const local = { lang: "en-US", localService: true, name: "American" };
  fake.setVoices([remote, british, local]);
  expect(
    playLocalSpeechReference(
      "They heard a funny noise",
      "en-US",
      () => {},
      fake.env,
    ),
  ).toBe(true);
  expect(fake.calls).toEqual([
    { text: "They heard a funny noise", lang: "en-US", voice: local },
  ]);
  expect(fake.cancellations()).toBe(1);
});

test("unavailable or wrong-locale voices time out without playing or cancelling audio", async () => {
  const fake = speechFixture();
  let errors = 0;
  fake.setVoices([
    { lang: "de-DE", localService: false, name: "remote" },
    { lang: "en-US", localService: true, name: "wrong language" },
  ]);
  expect(
    playLocalSpeechReference("Das ist gut", "de-DE", () => errors++, fake.env, {
      waitForVoicesMs: 10,
    }),
  ).toBe(true);
  expect(playLocalSpeechReference(" ", "en-US", () => {}, fake.env)).toBe(
    false,
  );
  await Bun.sleep(30);
  expect(fake.calls).toEqual([]);
  expect(fake.cancellations()).toBe(0);
  expect(fake.listenerCount()).toBe(0);
  expect(errors).toBe(1);
});

test("the selected British variant is not replaced by another English voice", () => {
  const fake = speechFixture();
  const american = { lang: "en-US", localService: true, name: "American" };
  const british = { lang: "en-GB", localService: true, name: "British" };
  fake.setVoices([american, british]);
  expect(playLocalSpeechReference("Hello", "en-GB", () => {}, fake.env)).toBe(
    true,
  );
  expect(fake.calls[0]?.voice).toBe(british);
});

test("playback failures are reported, but cancellation does not report an error", () => {
  const fake = speechFixture();
  fake.setVoices([{ lang: "de-DE", localService: true, name: "local" }]);
  let errors = 0;
  expect(
    playLocalSpeechReference("Das ist gut", "de-DE", () => errors++, fake.env),
  ).toBe(true);
  fake.error("interrupted");
  expect(
    playLocalSpeechReference("Das ist gut", "de-DE", () => errors++, fake.env),
  ).toBe(true);
  fake.error("canceled");
  expect(errors).toBe(0);
  expect(
    playLocalSpeechReference("Das ist gut", "de-DE", () => errors++, fake.env),
  ).toBe(true);
  fake.error("synthesis-failed");
  expect(errors).toBe(1);
});
