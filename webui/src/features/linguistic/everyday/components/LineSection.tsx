import { speechLang } from "@/features/voice/lib/speech-lang";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { SaveWordButton } from "@/features/linguistic/words/components/SaveWordButton";
import type { SituationLine, SituationReply } from "../lib/situation";

interface Props {
  title: string;
  lines: Array<SituationLine | SituationReply>;
  language: string;
  /** Start closed, showing the count, so the page stays short until the learner opens it. */
  collapsible?: boolean;
}

function LineRow({ line, language }: { line: SituationLine; language: string }) {
  return (
    <>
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
    </>
  );
}

/**
 * One titled list of lines, each with reading, meaning, listen and save. A reply can also show
 * what the learner says back, marked as such.
 */
export function LineSection({ title, lines, language, collapsible = false }: Props) {
  const body = (
    <ul className="divide-y divide-border">
      {lines.map((line, index) => (
        <li key={`${index}-${line.text}`} className="py-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <LineRow line={line} language={language} />
          </div>
          {"answer" in line && line.answer && (
            <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-muted/50 p-2">
              <div className="min-w-0">
                <p className="text-xs font-medium text-muted-foreground">You can say</p>
                <p className="text-base break-words" dir="auto" lang={speechLang(language)}>
                  {line.answer.text}
                </p>
                {line.answer.reading && <p className="text-sm text-muted-foreground">{line.answer.reading}</p>}
                <p className="text-sm">{line.answer.meaning}</p>
              </div>
              <div className="flex shrink-0 gap-1">
                <ListenButton text={line.answer.text} language={language} rate={0.85} label={line.answer.meaning} />
              </div>
            </div>
          )}
        </li>
      ))}
    </ul>
  );

  if (!collapsible) {
    return (
      <section className="rounded-xl border border-border bg-card p-4">
        <h3 className="font-semibold">{title}</h3>
        {body}
      </section>
    );
  }

  return (
    <details className="group rounded-xl border border-border bg-card p-4">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-md outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-0">
        <h3 className="font-semibold">
          {title} <span className="font-normal text-muted-foreground">({lines.length})</span>
        </h3>
        <span aria-hidden className="text-sm text-muted-foreground group-open:hidden">
          Show
        </span>
        <span aria-hidden className="hidden text-sm text-muted-foreground group-open:inline">
          Hide
        </span>
      </summary>
      <div className="pt-2">{body}</div>
    </details>
  );
}
