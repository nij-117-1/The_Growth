// src/features/learning/tutor-chat/components/chat/ChatWorkspace.tsx
/**
 * An open session: one centred column. Header (back, name, rename, export,
 * clear), the topic fold-out, then the conversation and composer.
 */
"use client";

import { useState } from "react";
import { AlertTriangle, ArrowLeft, Eraser, Loader2, MessagesSquare, Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { EmptyResult } from "@/features/learning/explainer/components/EmptyResult";
import { useTutorChat } from "../../hooks/useTutorChat";
import { SettingsPanel } from "./SettingsPanel";
import { RenameSessionDialog } from "./RenameSessionDialog";
import { ChatTranscript } from "./ChatTranscript";
import { ChatComposer } from "./ChatComposer";
import { ExportTranscriptButtons } from "./ExportTranscriptButtons";

interface ChatWorkspaceProps {
  sessionId: string;
  onBackToList: () => void;
}

export function ChatWorkspace({ sessionId, onBackToList }: ChatWorkspaceProps) {
  const {
    session,
    isLoading,
    loadError,
    turnError,
    settingsError,
    draft,
    setDraft,
    sendTurn,
    isPending,
    replying,
    pendingUserInput,
    editingLast,
    beginEditLast,
    cancelEdit,
    regenerateLastReply,
    renameSession,
    clearChat,
    settings,
    updateSettings,
    flushSettings,
    settingsStatus,
  } = useTutorChat(sessionId);
  const [clearOpen, setClearOpen] = useState(false);
  const [renameOpen, setRenameOpen] = useState(false);

  if (isLoading) {
    return (
      <div role="status" className="flex flex-col items-center justify-center gap-3 py-24 text-sm text-muted-foreground">
        <Loader2 className="h-6 w-6 animate-spin" />
        Loading session…
      </div>
    );
  }

  if (!session) {
    return (
      <div className="space-y-4">
        <EmptyResult
          icon={MessagesSquare}
          title="Session unavailable"
          description={loadError ?? "This session could not be loaded."}
        />
        <div className="text-center">
          <Button variant="outline" className="h-11 sm:h-8" onClick={onBackToList}>
            Back to sessions
          </Button>
        </div>
      </div>
    );
  }

  const displayName = session.title?.trim() || session.master_topic;
  const messageCount = session.chat_history.length;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-3">
      <header className="flex flex-wrap items-center gap-2">
        <Button
          variant="ghost"
          size="sm"
          className="h-11 gap-1.5 sm:h-8"
          onClick={() => {
            flushSettings();
            onBackToList();
          }}
          disabled={isPending}
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          Sessions
        </Button>
        <h1 className="min-w-0 flex-1 truncate text-lg font-semibold" title={displayName}>
          {displayName}
        </h1>
        <Button
          variant="ghost"
          size="sm"
          className="h-11 gap-1.5 sm:h-7"
          onClick={() => setRenameOpen(true)}
          disabled={isPending}
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden />
          Rename
        </Button>
      </header>

      <SettingsPanel
        settings={{
          master_topic: settings?.master_topic ?? session.master_topic,
          additional_context: settings?.additional_context ?? session.additional_context,
        }}
        onUpdate={updateSettings}
        status={settingsStatus}
        error={settingsError}
        disabled={isPending}
      />

      <Card className="overflow-visible py-0">
        <CardContent className="p-0">
          <ChatTranscript
            messages={session.chat_history}
            breakdowns={session.breakdowns}
            pendingUserInput={pendingUserInput}
            isPending={replying}
            onEditLast={beginEditLast}
            onRegenerate={regenerateLastReply}
            onQuickSend={sendTurn}
            isEditing={editingLast}
          />
          {turnError && (
            <div
              role="alert"
              className="mx-3 mb-1 flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive"
            >
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{turnError}</span>
            </div>
          )}
          {editingLast && (
            <div className="mx-3 mb-1 flex items-center justify-between gap-2 rounded-lg bg-muted p-3 text-sm">
              <span>Editing your last question. Sending replaces the last reply.</span>
              <Button
                variant="ghost"
                size="sm"
                className="h-11 shrink-0 gap-1.5 sm:h-7"
                onClick={cancelEdit}
                disabled={isPending}
              >
                <X className="h-3.5 w-3.5" />
                Cancel edit
              </Button>
            </div>
          )}
          <ChatComposer
            value={draft}
            onChange={setDraft}
            onSubmit={() => sendTurn()}
            isPending={isPending}
            placeholder={
              editingLast ? "Edit your last question…" : "Ask a question about your topic…"
            }
          />
        </CardContent>
      </Card>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <ExportTranscriptButtons session={session} disabled={isPending} />
        <Button
          variant="ghost"
          size="sm"
          className="h-11 gap-1.5 text-destructive hover:text-destructive sm:h-7"
          onClick={() => setClearOpen(true)}
          disabled={isPending || messageCount === 0}
        >
          <Eraser className="h-3.5 w-3.5" />
          Clear chat
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        AI-generated replies can be wrong. Your topic, background, and recent messages are sent to the AI model.
      </p>

      {renameOpen && (
        <RenameSessionDialog
          currentName={session.title?.trim() ?? ""}
          masterTopic={session.master_topic}
          busy={isPending}
          error={turnError}
          onOpenChange={setRenameOpen}
          onSave={(title) => renameSession(title, () => setRenameOpen(false))}
        />
      )}

      <AlertDialog open={clearOpen} onOpenChange={setClearOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Clear this chat?</AlertDialogTitle>
            <AlertDialogDescription>
              All {messageCount} {messageCount === 1 ? "message" : "messages"} and their
              concept breakdowns in &ldquo;{displayName}&rdquo; will be permanently removed.
              The topic and context stay as they are.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => {
                clearChat();
                setClearOpen(false);
              }}
            >
              Clear chat
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
