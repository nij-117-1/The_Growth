// src/features/learning/explainer/components/results/ExplainResult.tsx
/**
 * Renders the output of the Quick Explain tool: a key takeaway callout
 * followed by the full explanation rendered as markdown.
 */
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultCallout } from "../ResultCallout";
import { ResultActions } from "../ResultActions";
import { Lightbulb, MessageSquareText } from "lucide-react";
import type { ExplainResponse } from "../../types";

interface ExplainResultProps {
  result: ExplainResponse;
  onRegenerate?: () => void;
  busy?: boolean;
}

export function ExplainResult({ result, onRegenerate, busy = false }: ExplainResultProps) {
  return (
    <div className="space-y-4">
      <ResultActions
        filename="explanation"
        getText={() => `## Key takeaway\n\n${result.key_takeaway}\n\n## Explanation\n\n${result.explanation}\n`}
        onRegenerate={onRegenerate}
        disabled={busy}
      />
      <ResultCallout icon={Lightbulb} title="Key Takeaway" tone="success">
        <MarkdownContent content={result.key_takeaway} listen={false} />
      </ResultCallout>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquareText className="h-4 w-4 text-primary" />
            Explanation
          </CardTitle>
        </CardHeader>
        <CardContent>
          <MarkdownContent content={result.explanation} />
        </CardContent>
      </Card>
    </div>
  );
}
