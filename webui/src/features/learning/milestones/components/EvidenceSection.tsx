// src/features/learning/milestones/components/EvidenceSection.tsx
/** Evidence on one milestone: the list, and a form to add a note, a link or a reflection. */
"use client";

import { useState } from "react";
import { ExternalLink, Loader2, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EVIDENCE_KINDS, EVIDENCE_LABELS, LIMITS, type EvidenceDraft, type EvidenceKind, type Milestone } from "../types";
import { validateEvidence } from "../lib/milestones";
import { Field, SelectBox, ConfirmDialog } from "./bits";

interface EvidenceSectionProps {
  milestone: Milestone;
  disabled: boolean;
  /** Returns an error message, or null when saved. */
  onAdd: (draft: EvidenceDraft) => Promise<string | null>;
  onRemove: (evidenceId: string) => void;
}

export function EvidenceSection({ milestone, disabled, onAdd, onRemove }: EvidenceSectionProps) {
  const [kind, setKind] = useState<EvidenceKind>("note");
  const [text, setText] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [added, setAdded] = useState(false);
  const [removing, setRemoving] = useState<string | null>(null);
  const prefix = `ev-${milestone.id}`;
  const full = milestone.evidence.length >= LIMITS.maxEvidence;
  const target = milestone.evidence.find((e) => e.id === removing);

  async function add() {
    const checked = validateEvidence({ kind, text, url });
    if (!checked.ok) {
      setError(checked.error);
      return;
    }
    setSaving(true);
    setError(null);
    setAdded(false);
    const failed = await onAdd(checked.value);
    setSaving(false);
    if (failed) {
      setError(failed);
      return;
    }
    setText("");
    setUrl("");
    setAdded(true);
  }

  const sorted = [...milestone.evidence].sort((a, b) => a.createdAt.localeCompare(b.createdAt));

  return (
    <div className="space-y-3">
      {sorted.length === 0 ? (
        <p className="text-sm text-muted-foreground">No evidence yet. Add a note, a link to a photo, video or piece of work, or a short reflection.</p>
      ) : (
        <ul className="space-y-2">
          {sorted.map((e) => (
            <li key={e.id} className="flex items-start gap-2 rounded-md border border-border bg-background p-2.5 text-sm">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="secondary">{EVIDENCE_LABELS[e.kind]}</Badge>
                  <span className="text-xs text-muted-foreground">{e.createdAt.slice(0, 10)}</span>
                </div>
                {e.kind === "link" && e.url ? (
                  <a
                    href={e.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-11 items-center gap-1 break-all text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:min-h-0"
                  >
                    {e.text || e.url}
                    <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden />
                    <span className="sr-only">(opens in a new tab)</span>
                  </a>
                ) : (
                  <p className="whitespace-pre-wrap break-words">{e.text}</p>
                )}
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-11 sm:h-11 w-11 shrink-0 md:h-8 md:w-8"
                aria-label={`Remove ${EVIDENCE_LABELS[e.kind].toLowerCase()} from ${milestone.title}`}
                disabled={disabled}
                onClick={() => setRemoving(e.id)}
              >
                <Trash2 className="h-4 w-4" aria-hidden />
              </Button>
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-3 rounded-md border border-dashed border-border p-3">
        <div className="grid gap-3 sm:grid-cols-[10rem_1fr]">
          <Field label="Type" htmlFor={`${prefix}-kind`}>
            <SelectBox id={`${prefix}-kind`} value={kind} disabled={disabled || saving || full} onChange={(e) => setKind(e.target.value as EvidenceKind)}>
              {EVIDENCE_KINDS.map((k) => (
                <option key={k} value={k}>
                  {EVIDENCE_LABELS[k]}
                </option>
              ))}
            </SelectBox>
          </Field>
          {kind === "link" ? (
            <Field label="Link" htmlFor={`${prefix}-url`}>
              <Input id={`${prefix}-url`} type="url" inputMode="url" placeholder="https://" value={url} maxLength={LIMITS.url} disabled={disabled || saving || full} onChange={(e) => setUrl(e.target.value)} />
            </Field>
          ) : null}
        </div>
        <Field
          label={kind === "link" ? "Label (optional)" : kind === "reflection" ? "Reflection" : "Note"}
          htmlFor={`${prefix}-text`}
          hint={kind === "reflection" ? "What changed, what was hard, what you would do next." : undefined}
        >
          <Textarea
            id={`${prefix}-text`}
            rows={kind === "link" ? 1 : 3}
            value={text}
            maxLength={LIMITS.evidenceText}
            disabled={disabled || saving || full}
            onChange={(e) => setText(e.target.value)}
          />
        </Field>
        <p className="text-xs text-muted-foreground">Images are not supported yet. Add a link to the photo or video instead.</p>
        {full ? <p className="text-xs text-muted-foreground">This milestone holds the most evidence it can ({LIMITS.maxEvidence}).</p> : null}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        <Button type="button" variant="secondary" className="min-h-11 md:min-h-8" disabled={disabled || saving || full} onClick={add}>
          {saving ? <Loader2 className="mr-1.5 h-4 w-4 animate-spin motion-reduce:animate-none" aria-hidden /> : null}
          {saving ? "Adding…" : "Add evidence"}
        </Button>
        <p role="status" className="text-xs text-muted-foreground">
          {added ? "Evidence added." : ""}
        </p>
      </div>

      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => (open ? undefined : setRemoving(null))}
        title="Remove this evidence?"
        description={`This removes the ${target ? EVIDENCE_LABELS[target.kind].toLowerCase() : "item"} from “${milestone.title}”. It cannot be undone.`}
        confirmLabel="Remove"
        destructive
        onConfirm={() => {
          if (removing) onRemove(removing);
          setRemoving(null);
        }}
      />
    </div>
  );
}
