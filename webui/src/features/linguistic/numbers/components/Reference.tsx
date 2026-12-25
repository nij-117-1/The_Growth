"use client";

import { useState, useTransition } from "react";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { speechLang } from "@/features/voice/lib/speech-lang";
import { loadNumberReferenceAction } from "../actions/reference";
import type { NumberReference } from "../lib/prompt";

export function Reference({ language }: { language: string }) {
  const [reference, setReference] = useState<NumberReference | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const lang = speechLang(language);

  function load(fresh: boolean) {
    setError(null);
    startTransition(async () => {
      try {
        const result = await loadNumberReferenceAction(fresh);
        if (result.ok) setReference(result.data);
        else setError(result.error);
      } catch {
        setError("Could not reach the server. Try again.");
      }
    });
  }

  return (
    <section aria-label={`How to say numbers in ${language}`} className="space-y-3 rounded-lg border border-border bg-card p-4">
      <h2 className="text-sm font-semibold">How to say numbers in {language}</h2>
      <p className="text-sm text-muted-foreground">
        {reference ? "AI-generated and saved. Check anything that looks odd." : "Optional AI help. Your language pair, level and goal are sent to the model."}
      </p>
      <Button type="button" variant="outline" className="h-11 md:h-9" disabled={isPending} onClick={() => load(reference !== null)}>
        {isPending && <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden />}
        {isPending ? "Writing…" : reference ? "Regenerate" : "Show the reference"}
      </Button>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {reference?.sections.map((section, index) => (
        <details key={section.title + index} open={index === 0} className="rounded-md border border-border">
          <summary className="min-h-11 cursor-pointer px-3 py-2.5 text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring">{section.title}</summary>
          <div className="space-y-2 px-3 pb-3">
            <p className="text-sm text-muted-foreground">{section.explanation}</p>
            <ul className="space-y-1">
              {section.examples.map((example, i) => (
                <li key={i} className="flex items-center gap-2 text-sm">
                  <span className="w-20 shrink-0 tabular-nums">{example.written}</span>
                  <span className="min-w-0 flex-1">
                    <span lang={lang} dir="auto" className="font-medium">{example.words}</span>
                    {example.reading && <span className="block text-muted-foreground">{example.reading}</span>}
                  </span>
                  <ListenButton text={example.words} language={language} rate={0.8} label={example.written} />
                </li>
              ))}
            </ul>
          </div>
        </details>
      ))}
    </section>
  );
}
