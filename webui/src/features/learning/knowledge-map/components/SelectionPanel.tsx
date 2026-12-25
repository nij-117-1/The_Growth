/** Several selected points: ask about them together, or put them in a group. */
"use client";

import { useState } from "react";
import { BoxSelect, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { MAX_SELECTION, TITLE_MAX } from "../types";
import { KindBadge } from "./kinds";
import type { ThreadController } from "./node/controller";
import { TutorChat } from "./node/TutorChat";

interface SelectionPanelProps {
  thread: ThreadController;
  onRemove: (id: string) => void;
  onGroup: (title: string) => boolean;
  /** Left out inside a sheet, which has its own close button. */
  onClose?: () => void;
}

export function SelectionPanel({ thread, onRemove, onGroup, onClose }: SelectionPanelProps) {
  const [name, setName] = useState("");
  const { points } = thread;

  return (
    <div className="space-y-4">
      <header className="flex items-start gap-2">
        <h2 className="min-w-0 flex-1 text-lg font-semibold">{points.length} selected points</h2>
        {onClose && (
          <Button type="button" variant="ghost" size="icon" className="size-8" aria-label="Close panel" onClick={onClose}>
            <X className="size-4" aria-hidden />
          </Button>
        )}
      </header>
      <ul className="space-y-1">
        {points.map((point) => (
          <li key={point.id} className="flex items-center gap-2 rounded-md border border-border py-1 pl-2">
            <span className="min-w-0 flex-1 break-words text-sm">{point.title}</span>
            <KindBadge kind={point.kind} />
            <Button type="button" variant="ghost" size="icon" className="size-11 md:size-7" aria-label={`Unselect ${point.title}`} onClick={() => onRemove(point.id)}>
              <X className="size-3.5" aria-hidden />
            </Button>
          </li>
        ))}
      </ul>

      <form
        className="flex gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          if (!onGroup(name)) return;
          setName("");
          toast.success("Grouped. Drag the group's title bar to move it.");
        }}
      >
        <Input aria-label="Group name" placeholder="Group name (optional)" value={name} maxLength={TITLE_MAX} onChange={(event) => setName(event.target.value)} className="h-11 sm:h-11 md:h-8" />
        <Button type="submit" variant="outline" className="h-11 sm:h-11 shrink-0 gap-1.5 md:h-8" disabled={thread.locked}>
          <BoxSelect className="size-4" aria-hidden /> Make group
        </Button>
      </form>

      <section aria-label="Ask about these points" className="border-t border-border pt-3">
        {points.length > MAX_SELECTION ? (
          <p className="text-sm text-muted-foreground">Select up to {MAX_SELECTION} points to ask about them together.</p>
        ) : (
          <TutorChat key={points.map((point) => point.id).join()} thread={thread} />
        )}
      </section>
    </div>
  );
}
