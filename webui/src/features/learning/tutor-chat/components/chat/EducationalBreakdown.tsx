// src/features/learning/tutor-chat/components/chat/EducationalBreakdown.tsx
/** The key concepts of one tutor reply, collapsible, shown right under it. */
"use client";

import { ChevronDown } from "lucide-react";
import { MarkdownContent } from "@/components/ui/markdown-content";
import type { EducationalBreakdown as EducationalBreakdownItem } from "../../types";

interface EducationalBreakdownProps {
  items: EducationalBreakdownItem[];
}

export function EducationalBreakdown({ items }: EducationalBreakdownProps) {
  if (items.length === 0) return null;

  return (
    <details className="group mt-3 rounded-lg border border-border bg-background">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-3 text-xs font-medium text-muted-foreground select-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-8">
        <ChevronDown className="h-3.5 w-3.5 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden />
        Key concepts ({items.length})
      </summary>
      <dl className="space-y-3 border-t border-border px-3 py-3">
        {items.map((item, index) => (
          <div key={index}>
            <dt className="text-sm font-semibold">{item.title}</dt>
            {item.description.trim() && (
              <dd>
                <MarkdownContent content={item.description} layout="prose" enableMath listen={false} className="mt-0.5 text-sm" />
              </dd>
            )}
          </div>
        ))}
      </dl>
    </details>
  );
}
