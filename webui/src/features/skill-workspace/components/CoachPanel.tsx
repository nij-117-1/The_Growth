"use client";

/** The skill's own coach agent on its board: create it, open it, see its memory, or remove it. */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Brain, GraduationCap, MessageSquare, Pencil, Pin, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { setPrebuiltAgentAction } from "@/features/agent-builder/actions/prebuilt-actions";
import { CoachDialog } from "@/features/agent-builder/components/coach/coach-dialog";
import { coachId } from "@/features/agent-builder/lib/coach-id";

export function CoachPanel({ subjectId, name, on, focus, topics }: { subjectId: string; name: string; on: boolean; focus: string; topics: string[] }) {
  const [editing, setEditing] = useState(false);
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const id = coachId(subjectId);

  function set(next: boolean) {
    startTransition(async () => {
      const result = await setPrebuiltAgentAction(id, next).catch(() => ({ ok: false as const, error: "Could not save your choice. Try again." }));
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      if (!next) toast(`Removed ${name}. Its memory and chats are kept.`, { action: { label: "Undo", onClick: () => set(true) } });
      router.refresh();
    });
  }

  if (!on) {
    return (
      <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-border p-4 sm:flex-row sm:items-center">
        <GraduationCap className="size-6 shrink-0 text-muted-foreground" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="font-medium">No coach for this skill yet</p>
          <p className="text-sm text-muted-foreground">
            An AI coach that remembers your chats, plans practice and follows this skill&apos;s tasks. It uses your own AI model.
          </p>
        </div>
        <Button className="h-11 sm:h-9" onClick={() => setEditing(true)}>
          <Plus className="size-4" aria-hidden="true" /> Add coach
        </Button>
        <CoachDialog subjectId={subjectId} open={editing} onOpenChange={setEditing} />
      </div>
    );
  }

  return (
    <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <GraduationCap className="size-6 shrink-0 text-primary" aria-hidden="true" />
        <div className="min-w-0 flex-1">
          <p className="truncate font-medium">{name}</p>
          <p className="line-clamp-2 text-sm text-muted-foreground">{focus ? `Focus: ${focus}` : "AI coach. It remembers you and asks before changing anything."}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild className="h-11 sm:h-9">
            <Link href={`/chat/agents?agent=${id}`}>
              <MessageSquare className="size-4" aria-hidden="true" /> Chat
            </Link>
          </Button>
          <Button variant="outline" className="h-11 sm:h-9" onClick={() => setEditing(true)}>
            <Pencil className="size-4" aria-hidden="true" /> Edit
          </Button>
          <Button asChild variant="outline" className="h-11 sm:h-9">
            <Link href={`/agent-builder/memory?agent=${id}`}>
              <Brain className="size-4" aria-hidden="true" /> Memory
            </Link>
          </Button>
          <Button asChild variant="outline" className="h-11 sm:h-9">
            <Link href="/agent-builder/dashboard">
              <Pin className="size-4" aria-hidden="true" /> Noticeboard
            </Link>
          </Button>
          <Button variant="ghost" className="h-11 text-muted-foreground sm:h-9" disabled={pending} onClick={() => set(false)}>
            Remove
          </Button>
        </div>
      </div>
      {topics.length > 0 && (
        <ul aria-label={`Pinned by ${name}`} className="space-y-1 border-t border-border pt-3 text-sm">
          {topics.map((topic, index) => (
            <li key={`${index}-${topic}`} className="flex gap-2">
              <Pin className="mt-0.5 size-3.5 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="min-w-0 wrap-anywhere">{topic}</span>
            </li>
          ))}
        </ul>
      )}
      <CoachDialog subjectId={subjectId} open={editing} onOpenChange={setEditing} />
    </div>
  );
}
