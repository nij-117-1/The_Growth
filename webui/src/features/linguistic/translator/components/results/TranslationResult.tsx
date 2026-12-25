/**
 * The Translator output: the translation first, then pronunciation, key phrases, and notes.
 * "Try it yourself" hides the answer so the learner can attempt it and compare.
 */
"use client";

import { useEffect, useId, useState } from "react";
import { Check, ChevronDown, Copy, Download, Dumbbell, Eye, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Textarea } from "@/components/ui/textarea";
import type { TranslationResponse } from "../../types";
import { translationMarkdown } from "../../lib/format";
import { SaveWordButton } from "@/features/linguistic/words/components/SaveWordButton";
import { ListenButton } from "@/features/voice/components/ListenButton";
import { speechLang } from "@/features/voice/lib/speech-lang";

interface TranslationResultProps {
  result: TranslationResponse;
  /** The language the learner is studying. Listen buttons read this one for key phrases. */
  studyLanguage: string;
  onRegenerate: () => void;
  disabled?: boolean;
}

const ACTION_CLASS = "h-11 gap-1.5 sm:h-8";
/** Phones: the actions are equal tiles, icon over label, three to a row. */
const TOOLBAR_CLASS =
  "flex flex-wrap items-center gap-2 max-md:items-stretch max-md:[&>button]:h-auto max-md:[&>button]:min-h-14 max-md:[&>button]:flex-1 max-md:[&>button]:basis-[28%] max-md:[&>button]:flex-col max-md:[&>button]:gap-1 max-md:[&>button]:px-1 max-md:[&>button]:py-1.5 max-md:[&>button]:text-xs max-md:[&>button]:whitespace-normal";

function Notes({ title, content, open }: { title: string; content: string; open?: boolean }) {
  return (
    <details open={open} className="group rounded-lg border border-border">
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 rounded-lg px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown className="size-4 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div dir="auto" className="px-3 pb-3">
        <MarkdownContent content={content} layout="prose" size="compact" listen={false} />
      </div>
    </details>
  );
}

