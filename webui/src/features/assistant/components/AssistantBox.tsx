"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowRight, Copy } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { SafetyNote } from "@/features/gym/feel/components/SafetyNote";
import { VoiceInput } from "@/features/voice";
import { recommendPages } from "../actions/recommend";
import type { Recommendation } from "../types";

async function copyLink(href: string) {
  try {
    await navigator.clipboard.writeText(new URL(href, window.location.origin).href);
    toast.success("Link copied");
  } catch {
    toast.error("Could not copy. Open the page and copy its address.");
  }
}

interface Props {
  initialQuery?: string;
  /** Ask at once with `initialQuery`. */
  autoRun?: boolean;
  /** Called when a suggestion is opened, for example to close a dialog. */
  onOpen?: () => void;
}

export function AssistantBox({ initialQuery = "", autoRun = false, onOpen }: Props) {
  const [query, setQuery] = useState(initialQuery);
  const [result, setResult] = useState<Recommendation | null>(null);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  const ran = useRef(false);

  function ask(text: string) {
    if (!text.trim() || pending) return;
    setError("");
    setResult(null);
    startTransition(async () => {
      try {
        const response = await recommendPages(text);
        if (response.ok) setResult(response.data);
        else setError(response.error);
      } catch {
        setError("Could not reach the server. Try again.");
      }
    });
  }

  useEffect(() => {
    if (!autoRun || ran.current) return;
    ran.current = true;
    ask(initialQuery);
  });

  return (
    <div className="space-y-3">
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={(event) => {
          event.preventDefault();
          ask(query);
        }}
      >
        <VoiceInput
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          aria-label="What do you want to do?"
          placeholder="For example: I have an interview on Friday"
          maxLength={500}
          enterKeyHint="go"
          wrapperClassName="min-w-0 flex-1"
          className="h-11 text-base"
        />
        <Button type="submit" className="h-11" disabled={pending || !query.trim()}>
          {pending ? "Looking…" : "Find"}
        </Button>
      </form>
      <p className="text-xs text-muted-foreground">
        What you write is sent to your configured AI model to suggest pages. The assistant does not save it.
      </p>

      <p role="status" className="sr-only">
        {pending ? "Looking for pages" : result ? `${result.picks.length} suggestions` : ""}
      </p>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {result?.urgent && <SafetyNote />}
      {result && !result.urgent && (
        <div className="space-y-2">
          {result.notice && <p className="text-sm text-muted-foreground">{result.notice}</p>}
          {result.question && <p className="font-medium">{result.question} Add it above and press Find.</p>}
          {result.picks.length === 0 && !result.question && (
            <p className="text-sm text-muted-foreground">No page fits that yet. Try other words, or name the skill you want.</p>
          )}
          {result.picks.length > 0 && (
            <>
              <p className="text-xs text-muted-foreground">{result.byAi ? "Suggested by AI" : "Closest matches"}</p>
              <ul className="space-y-2">
                {result.picks.map((pick) => (
                  <li key={pick.href} className="flex flex-wrap items-center gap-2 rounded-xl border border-border p-3">
                    <div className="min-w-0 flex-1 basis-56">
                      <p className="font-semibold">
                        {pick.title} <span className="text-xs font-normal text-muted-foreground">{pick.area}</span>
                      </p>
                      <p className="text-sm text-muted-foreground">{pick.why}</p>
                    </div>
                    <Button asChild className="h-11">
                      <Link
                        href={pick.href}
                        onClick={onOpen}
                        {...(/^https?:/i.test(pick.href) ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                      >
                        Open <ArrowRight aria-hidden="true" />
                      </Link>
                    </Button>
                    <Button variant="outline" className="h-11" onClick={() => copyLink(pick.href)} aria-label={`Copy link to ${pick.title}`}>
                      <Copy aria-hidden="true" /> Copy link
                    </Button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      )}
    </div>
  );
}
