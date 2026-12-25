import { speechLang } from "@/features/voice/lib/speech-lang";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { SaveWordButton } from "@/features/linguistic/words/components/SaveWordButton";
import type { SituationLine } from "../lib/situation";

/** One titled list of lines, each with reading, meaning, listen and save. */
export function LineSection({ title, lines, language }: { title: string; lines: SituationLine[]; language: string }) {
  return (
    <section className="rounded-xl border border-border bg-card p-4">
      <h3 className="font-semibold">{title}</h3>
      <ul className="divide-y divide-border">
        {lines.map((line, index) => (
          <li key={`${index}-${line.text}`} className="flex flex-wrap items-center justify-between gap-2 py-2">
            <div className="min-w-0">
              <p className="text-lg break-words" dir="auto" lang={speechLang(language)}>
                {line.text}
              </p>
              {line.reading && <p className="text-sm text-muted-foreground">{line.reading}</p>}
              <p className="text-sm">{line.meaning}</p>
            </div>
            <div className="flex shrink-0 gap-1">
              <ListenButton text={line.text} language={language} rate={0.85} label={line.meaning} />
              <SaveWordButton
                word={{ language, text: line.text, meaning: line.meaning, reading: line.reading || undefined, source: "engine" }}
              />
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
