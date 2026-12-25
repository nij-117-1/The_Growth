/** One word family: the word, its root, related words, and look-alikes. */
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { speechLang } from "@/features/voice/lib/speech-lang";
import { SaveWordButton } from "@/features/linguistic/words/components/SaveWordButton";
import type { FamilyOutcome } from "../lib/family";

interface RowProps {
  item: { word: string; reading: string; meaning: string };
  target: string;
  note?: string;
  uncertain?: boolean;
}

function WordRow({ item, target, note, uncertain }: RowProps) {
  return (
    <li className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/40 p-3">
      <div className="min-w-0 flex-1 basis-56 break-words text-sm">
        <p dir="auto" lang={speechLang(target)} className="text-base font-semibold">{item.word}</p>
        {item.reading && <p className="italic text-muted-foreground">{item.reading}</p>}
        <p dir="auto">{item.meaning}</p>
        {note && <p dir="auto" className="text-muted-foreground">{note}</p>}
        {uncertain && <p className="font-medium text-muted-foreground">This connection is uncertain.</p>}
      </div>
      <ListenButton text={item.word} language={target} rate={0.9} label={item.word} />
      <SaveWordButton
        word={{ language: target, text: item.word, meaning: item.meaning, reading: item.reading, source: "engine" }}
      />
    </li>
  );
}

export function FamilyResult({ outcome }: { outcome: FamilyOutcome }) {
  const { family, target } = outcome;
  const { root } = family;
  return (
    <Card className="min-w-0">
      <CardContent className="space-y-5 p-4 sm:p-6">
        <ul>
          <WordRow item={family} target={target} />
        </ul>
        <section className="space-y-1 rounded-lg border border-border p-3 text-sm">
          <h3 className="font-semibold">Root</h3>
          {root.form && (
            <p className="break-words">
              <span dir="auto" lang={speechLang(target)} className="text-lg font-semibold">{root.form}</span>
              {root.reading && <span className="italic text-muted-foreground"> {root.reading}</span>}
              {root.meaning && <span dir="auto"> : {root.meaning}</span>}
            </p>
          )}
          <p dir="auto">{root.explanation}</p>
          {root.certainty === "uncertain" && <p className="font-medium text-muted-foreground">This origin is uncertain.</p>}
        </section>
        {family.related.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-sm font-semibold">Related words</h3>
            <ul className="space-y-2">
              {family.related.map((item, index) => (
                <WordRow key={index} item={item} target={target} note={item.connection} uncertain={item.certainty === "uncertain"} />
              ))}
            </ul>
          </section>
        )}
        {family.lookalikes.length > 0 && (
          <section className="space-y-2">
            <h3 className="text-sm font-semibold">Do not confuse with</h3>
            <ul className="space-y-2">
              {family.lookalikes.map((item, index) => (
                <WordRow key={index} item={item} target={target} note={item.difference} />
              ))}
            </ul>
          </section>
        )}
        <p className="text-xs text-muted-foreground">AI-generated. Check origins in a dictionary before you rely on them.</p>
      </CardContent>
    </Card>
  );
}
