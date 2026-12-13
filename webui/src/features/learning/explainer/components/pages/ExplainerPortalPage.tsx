// src/features/learning/explainer/components/pages/ExplainerPortalPage.tsx
/**
 * Single tabbed workspace for every Explainer tool (like the Testing Portal).
 * The active tool is kept in sync with the `?tool=` query param so sidebar
 * links and bookmarks deep-link straight to a tab. Each tab keeps its own
 * persisted draft and result.
 *
 * Only the multi-turn tools (Journey, Socratic) keep sessions, each with its own
 * list. One-shot tools (Quick Explain, A-to-Z, Roadmap, Feynman, Curriculum) have none.
 *
 * On phones the tab row is replaced by a dropdown with the same tools, since
 * seven tabs don't fit on a narrow screen.
 */
"use client";

import type { CSSProperties } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { AtozPointerToolPage } from "./AtozPointerToolPage";
import { AtozToolPage } from "./AtozToolPage";
import { CurriculumToolPage } from "./CurriculumToolPage";
import { ExplainToolPage } from "./ExplainToolPage";
import { FeynmanToolPage } from "./FeynmanToolPage";
import { OrchestrateToolPage } from "./OrchestrateToolPage";
import { SocraticToolPage } from "./SocraticToolPage";

const TOOL_OPTIONS = [
  { value: "explain", label: "Quick Explain" },
  { value: "atoz", label: "A-to-Z" },
  { value: "atozpointer", label: "Roadmap" },
  { value: "feynman", label: "Feynman" },
  { value: "orchestrate", label: "Journey" },
  { value: "socratic", label: "Socratic" },
  { value: "curriculum", label: "Curriculum" },
] as const;

type ToolTab = (typeof TOOL_OPTIONS)[number]["value"];

function isToolTab(value: string | null): value is ToolTab {
  return value !== null && TOOL_OPTIONS.some((option) => option.value === value);
}

const stickyTopStyle = {
  "--sticky-top": "calc(var(--navbar-height, 4rem) + 4.5rem)",
} as CSSProperties;

const LAYOUT_TOP_PADDING = "-mt-14";

export function ExplainerPortalPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const param = searchParams.get("tool");
  const active: ToolTab = isToolTab(param) ? param : "explain";

  function navigateTo(value: string) {
    router.replace(`/learning/explainer?tool=${value}`, { scroll: false });
  }

  return (
    <div style={stickyTopStyle} className="mx-auto w-full max-w-7xl">
      <Tabs value={active} onValueChange={navigateTo} className="w-full">
        <div className={cn(LAYOUT_TOP_PADDING, "sticky top-(--navbar-height) z-40 border-b border-border/60 bg-background/90 py-2 backdrop-blur")}>
          {/* Phones: dropdown instead of a tab row. */}
          <Select value={active} onValueChange={navigateTo}>
            <SelectTrigger className="w-full sm:hidden" aria-label="Choose an explainer tool">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TOOL_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Larger screens: tab row. */}
          <TabsList className="hidden h-9 w-full flex-wrap sm:flex">
            {TOOL_OPTIONS.map((option) => (
              <TabsTrigger key={option.value} value={option.value}>
                {option.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value="explain" className="pt-4">
          <ExplainToolPage />
        </TabsContent>
        <TabsContent value="atoz" className="pt-4">
          <AtozToolPage />
        </TabsContent>
        <TabsContent value="atozpointer" className="pt-4">
          <AtozPointerToolPage />
        </TabsContent>
        <TabsContent value="feynman" className="pt-4">
          <FeynmanToolPage />
        </TabsContent>
        <TabsContent value="orchestrate" className="pt-4">
          <ToolSessions toolId="learning.explainer.journey" label="journey">
            <OrchestrateToolPage />
          </ToolSessions>
        </TabsContent>
        <TabsContent value="socratic" className="pt-4">
          <ToolSessions toolId="learning.explainer.socratic" label="discussion">
            <SocraticToolPage />
          </ToolSessions>
        </TabsContent>
        <TabsContent value="curriculum" className="pt-4">
          <CurriculumToolPage />
        </TabsContent>
      </Tabs>
    </div>
  );
}
