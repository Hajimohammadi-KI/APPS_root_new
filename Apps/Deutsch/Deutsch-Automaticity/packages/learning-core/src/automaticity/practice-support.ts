import type { Language } from "./contracts";
import {
  loadOptions,
  updateActivity,
  watchLearnerOptions,
  type ActivityTime,
} from "./learner-options";
import { readSupportLanguage } from "./support-language";

type Copy = (fa: string, en: string, de: string) => string;
function tag<K extends keyof HTMLElementTagNameMap>(name: K, text?: string) {
  const node = document.createElement(name);
  if (text) node.textContent = text;
  return node;
}
function action(id: string, label: string, callback: () => void) {
  const node = tag("button", label);
  node.type = "button";
  node.dataset.aidAction = id;
  node.addEventListener("click", callback);
  return node;
}
function link(id: string, label: string, href: string) {
  const node = tag("a", label);
  node.href = href;
  node.dataset.aidAction = id;
  return node;
}
function note() {
  const p = tag("p");
  p.setAttribute("role", "status");
  return p;
}
// Read only the visible public prompt. Never send a learner's draft to a voice service.
function speechTools(
  host: HTMLElement,
  language: Language,
  question: () => string,
  f: Copy,
  slow: boolean,
) {
  const display = tag("p");
  display.lang = language;
  display.dir = "ltr";
  display.dataset.phrase = "";
  display.hidden = true;
  const status = note(),
    synth = window.speechSynthesis;
  let current: SpeechSynthesisUtterance | null = null,
    previous = "",
    position = 0;
  function stop() {
    if (current) {
      current = null;
      synth?.cancel();
    }
  }
  function say() {
    stop();
    const fallback = f(
      "صدای این زبان روی دستگاه پیدا نشد. متن را بخوان.",
      "No local voice for this language. Use the text instead.",
      "Keine lokale Stimme für diese Sprache. Nutze den Text.",
    );
    try {
      const voice = synth
        ?.getVoices()
        .find(
          (v) =>
            v.localService &&
            v.lang.toLowerCase().split(/[-_]/u)[0] === language,
        );
      if (!voice || !window.SpeechSynthesisUtterance) {
        status.textContent = fallback;
        return;
      }
      const speech = new SpeechSynthesisUtterance(display.textContent ?? "");
      speech.voice = voice;
      speech.lang = voice.lang;
      speech.rate = slow ? 0.76 : 0.94;
      speech.onend = () => {
        if (current === speech) current = null;
      };
      speech.onerror = () => {
        if (current === speech) {
          current = null;
          status.textContent = fallback;
        }
      };
      current = speech;
      status.textContent = "";
      synth.speak(speech);
    } catch {
      current = null;
      status.textContent = fallback;
    }
  }
  const words = () => question().trim().split(/\s+/u);
  const echo = action(
    "repeat",
    f("تکرار این بخش", "Repeat this part", "Teil wiederholen"),
    say,
  );
  echo.hidden = true;
  const stopBtn = action(
    "stop",
    f("توقف صدا", "Stop audio", "Ton stoppen"),
    stop,
  );
  const read = action(
    "read",
    f("شنیدن سؤال", "Read question aloud", "Aufgabe vorlesen"),
    () => {
      display.textContent = question();
      chunk.textContent = f(
        "بخش‌به‌بخش",
        "One part at a time",
        "Stück für Stück",
      );
      display.hidden = false;
      echo.hidden = true;
      position = 0;
      say();
    },
  );
  const chunk = action(
    "chunk",
    f("بخش‌به‌بخش", "One part at a time", "Stück für Stück"),
    () => {
      const full = question();
      if (previous !== full) {
        previous = full;
        position = 0;
      }
      const parts = words();
      const start = position;
      // Short groups, with sentence boundaries preferred over fixed-length breaks.
      do {
        position++;
      } while (
        position < parts.length &&
        position - start < 6 &&
        !/[.!?;:]$/u.test(parts[position - 1] ?? "")
      );
      display.textContent = parts.slice(start, position).join(" ");
      display.hidden = false;
      echo.hidden = false;
      if (position >= parts.length) position = 0;
      chunk.textContent = position
        ? f("بخش بعدی", "Next part", "Nächster Teil")
        : f("از اول", "From the start", "Von vorn");
      say();
    },
  );
  host.append(read, chunk, stopBtn, display, echo, status);
  return stop;
}
function connection(host: HTMLElement, language: Language, f: Copy) {
  const line = note();
  line.dataset.aidAction = "connection";
  host.append(line);
  let seq = 0;
  const check = async () => {
    const token = ++seq;
    const connected = navigator.onLine;
    const state = connected
      ? f("متصل", "Online", "Online")
      : f("بدون اینترنت", "Offline", "Offline");
    let cached = false;
    try {
      const assets = [
        "/practice",
        "/learning-core/practice.js",
        "/learning-core/curriculum-" + language + ".json",
      ];
      cached =
        Boolean(navigator.serviceWorker?.controller) &&
        (await Promise.all(assets.map((url) => caches.match(url)))).every(
          (r) => r?.ok,
        );
    } catch {
      /* Local desktop servers may not have Cache Storage. */
    }
    if (token !== seq) return;
    line.textContent =
      state +
      " · " +
      (cached
        ? f(
            "تمرین اصلی در حافظهٔ دستگاه است.",
            "Core practice files are cached.",
            "Übungsdateien sind im Cache.",
          )
        : f(
            "دسترسی آفلاین تأیید نشد. این صفحه را باز نگه دار.",
            "Offline access unconfirmed. Keep this page open.",
            "Offline-Zugriff unbestätigt. Lass die Seite geöffnet.",
          ));
  };
  void check();
  window.addEventListener("online", check);
  window.addEventListener("offline", check);
  host.append(
    action(
      "check-connection",
      f("بررسی دوباره", "Check again", "Erneut prüfen"),
      () => void check(),
    ),
  );
  return () => {
    ++seq;
    window.removeEventListener("online", check);
    window.removeEventListener("offline", check);
  };
}
interface PracticeContext {
  question: () => string;
  spoken: boolean;
  situation: () => void;
  canSwitch: boolean;
  canLeave: () => boolean;
  preferText: ((preferred: boolean) => void) | undefined;
  focusAnswer: () => void;
}
/** One clock per open practice session, carried across tasks. There is no deadline. */
export function practiceSupport(
  language: Language,
  f: Copy,
  disableTiming: () => void,
) {
  let options = loadOptions(language);
  let clock: ActivityTime = {
    last: performance.now(),
    elapsed: 0,
    active: false,
  };
  let paused = false,
    interval: number | undefined;
  let view: (() => void) | undefined;
  let cleanup = () => {};
  let stopAudio = () => {};
  let updateClock = () => {};
  const enabled = () => options.aids.includes("breaks");
  function tick() {
    clock = updateActivity(
      clock,
      performance.now(),
      enabled() && !paused && !document.hidden,
    );
    updateClock();
  }
  function configure() {
    if (options.aids.includes("calm")) disableTiming();
    if (interval !== undefined) window.clearInterval(interval);
    interval = undefined;
    if (!enabled()) {
      clock = { last: performance.now(), elapsed: 0, active: false };
      paused = false;
    } else interval = window.setInterval(tick, 1000);
    tick();
  }
  const changed = watchLearnerOptions(language, (next) => {
    if (JSON.stringify(options) === JSON.stringify(next)) return;
    options = next;
    configure();
    view?.();
  });
  configure();
  const visibility = () => {
    tick();
    if (document.hidden) stopAudio();
  };
  document.addEventListener("visibilitychange", visibility);
  function clear() {
    cleanup();
    cleanup = () => {};
    view = undefined;
    updateClock = () => {};
    stopAudio = () => {};
    delete document.documentElement.dataset.studyExpanded;
  }
  window.addEventListener("pagehide", (event) => {
    stopAudio();
    if (!event.persisted) {
      clear();
      changed();
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", visibility);
    }
  });
  function tools(ctx: PracticeContext) {
    const panel = tag("div");
    panel.className = "ls-practice";
    const render = () => {
      cleanup();
      updateClock = () => {};
      stopAudio = () => {};
      const has = (id: (typeof options.aids)[number]) =>
        options.aids.includes(id);
      const dir = readSupportLanguage(language) === "fa" ? "rtl" : "ltr";
      panel.lang = dir === "rtl" ? "fa" : language;
      panel.dir = dir;
      const open = panel.querySelector("details")?.open ?? false;
      panel.replaceChildren();
      ctx.preferText?.(has("text"));
      panel.hidden = !options.aids.length;
      if (panel.hidden) return;
      const more = tag("details");
      more.dataset.supportTools = "";
      more.open = open;
      const summary = tag(
        "summary",
        f("کمک‌های من", "My learning tools", "Meine Lernhilfen"),
      );
      const buttons = tag("div");
      buttons.className = "ls-tools";
      more.append(summary, buttons);
      const message = note();
      const rest = note();
      rest.className = "ls-rest";
      const leave = (url: string) => {
        if (!ctx.canLeave()) {
          message.textContent = f(
            "اول ضبط یا ذخیره را تمام کن.",
            "Finish recording or saving first.",
            "Beende zuerst die Aufnahme oder den Speichervorgang.",
          );
          return;
        }
        location.assign(url);
      };
      let removeConnection = () => {};
      if (has("breaks")) {
        const label = () =>
          paused
            ? f("ادامهٔ زمان تمرین", "Resume session", "Übungszeit fortsetzen")
            : f("مکث زمان تمرین", "Pause session", "Übungszeit anhalten");
        const pause = action("pause", label(), () => {
          paused = !paused;
          tick();
          pause.textContent = label();
          pause.setAttribute("aria-pressed", String(paused));
        });
        pause.setAttribute("aria-pressed", String(paused));
        const again = action(
          "restart",
          f("یک دور دیگر", "Another session", "Neue Runde"),
          () => {
            clock = {
              elapsed: 0,
              last: performance.now(),
              active: !document.hidden,
            };
            paused = false;
            pause.textContent = label();
            pause.setAttribute("aria-pressed", "false");
            tick();
            summary.focus();
          },
        );
        const reminder = tag(
          "span",
          f(
            "وقت یک استراحت کوتاه است. هر وقت خواستی ادامه بده.",
            "Time for a short break. Continue when ready.",
            "Zeit für eine kurze Pause. Mach weiter, wenn du möchtest.",
          ),
        );
        rest.append(reminder, again);
        const length = options.minutes;
        buttons.append(
          tag(
            "p",
            f(
              `یادآوری استراحت بعد از ${length.toLocaleString("fa")} دقیقهٔ تمرین. تمرین متوقف نمی‌شود.`,
              `A break reminder after ${length} minutes. You can keep going.`,
              `Pausenhinweis nach ${length} Minuten. Du kannst weiterüben.`,
            ),
          ),
          pause,
        );
        updateClock = () => {
          rest.hidden = clock.elapsed < length * 60000;
        };
        tick();
        panel.append(rest);
      }
      if (has("guide")) {
        const steps = tag("ol");
        steps.dataset.aidAction = "steps";
        for (const step of [
          f(
            "سؤال را یک بار بخوان یا گوش بده.",
            "Read or listen to the question.",
            "Lies oder höre die Aufgabe.",
          ),
          ctx.spoken && !has("text")
            ? f(
                "جمله را بگو و متن گفته‌ات را وارد کن.",
                "Say your sentence and type what you said.",
                "Sprich und tippe ein, was du gesagt hast.",
              )
            : f(
                "جواب خودت را در کادر بنویس.",
                "Type your own answer in the box.",
                "Schreibe deine Antwort ins Feld.",
              ),
          f(
            "پاسخ را ثبت کن. اگر نیاز بود همان را اصلاح کن.",
            "Submit. If needed, revise the same answer.",
            "Sende die Antwort ab. Verbessere sie bei Bedarf.",
          ),
        ])
          steps.append(tag("li", step));
        buttons.append(steps);
      }
      if (has("voice") || has("reading"))
        stopAudio = speechTools(
          buttons,
          language,
          ctx.question,
          f,
          has("voice"),
        );
      if (has("text") && ctx.spoken) {
        buttons.append(
          tag(
            "p",
            f(
              "می‌توانی فقط متن را وارد کنی. تلفظ از روی متن سنجیده نمی‌شود.",
              "Typing alone is fine. Text cannot verify pronunciation.",
              "Du kannst nur tippen. Text belegt keine Aussprache.",
            ),
          ),
          action(
            "type",
            f("رفتن به کادر متن", "Go to text box", "Zum Textfeld"),
            ctx.focusAnswer,
          ),
        );
      }
      if (has("memory")) {
        buttons.append(
          tag(
            "p",
            f(
              "پیش از دیدن مثال، یک بار از حافظه جواب بده.",
              "Try to recall your answer before opening the example.",
              "Antworte aus dem Gedächtnis, bevor du das Beispiel öffnest.",
            ),
          ),
          action(
            "review",
            f("مرورهای من", "My reviews", "Meine Wiederholungen"),
            () => leave("/practice?review=1"),
          ),
        );
      }
      if (has("everyday") && ctx.canSwitch) {
        buttons.append(
          action(
            "situation",
            f(
              "تمرین یک موقعیت تازه",
              "Try a real-life situation",
              "Eine Alltagssituation üben",
            ),
            () => {
              if (ctx.canLeave()) ctx.situation();
              else
                message.textContent = f(
                  "اول ضبط یا ذخیره را تمام کن.",
                  "Finish recording or saving first.",
                  "Beende zuerst die Aufnahme oder den Speichervorgang.",
                );
            },
          ),
        );
      }
      if (has("resume"))
        buttons.append(
          action(
            "return",
            f(
              "وقفه و بازگشت به خانه",
              "Take a break and go home",
              "Pause und zur Startseite",
            ),
            () => leave("/"),
          ),
        );
      if (has("focus")) {
        const root = document.documentElement;
        const toggle = action("more", "", () => {
          root.dataset.studyExpanded = String(
            root.dataset.studyExpanded !== "true",
          );
          setLabel();
        });
        function setLabel() {
          const expanded = root.dataset.studyExpanded === "true";
          toggle.setAttribute("aria-pressed", String(expanded));
          toggle.textContent = expanded
            ? f(
                "تمرکز روی سؤال",
                "Focus on this task",
                "Auf die Aufgabe konzentrieren",
              )
            : f(
                "نمایش بقیهٔ بخش‌ها",
                "Show other sections",
                "Weitere Bereiche zeigen",
              );
        }
        setLabel();
        buttons.append(toggle);
      }
      if (has("offline")) removeConnection = connection(buttons, language, f);
      buttons.append(
        link(
          "settings",
          f("تغییر کمک‌ها", "Change tools", "Lernhilfen ändern"),
          (language === "en" ? "/settings" : "/einstellungen") +
            "#learning-support",
        ),
        message,
      );
      panel.append(more);
      cleanup = () => {
        removeConnection();
        stopAudio();
      };
    };
    view = render;
    render();
    return panel;
  }
  return {
    tools,
    clear,
    stopAudio: () => stopAudio(),
    calm: () => options.aids.includes("calm"),
  };
}
