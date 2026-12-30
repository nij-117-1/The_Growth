"use client";

import { AlertTriangle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { CopyButton } from "@/features/linguistic/shared/components/CopyButton";
import { Phrase } from "@/features/linguistic/shared/components/Phrase";
import { linesAsText, type SnapResult } from "../lib/snap";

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

/** The result for one photo. The photo stays beside its lines, so each line can be matched to the sign it came from. */
export function SnapResultView({ result, photoUrl }: { result: SnapResult & { targetLanguage: string }; photoUrl?: string }) {
  const lineLanguage = result.textIsTarget ? result.targetLanguage : "";
  const copyAll = linesAsText(result.lines);
  return (
    <Card className="min-w-0">
      <CardContent className="min-w-0 space-y-5 p-4 sm:p-6">
        <div className="flex min-w-0 gap-4">
          {photoUrl && (
            // A local object URL: next/image cannot optimise it.
            // eslint-disable-next-line @next/next/no-img-element
            <img src={photoUrl} alt="Your photo" className="h-20 w-20 shrink-0 rounded-lg border border-border object-cover sm:h-28 sm:w-28" />
          )}
          <div className="min-w-0 space-y-1">
            <p className="text-xs text-muted-foreground">AI-generated. It can misread text, so check anything important with a person.</p>
            <h2 className="break-words text-xl font-bold">{result.kind}</h2>
            <p className="max-w-[65ch] break-words">{result.summary}</p>
          </div>
        </div>

        {result.action && (
          <section className="space-y-1 rounded-lg border border-border border-l-4 border-l-ring bg-card p-3">
            <h3 className="text-sm font-semibold">What to do</h3>
            <p className="max-w-[65ch] break-words">{result.action}</p>
          </section>
        )}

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
            <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-muted-foreground">Line by line</h3>
              <CopyButton text={copyAll} label="all lines" />
            </div>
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
