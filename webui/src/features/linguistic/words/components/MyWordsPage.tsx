/** My Words: what is ready to review today, then everything saved for the language being learned. */
"use client";

import { useState } from "react";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { ToolLanguagePair, useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { speechLang } from "@/features/voice/lib/speech-lang";
import { removeWordAction, restoreWordAction } from "../actions/words";
import { dueWords } from "../lib/words";
import { REVIEW_ROUND, type SavedWord } from "../types";
import { ReviewRound } from "./ReviewRound";

const PAGE_SIZE = 50;

/** `asOf` is the server's clock, so render stays pure. */
export function MyWordsPage({ initialWords, asOf }: { initialWords: SavedWord[]; asOf: string }) {
  const { targetLanguage, chosen } = useToolLanguagePair();
  const [words, setWords] = useState(initialWords);
  const [now, setNow] = useState(() => new Date(asOf));
  const [round, setRound] = useState<SavedWord[] | null>(null);
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE_SIZE);

  const mine = words.filter((word) => word.language.toLowerCase() === targetLanguage.toLowerCase());
  const due = dueWords(words, targetLanguage, now);
  const solid = mine.filter((word) => word.box >= 3).length;
  const needle = query.trim().toLowerCase();
  const matches = needle
    ? mine.filter((word) => `${word.text} ${word.meaning} ${word.reading ?? ""}`.toLowerCase().includes(needle))
    : mine;

  async function remove(word: SavedWord) {
    try {
      const result = await removeWordAction(word.id);
      if (!result.ok) return void toast.error(result.error);
      setWords(result.data);
      toast(`Removed "${word.text}"`, {
        action: {
          label: "Undo",
          onClick: () =>
            void restoreWordAction(word).then((restored) =>
              restored.ok ? setWords(restored.data) : toast.error(restored.error),
            ),
        },
      });
    } catch {
      toast.error("Could not reach the server. Try again.");
    }
  }

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">My Words</h1>
        <p className="text-sm text-muted-foreground">
          Words you saved, brought back just before you are likely to forget them.
        </p>
      </header>
      <ToolLanguagePair />

      {!chosen ? null : round ? (
        <ReviewRound
          cards={round}
          onSaved={setWords}
          onDone={() => {
            setRound(null);
            setNow(new Date());
          }}
        />
      ) : mine.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="space-y-3 p-5">
            <p className="font-medium">No {targetLanguage} words saved yet</p>
            <p className="text-sm text-muted-foreground">
              Press “Save word” in Word of the Day, Sentence of the Day, Translator, Idioms or a lesson.
            </p>
            <Button asChild className="h-11 md:h-9">
              <Link href="/linguistic/word-of-the-day">Get today&apos;s word</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div>
                <p className="font-semibold">{due.length === 0 ? "Nothing to review right now" : `${due.length} ready to review`}</p>
                <p className="text-sm text-muted-foreground">
                  {mine.length} saved · {solid} well known
                </p>
              </div>
              {due.length > 0 && (
                <Button type="button" className="h-11 md:h-9" onClick={() => setRound(due.slice(0, REVIEW_ROUND))}>
                  Review {Math.min(due.length, REVIEW_ROUND)}
                </Button>
              )}
            </CardContent>
          </Card>

          <Input
            aria-label="Search my words"
            placeholder="Search my words…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            className="h-11 md:h-9"
          />
          {matches.length === 0 && (
            <p role="status" className="text-sm text-muted-foreground">
              No word matches “{query}”.
            </p>
          )}
          <ul className="divide-y rounded-lg border bg-card">
            {matches.slice(0, shown).map((word) => (
              <li key={word.id} className="flex items-center gap-2 px-3 py-2">
                <div className="min-w-0 flex-1">
                  <p dir="auto" lang={speechLang(word.language)} className="break-words font-medium">
                    {word.text}
                  </p>
                  <p dir="auto" className="break-words text-sm text-muted-foreground">
                    {word.meaning}
                  </p>
                </div>
                <ListenButton text={word.text} language={word.language} label={word.text} className="h-11 shrink-0 max-md:[&>span]:sr-only md:h-8" />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="size-11 shrink-0 md:size-8"
                  aria-label={`Remove ${word.text}`}
                  onClick={() => void remove(word)}
                >
                  <Trash2 className="size-4" aria-hidden />
                </Button>
              </li>
            ))}
          </ul>
          {matches.length > shown && (
            <Button type="button" variant="ghost" className="h-11 w-full" onClick={() => setShown((value) => value + PAGE_SIZE)}>
              Show more
            </Button>
          )}
        </>
      )}
    </div>
  );
}
