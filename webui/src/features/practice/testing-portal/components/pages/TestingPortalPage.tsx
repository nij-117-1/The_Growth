// src/features/practice/testing-portal/components/pages/TestingPortalPage.tsx
/**
 * Testing Portal page: five tabbed generators — MCQs, Theoretical questions,
 * Expert answers, MCQ solving, and a custom Performance Grader (a dropdown
 * replaces the tab row on phones). Each tab keeps
 * its own persisted draft and result. The tab selector is pinned flush below
 * the sticky navbar from page load (its initial offset cancels the layout
 * paddings above it, so it "fixes" without ever scrolling away).
 */
"use client";

import { useState, type CSSProperties } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToolSessions } from "@/features/sessions/components/tool-sessions";
import { cn } from "@/lib/utils";
import { GraderPage } from "@/features/practice/grader/components/pages/GraderPage";
import { McqForm } from "../forms/McqForm";
import { TheoreticalForm } from "../forms/TheoreticalForm";
import { AnswerForm } from "../forms/AnswerForm";
import { SolverForm } from "../forms/SolverForm";

/** Offset the page's sticky columns (form sidebar) below the fixed tab bar. */
const stickyTopStyle = {
  "--sticky-top": "calc(var(--navbar-height, 4rem) + 4.5rem)",
} as CSSProperties;

/**
 * Top padding above the page content (authenticated layout `py-8` + practice
 * layout `p-6`). The tab bar cancels it with a matching negative margin so
 * it starts exactly at its sticky position and never moves while scrolling.
 */
const LAYOUT_TOP_PADDING = "-mt-14";

const TAB_OPTIONS = [
  { value: "mcq", label: "MCQ Generator" },
  { value: "theoretical", label: "Theoretical Questions" },
  { value: "answer", label: "Expert Answer" },
  { value: "solver", label: "Solve an MCQ" },
  { value: "grader", label: "Grader" },
] as const;

export function TestingPortalPage() {
  const [active, setActive] = useState<string>("mcq");

  return (
    <div style={stickyTopStyle} className="mx-auto w-full max-w-7xl">
      <Tabs value={active} onValueChange={setActive} className="w-full">
        <div className={cn(LAYOUT_TOP_PADDING, "sticky top-(--navbar-height) z-40 border-b border-border/60 bg-background/90 py-2 backdrop-blur")}>
          {/* Phones: dropdown instead of a clipped tab row. */}
          <Select value={active} onValueChange={setActive}>
            <SelectTrigger className="w-full sm:hidden" aria-label="Choose a testing tool">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {TAB_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Larger screens: tab row. */}
          <TabsList className="hidden h-9 w-full flex-wrap sm:flex">
            {TAB_OPTIONS.map((option) => (
              <TabsTrigger key={option.value} value={option.value}>
                {option.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>
        <TabsContent value="mcq" className="pt-4">
          <ToolSessions toolId="practice.testing-portal.mcq" label="MCQ set">
            <McqForm />
          </ToolSessions>
        </TabsContent>
        <TabsContent value="theoretical" className="pt-4">
          <ToolSessions toolId="practice.testing-portal.theoretical" label="question set">
            <TheoreticalForm />
          </ToolSessions>
        </TabsContent>
        <TabsContent value="answer" className="pt-4">
          <AnswerForm />
        </TabsContent>
        <TabsContent value="solver" className="pt-4">
          <SolverForm />
        </TabsContent>
        <TabsContent value="grader" className="pt-4">
          <ToolSessions toolId="practice.testing-portal.grader" label="grading">
            <GraderPage />
          </ToolSessions>
        </TabsContent>
      </Tabs>
    </div>
  );
}
