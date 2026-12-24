// src/features/learning/what-to-do-now/components/WhatToDoNowPage.tsx
/**
 * What To Do Now screen. The form comes first. Once a plan is back, it shows as the result, and
 * Get next actions runs again from the form. The form and last result are saved to the user's account.
 */
"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Compass, Loader2, RotateCcw } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ExplainerPageShell } from "@/features/learning/explainer/components/ExplainerPageShell";
import { useWhatToDoNow } from "../hooks/useWhatToDoNow";
import { WhatToDoNowForm } from "./WhatToDoNowForm";
import { WhatToDoNowResults } from "./WhatToDoNowResults";

const CONFIRM_RESET_MS = 4000;

export function WhatToDoNowPage() {
  const state = useWhatToDoNow();
  const { form, result, error } = state;
  const [confirmingReset, setConfirmingReset] = useState(false);
  // Set on the first submit attempt, so required-field messages appear only after the user tries to continue.
  const [attempted, setAttempted] = useState(false);

  // The first Reset tap only arms the button. It disarms after a few seconds.
  useEffect(() => {
    if (!confirmingReset) return;
    const timer = window.setTimeout(() => setConfirmingReset(false), CONFIRM_RESET_MS);
    return () => window.clearTimeout(timer);
  }, [confirmingReset]);

  const hasContent = Boolean(result) || Object.values(form).some((value) => value.trim() !== "");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // Required fields are checked here so the message sits beside the field. The shell then moves focus to it.
    if (form.goals.trim() === "" || form.situation.trim() === "") {
      setAttempted(true);
      return;
    }
    void state.submit();
  }

  function onResetClick() {
    if (!confirmingReset) {
      setConfirmingReset(true);
      return;
    }
    setConfirmingReset(false);
    setAttempted(false);
    state.reset();
  }

  const errorAlert = error ? (
    <Alert variant="destructive">
      <AlertDescription>{error}</AlertDescription>
    </Alert>
  ) : null;

  const loadAlert = state.loadError ? (
    <Alert variant="destructive">
      <AlertDescription className="space-y-2">
        <span className="block">Could not load your saved plan. {state.loadError} Next actions stay off until it loads.</span>
        <Button type="button" variant="outline" size="sm" className="h-11 sm:h-11 md:h-8" onClick={state.retryLoad}>
          Try again
        </Button>
      </AlertDescription>
    </Alert>
  ) : null;

  const noticeAlert = state.notice ? (
    <Alert role="status">
      <AlertDescription>{state.notice}</AlertDescription>
    </Alert>
  ) : null;

  // Shown while the saved draft loads, so the blank form and disabled button are explained.
  const loadingStatus =
    !state.ready && !state.loadError ? (
      <p role="status" className="text-sm text-muted-foreground">
        Loading your saved plan…
      </p>
    ) : null;

  const saveAlert = state.saveError ? (
    <Alert variant="destructive">
      <AlertDescription>Your changes are not being saved. {state.saveError}</AlertDescription>
    </Alert>
  ) : null;

  const formPage = (
    <form
      onSubmit={submit}
      onKeyDown={(event) => {
        if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !state.pending && state.ready) {
          event.preventDefault();
          event.currentTarget.requestSubmit();
        }
      }}
      className="space-y-4"
    >
      {noticeAlert}
      {loadAlert}
      {loadingStatus}
      {saveAlert}
      <WhatToDoNowForm state={state} showErrors={attempted} />
      {/* The shell looks for an alert in here to bring a failed run back to the form on phones. */}
      <div
        data-form-actions
        className="space-y-2 max-md:sticky max-md:bottom-0 max-md:z-10 max-md:-mx-1 max-md:border-t max-md:border-border max-md:bg-background max-md:px-1 max-md:pt-2 max-md:pb-[calc(0.5rem+env(safe-area-inset-bottom))]"
      >
        {errorAlert}
        <div className="flex gap-2">
          <Button type="submit" className="h-11 sm:h-11 flex-1 md:h-9" disabled={state.pending || !state.ready}>
            {state.pending ? <Loader2 className="motion-safe:animate-spin" /> : <Compass />}
            {state.pending ? "Getting next actions…" : "Get next actions"}
          </Button>
          {state.pending ? (
            <Button type="button" variant="outline" className="h-11 sm:h-11 md:h-9" onClick={state.cancel}>
              Cancel
            </Button>
          ) : null}
        </div>
        <p className="text-xs text-muted-foreground">
          Your goals, situation, time, and constraints are sent to an AI model.
        </p>
      </div>
    </form>
  );

  // On phones the form page is hidden while a run is active, so Cancel is repeated here. Desktop keeps it beside Get next actions.
  const resultPage = (
    <div className="space-y-4">
      {noticeAlert}
      {saveAlert}
      {state.pending ? (
        <Button type="button" variant="outline" className="h-11 sm:h-11 w-full md:h-8 lg:hidden" onClick={state.cancel}>
          Cancel
        </Button>
      ) : null}
      <WhatToDoNowResults
        result={result}
        stale={state.resultStale}
        onToggle={state.toggleDone}
        onNext={state.ready && !state.pending ? () => void state.submit() : undefined}
      />
    </div>
  );

  return (
    <ExplainerPageShell
      title="What To Do Now"
      description="Stop deciding and start: say what you want and where you are, and get the one to three things to do right now."
      headerAction={
        hasContent ? (
          <Button
            type="button"
            variant={confirmingReset ? "destructive" : "ghost"}
            size="sm"
            className="h-11 sm:h-11 md:h-7"
            onClick={onResetClick}
            disabled={state.pending}
            aria-label={confirmingReset ? "Confirm reset: clear the form and last result" : "Reset form and result"}
          >
            <RotateCcw />
            {confirmingReset ? "Confirm reset" : "Reset"}
          </Button>
        ) : null
      }
      busy={state.pending}
      busyLabel="Getting next actions…"
      hasResult={Boolean(result)}
      form={formPage}
      result={resultPage}
    />
  );
}
