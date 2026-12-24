import type { onlineResources } from "@grammar/content";

type Resource = (typeof onlineResources)[number];

// Filter the source entries before grouping. A single destination can serve
// multiple skills and levels, but only some pairs are present in the catalog.
export function resourceDirectory(
  resources: readonly Resource[],
  skill = "All",
  level = "All",
  search = "",
) {
  const query = search.trim().toLowerCase();
  const byUrl = new Map<string, [Resource, ...Resource[]]>();
  for (const resource of resources) {
    if (skill !== "All" && skill !== resource.skill) continue;
    if (level !== "All" && level !== resource.level) continue;
    const text = [
      resource.title,
      resource.provider,
      resource.skill,
      resource.level,
    ].join(" ");
    if (query && !text.toLowerCase().includes(query)) continue;
    const entries = byUrl.get(resource.url);
    if (entries) entries.push(resource);
    else byUrl.set(resource.url, [resource]);
  }
  return Array.from(byUrl.values(), (entries) => {
    const first = entries[0];
    const skills = [...new Set(entries.map((r) => r.skill))].join(" & ");
    const levels = [...new Set(entries.map((r) => r.level))].join(" · ");
    return {
      ...first,
      title: entries.every((r) => r.title === first.title)
        ? first.title
        : `${skills} lessons and exercises`,
      skill: skills,
      level: levels,
    };
  });
}
