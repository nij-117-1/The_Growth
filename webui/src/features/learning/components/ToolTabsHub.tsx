"use client";

/**
 * Shared shell for a Learning hub that groups related tools as tabs.
 * The active tab lives in the `?tool=` query so links and the back button work.
 * Wrap the page in <Suspense> because this reads the search params.
 */
import type { CSSProperties, ReactNode } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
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

  return (
    <div style={stickyTopStyle} className="mx-auto w-full max-w-7xl">
      <Tabs
        value={active}
        onValueChange={(value) => router.replace(`${basePath}?tool=${value}`, { scroll: false })}
        className="w-full"
      >
        <div
          className={cn(
            "-mt-14 sticky top-(--navbar-height) z-40 border-b border-border/60 bg-background/90 py-2 backdrop-blur"
          )}
        >
          <TabsList className="h-9 w-full flex-wrap max-sm:h-11 max-sm:justify-start max-sm:overflow-x-auto">
            {tabs.map((tab) => (
              <TabsTrigger key={tab.value} value={tab.value} className="max-sm:h-10 max-sm:flex-none max-sm:px-4">
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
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
