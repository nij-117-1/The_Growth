"use client";

/** One card of the deck. A lock keeps AI from changing it; typing still works. */
import { useState } from "react";
import { Loader2, Lock, LockOpen, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import { cn } from "@/lib/utils";

const QUICK = ["Shorter", "Friendlier", "Stricter"];

interface DeckCardProps {
  id: string;
  title: string;
  hint?: string;
  placeholder?: string;
  value: string;
  onChange: (value: string) => void;
  /** AI controls. Extra cards, which match no known part, have none. */
  ai?: {
    locked: boolean;
    busy: boolean;
    disabled: boolean;
    onLock: () => void;
    /** An empty request writes the card again. */
    onRewrite: (request: string) => void;
  };
}

export function DeckCard({ id, title, hint, placeholder, value, onChange, ai }: DeckCardProps) {
  const [request, setRequest] = useState("");
  const inputId = `deck-${id}`;
  const blocked = !ai || ai.locked || ai.disabled;

  function rewrite(text: string) {
    ai?.onRewrite(text);
    setRequest("");
  }

  return (
    <li className={cn("flex min-w-0 flex-col gap-2 rounded-xl border bg-card p-3", ai?.locked && "border-primary/50")}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <label htmlFor={inputId} className="block text-sm font-semibold">{title}</label>
          {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
        </div>
        {ai && (
          <Button type="button" variant={ai.locked ? "secondary" : "ghost"} size="icon" className="size-11 shrink-0 md:size-8" aria-pressed={ai.locked} aria-label={`Lock ${title} against AI changes`} title={ai.locked ? "Locked: AI will not change it" : "Lock"} onClick={ai.onLock}>
            {ai.locked ? <Lock aria-hidden="true" /> : <LockOpen aria-hidden="true" />}
          </Button>
        )}
      </div>

      <VoiceTextarea
        id={inputId}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        readOnly={ai?.busy}
        className="max-h-64 min-h-24 flex-1 text-base md:text-sm"
      />

      {ai && (
        <details className="text-sm">
          <summary className="min-h-11 cursor-pointer content-center text-muted-foreground md:min-h-8">
            <span className="inline-flex items-center gap-2">
              {ai.busy ? <Loader2 className="size-4 animate-spin" aria-hidden="true" /> : <Sparkles className="size-4" aria-hidden="true" />}
              {ai.busy ? "Writing…" : "Change with AI"}
            </span>
          </summary>
          {ai.locked ? (
            <p className="text-xs text-muted-foreground">Unlock this card to change it with AI.</p>
          ) : (
            <div className="space-y-2 pt-1">
              <div className="flex flex-wrap gap-1.5">
                <Button type="button" variant="outline" size="sm" className="h-11 md:h-7" disabled={blocked} onClick={() => rewrite("")}>
                  {value.trim() ? "Try another" : "Write it"}
                </Button>
                {value.trim() &&
                  QUICK.map((label) => (
                    <Button key={label} type="button" variant="outline" size="sm" className="h-11 md:h-7" disabled={blocked} onClick={() => rewrite(`Make it ${label.toLowerCase()}.`)}>
                      {label}
                    </Button>
                  ))}
              </div>
              <div className="flex gap-2">
                <VoiceInput
                  wrapperClassName="min-w-0 flex-1"
                  value={request}
                  maxLength={500}
                  onChange={(event) => setRequest(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter" || event.nativeEvent.isComposing) return;
                    event.preventDefault();
                    if (!blocked && request.trim()) rewrite(request);
                  }}
                  placeholder="Or say what to change"
                  aria-label={`What to change in ${title}`}
                  className="h-11 text-base md:h-8 md:text-sm"
                />
                <Button type="button" variant="outline" className="h-11 shrink-0 md:h-8" disabled={blocked || !request.trim()} onClick={() => rewrite(request)}>
                  Apply
                </Button>
              </div>
            </div>
          )}
        </details>
      )}
    </li>
  );
}
