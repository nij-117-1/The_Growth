/** Text in the target language with its reading, meaning, and listen/save/copy controls. */
"use client";

import type { ReactNode } from "react";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { speechLang } from "@/features/voice/lib/speech-lang";
import { SaveWordButton } from "@/features/linguistic/words/components/SaveWordButton";
import { CopyButton } from "./CopyButton";

interface PhraseProps {
  text: string;
  reading: string;
  meaning: string;
  /** Language of `text`. Leave empty when it is not the target language: no voice or save then. */
  language: string;
  save?: boolean;
  copy?: boolean;
  children?: ReactNode;
}

export function Phrase({ text, reading, meaning, language, save = false, copy = false, children }: PhraseProps) {
  return (
    <div className="min-w-0 space-y-1">
      <p dir="auto" lang={speechLang(language)} className="whitespace-pre-line break-words text-lg leading-8">
        {text}
      </p>
      {reading && <p className="whitespace-pre-line break-words text-sm italic text-muted-foreground">{reading}</p>}
      {meaning && (
        <p dir="auto" className="whitespace-pre-line break-words text-sm">
          {meaning}
        </p>
      )}
      {children}
      {(language || copy) && (
        <div className="-ml-2 flex flex-wrap items-center gap-1">
          {language && <ListenButton text={text} language={language} label={text.slice(0, 40)} />}
          {copy && <CopyButton text={text} label={text.slice(0, 40)} />}
          {save && language && <SaveWordButton word={{ language, text, reading, meaning, source: "engine" }} />}
        </div>
      )}
    </div>
  );
}
