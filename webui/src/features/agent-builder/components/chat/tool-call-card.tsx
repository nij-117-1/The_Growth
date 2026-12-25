// src/features/agent-builder/components/chat/tool-call-card.tsx
/**
 * One tool call inside a reply, shown where it happened in the stream. A call
 * paused for the user shows Approve and Reject. A call paused for an admin shows
 * a waiting label until the admin decides on the Admin Approvals page.
 */
"use client";

import Link from "next/link";
import { getToolName, type DynamicToolUIPart, type ToolUIPart } from "ai";
import { Check, ChevronRight, CircleAlert, Loader2, ShieldAlert, Wrench, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MemoryChangeView, memoryChangeOf } from "./memory-change";
import { cn } from "@/lib/utils";

interface ToolCallCardProps {
  part: ToolUIPart | DynamicToolUIPart;
  waitingForAdmin: boolean;
  onApproval: (approvalId: string, approved: boolean) => void;
}

function JsonBlock({ value }: { value: unknown }) {
  return (
    <pre className="mt-1 max-h-48 overflow-auto rounded-md bg-muted/60 p-2 font-mono text-xs leading-relaxed">
      {JSON.stringify(value, null, 2)}
    </pre>
  );
}

/** The summary is a flex row, which drops the native triangle, so phones get a chevron. */
function Chevron() {
  return <ChevronRight className="ml-1 size-4 transition-transform group-open:rotate-90 motion-reduce:transition-none md:hidden" aria-hidden="true" />;
}

function StatusLine({ part, waitingForAdmin }: { part: ToolCallCardProps["part"]; waitingForAdmin: boolean }) {
  switch (part.state) {
    case "input-streaming":
      return <Running label="Preparing call..." />;
    case "input-available":
      return waitingForAdmin ? (
        <Waiting label="Waiting for admin approval" />
      ) : (
        <Running label="Running..." />
      );
    case "approval-requested":
      return <Waiting label="Waiting for your approval" />;
    case "approval-responded":
      return part.approval?.approved === false ? (
        <Failed label="Rejected" />
      ) : (
        <Running label="Approved, running..." />
      );
    case "output-available":
      return <Done />;
    case "output-error":
      return <Failed label="Failed" />;
    case "output-denied":
      return <Failed label="Denied" />;
    default:
      return null;
  }
}

function Running({ label }: { label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-muted-foreground">
      <Loader2 className="size-3.5 animate-spin" aria-hidden="true" />
      {label}
    </span>
  );
}

function Waiting({ label }: { label: string }) {
  return (
    <span className="flex items-center gap-1.5 font-medium text-amber-600 dark:text-amber-400">
      <ShieldAlert className="size-3.5" aria-hidden="true" />
      {label}
    </span>
  );
}

function Done() {
  return (
    <span className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
      <Check className="size-3.5" aria-hidden="true" />
      Completed
    </span>
  );
}

function Failed({ label }: { label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-destructive">
      <CircleAlert className="size-3.5" aria-hidden="true" />
      {label}
    </span>
  );
}

/** One line on what the call will do, from its first few plain arguments. The full input stays under "Input". */
function summarizeInput(input: unknown): string {
  if (!input || typeof input !== "object" || Array.isArray(input)) return "";
  return Object.entries(input as Record<string, unknown>)
    .filter(([, value]) => ["string", "number", "boolean"].includes(typeof value))
    .slice(0, 2)
    .map(([key, value]) => {
      const text = String(value);
      return `${key}: ${text.length > 60 ? `${text.slice(0, 59)}…` : text}`;
    })
    .join(" · ");
}

/** A change made by an app tool: what happened, and where to see it. Only same-app links are followed. */
function changeOf(output: unknown): { message: string; link?: string } | null {
  const value = output as { message?: unknown; link?: unknown } | null | undefined;
  if (!value || typeof value.message !== "string") return null;
  const link = typeof value.link === "string" && value.link.startsWith("/") && !value.link.startsWith("//") ? value.link : undefined;
  return { message: value.message, link };
}

export function ToolCallCard({ part, waitingForAdmin, onApproval }: ToolCallCardProps) {
  const name = getToolName(part);
  const approvalId = part.approval?.id;
  const needsUserDecision = part.state === "approval-requested" && Boolean(approvalId);
  const output = part.state === "output-available" ? part.output : undefined;
  const change = changeOf(output);
  const memoryChange = memoryChangeOf(name, output);
  const errorText = part.state === "output-error" ? part.errorText : undefined;

  return (
    <div
      className={cn(
        "rounded-lg border bg-background px-3 py-2.5 text-xs",
        needsUserDecision && "border-amber-500/40 bg-amber-500/5",
      )}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Wrench className="size-3.5 text-muted-foreground" aria-hidden="true" />
        <span className="min-w-0 break-all font-mono font-medium">{name}</span>
        <span className="ml-auto">
          <StatusLine part={part} waitingForAdmin={waitingForAdmin} />
        </span>
      </div>

      {part.input !== undefined && (
        <details className="group mt-1.5">
          <summary className="flex min-h-11 cursor-pointer items-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-6">Input<Chevron /></summary>
          <JsonBlock value={part.input} />
        </details>
      )}

      {memoryChange && <MemoryChangeView change={memoryChange} />}

      {change && !memoryChange && (
        <p className="mt-1.5 flex flex-wrap items-center gap-x-2 break-words text-sm">
          {change.message}
          {change.link && (
            <Link href={change.link} className="inline-flex min-h-11 items-center font-medium text-primary underline underline-offset-4 md:min-h-6">
              Open
            </Link>
          )}
        </p>
      )}

      {/* Closed: results are long, and a quiz tool's result holds the answers. */}
      {output !== undefined && !change && (
        <details className="group mt-1.5">
          <summary className="flex min-h-11 cursor-pointer items-center text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-6">Result<Chevron /></summary>
          <JsonBlock value={output} />
        </details>
      )}

      {errorText && <p className="mt-1.5 text-destructive">{errorText}</p>}

      {needsUserDecision && approvalId && (
        <p className="mt-2 break-words text-muted-foreground">
          The agent wants to run <span className="font-mono font-medium text-foreground">{name}</span>
          {summarizeInput(part.input) && <> with {summarizeInput(part.input)}</>}. Approve to let it run.
        </p>
      )}

      {needsUserDecision && approvalId && (
        <div className="mt-2.5 flex gap-2">
          <Button className="h-11 flex-1 md:h-8 md:flex-none" onClick={() => onApproval(approvalId, true)}>
            <Check aria-hidden="true" />
            Approve
          </Button>
          <Button variant="outline" className="h-11 flex-1 md:h-8 md:flex-none" onClick={() => onApproval(approvalId, false)}>
            <X aria-hidden="true" />
            Reject
          </Button>
        </div>
      )}
    </div>
  );
}
