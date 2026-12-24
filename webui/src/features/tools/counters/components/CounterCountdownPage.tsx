// src/features/tools/counters/components/CounterCountdownPage.tsx
"use client";

import { useState, useSyncExternalStore } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCountdownClock } from "../hooks/useCountdownClock";
import { useCounterStore } from "../hooks/useCounterStore";
import type { CounterData } from "../lib/counters";
import type { CounterTab } from "../types";
import { CountdownTool } from "./CountdownTool";
import { CounterTool } from "./CounterTool";

interface CounterCountdownPageProps {
  initialData: CounterData;
}

const subscribeNever = () => () => {};

/** Counter & Countdown: count toward a target, or run timed countdowns with pause and reset. */
export function CounterCountdownPage({ initialData }: CounterCountdownPageProps) {
  const store = useCounterStore(initialData);
  const now = useCountdownClock(store);
  const running = Object.values(store.timers).filter((timer) => timer.status === "running").length;
  const [tab, setTab] = useState<CounterTab>(running > 0 ? "countdown" : "counter");
  // Counts and streaks depend on the user's calendar, so they render on the client only.
  const mounted = useSyncExternalStore(subscribeNever, () => true, () => false);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 sm:space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Counter &amp; Countdown</h1>
        <p className="text-sm text-muted-foreground">
          Tap to count toward a target and keep a streak, or time a block of work with a countdown.
        </p>
      </header>

      <Tabs value={tab} onValueChange={(value) => setTab(value as CounterTab)}>
        <TabsList className="h-11! w-full sm:w-fit md:h-8!">
          <TabsTrigger value="counter" className="h-full">Counter</TabsTrigger>
          <TabsTrigger value="countdown" className="h-full">
            Countdown{running > 0 ? ` (${running} running)` : ""}
          </TabsTrigger>
        </TabsList>
        {mounted ? (
          <>
            <TabsContent value="counter" className="mt-2">
              <CounterTool store={store} />
            </TabsContent>
            <TabsContent value="countdown" className="mt-2">
              <CountdownTool store={store} now={now} />
            </TabsContent>
          </>
        ) : (
          <p role="status" className="text-sm text-muted-foreground">Loading…</p>
        )}
      </Tabs>
    </div>
  );
}
