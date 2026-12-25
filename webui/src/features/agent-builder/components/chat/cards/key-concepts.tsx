// src/features/agent-builder/components/chat/cards/key-concepts.tsx
/** The key concepts of one reply, folded away right under it. */
"use client";

import { ChevronDown, Loader2 } from "lucide-react";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { KeyConcept } from "../../../lib/chat-extras";

/** "loading" while they are being written, "failed" when the model call did not work. */
export type ConceptsState = KeyConcept[] | "loading" | "failed";

export function KeyConcepts({ state }: { state?: ConceptsState }) {
  if (state === "loading") {
    return (
      <p role="status" className="flex items-center gap-2 text-xs text-muted-foreground">
        <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
        Listing key concepts...
      </p>
    );
  }
  if (state === "failed") return <p className="text-xs text-muted-foreground">Could not list key concepts for this reply.</p>;
  if (!state?.length) return null;

  return (
    <details className="group/concepts rounded-lg border bg-card">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-3 text-xs font-medium text-muted-foreground select-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-8">
        <ChevronDown className="size-3.5 transition-transform group-open/concepts:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
        Key concepts ({state.length})
      </summary>
      <dl className="space-y-3 border-t px-3 py-3">
        {state.map((item, index) => (
          <div key={index}>
            <dt className="text-sm font-semibold">{item.title}</dt>
            <dd>
              <MarkdownContent content={item.description} layout="prose" enableMath listen={false} className="mt-0.5 text-sm" />
            </dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
