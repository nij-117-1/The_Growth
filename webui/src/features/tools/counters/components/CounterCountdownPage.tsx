// Adopted design (design-lab, 2026-12-30). Differs on purpose: a strip of running and finished timers sits above the Counter tab, so a timer is never hidden by the tab; quick starts stay on screen while a name is unused, not only in the empty state; the title uses the shared PageHeader.
// src/features/tools/counters/components/CounterCountdownPage.tsx
"use client";

import { useState, useSyncExternalStore } from "react";
import { Timer } from "lucide-react";
import { LoadingState } from "@/features/common/components/states";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCountdownClock } from "../hooks/useCountdownClock";
import { useCounterStore } from "../hooks/useCounterStore";
import type { CounterData } from "../lib/counters";
import type { CounterTab } from "../types";
import { CountdownTool } from "./CountdownTool";
import { CounterTool } from "./CounterTool";
import { LiveTimersStrip } from "./LiveTimersStrip";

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
      {/* Demoted from the shared PageHeader (an h1) so the frame's "Tasks" stays the only h1. */}
      <header className="space-y-1 border-b border-border pb-4 sm:pb-5">
        <h2 className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <Timer className="size-5 text-primary" aria-hidden="true" />
          Counter &amp; Countdown
        </h2>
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
            <TabsContent value="counter" className="mt-2 space-y-4">
              <LiveTimersStrip store={store} now={now} onOpenTimers={() => setTab("countdown")} />
              <CounterTool store={store} />
            </TabsContent>
            <TabsContent value="countdown" className="mt-2">
              <CountdownTool store={store} now={now} />
            </TabsContent>
          </>
        ) : (
          <div className="mt-2">
            <LoadingState label="Loading your counters and timers" />
          </div>
        )}
      </Tabs>
    </div>
  );
}
