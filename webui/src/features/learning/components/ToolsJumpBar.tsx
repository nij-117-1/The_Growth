// src/features/learning/components/ToolsJumpBar.tsx
"use client";

/**
 * Jump bar for ToolsDirectory. Highlights the link for the group nearest the top
 * of the viewport (via IntersectionObserver) and sets aria-current on it.
 * Links stay plain anchors, so they work without JavaScript.
 */
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export interface JumpItem {
  id: string;
  label: string;
}

export function ToolsJumpBar({ items }: { items: JumpItem[] }) {
  const [activeId, setActiveId] = useState<string | null>(null);

  // Parents often pass a new array on every render. Key the effect on the ids
  // (a string), so the observer only re-subscribes when the ids actually change.
  const idsKey = items.map((item) => item.id).join("\n");

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return;

    const ids = idsKey ? idsKey.split("\n") : [];
    const targets = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);
    if (targets.length === 0) return;

    const visible = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) visible.add(entry.target.id);
          else visible.delete(entry.target.id);
        }
        // The first group in document order that is visible wins.
        const first = ids.find((id) => visible.has(id));
        if (first) setActiveId(first);
      },
      // Only the band just under the sticky navbar counts as "in view".
      { rootMargin: "-96px 0px -60% 0px" }
    );

    targets.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [idsKey]);

  return (
    <nav aria-label="Jump to a group" className="-mx-1 flex flex-wrap gap-2 px-1 pb-1 max-md:-mx-4 max-md:flex-nowrap max-md:overflow-x-auto max-md:px-4 max-md:py-1">
      {items.map((item) => {
        const active = item.id === activeId;
        return (
          <a
            key={item.id}
            href={`#${item.id}`}
            aria-current={active ? "location" : undefined}
            className={cn(
              "inline-flex min-h-11 shrink-0 items-center rounded-full border px-4 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-9",
              active
                ? "border-primary bg-primary/10 text-primary"
                : "border-border bg-background hover:bg-accent"
            )}
          >
            {item.label}
          </a>
        );
      })}
    </nav>
  );
}
