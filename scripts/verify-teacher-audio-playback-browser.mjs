import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { resolve } from "node:path";

const require = createRequire(
  resolve(
    import.meta.dirname,
    "../Apps/English/English-Automaticity/package.json",
  ),
);
const { chromium, expect } = require("@playwright/test");
const [base, language] = process.argv.slice(2);
assert.ok(base && ["en", "de"].includes(language));
const browser = await chromium.launch({ channel: "msedge", headless: true });
const context = await browser.newContext({ serviceWorkers: "block" });
const page = await context.newPage();
page.setDefaultTimeout(5000);
const errors = [];
page.on("pageerror", (error) => errors.push(error.message));
await page.addInitScript(() => {
  window.__teacherPlayCalls = 0;
  window.__teacherPauseCalls = 0;
  window.__teacherMicrophoneRequests = 0;
  window.__teacherPlaybackFails = true;
  window.__teacherPlaybackPending = false;
  window.__revokedTeacherUrls = [];
  const revokeUrl = URL.revokeObjectURL.bind(URL);
  URL.revokeObjectURL = (url) => {
    window.__revokedTeacherUrls.push(url);
    revokeUrl(url);
  };
  Object.defineProperty(navigator, "mediaDevices", {
    configurable: true,
    value: {
      getUserMedia: () => {
        window.__teacherMicrophoneRequests++;
        return new Promise(() => {});
      },
    },
  });
  window.Audio = class extends EventTarget {
    constructor(url) {
      super();
      this.src = url;
      window.__teacherAudio = this;
    }
    play() {
      window.__teacherPlayCalls++;
      if (window.__teacherPlaybackPending)
        return new Promise((resolve) => {
          window.__finishTeacherPlayback = resolve;
        });
      return window.__teacherPlaybackFails
        ? Promise.reject(new Error("Simulated unsupported audio"))
        : Promise.resolve();
    }
    pause() {
      window.__teacherPauseCalls++;
    }
  };
});
try {
  await page.goto(`${base.replace(/\/$/u, "")}/studio`, {
    waitUntil: "networkidle",
  });
  await context.setOffline(true);
  await page.locator(".studio-rehearsal details > summary").click();
  // The warm-up has its own sample. Exercise the teacher recording for
  // the current question, including when the guidance language is Persian.
  const prompt = page.locator(".coach-card").getByRole("button", {
    name:
      language === "en"
        ? /^(?:Hear prompt|متن سؤال را به انگلیسی بشنو)$/
        : /^(?:Aufgabe anhören|متن سؤال را به آلمانی بشنو)$/,
  });
  const topic = await page
    .locator("[data-studio-topic]")
    .getAttribute("data-studio-topic");
  assert.ok(topic && topic.startsWith(language + "-"));
  await prompt.click();
  const missing = page.getByText(
    language === "en"
      ? /No human recording is attached yet/u
      : /noch keine Aufnahme zum Anhören verfügbar/u,
  );
  await expect(missing).toBeVisible();
  await page.evaluate(
    async ({ language, topic }) => {
      const dbName =
        language === "en"
          ? "english-automaticity-teacher-content"
          : "deutsch-automaticity-teacher-content";
      const request = indexedDB.open(dbName, 1);
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains("content"))
          request.result.createObjectStore("content", { keyPath: "id" });
        if (!request.result.objectStoreNames.contains("audio"))
          request.result.createObjectStore("audio");
      };
      const db = await new Promise((resolve, reject) => {
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      });
      try {
        const tx = db.transaction(["content", "audio"], "readwrite");
        tx.objectStore("content").put({
          id: "playback-fixture",
          kind: "conversation",
          level: "A1",
          title: "Fixture",
          body: "Fixture",
          contextKey: `conversation.${topic}`,
          status: "published",
          updatedAt: "2026-11-12T00:00:00.000Z",
        });
        tx.objectStore("audio").put(
          new Blob(["offline test audio"], { type: "audio/mpeg" }),
          "playback-fixture",
        );
        await new Promise((resolve, reject) => {
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        });
      } finally {
        db.close();
      }
    },
    { language, topic },
  );
  await prompt.click();
  await expect
    .poll(() => page.evaluate(() => window.__teacherPlayCalls))
    .toBe(1);
  const failure = page.getByText(
    language === "en"
      ? /recording could not be played on this device/u
      : /Aufnahme konnte auf diesem Gerät nicht abgespielt werden/u,
  );
  await expect(failure).toBeVisible();
  await expect(missing).toHaveCount(0);
  await page.evaluate(() => {
    window.__teacherPlaybackFails = false;
  });
  await prompt.click();
  await expect
    .poll(() => page.evaluate(() => window.__teacherPlayCalls))
    .toBe(2);
  await expect(failure).toHaveCount(0);
  await page.evaluate(() => {
    window.__previousTeacherAudio = window.__teacherAudio;
  });
  await prompt.click();
  await expect
    .poll(() => page.evaluate(() => window.__teacherPlayCalls))
    .toBe(3);
  await page.evaluate(() =>
    window.__previousTeacherAudio.dispatchEvent(new Event("error")),
  );
  await expect(failure).toHaveCount(0);
  await page.evaluate(() =>
    window.__teacherAudio.dispatchEvent(new Event("error")),
  );
  await expect(failure).toBeVisible();
  await page.evaluate(() => {
    window.__teacherPlaybackPending = true;
  });
  await prompt.click();
  await expect
    .poll(() => page.evaluate(() => window.__teacherPlayCalls))
    .toBe(4);
  await expect(failure).toHaveCount(0);
  const pausesBeforeRecording = await page.evaluate(
    () => window.__teacherPauseCalls,
  );
  await page
    .locator("#studio-recording")
    .getByRole("button", {
      name: language === "en" ? "Record" : /^(?:Aufnehmen|شروع ضبط)$/,
      exact: true,
    })
    .click();
  await expect
    .poll(() => page.evaluate(() => window.__teacherMicrophoneRequests))
    .toBe(1);
  await expect
    .poll(() => page.evaluate(() => window.__teacherPauseCalls))
    .toBeGreaterThan(pausesBeforeRecording);
  assert.equal(
    await page.evaluate(() =>
      window.__revokedTeacherUrls.includes(window.__teacherAudio.src),
    ),
    true,
  );
  await expect(prompt).toBeDisabled();
  await page.evaluate(() => {
    window.__finishTeacherPlayback();
    window.__teacherAudio.dispatchEvent(new Event("error"));
  });
  await expect(failure).toHaveCount(0);
  assert.deepEqual(errors, []);
  console.log(
    `${language}: offline teacher-audio failure and retry reported correctly`,
  );
} finally {
  await context.close();
  await browser.close();
}
