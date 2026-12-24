/**
 * Goals and promises that are due, shown under the Today task list so there is one place to
 * check. They are not tasks and do not count towards the day's progress.
 */
"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { listPromises, togglePromise, type ActionResult } from "../actions";
import { summarizeDue } from "../lib/promises";
import type { PromiseItem } from "../types";
import { DueStrip } from "./DueStrip";

export function TodayPromises({ today }: { today: string }) {
  const [items, setItems] = useState<PromiseItem[]>([]);
  const [failed, setFailed] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  const apply = useCallback((result: ActionResult<PromiseItem[]>) => {
    if (result.ok) setItems(result.data);
    setFailed(!result.ok);
  }, []);

  useEffect(() => {
    let active = true;
    listPromises().then((result) => {
      if (active) apply(result);
    });
    return () => {
      active = false;
    };
  }, [apply]);

  async function toggle(id: string) {
    setBusyId(id);
    const result = await togglePromise(id);
    setBusyId(null);
    if (result.ok) setItems(result.data);
    return result;
  }

  async function complete(id: string) {
    const item = items.find((entry) => entry.id === id);
    const result = await toggle(id);
    if (!result.ok) {
      toast.error(`Not saved: ${result.error}`);
      return;
    }
    toast.success(`Marked “${item?.text ?? "item"}” as done`, {
      duration: 8000,
      action: { label: "Undo", onClick: () => void toggle(id) },
    });
  }

  if (failed) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="text-muted-foreground">Goals and promises could not be loaded.</p>
        <Button type="button" variant="outline" className="h-11 md:h-8" onClick={() => void listPromises().then(apply)}>
          Try again
        </Button>
      </div>
    );
  }

  return (
    <DueStrip
      summary={summarizeDue(items, today)}
      today={today}
      busyId={busyId}
      onComplete={(id) => void complete(id)}
      heading="Goals and promises due"
      footer={
        <Link href="/tasks/promise-land" className="inline-flex min-h-11 items-center text-sm underline underline-offset-4 md:min-h-8">
          Open Promise Land
        </Link>
      }
    />
  );
}
