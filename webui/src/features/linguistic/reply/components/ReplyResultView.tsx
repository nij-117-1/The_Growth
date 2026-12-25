"use client";

import { AlertTriangle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { Reply } from "../lib/reply";
import { Phrase } from "./Phrase";

const STYLES = [
  ["short", "Short"],
  ["polite", "Polite"],
  ["detailed", "Detailed"],
] as const;

export function ReplyResultView({ result, targetLanguage }: { result: Reply; targetLanguage: string }) {
  const messageLanguage = result.messageIsTarget ? targetLanguage : "";
  return (
    <Card className="min-w-0">
      <CardContent className="min-w-0 space-y-5 p-4 sm:p-6">
        <p className="text-xs text-muted-foreground">AI-generated. Read a reply through before you send it.</p>
        {result.caution && (
          <div role="alert" className="flex gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden />
            <p>{result.caution}</p>
          </div>
        )}
        <section className="space-y-2">
          <h2 className="text-lg font-bold">What it means</h2>
          <p className="max-w-[65ch] break-words">{result.gist}</p>
          {result.asks.length > 0 && (
            <>
              <h3 className="text-sm font-semibold">What you are asked</h3>
              <ul className="list-disc space-y-1 pl-5">
                {result.asks.map((ask, index) => (
                  <li key={index}>{ask}</li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground">Replies</h3>
          {STYLES.map(([key, label]) => (
            <div key={key} className="rounded-lg border border-border p-3">
              <h4 className="text-sm font-semibold">{label}</h4>
              <Phrase {...result.replies[key]} language={messageLanguage} copy />
            </div>
          ))}
        </section>

        {result.phrases.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground">Key phrases</h3>
            <ul className="grid gap-2 sm:grid-cols-2">
              {result.phrases.slice(0, 6).map((phrase, index) => (
                <li key={index} className="min-w-0 rounded-lg border border-border p-3">
                  <Phrase {...phrase} language={messageLanguage} save />
                </li>
              ))}
            </ul>
          </section>
        )}

        <details className="rounded-lg border border-border">
          <summary className="flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            The message, line by line
          </summary>
          <ol className="divide-y divide-border px-3">
            {result.lines.map((line, index) => (
              <li key={index} className="py-3">
                <Phrase {...line} language={messageLanguage} />
              </li>
            ))}
          </ol>
        </details>
      </CardContent>
    </Card>
  );
}
