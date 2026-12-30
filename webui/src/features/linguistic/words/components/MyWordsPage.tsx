// Adopted design (design-lab, 2026-12-30). Differs on purpose: a review panel beside the word list on desktop (one stacked column on phones), words ordered by what is due now, a memory-stage dot row per word, and a round that says when the next word comes back.
/** My Words: what is ready to review today, then everything saved for the language being learned. */
"use client";

import { useState } from "react";
import Link from "next/link";
import { Bookmark, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { EmptyState } from "@/features/common/components/states";
import { PageHeader } from "@/features/common/components/page-header";
import { ToolLanguagePair, useToolLanguagePair } from "@/features/linguistic/language-profiles/components/ToolLanguagePair";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { speechLang } from "@/features/voice/lib/speech-lang";
import { cn } from "@/lib/utils";
import { removeWordAction, restoreWordAction } from "../actions/words";
import { dueWords } from "../lib/words";
import { countWords, nextReviewLabel, orderForList, SOURCE_LABELS, stageOf, wordStatus } from "../lib/schedule";
import { REVIEW_ROUND, type SavedWord } from "../types";
import { ReviewRound } from "./ReviewRound";

const PAGE_SIZE = 50;

/** `asOf` is the server's clock, so render stays pure. */
export function MyWordsPage({ initialWords, asOf }: { initialWords: SavedWord[]; asOf: string }) {
  const { targetLanguage, chosen } = useToolLanguagePair();
  const [words, setWords] = useState(initialWords);
  const [now, setNow] = useState(() => new Date(asOf));
  const [round, setRound] = useState<SavedWord[] | null>(null);
  const [roundNo, setRoundNo] = useState(0);
  const [query, setQuery] = useState("");
  const [shown, setShown] = useState(PAGE_SIZE);

  const mine = words.filter((word) => word.language.toLowerCase() === targetLanguage.toLowerCase());
  const counts = countWords(mine, now);
  const next = nextReviewLabel(mine, now);
  const ordered = orderForList(mine, now);
  const needle = query.trim().toLowerCase();
  const matches = needle
    ? ordered.filter((word) => `${word.text} ${word.meaning} ${word.reading ?? ""}`.toLowerCase().includes(needle))
    : ordered;

  function startRound() {
    setRound(dueWords(words, targetLanguage, now).slice(0, REVIEW_ROUND));
    setRoundNo((value) => value + 1);
  }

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
    <div className="mx-auto w-full max-w-5xl space-y-5">
      <PageHeader
        icon={Bookmark}
        title="My Words"
        description="Words you saved, brought back just before you are likely to forget them."
      />
      <ToolLanguagePair />

      {!chosen ? (
        <EmptyState icon={Bookmark} title="Your saved words will appear here">
          <ol className="list-decimal space-y-1 pl-5 text-left">
            <li>Save a word from Word of the Day, a sentence, an idiom or a lesson.</li>
            <li>It comes back just before you are likely to forget it.</li>
            <li>Say whether you knew it, and the next review moves later.</li>
          </ol>
        </EmptyState>
      ) : round ? (
        <div className="mx-auto w-full max-w-xl">
          <ReviewRound
            key={roundNo}
            cards={round}
            progress={{ dueLeft: counts.readyNow, nextLabel: next, onMore: startRound }}
            onSaved={(saved) => {
              setWords(saved);
              setNow(new Date());
            }}
            onDone={() => {
              setRound(null);
              setNow(new Date());
            }}
          />
        </div>
      ) : mine.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title={`No ${targetLanguage} words saved yet`}
          action={
            <>
              <Button asChild>
                <Link href="/linguistic/word-of-the-day">Get today&apos;s word</Link>
              </Button>
              <Button asChild variant="outline">
                <Link href="/linguistic/sentence-of-the-day">Sentence of the day</Link>
              </Button>
            </>
          }
        >
          <p>
            Example: Word of the Day gives you one {targetLanguage} word with its meaning. Press “Save word” and it appears
            here, ready to review straight away.
          </p>
        </EmptyState>
      ) : (
        <div className="grid gap-4 md:grid-cols-[minmax(0,17rem)_minmax(0,1fr)] md:items-start">
          <aside aria-label="Review" className="min-w-0">
            <Card>
              <CardContent className="space-y-4 p-5">
                <div>
                  <p className="text-3xl font-bold tabular-nums">{counts.readyNow}</p>
                  <p className="font-medium">{counts.readyNow === 1 ? "word ready to review" : "words ready to review"}</p>
                </div>
                {counts.readyNow > 0 ? (
                  <Button type="button" className="w-full" onClick={startRound}>
                    Review {Math.min(counts.readyNow, REVIEW_ROUND)}
                  </Button>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    Nothing is due. {next ? `The next word comes back ${next}.` : "Save more words to fill this up."}
                  </p>
                )}
                <dl className="grid grid-cols-2 gap-2 text-sm">
                  <div className="rounded-lg bg-muted/50 p-3">
                    <dt className="text-muted-foreground">Coming up</dt>
                    <dd className="font-semibold tabular-nums">{counts.comingUp}</dd>
                  </div>
                  <div className="rounded-lg bg-muted/50 p-3">
                    <dt className="text-muted-foreground">Well known</dt>
                    <dd className="font-semibold tabular-nums">
                      {counts.wellKnown} of {mine.length}
                    </dd>
                  </div>
                </dl>
                <p className="text-xs text-muted-foreground">
                  A word is well known after you recall it correctly three times in a row. The dots on each word show its memory stage.
                </p>
              </CardContent>
            </Card>
          </aside>

          <section aria-label="Saved words" className="min-w-0 space-y-3">
            <Input
              aria-label="Search my words"
              placeholder="Search my words…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {matches.length === 0 && (
              <p role="status" className="text-sm text-muted-foreground">
                No word matches “{query}”.
              </p>
            )}
            <ul className="divide-y rounded-lg border bg-card">
              {matches.slice(0, shown).map((word) => {
                const status = wordStatus(word, now);
                return (
                  <li key={word.id} className="flex items-start gap-2 px-3 py-3">
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p dir="auto" lang={speechLang(word.language)} className="break-words font-medium">
                        {word.text}
                        {word.reading && <span className="ml-2 text-sm font-normal text-muted-foreground">{word.reading}</span>}
                      </p>
                      <p dir="auto" className="break-words text-sm text-muted-foreground">
                        {word.meaning}
                      </p>
                      <p className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-0.5 text-xs">
                        <span className={cn(status.due ? "font-semibold text-foreground" : "text-muted-foreground")}>
                          {status.label}
                        </span>
                        <StageDots word={word} />
                        <span className="text-muted-foreground">{SOURCE_LABELS[word.source]}</span>
                      </p>
                    </div>
                    <ListenButton
                      text={word.text}
                      language={word.language}
                      label={word.text}
                      className="shrink-0 max-md:[&>span]:sr-only"
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="shrink-0"
                      aria-label={`Remove ${word.text}`}
                      onClick={() => void remove(word)}
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </Button>
                  </li>
                );
              })}
            </ul>
            {matches.length > shown && (
              <Button type="button" variant="ghost" className="w-full" onClick={() => setShown((value) => value + PAGE_SIZE)}>
                Show more
              </Button>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

/** Five dots, filled up to the word's memory stage. Read by screen readers as one value. */
function StageDots({ word }: { word: SavedWord }) {
  const { stage, of } = stageOf(word);
  return (
    <span role="img" aria-label={`Memory stage ${stage} of ${of}`} className="inline-flex items-center gap-1">
      {Array.from({ length: of }, (_, index) => (
        <span
          key={index}
          aria-hidden
          className={cn("size-2 rounded-full", index < stage ? "bg-primary" : "bg-muted-foreground/30")}
        />
      ))}
    </span>
  );
}
