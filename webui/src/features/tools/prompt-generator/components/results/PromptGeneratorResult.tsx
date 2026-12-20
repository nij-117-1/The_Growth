// src/features/tools/prompt-generator/components/results/PromptGeneratorResult.tsx
/**
 * Renders the generated persona: its name, the full system prompt in a
 * copyable code block, and the seed used for replication. Labels the output as
 * AI-generated and offers two next steps: refine it (fills Past prompt) and
 * reuse its seed (fills Seed). Both actions only fill the form; the user still
 * presses Generate.
 */
"use client";

import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { CodeBlock } from "@/components/ui/code-block";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Hash, PenLine, RotateCcw } from "lucide-react";
import type { PersonaResponse } from "../../types";

interface PromptGeneratorResultProps {
  result: PersonaResponse;
  onRefine?: () => void;
  onReuseSeed?: () => void;
}

export function PromptGeneratorResult({ result, onRefine, onReuseSeed }: PromptGeneratorResultProps) {
  const [notice, setNotice] = useState("");

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Persona name
          </p>
          <Badge variant="secondary">AI-generated</Badge>
        </div>
        <h2 className="-mt-2 break-words text-xl font-semibold">{result.persona_name}</h2>

        <CodeBlock
          code={result.generated_persona_system_prompt}
          language="text"
          filename="system-prompt.txt"
        />

        <div className="flex flex-wrap gap-2" role="group" aria-label="Next steps">
          {onRefine && (
            <Button
              type="button"
              variant="outline"
              className="h-11 gap-1.5 sm:h-8"
              onClick={() => {
                onRefine();
                setNotice("Added to Past prompt under More options. Go to the form and press Generate to refine it.");
              }}
            >
              <PenLine className="h-4 w-4" aria-hidden />
              Refine this persona
            </Button>
          )}
        </div>

        {result.seed_used && (
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-border bg-muted/40 px-3 py-2 text-sm">
            <Hash className="h-4 w-4 shrink-0 text-primary" aria-hidden />
            <span className="text-muted-foreground">Seed used:</span>
            <code className="min-w-0 break-all font-mono font-medium">{result.seed_used}</code>
            {onReuseSeed && (
              <Button
                type="button"
                variant="ghost"
                className="ml-auto h-11 gap-1.5 px-2 sm:h-8"
                onClick={() => {
                  onReuseSeed();
                  setNotice("Seed copied into the form under More options.");
                }}
              >
                <RotateCcw className="h-4 w-4" aria-hidden />
                Reuse seed
              </Button>
            )}
          </div>
        )}

        <p role="status" aria-live="polite" className="text-xs text-muted-foreground empty:hidden">
          {notice}
        </p>
      </CardContent>
    </Card>
  );
}
