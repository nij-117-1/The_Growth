// src/features/learning/tutor-chat/components/chat/ChatWorkspace.tsx
/**
 * An open session: one centred column. Header (back, name, rename, export,
 * clear), the topic fold-out, then the conversation and composer.
 */
"use client";

import { useState } from "react";
import { AlertTriangle, ArrowLeft, Ellipsis, Eraser, Loader2, MessagesSquare, Pencil, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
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
import { useIsPhone, chatHeightRef } from "../../hooks/usePhoneViewport";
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
  // Phones keep the session tools in a bottom sheet so the conversation gets the screen.
  const [optionsOpen, setOptionsOpen] = useState(false);
  const isPhone = useIsPhone();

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
          <Button variant="outline" className="h-11 sm:h-11 md:h-8" onClick={onBackToList}>
            Back to sessions
          </Button>
        </div>
      </div>
    );
  }

  const displayName = session.title?.trim() || session.master_topic;
  const messageCount = session.chat_history.length;

  const settingsPanel = (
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
  );

  const sessionTools = (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <ExportTranscriptButtons session={session} disabled={isPending} />
        <Button
          variant="ghost"
          size="sm"
          className="h-11 sm:h-11 gap-1.5 text-destructive hover:text-destructive md:h-7"
          onClick={() => {
            setOptionsOpen(false);
            setClearOpen(true);
          }}
          disabled={isPending || messageCount === 0}
        >
          <Eraser className="h-3.5 w-3.5" />
          Clear chat
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        AI-generated replies can be wrong. Your topic, background, and recent messages are sent to the AI model.
      </p>
    </>
  );

  return (
    <div
      ref={chatHeightRef}
      className="mx-auto w-full max-w-4xl space-y-3 max-md:-mx-4 max-md:-mt-6 max-md:-mb-[max(1.5rem,env(safe-area-inset-bottom))] max-md:flex max-md:h-[var(--chat-height,calc(100dvh_-_var(--navbar-height)))] max-md:min-h-72 max-md:w-auto max-md:flex-col max-md:space-y-0 max-md:sm:-mx-6 max-md:sm:-my-8"
    >
      <header className="flex flex-wrap items-center gap-2 max-md:flex-nowrap max-md:border-b max-md:border-border max-md:px-2 max-md:py-1">
        <Button
          variant="ghost"
          size="sm"
          className="h-11 sm:h-11 gap-1.5 max-md:w-11 max-md:shrink-0 max-md:px-0 md:h-8"
          onClick={() => {
            flushSettings();
            onBackToList();
          }}
          disabled={isPending}
          aria-label="Sessions"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden />
          <span className="max-md:hidden">Sessions</span>
        </Button>
        <h1 className="min-w-0 flex-1 truncate text-lg font-semibold max-md:text-base" title={displayName}>
          {displayName}
        </h1>
        <Button
          variant="ghost"
          size="sm"
          className="h-11 sm:h-11 gap-1.5 max-md:hidden md:h-7"
          onClick={() => setRenameOpen(true)}
          disabled={isPending}
        >
          <Pencil className="h-3.5 w-3.5" aria-hidden />
          Rename
        </Button>
        <Button
          variant="ghost"
          size="icon"
          className="size-11 shrink-0 md:hidden"
          onClick={() => setOptionsOpen(true)}
          aria-label="Session options"
          aria-haspopup="dialog"
        >
          <Ellipsis className="h-5 w-5" aria-hidden />
        </Button>
      </header>

      {!isPhone && settingsPanel}
      {isPhone && settingsError && (
        <p role="alert" className="border-b border-border px-3 py-2 text-xs text-destructive">
          Topic not saved: {settingsError}
        </p>
      )}

      <Card className="overflow-visible py-0 max-md:min-h-0 max-md:flex-1 max-md:rounded-none max-md:ring-0">
        <CardContent className="p-0 max-md:flex max-md:min-h-0 max-md:flex-1 max-md:flex-col">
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
                className="h-11 sm:h-11 shrink-0 gap-1.5 md:h-7"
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

      {!isPhone && sessionTools}

      {isPhone && (
        <Sheet open={optionsOpen} onOpenChange={setOptionsOpen}>
          <SheetContent
            side="bottom"
            showCloseButton={false}
            className="max-h-[85dvh] gap-3 overflow-y-auto rounded-t-2xl px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
          >
            <SheetHeader className="flex-row items-center justify-between gap-2 p-0">
              <SheetTitle>Session options</SheetTitle>
              <Button variant="ghost" className="h-11" onClick={() => setOptionsOpen(false)}>
                Done
              </Button>
              <SheetDescription className="sr-only">
                Rename, edit the topic, export or clear this session.
              </SheetDescription>
            </SheetHeader>
            <Button
              variant="outline"
              className="h-11 sm:h-11 w-full shrink-0 gap-2"
              onClick={() => {
                setOptionsOpen(false);
                setRenameOpen(true);
              }}
              disabled={isPending}
            >
              <Pencil className="h-4 w-4" aria-hidden />
              Rename
            </Button>
            {settingsPanel}
            {sessionTools}
          </SheetContent>
        </Sheet>
      )}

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
