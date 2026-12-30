"use client";
import { PersianRouteHelp } from "@/components/persian-route-help";
// Use the shared progress reader so the weekly view follows the same dates as Home.
import {
  ProgressActivity,
  useProgressDashboard,
} from "@/components/progress-activity";
import { AutomaticityEvidenceSummary } from "./components/automaticity-evidence-summary";
import { ReceptiveReviewSummary } from "./components/receptive-review-summary";

import * as React from "react";
import {
  persianRouteGuide,
  readSupportLanguage,
  saveSupportLanguage,
  type SupportLanguage,
} from "@automaticity/learning-core/automaticity";
import { LearningNavigation } from "@/components/learning-navigation";
import { navigationConfig } from "@/components/navigation-config";
import { useRouter } from "next/navigation";
import {
  BookOpenText,
  BrainCircuit,
  CircleAlert,
  CloudDownload,
  Flame,
  FileMusic,
  BookMarked,
  House,
  LibraryBig,
  Menu,
  MessagesSquare,
  Settings,
  Languages,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Disclosure } from "@/components/ui/disclosure";
import { AppUpdateNotice } from "@/features/components/app-update-notice";
import { ApiConnectionStatus } from "@/features/components/api-connection-status";
import { InstallAppControl } from "@/features/components/install-app-control";
import { NeuroReader } from "@/features/components/neuro-reader";
import { DashboardV2Screen } from "@/features/screens/dashboard-v2-screen";
import {
  canonicalScreenId,
  type ScreenId,
  type ScreenParams,
  screenHref,
  screenPaths,
} from "@/features/navigation/screen-routes";
import { useAppStore } from "@/features/store/app-store";
import { UserGuideButton } from "@/features/user-guide";

interface NavigationItem {
  id: ScreenId;
  label: string;
  subtitle: string;
  icon: React.ComponentType<{ className?: string }>;
}

const homeNavigation: NavigationItem = {
  id: "home",
  label: "Home",
  subtitle: "Progress and next step",
  icon: House,
};

const navigation: NavigationItem[] = [
  homeNavigation,
  {
    id: "daily",
    label: "Today's Practice",
    subtitle: "Adaptive recall and automaticity",
    icon: Flame,
  },
  {
    id: "studio",
    label: "Conversation Studio",
    subtitle: "Speak, correct, and repeat",
    icon: MessagesSquare,
  },
  {
    id: "grammar",
    label: "Grammar Lab",
    subtitle: "112 units from A1 to C2",
    icon: BookOpenText,
  },
  {
    id: "resources",
    label: "Learning Resources",
    subtitle: "43 direct source collections",
    icon: CloudDownload,
  },
  {
    id: "integrated-skills",
    label: "Integrated Skills",
    subtitle: "A1-C2 · 72 units · 4 skills",
    icon: LibraryBig,
  },
  {
    id: "errors",
    label: "Error Workshop",
    subtitle: "Fix recurring errors with focus",
    icon: CircleAlert,
  },
  {
    id: "progress",
    label: "Progress Evidence",
    subtitle: "Mastery, transfer, and delayed recall",
    icon: BrainCircuit,
  },
  {
    id: "library",
    label: "Audio Library",
    subtitle: "Review your spoken progress",
    icon: FileMusic,
  },
  {
    id: "notebook",
    label: "Notebook & PDF Reader",
    subtitle: "Read, highlight, comment, and save",
    icon: BookMarked,
  },
  {
    id: "flashcards",
    label: "Vocabulary & Flashcards",
    subtitle: "LexiBridge recall and spaced review",
    icon: Languages,
  },
  {
    id: "settings",
    label: "Settings",
    subtitle: "Learning, storage, and platform",
    icon: Settings,
  },
];

// ── Progress screen ────────────────────────────────────────────────────────────
export function ProgressScreen({ children }: { children: React.ReactNode }) {
  // Lesson completions span the entire course, while the chart spans seven days.
  const progress = useProgressDashboard("en");
  return (
    <div className="learning-progress-page">
      <header>
        <h1>Practice progress</h1>
      </header>
      {/* Separate participation from the checked results in the evidence panel. */}
      <ProgressActivity language="en" data={progress} />
      <AutomaticityEvidenceSummary />
      <ReceptiveReviewSummary language="en" />
      <Disclosure summary="Additional practice & earlier learning tools">
        {children}
      </Disclosure>
    </div>
  );
}

// ── AppShell ───────────────────────────────────────────────────────────────────
// Each route imports its own screen so its offline HTML lists the required chunks.
type AppShellProps =
  | { screen?: "home"; children?: never }
  | { screen: Exclude<ScreenId, "home">; children: React.ReactNode };

