// src/features/tools/social-posts/components/results/SocialPostsResult.tsx
/**
 * Renders Social Post Generator output: the strategy message plus one card
 * per suggested post, each with its own Copy button and designer notes.
 */
"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { SocialPostResponse } from "../../types";

export function SocialPostsResult({ result }: { result: SocialPostResponse }) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  async function copyPost(key: string, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => {
        setCopiedKey((current) => (current === key ? null : current));
      }, 2000);
    } catch {
      // Clipboard blocked (non-secure context): the toolbar still offers Copy all and Download.
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground">
        AI-generated drafts. Check facts, names and tone before you publish.
      </p>

      {result.user_message.trim() && (
        <Card>
          <CardContent className="p-5">
            <MarkdownContent content={result.user_message} />
          </CardContent>
        </Card>
      )}

      {result.post_suggestions.map((suggestion, index) => {
        const key = `${index}-${suggestion.variant_id}`;
        const copied = copiedKey === key;
        return (
          <Card key={key}>
            <CardContent className="space-y-3 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span
                    aria-hidden
                    className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-xs font-semibold text-primary"
                  >
                    {suggestion.variant_id}
                  </span>
                  <h3 className="text-sm font-semibold">Post variant {suggestion.variant_id}</h3>
                  <span className="text-xs text-muted-foreground">
                    {suggestion.content.length} characters
                  </span>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  aria-label={`Copy post variant ${suggestion.variant_id}`}
                  className="h-11 gap-1.5 sm:h-8"
                  onClick={() => copyPost(key, suggestion.content)}
                >
                  {copied ? <Check className="h-4 w-4 text-emerald-500" /> : <Copy className="h-4 w-4" />}
                  {copied ? "Copied" : "Copy post"}
                </Button>
              </div>
              <span className="sr-only" role="status" aria-live="polite">
                {copied ? `Post variant ${suggestion.variant_id} copied` : ""}
              </span>
              <MarkdownContent content={suggestion.content} />
              <div className="space-y-1 border-t pt-3 text-sm text-muted-foreground">
                <p className="font-medium text-foreground">Designer notes</p>
                <MarkdownContent content={suggestion.designer_notes} enableMath={false} listen={false} />
              </div>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
