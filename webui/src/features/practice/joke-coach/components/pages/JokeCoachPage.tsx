// src/features/practice/joke-coach/components/pages/JokeCoachPage.tsx
// Adopted design (design-lab, 2026-12-30). Differs on purpose: the Work tab keeps a score trail per joke ("Versions: 5.5 → 6.8"), the Practice tab shows scores so far, Saved can open a joke straight in Practice, and the empty review state is a three-step guide, not a passive card. Still the same three tabs and the same one-box, one-button review.
/**
 * Joke Coach page: work on a joke until it lands, practice with drills, and keep the good ones.
 * A tab can hand a joke to another tab by switching with the joke filled in.
 */
"use client";

import { useRef, useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PracticeMode } from "../modes/PracticeMode";
import { WorkshopMode } from "../modes/WorkshopMode";
import { SavedJokes } from "../SavedJokes";
import type { JokeHandoff, JokeMode } from "../../types";

const MODES: readonly { value: JokeMode; label: string }[] = [
  { value: "workshop", label: "Work on a joke" },
  { value: "practice", label: "Practice" },
  { value: "saved", label: "Saved" },
];

export function JokeCoachPage() {
  const [mode, setMode] = useState<JokeMode>("workshop");
  const [handoff, setHandoff] = useState<JokeHandoff | null>(null);
  const handoffCount = useRef(0);

  // Picking a tab by hand clears any pending handoff, so a tab never re-applies an old joke.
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
    <div className="mx-auto w-full max-w-7xl space-y-4">
      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Joke Coach</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Make your joke land before you tell it: see what to fix, get a stronger version, and practice
          saying it.
        </p>
      </header>

      <Tabs value={mode} onValueChange={changeMode} className="w-full">
        <TabsList className="!h-auto w-full sm:w-fit">
          {MODES.map((m) => (
            <TabsTrigger key={m.value} value={m.value} className="min-h-11 lg:min-h-8">
              {m.label}
            </TabsTrigger>
          ))}
        </TabsList>
        <TabsContent value="workshop" className="pt-4">
          <WorkshopMode incoming={incomingFor("workshop")} onPractise={(joke) => sendTo("practice", joke)} />
        </TabsContent>
        <TabsContent value="practice" className="pt-4">
          <PracticeMode incoming={incomingFor("practice")} />
        </TabsContent>
        <TabsContent value="saved" className="pt-4">
          <SavedJokes onUse={(joke) => sendTo("workshop", joke)} onPractise={(joke) => sendTo("practice", joke)} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
