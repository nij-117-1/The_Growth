// src/features/practice/joke-coach/components/pages/JokeCoachPage.tsx
/**
 * Joke Coach page: tabbed modes (Generate, Evaluate, Rewrite, Classify, Practice, Crowd Sim) and
 * a Saved tab. Each mode keeps its own persisted draft. A "next step" button in one mode can hand
 * a joke to another mode (for example Evaluate -> Rewrite) by switching tabs with the joke filled in.
 */
"use client";

import { useRef, useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { GenerateMode } from "../modes/GenerateMode";
import { EvaluateMode } from "../modes/EvaluateMode";
import { RewriteMode } from "../modes/RewriteMode";
import { ClassifyMode } from "../modes/ClassifyMode";
import { PracticeMode } from "../modes/PracticeMode";
import { CrowdMode } from "../modes/CrowdMode";
import { SavedJokes } from "../SavedJokes";
import type { JokeHandoff, JokeMode } from "../../types";

const MODES: readonly { value: JokeMode; label: string }[] = [
  { value: "generate", label: "Generate" },
  { value: "evaluate", label: "Evaluate" },
  { value: "rewrite", label: "Rewrite" },
  { value: "classify", label: "Classify" },
  { value: "practice", label: "Practice" },
  { value: "crowd", label: "Crowd Sim" },
  { value: "saved", label: "Saved" },
];

export function JokeCoachPage() {
  const [mode, setMode] = useState<JokeMode>("generate");
  const [handoff, setHandoff] = useState<JokeHandoff | null>(null);
  const handoffCount = useRef(0);

  // Picking a tab by hand clears any pending handoff, so a mode never re-applies an old joke.
  const changeMode = (value: string) => {
    setMode(value as JokeMode);
    setHandoff(null);
  };

  const sendTo = (to: JokeMode, joke: string) => {
    handoffCount.current += 1;
    setMode(to);
    setHandoff({ to, joke, id: handoffCount.current });
  };

  const incomingFor = (to: JokeMode) => (handoff?.to === to ? handoff : null);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-6">
      <header className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0 space-y-1">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Joke Coach</h1>
          <p className="max-w-2xl text-sm text-muted-foreground">
            Generate original jokes, get structured feedback, sharpen them for a goal, classify how
            they work, drill with a coach, and simulate the crowd before you step on stage.
          </p>
        </div>
      </header>

      <Tabs value={mode} onValueChange={changeMode} className="w-full">
        {/* Phones: dropdown instead of a wrapped tab row. */}
        <Select value={mode} onValueChange={changeMode}>
          <SelectTrigger className="h-11 w-full sm:hidden" aria-label="Choose a joke coach mode">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MODES.map((m) => (
              <SelectItem key={m.value} value={m.value}>
                {m.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <TabsList className="hidden w-full flex-wrap sm:flex">
          {MODES.map((m) => (
            <TabsTrigger key={m.value} value={m.value}>
              {m.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="generate" className="pt-4">
          <GenerateMode onSendTo={sendTo} />
        </TabsContent>
        <TabsContent value="evaluate" className="pt-4">
          <EvaluateMode incoming={incomingFor("evaluate")} onSendTo={sendTo} />
        </TabsContent>
        <TabsContent value="rewrite" className="pt-4">
          <RewriteMode incoming={incomingFor("rewrite")} onSendTo={sendTo} />
        </TabsContent>
        <TabsContent value="classify" className="pt-4">
          <ClassifyMode onSendTo={sendTo} />
        </TabsContent>
        <TabsContent value="practice" className="pt-4">
          <PracticeMode />
        </TabsContent>
        <TabsContent value="crowd" className="pt-4">
          <CrowdMode />
        </TabsContent>
        <TabsContent value="saved" className="pt-4">
          <SavedJokes />
        </TabsContent>
      </Tabs>
    </div>
  );
}
