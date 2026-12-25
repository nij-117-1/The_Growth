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
import type { SavedWord } from "../types";

interface ReviewRoundProps {
  cards: SavedWord[];
  onSaved: (words: SavedWord[]) => void;
  onDone: () => void;
}

export function ReviewRound({ cards, onSaved, onDone }: ReviewRoundProps) {
  const [index, setIndex] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [known, setKnown] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const card = cards[index];

  if (!card) {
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
        <p role="status" className="text-sm text-muted-foreground">
          Word {index + 1} of {cards.length}
        </p>
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">
            {produce ? `How do you say this in ${card.language}?` : "What does this mean?"}
          </p>
          <p dir="auto" lang={produce ? undefined : lang} className="break-words text-2xl font-bold">
            {produce ? card.meaning : card.text}
          </p>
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
            <div className="flex gap-2">
              <Button type="button" variant="outline" className="h-11 flex-1" disabled={isPending} onClick={() => answer(false)}>
                Not yet
              </Button>
              <Button type="button" className="h-11 flex-1" disabled={isPending} onClick={() => answer(true)}>
                I knew it
              </Button>
            </div>
          </>
        ) : (
          <Button type="button" className="h-11 w-full" onClick={() => setRevealed(true)}>
            Show answer
          </Button>
        )}

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="button" variant="ghost" size="sm" className="h-11 md:h-8" onClick={onDone}>
          Stop for now
        </Button>
      </CardContent>
    </Card>
  );
}
