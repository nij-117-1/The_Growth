// src/features/learning/explainer/components/DraftStatus.tsx
/**
 * Save status plus "Reset to defaults" and "Clear draft" controls for a tool
 * draft. They render into the navbar (see InNavbar) to save page space:
 * phones get one menu button, larger screens get icon buttons. Clearing needs
 * a second tap within a few seconds, so a stray tap can't wipe the draft.
 */
"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { AlertTriangle, Check, CircleDashed, Loader2, MoreVertical, RotateCcw, Trash2 } from "lucide-react";
import type { PersistStatus } from "../hooks/usePersistedState";
import { useSessions } from "@/features/sessions/components/tool-sessions";
import { InNavbar } from "@/features/navigation/components/NavbarSlot";
import { cn } from "@/lib/utils";

const CONFIRM_WINDOW_MS = 4000;

interface DraftStatusProps {
  status: PersistStatus;
  onReset: () => void;
  onClear: () => void;
  disabled?: boolean;
  /** Opt-in: reset needs a second tap, like clear, because it replaces what the user typed. */
  confirmReset?: boolean;
}

type SaveKind = "error" | "saving" | "saved" | "idle";

function useSaveInfo(status: PersistStatus): { kind: SaveKind; text: string; title?: string } {
  const sessions = useSessions();
  const inSession = sessions !== null && !sessions.offline;
  if (sessions?.saveState === "error") {
    return { kind: "error", text: "Not saved. Retrying", title: sessions.saveError ?? undefined };
  }
  if (status === "saving" || sessions?.saveState === "saving") return { kind: "saving", text: "Saving…" };
  if (status === "saved") {
    return {
      kind: "saved",
      text: inSession ? "Saved to your account" : sessions ? "Saved on this device only" : "Draft saved locally",
    };
  }
  return { kind: "idle", text: inSession ? "Session draft" : "Local draft" };
}

function SaveIcon({ kind, className }: { kind: SaveKind; className?: string }) {
  const base = cn("h-4 w-4", className);
  if (kind === "error") return <AlertTriangle className={cn(base, "text-destructive")} aria-hidden />;
  if (kind === "saving") return <Loader2 className={cn(base, "animate-spin text-muted-foreground")} aria-hidden />;
  if (kind === "saved") return <Check className={cn(base, "text-emerald-500")} aria-hidden />;
  return <CircleDashed className={cn(base, "text-muted-foreground")} aria-hidden />;
}

export function DraftStatus({ status, onReset, onClear, disabled, confirmReset = false }: DraftStatusProps) {
  const [confirmingClear, setConfirmingClear] = useState(false);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const info = useSaveInfo(status);

  useEffect(() => {
    if (!confirmingClear) return;
    const timer = setTimeout(() => setConfirmingClear(false), CONFIRM_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [confirmingClear]);

  useEffect(() => {
    if (!confirmingReset) return;
    const timer = setTimeout(() => setConfirmingReset(false), CONFIRM_WINDOW_MS);
    return () => clearTimeout(timer);
  }, [confirmingReset]);

  function handleClearClick() {
    if (confirmingClear) {
      setConfirmingClear(false);
      onClear();
      return;
    }
    setConfirmingClear(true);
  }

  function handleResetClick() {
    if (!confirmReset) {
      onReset();
      return;
    }
    if (confirmingReset) {
      setConfirmingReset(false);
      onReset();
      return;
    }
    setConfirmingReset(true);
  }

  const liveRole = info.kind === "error" ? "alert" : "status";

  return (
    <InNavbar>
      {/* Phones: one button, everything else in a small menu. */}
      <div className="sm:hidden">
        <DropdownMenu
          onOpenChange={(open) => {
            if (!open) {
              setConfirmingClear(false);
              setConfirmingReset(false);
            }
          }}
        >
          <DropdownMenuTrigger asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className={cn("relative size-10", info.kind === "error" && "text-destructive")}
              aria-label={`Draft options. ${info.text}`}
            >
              <MoreVertical className="h-5 w-5" />
              {info.kind === "error" && (
                <span aria-hidden className="absolute right-1.5 top-1.5 size-2.5 rounded-full border-2 border-background bg-destructive" />
              )}
              {info.kind === "saving" && (
                <span aria-hidden className="absolute right-1.5 top-1.5 size-2 animate-pulse rounded-full bg-primary" />
              )}
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-56">
            <DropdownMenuLabel role={liveRole} title={info.title} className="flex items-center gap-2 font-normal">
              <SaveIcon kind={info.kind} />
              <span className={cn("text-xs", info.kind === "error" ? "text-destructive" : "text-muted-foreground")}>
                {info.text}
              </span>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              disabled={disabled}
              variant={confirmingReset ? "destructive" : "default"}
              className="min-h-11"
              onSelect={(event) => {
                if (confirmReset && !confirmingReset) event.preventDefault(); // keep the menu open for the second tap
                handleResetClick();
              }}
            >
              <RotateCcw /> {confirmingReset ? "Tap again to reset" : "Reset to defaults"}
            </DropdownMenuItem>
            <DropdownMenuItem
              disabled={disabled}
              variant={confirmingClear ? "destructive" : "default"}
              className="min-h-11"
              onSelect={(event) => {
                if (!confirmingClear) event.preventDefault(); // keep the menu open for the second tap
                handleClearClick();
              }}
            >
              <Trash2 /> {confirmingClear ? "Tap again to clear" : "Clear saved draft"}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {/* sm and up: compact icon controls. */}
      <div className="hidden items-center gap-0.5 sm:flex">
        <Tooltip>
          <TooltipTrigger asChild>
            <span
              role={liveRole}
              title={info.title}
              className="inline-flex size-8 items-center justify-center rounded-md"
              tabIndex={0}
            >
              <SaveIcon kind={info.kind} />
              <span className="sr-only">{info.text}</span>
            </span>
          </TooltipTrigger>
          <TooltipContent side="bottom">{info.text}</TooltipContent>
        </Tooltip>

        {confirmingReset ? (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="h-8"
            disabled={disabled}
            onClick={handleResetClick}
            aria-label="Confirm resetting the form to defaults"
          >
            <RotateCcw />
            Confirm reset
          </Button>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={disabled}
                onClick={handleResetClick}
                aria-label="Reset form to defaults"
              >
                <RotateCcw />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Reset to defaults</TooltipContent>
          </Tooltip>
        )}

        {confirmingClear ? (
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="h-8"
            disabled={disabled}
            onClick={handleClearClick}
            aria-label="Confirm clearing the saved draft"
          >
            <Trash2 />
            Confirm clear
          </Button>
        ) : (
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                disabled={disabled}
                onClick={handleClearClick}
                aria-label="Clear saved draft"
              >
                <Trash2 />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="bottom">Clear saved draft</TooltipContent>
          </Tooltip>
        )}
      </div>
    </InNavbar>
  );
}
