/**
 * Chart.js Generator output, chart first: live preview with downloads, then the
 * AI explanation, then the code (copy, or edit and redraw).
 */
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { CodeBlock } from "@/components/ui/code-block";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ChartPreview } from "./ChartPreview";
import { CodeEditor } from "./CodeEditor";
import type { ChartResponse } from "../../types";

interface ChartsResultProps {
  result: ChartResponse;
  onFix: (error: string) => void;
  onEdit: (code: string) => void;
  busy: boolean;
}

export function ChartsResult({ result, onFix, onEdit, busy }: ChartsResultProps) {
  const code = result.chart_div_code;
  return (
    <div className="space-y-4">
      <Card>
        <CardContent className="p-3 sm:p-5">
          <ChartPreview code={code} onFix={onFix} busy={busy} />
        </CardContent>
      </Card>

      {result.answer_message.trim() && (
        <Card>
          <CardContent className="space-y-2 p-5">
            <p className="text-xs text-muted-foreground">
              {result.source === "local"
                ? "Drawn in your browser. No AI was used."
                : "AI-generated. Check the chart against your data before you rely on it."}
            </p>
            <MarkdownContent content={result.answer_message} />
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="space-y-3 p-3 sm:p-5">
          <h2 className="text-sm font-semibold">Chart code</h2>
          <CodeBlock code={code} language="html" filename="chart.html" className="max-h-96 overflow-y-auto" />
          <CodeEditor code={code} onApply={onEdit} />
        </CardContent>
      </Card>
    </div>
  );
}
