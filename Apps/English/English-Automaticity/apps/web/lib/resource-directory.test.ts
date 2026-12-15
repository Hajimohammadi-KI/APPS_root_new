import { expect, test } from "bun:test";
import { onlineResources } from "@grammar/content";
import { resourceDirectory } from "./resource-directory";

test("one card per destination keeps all original levels and skills searchable", () => {
  const all = resourceDirectory(onlineResources);
  const links = [...new Set(onlineResources.map((item) => item.url))];
  expect(all.map((item) => item.url)).toEqual(links);
  for (const resource of onlineResources) {
    const matches = resourceDirectory(
      onlineResources,
      resource.skill,
      resource.level,
      resource.title,
    );
    expect(matches.filter((row) => row.url === resource.url)).toHaveLength(1);
  }
  expect(resourceDirectory(onlineResources, "IELTS")).toHaveLength(1);
  expect(
    resourceDirectory(onlineResources, "Writing", "A1", "listening"),
  ).toEqual([]);
  expect(resourceDirectory(onlineResources, "Grammar", "A2")).toEqual([]);
});
