// src/features/practice/interview/components/profiles/ProfileEditor.tsx
/** Create or edit one candidate profile: a name, the experience, and the skills. */
"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { InputField, TextareaField } from "@/features/learning/explainer/components/fields";
import { zodResolver } from "@/lib/zod-resolver";
import {
  InterviewProfileInputSchema,
  type InterviewProfile,
  type InterviewProfileInput,
  type ProfileActionResult,
} from "../../types/profile";

interface ProfileEditorProps {
  /** The profile being edited, or null for a new one. */
  profile: InterviewProfile | null;
  busy: boolean;
  onSave: (input: InterviewProfileInput) => Promise<ProfileActionResult<InterviewProfile>>;
  onSaved: (saved: InterviewProfile) => void;
  onCancel: () => void;
}

export function ProfileEditor({ profile, busy, onSave, onSaved, onCancel }: ProfileEditorProps) {
  const form = useForm<InterviewProfileInput>({
    resolver: zodResolver(InterviewProfileInputSchema),
    defaultValues: {
      name: profile?.name ?? "",
      experience: profile?.experience ?? "",
      skills: profile?.skills ?? "",
    },
  });
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const errors = form.formState.errors;
  const locked = saving || busy;

  async function submit(values: InterviewProfileInput) {
    setSaving(true);
    setSaveError(null);
    const result = await onSave(values);
    setSaving(false);
    if (!result.ok) {
      setSaveError(result.error);
      return;
    }
    onSaved(result.data);
  }

  return (
    <form
      onSubmit={form.handleSubmit(submit)}
      className="space-y-4 rounded-lg border border-border bg-card p-4"
      aria-label={profile ? `Edit ${profile.name}` : "New profile"}
    >
      <p className="text-sm font-semibold">{profile ? "Edit profile" : "New profile"}</p>
      <InputField
        label="Profile name"
        htmlFor="profile_name"
        className="md:max-lg:h-11"
        placeholder="e.g. Asha, backend track"
        disabled={locked}
        {...form.register("name")}
        error={errors.name?.message}
      />
      <TextareaField
        label="Experience"
        htmlFor="profile_experience"
        placeholder="e.g. 3 years backend, led a payments migration"
        disabled={locked}
        {...form.register("experience")}
        error={errors.experience?.message}
      />
      <InputField
        label="Skills"
        htmlFor="profile_skills"
        className="md:max-lg:h-11"
        hint="Comma-separated"
        placeholder="Python, AWS, Kafka"
        disabled={locked}
        {...form.register("skills")}
        error={errors.skills?.message}
      />

      {saveError && (
        <p role="alert" className="text-sm text-destructive">
          {saveError}
        </p>
      )}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button type="button" variant="ghost" onClick={onCancel} disabled={locked} className="h-11 sm:h-11 lg:h-8">
          Cancel
        </Button>
        <Button type="submit" disabled={locked} className="h-11 sm:h-11 gap-1.5 lg:h-8">
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {saving ? "Saving…" : "Save profile"}
        </Button>
      </div>
    </form>
  );
}
