/**
 * "Ask" button for every Linguistic page. It sits in the navbar, so it never covers a page's
 * buttons or a chat composer, and opens a side panel.
 */
"use client";

import { useState, useTransition } from "react";
import { MessageCircleQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { InNavbar } from "@/features/navigation/components/NavbarSlot";
import { useLanguagePair } from "../../language-profiles/components/LanguagePairProvider";
import { askAssistantAction } from "../actions/ask";
import { HISTORY_MAX, QUESTION_MAX, readHistory, type Entry } from "../lib/ask";
import { PhraseRow } from "./PhraseRow";

const EXAMPLES = ["I'm at the pharmacy. What do I say?", "What does this notice mean?", "Is this polite enough?"];

export function AskAssistant() {
  const { profile, chosen } = useLanguagePair();
  const storageKey = `linguistic-ask:v1:${profile.id}:${profile.targetLanguage}`;
  const [question, setQuestion] = useState("");
  const [saved, setSaved] = useState<{ key: string; entries: Entry[] }>({ key: "", entries: [] });
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const entries = saved.key === storageKey ? saved.entries : [];

  if (!chosen) return null;

  function load(open: boolean) {
    if (!open || saved.key === storageKey) return;
    let raw: string | null = null;
    try {
      raw = sessionStorage.getItem(storageKey);
    } catch {
      // Storage blocked: the history lasts while this page is open.
    }
    setSaved({ key: storageKey, entries: readHistory(raw) });
  }

  function ask() {
    const text = question.trim();
    if (!text || isPending) return;
    setError(null);
    startTransition(async () => {
      try {
        const result = await askAssistantAction({
          question: text,
          history: entries
            .slice(0, 3)
            .reverse()
            .map((entry) => ({ question: entry.question, answer: entry.answer.short_answer.slice(0, 2000) })),
        });
        if (!result.ok) {
          setError(result.error);
          return;
        }
        const next = [{ question: text, answer: result.data }, ...entries].slice(0, HISTORY_MAX);
        setSaved({ key: storageKey, entries: next });
        setQuestion("");
        try {
          sessionStorage.setItem(storageKey, JSON.stringify(next));
        } catch {
          // Storage blocked or full: keep the answer on screen only.
        }
      } catch {
        setError("Could not reach the server. Try again.");
      }
    });
  }

  return (
    <InNavbar>
      <Sheet onOpenChange={load}>
        <SheetTrigger asChild>
          <Button type="button" variant="outline" size="sm" className="gap-1.5" aria-label="Ask the language assistant">
            <MessageCircleQuestion className="size-4" aria-hidden />
            <span className="max-sm:sr-only">Ask</span>
          </Button>
        </SheetTrigger>
        <SheetContent className="gap-0 data-[side=right]:w-full data-[side=right]:sm:max-w-md">
          <SheetHeader className="pr-14">
            <SheetTitle>Ask about {profile.targetLanguage}</SheetTitle>
            <SheetDescription>
              Your question, level, goal and recent mistakes are sent to the AI model. Answers are
              AI-generated and can be wrong.
            </SheetDescription>
          </SheetHeader>

          <form
            className="space-y-2 border-b px-4 pb-4"
            onSubmit={(event) => {
              event.preventDefault();
              ask();
            }}
          >
            <Textarea
              value={question}
              onChange={(event) => setQuestion(event.target.value)}
              maxLength={QUESTION_MAX}
              rows={3}
              dir="auto"
              aria-label="Your question"
              placeholder="Ask, or paste something you saw"
              className="max-h-40 text-base md:text-sm"
            />
            <Button type="submit" className="h-11 w-full md:h-9" disabled={isPending || !question.trim()}>
              {isPending ? "Thinking…" : "Ask"}
            </Button>
            {error && (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            )}
          </form>

          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-4 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <p role="status" className="sr-only">
              {isPending ? "Thinking" : entries.length ? "Answer ready" : ""}
            </p>
            {entries.length === 0 ? (
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Try one of these:</p>
                {EXAMPLES.map((example) => (
                  <Button
                    key={example}
                    type="button"
                    variant="secondary"
                    className="h-auto min-h-11 w-full justify-start text-left whitespace-normal"
                    onClick={() => setQuestion(example)}
                  >
                    {example}
                  </Button>
                ))}
              </div>
            ) : (
              entries.map((entry, index) => (
                <article key={entries.length - index} className="space-y-2">
                  <h3 dir="auto" className="break-words font-semibold">
                    {entry.question}
                  </h3>
                  <p dir="auto" className="whitespace-pre-line break-words">
                    {entry.answer.short_answer}
                  </p>
                  <ul className="space-y-2">
                    {entry.answer.phrases.map((item, position) => (
                      <PhraseRow key={position} item={item} language={profile.targetLanguage} />
                    ))}
                  </ul>
                </article>
              ))
            )}
          </div>
        </SheetContent>
      </Sheet>
    </InNavbar>
  );
}
