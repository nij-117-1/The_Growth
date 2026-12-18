// src/features/learning/what-to-do-now/components/WhatToDoNowPage.tsx
/**
 * What To Do Now screen. The form comes first. Once a plan is back, it shows as the result, and
 * Get next actions runs again from the form. The form and last result stay in this browser.
 */
"use client";

import type { FormEvent } from "react";
import { Compass, Loader2, RotateCcw } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { useWhatToDoNow } from "../hooks/useWhatToDoNow";
import { WhatToDoNowForm } from "./WhatToDoNowForm";
import { WhatToDoNowResults } from "./WhatToDoNowResults";

export function WhatToDoNowPage() {
  const state = useWhatToDoNow();
  const { result, error } = state;

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void state.submit();
  }

  const errorAlert = error ? (
    <Alert variant="destructive">
      <AlertDescription>{error}</AlertDescription>
    </Alert>
  ) : null;

  const formPage = (
    <form onSubmit={submit} className="space-y-4">
      {result ? null : errorAlert}
      <WhatToDoNowForm state={state} />
      <Button type="submit" className="h-11 w-full sm:h-9" disabled={state.pending || !state.ready}>
        {state.pending ? <Loader2 className="animate-spin" /> : <Compass />}
        {state.pending ? "Getting next actions…" : "Get next actions"}
      </Button>
    </form>
  );

  const resultPage = (
    <div className="space-y-4">
      {result ? errorAlert : null}
      <WhatToDoNowResults result={result} onToggle={state.toggleDone} />
    </div>
  );

  return (
    <ExplainerPageShell
      title="What To Do Now"
      description="Tell it your goals and where you are right now. Get a short list of next actions."
      headerAction={
        <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-7" onClick={state.reset} aria-label="Reset form and result">
          <RotateCcw />
          Reset
        </Button>
      }
      busy={state.pending}
      busyLabel="Getting next actions…"
      hasResult={Boolean(result)}
      form={formPage}
      result={resultPage}
    />
  );
}
