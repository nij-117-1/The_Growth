/** A short check on the set: hear or see a line, pick its meaning. Marked in code. */
"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { speechLang } from "@/features/voice/lib/speech-lang";
import { recordMistakeAction, recordPracticeAction } from "@/features/linguistic/memory/actions";
import { cn } from "@/lib/utils";
import { buildQuiz, type Question } from "../lib/quiz";
import { nextPlace } from "../lib/progress";
import type { Situation } from "../lib/situation";

interface Props {
  set: Situation;
  placeId: string;
  language: string;
  /** Place ids practised so far, to pick the next stop after this one. */
  practised: readonly string[];
}

export function SelfCheck({ set, placeId, language, practised }: Props) {
  const router = useRouter();
  // Finishing this place marks it practised, so it is not suggested again.
  const stop = nextPlace([...practised, placeId], placeId);
  const [quiz, setQuiz] = useState<Question[] | null>(null);
  const [index, setIndex] = useState(0);
  const [choice, setChoice] = useState<string | null>(null);
  const [right, setRight] = useState(0);
  const [saveError, setSaveError] = useState<string | null>(null);

  async function save(task: () => Promise<{ ok: true } | { ok: false; error: string }>) {
    try {
      const result = await task();
      if (!result.ok) setSaveError(result.error);
      return result.ok;
    } catch {
      setSaveError("Could not reach the server, so this was not saved.");
      return false;
    }
  }

  function start() {
    setQuiz(buildQuiz(set));
    setIndex(0);
    setChoice(null);
    setRight(0);
    setSaveError(null);
  }

  function answer(question: Question, option: string) {
    setChoice(option);
    const { text, meaning } = question.line;
    if (option === meaning) return setRight((count) => count + 1);
    void save(() => recordMistakeAction({ wrong: option, right: text, note: meaning, activity: "situation" }));
  }

  async function next(total: number) {
    setChoice(null);
    setIndex(index + 1);
    if (index + 1 < total) return;
    if (await save(() => recordPracticeAction({ activity: "situation", topic: placeId }))) router.refresh();
  }

  const question = quiz?.[index];

  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4">
      <h3 className="font-semibold">Check yourself</h3>
      {!quiz ? (
        <>
          <p className="text-sm text-muted-foreground">
            Hear or see a line and pick what it means. Finishing marks this place as practised.
          </p>
          <Button type="button" className="h-11 md:h-9" onClick={start}>
            Start the check
          </Button>
        </>
      ) : !question ? (
        <>
          <p role="status" className="font-medium">
            You got {right} of {quiz.length}.
            {right < quiz.length && " The ones you missed are now in My Words for review."}
          </p>
          {stop && (
            <div className="rounded-lg border border-border bg-muted/50 p-3 text-sm">
              <p className="text-muted-foreground">Next stop</p>
              <p className="font-medium">{stop.title}</p>
              <Button asChild className="mt-2 h-11 gap-2 md:h-9">
                <Link href={`/linguistic/everyday?place=${stop.id}`}>
                  Go to {stop.title}
                  <ArrowRight className="size-4" aria-hidden />
                </Link>
              </Button>
            </div>
          )}
          <Button type="button" variant="outline" className="h-11 md:h-9" onClick={start}>
            Try again
          </Button>
        </>
      ) : (
        <div key={index} className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Question {index + 1} of {quiz.length}: what does this {question.mode === "hear" ? "line you hear" : "text"} mean?
          </p>
          {question.mode === "hear" && (
            <ListenButton text={question.line.text} language={language} rate={0.85} label="the line" caption="Play line" />
          )}
          {question.mode === "see" || choice !== null ? (
            <p className="text-2xl break-words" dir="auto" lang={speechLang(language)}>
              {question.line.text}
              {question.line.reading && <span className="block text-sm text-muted-foreground">{question.line.reading}</span>}
            </p>
          ) : (
            <details className="text-sm">
              <summary className="min-h-11 cursor-pointer py-3 md:min-h-0 md:py-0">No sound? Show the text</summary>
              <p className="text-2xl break-words" dir="auto" lang={speechLang(language)}>
                {question.line.text}
              </p>
              <p className="text-muted-foreground">{question.line.reading}</p>
            </details>
          )}
          <div role="group" aria-label="Meanings" className="grid gap-2 md:grid-cols-2">
            {question.options.map((option) => {
              const correct = choice !== null && option === question.line.meaning;
              const wrong = option === choice && !correct;
              return (
                <Button
                  key={option}
                  type="button"
                  variant="outline"
                  className={cn(
                    "h-auto min-h-11 justify-start gap-2 py-2 text-left whitespace-normal disabled:opacity-100",
                    correct && "border-success bg-success/10",
                    wrong && "border-destructive bg-destructive/10",
                  )}
                  disabled={choice !== null}
                  onClick={() => answer(question, option)}
                >
                  {correct && <Check className="size-4 shrink-0" aria-hidden />}
                  {wrong && <X className="size-4 shrink-0" aria-hidden />}
                  {option}
                </Button>
              );
            })}
          </div>
          {choice !== null && (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p role="status" className="text-sm font-medium">
                {choice === question.line.meaning ? "Correct." : `It means: ${question.line.meaning}`}
              </p>
              <Button type="button" className="h-11 md:h-9" onClick={() => void next(quiz.length)}>
                {index + 1 < quiz.length ? "Next" : "Finish"}
              </Button>
            </div>
          )}
        </div>
      )}
      {saveError && (
        <p role="alert" className="text-sm text-destructive">
          {saveError}
        </p>
      )}
    </section>
  );
}
