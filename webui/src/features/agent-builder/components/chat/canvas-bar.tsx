/** The side panel controls of one chat, above the composer: the canvas switch and the cards button. Canvas off also takes its tools away from the agent. */
"use client";

import { FileText, LayoutGrid, PanelRightClose, PanelRightOpen } from "lucide-react";
import { Button } from "@/components/ui/button";

interface CanvasBarProps {
  /** Null when this agent has no canvas. */
  on: boolean | null;
  open: boolean;
  disabled: boolean;
  onToggle: (on: boolean) => void;
  onOpenChange: (open: boolean) => void;
  cardCount: number;
  cardsOpen: boolean;
  onCardsOpenChange: (open: boolean) => void;
}

export function CanvasBar({ on, open, disabled, onToggle, onOpenChange, cardCount, cardsOpen, onCardsOpenChange }: CanvasBarProps) {
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-2 border-t px-3 py-1 md:px-4">
      {on !== null && (
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-xs md:min-h-8">
          <input type="checkbox" role="switch" checked={on} disabled={disabled} onChange={(event) => onToggle(event.target.checked)} className="size-5 accent-primary md:size-4" />
          <FileText className="size-3.5 text-muted-foreground" aria-hidden="true" />
          <span className="font-medium">Canvas</span>
          <span className="text-muted-foreground max-sm:sr-only">{on ? "The agent can read and edit it" : "Off for this chat"}</span>
        </label>
      )}
      <div className="ml-auto flex items-center gap-1">
        {cardCount > 0 && (
          <Button type="button" variant="ghost" className="h-11 text-xs md:h-8" aria-expanded={cardsOpen} onClick={() => onCardsOpenChange(!cardsOpen)}>
            <LayoutGrid aria-hidden="true" />
            Cards ({cardCount})
          </Button>
        )}
        {on && (
          <Button type="button" variant="ghost" className="h-11 text-xs md:h-8" aria-expanded={open} onClick={() => onOpenChange(!open)}>
            {open ? <PanelRightClose aria-hidden="true" /> : <PanelRightOpen aria-hidden="true" />}
            {open ? "Hide canvas" : "Show canvas"}
          </Button>
        )}
      </div>
    </div>
  );
}
