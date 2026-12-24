// src/features/linguistic/sentence-of-the-day/components/results/RecallPractice.tsx
/**
 * "Say it from memory": shows only the meaning, the learner types the sentence, and the check
 * runs in the browser. Nothing is sent to the model or saved.
 */
"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { checkRecall, type RecallCheck } from "../../lib/recall";
import { ListenButton } from "@/features/voice/components/ListenButton";

interface RecallPracticeProps {
  sentence: string;
  meaning: string;
  lang?: string;
  language: string;
  onClose: () => void;
}

export function RecallPractice({ sentence, meaning, lang, language, onClose }: RecallPracticeProps) {
  const [attempt, setAttempt] = useState("");
  const [check, setCheck] = useState<RecallCheck | null>(null);

  function submit(event: FormEvent) {
    event.preventDefault();
    if (attempt.trim()) setCheck(checkRecall(sentence, attempt));
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-sm font-medium text-muted-foreground">Say it from memory</h2>
        <p dir="auto" className="break-words text-xl font-semibold">{meaning}</p>
      </div>

      <form onSubmit={submit} className="space-y-3">
        <label htmlFor="recall-attempt" className="block text-sm font-medium">
          The sentence in {language || "the language you are learning"}
        </label>
        <Textarea
          id="recall-attempt"
          autoFocus
          dir="auto"
          lang={lang}
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          maxLength={500}
          value={attempt}
          onChange={(event) => {
            setAttempt(event.target.value);
            setCheck(null);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <div className="flex flex-wrap gap-2">
          <Button type="submit" className="h-11 max-md:flex-1 md:h-9" disabled={!attempt.trim()}>
            Check
          </Button>
          <Button type="button" variant="ghost" className="h-11 md:h-9" onClick={onClose}>
            Show the sentence
          </Button>
        </div>
      </form>

      <div role="status">
        {check && (
          <div className="space-y-2 rounded-lg border bg-muted/40 p-4">
            <p className="text-sm font-medium">
              {check.exact
                ? "Correct. You have it."
                : `${check.matched} of ${check.total} words. Underlined words were missed or different.`}
            </p>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p dir="auto" lang={lang} className="min-w-0 break-words text-lg">
                {check.exact
                  ? sentence
                  : check.words.map((word, index) => (
                      <span key={index}>
                        <span
                          className={cn(
                            !word.matched && "font-semibold text-destructive underline underline-offset-4"
                          )}
                        >
                          {word.text}
                        </span>{sentence.includes(" ") ? " " : ""}
                      </span>
                    ))}
              </p>
              <ListenButton text={sentence} language={language} rate={0.9} label="sentence" className="h-11 shrink-0 md:h-8" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
