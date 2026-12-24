"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import {
  persianRouteGuide,
  readSupportLanguage,
  type SupportLanguage,
} from "@automaticity/learning-core/automaticity";
import { isAppShellPath } from "@/features/navigation/screen-routes";
import { PersianRouteHelp } from "@/components/persian-route-help";

export function PersianStandaloneGuide() {
  const pathname = usePathname();
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [supportLanguage, setSupportLanguage] =
    useState<SupportLanguage | null>(null);

  useEffect(() => {
    const refresh = () => setSupportLanguage(readSupportLanguage("en"));
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("automaticity:support-language", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("automaticity:support-language", refresh);
    };
  }, []);

  useEffect(() => {
    if (isAppShellPath(pathname)) return;
    const toolbar = document.querySelector<HTMLElement>(
      "[data-standalone-guide]",
    );
    if (toolbar) {
      setHost(toolbar);
      return () => setHost(null);
    }
    const main = document.querySelector<HTMLElement>(
      "main#main-content, main.studio-main, main",
    );
    if (!main) return;
    const slot = document.createElement("div");
    slot.className = "persian-route-guide-slot";
    main.prepend(slot);
    setHost(slot);
    return () => {
      setHost(null);
      slot.remove();
    };
  }, [pathname]);

  const guide =
    supportLanguage === "fa" && !isAppShellPath(pathname)
      ? persianRouteGuide(pathname ?? "", "en")
      : null;
  if (!guide || !host) return null;
  return createPortal(<PersianRouteHelp guide={guide} />, host);
}
