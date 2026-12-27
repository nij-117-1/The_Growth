/**
 * The tutor for one point or a selection. One box for everything: ask, or tell it to create points.
 * Points it proposes appear under the reply and are added with one tap.
 */
"use client";

import { useEffect, useRef } from "react";
import { BookOpen, Check, FlaskConical, GitBranchPlus, Lightbulb, NotebookPen, Plus, RotateCcw, Send, Shuffle, StickyNote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { VoiceTextarea } from "@/features/voice";
import { KIND_LABEL, QUESTION_MAX, type ChatMessage, type Proposal } from "../../types";
import { kindColor } from "../kinds";
import { NodeMarkdown } from "../NodeMarkdown";
import type { ThreadController } from "./controller";
import { Notice, Working } from "./Notice";

/* Knowledge questions only: explain, compare, and break down. No tasks, projects or quizzes. */
const ONE = [
  { label: "Explain simply", icon: Lightbulb, question: "Explain this simply, with an everyday example." },
  { label: "Add subtopics", icon: GitBranchPlus, question: "Suggest the next subtopics under this point." },
  { label: "Worked example", icon: FlaskConical, question: "Show me a worked example of this." },
  { label: "Common mistakes", icon: BookOpen, question: "What do people commonly get wrong about this?" },
  { label: "Why it matters", icon: Lightbulb, question: "Why does this matter, and what does it depend on?" },
];

const MANY = [
  { label: "How do they connect?", icon: Shuffle, question: "How do these points relate to each other?" },
  { label: "Compare them", icon: BookOpen, question: "Compare these points and tell me when each matters." },
  { label: "Big picture", icon: GitBranchPlus, question: "Give me the big picture: how these points fit into one explanation." },
];

interface TutorChatProps {
  thread: ThreadController;
  /** Saves a reply to the notes of the point. Left out for a selection. */
  onAddToNotes?: (text: string) => void;
}

export function TutorChat({ thread, onAddToNotes }: TutorChatProps) {
  const { ui, patch, points } = thread;
  const logRef = useRef<HTMLDivElement>(null);
  const loaded = ui.chat !== null;
  const count = ui.chat?.length ?? 0;
  const busy = ui.busy !== null;
  const off = busy || thread.locked || !loaded;
  const quick = points.length === 1 ? ONE : MANY;
  const parent = points.find((point) => point.id === ui.target) ?? points[0];

  const { load } = thread;
  useEffect(() => {
    if (!loaded) void load();
    // Once per point or selection; the parent is keyed by it.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const log = logRef.current;
    if (!log) return;
    // Show the start of a new reply, not the end of a long one.
    const last = log.lastElementChild as HTMLElement | null;
    log.scrollTop = last ? last.offsetTop - log.offsetTop : 0;
  }, [count]);

  const send = (question: string) => {
    if (question.trim() && !off) void thread.ask(question.trim());
  };

  const has = (title: string) => parent.subtopics.some((child) => child.title.trim().toLowerCase() === title.trim().toLowerCase());

  const proposals = (message: ChatMessage) => {
    const items: Proposal[] = message.proposals.length
      ? message.proposals
      : message.branches.map((title) => ({ title, kind: "topic", detail: "", children: [] }));
    if (items.length === 0) return null;
    const fresh = items.filter((item) => !has(item.title));
    return (
      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-muted-foreground">Add to the map</p>
        <ul className="space-y-1.5">
          {items.map((item) => (
            <li key={item.title} className="flex items-start gap-2 rounded-md border border-l-4 border-border bg-card p-2" style={{ borderLeftColor: kindColor(item.kind) }}>
              <div className="min-w-0 flex-1 text-sm">
                <span className="block text-[10px] font-semibold uppercase" style={{ color: kindColor(item.kind) }}>
                  {KIND_LABEL[item.kind]}
                </span>
                <span className="block break-words font-medium">{item.title}</span>
                {item.detail && <span className="line-clamp-3 text-xs text-muted-foreground">{item.detail}</span>}
                {item.children.length > 0 && <span className="block text-xs">↳ {item.children.join(" · ")}</span>}
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11 sm:h-11 shrink-0 gap-1 md:h-7"
                disabled={thread.locked || thread.room === 0 || has(item.title)}
                aria-label={has(item.title) ? `${item.title} is on the map` : `Add ${item.title}`}
                onClick={() => thread.addProposals(parent.id, [item])}
              >
                {has(item.title) ? <Check className="size-3.5" aria-hidden /> : <Plus className="size-3.5" aria-hidden />}
                {has(item.title) ? "Added" : "Add"}
              </Button>
            </li>
          ))}
        </ul>
        {fresh.length > 1 && (
          <Button type="button" size="sm" className="h-11 sm:h-11 gap-1 md:h-7" disabled={thread.locked || thread.room === 0} onClick={() => thread.addProposals(parent.id, fresh)}>
            <Plus className="size-3.5" aria-hidden /> Add all {fresh.length}
          </Button>
        )}
      </div>
    );
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-3">
      <div className="flex flex-wrap gap-1.5">
        {quick.map(({ label, icon: Icon, question }) => (
          <Button key={label} type="button" variant="secondary" size="sm" className="h-11 sm:h-11 gap-1.5 md:h-8" disabled={off} onClick={() => send(question)}>
            <Icon className="size-3.5" aria-hidden /> {label}
          </Button>
        ))}
      </div>

      {points.length > 1 && (
        <label className="flex items-center gap-2 text-xs">
          New points go under
          <select
            value={parent.id}
            onChange={(event) => patch({ target: event.target.value })}
            className="h-11 min-w-0 flex-1 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:h-8"
          >
            {points.map((point) => (
              <option key={point.id} value={point.id}>
                {point.title}
              </option>
            ))}
          </select>
        </label>
      )}

      {count > 0 && (
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">
            {count} {count === 1 ? "message" : "messages"} in this chat
          </p>
          <Button type="button" variant="outline" size="sm" className="h-11 sm:h-11 gap-1.5 md:h-7" disabled={busy || thread.locked} onClick={thread.clear}>
            <RotateCcw className="size-3.5" aria-hidden /> Reset chat
          </Button>
        </div>
      )}

      <div ref={logRef} role="log" aria-label="Tutor chat" tabIndex={0} className="relative min-h-0 max-h-[45dvh] flex-1 space-y-3 overflow-y-auto rounded-md lg:max-h-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {!loaded && !ui.notice.ask && <Working>Loading the chat…</Working>}
        {loaded && count === 0 && (
          <p className="text-sm text-muted-foreground">
            Tap a button above, or type anything: “what is this?”, “give me 3 subtopics and add them”, “what should I build?”.
          </p>
        )}
        {ui.chat?.map((message) =>
          message.role === "user" ? (
            <p key={message.id} className="ml-8 whitespace-pre-wrap break-words rounded-2xl bg-primary px-3 py-2 text-sm text-primary-foreground">
              {message.content}
            </p>
          ) : (
            <div key={message.id} className="space-y-2 rounded-2xl bg-muted px-3 py-2">
              <NodeMarkdown content={message.content} listen />
              {proposals(message)}
              <div className="flex flex-wrap gap-2">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="h-11 sm:h-11 gap-1.5 md:h-7"
                  disabled={thread.locked || thread.room === 0}
                  onClick={() =>
                    thread.addProposals(parent.id, [
                      { title: message.content.replace(/[#*_`>]/g, "").trim().split("\n")[0].slice(0, 60), kind: "note", detail: message.content.slice(0, 6000), children: [] },
                    ])
                  }
                >
                  <StickyNote className="size-3.5" aria-hidden /> Keep as a note point
                </Button>
                {onAddToNotes && (
                  <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-11 gap-1.5 md:h-7" disabled={thread.locked} onClick={() => onAddToNotes(message.content)}>
                    <NotebookPen className="size-3.5" aria-hidden /> Add to notes
                  </Button>
                )}
              </div>
            </div>
          ),
        )}
      </div>

      {ui.busy === "ask" && <Working>Thinking…</Working>}
      <Notice value={ui.notice.ask} />
      {!loaded && ui.notice.ask && (
        <Button type="button" variant="outline" className="max-md:h-11" onClick={() => void thread.load()}>
          Try loading again
        </Button>
      )}

    </div>
  );
}

/**
 * The tutor's input, pinned to the foot of the panel so it is always in reach while the chat
 * scrolls above it. The panel renders it on the Tutor tab only.
 */
export function TutorComposer({ thread }: { thread: ThreadController }) {
  const { ui, patch, points } = thread;
  const off = ui.busy !== null || thread.locked || ui.chat === null;
  const send = (question: string) => {
    if (question.trim() && !off) void thread.ask(question.trim());
  };

  return (
    <form
      className="shrink-0 space-y-2 border-t border-border bg-card pt-3"
      onSubmit={(event) => {
        event.preventDefault();
        send(ui.question);
      }}
    >
      <VoiceTextarea
        aria-label="Ask or tell the tutor"
        rows={2}
        value={ui.question}
        maxLength={QUESTION_MAX}
        placeholder={points.length === 1 ? "Ask, or say what to add…" : "Ask about the selected points…"}
        onChange={(event) => patch({ question: event.target.value })}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            send(ui.question);
          }
        }}
      />
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">AI-generated. Your question, these points, their path and your notes are sent to the AI model. Check important facts.</p>
        <Button type="submit" className="h-11 sm:h-11 gap-1.5 md:h-8" disabled={off || !ui.question.trim()}>
          <Send className="size-4" aria-hidden /> Send
        </Button>
      </div>
    </form>
  );
}
