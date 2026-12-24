"use client";

import * as React from "react";
import { ExternalLink } from "lucide-react";
import { onlineResources } from "@grammar/content";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeading } from "@/components/ui/page-heading";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { resourceDirectory } from "@/lib/resource-directory";
import { pdfReaderHrefForResource } from "@/lib/pdf-reader-link";

export function ResourcesScreen() {
  const [skill, setSkill] = React.useState("All");
  const [levelsBySkill, setLevelsBySkill] = React.useState<
    Record<string, string>
  >({});
  const [search, setSearch] = React.useState("");
  const skills = ["All", ...new Set(onlineResources.map((item) => item.skill))];
  const levels = [
    "All",
    ...new Set(
      onlineResources
        .filter((item) => skill === "All" || item.skill === skill)
        .map((item) => item.level),
    ),
  ];
  const level = levelsBySkill[skill] ?? "All";

  function changeSkill(next: string) {
    if (
      !levelsBySkill[next] &&
      onlineResources.some(
        (item) =>
          (next === "All" || item.skill === next) && item.level === level,
      )
    ) {
      setLevelsBySkill((previous) => ({ ...previous, [next]: level }));
    }
    setSkill(next);
  }
  const rows = resourceDirectory(onlineResources, skill, level, search);

  return (
    <div className="page-stack">
      <PageHeading
        actions={
          <Badge>
            {rows.length} {rows.length === 1 ? "resource" : "resources"}
          </Badge>
        }
        description="Find lessons and exam practice by skill, level or provider."
        title="Learning resources"
      />
      <Card>
        <CardContent className="pt-5">
          <div className="grid gap-3 md:grid-cols-3">
            <div className="field-stack">
              <Label htmlFor="resource-search">Search resources</Label>
              <Input
                autoComplete="off"
                id="resource-search"
                name="resource-search"
                onChange={(event) => setSearch(event.target.value)}
                placeholder="writing, IELTS, B2…"
                type="search"
                value={search}
              />
            </div>
            <div className="field-stack">
              <Label htmlFor="resource-skill">Skill</Label>
              <Select
                id="resource-skill"
                name="resource-skill"
                onChange={(event) => changeSkill(event.target.value)}
                value={skill}
              >
                {skills.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </Select>
            </div>
            <div className="field-stack">
              <Label htmlFor="resource-level">Level</Label>
              <Select
                id="resource-level"
                name="resource-level"
                onChange={(event) =>
                  setLevelsBySkill({
                    ...levelsBySkill,
                    [skill]: event.target.value,
                  })
                }
                value={level}
              >
                {levels.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>
      <Accordion className="grid gap-3" type="multiple">
        {rows.map((resource) => {
          const readerHref = pdfReaderHrefForResource({
            sourceUrl: resource.url,
            name: resource.title,
            focus: `${resource.skill}: ${resource.title}`,
            context: `English ${resource.level} · ${resource.provider}`,
          });
          const openHref = readerHref || resource.url;
          return (
            <AccordionItem
              className="resource-card overflow-hidden rounded-2xl border bg-card shadow-sm transition-[border-color,box-shadow] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] data-[state=open]:border-primary/35 data-[state=open]:shadow-md"
              key={resource.url}
              value={resource.url}
            >
              <AccordionTrigger className="min-h-20 gap-4 px-4 py-4 text-left hover:no-underline sm:px-5">
                <span className="min-w-0 flex-1">
                  <span className="block text-base font-extrabold leading-6 text-foreground sm:text-lg">
                    {resource.title}
                  </span>
                  <span className="mt-2 flex flex-wrap gap-2">
                    <Badge
                      className="pointer-events-none"
                      variant={
                        resource.provider === "Test-English"
                          ? "default"
                          : "warning"
                      }
                    >
                      {resource.provider}
                    </Badge>
                    <Badge className="pointer-events-none" variant="secondary">
                      {resource.level}
                    </Badge>
                    <Badge className="pointer-events-none" variant="success">
                      {resource.skill}
                    </Badge>
                  </span>
                </span>
              </AccordionTrigger>
              <AccordionContent className="border-t bg-muted/25 px-4 py-4 sm:px-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <p className="max-w-2xl text-sm leading-6 text-muted-foreground">
                    {readerHref
                      ? "Open this PDF in the shared reader."
                      : "Open the provider’s website in a new tab. Some collections cover several levels."}
                  </p>
                  <Badge className="w-fit shrink-0" variant="secondary">
                    External resource
                  </Badge>
                </div>
                <Button asChild className="mt-4 w-full sm:w-auto">
                  <a
                    href={openHref}
                    rel={readerHref ? undefined : "noreferrer"}
                    target={readerHref ? undefined : "_blank"}
                    title={
                      readerHref
                        ? "Normal click: open here. Right-click: open in a new tab or window."
                        : undefined
                    }
                  >
                    {readerHref ? "Open PDF" : "Open resource"}
                    <ExternalLink aria-hidden className="size-4" />
                  </a>
                </Button>
              </AccordionContent>
            </AccordionItem>
          );
        })}
      </Accordion>
      {rows.length === 0 ? (
        <Card>
          <CardContent className="pt-5 text-sm text-muted-foreground">
            <p role="status">No resources match the current filters.</p>
            <Button
              className="mt-3"
              type="button"
              variant="outline"
              onClick={() => {
                setSearch("");
                setSkill("All");
                setLevelsBySkill({});
              }}
            >
              Clear filters
            </Button>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
