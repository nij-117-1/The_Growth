// src/features/linguistic/roleplay/components/chat/RoleplayPhoneView.tsx
/**
 * Roleplay Chat below 768px: a full-height conversation with a compact header, a goal strip and
 * the scene settings in a bottom sheet. Layout only; all state lives in RoleplayPage.
 */
"use client";

import type { ReactNode } from "react";
import { ArrowLeft, CheckCircle2, ChevronDown, SlidersHorizontal, Target } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { chatHeightRef } from "@/hooks/usePhoneViewport";
import { useSessions } from "@/features/sessions/components/tool-sessions";
import { goalFrom } from "../../lib/scene";

interface RoleplayPhoneViewProps {
  title: string;
  persona: string;
  level: string;
  language: string;
  reached: boolean;
  /** One line of progress from progressLine(); empty before the first line. */
  progress: string;
  /** True once the chat has lines: the scene card gives way to a one-line goal strip. */
  started: boolean;
  sheetOpen: boolean;
  onSheetOpenChange: (open: boolean) => void;
  headerActions: ReactNode;
  settings: ReactNode;
  chat: ReactNode;
}

export function RoleplayPhoneView({
  title,
  persona,
  level,
  language,
  reached,
  progress,
  started,
  sheetOpen,
  onSheetOpenChange,
  headerActions,
  settings,
  chat,
}: RoleplayPhoneViewProps) {
  const sessions = useSessions();
  const goal = goalFrom(persona);
  const GoalIcon = reached ? CheckCircle2 : Target;

  return (
    <div
      ref={chatHeightRef}
      className="-mx-4 -mt-6 -mb-[max(1.5rem,env(safe-area-inset-bottom))] flex h-[var(--chat-height,calc(100dvh_-_var(--navbar-height)))] min-h-72 flex-col sm:-mx-6 sm:-mt-8 sm:-mb-8"
    >
      <header className="flex items-center gap-1 border-b border-border px-2 py-1">
        {sessions && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11 shrink-0"
            onClick={sessions.showSessionList}
            disabled={sessions.busy}
            aria-label="All sessions"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden />
          </Button>
        )}
        <div className="min-w-0 flex-1 px-1">
          <h1 dir="auto" className="truncate text-base font-semibold">
            {title}
          </h1>
          <p className="truncate text-xs text-muted-foreground">
            {language} · {level}
            {sessions ? ` · ${sessions.active.name}` : ""}
          </p>
        </div>
        {headerActions}
        <Button
          type="button"
          variant="outline"
          className="h-11 shrink-0 gap-1.5 px-3"
          onClick={() => onSheetOpenChange(true)}
          aria-haspopup="dialog"
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden />
          {/* Very narrow phones keep the room for the scene title. */}
          <span className="max-[359px]:sr-only">Scene</span>
        </Button>
      </header>

      {sessions?.offline && (
        <p role="status" className="border-b border-border bg-muted px-4 py-2 text-xs">
          Can&apos;t reach the server, so this work is saved on this device only.
        </p>
      )}

      {started && progress && (
        <p role="status" className="border-b border-border px-4 py-1 text-xs text-muted-foreground">
          {progress}
        </p>
      )}

      {started && (
        <details className="group border-b border-border bg-card">
          <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 py-1 text-sm focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset [&::-webkit-details-marker]:hidden">
            <GoalIcon
              className={reached ? "h-4 w-4 shrink-0 text-success" : "h-4 w-4 shrink-0 text-muted-foreground"}
              aria-hidden
            />
            <span dir="auto" className="min-w-0 flex-1 truncate group-open:invisible">
              <span className="font-medium">{reached ? "Goal reached: " : goal ? "Your goal: " : "Scene: "}</span>
              {goal || persona}
            </span>
            <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground group-open:rotate-180" aria-hidden />
          </summary>
          <p dir="auto" className="max-h-[30dvh] overflow-y-auto break-words px-4 pb-3 text-sm">
            {goal || persona}
          </p>
        </details>
      )}

      <div className="min-h-0 flex-1">{chat}</div>

      <Sheet open={sheetOpen} onOpenChange={onSheetOpenChange}>
        <SheetContent
          side="bottom"
          showCloseButton={false}
          className="max-h-[90dvh] gap-3 overflow-y-auto rounded-t-2xl px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
        >
          <SheetHeader className="sticky top-0 z-10 -mx-4 flex-row items-center justify-between gap-2 border-b border-border bg-popover px-4 py-2">
            <SheetTitle>Scene and level</SheetTitle>
            <Button type="button" variant="ghost" className="h-11" onClick={() => onSheetOpenChange(false)}>
              Done
            </Button>
            <SheetDescription className="sr-only">
              Choose or describe the scene, the character and your level.
            </SheetDescription>
          </SheetHeader>
          {settings}
        </SheetContent>
      </Sheet>
    </div>
  );
}
