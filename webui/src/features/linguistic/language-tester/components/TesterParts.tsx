/** Small pieces shared by the three tester results. */
"use client";

import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import type { CefrLevel, Pair } from "../types";

interface ResultHeaderProps {
  pair?: Pair;
  level?: CefrLevel;
  currentPair: { nativeLanguage: string; targetLanguage: string };
  getText: () => string;
  filename: string;
  onNew: () => void;
  busy: boolean;
}

/** What the set was made for, a warning when the pair has changed since, and copy, download, new set. */
export function ResultHeader({ pair, level, currentPair, getText, filename, onNew, busy }: ResultHeaderProps) {
  const stale = pair && (pair.target !== currentPair.targetLanguage || pair.native !== currentPair.nativeLanguage);
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {[pair && `${pair.native} → ${pair.target}`, level, "AI-generated, so it can be wrong"].filter(Boolean).join(" · ")}
        </p>
        <ResultActions getText={getText} filename={filename} onRegenerate={onNew} regenerateDisabled={busy} />
      </div>
      {stale && (
        <p role="status" className="rounded-lg border border-border bg-muted/50 p-3 text-sm">
          This was made for {pair.native} → {pair.target}. Your pair is now {currentPair.nativeLanguage} →{" "}
          {currentPair.targetLanguage}. Use Regenerate for a new set.
        </p>
      )}
    </div>
  );
}

interface TesterEmptyProps {
  icon: LucideIcon;
  title: string;
  description: string;
  examples: { label: string; onSelect: () => void }[];
  disabled: boolean;
}

export function TesterEmpty({ icon: Icon, title, description, examples, disabled }: TesterEmptyProps) {
  return (
    <Card className="border-dashed">
      <CardContent className="flex flex-col items-center gap-3 py-8 text-center sm:py-12">
        <Icon className="size-8 text-muted-foreground/50" aria-hidden />
        <p className="text-sm font-medium">{title}</p>
        <p className="max-w-md text-sm text-muted-foreground">{description}</p>
        <p className="text-xs text-muted-foreground">Or start with an example:</p>
        <div className="flex flex-wrap justify-center gap-2">
          {examples.map((example) => (
            <Button key={example.label} type="button" variant="outline" size="sm" className="h-11 sm:h-8" disabled={disabled} onClick={example.onSelect}>
              {example.label}
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
