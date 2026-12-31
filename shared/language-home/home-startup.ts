// WebKit can start leaving Home before React hydrates. In that interval a
// new fetch can raise a page error even if its rejection is handled. Observe
// only startup, without cancelling navigation or reading learner storage.
export const homeStartupBootstrap = `(function () {
  if (window.location.pathname !== "/" || window.languageHomeStartup) return;
  var gate = window.languageHomeStartup = {};
  var release, timer;
  function resume(event) {
    if (!release || (event && event.type === "pageshow" && !event.persisted)) return;
    clearTimeout(timer);
    delete gate.pending;
    release();
    release = null;
  }
  function leave(event) {
    if (event.defaultPrevented) return;
    if (!release) gate.pending = new Promise(function (done) { release = done; });
    clearTimeout(timer);
    // Cancelled navigation need not send pageshow or focus. A page that
    // actually entered the back/forward cache waits for its restoration.
    if (event.type === "beforeunload") timer = setTimeout(resume, 5000);
  }
  window.addEventListener("beforeunload", leave, { passive: true });
  window.addEventListener("pagehide", leave);
  window.addEventListener("pageshow", resume);
  window.addEventListener("focus", resume);
  gate.finish = function () {
    window.removeEventListener("beforeunload", leave);
    window.removeEventListener("pagehide", leave);
    window.removeEventListener("pageshow", resume);
    window.removeEventListener("focus", resume);
    resume();
    delete window.languageHomeStartup;
  };
})();`;

declare global {
  interface Window {
    languageHomeStartup?: {
      pending?: Promise<void>;
      finish(): void;
    };
  }
}
