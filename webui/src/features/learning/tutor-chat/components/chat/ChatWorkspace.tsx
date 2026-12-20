// src/features/learning/tutor-chat/components/chat/ChatWorkspace.tsx
/**
 * The three-column chat workspace for an open session: left settings (name,
 * topic + context, autosaved), center transcript + composer with export and
 * clear, right educational breakdown with prev/next navigation. Stacks to a
 * single column on mobile.
 */
"use client";

import { useState } from "react";
import { AlertTriangle, Eraser, Loader2, MessagesSquare, X } from "lucide-react";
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
import { BreakdownPanel } from "./BreakdownPanel";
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
    pendingUserInput,
    editingLast,
    beginEditLast,
    cancelEdit,
    regenerateLastReply,
    renameSession,
    clearChat,
    settings,
    updateSettings,
    settingsStatus,
    breakdown,
    breakdownIndex,
    breakdownCount,
    goToBreakdown,
  } = useTutorChat(sessionId);
  const [clearOpen, setClearOpen] = useState(false);

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-24 text-sm text-muted-foreground">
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
    // Three columns only from 1280px. At 1024 to 1279px the chat stacks, so the
    // centre column is not squeezed beside the app sidebar.
    <div className="grid gap-6 xl:grid-cols-[minmax(0,300px)_minmax(0,1fr)_minmax(0,320px)]">
      <div className="order-2 min-w-0 space-y-4 xl:sticky xl:top-6 xl:order-1 xl:self-start">
        <SettingsPanel
          settings={{
            master_topic: settings?.master_topic ?? session.master_topic,
            additional_context: settings?.additional_context ?? session.additional_context,
          }}
          onUpdate={updateSettings}
          status={settingsStatus}
          error={settingsError}
          disabled={isPending}
          onBackToList={onBackToList}
          customName={session.title?.trim() ?? ""}
          onRename={renameSession}
          actionError={turnError}
        />
      </div>

      <div className="order-1 min-w-0 space-y-3 xl:order-2">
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

        <Card className="overflow-visible">
          <CardContent className="p-0">
            <ChatTranscript
              messages={session.chat_history}
              pendingUserInput={pendingUserInput}
              isPending={isPending}
              onEditLast={beginEditLast}
              onRegenerate={regenerateLastReply}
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
              onSubmit={sendTurn}
              isPending={isPending}
              placeholder={
                editingLast ? "Edit your last question…" : "Ask a question about your topic…"
              }
            />
          </CardContent>
        </Card>
      </div>

      <div className="order-3 min-w-0 xl:sticky xl:top-6 xl:self-start">
        <BreakdownPanel
          items={breakdown}
          index={breakdownIndex}
          count={breakdownCount}
          onNavigate={goToBreakdown}
        />
      </div>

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
