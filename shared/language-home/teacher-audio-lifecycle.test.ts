import { describe, expect, test } from "bun:test";
import {
  createTeacherRecorder,
  loadTeacherAudio,
  type AudioLoadState,
  type RecordingState,
} from "./teacher-audio-lifecycle";

function deferred<T>() {
  let resolve!: (value: T) => void, reject!: (error: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
function media() {
  const counts = [0, 0];
  const stream = {
    getTracks: () =>
      counts.map((_, index) => ({
        stop: () => {
          counts[index]++;
        },
      })),
  } as unknown as MediaStream;
  return { stream, counts };
}
class FakeRecorder {
  state = "inactive";
  mimeType = "audio/mock";
  startCalls = 0;
  stopCalls = 0;
  failStart = false;
  failStop = false;
  ondataavailable: ((event: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  onerror: ((event: { error: Error }) => void) | null = null;
  start() {
    this.startCalls++;
    if (this.failStart) throw new Error("start");
    this.state = "recording";
  }
  stop() {
    this.stopCalls++;
    if (this.failStop) throw new Error("stop");
    this.state = "inactive";
  }
  complete() {
    this.ondataavailable?.({ data: new Blob(["synthetic audio"]) });
    this.state = "inactive";
    this.onstop?.();
  }
  asRecorder() {
    return this as unknown as MediaRecorder;
  }
}
function setup(
  getStream: () => Promise<MediaStream>,
  createRecorder: (stream: MediaStream) => MediaRecorder,
) {
  const states: RecordingState[] = [];
  const blobs: Blob[] = [];
  const controller = createTeacherRecorder({
    getStream,
    createRecorder,
    onState: (state) => states.push(state),
    onRecorded: (blob) => blobs.push(blob),
  });
  return { controller, states, blobs };
}

describe("Lehrkraft-Aufnahme (synthetische Mediengeräte)", () => {
  for (const [name, expected] of [
    ["NotAllowedError", "permission"],
    ["NotFoundError", "unavailable"],
    ["NotSupportedError", "unsupported"],
    ["NotReadableError", "unavailable"],
  ] as const) {
    test(`${name}: sichtbarer Fehler, erneuter Start möglich`, async () => {
      let calls = 0;
      const m = media();
      const recorder = new FakeRecorder();
      const { controller, states, blobs } = setup(
        async () => {
          if (!calls++) throw new DOMException("fake", name);
          return m.stream;
        },
        () => recorder.asRecorder(),
      );
      await controller.start();
      expect(states.at(-1)).toEqual({ phase: "error", error: expected });
      expect(blobs).toHaveLength(0);
      await controller.start();
      expect(states.at(-1)).toEqual({ phase: "recording" });
      controller.stop();
      recorder.complete();
      expect(m.counts).toEqual([1, 1]);
      expect(blobs).toHaveLength(1);
      expect(states.at(-1)).toEqual({ phase: "idle" });
    });
  }
  test("nur eine offene Mikrofonanfrage; spätes Ergebnis nach Navigation sofort freigeben", async () => {
    const pending = deferred<MediaStream>(),
      m = media(),
      recorder = new FakeRecorder();
    let requests = 0,
      constructors = 0;
    const { controller, states, blobs } = setup(
      () => {
        requests++;
        return pending.promise;
      },
      () => {
        constructors++;
        return recorder.asRecorder();
      },
    );
    const first = controller.start();
    await controller.start();
    expect(requests).toBe(1);
    expect(states).toEqual([{ phase: "starting" }]);
    controller.dispose();
    pending.resolve(m.stream);
    await first;
    expect(m.counts).toEqual([1, 1]);
    expect(constructors).toBe(0);
    expect(recorder.startCalls).toBe(0);
    expect(blobs).toHaveLength(0);
    expect(states).toEqual([{ phase: "starting" }]);
    // Eine neue Instanz entspricht dem erneuten Besuch der Lehrkraftseite.
    const fresh = media(),
      newRecorder = new FakeRecorder();
    const next = setup(
      async () => fresh.stream,
      () => newRecorder.asRecorder(),
    );
    await next.controller.start();
    next.controller.stop();
    newRecorder.complete();
    expect(fresh.counts).toEqual([1, 1]);
    expect(next.blobs).toHaveLength(1);
  });
  test("späte Ablehnung nach Navigation bleibt ohne Callback und Statusänderung", async () => {
    const pending = deferred<MediaStream>();
    const { controller, states, blobs } = setup(
      () => pending.promise,
      () => {
        throw new Error("must not construct");
      },
    );
    const task = controller.start();
    controller.dispose();
    pending.reject(new Error("fake"));
    await task;
    expect(states).toEqual([{ phase: "starting" }]);
    expect(blobs).toHaveLength(0);
  });
  test("Konstruktorfehler gibt alle Tracks frei und erlaubt Wiederholung", async () => {
    const first = media(),
      second = media(),
      recorder = new FakeRecorder();
    let calls = 0;
    const { controller, states, blobs } = setup(
      async () => (calls ? second.stream : first.stream),
      () => {
        if (!calls++) throw new Error("constructor");
        return recorder.asRecorder();
      },
    );
    await controller.start();
    expect(first.counts).toEqual([1, 1]);
    expect(states.at(-1)).toEqual({ phase: "error", error: "failed" });
    await controller.start();
    controller.stop();
    recorder.complete();
    expect(second.counts).toEqual([1, 1]);
    expect(blobs).toHaveLength(1);
  });
  test("Startfehler gibt alle Tracks frei und entfernt Recorder-Handler", async () => {
    const m = media(),
      recorder = new FakeRecorder();
    recorder.failStart = true;
    const { controller, states, blobs } = setup(
      async () => m.stream,
      () => recorder.asRecorder(),
    );
    await controller.start();
    expect(m.counts).toEqual([1, 1]);
    expect(states.at(-1)).toEqual({ phase: "error", error: "failed" });
    recorder.complete();
    expect(blobs).toHaveLength(0);
    expect(recorder.onstop).toBeNull();
  });
  test("Recorder-Fehler unterdrückt Ergebnis und stoppt Recorder und Tracks", async () => {
    const m = media(),
      recorder = new FakeRecorder();
    const { controller, states, blobs } = setup(
      async () => m.stream,
      () => recorder.asRecorder(),
    );
    await controller.start();
    recorder.onerror?.({ error: new Error("asynchron") });
    recorder.complete();
    expect(states.at(-1)).toEqual({ phase: "error", error: "failed" });
    expect(recorder.stopCalls).toBe(1);
    expect(m.counts).toEqual([1, 1]);
    expect(blobs).toHaveLength(0);
  });
  test("Fehler beim Stoppen gibt alle Tracks frei", async () => {
    const m = media(),
      recorder = new FakeRecorder();
    recorder.failStop = true;
    const { controller, states, blobs } = setup(
      async () => m.stream,
      () => recorder.asRecorder(),
    );
    await controller.start();
    controller.stop();
    recorder.complete();
    expect(states.at(-1)).toEqual({ phase: "error", error: "failed" });
    expect(m.counts).toEqual([1, 1]);
    expect(blobs).toHaveLength(0);
  });
  test("normales Stoppen gibt Tracks auch vor dem letzten Browser-Ereignis frei", async () => {
    const m = media(),
      recorder = new FakeRecorder();
    const { controller, states, blobs } = setup(
      async () => m.stream,
      () => recorder.asRecorder(),
    );
    await controller.start();
    controller.stop();
    controller.stop();
    expect(m.counts).toEqual([1, 1]);
    expect(states.at(-1)).toEqual({ phase: "stopping" });
    expect(recorder.stopCalls).toBe(1);
    recorder.complete();
    expect(blobs).toHaveLength(1);
    expect(blobs[0].type).toBe("audio/mock");
    expect(states.at(-1)).toEqual({ phase: "idle" });
    controller.dispose();
    expect(m.counts).toEqual([1, 1]);
  });
  for (const stopping of [false, true])
    test(`Navigation während ${stopping ? "Stoppen" : "Aufnahme"} verwirft Ergebnis`, async () => {
      const m = media(),
        recorder = new FakeRecorder();
      const { controller, states, blobs } = setup(
        async () => m.stream,
        () => recorder.asRecorder(),
      );
      await controller.start();
      if (stopping) controller.stop();
      controller.dispose();
      recorder.complete();
      expect(m.counts).toEqual([1, 1]);
      expect(recorder.stopCalls).toBe(1);
      expect(blobs).toHaveLength(0);
      expect(states.at(-1)?.phase).toBe(stopping ? "stopping" : "recording");
    });
  test("leere Aufnahme wird nicht gespeichert und kann erneut aufgenommen werden", async () => {
    const m = media(),
      recorder = new FakeRecorder();
    const { controller, states, blobs } = setup(
      async () => m.stream,
      () => recorder.asRecorder(),
    );
    await controller.start();
    controller.stop();
    recorder.onstop?.();
    expect(m.counts).toEqual([1, 1]);
    expect(states.at(-1)).toEqual({ phase: "error", error: "failed" });
    expect(blobs).toHaveLength(0);
  });
});

const tick = () => new Promise<void>((resolve) => setTimeout(resolve, 0));
function loader(
  read: () => Promise<Blob | null | undefined>,
  createUrl = () => "blob:mock",
) {
  const states: AudioLoadState[] = [],
    revoked: string[] = [];
  const cancel = loadTeacherAudio({
    read,
    createUrl,
    revokeUrl: (url) => revoked.push(url),
    onState: (state) => states.push(state),
  });
  return { states, revoked, cancel };
}
describe("Lehrkraft-Wiedergabe (synthetischer Speicher)", () => {
  test("Speicher-Ablehnung beendet Ladezustand, Wiederholung lädt frische URL", async () => {
    const original = loader(async () => {
      throw new Error("IDB");
    });
    await tick();
    expect(original.states).toEqual([{ phase: "loading" }, { phase: "error" }]);
    original.cancel();
    expect(original.revoked).toEqual([]);
    const next = loader(async () => new Blob(["synthetic"]));
    await tick();
    expect(next.states.at(-1)).toEqual({ phase: "ready", url: "blob:mock" });
    next.cancel();
    next.cancel();
    expect(next.revoked).toEqual(["blob:mock"]);
  });
  test("synchroner Speicherfehler und URL-Fehler enden im Fehlerzustand", async () => {
    const a = loader(() => {
      throw new Error("sync");
    });
    const b = loader(
      async () => new Blob(["x"]),
      () => {
        throw new Error("URL");
      },
    );
    await tick();
    expect(a.states.at(-1)).toEqual({ phase: "error" });
    expect(b.states.at(-1)).toEqual({ phase: "error" });
  });
  test("fehlende Aufnahme unterscheidet sich von Speicherfehler", async () => {
    const a = loader(async () => undefined);
    await tick();
    expect(a.states.at(-1)).toEqual({ phase: "missing" });
  });
  test("verspätete Ergebnisse nach Inhaltswechsel oder Navigation erzeugen keine URL", async () => {
    const pending = deferred<Blob>();
    let creates = 0;
    const a = loader(
      () => pending.promise,
      () => {
        creates++;
        return "old";
      },
    );
    await tick();
    a.cancel();
    const fresh = loader(
      async () => new Blob(["new"]),
      () => "new",
    );
    pending.resolve(new Blob(["old"]));
    await tick();
    expect(creates).toBe(0);
    expect(a.states).toEqual([{ phase: "loading" }]);
    expect(fresh.states.at(-1)).toEqual({ phase: "ready", url: "new" });
    fresh.cancel();
    expect(fresh.revoked).toEqual(["new"]);
  });
  test("späte Ablehnung nach Navigation ist ohne Statusänderung", async () => {
    const pending = deferred<Blob>();
    const a = loader(() => pending.promise);
    await tick();
    a.cancel();
    pending.reject(new Error("fake"));
    await tick();
    expect(a.states).toEqual([{ phase: "loading" }]);
  });
});
