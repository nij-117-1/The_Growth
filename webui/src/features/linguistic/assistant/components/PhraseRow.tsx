/** One phrase in the target language with its reading, meaning, listen and save. */
"use client";

import { ListenButton } from "@/features/voice/components/ListenButton";
import { speechLang } from "@/features/voice/lib/speech-lang";
import { SaveWordButton } from "../../words/components/SaveWordButton";
import type { Phrase } from "../lib/ask";

export function PhraseRow({ item, language }: { item: Phrase; language: string }) {
  return (
    <li className="space-y-1 rounded-lg border bg-card p-3">
      <p dir="auto" lang={speechLang(language)} className="break-words text-lg font-semibold">
        {item.phrase}
      </p>
      {item.reading && <p className="break-words text-sm italic text-muted-foreground">{item.reading}</p>}
      <p dir="auto" className="break-words text-sm">
        {item.meaning}
      </p>
      <div className="flex flex-wrap gap-1">
        <ListenButton text={item.phrase} language={language} rate={0.9} label={item.phrase} />
        <SaveWordButton
          word={{
            language,
            text: item.phrase.slice(0, 500),
            meaning: item.meaning.slice(0, 1000),
            reading: item.reading.slice(0, 500) || undefined,
            source: "engine",
          }}
        />
      </div>
    </li>
  );
}
