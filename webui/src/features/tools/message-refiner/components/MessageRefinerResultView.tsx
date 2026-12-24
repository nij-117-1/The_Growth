"use client";
// The last refined message. The subject and message can be edited by hand (saved by the page), and
// "Edit with AI" applies one instruction to the current text and replaces it with the reply.

import { useEffect, useState } from "react";
import { Copy, FileText, ListChecks, MessageSquareText, Sparkles, Trash2, Undo2, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import { Label } from "@/components/ui/label";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { editMessageAction } from "../actions";
import { toneOptions } from "../options";
import type { SavedMessageRefinement } from "../lib/persistence";
import { copyText, speakText, stopSpeaking } from "../lib/speech";
import { EDIT_INSTRUCTION_MAX, MESSAGE_MAX, SUBJECT_MAX } from "../lib/validate";
import type { MessageRefinerResult } from "../types";

interface MessageRefinerResultViewProps {
  saved: SavedMessageRefinement;
  /** A new refine is running, so this result is about to be replaced. */
  locked: boolean;
  /** An AI edit is running. Held by the page, which also blocks refining meanwhile. */
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  onChange: (saved: SavedMessageRefinement) => void;
  onClear: () => Promise<void>;
}

const QUICK_EDITS = [
  { label: "Shorter", instruction: "Make it shorter." },
  { label: "Warmer", instruction: "Make it sound warmer." },
  { label: "More direct", instruction: "Make it more direct." },
];

export function MessageRefinerResultView({ saved, locked, busy, onBusyChange, onChange, onClear }: MessageRefinerResultViewProps) {
  const [instruction, setInstruction] = useState("");
  // The result before the last AI edit, so one tap brings it back.
  const [previous, setPrevious] = useState<{ before: MessageRefinerResult; after: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [speaking, setSpeaking] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const { form, result } = saved;
  const toneLabel = toneOptions.find((option) => option.value === form.tone)?.label ?? form.tone;
  const hasMessage = result.refinedMessage.trim() !== "";

  // Stop read-aloud when this result leaves the screen.
  useEffect(() => () => stopSpeaking(), []);

  function update(patch: Partial<MessageRefinerResult>) {
    onChange({ ...saved, result: { ...result, ...patch } });
  }

  /** Starts or stops read-aloud. The button shows which one it will do. */
  function toggleListen() {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    if (speakText(result.refinedMessage, () => setSpeaking(false))) setSpeaking(true);
  }

  async function clearResult() {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    stopSpeaking();
    setConfirmClear(false);
    await onClear();
  }

  async function runAiEdit(request: string) {
    onBusyChange(true);
    setError(null);
    const next = await editMessageAction({
      message: result.refinedMessage,
      subjectLine: result.subjectLine,
      instruction: request,
      tone: form.tone,
      audience: form.audience,
      goal: form.goal,
    }).catch(() => ({ ok: false as const, error: "Could not reach the server. Your message is unchanged." }));
    onBusyChange(false);
    if (!next.ok) {
      setError(next.error);
      return;
    }
    setPrevious({ before: result, after: next.data.refinedMessage });
    onChange({ ...saved, result: next.data });
    setInstruction("");
    toast.success("Edit applied.");
  }

  function undoEdit() {
    if (!previous) return;
    onChange({ ...saved, result: previous.before });
    setPrevious(null);
    toast.success("AI edit undone.");
  }

  // Undo is offered only while the message is still the AI's edit, so it never throws away hand edits.
  const canUndo = previous !== null && previous.after === result.refinedMessage;
  const frozen = busy || locked;
  const canRun = hasMessage && !frozen;

  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <MessageSquareText className="size-4" />
            Refined message · {toneLabel}
          </CardTitle>
          <CardDescription>
            AI-generated. Check names, dates, and facts before you send. Hand edits are saved to your account automatically.
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="mr-subject">Subject line (optional)</Label>
            <VoiceInput className="h-11 lg:h-8"
              id="mr-subject"
              placeholder="e.g. Moving our call to later"
              value={result.subjectLine}
              onChange={(event) => update({ subjectLine: event.target.value })}
              disabled={frozen}
              maxLength={SUBJECT_MAX}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="mr-refined">Message</Label>
            <VoiceTextarea
              id="mr-refined"
              className="min-h-40 max-lg:max-h-[50dvh]"
              value={result.refinedMessage}
              onChange={(event) => update({ refinedMessage: event.target.value })}
              disabled={frozen}
              maxLength={MESSAGE_MAX}
            />
          </div>
          <div className="flex flex-wrap gap-2 max-sm:grid max-sm:grid-cols-2">
            <Button
              type="button"
              variant="outline"
              className="h-11 lg:h-8"
              onClick={() => void copyText(result.refinedMessage, "Message")}
              disabled={!hasMessage}
            >
              <Copy />
              Copy message
            </Button>
            <Button type="button" variant="outline" className="h-11 lg:h-8" onClick={toggleListen} disabled={!hasMessage}>
              {speaking ? <VolumeX /> : <Volume2 />}
              {speaking ? "Stop reading" : "Listen"}
            </Button>
            <Button
              type="button"
              variant={confirmClear ? "destructive" : "ghost"}
              className="h-11 max-sm:col-span-2 max-sm:mt-2 sm:ml-auto lg:h-8"
              onClick={() => void clearResult()}
              onBlur={() => setConfirmClear(false)}
              disabled={frozen}
            >
              <Trash2 />
              {confirmClear ? "Tap again to clear result" : "Clear result"}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="mr-instruction">Change it with AI</Label>
            <div className="flex flex-wrap gap-2" role="group" aria-label="Quick edits">
              {QUICK_EDITS.map((edit) => (
                <Button
                  key={edit.label}
                  type="button"
                  variant="outline"
                  className="h-11 lg:h-8"
                  onClick={() => void runAiEdit(edit.instruction)}
                  disabled={!canRun}
                >
                  {edit.label}
                </Button>
              ))}
            </div>
            <VoiceTextarea
              id="mr-instruction"
              placeholder="e.g. make it shorter, sound less formal, add a deadline"
              value={instruction}
              onChange={(event) => setInstruction(event.target.value)}
              disabled={frozen}
              maxLength={EDIT_INSTRUCTION_MAX}
            />
            <p className="text-xs text-muted-foreground">
              Sends the current message, subject line, tone, audience, goal, and your instruction to an AI model. The reply replaces the message above.
            </p>
          </div>
          {error ? (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-11 lg:h-8"
              onClick={() => void runAiEdit(instruction)}
              disabled={!canRun || instruction.trim() === ""}
            >
              <Sparkles />
              {busy ? "Editing…" : "Edit with AI"}
            </Button>
            {canUndo ? (
              <Button type="button" variant="ghost" className="h-11 lg:h-8" onClick={undoEdit} disabled={frozen}>
                <Undo2 />
                Undo AI edit
              </Button>
            ) : null}
            {busy ? (
              <p role="status" className="text-sm text-muted-foreground">
                Editing your message…
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {result.changes.length > 0 ? (
        <Card className="bg-success/10 ring-success/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ListChecks className="size-4" />
              What changed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {result.changes.map((change, index) => (
                <li key={index}>
                  <MarkdownContent content={change} enableMath={false} listen={false} layout="prose" size="compact" />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      {form.message.trim() !== "" ? (
        <details className="rounded-xl border bg-card p-4 text-sm">
          <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-medium lg:min-h-8">
            <FileText className="size-4 shrink-0" />
            <span className="max-lg:shrink-0">Your draft</span>
            <span className="min-w-0 truncate font-normal text-muted-foreground">{form.message}</span>
          </summary>
          <p className="mt-3 whitespace-pre-wrap text-muted-foreground select-text [overflow-wrap:anywhere]">{form.message}</p>
        </details>
      ) : null}
    </div>
  );
}
