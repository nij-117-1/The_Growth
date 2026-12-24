"use client";

/**
 * Shared shell for a Learning hub that groups related tools as tabs.
 * The active tab lives in the `?tool=` query so links and the back button work.
 * Wrap the page in <Suspense> because this reads the search params.
 */
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { hasMountedSessionWork } from "@/features/sessions/components/tool-sessions";
import { cn } from "@/lib/utils";

export interface HubTab {
  value: string;
  label: string;
  content: ReactNode;
}

const stickyTopStyle = {
  "--sticky-top": "calc(var(--navbar-height, 4rem) + 4.5rem)",
} as CSSProperties;

interface ToolTabsHubProps {
  basePath: string;
  tabs: HubTab[];
}

export function ToolTabsHub({ basePath, tabs }: ToolTabsHubProps) {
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
    <div style={stickyTopStyle} className="mx-auto w-full max-w-7xl">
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
        <div
          className={cn(
            "-mt-4 sm:-mt-6 sticky top-(--navbar-height) z-40 border-b border-border/60 bg-background/90 py-2 backdrop-blur"
          )}
        >
          <div className="relative">
            <TabsList
              ref={listRef}
              className="h-9 w-full flex-wrap max-md:h-[3.25rem]! max-md:flex-nowrap max-md:justify-start max-md:overflow-x-auto"
            >
              {tabs.map((tab) => (
                <TabsTrigger key={tab.value} value={tab.value} className="max-md:h-11 max-md:flex-none max-md:px-4">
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
        {tabs.map((tab) => (
          <TabsContent key={tab.value} value={tab.value} className="pt-4">
            {tab.content}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
