/**
 * One review round: recall, reveal, then say whether you knew it. New words ask for the meaning;
 * words recalled twice ask you to produce them from the meaning, which is harder.
 */
"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { speechLang } from "@/features/voice/lib/speech-lang";
import { answerWordAction } from "../actions/words";
import { SOURCE_LABELS } from "../lib/schedule";
import type { SavedWord } from "../types";

/** What the finished round says next. Optional, so other callers keep their simple finish screen. */
export interface RoundProgress {
  /** Words due now, including the ones in this round that were answered "Not yet". */
  dueLeft: number;
  /** When the next word comes back, e.g. "in 2 h", or null when nothing is scheduled. */
  nextLabel: string | null;
  onMore: () => void;
}

interface ReviewRoundProps {
  cards: SavedWord[];
  progress?: RoundProgress;
  onSaved: (words: SavedWord[]) => void;
  onDone: () => void;
}

export function ReviewRound({ cards, progress, onSaved, onDone }: ReviewRoundProps) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [known, setKnown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const card = cards[index];

  if (!card) {
    if (!progress) {
      return (
        <Card>
          <CardContent role="status" className="space-y-3 p-5">
            <p className="text-lg font-semibold">
              Round done. You knew {known} of {cards.length}.
            </p>
            <p className="text-sm text-muted-foreground">
              Words you knew come back later. The rest stay ready for another try.
            </p>
            <Button type="button" className="h-11 md:h-9" onClick={onDone}>
              Back to my words
            </Button>
          </CardContent>
        </Card>
      );
    }
    const { dueLeft, nextLabel, onMore } = progress;
    return (
      <Card>
        <CardContent role="status" className="space-y-3 p-5">
          <p className="text-lg font-semibold">
            Round done. You knew {known} of {cards.length}.
          </p>
          <p className="text-sm text-muted-foreground">
            {dueLeft > 0
              ? `${dueLeft} ${dueLeft === 1 ? "word is" : "words are"} still ready. Words you missed stay ready for another try.`
              : nextLabel
                ? `Nothing else is ready. The next word comes back ${nextLabel}.`
                : "Nothing else is scheduled yet. Save more words to keep going."}
          </p>
          <div className="flex flex-wrap gap-2">
            {dueLeft > 0 && (
              <Button type="button" onClick={onMore}>
                Review {Math.min(dueLeft, cards.length)} more
              </Button>
            )}
            <Button type="button" variant={dueLeft > 0 ? "outline" : "default"} onClick={onDone}>
              Back to my words
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  const produce = card.box >= 2;
  const lang = speechLang(card.language);

  function answer(correct: boolean) {
    setError(null);
    startTransition(async () => {
      try {
        const result = await answerWordAction(card.id, correct);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        onSaved(result.data);
        if (correct) setKnown((value) => value + 1);
        setRevealed(false);
        setIndex((value) => value + 1);
      } catch {
        setError("Could not save your answer. Try again.");
      }
    });
  }

  return (
    <Card>
      <CardContent className="space-y-4 p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
          <p role="status">
            Word {index + 1} of {cards.length}
          </p>
          <p>From {SOURCE_LABELS[card.source]}</p>
        </div>
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            {produce ? `How do you say this in ${card.language}?` : "What does this mean?"}
          </p>
          <p dir="auto" lang={produce ? undefined : lang} className="break-words text-2xl font-bold">
            {produce ? card.meaning : card.text}
          </p>
          {!revealed && <p className="text-sm text-muted-foreground">Say it in your head or aloud, then show the answer.</p>}
        </div>

        {revealed ? (
          <>
            <div className="space-y-1 rounded-lg bg-muted/50 p-4">
              <p dir="auto" lang={produce ? lang : undefined} className="break-words text-xl font-semibold">
                {produce ? card.text : card.meaning}
              </p>
              {card.reading && <p className="text-sm italic text-muted-foreground">{card.reading}</p>}
              {card.example && (
                <p dir="auto" className="whitespace-pre-line break-words text-sm text-muted-foreground">
                  {card.example}
                </p>
              )}
              <ListenButton text={card.text} language={card.language} rate={0.9} label={card.text} />
            </div>
            <p className="text-sm text-muted-foreground">Did you know it? Your answer sets when this word comes back.</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" className="flex-1" disabled={isPending} onClick={() => answer(false)}>
                Not yet
              </Button>
              <Button type="button" className="flex-1" disabled={isPending} onClick={() => answer(true)}>
                I knew it
              </Button>
            </div>
            {isPending && (
              <p role="status" className="text-sm text-muted-foreground">
                Saving your answer…
              </p>
            )}
          </>
        ) : (
          <Button type="button" className="w-full" onClick={() => setRevealed(true)}>
            Show answer
          </Button>
        )}

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="button" variant="ghost" size="sm" onClick={onDone}>
          Stop for now
        </Button>
      </CardContent>
    </Card>
  );
}
