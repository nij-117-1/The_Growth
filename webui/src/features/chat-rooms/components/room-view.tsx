"use client";

/**
 * One chat room. The transcript is in the middle, the people on the right (on phones,
 * a collapsed list above the transcript). A round asks the server for one reply at a
 * time, so Stop and raise hand take effect after the current reply.
 */
import Link from "next/link";
import { useCallback, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { ChevronDown, Download, Hand, Loader2, Pencil, Sparkles, Square, Play } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { catchUpChatRoom, loadRoomMessages, postRoomMessage } from "../actions/room-actions";
import { LIMITS, USER_SPEAKER, roomToMarkdown, type Room, type RoomMessage } from "../lib/room-model";

interface Props {
  room: Room;
  initialMessages: RoomMessage[];
  /** Model name per participant id ("" when none is set). Names only. */
  models: Record<string, string>;
  /** The light-tier model that picks speakers and writes summaries and catch-ups. */
  helperModel: string;
}

const EMPTY_PROMPTS = ["What is the strongest argument against this?", "Where do we agree, and where do we not?", "What would you need to see before deciding?"];

function downloadMarkdown(filename: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/markdown" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

function People({ room, models }: { room: Room; models: Record<string, string> }) {
  return (
    <ul className="space-y-2" aria-label="People in this room">
      <li className="rounded-md border p-2 text-sm">
        <p className="font-medium">
          <span aria-hidden="true">{room.user.avatar} </span>
          {room.user.name} <span className="text-xs font-normal text-muted-foreground">(you)</span>
        </p>
        {room.user.task && <p className="text-xs text-muted-foreground">Wants: {room.user.task}</p>}
      </li>
      {room.participants.map((p) => (
        <li key={p.id} className="rounded-md border p-2 text-sm">
          <p className="font-medium">
            <span aria-hidden="true">{p.avatar} </span>
            {p.name}
          </p>
          {p.task ? <p className="text-xs text-muted-foreground">Job: {p.task}</p> : p.about ? <p className="line-clamp-2 text-xs text-muted-foreground">{p.about}</p> : null}
          <p className="text-xs text-muted-foreground">Model: {models[p.id] || "not set"}</p>
        </li>
      ))}
    </ul>
  );
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: a round shows "Reply 2 of 3" while it runs, and the composer buttons are explained in one collapsed note instead of being left to guess.
export function RoomView({ room, initialMessages, models, helperModel }: Props) {
  const [messages, setMessages] = useState(initialMessages);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [roundStep, setRoundStep] = useState(0);
  const [sending, setSending] = useState(false);
  const [floorUser, setFloorUser] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [brief, setBrief] = useState<{ loading: boolean; text: string } | null>(null);
  const runningRef = useRef(false);
  const handRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const reload = useCallback(async () => {
    const result = await loadRoomMessages(room.id);
    if (result.ok) setMessages(result.messages);
  }, [room.id]);

  /** Asks for replies one at a time until the round is used up, the user is handed the floor, or someone stops it. */
  const runRound = useCallback(async () => {
    if (runningRef.current) return;
    runningRef.current = true;
    handRef.current = false;
    setBusy(true);
    setFloorUser(false);
    setError("");
    setNotice("");
    let stopped = false;
    try {
      for (let i = 0; i < room.turnLimit; i += 1) {
        if (handRef.current) break;
        setRoundStep(i + 1);
        const controller = new AbortController();
        abortRef.current = controller;
        const response = await fetch(`/api/chat-rooms/${room.id}/turn`, { method: "POST", signal: controller.signal });
        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          setError(data.error ?? "The room could not reply. Try again.");
          break;
        }
        if (data.kind === USER_SPEAKER) {
          setFloorUser(true);
          break;
        }
        setMessages((current) => [...current, data.message as RoomMessage]);
      }
    } catch (caught) {
      if (caught instanceof DOMException && caught.name === "AbortError") stopped = true;
      else setError("Could not reach the room. Check your connection and try again.");
    } finally {
      abortRef.current = null;
      runningRef.current = false;
      setBusy(false);
      setRoundStep(0);
      if (handRef.current) setFloorUser(true);
      if (stopped) {
        setNotice("Stopped. A reply that was already being written will appear when you refresh the page.");
      }
    }
  }, [room.id, room.turnLimit]);

  const send = async (event: FormEvent) => {
    event.preventDefault();
    const text = draft.trim();
    if (!text || sending) return;
    setSending(true);
    setError("");
    const result = await postRoomMessage(room.id, text);
    setSending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setMessages((current) => [...current, result.message]);
    setDraft("");
    handRef.current = false;
    setFloorUser(false);
    if (!runningRef.current) void runRound();
  };

  const raiseHand = () => {
    if (floorUser) return;
    handRef.current = true;
    setFloorUser(true);
    setNotice("");
    if (!runningRef.current) inputRef.current?.focus();
    else setNotice("Your hand is up. The agent that is speaking will finish, then it is your turn.");
  };

  const stop = () => {
    handRef.current = true;
    abortRef.current?.abort();
  };

  const askFor = (name: string) => {
    setDraft((current) => `${current}${current && !current.endsWith(" ") ? " " : ""}@${name} `);
    inputRef.current?.focus();
  };

  const catchUp = async () => {
    setBrief({ loading: true, text: "" });
    const result = await catchUpChatRoom(room.id);
    setBrief(result.ok ? { loading: false, text: result.text } : null);
    if (!result.ok) setError(result.error);
  };

  const download = () => {
    const name = room.title.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "").toLowerCase() || "room";
    downloadMarkdown(`${name}.md`, roomToMarkdown(room, messages));
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
      event.preventDefault();
      event.currentTarget.form?.requestSubmit();
    }
  };

  const nameOf = (message: RoomMessage) => (message.speakerId === USER_SPEAKER ? room.user.name : message.speakerName);
  const avatarOf = (message: RoomMessage) =>
    message.speakerId === USER_SPEAKER ? room.user.avatar : (room.participants.find((p) => p.id === message.speakerId)?.avatar ?? "🤖");

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <Link href="/communicate/chat-rooms" className="inline-flex min-h-11 items-center text-sm text-muted-foreground underline-offset-4 hover:underline">
            All rooms
          </Link>
          <h1 className="truncate text-xl font-semibold">{room.title}</h1>
          {room.topic && <p className="line-clamp-2 text-sm text-muted-foreground">{room.topic}</p>}
          <p className="text-xs text-muted-foreground">
            {room.mode === "router" ? "Router picks the speaker" : "Random order"} · {room.turnLimit} {room.turnLimit === 1 ? "reply" : "replies"} per round
          </p>
          <p className="text-xs text-muted-foreground">Agent replies and catch-ups are AI-generated. Each turn sends the room&apos;s messages to the agent&apos;s model provider.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" className="h-11 md:h-8" onClick={catchUp} disabled={brief?.loading || messages.length === 0}>
            <Sparkles aria-hidden="true" /> Catch me up
          </Button>
          <Button type="button" variant="outline" className="h-11 md:h-8" onClick={download} disabled={messages.length === 0}>
            <Download aria-hidden="true" /> Download
          </Button>
          <Button asChild variant="outline" className="h-11 md:h-8">
            <Link href={`/communicate/chat-rooms/${room.id}/edit`}>
              <Pencil aria-hidden="true" /> Edit
            </Link>
          </Button>
        </div>
      </header>

      <details className="rounded-md border p-3 xl:hidden">
        <summary className="min-h-11 cursor-pointer content-center text-sm font-medium">People ({room.participants.length + 1})</summary>
        <div className="pt-2">
          <People room={room} models={models} />
        </div>
      </details>

      {brief && (
        <section aria-labelledby="catch-up-title" className="rounded-md border bg-muted/30 p-3 text-sm">
          <div className="flex items-center justify-between gap-2">
            <h2 id="catch-up-title" className="font-medium">Catch-up (written by AI)</h2>
            <Button type="button" variant="ghost" className="h-11 md:h-8" onClick={() => setBrief(null)}>
              Close
            </Button>
          </div>
          {brief.loading ? (
            <p role="status" className="mt-2 flex items-center gap-2 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Reading the room...
            </p>
          ) : (
            <div className="mt-2">
              <MarkdownContent content={brief.text} listen={false} enableMath={false} layout="prose" />
            </div>
          )}
        </section>
      )}

      <div className="grid min-h-0 flex-1 gap-4 xl:grid-cols-[minmax(0,1fr)_16rem]">
        <section className="flex min-h-0 flex-col rounded-md border">
          <div role="log" aria-live="polite" aria-label="Room conversation" className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4" style={{ maxHeight: "calc(100svh - 22rem)" }}>
            {messages.length === 0 && (
              <div className="space-y-3 py-6 text-center">
                <p className="text-sm text-muted-foreground">
                  Say hello, or ask someone by name. {room.topic ? "" : "Add a topic when you edit the room to focus the talk."}
                </p>
                <div className="flex flex-wrap justify-center gap-2">
                  {EMPTY_PROMPTS.map((prompt) => (
                    <Button key={prompt} type="button" variant="outline" className="h-auto min-h-11 whitespace-normal rounded-full px-4 py-2 font-normal" onClick={() => setDraft(prompt)}>
                      {prompt}
                    </Button>
                  ))}
                </div>
              </div>
            )}
            {messages.map((message) => {
              const you = message.speakerId === USER_SPEAKER;
              return (
                <article key={message.id} className={`flex gap-3 ${you ? "flex-row-reverse text-right" : ""}`}>
                  <span aria-hidden="true" className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-lg">
                    {avatarOf(message)}
                  </span>
                  <div className={`min-w-0 max-w-[85%] ${you ? "items-end" : ""}`}>
                    <p className="text-xs font-medium text-muted-foreground">
                      {nameOf(message)}
                      {message.model && <span className="font-normal"> · {message.model}</span>}
                      {!you && <span className="font-normal"> · AI-generated</span>}
                    </p>
                    <div className={`mt-1 rounded-lg px-3 py-2 text-left text-sm ${you ? "bg-primary text-primary-foreground" : "bg-muted"}`}>
                      {you ? <p className="whitespace-pre-wrap">{message.text}</p> : <MarkdownContent content={message.text} listen={false} enableMath={false} layout="prose" />}
                    </div>
                  </div>
                </article>
              );
            })}
            {busy && (
              <p role="status" className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden="true" />
                {roundStep > 0 ? `Reply ${roundStep} of ${room.turnLimit}: an agent is writing...` : "An agent is writing the next reply..."}
              </p>
            )}
          </div>

          <form onSubmit={send} className="space-y-3 border-t p-3">
            {floorUser && !busy && <p role="status" className="text-sm font-medium">It is your turn. Type your message.</p>}
            {notice && <p role="status" className="text-sm text-muted-foreground">{notice}</p>}
            {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
            <div className="flex flex-wrap gap-2" aria-label="Ask a specific agent">
              {room.participants.map((p) => (
                <Button key={p.id} type="button" variant="outline" size="sm" className="h-11 md:h-8" onClick={() => askFor(p.name)}>
                  Ask {p.name}
                </Button>
              ))}
            </div>
            <label htmlFor="room-message" className="sr-only">
              Message the room
            </label>
            <textarea
              id="room-message"
              ref={inputRef}
              rows={2}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={onKeyDown}
              placeholder="Type a message. Use @ and a name to ask someone."
              className="w-full resize-y rounded-md border bg-background p-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:text-sm"
            />
            <details className="group text-xs text-muted-foreground">
              <summary className="flex min-h-11 cursor-pointer items-center gap-1 underline-offset-4 hover:underline md:min-h-0">
                What do Send, Next round and Raise hand do?
                <ChevronDown className="size-3.5 transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
              </summary>
              <ul className="list-inside list-disc space-y-1 pb-1">
                <li>Send adds your message, then agents reply in turn.</li>
                <li>Next round asks for the room&apos;s replies without a new message.</li>
                <li>Raise hand asks to speak next. An agent that is already writing finishes first.</li>
              </ul>
            </details>
            <div className="flex flex-wrap items-center gap-2">
              <Button type="submit" className="h-11 md:h-9" disabled={!draft.trim() || sending}>
                {sending ? <Loader2 className="animate-spin" aria-hidden="true" /> : null} Send
              </Button>
              <Button type="button" variant="outline" className="h-11 md:h-9" onClick={raiseHand} aria-pressed={floorUser}>
                <Hand aria-hidden="true" /> {floorUser ? "Your turn" : "Raise hand"}
              </Button>
              {busy ? (
                <Button type="button" variant="destructive" className="h-11 md:h-9" onClick={stop}>
                  <Square aria-hidden="true" /> Stop
                </Button>
              ) : (
                <Button type="button" variant="outline" className="h-11 md:h-9" onClick={() => void runRound()} disabled={messages.length === 0}>
                  <Play aria-hidden="true" /> Next round
                </Button>
              )}
              <span className="ml-auto hidden text-xs text-muted-foreground md:inline">Ctrl or ⌘ + Enter to send</span>
            </div>
          </form>
        </section>

        <aside aria-label="People in this room" className="hidden min-h-0 overflow-y-auto xl:block">
          <h2 className="mb-2 text-sm font-medium">People</h2>
          <People room={room} models={models} />
          <p className="mt-3 text-xs text-muted-foreground">Up to {LIMITS.participants} agents. Each one answers with its own model.</p>
          <p className="mt-2 text-xs text-muted-foreground">Router, summaries and catch-up use: {helperModel || "no light model set"}.</p>
        </aside>
      </div>
    </div>
  );
}
