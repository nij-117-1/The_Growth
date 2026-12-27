"use client";

import { AlertTriangle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Phrase } from "@/features/linguistic/shared/components/Phrase";
import type { SnapResult } from "../lib/snap";

function Terms({ title, terms, language }: { title: string; terms: SnapResult["words"]; language: string }) {
  if (!terms.length) return null;
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold text-muted-foreground">{title}</h3>
      <ul className="grid gap-2 sm:grid-cols-2">
        {terms.map((term, index) => (
          <li key={index} className="min-w-0 rounded-lg border border-border p-3">
            <Phrase {...term} language={language} save />
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SnapResultView({ result }: { result: SnapResult & { targetLanguage: string } }) {
  const lineLanguage = result.textIsTarget ? result.targetLanguage : "";
  return (
    <Card className="min-w-0">
      <CardContent className="min-w-0 space-y-5 p-4 sm:p-6">
        <p className="text-xs text-muted-foreground">AI-generated. It can misread text, so check anything important with a person.</p>
        <div className="space-y-1">
          <h2 className="text-xl font-bold">{result.kind}</h2>
          <p className="max-w-[65ch] break-words">{result.summary}</p>
          {result.action && (
            <p className="max-w-[65ch] break-words">
              <strong>What to do: </strong>
              {result.action}
            </p>
          )}
        </div>

        {(result.readability !== "clear" || result.unreadableNote) && (
          <div role="status" className="flex gap-2 rounded-lg border border-border bg-muted p-3 text-sm">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <p>
              {result.readability === "none" ? "No text could be read. " : "Some parts could not be read for certain. "}
              {result.unreadableNote} A closer, well-lit, straight photo helps.
            </p>
          </div>
        )}

        {result.lines.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-muted-foreground">Line by line</h3>
            <ol className="divide-y divide-border rounded-lg border border-border">
              {result.lines.map((line, index) => (
                <li key={index} className="p-3">
                  <Phrase text={line.original} reading={line.reading} meaning={line.meaning} language={lineLanguage}>
                    {line.action && <p className="text-sm text-muted-foreground">Do: {line.action}</p>}
                    {line.uncertain && <p className="text-sm font-medium text-destructive">Not sure: part of this was hard to read.</p>}
                  </Phrase>
                </li>
              ))}
            </ol>
          </section>
        )}

        <Terms title="Key words" terms={result.words} language={result.targetLanguage} />
        <Terms title="Things in the photo" terms={result.objects} language={result.targetLanguage} />
      </CardContent>
    </Card>
  );
}
