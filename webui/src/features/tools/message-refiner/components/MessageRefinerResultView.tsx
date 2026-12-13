"use client";
// The last refined message. The subject and message can be edited by hand (saved by the page), and
// "Edit with AI" applies one instruction to the current text and replaces it with the reply.

import { useState } from "react";
import { Copy, FileText, ListChecks, MessageSquareText, Sparkles, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { editMessageAction } from "../actions";
import { toneOptions } from "../options";
import type { SavedMessageRefinement } from "../lib/persistence";
import { copyText, speakText } from "../lib/speech";
import { EDIT_INSTRUCTION_MAX, MESSAGE_MAX, SUBJECT_MAX } from "../lib/validate";
import type { MessageRefinerResult } from "../types";

interface MessageRefinerResultViewProps {
  saved: SavedMessageRefinement;
  onChange: (saved: SavedMessageRefinement) => void;
}

export function MessageRefinerResultView({ saved, onChange }: MessageRefinerResultViewProps) {
  const [instruction, setInstruction] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { form, result } = saved;
  const toneLabel = toneOptions.find((option) => option.value === form.tone)?.label ?? form.tone;

  function update(patch: Partial<MessageRefinerResult>) {
    onChange({ ...saved, result: { ...result, ...patch } });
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
          <CardDescription>Edit the text by hand. Changes are saved automatically.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col gap-5">
          <div className="flex flex-col gap-2">
            <Label htmlFor="mr-subject">Subject line (optional)</Label>
            <Input className="h-11 md:h-8"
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
            <Textarea
              id="mr-refined"
              className="min-h-40"
              value={result.refinedMessage}
              onChange={(event) => update({ refinedMessage: event.target.value })}
              disabled={busy}
              maxLength={MESSAGE_MAX}
            />
          </div>
          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" className="h-11 sm:h-8" onClick={() => void copyText(result.refinedMessage, "Message")}>
              <Copy />
              Copy message
            </Button>
            <Button type="button" variant="outline" className="h-11 sm:h-8" onClick={() => speakText(result.refinedMessage)}>
              <Volume2 />
              Listen
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="mr-instruction">Change it with AI</Label>
            <Textarea
              id="mr-instruction"
              placeholder="e.g. make it shorter, sound less formal, add a deadline"
              value={instruction}
              onChange={(event) => setInstruction(event.target.value)}
              disabled={busy}
              maxLength={EDIT_INSTRUCTION_MAX}
            />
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
        <Card className="bg-emerald-50 dark:bg-emerald-950/30">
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
          <summary className="flex cursor-pointer items-center gap-2 font-medium">
            <FileText className="size-4" />
            Your draft
            <span className="truncate font-normal text-muted-foreground">{form.message}</span>
          </summary>
          <p className="mt-3 whitespace-pre-wrap text-muted-foreground select-text">{form.message}</p>
        </details>
      ) : null}
    </div>
  );
}
