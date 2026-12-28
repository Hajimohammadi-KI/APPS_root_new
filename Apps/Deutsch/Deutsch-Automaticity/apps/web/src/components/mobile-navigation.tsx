"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { Brand } from "@/components/brand";
import { LearningNavigation } from "@/components/learning-navigation";
import { Button } from "@/components/ui/button";

export function MobileNavigation({
  homePinned = false,
  onPinHomeMenu,
}: {
  homePinned?: boolean;
  onPinHomeMenu?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const closeMenu = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    const mobile = window.matchMedia("(max-width: 899px)");
    const leaveMobile = () => setOpen(false);
    mobile.addEventListener("change", leaveMobile);
    const navigation = panelRef.current?.querySelector(".learning-navigation");
    const active = navigation?.querySelector<HTMLElement>(
      '[aria-current="page"]',
    );
    (active ?? navigation?.querySelector("a"))?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu();
        return;
      }
      if (event.key !== "Tab") return;
      const controls = [
        ...(panelRef.current?.querySelectorAll<HTMLElement>(
          "a[href], summary, button:not([disabled])",
        ) ?? []),
      ].filter((node) => node.getClientRects().length > 0);
      const first = controls[0];
      const last = controls.at(-1);
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      mobile.removeEventListener("change", leaveMobile);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, closeMenu]);

  if (homePinned && pathname === "/")
    return (
      <Button
        aria-label="Zum angehefteten Menü"
        className="size-11"
        onClick={() => {
          const menu = document.querySelector("[data-pinned-home-navigation]");
          menu?.scrollIntoView({ block: "start" });
          menu
            ?.querySelector<HTMLAnchorElement>("a[href]")
            ?.focus({ preventScroll: true });
        }}
        size="icon"
        variant="ghost"
      >
        <Menu aria-hidden="true" />
      </Button>
    );

  return (
    <>
      <Button
        aria-controls="german-mobile-menu-panel"
        aria-expanded={open}
        aria-label={open ? "Navigation schließen" : "Navigation öffnen"}
        className="size-11"
        onClick={() => setOpen((value) => !value)}
        ref={triggerRef}
        size="icon"
        variant="outline"
      >
        <Menu aria-hidden="true" />
      </Button>
      {open ? (
        <>
          <button
            aria-label="Navigation schließen"
            className="german-mobile-menu-scrim"
            onClick={closeMenu}
            tabIndex={-1}
            type="button"
          />
          <aside
            aria-label="Lernnavigation"
            aria-modal="true"
            className="german-mobile-menu-panel"
            id="german-mobile-menu-panel"
            ref={panelRef}
            role="dialog"
          >
            <div className="navigation-brand-row">
              <Brand onNavigate={() => setOpen(false)} />
              <Button
                aria-label="Navigation schließen"
                className="navigation-dismiss"
                onClick={closeMenu}
                size="icon"
                type="button"
                variant="ghost"
              >
                <X aria-hidden="true" />
              </Button>
            </div>
            <LearningNavigation
              language="de"
              current={pathname}
              onNavigate={() => setOpen(false)}
              onPinToggle={
                pathname === "/" && onPinHomeMenu
                  ? () => {
                      onPinHomeMenu();
                      setOpen(false);
                    }
                  : undefined
              }
            />
          </aside>
        </>
      ) : null}
    </>
  );
}
