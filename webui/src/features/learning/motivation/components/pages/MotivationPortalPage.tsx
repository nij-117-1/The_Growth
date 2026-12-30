"use client";

import type { CSSProperties } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { MotivationQuotePage } from "./MotivationQuotePage";
import { ReflectionPage } from "./ReflectionPage";

const TOOL_TABS = ["quote", "reflect"] as const;
type ToolTab = (typeof TOOL_TABS)[number];

function isToolTab(value: string | null): value is ToolTab {
  return value !== null && (TOOL_TABS as readonly string[]).includes(value);
}

const stickyTopStyle = {
  "--sticky-top": "calc(var(--navbar-height, 4rem) + 4.5rem)",
} as CSSProperties;

const LAYOUT_TOP_PADDING = "-mt-14";

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the Quote and Reflect tabs keep one
// shared tab bar, and each empty state now shows a concrete example of what the result looks like,
// so the first visit explains the page. Quote results can be saved to notes like reflections.
export function MotivationPortalPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const active = isToolTab(searchParams.get("tool"))
    ? searchParams.get("tool")!
    : "quote";

  return (
    <div style={stickyTopStyle} className="mx-auto w-full max-w-7xl">
      <Tabs
        value={active}
        onValueChange={(value) =>
          router.replace(`/personal/motivation?tool=${value}`, { scroll: false })
        }
        className="w-full"
      >
        <div
          className={cn(
            LAYOUT_TOP_PADDING,
            "max-md:-mt-6",
            "sticky top-(--navbar-height) z-40 border-b border-border/60 bg-background/90 py-2 backdrop-blur"
          )}
        >
          <TabsList className="h-9 w-full max-md:h-auto! max-md:justify-start max-md:overflow-x-auto">
            <TabsTrigger value="quote" className="max-md:h-11 max-md:px-4">
              Quote
            </TabsTrigger>
            <TabsTrigger value="reflect" className="max-md:h-11 max-md:px-4">
              Reflect
            </TabsTrigger>
          </TabsList>
        </div>
        {/* Controls scroll clear of the sticky tab bar when focus moves to them (WCAG 2.4.11). */}
        <TabsContent
          value="quote"
          className="pt-4 [&_button]:scroll-mt-(--sticky-top) [&_input]:scroll-mt-(--sticky-top) [&_textarea]:scroll-mt-(--sticky-top)"
        >
          <MotivationQuotePage />
        </TabsContent>
        <TabsContent
          value="reflect"
          className="pt-4 [&_button]:scroll-mt-(--sticky-top) [&_input]:scroll-mt-(--sticky-top) [&_textarea]:scroll-mt-(--sticky-top)"
        >
          <ReflectionPage />
        </TabsContent>
      </Tabs>
    </div>
  );
}