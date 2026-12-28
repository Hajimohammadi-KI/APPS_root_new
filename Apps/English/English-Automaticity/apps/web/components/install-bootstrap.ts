// Chrome and Edge can offer installation before the first React effect, even
// before Home exists. This fixed, parser-run script contains no user data.
// Hold at most one event until a live control takes ownership. Never prompt,
// make a network request or read/write learner storage from the page head.
export const installBootstrap = `(function () {
  if (window.takeLanguageInstallEvent) return;
  var pending;
  function keep(event) {
    if (event.type === "beforeinstallprompt") {
      if (typeof event.prompt !== "function" || !event.userChoice ||
          (pending && pending.type === "appinstalled")) return;
      event.preventDefault();
    }
    pending = event;
  }
  window.addEventListener("beforeinstallprompt", keep);
  window.addEventListener("appinstalled", keep);
  window.takeLanguageInstallEvent = function () {
    window.removeEventListener("beforeinstallprompt", keep);
    window.removeEventListener("appinstalled", keep);
    delete window.takeLanguageInstallEvent;
    return pending;
  };
})();`;
