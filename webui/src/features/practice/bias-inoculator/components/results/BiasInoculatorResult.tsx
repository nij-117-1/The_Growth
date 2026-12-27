// src/features/practice/bias-inoculator/components/results/BiasInoculatorResult.tsx
/**
 * Displays the generated bias scenario: the target bias, the stealthy setup,
 * the intuitive trap, the rational analysis, and a real-world application tip.
 */
"use client";

import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { ResultActions } from "@/features/learning/explainer/components/ResultActions";
import { Disclosure } from "@/features/practice/components/Disclosure";
import { ShieldAlert, Zap, Scale, Compass } from "lucide-react";
import type { BiasResponse } from "../../types";

function Section({ icon: Icon, title, content }: { icon: typeof Zap; title: string; content: string }) {
  return (
    <div className="space-y-1.5">
      <h3 className="flex items-center gap-1.5 text-sm font-semibold">
        <Icon className="h-4 w-4 text-primary" />
        {title}
      </h3>
      <MarkdownContent content={content} className="text-sm" />
    </div>
  );
}

interface BiasInoculatorResultProps {
  result: BiasResponse;
  onRegenerate?: () => void;
  disabled?: boolean;
}

export function BiasInoculatorResult({ result, onRegenerate, disabled }: BiasInoculatorResultProps) {
  const bias = result.target_bias.replace("_", " ");
  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-sm font-medium capitalize text-amber-600 dark:text-amber-400">
            <ShieldAlert className="mr-1.5 h-4 w-4" />
            Training against: {bias}
          </span>
          <span className="text-xs text-muted-foreground">AI-generated, so check the reasoning.</span>
        </div>
        <div className="max-w-[75ch] space-y-4">
          <Section icon={ShieldAlert} title="Scenario Setup" content={result.scenario_setup} />
          <Section icon={Zap} title="The Intuitive Trap" content={result.intuitive_trap} />
        </div>
        <Disclosure title="Rational analysis (spoiler)" defaultOpen>
          <Section icon={Scale} title="Rational Analysis" content={result.rational_analysis} />
        </Disclosure>
        <Disclosure title="Real-world application">
          <Section icon={Compass} title="Real-World Application" content={result.real_world_application} />
        </Disclosure>
        <ResultActions
          filename={`bias-${bias}`}
          onRegenerate={onRegenerate}
          disabled={disabled}
          getText={() =>
            [
              `# Bias scenario: ${bias}`,
              `## Scenario setup\n${result.scenario_setup}`,
              `## The intuitive trap\n${result.intuitive_trap}`,
              `## Rational analysis\n${result.rational_analysis}`,
              `## Real-world application\n${result.real_world_application}`,
            ].join("\n\n")
          }
        />
      </CardContent>
    </Card>
  );
}
