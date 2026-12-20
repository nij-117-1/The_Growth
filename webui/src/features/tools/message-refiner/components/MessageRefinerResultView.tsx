"use client";
// The last refined message. The subject and message can be edited by hand (saved by the page), and
// "Edit with AI" applies one instruction to the current text and replaces it with the reply.

import { useEffect, useState } from "react";
import { Copy, FileText, ListChecks, MessageSquareText, Sparkles, Trash2, Volume2, VolumeX } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import { Label } from "@/components/ui/label";
import { editMessageAction } from "../actions";
import { toneOptions } from "../options";
import type { SavedMessageRefinement } from "../lib/persistence";
import { copyText, speakText, stopSpeaking } from "../lib/speech";
import { EDIT_INSTRUCTION_MAX, MESSAGE_MAX, SUBJECT_MAX } from "../lib/validate";
import type { MessageRefinerResult } from "../types";

interface MessageRefinerResultViewProps {
  saved: SavedMessageRefinement;
  onChange: (saved: SavedMessageRefinement) => void;
  onClear: () => Promise<void>;
}

export function MessageRefinerResultView({ saved, onChange, onClear }: MessageRefinerResultViewProps) {
  const [instruction, setInstruction] = useState("");
  const [busy, setBusy] = useState(false);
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

  async function runAiEdit() {
    setBusy(true);
    setError(null);
    const next = await editMessageAction({
      message: result.refinedMessage,
      subjectLine: result.subjectLine,
      instruction,
      tone: form.tone,
      audience: form.audience,
      goal: form.goal,
    });
    setBusy(false);
    if (!next.ok) {
      setError(next.error);
      return;
    }
    onChange({ ...saved, result: next.data });
    setInstruction("");
    toast.success("Edit applied.");
  }

  const canEdit = instruction.trim() !== "" && result.refinedMessage.trim() !== "" && !busy;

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
            <VoiceInput className="h-11 md:h-8"
              id="mr-subject"
              placeholder="e.g. Moving our call to later"
              value={result.subjectLine}
              onChange={(event) => update({ subjectLine: event.target.value })}
              disabled={busy}
              maxLength={SUBJECT_MAX}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="mr-refined">Message</Label>
            <VoiceTextarea
              id="mr-refined"
              className="min-h-40"
              value={result.refinedMessage}
              onChange={(event) => update({ refinedMessage: event.target.value })}
              disabled={busy}
              maxLength={MESSAGE_MAX}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button
              type="button"
              variant="outline"
              className="h-11 sm:h-8"
              onClick={() => void copyText(result.refinedMessage, "Message")}
              disabled={!hasMessage}
            >
              <Copy />
              Copy message
            </Button>
            <Button type="button" variant="outline" className="h-11 sm:h-8" onClick={toggleListen} disabled={!hasMessage}>
              {speaking ? <VolumeX /> : <Volume2 />}
              {speaking ? "Stop reading" : "Listen"}
            </Button>
            <Button
              type="button"
              variant={confirmClear ? "destructive" : "ghost"}
              className="h-11 sm:h-8 sm:ml-auto"
              onClick={() => void clearResult()}
              onBlur={() => setConfirmClear(false)}
              disabled={busy}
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
            <VoiceTextarea
              id="mr-instruction"
              placeholder="e.g. make it shorter, sound less formal, add a deadline"
              value={instruction}
              onChange={(event) => setInstruction(event.target.value)}
              disabled={busy}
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
          <div>
            <Button type="button" variant="outline" className="h-11 sm:h-8" onClick={runAiEdit} disabled={!canEdit}>
              <Sparkles />
              {busy ? "Editing…" : "Edit with AI"}
            </Button>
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
                <li key={index}>{change}</li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      {form.message.trim() !== "" ? (
        <details className="rounded-xl border bg-card p-4 text-sm">
          <summary className="flex min-h-11 cursor-pointer items-center gap-2 font-medium md:min-h-8">
            <FileText className="size-4 shrink-0" />
            Your draft
            <span className="min-w-0 truncate font-normal text-muted-foreground">{form.message}</span>
          </summary>
          <p className="mt-3 whitespace-pre-wrap text-muted-foreground select-text">{form.message}</p>
        </details>
      ) : null}
    </div>
  );
}
