// src/features/agent-builder/components/chat/memory-dialog.tsx
/**
 * Dialog on the chat page that shows the memory the agent keeps about the
 * signed-in user, with the same editor as the Memory page.
 */
"use client";

import { useCallback } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { MemoryEditor } from "../memory/memory-editor";

interface MemoryDialogProps {
  agentId: string;
  agentName: string;
  /** Off until the agent's setup turns on "Remember users across chats". */
  enabled: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function MemoryDialog({ agentId, agentName, enabled, open, onOpenChange }: MemoryDialogProps) {
  const close = useCallback(() => onOpenChange(false), [onOpenChange]);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[100svh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Memory for {agentName}</DialogTitle>
          <DialogDescription>
            What {agentName} remembers about you. It is used in every chat with this agent. You can edit it, and the agent may update it during chats. Clear the text to forget everything.
          </DialogDescription>
        </DialogHeader>
        {open && !enabled && (
          <p className="text-sm text-muted-foreground">
            Memory is off for {agentName}. Turn on &quot;Remember users across chats&quot; in Agent Builder to let it remember you.
          </p>
        )}
        {open && enabled && <MemoryEditor agentId={agentId} onDone={close} />}
      </DialogContent>
    </Dialog>
  );
}
