/** One culture guide: do, avoid, phrases, and how it varies. */
"use client";

import { Check, X } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { speechLang } from "@/features/voice/lib/speech-lang";
import { SaveWordButton } from "@/features/linguistic/words/components/SaveWordButton";
import type { CultureGuide, CultureOutcome } from "../lib/culture";

function Advice({ title, items, good }: { title: string; items: CultureGuide["do_this"]; good: boolean }) {
  const Icon = good ? Check : X;
  return (
    <section className="space-y-2">
      <h3 className="text-sm font-semibold">{title}</h3>
      <ul className="space-y-3">
        {items.map((item, index) => (
          <li key={index} className="flex gap-2 text-sm">
            <Icon className={good ? "mt-0.5 size-4 shrink-0 text-success" : "mt-0.5 size-4 shrink-0 text-destructive"} aria-hidden />
            <div className="min-w-0 break-words">
              <p dir="auto" className="font-medium">{item.action}</p>
              <p dir="auto" className="text-muted-foreground">Why: {item.why}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function CultureResult({ outcome }: { outcome: CultureOutcome }) {
  const { guide, target, topic } = outcome;
  return (
    <Card className="min-w-0">
      <CardContent className="space-y-5 p-4 sm:p-6">
        <div className="space-y-1">
          <h2 dir="auto" className="break-words text-xl font-bold tracking-tight">{topic}</h2>
          <p dir="auto" className="max-w-[65ch]">{guide.summary}</p>
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <Advice title="Do" items={guide.do_this} good />
          <Advice title="Avoid" items={guide.avoid_this} good={false} />
        </div>
        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Useful phrases</h3>
          <ul className="space-y-3">
            {guide.phrases.map((phrase, index) => (
              <li key={index} className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/40 p-3">
                <div className="min-w-0 flex-1 basis-56 break-words text-sm">
                  <p dir="auto" lang={speechLang(target)} className="text-base font-semibold">{phrase.text}</p>
                  {phrase.reading && <p className="italic text-muted-foreground">{phrase.reading}</p>}
                  <p dir="auto">{phrase.meaning}</p>
                  <p dir="auto" className="text-muted-foreground">{phrase.when}</p>
                </div>
                <ListenButton text={phrase.text} language={target} rate={0.9} label={phrase.text} />
                <SaveWordButton
                  word={{ language: target, text: phrase.text, meaning: phrase.meaning, reading: phrase.reading, source: "engine" }}
                />
              </li>
            ))}
          </ul>
        </section>
        <div className="space-y-1 rounded-lg border border-border p-3 text-sm">
          <p className="font-medium">Customs vary by region, generation and person</p>
          {guide.varies && <p dir="auto" className="text-muted-foreground">{guide.varies}</p>}
          <p className="text-muted-foreground">Watch what people around you do, and ask when unsure.</p>
        </div>
        <p className="text-xs text-muted-foreground">AI-generated. It can be wrong or too general; check before an important occasion.</p>
      </CardContent>
    </Card>
  );
}
