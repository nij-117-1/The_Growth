"use client";

/** Star toggle that pins a page. Used beside search results. */
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";
import { usePins } from "../hooks/usePins";

export function PinButton({ href, title, className }: { href: string; title: string; className?: string }) {
  const { isPinned, isFull, toggle } = usePins();
  const pinned = isPinned(href);
  const blocked = !pinned && isFull;
  const label = blocked ? "Pin list is full. Unpin a page first." : `${pinned ? "Unpin" : "Pin"} ${title}`;
  return (
    <button
      type="button"
      aria-label={label}
      aria-pressed={pinned}
      title={label}
      disabled={blocked}
      onClick={() => toggle({ href, title })}
      className={cn(
        "flex size-11 shrink-0 items-center justify-center rounded-md text-muted-foreground outline-none hover:bg-accent hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40",
        className
      )}
    >
      <Star className={cn("size-4", pinned && "fill-current text-primary")} aria-hidden="true" />
    </button>
  );
}
