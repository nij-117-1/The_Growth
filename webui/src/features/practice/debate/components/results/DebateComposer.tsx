// src/features/practice/debate/components/results/DebateComposer.tsx
/**
 * The turn composer, a dock across the foot of the chat: one input box, with the reply settings
 * behind "Options".
 * When the user holds one side: type an argument and the opponent replies.
 * In "both" mode: pick a side, then type the statement or generate it with AI.
 */
"use client";

import { useState } from "react";
import { Loader2, Send, SlidersHorizontal, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import type { FieldOption } from "@/features/learning/explainer/components/fields";
import { cn } from "@/lib/utils";
import { SIDE_NAME, statementLengthOptions, strategyOptions } from "../../lib/options";
import type { DebateSide, StatementLength, TurnPayload, TurnStrategy, UserSide } from "../../types";

interface DebateComposerProps {
  userSide: UserSide;
  /** Side of the latest statement, or null before the first one. */
  lastSide: DebateSide | null;
  isPending: boolean;
  turnPending: boolean;
  error: string | null;
  onTurn: (payload: TurnPayload) => void;
  onStop: () => void;
}

export function DebateComposer({
  userSide,
  lastSide,
  isPending,
  turnPending,
  error,
  onTurn,
  onStop,
}: DebateComposerProps) {
  const solo = userSide === "both";
  const [pickedSide, setSide] = useState<DebateSide>("pro");
  const [useAi, setUseAi] = useState(false);
  const [text, setText] = useState("");
  const [strategy, setStrategy] = useState<TurnStrategy>("counter");
  const [length, setLength] = useState<StatementLength>("auto");
  const [evidence, setEvidence] = useState("");
  const [optionsOpen, setOptionsOpen] = useState(false);

  const side: DebateSide = userSide === "both" ? pickedSide : userSide;
  const opponent: DebateSide = side === "pro" ? "con" : "pro";
  const mode = solo && useAi ? "ai" : "type";
  const canSubmit = !isPending && (mode === "ai" || text.trim().length > 0);
  const awaitingReply = !solo && lastSide === userSide;

  const payload = (turnSide: DebateSide, turnMode: TurnPayload["mode"], turnText: string): TurnPayload => ({
    side: turnSide,
    mode: turnMode,
    text: turnText,
    strategy,
    evidence: evidence.trim(),
    length,
  });
  // Direction and evidence belong to the user's own AI drafts, never to the opponent's reply.
  const reply = () => onTurn({ ...payload(opponent, "ai", ""), evidence: "" });

  // Typed statements are saved at once, so the box is cleared. An AI turn can fail, so its
  // direction and evidence stay in the fields.
  const submit = () => {
    if (!canSubmit) return;
    onTurn(payload(side, mode, text.trim()));
    if (mode === "type") setText("");
  };

  const replySettings = (
    <div className="grid grid-cols-2 gap-2">
      <OptionSelect
        id="debate_strategy"
        label={solo ? "Tactic" : "Opponent's tactic"}
        value={strategy}
        options={strategyOptions}
        disabled={isPending}
        onChange={(value) => setStrategy(value as TurnStrategy)}
      />
      <OptionSelect
        id="debate_length"
        label={solo ? "Length" : "Reply length"}
        value={length}
        options={statementLengthOptions}
        disabled={isPending}
        onChange={(value) => setLength(value as StatementLength)}
      />
    </div>
  );

  const sendLabel = mode === "ai" ? `Generate ${SIDE_NAME[side]} statement` : solo ? `Add ${SIDE_NAME[side]} statement` : "Send argument";
  // The visible text is part of the accessible name (WCAG 2.5.3), so it is the start of the label.
  const sendText = mode === "ai" ? "Generate" : solo ? "Add" : "Send";
  const small = "min-h-11 px-2 text-xs font-medium text-muted-foreground lg:min-h-7";

  return (
    <div className="shrink-0 border-t border-border bg-card px-4 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:px-6">
      <div className="mx-auto w-full max-w-3xl space-y-2">
      {turnPending && (
        <div role="status" className="flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/5 px-3 py-1 text-sm">
          <Loader2 className="h-4 w-4 shrink-0 text-primary motion-safe:animate-spin" aria-hidden />
          <span className="min-w-0 flex-1">Writing the reply…</span>
          <Button type="button" variant="ghost" size="sm" className="min-h-11 lg:min-h-8" onClick={onStop}>
            Stop waiting
          </Button>
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {awaitingReply && !isPending && (
        <Button type="button" className="h-11 w-full gap-1.5 sm:h-11 lg:h-9" onClick={reply}>
          <Wand2 className="h-4 w-4" aria-hidden />
          Get the opponent&apos;s reply
        </Button>
      )}

      {optionsOpen && (
        <div id="debate_options" className="max-h-[35dvh] space-y-2 overflow-y-auto rounded-lg border bg-card p-3">
          {mode === "ai" && (
            <VoiceInput
              value={evidence}
              onChange={(event) => setEvidence(event.target.value)}
              placeholder="Optional facts to use"
              aria-label="Facts to use in this turn"
              disabled={isPending}
              className="h-11 w-full bg-transparent md:h-11 md:text-base lg:h-8 lg:text-sm"
            />
          )}
          {replySettings}
          {!solo && (
            <Button
              type="button"
              variant="outline"
              className="h-11 gap-1.5 sm:h-11 lg:h-8"
              disabled={isPending || awaitingReply}
              onClick={() => onTurn(payload(side, "ai", text.trim()))}
            >
              <Wand2 className="h-4 w-4" aria-hidden />
              Stuck? Write my turn for me
            </Button>
          )}
        </div>
      )}

      {solo && (
        <div className="grid grid-cols-2 gap-2 sm:flex">
          <Segmented
            label="Side"
            value={side}
            options={[
              { value: "pro", label: SIDE_NAME.pro },
              { value: "con", label: SIDE_NAME.con },
            ]}
            onChange={(value) => setSide(value as DebateSide)}
          />
          <Segmented
            label="Who writes it"
            value={useAi ? "ai" : "type"}
            options={[
              { value: "type", label: "I type" },
              { value: "ai", label: "AI writes" },
            ]}
            onChange={(value) => setUseAi(value === "ai")}
          />
        </div>
      )}

      <div className="rounded-xl border border-input bg-background focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/30">
        <VoiceTextarea
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
              event.preventDefault();
              submit();
            }
          }}
          placeholder={
            mode === "ai"
              ? `Optional direction, e.g. "attack the cost argument"`
              : lastSide
                ? "Answer their point: claim, reason, example…"
                : "Open with your claim and your best reason…"
          }
          maxLength={4000}
          rows={1}
          disabled={isPending}
          aria-label={
            mode === "ai" ? `Direction for the ${SIDE_NAME[side]} statement` : `Your argument (${SIDE_NAME[side]})`
          }
          className="max-h-40 min-h-12 w-full resize-none border-0 bg-transparent shadow-none focus-visible:ring-0 md:text-base lg:text-sm dark:bg-transparent"
        />
        <div className="flex items-center gap-1 px-2 pb-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className={small}
            aria-expanded={optionsOpen}
            aria-controls={optionsOpen ? "debate_options" : undefined}
            onClick={() => setOptionsOpen((open) => !open)}
          >
            <SlidersHorizontal className="size-3.5" aria-hidden />
            Options
          </Button>
          {!solo && !lastSide && (
            <Button type="button" variant="ghost" size="sm" className={small} disabled={isPending} onClick={reply}>
              Let the opponent open
            </Button>
          )}
          <Button
            type="button"
            className="ml-auto h-11 gap-1.5 px-4 sm:h-11 lg:h-9"
            onClick={submit}
            disabled={!canSubmit}
            aria-label={sendLabel}
            title={`${sendLabel} (Ctrl or ⌘ + Enter)`}
          >
            {mode === "ai" ? <Wand2 className="h-4 w-4" aria-hidden /> : <Send className="h-4 w-4" aria-hidden />}
            {sendText}
          </Button>
        </div>
      </div>

        <p className="text-center text-[11px] leading-snug text-muted-foreground">
          {mode === "type" && solo
            ? "Typed statements are saved. The judge and coach send them to the AI model."
            : "Sent to the AI model. AI replies may contain errors."}
        </p>
      </div>
    </div>
  );
}

function Segmented({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: FieldOption[];
  onChange: (value: string) => void;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex items-center gap-0.5 rounded-lg border bg-muted/40 p-0.5 max-sm:flex max-sm:w-full">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "min-h-11 rounded-md px-3 py-1 text-sm font-medium outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50 max-sm:flex-1 lg:min-h-7",
            value === option.value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function OptionSelect({
  id,
  label,
  value,
  options,
  disabled,
  onChange,
}: {
  id: string;
  label: string;
  value: string;
  options: FieldOption[];
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="text-xs text-muted-foreground">
        {label}
      </Label>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger id={id} className="h-11 w-full md:data-[size=default]:h-11 lg:data-[size=default]:h-8">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option.value} value={option.value} className="max-lg:min-h-11">
              {option.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
