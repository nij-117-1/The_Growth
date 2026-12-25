// src/features/learning/milestones/components/DraftFields.tsx
/**
 * The editable fields of one milestone (title, skill, "can do" criterion, verification, and the
 * optional skill-tree link). Shared by the manual form and the AI suggestion editor.
 */
"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { AI_VERIFICATION_METHODS, LIMITS, VERIFICATION_LABELS, VERIFICATION_METHODS, type MilestoneDraft, type TreeOption, type VerificationMethod } from "../types";
import { criterionHint } from "../lib/milestones";
import { OptionalFields } from "@/features/learning/explainer/components/OptionalFields";
import { Field, SelectBox } from "./bits";

interface DraftFieldsProps {
  idPrefix: string;
  draft: MilestoneDraft;
  trees: readonly TreeOption[];
  onChange: (next: MilestoneDraft) => void;
  disabled?: boolean;
  /** Hide the skill-tree link pickers (the suggestion editor fixes the link up front). */
  hideLink?: boolean;
  /** The field that failed validation, and why. */
  invalid?: { field?: keyof MilestoneDraft; message: string } | null;
}

export function DraftFields({ idPrefix, draft, trees, onChange, disabled, hideLink, invalid }: DraftFieldsProps) {
  // "Coach sign-off" is offered only for a milestone that was already stored with it.
  const [hadCoach] = useState(draft.verification === "coach");
  const methods = hadCoach || draft.verification === "coach" ? VERIFICATION_METHODS : AI_VERIFICATION_METHODS;
  const tree = trees.find((t) => t.id === draft.treeId);
  const hint = criterionHint(draft.criterion);
  const errorFor = (field: keyof MilestoneDraft) => (invalid?.field === field ? invalid.message : null);
  const aria = (field: keyof MilestoneDraft) =>
    invalid?.field === field ? { "aria-invalid": true, "aria-describedby": `${idPrefix}-${field}-error` } : {};
  const set = (patch: Partial<MilestoneDraft>) => onChange({ ...draft, ...patch });

  return (
    <div className="space-y-3">
      <Field label="Title" htmlFor={`${idPrefix}-title`} error={errorFor("title")}>
        <Input {...aria("title")} id={`${idPrefix}-title`} value={draft.title} maxLength={LIMITS.title} disabled={disabled} onChange={(e) => set({ title: e.target.value })} />
      </Field>
      <Field label="What you can do" error={errorFor("criterion")} htmlFor={`${idPrefix}-criterion`} hint={hint ?? 'Something you can check yourself, for example on video: "Can hold a 3-round pad session with correct guard".'}>
        <Textarea
          {...aria("criterion")}
          placeholder="Can …"
          id={`${idPrefix}-criterion`}
          rows={3}
          value={draft.criterion}
          maxLength={LIMITS.criterion}
          disabled={disabled}
          onChange={(e) => set({ criterion: e.target.value })}
        />
      </Field>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Skill" htmlFor={`${idPrefix}-skill`}>
          <Input id={`${idPrefix}-skill`} value={draft.skill} maxLength={LIMITS.skill} disabled={disabled} onChange={(e) => set({ skill: e.target.value })} />
        </Field>
        <Field label="Verified by" htmlFor={`${idPrefix}-verification`}>
          <SelectBox
            id={`${idPrefix}-verification`}
            value={draft.verification}
            disabled={disabled}
            onChange={(e) => set({ verification: e.target.value as VerificationMethod })}
          >
            {methods.map((method) => (
              <option key={method} value={method}>
                {VERIFICATION_LABELS[method]}
              </option>
            ))}
          </SelectBox>
        </Field>
      </div>
      {hideLink || trees.length === 0 ? null : (
        <OptionalFields label="Link to a skill tree" defaultOpen={Boolean(draft.treeId)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Skill tree (optional)" htmlFor={`${idPrefix}-tree`}>
              <SelectBox
                id={`${idPrefix}-tree`}
                value={draft.treeId ?? ""}
                disabled={disabled}
                onChange={(e) => onChange({ ...draft, treeId: e.target.value || undefined, nodeId: undefined })}
              >
                <option value="">Not linked</option>
                {trees.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.topic}
                  </option>
                ))}
              </SelectBox>
            </Field>
            <Field label="Tree skill (optional)" htmlFor={`${idPrefix}-node`}>
              <SelectBox
                id={`${idPrefix}-node`}
                value={draft.nodeId ?? ""}
                disabled={disabled || !tree}
                onChange={(e) => set({ nodeId: e.target.value || undefined })}
              >
                <option value="">Whole tree</option>
                {tree?.skills.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name} ({s.level})
                  </option>
                ))}
              </SelectBox>
            </Field>
          </div>
        </OptionalFields>
      )}
    </div>
  );
}

export const EMPTY_DRAFT: MilestoneDraft = { title: "", skill: "", criterion: "", verification: "self-check" };
