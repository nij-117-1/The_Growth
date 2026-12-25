/**
 * Target-language phrases with their meanings and a listen button each. With `hideable`, meanings
 * can be hidden so the learner can recall them, then reveal one at a time.
 */
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { speechLang } from "@/features/voice/lib/speech-lang";
import { SaveWordButton } from "@/features/linguistic/words/components/SaveWordButton";
import type { TaughtPhrase } from "../../lib/transcript";

function PhraseRow({ phrase, hidden }: { phrase: TaughtPhrase; hidden: boolean }) {
  const [revealed, setRevealed] = useState(false);
  return (
    <li className="flex flex-wrap items-center gap-2">
      <div className="min-w-0 flex-1 break-words text-sm">
        <p dir="auto" lang={speechLang(phrase.targetLanguage)} className="font-semibold">
          {phrase.text}
        </p>
        {phrase.reading && <p className="italic text-muted-foreground">{phrase.reading}</p>}
        {hidden && !revealed ? (
          <button
            type="button"
            className="min-h-11 rounded text-xs font-medium text-primary underline underline-offset-2 outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-6"
            aria-label={`Show the meaning of ${phrase.text}`}
            onClick={() => setRevealed(true)}
          >
            Show meaning
          </button>
        ) : (
          <p dir="auto" className="text-muted-foreground">
            {phrase.meaning}
          </p>
        )}
      </div>
      <ListenButton text={phrase.text} language={phrase.targetLanguage} rate={0.9} label={phrase.text} className="h-11 shrink-0 max-md:w-11 max-md:px-0 max-md:[&>span]:sr-only md:h-8" />
      {phrase.targetLanguage && (
        <SaveWordButton
          className="shrink-0"
          word={{ language: phrase.targetLanguage, text: phrase.text, meaning: phrase.meaning, reading: phrase.reading, source: "lesson" }}
        />
      )}
    </li>
  );
}

export function PhraseList({ phrases, hideable = false }: { phrases: TaughtPhrase[]; hideable?: boolean }) {
  const [hidden, setHidden] = useState(false);
  // A new round remounts the rows, so earlier reveals are forgotten.
  const [round, setRound] = useState(0);

  return (
    <div className="space-y-2">
      {hideable && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-11 md:h-8"
          aria-pressed={hidden}
          onClick={() => {
            setHidden((value) => !value);
            setRound((value) => value + 1);
          }}
        >
          {hidden ? "Show all meanings" : "Test yourself: hide meanings"}
        </Button>
      )}
      <ul className="space-y-2">
        {phrases.map((phrase) => (
          <PhraseRow key={`${round}-${phrase.text}`} phrase={phrase} hidden={hidden} />
        ))}
      </ul>
    </div>
  );
}