export function AppShell({ screen = "home", children }: AppShellProps) {
  const { state, mutate } = useAppStore();
  const router = useRouter();
  const [supportLanguage, setSupportLanguage] =
    React.useState<SupportLanguage | null>(null);
  const [languageSaveFailed, setLanguageSaveFailed] = React.useState(false);
  React.useEffect(() => {
    const refresh = () => setSupportLanguage(readSupportLanguage("en"));
    refresh();
    window.addEventListener("storage", refresh);
    window.addEventListener("automaticity:support-language", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("automaticity:support-language", refresh);
    };
  }, []);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [homeMenuPinned, setHomeMenuPinned] = React.useState(false);
  const pinChangedHere = React.useRef(false);
  React.useEffect(() => {
    try {
      setHomeMenuPinned(
        localStorage.getItem("english-automaticity:home-menu-pinned") ===
          "true",
      );
    } catch {
      // The menu still works for this visit when storage is unavailable.
    }
  }, []);
  // Only an explicit toggle should move focus, never restoring a saved layout.
  React.useEffect(() => {
    if (!pinChangedHere.current) return;
    pinChangedHere.current = false;
    const control = homeMenuPinned
      ? document.querySelector<HTMLButtonElement>("[data-unpin-home-menu]")
      : document.getElementById("mobile-menu-trigger");
    control?.focus();
  }, [homeMenuPinned]);
  const updateHomeMenuPin = React.useCallback((pinned: boolean) => {
    pinChangedHere.current = true;
    setHomeMenuPinned(pinned);
    setMenuOpen(false);
    try {
      localStorage.setItem(
        "english-automaticity:home-menu-pinned",
        String(pinned),
      );
    } catch {
      // Keep the chosen layout for this visit.
    }
  }, []);
  const sidebarRef = React.useRef<HTMLElement>(null);
  const closeMenu = React.useCallback(() => {
    setMenuOpen(false);
    document.getElementById("mobile-menu-trigger")?.focus();
  }, []);
  const current =
    navigation.find((item) => item.id === screen) ?? homeNavigation;
  const CurrentIcon = current.icon;
  const currentLabel =
    [...navigationConfig.en.main, ...navigationConfig.en.more].find(
      (item) => item.href === screenPaths[screen],
    )?.label ?? current.label;

  React.useEffect(() => {
    if (!menuOpen) return;
    const mobile = window.matchMedia("(max-width: 899px)");
    const leaveMobile = () => setMenuOpen(false);
    mobile.addEventListener("change", leaveMobile);
    const navigation = sidebarRef.current?.querySelector(
      ".learning-navigation",
    );
    const active = navigation?.querySelector<HTMLElement>(
      '[aria-current="page"]',
    );
    (active ?? navigation?.querySelector("a"))?.focus();
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") closeMenu();
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => {
      mobile.removeEventListener("change", leaveMobile);
      window.removeEventListener("keydown", closeOnEscape);
    };
  }, [menuOpen, closeMenu]);

  const trapMobileMenuFocus = React.useCallback(
    (event: KeyboardEvent) => {
      if (
        event.key !== "Tab" ||
        !menuOpen ||
        !window.matchMedia("(max-width: 899px)").matches
      ) {
        return;
      }
      const focusable = [
        ...(sidebarRef.current?.querySelectorAll<HTMLElement>(
          'a[href], summary, button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) ?? []),
      ].filter((node) => node.getClientRects().length > 0);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    },
    [menuOpen],
  );

  // Die modale Navigation fängt Tab am Dialog selbst ab; die Desktopleiste
  // bleibt ein normaler ergänzender Bereich ohne Tastaturfalle.
  React.useEffect(() => {
    if (!menuOpen) return;
    const panel = sidebarRef.current;
    panel?.addEventListener("keydown", trapMobileMenuFocus);
    return () => panel?.removeEventListener("keydown", trapMobileMenuFocus);
  }, [menuOpen, trapMobileMenuFocus]);

  const navigate = React.useCallback(
    (target: string, params: ScreenParams = {}) => {
      const canonicalTarget = canonicalScreenId(target);
      if (!canonicalTarget) return;
      setMenuOpen(false);
      router.push(screenHref(canonicalTarget, params));
    },
    [router],
  );

  const currentPath = screenPaths[screen];
  const persianGuide =
    supportLanguage === "fa" ? persianRouteGuide(currentPath, "en") : null;

  const sidebarContent = (
    <>
      <div className="navigation-brand-row">
        <a
          className="brand-mark"
          href="/"
          aria-label="English Automaticity — home"
        >
          <span aria-hidden="true" className="brand-icon" />
          <span className="brand-copy">
            <strong>English Automaticity</strong>
          </span>
        </a>
        {menuOpen ? (
          <Button
            aria-label="Close navigation"
            className="navigation-dismiss"
            onClick={closeMenu}
            size="icon"
            type="button"
            variant="ghost"
          >
            <X aria-hidden />
          </Button>
        ) : null}
      </div>
      <LearningNavigation
        language="en"
        current={currentPath}
        onNavigate={() => setMenuOpen(false)}
        onPinToggle={
          screen === "home" && menuOpen
            ? () => updateHomeMenuPin(true)
            : undefined
        }
      />
    </>
  );

  return (
    <div className="app-shell" data-screen={screen}>
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>

      {/* ── Sidebar ─────────────────────────────────────────────────────── */}
      {menuOpen ? (
        <div
          aria-label="English learning navigation"
          aria-modal="true"
          className="app-sidebar"
          data-open={true}
          id="english-menu-panel"
          ref={(node) => {
            sidebarRef.current = node;
          }}
          role="dialog"
        >
          {sidebarContent}
        </div>
      ) : (
        <aside
          className="app-sidebar"
          data-open={false}
          id="english-menu-panel"
          ref={(node) => {
            sidebarRef.current = node;
          }}
        >
          {sidebarContent}
        </aside>
      )}

      {menuOpen ? (
        <button
          aria-label="Close navigation"
          className="sidebar-scrim"
          onClick={closeMenu}
          tabIndex={-1}
          type="button"
        />
      ) : null}

      {/* ── Main ────────────────────────────────────────────────────────── */}
      <main className="app-main" id="main-content" tabIndex={-1}>
        <header className="app-topbar">
          <div className="flex min-w-0 items-center gap-3">
            <Button
              aria-controls={
                screen === "home" && homeMenuPinned
                  ? undefined
                  : "english-menu-panel"
              }
              aria-expanded={
                screen === "home" && homeMenuPinned ? undefined : menuOpen
              }
              aria-label={
                screen === "home" && homeMenuPinned
                  ? "Go to pinned menu"
                  : menuOpen
                    ? "Close navigation"
                    : "Open navigation"
              }
              className="mobile-menu"
              id="mobile-menu-trigger"
              onClick={() => {
                if (screen === "home" && homeMenuPinned) {
                  const menu = document.querySelector(
                    "[data-pinned-home-navigation]",
                  );
                  menu?.scrollIntoView({ block: "start" });
                  menu
                    ?.querySelector<HTMLAnchorElement>("a[href]")
                    ?.focus({ preventScroll: true });
                  return;
                }
                setMenuOpen((value) => !value);
              }}
              size="icon"
              variant="outline"
            >
              <Menu aria-hidden />
            </Button>
            <span className="topbar-screen-icon">
              <CurrentIcon aria-hidden className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="topbar-title truncate text-sm font-extrabold">
                {currentLabel}
              </p>
              <p className="truncate text-xs text-muted-foreground">
                {current.subtitle}
              </p>
            </div>
          </div>

          <div className="learner-actions">
            {persianGuide ? <PersianRouteHelp guide={persianGuide} /> : null}
            <details className="app-tools" name="learner-actions">
              <summary>Tools &amp; help</summary>
              <div className="app-tools-panel">
                <label className="flex w-full flex-col gap-2 rounded-xl border border-slate-200 p-3">
                  <span className="font-semibold">
                    Native language for explanations · زبان مادری
                  </span>
                  <select
                    className="min-h-11 rounded-lg border border-slate-300 bg-white px-3"
                    data-native-language-select=""
                    value={supportLanguage ?? "fa"}
                    onChange={(event) => {
                      const selected = event.currentTarget.value;
                      if (
                        selected !== "fa" &&
                        selected !== "en" &&
                        selected !== "de"
                      )
                        return;
                      if (!saveSupportLanguage("en", selected)) {
                        setLanguageSaveFailed(true);
                        return;
                      }
                      setLanguageSaveFailed(false);
                      setSupportLanguage(selected);
                      window.dispatchEvent(
                        new CustomEvent("automaticity:support-language", {
                          detail: { target: "en", language: selected },
                        }),
                      );
                    }}
                  >
                    <option value="fa">فارسی</option>
                    <option value="en">English</option>
                    <option value="de">Deutsch</option>
                  </select>
                </label>
                {languageSaveFailed ? (
                  <p role="status">
                    The explanation language could not be saved in this browser.
                  </p>
                ) : null}
                <ApiConnectionStatus baseUrl={state.settings.apiBaseUrl} />
                <NeuroReader
                  onOpenSettings={() => navigate("settings")}
                  onToggleReadingRuler={(enabled) =>
                    mutate((draft) => {
                      draft.settings.readingRuler = enabled;
                    })
                  }
                  settings={state.settings}
                />
                <UserGuideButton navigate={navigate} />
                <InstallAppControl />
              </div>
            </details>
          </div>
        </header>

        {/* ── Content ─────────────────────────────────────────────────── */}
        <div className="app-content" data-screen={screen}>
          {screen === "home" && homeMenuPinned ? (
            <section
              className="pinned-home-navigation"
              data-pinned-home-navigation=""
              aria-label="Pinned learning navigation"
            >
              <LearningNavigation
                language="en"
                current="/"
                onPinToggle={() => updateHomeMenuPin(false)}
                pinned
              />
            </section>
          ) : null}

          {screen === "home" ? <DashboardV2Screen /> : children}
        </div>

        <AppUpdateNotice />
      </main>
    </div>
  );
}
