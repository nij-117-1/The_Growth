/** Before and after scores of a rewrite, with an honest reading of the difference. */
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { scoreDeltaPoints, type AIDetectionResponse } from "../../types";
import { ScoreBar } from "./ScoreBar";
import { VERDICT_STYLES } from "./verdict";

/** Smaller moves than this are within the normal wobble between two runs. */
const NOISE_POINTS = 10;

function headline(delta: number): string {
  if (delta <= -NOISE_POINTS) return `The rewrite reads less AI-like (down ${-delta} points)`;
  if (delta >= NOISE_POINTS) return `The rewrite reads more AI-like (up ${delta} points)`;
  return "No clear change in the score";
}

export function ScoreComparison({ before, after }: { before: AIDetectionResponse; after: AIDetectionResponse }) {
  const delta = scoreDeltaPoints(before, after) ?? 0;

  return (
    <Card className="max-sm:py-0">
      <CardContent className="space-y-3 p-4 sm:p-5">
        <h2 className="text-sm font-semibold">{headline(delta)}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <ScoreBar value={before.ai_score} label={`Before: ${VERDICT_STYLES[before.verdict].label}`} />
          <ScoreBar value={after.ai_score} label={`After: ${VERDICT_STYLES[after.verdict].label}`} />
        </div>
        <p className="text-xs text-muted-foreground">
          Estimated by the same AI model that wrote the rewrite. Other detectors may disagree.
        </p>
      </CardContent>
    </Card>
  );
}
