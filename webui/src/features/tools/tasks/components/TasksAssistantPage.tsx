// src/features/tools/tasks/components/TasksAssistantPage.tsx
/**
 * The Tasks assistant's own page, at /tasks/assistant. The same chat as the floating panel, given
 * the full height of the page. Sits inside TasksWorkspace, so the sidebar and the shared task store
 * are already there.
 */
"use client";

import { useEffect, useState } from "react";
import { Info, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useTaskStore } from "../context/tasks-store-context";
import { AssistantConversation, NewChatButton, openThread } from "./TasksAssistant";

const PURPOSE =
  "Ask in plain words to add, finish or reschedule tasks, create projects, look up one task, or show a view. It asks before it changes anything.";

export function TasksAssistantPage() {
  const store = useTaskStore();
  const [threadId, setThreadId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [infoOpen, setInfoOpen] = useState(false);

  useEffect(() => {
    let active = true;
    openThread()
      .then((id) => {
        if (active) setThreadId(id);
      })
      .catch(() => {
        if (active) setError("The assistant could not start. Check that the Task Manager is turned on, then try again.");
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-3">
      <header className="space-y-1">
        <div className="flex items-center gap-x-2">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Tasks assistant</h1>
          <Button
            type="button"
            variant="ghost"
            className="size-11 text-muted-foreground lg:size-9"
            aria-label="About the Tasks assistant"
            aria-expanded={infoOpen}
            aria-controls="tasks-assistant-info"
            onClick={() => setInfoOpen((open) => !open)}
          >
            <Info aria-hidden="true" />
          </Button>
          {threadId && <NewChatButton className="ml-auto" onCreated={setThreadId} />}
        </div>
        {infoOpen && (
          <p id="tasks-assistant-info" className="max-w-3xl pb-1 text-sm text-muted-foreground">
            {PURPOSE}
          </p>
        )}
      </header>

      <section className="flex h-[calc(100dvh-14rem)] min-h-[28rem] flex-col overflow-hidden rounded-2xl border bg-background">
        {threadId ? (
          <AssistantConversation key={threadId} threadId={threadId} onChanged={store.refresh} />
        ) : (
          <div className="flex flex-1 items-center justify-center p-4 text-sm text-muted-foreground">
            {error || (
              <span className="flex items-center gap-2">
                <Loader2 className="size-4 animate-spin" aria-hidden="true" /> Starting…
              </span>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
