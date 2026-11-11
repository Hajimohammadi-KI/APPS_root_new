import { expect, test } from "bun:test";
import { playLocalSpeechReference } from "./speech";

function speechFixture() {
  const calls: { text: string; lang: string; voice: unknown }[] = [];
  let voices: { lang: string; localService: boolean; name: string }[] = [];
  let cancellations = 0;
  let lastUtterance: FakeUtterance | null = null;
  class FakeUtterance {
    readonly text: string;
    lang = "";
    voice: unknown = null;
    onerror: ((event: { error: string }) => void) | null = null;
    constructor(text: string) {
      this.text = text;
      lastUtterance = this;
    }
  }
  const env = {
    speechSynthesis: {
      getVoices: () => voices,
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
    cancellations: () => cancellations,
    error: (error: string) =>
      (lastUtterance as FakeUtterance | null)?.onerror?.({ error }),
  };
}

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

test("unavailable or wrong-locale voices never trigger playback or cancel other audio", () => {
  const fake = speechFixture();
  fake.setVoices([
    { lang: "de-DE", localService: false, name: "remote" },
    { lang: "en-US", localService: true, name: "wrong language" },
  ]);
  expect(
    playLocalSpeechReference("Das ist gut", "de-DE", () => {}, fake.env),
  ).toBe(false);
  expect(playLocalSpeechReference(" ", "en-US", () => {}, fake.env)).toBe(
    false,
  );
  expect(fake.calls).toEqual([]);
  expect(fake.cancellations()).toBe(0);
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
  fake.error("canceled");
  expect(errors).toBe(0);
  fake.error("synthesis-failed");
  expect(errors).toBe(1);
});
