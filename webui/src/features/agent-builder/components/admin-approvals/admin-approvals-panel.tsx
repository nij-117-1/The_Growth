// src/features/agent-builder/components/admin-approvals/admin-approvals-panel.tsx
/**
 * Queue of tool calls waiting for an admin. Approving or rejecting resumes the
 * paused agent run. The queue refreshes itself while the page is open.
 */
"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Clock, Loader2, ShieldCheck, X } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import {
  decideAdminApproval,
  type AdminApprovalRequest,
} from "../../actions/admin-approval-actions";

const REFRESH_MS = 10_000;

function RequestCard({ request }: { request: AdminApprovalRequest }) {
  const router = useRouter();
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, startTransition] = useTransition();

  function decide(approved: boolean) {
    startTransition(async () => {
      const result = await decideAdminApproval({
        agentId: request.agentId,
        runId: request.runId,
        toolCallId: request.toolCallId,
        approved,
        reason: approved ? undefined : reason,
      });
      if (result.ok) {
        toast.success(approved ? "Approved. The agent is continuing." : "Rejected. The agent was told.");
        router.refresh();
      } else {
        toast.error(result.error);
      }
    });
  }

  return (
    <div className="space-y-3 rounded-lg border border-amber-500/40 bg-amber-500/5 p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="min-w-0 font-mono text-sm font-medium wrap-anywhere">{request.toolName}</span>
        <span className="rounded-md bg-background px-2 py-0.5 text-xs text-muted-foreground wrap-anywhere">{request.agentName}</span>
        <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground" suppressHydrationWarning>
          <Clock className="size-3" aria-hidden="true" />
          {new Date(request.suspendedAt).toLocaleString()}
        </span>
      </div>

      <p className="text-xs text-muted-foreground wrap-anywhere">
        Requested in a conversation by <span className="font-medium text-foreground">{request.resourceId ?? "unknown user"}</span>.
        Approve lets this one call run and the agent carries on. Reject sends your reason back so the agent can try another way.
      </p>

      <details open className="space-y-1.5">
        <summary className="flex min-h-11 cursor-pointer items-center text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-6">
          Arguments the agent sent
        </summary>
        <pre className="max-h-48 overflow-auto rounded-md bg-background/70 p-2 font-mono text-xs leading-relaxed max-md:max-h-[40dvh] max-md:whitespace-pre-wrap max-md:wrap-anywhere">
          {JSON.stringify(request.args, null, 2)}
        </pre>
      </details>

      {rejecting && (
        <Textarea
          aria-label={`Reason for rejecting ${request.toolName}`}
          placeholder="Reason for the user (optional)"
          className="min-h-16 scroll-mb-24 text-base md:text-sm"
          value={reason}
          onChange={(event) => setReason(event.target.value)}
          autoFocus
        />
      )}

      <div className="flex gap-3 md:gap-2 [&>button]:h-11 [&>button]:flex-1 md:[&>button]:h-8 md:[&>button]:flex-none">
        {!rejecting ? (
          <>
            <Button onClick={() => decide(true)} disabled={pending} aria-label={`Approve ${request.toolName}`}>
              {pending ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Check aria-hidden="true" />}
              Approve
            </Button>
            <Button variant="outline" onClick={() => setRejecting(true)} disabled={pending} aria-label={`Reject ${request.toolName}`}>
              <X aria-hidden="true" />
              Reject
            </Button>
          </>
        ) : (
          <>
            <Button variant="destructive" onClick={() => decide(false)} disabled={pending}>
              {pending && <Loader2 className="animate-spin" aria-hidden="true" />}
              Confirm reject
            </Button>
            <Button variant="ghost" onClick={() => setRejecting(false)} disabled={pending} aria-label={`Cancel rejecting ${request.toolName}`}>
              Cancel
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: a waiting count with the refresh rate, and an empty state that walks through what happens next.
export function AdminApprovalsPanel({ requests, isAdmin }: { requests: AdminApprovalRequest[]; isAdmin: boolean }) {
  const router = useRouter();

  useEffect(() => {
    if (!isAdmin) return;
    const timer = setInterval(() => router.refresh(), REFRESH_MS);
    return () => clearInterval(timer);
  }, [isAdmin, router]);

  if (!isAdmin) {
    return (
      <div className="space-y-3 rounded-lg border p-6 text-center text-sm text-muted-foreground">
        <p>Only administrators can review approvals.</p>
        <p className="mx-auto max-w-md text-xs">
          If an agent you use needs an administrator&apos;s OK for a tool, the run waits here until an administrator decides.
        </p>
        <div className="flex flex-wrap justify-center gap-2 pt-1">
          <Link href="/chat/agents" className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-11 md:h-8")}>
            Chat with an agent
          </Link>
        </div>
      </div>
    );
  }

  if (requests.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-lg border border-dashed p-6 text-center sm:p-10">
        <ShieldCheck className="size-7 text-muted-foreground/60" aria-hidden="true" />
        <p className="text-sm font-medium">No approvals waiting</p>
        <p className="max-w-sm text-xs text-muted-foreground">
          Tools set to &quot;Admin approves&quot; on an agent pause here until you decide. For example:
        </p>
        <ol className="max-w-sm list-decimal space-y-1 pl-5 text-left text-xs text-muted-foreground">
          <li>Tutor wants to run a tool you marked for approval, such as send_email.</li>
          <li>The run pauses here with the arguments it wants to use.</li>
          <li>You approve it, or reject it with a reason, and the agent carries on.</li>
        </ol>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">
        {requests.length} {requests.length === 1 ? "request is" : "requests are"} waiting. Agents stay paused until you decide. This list checks again every 10 seconds.
      </p>
      <div className="space-y-3" aria-live="polite">
        {requests.map((request) => (
          <RequestCard key={`${request.runId}-${request.toolCallId}`} request={request} />
        ))}
      </div>
    </div>
  );
}
