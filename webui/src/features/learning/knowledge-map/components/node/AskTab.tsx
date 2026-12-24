/** A chat pinned to one point. The model sees the point, its path, its notes, and its branches. */
"use client";

import { useEffect, useRef } from "react";
import { NotebookPen, Plus, Send } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { VoiceTextarea } from "@/features/voice";
import { newNode } from "../../lib/node-ops";
import { NOTES_MAX, QUESTION_MAX, type ChatMessage } from "../../types";
import { NodeMarkdown } from "../NodeMarkdown";
import type { NodeController } from "./controller";
import { Notice, Working } from "./Notice";

const PROMPTS = ["Explain this simply", "Give me an example", "Where do people go wrong?", "Quiz me on this"];

export function AskTab({ c }: { c: NodeController }) {
  const { ui, patch, node } = c;
  const logRef = useRef<HTMLDivElement>(null);
  const loaded = ui.chat !== null;
  const count = ui.chat?.length ?? 0;
  const busy = ui.busy !== null;

  const { loadChat } = c;
  useEffect(() => {
    if (!loaded) void loadChat();
    // Once per node; the panel is keyed by node id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const log = logRef.current;
    if (log) log.scrollTop = log.scrollHeight;
  }, [count]);

  const send = (question: string) => {
    if (question.trim() && !busy && !c.locked) void c.ask(question.trim());
  };

  const toNotes = (message: ChatMessage) => {
    const notes = [node.notes, message.content].filter(Boolean).join("\n\n");
    if (notes.length > NOTES_MAX) return void toast.error("The notes on this point are full.");
    c.change((current) => ({ ...current, notes }));
    toast.success("Added to your notes.");
  };

  return (
    <div className="space-y-3">
      <div ref={logRef} role="log" aria-label={`Chat about ${node.title}`} tabIndex={0} className="max-h-[45dvh] space-y-3 overflow-y-auto rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
        {!loaded && !ui.notice.ask && <Working>Loading the chat…</Working>}
        {loaded && count === 0 && <p className="text-sm text-muted-foreground">Ask anything about this point. The chat is saved with it.</p>}
        {ui.chat?.map((message) =>
          message.role === "user" ? (
            <p key={message.id} className="ml-8 whitespace-pre-wrap break-words rounded-2xl bg-primary px-3 py-2 text-sm text-primary-foreground">
              {message.content}
            </p>
          ) : (
            <div key={message.id} className="space-y-2 rounded-2xl bg-muted px-3 py-2">
              <NodeMarkdown content={message.content} listen />
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" className="h-11 sm:h-11 gap-1.5 md:h-7" disabled={c.locked} onClick={() => toNotes(message)}>
                  <NotebookPen className="size-3.5" aria-hidden /> Add to notes
                </Button>
                {message.branches
                  .filter((title) => !node.subtopics.some((child) => child.title.toLowerCase() === title.toLowerCase()))
                  .map((title) => (
                    <Button
                      key={title}
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-auto min-h-11 gap-1.5 whitespace-normal border-dashed text-left md:min-h-7 max-md:min-h-11"
                      disabled={c.locked || c.room === 0}
                      aria-label={`Add branch ${title}`}
                      onClick={() => c.add([newNode(title, { origin: "ai" })])}
                    >
                      <Plus className="size-3.5" aria-hidden /> {title}
                    </Button>
                  ))}
              </div>
            </div>
          ),
        )}
      </div>

      {ui.busy === "ask" && <Working>Writing an answer…</Working>}
      <Notice value={ui.notice.ask} />
      {!loaded && ui.notice.ask && (
        <Button type="button" variant="outline" className="max-md:h-11" onClick={() => void loadChat()}>
          Try loading again
        </Button>
      )}

      <div className="flex flex-wrap gap-1.5">
        {PROMPTS.map((prompt) => (
          <Button key={prompt} type="button" variant="secondary" size="sm" className="h-11 sm:h-11 md:h-7 max-md:h-11" disabled={busy || c.locked || !loaded} onClick={() => send(prompt)}>
            {prompt}
          </Button>
        ))}
      </div>

      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          send(ui.question);
        }}
      >
        <VoiceTextarea
          aria-label={`Question about ${node.title}`}
          rows={2}
          value={ui.question}
          maxLength={QUESTION_MAX}
          placeholder="Ask about this point…"
          onChange={(event) => patch({ question: event.target.value })}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              send(ui.question);
            }
          }}
        />
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-muted-foreground">AI-generated; check important facts. Enter sends.</p>
          <Button type="submit" className="h-11 sm:h-11 gap-1.5 md:h-8" disabled={busy || c.locked || !loaded || !ui.question.trim()}>
            <Send className="size-4" aria-hidden /> Ask
          </Button>
        </div>
      </form>

      {count > 0 && (
        <Button type="button" variant="ghost" size="sm" className="h-11 sm:h-11 text-muted-foreground md:h-7" disabled={busy} onClick={c.clearChat}>
          Clear this chat
        </Button>
      )}
    </div>
  );
}
