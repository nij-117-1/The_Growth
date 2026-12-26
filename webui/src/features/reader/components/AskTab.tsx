"use client";

/** Ask about the selected text, this page, this chapter or the whole book. */
import { useEffect, useRef } from "react";
import { ArrowUp, Square, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { SaveWord } from "./SaveWord";
import { linkCitations, type AskScope } from "../lib/ask";
import type { AskState } from "./useAsk";

const QUOTE_PROMPTS = ["Explain this", "Say it more simply", "Give an example"];
const PAGE_PROMPTS = ["Explain this page", "What are the key points?", "Quiz me on this"];
const CHECK_ME = "Check me: ask me to summarise this in three lines and answer two questions. Wait for my answer, then tell me what I missed.";

export function AskTab({ chat, onJump }: { chat: AskState; onJump: (page: number) => void }) {
  const { turns, busy, draft, setDraft, mode, setMode, web, setWeb, scope, setScope, quote, setQuote, picture, setPicture, page, chapter, ask, stop, clear } = chat;
  const deep = mode === "deep";
  const list = useRef<HTMLDivElement>(null);
  const count = turns.length;

  useEffect(() => {
    list.current?.lastElementChild?.scrollIntoView({ block: "start" });
  }, [count]);

  const scopes: { value: AskScope; label: string; off?: boolean }[] = [
    { value: "page", label: "This page" },
    { value: "chapter", label: "This chapter", off: !chapter },
    { value: "book", label: "Whole book" },
  ];
  const active: AskScope = quote || (scope === "chapter" && !chapter) ? "page" : scope;
  const prompts = quote ? QUOTE_PROMPTS : active === "page" ? [...PAGE_PROMPTS, CHECK_ME] : active === "chapter" ? [CHECK_ME] : [];
  const about = deep
    ? `The AI searches the book and reads what it needs${quote ? `, starting from page ${quote.page}` : ""}. Slower, uses more tokens.`
    : quote
    ? `Selected text on page ${quote.page}`
    : active === "page"
      ? `Page ${page} and the pages beside it`
      : active === "chapter" && chapter
        ? `${chapter.title} (pages ${chapter.from} to ${chapter.to})`
        : "Searches the book and reads the best matching pages";

  return (
    <div className="flex h-full min-h-0 flex-col gap-2">
      <div ref={list} className="min-h-0 flex-1 space-y-4 overflow-y-auto" aria-live="polite">
        {turns.length === 0 && (
          <p className="p-2 text-sm text-muted-foreground">
            Ask about what you are reading, or select text on a page and tap Ask. Only the pages needed are sent to your AI model.
          </p>
        )}
        {turns.map((turn) => (
          <div key={turn.id} className="space-y-2 text-sm">
            <div className="ml-6 rounded-lg bg-muted p-2 break-words">
              {turn.quote && <p className="line-clamp-3 border-l-2 border-border pl-2 text-xs text-muted-foreground">{turn.quote}</p>}
              <p>{turn.question}</p>
            </div>
            {turn.answer && (
              <MarkdownContent content={linkCitations(turn.answer)} layout="prose" size="compact" listen={!turn.busy}
                components={{
                  // No pictures: text in a PDF could make the model link to a tracking image.
                  img: () => null,
                  a: ({ href, children }) =>
                    href?.startsWith("#page-") ? (
                      <button type="button" className="font-medium text-primary underline underline-offset-2 pointer-coarse:px-1 pointer-coarse:py-2"
                        onClick={() => onJump(Number(href.slice(6)))}>
                        {children}
                      </button>
                    ) : (
                      <a href={href} target="_blank" rel="noopener noreferrer">{children}</a>
                    ),
                }} />
            )}
            {turn.model && !turn.busy && <p className="text-xs text-muted-foreground">Answered by {turn.model}</p>}
            {turn.status && <p role="status" className="text-muted-foreground">{turn.status}…</p>}
            {turn.error && <p role="alert" className="text-destructive">{turn.error}</p>}
            {turn.pages.length > 0 && !turn.busy && (
              <p className="text-xs text-muted-foreground">
                Read {turn.pages.length === 1 ? "page" : "pages"} {turn.pages.join(", ")}
              </p>
            )}
          </div>
        ))}
      </div>

      {turns.length > 0 && !busy && (
        <Button variant="ghost" className="h-9 self-end pointer-coarse:h-11" onClick={clear}>New chat</Button>
      )}

      <div className="grid grid-cols-2 gap-1" role="group" aria-label="How to answer">
        {(["quick", "deep"] as const).map((value) => (
          <Button key={value} variant={mode === value ? "secondary" : "ghost"} aria-pressed={mode === value} disabled={busy}
            className={cn("h-9 text-xs pointer-coarse:h-11", mode === value && "font-semibold")} onClick={() => setMode(value)}>
            {value === "quick" ? "Quick" : "Deep"}
          </Button>
        ))}
      </div>

      {quote ? (
        <div className="flex items-start gap-1 rounded-md border border-border border-l-4 border-l-primary pl-2">
          <p className="line-clamp-2 min-w-0 flex-1 py-2 text-xs break-words">{quote.text}</p>
          <Button variant="ghost" size="icon" className="size-11 shrink-0" aria-label="Remove selected text" onClick={() => setQuote(null)}>
            <X className="size-4" />
          </Button>
        </div>
      ) : deep ? null : (
        <div className="grid grid-cols-3 gap-1" role="group" aria-label="What to read">
          {scopes.map((item) => (
            <Button key={item.value} variant={active === item.value ? "secondary" : "ghost"} aria-pressed={active === item.value}
              disabled={item.off} title={item.off ? "This PDF has no table of contents" : undefined}
              className={cn("h-9 px-1 text-xs pointer-coarse:h-11", active === item.value && "font-semibold")}
              onClick={() => setScope(item.value)}>
              {item.label}
            </Button>
          ))}
        </div>
      )}
      <p className="truncate text-xs text-muted-foreground" title={about}>{about}</p>

      {quote && quote.text.length <= 80 && <SaveWord key={quote.text} text={quote.text} />}

      {prompts.length > 0 && !busy && (
        <div className="flex gap-1 overflow-x-auto pb-1">
          {prompts.map((prompt) => (
            <Button key={prompt} variant="outline" className="h-9 shrink-0 text-xs pointer-coarse:h-11" onClick={() => void ask(prompt)}>
              {prompt === CHECK_ME ? "Check me" : prompt}
            </Button>
          ))}
        </div>
      )}

      {deep && (
        <label className="flex min-h-9 items-center gap-2 text-xs pointer-coarse:min-h-11">
          <input type="checkbox" className="size-4 accent-primary" checked={web} onChange={(event) => setWeb(event.target.checked)} />
          Also search the web (words from your question leave this app)
        </label>
      )}

      {(deep || active === "page") && (
        <label className="flex min-h-9 items-center gap-2 text-xs pointer-coarse:min-h-11">
          <input type="checkbox" className="size-4 accent-primary" checked={picture} onChange={(event) => setPicture(event.target.checked)} />
          Include page picture (for diagrams, tables, formulas)
        </label>
      )}

      <form className="flex items-end gap-2" onSubmit={(event) => { event.preventDefault(); void ask(); }}>
        <Textarea aria-label="Your question" placeholder="Ask a question" rows={2} maxLength={2000} value={draft}
          className="max-h-32 min-h-11 flex-1 resize-none text-base" onChange={(event) => setDraft(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void ask();
            }
          }} />
        {busy ? (
          <Button type="button" size="icon" variant="outline" className="size-11" aria-label="Stop" onClick={stop}><Square className="size-4" /></Button>
        ) : (
          <Button type="submit" size="icon" className="size-11" aria-label="Send question" disabled={!draft.trim()}><ArrowUp className="size-5" /></Button>
        )}
      </form>
    </div>
  );
}
