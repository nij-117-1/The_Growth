// Adopted design (design-lab, 2026-12-30). Differs on purpose: the round shows a five-step progress strip,
// the start card has a real spoken example, a miss replays the right answer slowly, and the round ends with a review of the misses.
/** Numbers and Time: listening drills made and checked in code, with an optional AI reference. */
"use client";

import { useState } from "react";
import { useLanguagePair } from "@/features/linguistic/language-profiles/components/LanguagePairProvider";
import { ToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { Button } from "@/components/ui/button";
import { speechLang } from "@/features/voice/lib/speech-lang";
import { KINDS, type Kind } from "../lib/values";
import { NumberDrill } from "./NumberDrill";
import { Reference } from "./Reference";

const LABELS: Record<Kind, string> = { number: "Numbers", price: "Prices", time: "Time", date: "Dates", phone: "Phone numbers" };

export function NumbersPage() {
  const { profile, chosen } = useLanguagePair();
  const [kind, setKind] = useState<Kind>("number");
  const target = profile.targetLanguage;
  const level = profile.level ?? "A1";
  const tag = speechLang(target);

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4">
      <header className="space-y-1">
        <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Numbers and Time</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">Hear it, type what you heard. The range grows with your level.</p>
      </header>
      <ToolLanguagePair />
      {chosen && (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-start">
          <div className="space-y-3">
            <div role="group" aria-label="What to practise" className="flex flex-wrap gap-2">
              {KINDS.map((item) => (
                <Button key={item} type="button" className="h-11 md:h-9" variant={item === kind ? "default" : "outline"} aria-pressed={item === kind} onClick={() => setKind(item)}>
                  {LABELS[item]}
                </Button>
              ))}
            </div>
            {tag ? (
              <NumberDrill key={`${target}|${level}|${kind}`} kind={kind} level={level} tag={tag} language={target} nativeTag={speechLang(profile.nativeLanguage) ?? "en"} />
            ) : (
              <p role="alert" className="rounded-lg border border-border bg-card p-4 text-sm">
                Listening drills are not available for {target} yet. The reference beside this still works.
              </p>
            )}
          </div>
          <Reference key={`${target}|${profile.nativeLanguage}|${level}`} language={target} />
        </div>
      )}
    </div>
  );
}
