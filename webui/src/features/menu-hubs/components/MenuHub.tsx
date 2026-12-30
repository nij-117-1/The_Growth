"use client";
// src/features/menu-hubs/components/MenuHub.tsx

// Adopted design (design-lab, 2026-12-30). Differs on purpose: every menu hub gets the same search and group
// filter (Practice had it alone), apps are list rows with a one-line description on phones instead of small
// icon tiles, "Pick up again" shows the three apps last opened from any hub, and the group names are the
// only section headings. Touch targets are 44px on phones; no sideways scrolling.

import Link from "next/link";
import type { ReactNode } from "react";
import { useRef, useState, useSyncExternalStore } from "react";
import { ChevronRight, Search, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { countLabel, matchesHubItem, parseRecent, queryWords, recentItems, rememberRecent } from "@/features/menu-hubs/lib/hub-items";
import type { HubGroup, HubItem } from "@/features/menu-hubs/lib/hub-types";

const ALL = "all";
const RECENT_KEY = "menu-hubs.recent.v1";
const RECENT_EVENT = "menu-hubs-recent";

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

/** Remembers an app opened from any hub. Storage blocked: the hub works without the recent row. */
function rememberOpened(href: string) {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify(rememberRecent(readRecent(), href)));
    window.dispatchEvent(new Event(RECENT_EVENT));
  } catch {
    // Nothing to do: the link still opens the app.
  }
}

function AppRow({ item }: { item: HubItem }) {
  return (
    <Link
      href={item.href}
      onClick={() => rememberOpened(item.href)}
      className="group flex min-h-16 items-center gap-3 rounded-xl border border-border bg-card p-3 outline-none transition-colors hover:border-primary/40 hover:bg-accent/40 focus-visible:ring-2 focus-visible:ring-ring"
    >
      <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
        {item.icon}
      </span>
      <span className="min-w-0 flex-1">
        <h3 className="text-sm font-semibold break-words group-hover:text-primary">{item.title}</h3>
        {item.description && (
          <span className="block line-clamp-2 text-sm text-muted-foreground max-sm:line-clamp-1">{item.description}</span>
        )}
      </span>
      <ChevronRight aria-hidden="true" className="size-4 shrink-0 text-muted-foreground motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
    </Link>
  );
}

function AppList({ items }: { items: HubItem[] }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2 sm:gap-3 xl:grid-cols-3">
      {items.map((item) => (
        <li key={item.id} className="min-w-0">
          <AppRow item={item} />
        </li>
      ))}
    </ul>
  );
}

export interface MenuHubProps {
  /** Used in element ids, so it must be unique on the page. */
  hubId: string;
  groups: HubGroup[];
  /** The singular noun for the apps here, for example "tool" or "app". */
  noun?: string;
  /** Only needed when the plural is not noun + "s". */
  plural?: string;
  searchLabel: string;
  placeholder: string;
  /** A search example for the no-match message, such as "salary" or "quiz". */
  searchExample: string;
  /** Shown when this hub has no apps at all. */
  emptyState?: ReactNode;
}

export function MenuHub({ hubId, groups, noun = "app", plural = `${noun}s`, searchLabel, placeholder, searchExample, emptyState }: MenuHubProps) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState(ALL);
  const recentRaw = useSyncExternalStore(subscribeRecent, readRecent, () => "");
  const resultsRef = useRef<HTMLDivElement>(null);

  /** Phones: the search and filters stay on screen, so after a change show the list from its start. */
  function showListStart() {
    if (!window.matchMedia("(max-width: 767.98px)").matches) return;
    window.requestAnimationFrame(() => {
      const el = resultsRef.current;
      if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start" });
    });
  }

  const words = queryWords(query);
  // A search looks everywhere, so it is never emptied by a group chosen earlier.
  const activeFilter = words.length ? ALL : filter;
  const visible = groups
    .filter((group) => activeFilter === ALL || group.id === activeFilter)
    .map((group) => ({ ...group, items: group.items.filter((item) => matchesHubItem(item, group.label, words)) }))
    .filter((group) => group.items.length > 0);
  const count = visible.reduce((total, group) => total + group.items.length, 0);
  const totalCount = groups.reduce((total, group) => total + group.items.length, 0);

  const recent =
    !words.length && activeFilter === ALL ? recentItems(groups.flatMap((group) => group.items), parseRecent(recentRaw)) : [];

  return (
    <div className="space-y-6">
      <div className="space-y-3 max-md:sticky max-md:top-[var(--sticky-top,var(--navbar-height,4rem))] max-md:z-10 max-md:-mx-4 max-md:space-y-2 max-md:border-b max-md:border-border max-md:bg-background max-md:px-4 max-md:py-2">
        <div className="relative max-w-xl">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            aria-label={searchLabel}
            placeholder={placeholder}
            className="h-11 pl-9"
          />
        </div>
        {groups.length > 1 && (
          <div
            role="group"
            aria-label="Show a group"
            className="flex flex-wrap gap-2 max-md:-mx-4 max-md:flex-nowrap max-md:overflow-x-auto max-md:px-4 max-md:py-1 max-md:[scrollbar-width:none] max-md:[mask-image:linear-gradient(to_right,black_calc(100%-2rem),transparent)]"
          >
            {[{ id: ALL, label: "All" }, ...groups].map((item) => (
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
        )}
      </div>

      {totalCount > 0 && (
        <p role="status" className="text-sm text-muted-foreground">
          {words.length ? `${countLabel(count, noun, plural)} found` : countLabel(totalCount, noun, plural)}
        </p>
      )}

      <div ref={resultsRef} aria-hidden="true" className="!mt-0 scroll-mt-[calc(var(--sticky-top,var(--navbar-height,4rem))+7.5rem)] md:hidden" />

      {recent.length > 0 && (
        <section aria-labelledby={`${hubId}-recent`} className="space-y-3">
          <h2 id={`${hubId}-recent`} className="text-base font-semibold">
            Pick up again
          </h2>
          <AppList items={recent} />
        </section>
      )}

      {visible.map((group) => (
        <section key={group.id} aria-labelledby={`${hubId}-${group.id}`} className="space-y-3">
          <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-border pb-2">
            <h2 id={`${hubId}-${group.id}`} className="text-lg font-semibold">
              {group.label}
            </h2>
            <span className="text-sm text-muted-foreground">{countLabel(group.items.length, noun, plural)}</span>
          </div>
          <AppList items={group.items} />
        </section>
      ))}

      {count === 0 &&
        (words.length > 0 ? (
          <div className="space-y-3 rounded-xl border border-dashed border-border p-6 text-center">
            <SearchX className="mx-auto size-6 text-muted-foreground" aria-hidden="true" />
            <p className="text-sm">
              No {noun} matches “{query.trim()}”. Try a simpler word, such as “{searchExample}”.
            </p>
            <Button type="button" variant="outline" className="h-11 sm:h-9" onClick={() => setQuery("")}>
              Show all {plural}
            </Button>
          </div>
        ) : (
          emptyState
        ))}
    </div>
  );
}
