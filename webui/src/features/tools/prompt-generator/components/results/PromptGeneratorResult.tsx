/**
 * Renders the generated persona: its name, the system prompt (formatted or raw) with Copy, a box
 * to ask for a change, and the seed. Labels the output as AI-generated.
 */
"use client";

import { useEffect, useState } from "react";
import { Check, Copy, RotateCcw, Wand2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { PersonaResponse } from "../../types";

interface PromptGeneratorResultProps {
  result: PersonaResponse;
  /** Generates a new version of this prompt with the requested change. */
  onRefine: (change: string) => void;
  onReuseSeed: () => void;
  disabled?: boolean;
}

export function PromptGeneratorResult({ result, onRefine, onReuseSeed, disabled }: PromptGeneratorResultProps) {
  const [copied, setCopied] = useState(false);
  const [raw, setRaw] = useState(false);
  const [change, setChange] = useState("");
  const [notice, setNotice] = useState("");
  const prompt = result.generated_persona_system_prompt;

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(prompt);
      setCopied(true);
      setNotice("Prompt copied.");
    } catch {
      setNotice("Could not copy. Use Download above, or show the raw text and select it.");
    }
  }

  function refine() {
    if (!change.trim()) return;
    onRefine(change.trim());
    setChange("");
  }

  return (
    <Card className="max-sm:py-0">
      <CardContent className="space-y-4 p-4 sm:p-5">
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">AI-generated system prompt. Test it before you rely on it.</p>
          <h2 className="break-words text-xl font-semibold">{result.persona_name}</h2>
        </div>

        <div className="flex flex-wrap gap-2">
          <Button type="button" className="h-11 md:h-11 gap-1.5 lg:h-8" variant="outline" onClick={copy}>
            {copied ? <Check className="h-4 w-4 text-success" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
            {copied ? "Copied" : "Copy prompt"}
          </Button>
          <Button type="button" className="h-11 md:h-11 lg:h-8" variant="ghost" aria-pressed={raw} onClick={() => setRaw((value) => !value)}>
            {raw ? "Show formatted" : "Show raw text"}
          </Button>
        </div>
        <p role="status" className="text-sm text-muted-foreground empty:sr-only sm:text-xs">
          {notice}
        </p>

        {raw ? (
          <pre tabIndex={0} aria-label="Raw system prompt" className="whitespace-pre-wrap break-words rounded-lg border border-border bg-muted/40 p-3 font-mono text-sm">
            {prompt}
          </pre>
        ) : (
          <MarkdownContent content={prompt} layout="prose" size="compact" enableMath={false} />
        )}

        {/* Not a <form>: Enter is handled here so it never submits anything else. */}
        <div className="space-y-1.5 border-t border-border pt-4">
          <Label htmlFor="persona-change" className="text-sm font-medium">
            Want something different?
          </Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <Input
              id="persona-change"
              className="h-11 md:h-11 lg:h-8"
              placeholder="e.g. Stricter about giving legal advice"
              value={change}
              disabled={disabled}
              onChange={(event) => setChange(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  refine();
                }
              }}
            />
            <Button type="button" variant="outline" className="h-11 md:h-11 gap-1.5 lg:h-9" disabled={disabled || !change.trim()} onClick={refine}>
              <Wand2 className="h-4 w-4" aria-hidden />
              Refine prompt
            </Button>
          </div>
        </div>

        {result.seed_used && (
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span>
              Seed <code className="break-all font-mono">{result.seed_used}</code>
            </span>
            <Button
              type="button"
              variant="ghost"
              className="h-11 md:h-11 gap-1.5 px-2 lg:h-8"
              disabled={disabled}
              onClick={() => {
                onReuseSeed();
                setNotice("Seed added to the form under More options.");
              }}
            >
              <RotateCcw className="h-4 w-4" aria-hidden />
              Reuse seed
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
