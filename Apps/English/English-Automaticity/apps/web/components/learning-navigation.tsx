import {
  BookOpen,
  MessagesSquare,
  ChartNoAxesCombined,
  ChevronDown,
  House,
  Library,
  Pin,
  Play,
  Settings,
} from "lucide-react";

import { navigationConfig } from "./navigation-config";

const isAssistance = (href: string) =>
  href === "/support" || href === "/privacy";

/** Shared route presentation only; existing exercise and storage logic stays in its app. */
export function LearningNavigation({
  language,
  current,
  onNavigate,
  onPinToggle,
  pinned = false,
}: {
  language: "en" | "de";
  current: string;
  onNavigate?: () => void;
  onPinToggle?: (() => void) | undefined;
  pinned?: boolean;
}) {
  const config = navigationConfig[language];
  const main = config.main;
  const more = config.more.filter((item) => !isAssistance(item.href));
  const assistance = config.more.filter((item) => isAssistance(item.href));
  const en = language === "en";
  return (
    <nav
      className="learning-navigation"
      aria-label={en ? "Learning navigation" : "Lernnavigation"}
      data-no-context-help=""
    >
      <div className="ln-heading">
        <p className="ln-label">{en ? "Your learning" : "Dein Lernen"}</p>
        {onPinToggle ? (
          <button
            aria-label={
              en
                ? pinned
                  ? "Unpin menu from Home"
                  : "Pin menu to Home"
                : pinned
                  ? "Menü von Start lösen"
                  : "Menü auf Start anheften"
            }
            aria-pressed={pinned}
            className="ln-pin"
            data-no-context-help=""
            data-pin-home-menu={pinned ? undefined : ""}
            data-unpin-home-menu={pinned ? "" : undefined}
            onClick={onPinToggle}
            type="button"
          >
            <Pin aria-hidden="true" />
          </button>
        ) : null}
      </div>
      <ul>
        {main.map((item) => (
          <li key={item.href}>
            <a
              href={item.href}
              aria-current={current === item.href ? "page" : undefined}
              onClick={onNavigate}
            >
              {item.icon === "⌂" && <House aria-hidden="true" />}
              {item.icon === "▶" && <Play aria-hidden="true" />}
              {item.icon === "▣" && <BookOpen aria-hidden="true" />}
              {item.icon === "▢" && <MessagesSquare aria-hidden="true" />}
              {item.icon === "◷" && <ChartNoAxesCombined aria-hidden="true" />}
              <span>{item.label}</span>
            </a>
          </li>
        ))}
      </ul>
      <details
        className="ln-more"
        open={more.some((item) => current === item.href) || undefined}
      >
        <summary>
          <Library aria-hidden="true" />
          <span>{en ? "All learning tools" : "Alle Lernwerkzeuge"}</span>
          <ChevronDown aria-hidden="true" />
        </summary>
        <ul>
          {more.map((item) => (
            <li key={item.href}>
              <a
                href={item.href}
                aria-current={current === item.href ? "page" : undefined}
                onClick={onNavigate}
              >
                {item.label}
              </a>
            </li>
          ))}
        </ul>
      </details>
      <a
        className="ln-settings"
        href={config.settings}
        aria-current={current === config.settings ? "page" : undefined}
        onClick={onNavigate}
      >
        <Settings aria-hidden="true" />
        <span>{en ? "Settings" : "Einstellungen"}</span>
      </a>
      <div className="nav-assistance">
        {assistance.map((item) => (
          <a
            href={item.href}
            key={item.href}
            aria-current={current === item.href ? "page" : undefined}
            onClick={onNavigate}
          >
            {item.label}
          </a>
        ))}
      </div>
    </nav>
  );
}
