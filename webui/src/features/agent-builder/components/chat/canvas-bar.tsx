// src/features/agent-builder/components/chat/canvas-bar.tsx
/**
 * Canvas controls for one chat, drawn in the top bar: the canvas switch (off also
 * takes its tools away from the agent), show or hide the canvas, and the cards list.
 * On phones the labels are hidden and each control keeps a 44px target.
 */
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
    <>
      {on !== null && (
        <label
          className="flex h-9 cursor-pointer items-center gap-2 rounded-md px-2 text-sm hover:bg-accent has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring max-md:h-11 max-md:px-1.5 has-[:disabled]:cursor-not-allowed has-[:disabled]:opacity-50"
          title={on ? "The agent can read and edit the canvas in this chat" : "The canvas is off for this chat"}
        >
          <input
            type="checkbox"
            role="switch"
            checked={on}
            disabled={disabled}
            onChange={(event) => onToggle(event.target.checked)}
            className="size-4 accent-primary max-md:size-5"
            aria-label={on ? "Canvas on. The agent can read and edit it" : "Canvas off for this chat"}
          />
          <FileText className="size-4 text-muted-foreground" aria-hidden="true" />
          <span className="font-medium max-md:sr-only">Canvas</span>
        </label>
      )}
      {on && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-9 gap-1.5 max-md:size-11 max-md:px-0"
          aria-expanded={open}
          aria-label={open ? "Hide canvas" : "Show canvas"}
          onClick={() => onOpenChange(!open)}
        >
          {open ? <PanelRightClose aria-hidden="true" /> : <PanelRightOpen aria-hidden="true" />}
          <span className="max-md:sr-only">{open ? "Hide canvas" : "Show canvas"}</span>
        </Button>
      )}
      {cardCount > 0 && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-9 gap-1.5 max-md:size-11 max-md:px-0"
          aria-expanded={cardsOpen}
          aria-label={`Cards (${cardCount})`}
          onClick={() => onCardsOpenChange(!cardsOpen)}
        >
          <LayoutGrid aria-hidden="true" />
          <span className="max-md:sr-only">Cards ({cardCount})</span>
        </Button>
      )}
    </>
  );
}
