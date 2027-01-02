"use client";

/**
 * Shows one random open promise on the dashboard, with a button to draw another.
 * The first pick is made after mount, so the server and browser markup match.
 */
import { Dices } from "lucide-react";
import { startTransition, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { drawRandomOpen } from "@/features/promise-land/lib/promises";
import type { PromiseItem } from "@/features/promise-land/types";

interface RandomPromiseProps {
  open: PromiseItem[];
  today: string;
}

export function RandomPromise({ open, today }: RandomPromiseProps) {
  const [picked, setPicked] = useState<PromiseItem | null>(null);

  useEffect(() => {
    // Only the first pick runs on mount. Later picks come from the button.
    startTransition(() => setPicked(drawRandomOpen(open, today)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (open.length === 0) return null;

  return (
    <div className="mb-4 flex items-center justify-between gap-3 rounded-xl bg-muted/60 px-3 py-3">
      <div className="min-w-0">
        <p className="text-xs font-medium text-muted-foreground">Random pick</p>
        <p role="status" className="break-words text-sm font-semibold leading-snug">
          {picked ? picked.text : "Drawing…"}
        </p>
      </div>
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={open.length < 2}
        onClick={() => setPicked(drawRandomOpen(open, today, { exclude: picked?.id }))}
        className="min-h-11 shrink-0 sm:min-h-8"
      >
        <Dices className="size-4" aria-hidden="true" />
        Another
      </Button>
    </div>
  );
}
