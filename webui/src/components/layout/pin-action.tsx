"use client";

/** Pin toggle on a sidebar row. Shown on hover or focus, and always on touch or once pinned. */
import { Star } from "lucide-react";
import { SidebarMenuAction } from "@/components/ui/sidebar";
import { usePins } from "@/features/navigation/hooks/usePins";
import { cn } from "@/lib/utils";

export function PinAction({ href, title }: { href: string; title: string }) {
  const { isPinned, isFull, toggle } = usePins();
  const pinned = isPinned(href);
  const blocked = !pinned && isFull;
  const label = blocked ? "Pin list is full. Unpin a page first." : `${pinned ? "Unpin" : "Pin"} ${title}`;
  return (
    <SidebarMenuAction
      showOnHover={!pinned}
      aria-label={label}
      aria-pressed={pinned}
      title={label}
      disabled={blocked}
      onClick={() => toggle({ href, title })}
      className="pointer-coarse:top-0! pointer-coarse:h-11 pointer-coarse:w-11 pointer-coarse:opacity-100 disabled:cursor-not-allowed"
    >
      <Star className={cn(pinned && "fill-current text-primary")} />
    </SidebarMenuAction>
  );
}
