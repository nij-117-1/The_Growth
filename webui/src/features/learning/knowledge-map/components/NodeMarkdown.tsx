/**
 * Markdown inside a map: notes, reference text, chat answers, and syntheses. Uses the shared renderer
 * (no raw HTML, unsafe links removed) with one extra rule: images are not loaded, because text written
 * by a model must not be able to make the browser call an outside address on its own.
 */
"use client";

import { MarkdownContent } from "@/components/ui/markdown-content";
import { cn } from "@/lib/utils";

const components = {
  img: ({ alt }: { alt?: string }) => <span className="text-muted-foreground">[image not loaded{alt ? `: ${alt}` : ""}]</span>,
};

export function NodeMarkdown({ content, className, listen = false }: { content: string; className?: string; listen?: boolean }) {
  return (
    <MarkdownContent
      content={content}
      layout="prose"
      size="compact"
      listen={listen}
      components={components}
      className={cn("[&_h2]:mt-4 [&_h2]:text-base [&_h3]:text-sm", className)}
    />
  );
}
