import { watchLearnerOptions } from "./learner-options";
import type { Language } from "./contracts";
import {
  persianRouteGuide,
  persianRouteGuideHref,
} from "./persian-route-guide";
import {
  getSupportGuide,
  mountSupportLanguageGuide,
  readSupportLanguage,
  saveSupportLanguage,
} from "./support-language";

function setup() {
  // Practice embeds its own task-aware guide in the bundled renderer.
  if (document.querySelector("[data-support-language-guide]")) return;
  const target: Language = document.documentElement.lang === "de" ? "de" : "en";
  watchLearnerOptions(target);
  const declaredHost = document.getElementById("native-language-guide-host");
  const host = declaredHost ?? document.createElement("div");
  host.classList.add("native-language-guide-host");
  if (!declaredHost) {
    const main = document.querySelector(".main, main, .main-content, .content");
    (main ?? document.body).prepend(host);
  }
  const controller = mountSupportLanguageGuide(host, target);
  const route = persianRouteGuide(location.pathname, target);
  const routePanel = route ? document.createElement("section") : null;
  if (routePanel) {
    routePanel.className = "support-language-copy";
    routePanel.lang = "fa";
    routePanel.dir = "rtl";
    host.append(routePanel);
  }
  const refreshTopicHref = () => {
    if (!route || !routePanel) return;
    const next = routePanel.querySelector<HTMLAnchorElement>("a");
    if (!next) return;
    const context = new URLSearchParams(location.search);
    const isLoading =
      document.documentElement.dataset.startupState === "loading";
    const title = document.querySelector("#lessonTitle")?.textContent?.trim();
    const level = document.querySelector(".crumbs .badge")?.textContent?.trim();
    next.href = persianRouteGuideHref(
      location.pathname,
      route,
      isLoading ? context.get("topic") || title : title || context.get("topic"),
      isLoading ? context.get("level") || level : level || context.get("level"),
    );
  };
  const updateRoute = () => {
    if (!route || !routePanel) return;
    routePanel.hidden = readSupportLanguage(target) !== "fa";
    if (routePanel.hidden) return;
    const title = document.createElement("h3");
    title.textContent = route.title;
    const steps = document.createElement("ol");
    for (const step of route.steps) {
      const item = document.createElement("li");
      item.textContent = step;
      steps.append(item);
    }
    const next = document.createElement("a");
    next.href = route.next.href;
    next.addEventListener("click", refreshTopicHref);
    next.textContent = route.next.label;
    routePanel.replaceChildren(title, steps, next);
    refreshTopicHref();
  };
  const existingButton = (language: string) => {
    const value =
      target === "de"
        ? ({ fa: "فارسی", en: "English", de: "Deutsch" }[language] ?? language)
        : language;
    return Array.from(
      document.querySelectorAll<HTMLButtonElement>(
        "#languageChoices [data-language], #language-choices [data-language]",
      ),
    ).find((button) => button.dataset.language === value);
  };
  const syncOriginal = () => {
    const language = readSupportLanguage(target);
    const button = existingButton(language);
    if (button && !button.classList.contains("active")) button.click();
  };
  const sourceRule = document.getElementById("ruleBody");
  const reference = document.getElementById("ruleReference");
  const fallback = sourceRule ? document.createElement("p") : null;
  if (sourceRule && fallback) {
    sourceRule.lang = target;
    sourceRule.dir = "ltr";
    fallback.className = "support-language-fallback";
    // Keep the disclosure hidden with the source rule; no answer text is copied.
    sourceRule.prepend(fallback);
  }
  const updateFallback = () => {
    if (!fallback || !sourceRule) return;
    // Static grammar replaces ruleBody when selecting a topic.
    if (!fallback.isConnected) sourceRule.prepend(fallback);
    const language = readSupportLanguage(target);
    const guide = getSupportGuide(language, target, {
      sourceRule: "source",
      allowSourceRule: true,
    });
    fallback.textContent = guide.fallbackNote;
    fallback.lang = language;
    fallback.dir = guide.dir;
    fallback.hidden = !guide.fallbackNote;
  };
  window.addEventListener("automaticity:support-language", () => {
    syncOriginal();
    updateFallback();
    updateRoute();
  });
  window.addEventListener("storage", () => {
    syncOriginal();
    updateFallback();
    updateRoute();
  });
  document.addEventListener("click", (event) => {
    const element =
      event.target instanceof Element
        ? event.target.closest(
            "#languageChoices [data-language], #language-choices [data-language]",
          )
        : null;
    if (!element) return;
    queueMicrotask(() => {
      const language = readSupportLanguage(target);
      window.dispatchEvent(
        new CustomEvent("automaticity:support-language", {
          detail: { target, language },
        }),
      );
    });
  });
  window.addEventListener("language-topic-changed", refreshTopicHref);
  window.addEventListener("language-workspace-ready", refreshTopicHref);
  if (typeof MutationObserver !== "undefined" && routePanel) {
    const title = document.querySelector("#lessonTitle"),
      level = document.querySelector(".crumbs .badge");
    if (title) {
      const observer = new MutationObserver(refreshTopicHref);
      observer.observe(title, {
        childList: true,
        characterData: true,
        subtree: true,
      });
      if (level)
        observer.observe(level, {
          childList: true,
          characterData: true,
          subtree: true,
        });
    }
  }
  reference?.addEventListener("toggle", updateFallback);
  // Persist nothing during first render. Legacy controls own their matching key.
  controller.update({});
  syncOriginal();
  updateFallback();
  updateRoute();
  // Static grammar renders its language buttons during its own DOMContentLoaded setup,
  // after this deferred script; align once they exist and again after full load.
  const legacyHost =
    document.getElementById("languageChoices") ??
    document.getElementById("language-choices");
  if (legacyHost && typeof MutationObserver !== "undefined") {
    const observer = new MutationObserver(() => {
      if (legacyHost.querySelector("[data-language]")) {
        observer.disconnect();
        syncOriginal();
        updateFallback();
      }
    });
    observer.observe(legacyHost, { childList: true });
  }
  window.addEventListener(
    "load",
    () => {
      syncOriginal();
      updateFallback();
      refreshTopicHref();
    },
    { once: true },
  );
}
if (document.readyState === "loading")
  document.addEventListener("DOMContentLoaded", setup, { once: true });
else setup();
