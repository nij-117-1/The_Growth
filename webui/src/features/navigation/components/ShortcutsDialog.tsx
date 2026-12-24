// src/features/navigation/components/ShortcutsDialog.tsx
/** Lists the app-wide keyboard shortcuts. Opens with "?" or from the account menu. */
"use client";

import { useEffect } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { isTypingTarget } from "@/lib/keyboard";

const SHORTCUTS = [
  { keys: ["Ctrl / ⌘", "K"], action: "Search pages" },
  { keys: ["Ctrl / ⌘", "B"], action: "Open or close the sidebar" },
  { keys: ["↑", "↓", "Enter"], action: "Pick a search result" },
  { keys: ["Esc"], action: "Close a menu, drawer or dialog" },
  { keys: ["?"], action: "Show this list" },
];

export function ShortcutsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "?" || event.defaultPrevented || event.ctrlKey || event.metaKey || isTypingTarget(event.target)) return;
      // Leave an open dialog alone.
      if (document.querySelector('[role="dialog"]')) return;
      event.preventDefault();
      onOpenChange(true);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onOpenChange]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md max-lg:max-h-[85dvh] max-lg:overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Keyboard shortcuts</DialogTitle>
          <DialogDescription>Some pages add their own, such as the notes editor.</DialogDescription>
        </DialogHeader>
        <dl className="space-y-2">
          {SHORTCUTS.map((shortcut) => (
            <div key={shortcut.action} className="flex items-center justify-between gap-3">
              <dt className="text-sm">{shortcut.action}</dt>
              <dd className="flex shrink-0 gap-1">
                {shortcut.keys.map((key) => (
                  <kbd key={key} className="rounded border bg-muted px-1.5 py-0.5 font-mono text-xs">
                    {key}
                  </kbd>
                ))}
              </dd>
            </div>
          ))}
        </dl>
      </DialogContent>
    </Dialog>
  );
}
