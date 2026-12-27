import type { Language } from "./contracts";
import type { CurriculumPack } from "./curriculum";

// Share one page-local promise between the history import, lesson path and
// progress views. Keep separate languages and retry a rejected download.
// Isolate tabs and release the cached promise when its page disappears.
// Non-browser callers must not retain one request's data for another.
type PageCatalogs = Map<Language, Promise<CurriculumPack>>;
const windows = new WeakMap<Window, PageCatalogs>();
function pageCatalogs(): PageCatalogs {
  if (typeof window === "undefined") return new Map();
  const cached = windows.get(window);
  if (cached) return cached;
  const page: PageCatalogs = new Map();
  windows.set(window, page);
  return page;
}
export function loadCurriculumPack(
  language: Language,
): Promise<CurriculumPack> {
  // Resolve the scope once. A late failure must clear only its own page.
  const packs = pageCatalogs();
  let pending = packs.get(language);
  if (!pending) {
    pending = fetch(`/learning-core/curriculum-${language}.json`).then(
      async (response) => {
        if (!response.ok) throw new Error("Catalog unavailable");
        const value = (await response.json()) as CurriculumPack;
        if (value.language !== language || !Array.isArray(value.units))
          throw new Error("Invalid catalog");
        return value;
      },
    );
    // A failed download is tried again by the next caller.
    pending.catch(() => packs.delete(language));
    packs.set(language, pending);
  }
  return pending;
}
