// src/features/learning/what-to-do-now/components/WhatToDoNowPage.tsx
/**
 * What To Do Now screen. Shows the last result. "New plan" opens the form, and
 * a generated result closes it again.
 */
"use client";

import { useState } from "react";
import { Compass, Loader2, Plus, RotateCcw } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { useWhatToDoNow } from "../hooks/useWhatToDoNow";
import { WhatToDoNowForm } from "./WhatToDoNowForm";
import { WhatToDoNowResults } from "./WhatToDoNowResults";

export function WhatToDoNowPage() {
  const state = useWhatToDoNow();
  const [formOpen, setFormOpen] = useState(false);
  const { result } = state;

  async function generate() {
    if (await state.submit()) setFormOpen(false);
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 p-4 md:p-6">
      <div className="flex items-center justify-between gap-2">
        <h1 className="flex items-center gap-2 text-lg font-semibold">
          <Compass className="size-5" />
          What To Do Now
        </h1>
        {formOpen ? (
          <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-7" onClick={state.reset} aria-label="Reset form and result">
            <RotateCcw />
            Reset
          </Button>
        ) : null}
      </div>

      {state.error ? (
        <Alert variant="destructive">
          <AlertDescription>{state.error}</AlertDescription>
        </Alert>
      ) : null}

      {formOpen ? <WhatToDoNowForm state={state} /> : <WhatToDoNowResults result={result} onToggle={state.toggleDone} />}

      {formOpen ? (
        <div className="sticky bottom-0 z-10 -mx-1 border-t border-border/60 bg-background/95 px-1 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur">
          <Button
            type="button"
            className="h-11 w-full sm:h-9"
            disabled={state.pending || !state.ready}
            onClick={() => void generate()}
          >
            {state.pending ? <Loader2 className="animate-spin" /> : <Compass />}
            {state.pending ? "Getting next actions…" : "Get next actions"}
          </Button>
        </div>
      ) : (
        <Button type="button" className="h-11 w-full sm:h-9" variant="outline" onClick={() => setFormOpen(true)}>
          <Plus />
          New plan
        </Button>
      )}
    </div>
  );
}
