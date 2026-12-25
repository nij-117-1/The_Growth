"use client";

import { SaveWordButton } from "@/features/linguistic/words/components/SaveWordButton";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { speechLang } from "@/features/voice/lib/speech-lang";
import type { SoundItem, SoundSet } from "../lib/drill";

export function Chart({ set, language }: { set: SoundSet; language: string }) {
  return (
    <div className="space-y-2">
      {set.groups.map((group, index) => (
        <details key={group.title + index} open={index === 0} className="rounded-lg border border-border bg-card">
          <summary className="min-h-11 cursor-pointer px-3 py-2.5 text-sm font-medium focus-visible:ring-2 focus-visible:ring-ring">
            <span dir="auto">{group.title}</span>
          </summary>
          <ul className="grid gap-2 p-3 pt-0 sm:grid-cols-2 lg:grid-cols-3">
            {group.items.map((item, i) => (
              <Letter key={item.char + i} item={item} language={language} />
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}

function Letter({ item, language }: { item: SoundItem; language: string }) {
  const lang = speechLang(language);
  return (
    <li className="space-y-1 rounded-md border border-border p-3">
      <div className="flex items-center gap-3">
        <span lang={lang} dir="auto" className="text-3xl font-semibold">{item.char}</span>
        <span className="min-w-0 flex-1 text-sm font-medium">{item.reading}</span>
        {item.audible && <ListenButton text={item.say} language={language} rate={0.8} label={item.char} />}
      </div>
      {item.howToSay && <p className="text-sm text-muted-foreground">{item.howToSay}</p>}
      {item.example && (
        <div className="text-sm">
          <p>
            <span lang={lang} dir="auto" className="font-medium">{item.example}</span>
            {item.exampleReading && <span className="text-muted-foreground"> ({item.exampleReading})</span>}
            {": "}
            {item.exampleMeaning}
          </p>
          <div className="flex flex-wrap gap-1">
            <ListenButton text={item.example} language={language} rate={0.8} label="example word" caption="Word" />
            <SaveWordButton word={{ language, text: item.example, meaning: item.exampleMeaning, reading: item.exampleReading, source: "engine" }} />
          </div>
        </div>
      )}
    </li>
  );
}

export function Pairs({ set, lang, language }: { set: SoundSet; lang: string | undefined; language: string }) {
  const items = new Map(set.groups.flatMap((group) => group.items).map((item) => [item.char, item]));
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {set.pairs.map(({ a, b, tip }) => (
        <li key={`${a}|${b}`} className="space-y-2 rounded-lg border border-border bg-card p-3">
          <div className="grid grid-cols-2 gap-2 text-center">
            {[a, b].map((char, index) => {
              const item = items.get(char);
              return (
                <div key={index}>
                  <p lang={lang} dir="auto" className="text-4xl font-semibold">{char}</p>
                  <p className="text-sm text-muted-foreground">{item?.reading}</p>
                  {(item?.audible ?? true) && <ListenButton text={item?.say || char} language={language} rate={0.8} label={char} />}
                </div>
              );
            })}
          </div>
          {tip && <p className="text-sm">{tip}</p>}
        </li>
      ))}
    </ul>
  );
}
