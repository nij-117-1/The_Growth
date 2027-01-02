"use client";

/**
 * Shared shell for a Learning hub that groups related tools as tabs.
 * The active tab lives in the `?tool=` query so links and the back button work.
 * Wrap the page in <Suspense> because this reads the search params.
 *
 * Pass `title` for the page header style: the title and the active tab's description on the left, a
 * compact switcher on the right, and no sticky bar. The tab content then has no heading of its own.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import type { LucideIcon } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { hasMountedSessionWork } from "@/features/sessions/components/tool-sessions";
import { cn } from "@/lib/utils";

export interface HubTab {
  value: string;
  label: string;
  content: ReactNode;
  /** Page header style only. */
  icon?: LucideIcon;
  description?: string;
}

const stickyTopStyle = {
  "--sticky-top": "calc(var(--navbar-height, 4rem) + 4.5rem)",
} as CSSProperties;

interface ToolTabsHubProps {
  basePath: string;
  tabs: HubTab[];
  /** Turns on the page header style. */
  title?: string;
  /** Heading level of the title. Use h2 under a page that already has its own h1. Default h1. */
  titleLevel?: "h1" | "h2";
}

export function ToolTabsHub({ basePath, tabs, title, titleLevel = "h1" }: ToolTabsHubProps) {
  const TitleTag = titleLevel;
  const router = useRouter();
  const requested = useSearchParams().get("tool");
  const active = tabs.some((tab) => tab.value === requested) ? requested! : tabs[0].value;

  // On phones the tab row scrolls sideways. Show a fade on the right edge only while
  // there are more tabs off-screen, so the cue never covers a tab that already fits.
  const listRef = useRef<HTMLDivElement>(null);
  const [moreToRight, setMoreToRight] = useState(false);
  const [moreToLeft, setMoreToLeft] = useState(false);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const update = () => {
      setMoreToRight(el.scrollWidth - el.scrollLeft - el.clientWidth > 2);
      setMoreToLeft(el.scrollLeft > 2);
    };
    // ResizeObserver fires once after observe(), so the first measurement is not synchronous.
    const observer = new ResizeObserver(update);
    observer.observe(el);
    el.addEventListener("scroll", update, { passive: true });
    return () => {
      observer.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, [tabs.length]);

  // A deep link can select a tab that is off-screen. Move only the tab row, never the page.
  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const reveal = () => {
      const tab = el.querySelector<HTMLElement>('[role="tab"][aria-selected="true"]');
      if (!tab) return;
      const row = el.getBoundingClientRect();
      const box = tab.getBoundingClientRect();
      // Leave room for the edge fade.
      if (box.left < row.left + 32) el.scrollLeft -= row.left + 32 - box.left;
      else if (box.right > row.right - 32) el.scrollLeft += box.right - (row.right - 32);
    };
    // Fires once after observe(), and again if the row changes size (fonts, rotation).
    const observer = new ResizeObserver(reveal);
    observer.observe(el);
    return () => observer.disconnect();
  }, [active, tabs.length]);

  return (
    <div style={title ? undefined : stickyTopStyle} className={cn("mx-auto w-full", title ? "max-w-5xl" : "max-w-7xl")}>
      <Tabs
        value={active}
        onValueChange={(value) => {
          // Switching unmounts the tab, and an answer still being written would not reach its conversation.
          if (
            hasMountedSessionWork() &&
            !window.confirm("An answer is still being generated and may be lost if you leave this tab. Switch anyway?")
          ) {
            return;
          }
          router.replace(`${basePath}?tool=${value}`, { scroll: false });
        }}
        className="w-full"
      >
        {title ? (
          <header className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            {/* Phones: the navbar already names the page. */}
            <div className="min-w-0 space-y-1">
              <TitleTag className="text-2xl font-bold tracking-tight max-sm:sr-only">{title}</TitleTag>
              <p className="text-sm text-muted-foreground">{tabs.find((tab) => tab.value === active)?.description}</p>
            </div>
            <TabsList className="grid h-13! w-full shrink-0 auto-cols-fr grid-flow-col gap-1 rounded-xl border border-border bg-muted/50 p-1 max-sm:order-first sm:h-11! sm:w-auto">
              {tabs.map(({ value, label, icon: Icon }) => (
                <TabsTrigger
                  key={value}
                  value={value}
                  className="h-full gap-2 rounded-lg px-4 data-active:border-primary/30 data-active:bg-card data-active:font-semibold dark:data-active:border-primary/40 dark:data-active:bg-primary/15 [&[data-state=active]_svg]:text-primary"
                >
                  {Icon && <Icon aria-hidden />}
                  {label}
                </TabsTrigger>
              ))}
            </TabsList>
          </header>
        ) : (
          <div
            className={cn(
              "-mt-4 sm:-mt-6 sticky top-(--navbar-height) z-40 border-b border-border/60 bg-background/90 py-2 backdrop-blur"
            )}
          >
            <div className="relative">
              <TabsList
                ref={listRef}
                className="h-10! w-full flex-wrap gap-1 rounded-xl border border-border bg-muted/50 p-1 max-md:h-[3.375rem]! max-md:flex-nowrap max-md:justify-start max-md:overflow-x-auto md:w-fit"
              >
                {tabs.map((tab) => (
                  <TabsTrigger key={tab.value} value={tab.value} className="h-full rounded-lg px-4 data-active:border-primary/30 data-active:bg-card data-active:font-semibold md:flex-none dark:data-active:border-primary/40 dark:data-active:bg-primary/15 max-md:h-11 max-md:flex-none">
                    {tab.label}
                  </TabsTrigger>
                ))}
              </TabsList>
              {moreToLeft && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-linear-to-r from-background to-transparent md:hidden"
                />
              )}
              {moreToRight && (
                <span
                  aria-hidden
                  className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-background to-transparent md:hidden"
                />
              )}
            </div>
          </div>
        )}
        {tabs.map((tab) => (
          <TabsContent key={tab.value} value={tab.value} className={title ? "pt-5" : "pt-4"}>
            {tab.content}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
