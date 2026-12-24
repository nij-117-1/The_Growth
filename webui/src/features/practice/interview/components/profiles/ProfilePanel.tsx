// src/features/practice/interview/components/profiles/ProfilePanel.tsx
/**
 * Optional saved candidates, folded away. Picking one fills the background fields and keeps the score
 * history on it; picking it again unselects it.
 * Editing opens the editor in place; delete uses the two-tap confirm and names the profile.
 */
"use client";

import { useState } from "react";
import { ChevronDown, Pencil, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { TwoTapButton } from "@/features/practice/battleground/components/TwoTapButton";
import type {
  InterviewProfile,
  InterviewProfileInput,
  InterviewSummary,
  ProfileActionResult,
} from "../../types/profile";
import { ProfileEditor } from "./ProfileEditor";

export type ProfileEditorState = { profile: InterviewProfile | null } | null;

function formatDate(iso: string): string {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
}

/** Finished interviews on one profile: newest first, with each interview's question log folded away. */
function InterviewHistory({ interviews }: { interviews: InterviewSummary[] }) {
  if (interviews.length === 0) {
    return <p className="text-xs text-muted-foreground">No finished interviews yet.</p>;
  }
  const last = interviews[0];
  return (
    <details className="text-sm">
      <summary className="flex min-h-11 cursor-pointer items-center text-xs font-medium text-primary lg:min-h-0">
        {interviews.length} interview{interviews.length === 1 ? "" : "s"} · last score{" "}
        {last.overallScore.toFixed(1)}/10
      </summary>
      <ul className="mt-2 space-y-2">
        {interviews.map((item) => (
          <li key={item.id} className="rounded-md border border-border p-2 text-xs">
            <p className="font-medium">
              {formatDate(item.finishedAt)} · {item.overallScore.toFixed(1)}/10 · {item.questionsAnswered}/
              {item.maxQuestions} questions
            </p>
            <p className="text-muted-foreground">Trend: {item.trend ?? "not enough data yet"}</p>
            {item.weakAreas.length > 0 ? (
              <p className="text-muted-foreground">Weak: {item.weakAreas.join(", ")}</p>
            ) : null}
            {item.log.length > 0 ? (
              <details className="mt-1">
                <summary className="flex min-h-11 cursor-pointer items-center lg:min-h-0">Questions</summary>
                <ol className="mt-1 list-decimal space-y-1 pl-4 text-muted-foreground">
                  {item.log.map((entry, index) => (
                    <li key={`${entry.question}-${index}`}>
                      {entry.question} <span className="tabular-nums">({entry.score.toFixed(1)}/10)</span>
                    </li>
                  ))}
                </ol>
              </details>
            ) : null}
          </li>
        ))}
      </ul>
    </details>
  );
}

interface ProfilePanelProps {
  profiles: InterviewProfile[] | null;
  error: string | null;
  selectedId: string | null;
  busy: boolean;
  editor: ProfileEditorState;
  onOpenNew: () => void;
  onOpenEdit: (profile: InterviewProfile) => void;
  onCloseEditor: () => void;
  onSave: (input: InterviewProfileInput) => Promise<ProfileActionResult<InterviewProfile>>;
  onSaved: (saved: InterviewProfile) => void;
  onUse: (profile: InterviewProfile) => void;
  onDelete: (profile: InterviewProfile) => void;
}

export function ProfilePanel({
  profiles,
  error,
  selectedId,
  busy,
  editor,
  onOpenNew,
  onOpenEdit,
  onCloseEditor,
  onSave,
  onSaved,
  onUse,
  onDelete,
}: ProfilePanelProps) {
  const list = profiles ?? [];
  const [open, setOpen] = useState(false);
  const selectedName = list.find((profile) => profile.id === selectedId)?.name;

  return (
    <details
      className="group rounded-lg border border-border"
      open={open || editor !== null || error !== null}
      onToggle={(event) => setOpen(event.currentTarget.open)}
    >
      <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 rounded-lg px-3 text-sm font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring/50 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 truncate">
          {selectedName ? `History: ${selectedName}` : `Saved candidates and scores${list.length ? ` (${list.length})` : ""}`}
        </span>
        <ChevronDown className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
      </summary>
      <div className="space-y-3 border-t border-border p-3">
        {!editor && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={onOpenNew}
            disabled={busy || profiles === null}
            className="h-11 sm:h-11 gap-1.5 lg:h-8"
          >
            <UserPlus className="h-4 w-4" aria-hidden />
            New profile
          </Button>
        )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {editor && (
        <ProfileEditor
          key={editor.profile?.id ?? "new"}
          profile={editor.profile}
          busy={busy}
          onSave={onSave}
          onSaved={onSaved}
          onCancel={onCloseEditor}
        />
      )}

      {profiles === null && !error && (
        <p role="status" className="text-sm text-muted-foreground">
          Loading your profiles…
        </p>
      )}

      {profiles !== null && list.length === 0 && !editor && (
        <p className="rounded-lg border border-dashed border-border p-3 text-sm text-muted-foreground">
          Optional. Create a profile to keep your scores from one interview to the next.
        </p>
      )}

      {!editor && list.length > 0 && (
        <ul className="space-y-2">
          {list.map((profile) => {
            const selected = profile.id === selectedId;
            return (
              <li
                key={profile.id}
                className={`flex flex-col gap-2 rounded-lg border p-3 ${
                  selected ? "border-primary bg-primary/5" : "border-border"
                }`}
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => onUse(profile)}
                  disabled={busy}
                  className="min-h-11 min-w-0 flex-1 rounded-md text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60 lg:min-h-0"
                >
                  <span className="flex flex-wrap items-center gap-2 text-sm font-medium">
                    {profile.name}
                    {selected && <Badge>Selected</Badge>}
                  </span>
                  <span className="block truncate text-xs text-muted-foreground">{profile.skills}</span>
                </button>
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    aria-label={`Edit ${profile.name}`}
                    onClick={() => onOpenEdit(profile)}
                    disabled={busy}
                    className="h-11 sm:h-11 w-11 p-0 lg:h-8 lg:w-8"
                  >
                    <Pencil className="h-4 w-4" />
                  </Button>
                  <TwoTapButton
                    label="Delete"
                    armedLabel={`Tap again to delete ${profile.name} and its history`}
                    variant="ghost"
                    className="h-auto min-h-11 max-w-full shrink whitespace-normal lg:h-8 lg:min-h-0 lg:shrink-0 lg:whitespace-nowrap"
                    disabled={busy}
                    onConfirm={() => onDelete(profile)}
                  />
                </div>
                </div>
                <InterviewHistory interviews={profile.interviews ?? []} />
              </li>
            );
          })}
        </ul>
      )}
      </div>
    </details>
  );
}
