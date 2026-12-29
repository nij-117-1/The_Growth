// src/features/practice/hub/PracticePicker.tsx
/**
 * Chooser for the Practice page: search by goal, filter by group, and reopen recent tools.
 * Tools and groups come from practiceSections, so it always matches the sidebar.
 */
"use client";

import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { practiceSections } from "@/features/practice/lib/practice-sections";
import { cn } from "@/lib/utils";

/** Extra words people search for that a tool's title and description may not contain. */
const KEYWORDS: Record<string, string> = {
  "clarity-trainer": "concise clear rambling meeting update",
  "executive-eq": "boss manager difficult conversation tact stakeholder",
  "joke-coach": "humour humor funny",
  "flattery-trainer": "compliment praise appreciate charm rapport",
  negotiation: "salary raise price deal bargain",
  "confidence-builder": "shy anxiety nervous fear boundary boundaries",
  extempore: "presentation public speaking impromptu story stories",
  debate: "argue argument persuade",
  interview: "job hiring career",
  mcq: "quiz test exam revise multiple choice",
  theoretical: "exam written answer quiz",
  "expert-answer": "model answer example",
  "solve-mcq": "multiple choice help",
  grader: "score mark check my answer feedback",
  puzzle: "logic brain",
  riddle: "logic brain",
  battleground: "strategy pressure decision",
  "foresight-trainer": "consequences planning decision",
  "cross-examine": "liar lie interrogation witness spy",
  deduction: "deduction evidence reasoning detective",
  "guess-game": "questions deduction fun",
  "observation-trainer": "attention detail memory picture",
  simulator: "role play scenario environment",
  "practice-log": "timer streak habit sport music",
  "visual-feedback": "drawing posture stance photo",
  "daily-task": "today karate music guitar drawing language habit",
  "martial-arts": "boxing fight punch footwork sport solo",
};

const ALL = "all";
const RECENT_KEY = "practice.recent.v1";
const RECENT_MAX = 3;
const RECENT_EVENT = "practice-recent";
const allTools = practiceSections.flatMap((section) => section.tools);

function readRecent(): string {
  try {
    return localStorage.getItem(RECENT_KEY) ?? "";
  } catch {
    return "";
  }
}

function subscribeRecent(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(RECENT_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(RECENT_EVENT, onChange);
  };
}

const PHONE_QUERY = "(max-width: 639.98px)";

function subscribePhone(onChange: () => void) {
  const media = window.matchMedia(PHONE_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function rememberTool(id: string) {
  try {
    const next = [id, ...readRecent().split(",").filter((item) => item && item !== id)].slice(0, RECENT_MAX);
    localStorage.setItem(RECENT_KEY, next.join(","));
    window.dispatchEvent(new Event(RECENT_EVENT));
  } catch {
    // Storage blocked: the page works without the recent list.
  }
}

/** Every word of the query must appear somewhere in the tool's title, description, group, or keywords. */
function matches(tool: LearningTool, group: string, words: string[]) {
  const text = `${tool.title} ${tool.shortTitle} ${tool.description} ${group} ${KEYWORDS[tool.id] ?? ""}`.toLowerCase();
  return words.every((word) => text.includes(word));
}

function ToolRow({ tool }: { tool: LearningTool }) {
  const Icon = tool.icon;
  return (
    <li>
      <Link
        href={tool.href}
        onClick={() => rememberTool(tool.id)}
        className="flex h-full min-h-16 items-start gap-3 rounded-lg border border-border bg-card p-3 outline-none transition-colors hover:border-primary/40 hover:bg-accent/50 focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span aria-hidden className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br", tool.accent)}>
          <Icon className="h-5 w-5" />
        </span>
        <span className="min-w-0">
          <span className="block text-sm font-semibold">{tool.title}</span>
          <span className="line-clamp-2 text-sm text-muted-foreground">{tool.description}</span>
        </span>
      </Link>
    </li>
  );
}

