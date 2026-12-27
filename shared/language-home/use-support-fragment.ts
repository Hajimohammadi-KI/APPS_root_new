"use client";

import { useEffect } from "react";

// Help renders some sections after the initial fragment navigation. Revisit
// the requested heading once the translated guide and app header are laid
// out. Ordinary visits, history without a fragment and typing stay untouched.
export function useSupportFragment() {
  useEffect(() => {
    let frame = 0;
    let stopTracking = () => {};
    const reveal = () => {
      cancelAnimationFrame(frame);
      stopTracking();
      const hash = location.hash;
      if (hash !== "#local-report" && hash !== "#contact") return;
      frame = requestAnimationFrame(() => {
        const section = document.getElementById(hash.slice(1));
        const title = section?.querySelector<HTMLElement>("#contact-title");
        if (!title || location.hash !== hash) return;
        // Never steal focus from an answer or another control while loading.
        // Focusing the heading keeps the mobile keyboard closed. The next Tab
        // then reaches the category selector in normal document order.
        const active = document.activeElement;
        if (
          active &&
          active !== document.body &&
          active !== section &&
          active !== title &&
          !(active instanceof HTMLAnchorElement && active.hash === hash)
        )
          return;
        title.focus({ preventScroll: true });
        const align = () => {
          // A translated guide may grow after hydration or after a font
          // loads. Correct only this initial shift, never a learner's scroll.
          if (document.activeElement !== title || location.hash !== hash)
            return;
          const top = title.getBoundingClientRect().top;
          if (top < 72 || top > 144)
            title.scrollIntoView({ block: "start", behavior: "instant" });
        };
        align();
        const before = document.querySelector("[data-app-usage-guide]");
        if (!before || typeof ResizeObserver === "undefined") return;
        const layout = new ResizeObserver(align);
        layout.observe(before);
        layout.observe(document.body);
        // Stop as soon as the learner interacts, or once the page has
        // settled. Later edits must not move either the focus or the page.
        const inputs = ["pointerdown", "wheel", "touchstart", "keydown"];
        const stop = () => {
          layout.disconnect();
          clearTimeout(timer);
          for (const event of inputs)
            window.removeEventListener(event, stop, true);
          title.removeEventListener("blur", stop);
        };
        const timer = window.setTimeout(stop, 2500);
        for (const event of inputs)
          window.addEventListener(event, stop, {
            capture: true,
            passive: true,
          });
        title.addEventListener("blur", stop);
        stopTracking = stop;
      });
    };
    reveal();
    window.addEventListener("hashchange", reveal);
    return () => {
      cancelAnimationFrame(frame);
      stopTracking();
      window.removeEventListener("hashchange", reveal);
    };
  }, []);
}
