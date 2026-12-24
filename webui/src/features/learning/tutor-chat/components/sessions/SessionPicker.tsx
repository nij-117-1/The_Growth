// src/features/learning/tutor-chat/components/sessions/SessionPicker.tsx
/**
 * First screen of the Tutor Chat: create a new session or pick a saved one.
 * Seeds the list from the server-fetched summaries, then keeps it in sync as
 * sessions are created or deleted.
 */
"use client";

import { useState, useTransition } from "react";
import { MessagesSquare, Plus, RefreshCcw, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { listSessionsAction, deleteSessionAction } from "../../actions/sessions";
import type { TutorChatSessionSummary } from "../../types";
import { CreateSessionForm } from "./CreateSessionForm";
import { SessionCard } from "./SessionCard";

interface SessionPickerProps {
  initialSessions: TutorChatSessionSummary[];
  asOf: number;
  onOpen: (sessionId: string) => void;
}

export function SessionPicker({ initialSessions, asOf, onOpen }: SessionPickerProps) {
  const [sessions, setSessions] = useState<TutorChatSessionSummary[]>(initialSessions);
  // The server list arrives after this view mounts when coming back from a chat.
  const [seed, setSeed] = useState(initialSessions);
  if (seed !== initialSessions) {
    setSeed(initialSessions);
    setSessions(initialSessions);
  }
  const [pendingDelete, setPendingDelete] = useState<TutorChatSessionSummary | null>(null);
  const [isDeleting, startDelete] = useTransition();
  const [isRefreshing, startRefresh] = useTransition();
  const [listError, setListError] = useState<string | null>(null);
  // Phones show saved sessions first; the create form opens on request.
  const [createOpen, setCreateOpen] = useState(false);
  const hasSessions = sessions.length > 0;

  const handleCreated = (sessionId: string) => {
    onOpen(sessionId);
  };

  const handleRefresh = () => {
    startRefresh(async () => {
      try {
        setSessions(await listSessionsAction());
        setListError(null);
      } catch (error) {
        setListError(error instanceof Error ? error.message : "Failed to refresh sessions.");
      }
    });
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    startDelete(async () => {
      try {
        const result = await deleteSessionAction(pendingDelete.id);
        if (!result.ok) throw new Error(result.error);
        setListError(null);
        setSessions((current) =>
          current.filter((session) => session.id !== pendingDelete.id)
        );
      } catch (error) {
        setListError(error instanceof Error ? error.message : "Failed to delete session.");
      } finally {
        setPendingDelete(null);
      }
    });
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-6 max-md:space-y-4">
      <header className="space-y-1">
        <h1 className="text-2xl max-md:text-xl font-bold tracking-tight">Tutor Chat</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">
          Learn one topic over many turns. The tutor remembers your conversation and
          lists the key concepts under each reply, ready to revise.
        </p>
      </header>

      {hasSessions && (
        <Button
          type="button"
          variant={createOpen ? "outline" : "default"}
          className="h-11 sm:h-11 w-full gap-2 md:hidden"
          aria-expanded={createOpen}
          aria-controls="new-tutor-session"
          onClick={() => setCreateOpen((open) => !open)}
        >
          {createOpen ? <X className="h-4 w-4" aria-hidden /> : <Plus className="h-4 w-4" aria-hidden />}
          {createOpen ? "Close new session" : "New session"}
        </Button>
      )}

      <div id="new-tutor-session" className={hasSessions && !createOpen ? "max-md:hidden" : undefined}>
        <CreateSessionForm onCreated={handleCreated} />
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Saved sessions</h2>
          <Button
            variant="ghost"
            size="sm"
            className="h-11 sm:h-11 gap-1.5 md:h-7"
            onClick={handleRefresh}
            disabled={isRefreshing}
          >
            <RefreshCcw className={`h-3.5 w-3.5 ${isRefreshing ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        {listError && (
          <div
            role="alert"
            className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
          >
            {listError}
          </div>
        )}

        {sessions.length === 0 ? (
          <EmptyResult
            icon={MessagesSquare}
            title="No sessions yet"
            description="Enter a topic above to start your first one."
          />
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {sessions.map((session) => (
              <SessionCard
                key={session.id}
                session={session}
                asOf={asOf}
                onOpen={onOpen}
                onDelete={setPendingDelete}
                disabled={isDeleting || isRefreshing}
              />
            ))}
          </div>
        )}
      </section>

      <AlertDialog
        open={!!pendingDelete}
        onOpenChange={(open) => !open && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this session?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{pendingDelete?.title || pendingDelete?.master_topic}&rdquo; and its entire
              chat history will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              disabled={isDeleting}
              onClick={handleConfirmDelete}
            >
              {isDeleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
