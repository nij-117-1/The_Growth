"use client";

/**
 * The chat about the open document. It lives in the reader, not the panel, so it
 * survives closing the panel and jumping to a cited page. Not saved on reload.
 */
import { useEffect, useRef, useState } from "react";
import type { PDFDocumentProxy } from "pdfjs-dist";
import { PAGE_CHARS, type AskEvent, type AskRequest, type AskScope, type Chapter, type Heading } from "../lib/ask";
import { pageImage, pageText } from "../lib/page-content";

export interface Turn {
  id: number;
  question: string;
  quote?: string;
  answer: string;
  pages: number[];
  status: string;
  error: string;
  busy: boolean;
  /** The AI profile and model that answered, shown under the answer. */
  model: string;
}

export interface Quote {
  text: string;
  page: number;
}

export function useAsk(
  docId: string, pdf: PDFDocumentProxy | null, page: number, chapter: Chapter | null, outline: Heading[] | null,
) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [scope, setScope] = useState<AskScope>("page");
  // Quick is the default. Web search is off unless the reader turns it on.
  const [mode, setMode] = useState<"quick" | "deep">("quick");
  const [web, setWeb] = useState(false);
  const [quote, setQuote] = useState<Quote | null>(null);
  const [picture, setPicture] = useState(false);
  const running = useRef<AbortController | null>(null);
  const nextId = useRef(0);
  const busy = turns.some((turn) => turn.busy);

  useEffect(() => () => running.current?.abort(), []);

  const ask = async (text = draft) => {
    const question = text.trim();
    if (!question || !pdf || running.current) return;
    const controller = new AbortController();
    running.current = controller;
    const id = ++nextId.current;
    const used = quote;
    // A question about selected text is always about the pages around it.
    const useScope: AskScope = used ? "page" : scope === "chapter" && !chapter ? "page" : scope;
    const at = used?.page ?? page;
    const history = turns
      .filter((turn) => turn.answer && !turn.error)
      .slice(-4)
      .flatMap((turn) => [
        { role: "user" as const, content: turn.question },
        { role: "assistant" as const, content: turn.answer.slice(0, 8000) },
      ]);
    setTurns((all) => [...all, { id, question, quote: used?.text, answer: "", pages: [], status: "Sending", error: "", busy: true, model: "" }]);
    setDraft("");
    setQuote(null);
    const update = (change: (turn: Turn) => Partial<Turn>) =>
      setTurns((all) => all.map((turn) => (turn.id === id ? { ...turn, ...change(turn) } : turn)));

    try {
      const body: AskRequest = { question, mode, web: mode === "deep" && web, scope: useScope, page: at, history };
      if (used) body.quote = used.text;
      if (useScope === "chapter" && chapter) body.range = { from: chapter.from, to: chapter.to };
      if (mode === "deep") {
        body.outline = (outline ?? []).slice(0, 500).map((h) => ({ title: h.title.slice(0, 300), depth: Math.min(h.depth, 20), page: h.page }));
        // Deep mode chooses its own pages. Only the open page's picture is sent, if asked for or scanned.
        const open = await pageText(pdf, at);
        if (picture || open.trim().length < 40) body.image = await pageImage(pdf, at);
      } else if (useScope === "page") {
        const numbers = [at - 1, at, at + 1].filter((n) => n >= 1 && n <= pdf.numPages);
        body.pages = await Promise.all(numbers.map(async (n) => ({ page: n, text: (await pageText(pdf, n)).slice(0, PAGE_CHARS) })));
        // A scanned page has next to no text, so the picture is the only way to read it.
        const scanned = (body.pages.find((p) => p.page === at)?.text.trim().length ?? 0) < 40;
        if (picture || scanned) body.image = await pageImage(pdf, at);
      }
      const response = await fetch(`/api/reader/documents/${docId}/ask`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
      if (!response.ok || !response.body) {
        const failure = (await response.json().catch(() => null)) as { error?: string } | null;
        throw new Error(failure?.error ?? "The question could not be sent.");
      }
      const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer = "";
      let finished = false;
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        const lines = (buffer + value).split("\n");
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          const event = JSON.parse(line) as AskEvent;
          if (event.type === "model") update(() => ({ model: `${event.profile} · ${event.model}` }));
          else if (event.type === "status") update(() => ({ status: event.text }));
          else if (event.type === "pages") update(() => ({ pages: event.pages }));
          else if (event.type === "reset") update(() => ({ answer: "" }));
          else if (event.type === "delta") update((turn) => ({ answer: turn.answer + event.text, status: "" }));
          else if (event.type === "error") update(() => ({ error: event.text }));
          if (event.type === "done" || event.type === "error") finished = true;
        }
      }
      if (!finished) throw new Error("The connection dropped before the answer finished.");
    } catch (error) {
      const message = controller.signal.aborted ? "Stopped." : error instanceof Error ? error.message : "Something went wrong.";
      update(() => ({ error: message }));
    } finally {
      update(() => ({ busy: false, status: "" }));
      running.current = null;
    }
  };

  return {
    turns, busy, draft, setDraft, mode, setMode, web, setWeb, scope, setScope, quote, setQuote, picture, setPicture, page, chapter, ask,
    stop: () => running.current?.abort(),
    clear: () => setTurns([]),
  };
}

export type AskState = ReturnType<typeof useAsk>;
