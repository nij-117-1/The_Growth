"use client";
/** After a drill: put something of your own into spaced review. */
import { useState, useTransition } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { addMemoryQuestionAction } from "@/features/learning/memory-questions/actions/crud";

export function UseOnYourOwn() {
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  return (
    <details className="rounded-xl border p-3">
      <summary className="flex min-h-11 cursor-pointer items-center font-medium">Now use it on something of yours</summary>
      <form
        className="space-y-3 pt-2"
        onSubmit={(event) => {
          event.preventDefault();
          setMessage("");
          setError("");
          startTransition(async () => {
            const result = await addMemoryQuestionAction({ label: "My own", question, answer }).catch(() => null);
            if (!result?.ok) return setError(result?.error ?? "Could not save. Your text is kept, so try again.");
            setQuestion("");
            setAnswer("");
            setMessage("Saved. It will come back for review.");
          });
        }}
      >
        <label className="block space-y-1 text-sm font-medium">
          Your cue, such as a name, a fact or a number you need
          <Input className="h-11 text-base" required minLength={3} maxLength={1000} value={question} onChange={(e) => setQuestion(e.target.value)} />
        </label>
        <label className="block space-y-1 text-sm font-medium">
          What you want to remember
          <Input className="h-11 text-base" required maxLength={2000} value={answer} onChange={(e) => setAnswer(e.target.value)} />
        </label>
        <p className="text-xs text-muted-foreground">Do not put passwords or card numbers here.</p>
        <Button type="submit" variant="outline" className="h-11" disabled={pending}>
          {pending ? "Saving…" : "Save to spaced review"}
        </Button>
        <p role="status" className="text-sm empty:hidden">
          {message} {message && <Link href="/learning/memory-quiz" className="underline underline-offset-4">Open review</Link>}
        </p>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </form>
    </details>
  );
}