function ToolGroup({ id, label, tools }: { id: string; label: string; tools: LearningTool[] }) {
  return (
    <section aria-labelledby={`${id}-heading`} className="space-y-3">
      <h2 id={`${id}-heading`} className="text-base font-semibold">
        {label}
      </h2>
      <ul className="grid gap-2 sm:grid-cols-2 sm:gap-3 xl:grid-cols-3">
        {tools.map((tool) => (
          <ToolRow key={tool.id} tool={tool} />
        ))}
      </ul>
    </section>
  );
}

export function PracticePicker() {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(ALL);
  const recentRaw = useSyncExternalStore(subscribeRecent, readRecent, () => "");
  // The long placeholder is cut off on a phone.
  const phone = useSyncExternalStore(subscribePhone, () => window.matchMedia(PHONE_QUERY).matches, () => false);
  const resultsRef = useRef<HTMLDivElement>(null);

  /** Phones: the filters stay on screen, so after a change show the list from its start. */
  function showListStart() {
    if (!window.matchMedia("(max-width: 767.98px)").matches) return;
    window.requestAnimationFrame(() => {
      const el = resultsRef.current;
      if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
    });
  }

  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  // A search looks everywhere, so it is never emptied by a group chosen earlier.
  const activeFilter = words.length ? ALL : filter;
  const groups = practiceSections
    .filter((section) => activeFilter === ALL || section.id === activeFilter)
    .map((section) => ({
      id: section.id,
      label: section.label ?? section.id,
      tools: section.tools.filter((tool) => matches(tool, section.label ?? "", words)),
    }))
    .filter((group) => group.tools.length > 0);
  const count = groups.reduce((total, group) => total + group.tools.length, 0);

  const recent =
    !words.length && activeFilter === ALL
      ? recentRaw
          .split(",")
          .map((id) => allTools.find((tool) => tool.id === id))
          .filter((tool): tool is LearningTool => Boolean(tool))
      : [];

  return (
    <div className="space-y-6">
      <div className="space-y-3 max-md:sticky max-md:top-[var(--sticky-top,var(--navbar-height,4rem))] max-md:z-10 max-md:-mx-4 max-md:space-y-2 max-md:border-b max-md:border-border max-md:bg-background max-md:px-4 max-md:py-2">
        <div className="relative max-w-xl">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label="Search practice tools"
            placeholder={phone ? "Search, e.g. salary or quiz" : "What do you want to practise? e.g. salary, interview, quiz"}
            className="h-11 pl-9"
          />
        </div>
        <div
          role="group"
          aria-label="Show a group"
          className="flex flex-wrap gap-2 max-md:-mx-4 max-md:flex-nowrap max-md:overflow-x-auto max-md:px-4 max-md:py-1 max-md:[scrollbar-width:none] max-md:[mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)]"
        >
          {[{ id: ALL, label: "All" }, ...practiceSections].map((item) => (
            <Button
              key={item.id}
              type="button"
              variant="outline"
              aria-pressed={activeFilter === item.id}
              onClick={() => {
                setFilter(item.id);
                setQuery("");
                showListStart();
              }}
              className="h-11 rounded-full px-4 max-md:shrink-0 aria-pressed:border-primary aria-pressed:bg-primary/10 aria-pressed:text-primary sm:h-9"
            >
              {item.label}
            </Button>
          ))}
        </div>
      </div>

      <p role="status" className="sr-only">
        {words.length ? `${count} ${count === 1 ? "tool" : "tools"} found` : ""}
      </p>

      <div ref={resultsRef} aria-hidden className="!mt-0 scroll-mt-[calc(var(--sticky-top,var(--navbar-height,4rem))+7.5rem)] md:hidden" />

      {recent.length > 0 && <ToolGroup id="recent" label="Pick up again" tools={recent} />}

      {groups.map((group) => (
        <ToolGroup key={group.id} {...group} />
      ))}

      {count === 0 && (
        <div className="space-y-3 rounded-lg border border-dashed border-border p-6 text-center">
          <p className="text-sm">No tool matches “{query.trim()}”. Try a simpler word, such as “speak” or “quiz”.</p>
          <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={() => setQuery("")}>
            Show all tools
          </Button>
        </div>
      )}
    </div>
  );
}
