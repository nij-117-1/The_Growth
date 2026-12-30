"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { PACKS } from "../../types";
import { createPathAction } from "../actions";
import { GOAL_EXAMPLES } from "../lib/examples";
import { NOW_LIMIT } from "../types";
import { DetailFields, toDetails, type DetailValues } from "./DetailFields";

export const SEARCH_OFF = "Web search was unavailable, so this draft has no sources. Check every step with the official body.";

export function SetupForm({ canCancel }: { canCancel: boolean }) {
  const router = useRouter();
  const [values, setValues] = useState<DetailValues>({ goal: "", field: "", pack: "general", country: "", hours: "" });
  const [now, setNow] = useState("");
  const [invalid, setInvalid] = useState(false);
  const [error, setError] = useState("");
  const [running, setRunning] = useState<"ai" | "template" | null>(null);
  const [pending, startTransition] = useTransition();

  function create(mode: "ai" | "template") {
    setError("");
    if (!values.goal.trim() || !values.field.trim()) {
      setInvalid(true);
      setError("Add your goal and your field first.");
      return;
    }
    setRunning(mode);
    startTransition(async () => {
      try {
        const result = await createPathAction({ ...toDetails(values), now, mode });
        if (!result.ok) return setError(result.error);
        if (!result.data.searched) toast.warning(SEARCH_OFF);
        router.push("/path/map");
      } catch {
        setError("Could not reach the server. Your answers are still here. Try again.");
      }
    });
  }

  return (
    <form
      className="space-y-4 rounded-xl border bg-card p-4 sm:p-6"
      onSubmit={(event) => {
        event.preventDefault();
        create("ai");
      }}
    >
      <fieldset disabled={pending} className="space-y-4">
        <div className="space-y-2">
          <p id="setup-examples-label" className="text-sm font-medium">
            Not sure what to write? Start from an example
          </p>
          <div role="group" aria-labelledby="setup-examples-label" className="flex flex-wrap gap-2">
            {GOAL_EXAMPLES[values.pack].map((example) => (
              <Button
                key={example.goal}
                type="button"
                variant="outline"
                className="min-h-11 max-w-full whitespace-normal text-left md:min-h-8"
                onClick={() => {
                  setInvalid(false);
                  setError("");
                  setValues({ ...values, goal: example.goal, field: example.field });
                }}
              >
                {example.goal}
              </Button>
            ))}
          </div>
        </div>
        <DetailFields values={values} onChange={setValues} idPrefix="setup" invalid={invalid} />
        <div className="space-y-1.5">
          <label htmlFor="setup-now" className="block text-sm font-medium">
            Where are you now?<span className="font-normal text-muted-foreground"> (optional)</span>
          </label>
          <Textarea
            id="setup-now"
            value={now}
            maxLength={NOW_LIMIT}
            rows={3}
            placeholder="For example: I am 16, I like biology, and I have not chosen a course yet."
            onChange={(event) => setNow(event.target.value)}
          />
        </div>
      </fieldset>

      <p className="text-xs text-muted-foreground">
        Draft with AI sends your answers to the AI model, and your goal, field and country to a web search. Leave out names
        and private details. {PACKS[values.pack].safety}
      </p>

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {pending && (
        <p role="status" className="flex items-center gap-2 text-sm font-medium">
          <Loader2 className="size-4 shrink-0 motion-safe:animate-spin" aria-hidden />
          {running === "ai" ? "Searching the web and drafting your stages. This can take a minute or two." : "Creating your path."}
        </p>
      )}

      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
        <Button type="submit" className="min-h-11" disabled={pending}>
          Draft my path with AI
        </Button>
        <Button type="button" variant="outline" className="min-h-11" disabled={pending} onClick={() => create("template")}>
          Use a starter template (no AI)
        </Button>
        {canCancel && !pending && (
          <Button asChild variant="ghost" className="min-h-11">
            <Link href="/path/map">Cancel</Link>
          </Button>
        )}
      </div>
    </form>
  );
}