export function TranslationResult({ result, studyLanguage, onRegenerate, disabled }: TranslationResultProps) {
  const id = useId();
  const [practising, setPractising] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const [attempt, setAttempt] = useState("");
  const [copied, setCopied] = useState(false);

  const translated = result.translated_text.trim();
  const language = result.target_language || studyLanguage;
  const hidden = practising && !revealed;
  // The study-language side of the pair is the one worth hearing when translating out of it.
  const hearSource = result.direction === "to_native" && Boolean(result.source_text);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(translated);
      setCopied(true);
    } catch {
      toast.error("Could not copy. Select the text, or use Download.");
    }
  }

  function download() {
    const url = URL.createObjectURL(new Blob([translationMarkdown(result)], { type: "text/markdown;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `translation-${language.replace(/[^\w-]+/g, "-") || "result"}.md`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function togglePractice() {
    setPractising((value) => !value);
    setRevealed(false);
    setAttempt("");
  }

  const listenText = hearSource ? result.source_text : translated;
  const listenLanguage = hearSource ? result.source_language : language;

  return (
    <Card>
      <CardContent className="space-y-4 p-4 sm:p-5">
        {result.source_text && (
          <div className="space-y-1">
            <h2 className="text-xs font-semibold text-muted-foreground">{result.source_language || "Original"}</h2>
            <p
              dir="auto"
              lang={speechLang(result.source_language)}
              className="max-h-32 overflow-y-auto whitespace-pre-line break-words text-sm text-muted-foreground"
            >
              {result.source_text}
            </p>
          </div>
        )}

        <section aria-labelledby={`${id}-heading`} className="space-y-2">
          <h2 id={`${id}-heading`} className="text-sm font-semibold text-muted-foreground">
            {result.target_language || "Translation"}
          </h2>
          {hidden ? (
            <div className="space-y-2">
              <Label htmlFor={`${id}-attempt`} className="text-sm">
                Translation hidden. Write your own first.
              </Label>
              <Textarea
                id={`${id}-attempt`}
                dir="auto"
                lang={speechLang(language)}
                value={attempt}
                onChange={(event) => setAttempt(event.target.value)}
                className="min-h-20"
              />
              <Button type="button" className={`${ACTION_CLASS} max-md:w-full sm:max-md:h-11`} onClick={() => setRevealed(true)}>
                <Eye className="size-4" aria-hidden />
                Show answer
              </Button>
              <p className="text-xs text-muted-foreground">Your attempt is not sent or saved.</p>
            </div>
          ) : (
            <>
              <p dir="auto" lang={speechLang(language)} className="whitespace-pre-line break-words text-xl leading-relaxed">
                {translated}
              </p>
              {result.pronunciation && !hearSource && (
                <p className="whitespace-pre-line break-words text-sm italic text-muted-foreground">
                  {result.pronunciation}
                </p>
              )}
              {practising && attempt.trim() && (
                <div className="rounded-lg border border-border bg-muted/50 p-3">
                  <p className="text-xs font-semibold text-muted-foreground">Your attempt</p>
                  <p dir="auto" className="whitespace-pre-line break-words">{attempt}</p>
                </div>
              )}
            </>
          )}
          {hearSource && result.pronunciation && (
            <p className="whitespace-pre-line break-words text-sm text-muted-foreground">
              {result.source_language} reading: <span className="italic">{result.pronunciation}</span>
            </p>
          )}
        </section>

        <div role="toolbar" aria-label="Translation actions" className={TOOLBAR_CLASS}>
          {(!hidden || hearSource) && (
            <>
              <ListenButton text={listenText} language={listenLanguage} label="the text" className="h-11 shrink-0 sm:h-8" />
              <ListenButton text={listenText} language={listenLanguage} rate={0.65} label="the text slowly" caption="Slow" className="h-11 shrink-0 sm:h-8" />
            </>
          )}
          {!hidden && (
            <Button type="button" variant="outline" className={ACTION_CLASS} onClick={copy}>
              {copied ? <Check className="size-4 text-success" aria-hidden /> : <Copy className="size-4" aria-hidden />}
              {copied ? "Copied" : "Copy"}
            </Button>
          )}
          <Button type="button" variant="outline" className={ACTION_CLASS} onClick={togglePractice} aria-pressed={practising}>
            <Dumbbell className="size-4" aria-hidden />
            {practising ? "Stop practising" : "Try it yourself"}
          </Button>
          {!hidden && (
            <>
              <Button type="button" variant="ghost" className={ACTION_CLASS} onClick={download}>
                <Download className="size-4" aria-hidden />
                Download
              </Button>
              <Button type="button" variant="ghost" className={ACTION_CLASS} onClick={onRegenerate} disabled={disabled}>
                <RefreshCw className="size-4" aria-hidden />
                Translate again
              </Button>
            </>
          )}
          <span className="sr-only" role="status">{copied ? "Copied to clipboard" : ""}</span>
        </div>

        {!hidden && result.key_phrases.length > 0 && (
          <section aria-labelledby={`${id}-phrases`} className="space-y-1">
            <h2 id={`${id}-phrases`} className="text-sm font-semibold">Phrases to learn</h2>
            <ul className="divide-y divide-border rounded-lg border border-border">
              {result.key_phrases.map((item, index) => (
                <li key={`${index}-${item.phrase}`} className="flex flex-wrap items-center gap-3 px-3 py-2">
                  <div className="min-w-0 flex-1 break-words text-sm">
                    <span dir="auto" lang={speechLang(studyLanguage)} className="text-base font-medium">{item.phrase}</span>
                    {item.reading && <span className="ml-2 italic text-muted-foreground">{item.reading}</span>}
                    <p dir="auto" className="text-muted-foreground">{item.meaning}</p>
                  </div>
                  <ListenButton text={item.phrase} language={studyLanguage} label={item.phrase} className="h-11 shrink-0 sm:h-8" />
                  <SaveWordButton
                    className="shrink-0"
                    word={{ language: studyLanguage, text: item.phrase, meaning: item.meaning, reading: item.reading, source: "translator" }}
                  />
                </li>
              ))}
            </ul>
          </section>
        )}

        {!hidden && result.cultural_notes.trim() && <Notes title="Cultural notes" content={result.cultural_notes} open />}
        {!hidden && result.rationale.trim() && <Notes title="Why this translation" content={result.rationale} />}

        <p className="border-t pt-3 text-xs text-muted-foreground">
          AI-generated. Check with a native speaker before relying on it for anything important.
        </p>
      </CardContent>
    </Card>
  );
}
