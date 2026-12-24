/**
 * Renders Social Post Generator output: the strategy message plus one card per post, each with
 * its length against the platform limit, Copy, "More like this" and collapsed designer notes.
 */
"use client";

import { useEffect, useState } from "react";
import { Check, Copy, ThumbsUp } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";
import { keepLineBreaks } from "@/lib/line-breaks";
import { characterCount, platformLimit } from "../../lib/platform-limits";
import type { SocialPostResponse } from "../../types";

interface SocialPostsResultProps {
  result: SocialPostResponse;
  /** Adds a post to the liked examples. Returns false when there is no room left. */
  onLike: (post: string) => boolean;
}

export function SocialPostsResult({ result, onLike }: SocialPostsResultProps) {
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const limit = platformLimit(result.platform);

  useEffect(() => {
    if (copiedIndex === null) return;
    const timer = setTimeout(() => setCopiedIndex(null), 2000);
    return () => clearTimeout(timer);
  }, [copiedIndex]);

  async function copyPost(index: number, text: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIndex(index);
      setNotice(`Post ${index + 1} copied.`);
    } catch {
      setNotice("Could not copy. Use Download above instead.");
    }
  }

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground sm:text-xs">
        AI-generated drafts{result.platform ? ` for ${result.platform}` : ""}. Check facts, names and
        tone before you publish.
      </p>

      {result.user_message.trim() && (
        <div className="rounded-lg border border-border bg-muted/40 px-4 py-3 text-sm">
          <MarkdownContent content={result.user_message} layout="prose" size="compact" listen={false} />
        </div>
      )}

      <p role="status" className="text-sm text-muted-foreground empty:sr-only sm:text-xs">
        {notice}
      </p>

      {result.post_suggestions.map((post, index) => {
        const copied = copiedIndex === index;
        const length = characterCount(post.content);
        const over = limit !== null && length > limit;
        return (
          <Card key={`${index}-${post.variant_id}`} className="max-sm:py-0">
            <CardContent className="space-y-3 p-4 sm:p-5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h2 className="text-sm font-semibold">Post {index + 1}</h2>
                <span className={cn("text-xs tabular-nums", over ? "font-medium text-destructive" : "text-muted-foreground")}>
                  {limit === null ? `${length} characters` : `${length} / ${limit} characters`}
                  {over && " · over the limit"}
                </span>
              </div>
              <MarkdownContent content={keepLineBreaks(post.content)} layout="prose" enableMath={false} />
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="outline"
                  aria-label={`Copy post ${index + 1}`}
                  className="h-11 md:h-11 gap-1.5 lg:h-8"
                  onClick={() => copyPost(index, post.content)}
                >
                  {copied ? <Check className="h-4 w-4 text-success" aria-hidden /> : <Copy className="h-4 w-4" aria-hidden />}
                  {copied ? "Copied" : "Copy post"}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  aria-label={`More like post ${index + 1}`}
                  className="h-11 md:h-11 gap-1.5 lg:h-8"
                  onClick={() =>
                    setNotice(
                      onLike(post.content)
                        ? `Post ${index + 1} added to your liked examples. Press Regenerate for more in that style.`
                        : "Your liked examples are full. Remove one under More options first.",
                    )
                  }
                >
                  <ThumbsUp className="h-4 w-4" aria-hidden />
                  More like this
                </Button>
              </div>
              <details className="border-t pt-1 text-sm text-muted-foreground">
                <summary className="min-h-11 cursor-pointer py-3 font-medium text-foreground lg:min-h-8 lg:py-1.5">
                  Why it works
                </summary>
                <MarkdownContent content={post.designer_notes} layout="prose" size="compact" enableMath={false} listen={false} />
              </details>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}
