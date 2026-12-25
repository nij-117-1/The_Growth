// src/features/agent-builder/components/chat/context-bar.tsx
/**
 * Line above the composer: how much of the conversation the model is sent, the
 * Compress button, and the summary (view, edit, remove) once compressed.
 */
"use client";

import { useState, useTransition } from "react";
import { FileText, Loader2, Minimize2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import {
  compressChat,
  removeChatCompression,
  updateChatSummary,
  type ChatContext,
  type CompressionResult,
} from "../../actions/chat-actions";
import {
  HISTORY_WINDOW,
  MAX_SUMMARY_CHARS,
  MIN_MESSAGES_TO_COMPRESS,
  SUGGEST_AT_MESSAGES,
  SUGGEST_AT_TOKENS,
} from "../../lib/compression";
import { TwoTapDeleteButton } from "../two-tap-delete-button";

interface ContextBarProps {
  agentId: string;
  threadId: string;
  context: ChatContext;
  /** True while a reply is streaming or a tool waits for approval. */
  blocked: boolean;
  onChanged: () => Promise<unknown>;
  /** Lets the chat hold back sending while the summary is being written. */
  onPendingChange: (pending: boolean) => void;
}

function statusText({ newMessages, approxTokens, compression }: ChatContext) {
  const size = approxTokens >= 1000 ? `${(approxTokens / 1000).toFixed(1)}k` : String(approxTokens);
  if (newMessages > HISTORY_WINDOW) {
    return `${newMessages - HISTORY_WINDOW} older messages are no longer sent to the model. About ${size} tokens of history.`;
  }
  const since = compression ? " since the summary" : "";
  return `Context: ${newMessages} of ${HISTORY_WINDOW} messages${since}, about ${size} tokens.`;
}

export function ContextBar({ agentId, threadId, context, blocked, onChanged, onPendingChange }: ContextBarProps) {
  const [pending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const { compression } = context;
  const tooShort = context.newMessages < MIN_MESSAGES_TO_COMPRESS;
  const suggest = context.newMessages >= SUGGEST_AT_MESSAGES || context.approxTokens >= SUGGEST_AT_TOKENS;

  function run(action: () => Promise<CompressionResult>, done: string) {
    onPendingChange(true);
    startTransition(async () => {
      try {
        const result = await action();
        if (result.ok) {
          await onChanged();
          setOpen(false);
          toast.success(done);
        } else {
          toast.error(result.error);
        }
      } catch {
        toast.error("Something went wrong. Try again.");
      } finally {
        onPendingChange(false);
      }
    });
  }

  if (context.newMessages === 0 && !compression) return null;

  return (
    <div className="shrink-0 px-3 sm:px-6">
      <div className="mx-auto flex w-full max-w-3xl flex-wrap items-center justify-end gap-x-2 text-xs text-muted-foreground">
        <p role="status" className="mr-auto min-w-0">
          {pending ? "Summarising the conversation..." : statusText(context)}
          {!pending && suggest && !tooShort && <span className="font-medium text-foreground"> Compressing is recommended.</span>}
        </p>
        {compression && (
          <Button
            variant="ghost"
            className="h-11 px-2 text-xs md:h-8"
            disabled={pending}
            onClick={() => {
              setDraft(compression.summary);
              setOpen(true);
            }}
          >
            <FileText aria-hidden="true" /> Summary
          </Button>
        )}
        <Button
          variant={suggest && !tooShort ? "outline" : "ghost"}
          className="h-11 px-2 text-xs md:h-8"
          disabled={pending || blocked || tooShort}
          title={tooShort ? "Too short to compress yet" : "Summarise the conversation so far to save context"}
          onClick={() => run(() => compressChat(agentId, threadId), "Conversation compressed")}
        >
          {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Minimize2 aria-hidden="true" />}
          Compress
        </Button>
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[100dvh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Conversation summary</DialogTitle>
            <DialogDescription>
              AI-generated. The model gets this instead of the messages above the divider. Correct anything that is wrong.
            </DialogDescription>
          </DialogHeader>
          <Textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={MAX_SUMMARY_CHARS}
            aria-label="Summary"
            className="max-h-[50dvh] min-h-60 text-base md:text-sm"
          />
          <DialogFooter className="gap-2 sm:justify-between">
            <TwoTapDeleteButton
              label="the summary"
              busy={pending}
              onConfirm={() => run(() => removeChatCompression(agentId, threadId), "Compression removed")}
            />
            <Button
              className="h-11 md:h-9"
              disabled={pending || blocked || !draft.trim() || draft === compression?.summary}
              onClick={() => run(() => updateChatSummary(agentId, threadId, draft), "Summary saved")}
            >
              Save summary
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
