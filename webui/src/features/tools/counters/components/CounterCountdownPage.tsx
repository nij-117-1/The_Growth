// src/features/tools/counters/components/CounterCountdownPage.tsx
"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCounterStore } from "../hooks/useCounterStore";
import type { CounterData } from "../lib/counters";
import type { CounterTab } from "../types";
import { CountdownTool } from "./CountdownTool";
import { CounterTool } from "./CounterTool";

interface CounterCountdownPageProps {
  initialData: CounterData;
}

/** Counter & Countdown: count toward a target, or run timed countdowns with pause and reset. */
export function CounterCountdownPage({ initialData }: CounterCountdownPageProps) {
  const store = useCounterStore(initialData);
  const [tab, setTab] = useState<CounterTab>("counter");

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6">
      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Counter &amp; Countdown</h1>
        <p className="text-sm text-muted-foreground">
          Count toward a target, such as 8 glasses of water, or run a timed countdown with pause and reset.
        </p>
      </header>

      <Tabs value={tab} onValueChange={(value) => setTab(value as CounterTab)}>
        <TabsList className="h-11 w-full sm:h-8 sm:w-fit">
          <TabsTrigger value="counter" className="h-full">Counter</TabsTrigger>
          <TabsTrigger value="countdown" className="h-full">Countdown</TabsTrigger>
        </TabsList>
        <TabsContent value="counter" className="mt-4">
          <CounterTool store={store} />
        </TabsContent>
        <TabsContent value="countdown" className="mt-4">
          <CountdownTool store={store} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
