/**
 * The shared noticeboard: pinned topics and notes, plus the two Markdown files
 * behind them (dashboard.md and notes.md), editable by hand or with AI.
 */
"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { Loader2, Pin, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { addDashboardItem, addDashboardItemAsTask, updateDashboardItem, type Result } from "../../actions/memory-actions";
import { DASHBOARD_FILE, NOTES_FILE, type DashboardItem, type DashboardStatus } from "../../lib/memory-text";
import { SharedFileEditor } from "./shared-file-editor";
import type { Draft } from "./use-unsaved-warning";

function ItemText({ item }: { item: DashboardItem }) {
  return (
    <div className="min-w-0 flex-1 wrap-anywhere">
      <p className="text-sm font-medium">{item.title}</p>
      {item.note && <p className="text-sm text-muted-foreground">{item.note}</p>}
      <p className="text-xs text-muted-foreground">
        From {item.from || "unknown"}
        {item.date && ` on ${item.date}`}
        {item.outcome && ` · ${item.outcome}`}
      </p>
    </div>
  );
}

interface AgentDashboardProps {
  items: DashboardItem[];
  dashboard: string;
  notes: string;
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the empty board offers a one-tap example that fills the topic form, so the first topic is a click away; the topic, note and Add topic controls are unchanged.
export function AgentDashboard({ items, dashboard, notes }: AgentDashboardProps) {
  // Held here so switching tabs keeps an unsaved edit.
  const [boardDraft, setBoardDraft] = useState<Draft | null>(null);
  const [notesDraft, setNotesDraft] = useState<Draft | null>(null);
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const topicInput = useRef<HTMLInputElement>(null);

  /** Fills the form with a real example and moves focus to it, so the person only has to press Add topic. */
  function fillExample() {
    setTitle("Revise SQL joins");
    setNote("Got two questions wrong on left joins");
    topicInput.current?.focus();
  }
  const [busy, startBusy] = useTransition();
  const open = items.filter((item) => item.status === "open").reverse();

  /** The actions refresh this page, so the list updates by itself. */
  function run(action: () => Promise<Result>, done: string, after?: () => void) {
    startBusy(async () => {
      try {
        const result = await action();
        if (!result.ok) {
          toast.error(result.error);
          return;
        }
        toast.success(done);
        after?.();
      } catch {
        toast.error("Could not save. Try again.");
      }
    });
  }

  function add(event: FormEvent) {
    event.preventDefault();
    if (!title.trim()) return;
    run(() => addDashboardItem(title, note), "Added to the dashboard", () => {
      setTitle("");
      setNote("");
    });
  }

  const setStatus = (item: DashboardItem, status: DashboardStatus, done: string) =>
    run(() => updateDashboardItem(item.id, status), done);

  const actionClass = "h-11 max-md:flex-1 md:h-8";

  return (
    <Tabs defaultValue="board" className="space-y-4">
      <TabsList className="max-md:w-full">
        <TabsTrigger value="board">Noticeboard</TabsTrigger>
        <TabsTrigger value="topics">dashboard.md</TabsTrigger>
        <TabsTrigger value="notes">notes.md</TabsTrigger>
      </TabsList>

      <TabsContent value="board" className="space-y-4">
      <form onSubmit={add} className="flex flex-col gap-2 md:flex-row">
        <Input ref={topicInput} value={title} onChange={(event) => setTitle(event.target.value)} maxLength={200} placeholder="Topic" aria-label="Topic" className="h-11 md:h-8 md:flex-1" />
        <Input value={note} onChange={(event) => setNote(event.target.value)} maxLength={300} placeholder="Note (optional)" aria-label="Note" className="h-11 md:h-8 md:flex-1" />
        <Button type="submit" className="h-11 md:h-8" disabled={busy || !title.trim()}>
          {busy ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Plus aria-hidden="true" />}
          Add topic
        </Button>
      </form>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <section aria-labelledby="open-items" className="space-y-3">
          <h2 id="open-items" className="text-base font-semibold">Open topics ({open.length})</h2>
          {open.length === 0 ? (
            <Card>
              <CardContent className="flex flex-col items-center gap-3 py-8 text-center text-sm text-muted-foreground">
                <p className="font-medium text-foreground">Nothing pinned yet</p>
                <p className="max-w-sm">Pin a topic you want to come back to. Agents with the dashboard on can add topics too.</p>
                <Button variant="outline" className="h-11 md:h-8" onClick={fillExample}>
                  Fill in an example
                </Button>
              </CardContent>
            </Card>
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 2xl:grid-cols-3">
              {open.map((item) => (
                <li key={item.id} className="flex flex-col gap-3 rounded-lg border bg-card p-3 shadow-sm">
                  <Pin className="size-4 text-primary" aria-hidden="true" />
                  <ItemText item={item} />
                  <div className="flex flex-wrap gap-2">
                    <Button variant="outline" className={actionClass} disabled={busy} onClick={() => run(() => addDashboardItemAsTask(item.id), "Added to your tasks")}>Add as task</Button>
                    <Button variant="outline" className={actionClass} disabled={busy} onClick={() => setStatus(item, "done", "Marked done")}>Done</Button>
                    <Button variant="ghost" className={actionClass} disabled={busy} onClick={() => setStatus(item, "dismissed", "Dismissed")}>Dismiss</Button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section aria-labelledby="board-notes" className="space-y-3">
          <h2 id="board-notes" className="text-base font-semibold">Notes</h2>
          <div className="max-h-[60dvh] overflow-y-auto rounded-lg border bg-card p-3 text-sm wrap-anywhere">
            {notes.trim() ? (
              <MarkdownContent content={notes} layout="prose" />
            ) : (
              <p className="text-muted-foreground">No notes yet. Write one in the notes.md tab, or ask an agent to note something.</p>
            )}
          </div>
        </section>
      </div>

      {(["done", "dismissed"] as const).map((status) => {
        const closed = items.filter((item) => item.status === status).reverse();
        return (
          <details key={status} className="rounded-lg border bg-card">
            <summary className="flex min-h-11 cursor-pointer items-center rounded-lg px-3 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              {status === "done" ? "Done" : "Dismissed"} ({closed.length})
            </summary>
            {closed.length === 0 ? (
              <p className="border-t p-3 text-sm text-muted-foreground">Nothing here yet.</p>
            ) : (
              <ul className="divide-y border-t">
                {closed.map((item) => (
                  <li key={item.id} className="flex items-center gap-2 p-3">
                    <ItemText item={item} />
                    <Button variant="outline" className="h-11 shrink-0 md:h-8" disabled={busy} onClick={() => setStatus(item, "open", "Reopened")} aria-label={`Reopen ${item.title}`}>Reopen</Button>
                  </li>
                ))}
              </ul>
            )}
          </details>
        );
      })}
      </TabsContent>

      <TabsContent value="topics" className="max-w-3xl">
        <SharedFileEditor file={DASHBOARD_FILE} saved={dashboard} draft={boardDraft} onDraftChange={setBoardDraft} example="Add three topics for learning SQL" placeholder={"## Open\n- Revise SQL joins"} />
      </TabsContent>

      <TabsContent value="notes" className="max-w-3xl">
        <SharedFileEditor file={NOTES_FILE} saved={notes} draft={notesDraft} onDraftChange={setNotesDraft} example="Tidy these notes under headings" placeholder="Anything your agents and you should see." />
      </TabsContent>
    </Tabs>
  );
}
