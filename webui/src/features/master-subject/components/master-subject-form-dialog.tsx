"use client";

// src/features/master-subject/components/master-subject-form-dialog.tsx
/**
 * Dialog to add or edit a master subject, in two steps: (1) name and kind, (2) an optional learner
 * profile. Everything entered is sent to the AI as hidden background for every tool.
 */
import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { saveCoach } from "@/features/agent-builder/actions/coach-actions";
import { COACH_FOCUS_MAX } from "@/features/agent-builder/lib/coach-settings";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import { saveMasterSubject } from "../actions/master-subjects";
import {
  MASTER_SUBJECT_CONSTRAINTS_MAX,
  MASTER_SUBJECT_DESCRIPTION_MAX,
  MASTER_SUBJECT_EQUIPMENT_MAX,
  MASTER_SUBJECT_GOAL_MAX,
  MASTER_SUBJECT_HOURS_MAX,
  MASTER_SUBJECT_NAME_MAX,
  type MasterSubjectKind,
  type MasterSubjectLevel,
  type MasterSubjectProfile,
  type MasterSubjectView,
} from "../types";
import { KIND_INFO, KIND_ORDER } from "./kind-info";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Set to edit. Omit to create. */
  subject?: MasterSubjectView | null;
  onSaved: (subject: MasterSubjectView) => void;
}

const LEVEL_OPTIONS: { value: MasterSubjectLevel; label: string }[] = [
  { value: "beginner", label: "Complete beginner" },
  { value: "some", label: "Some experience" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];
const NO_LEVEL = "unset";

const mobileButton = "h-11 md:h-8";

export function MasterSubjectFormDialog(props: Props) {
  return (
    <Dialog open={props.open} onOpenChange={props.onOpenChange}>
      {/* Radix unmounts the content when closed, so the form state starts fresh each time it opens. */}
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <MasterSubjectForm {...props} />
      </DialogContent>
    </Dialog>
  );
}

function MasterSubjectForm({ onOpenChange, subject, onSaved }: Props) {
  const editing = Boolean(subject);
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState(subject?.name ?? "");
  const [kind, setKind] = useState<MasterSubjectKind>(subject?.kind ?? "knowledge");
  const [description, setDescription] = useState(subject?.description ?? "");
  const [goal, setGoal] = useState(subject?.profile.goal ?? "");
  const [level, setLevel] = useState<MasterSubjectLevel | typeof NO_LEVEL>(subject?.profile.level ?? NO_LEVEL);
  const [hours, setHours] = useState(subject?.profile.hoursPerWeek !== undefined ? String(subject.profile.hoursPerWeek) : "");
  const [equipment, setEquipment] = useState(subject?.profile.equipment ?? "");
  const [constraints, setConstraints] = useState(subject?.profile.constraints ?? "");
  const [wantsCoach, setWantsCoach] = useState(true);
  const [coachFocus, setCoachFocus] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function buildProfile(): MasterSubjectProfile {
    const profile: MasterSubjectProfile = {};
    if (goal.trim()) profile.goal = goal.trim();
    if (level !== NO_LEVEL) profile.level = level;
    const parsed = hours.trim() === "" ? NaN : Number(hours);
    if (Number.isFinite(parsed)) profile.hoursPerWeek = parsed;
    if (equipment.trim()) profile.equipment = equipment.trim();
    if (constraints.trim()) profile.constraints = constraints.trim();
    return profile;
  }

  function save(profile: MasterSubjectProfile) {
    setError(null);
    startTransition(async () => {
      const result = await saveMasterSubject({ id: subject?.id, name, description, kind, profile });
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success(subject ? "Master subject updated." : "Master subject added.");
      if (!editing && wantsCoach) {
        // The subject is already saved, so a failure here must not keep the form open.
        const coach = await saveCoach(result.data.id, { focus: coachFocus }).catch(() => null);
        if (!coach?.ok) toast.error("The coach could not be created. You can add it from the By skill dashboard.");
      }
      onSaved(result.data);
      onOpenChange(false);
    });
  }

  function next(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim()) return;
    setError(null);
    setStep(2);
  }

  function submitProfile(event: React.FormEvent) {
    event.preventDefault();
    save(buildProfile());
  }

  // Step 1 on create: nothing is saved yet. "Skip" saves with an empty profile; on edit it keeps the stored one.
  const skipProfile = () => save(editing ? buildProfile() : {});

  if (step === 1) {
    return (
      <form onSubmit={next} className="space-y-4">
        <DialogHeader>
          <DialogTitle>{editing ? "Edit master subject" : "Add master subject"}</DialogTitle>
          <DialogDescription>Step 1 of 2. What are you learning? The AI uses it as background for every tool.</DialogDescription>
        </DialogHeader>

        <div className="space-y-2">
          <Label htmlFor="ms-name">Name</Label>
          <VoiceInput
            id="ms-name"
            value={name}
            maxLength={MASTER_SUBJECT_NAME_MAX}
            placeholder="e.g. Thai boxing, or Machine Learning"
            onChange={(event) => setName(event.target.value)}
            required
            autoFocus
          />
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">What kind of subject is it?</legend>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {KIND_ORDER.map((option) => (
              <label
                key={option}
                className={cn(
                  "flex min-h-11 cursor-pointer flex-col gap-0.5 rounded-lg border border-border bg-card p-3 text-sm transition-colors hover:bg-muted",
                  "has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                  kind === option && "border-primary bg-primary/5 ring-1 ring-primary/40",
                )}
              >
                <input
                  type="radio"
                  name="ms-kind"
                  value={option}
                  checked={kind === option}
                  onChange={() => setKind(option)}
                  className="sr-only"
                />
                <span className="font-medium">{KIND_INFO[option].label}</span>
                <span className="text-xs text-muted-foreground">{KIND_INFO[option].examples}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <DialogFooter>
          <Button type="button" variant="outline" className={mobileButton} onClick={() => onOpenChange(false)} disabled={pending}>
            Cancel
          </Button>
          {editing && (
            <Button type="button" variant="secondary" className={mobileButton} onClick={() => save(buildProfile())} disabled={pending || !name.trim()}>
              {pending ? "Saving..." : "Save changes"}
            </Button>
          )}
          <Button type="submit" className={mobileButton} disabled={pending || !name.trim()}>
            Next
          </Button>
        </DialogFooter>
      </form>
    );
  }

  return (
    <form onSubmit={submitProfile} className="space-y-4">
      <DialogHeader>
        <DialogTitle>About you and {name.trim() || "this subject"}</DialogTitle>
        <DialogDescription>Step 2 of 2. Every field is optional. Skip anything you prefer not to share.</DialogDescription>
      </DialogHeader>

      <p className="rounded-lg border border-border bg-muted/50 p-3 text-xs text-muted-foreground">
        The subject name, kind, and everything below are sent to the AI model with each request so its answers fit you. Injuries and
        other constraints are sensitive: only enter what you are comfortable sharing.
      </p>

      <div className="space-y-2">
        <Label htmlFor="ms-goal">Goal (your progress is tracked against this)</Label>
        <VoiceInput
          id="ms-goal"
          value={goal}
          maxLength={MASTER_SUBJECT_GOAL_MAX}
          placeholder="e.g. A first amateur bout in six months"
          onChange={(event) => setGoal(event.target.value)}
          autoFocus
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="ms-level">Level</Label>
          <Select value={level} onValueChange={(value) => setLevel(value as MasterSubjectLevel | typeof NO_LEVEL)}>
            <SelectTrigger id="ms-level" className="w-full">
              <SelectValue placeholder="Not set" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={NO_LEVEL}>Not set</SelectItem>
              {LEVEL_OPTIONS.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="ms-hours">Hours per week</Label>
          <Input
            id="ms-hours"
            type="number"
            inputMode="decimal"
            min={0}
            max={MASTER_SUBJECT_HOURS_MAX}
            step={0.5}
            value={hours}
            placeholder="e.g. 4"
            onChange={(event) => setHours(event.target.value)}
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="ms-equipment">Equipment or access</Label>
        <VoiceInput
          id="ms-equipment"
          value={equipment}
          maxLength={MASTER_SUBJECT_EQUIPMENT_MAX}
          placeholder="e.g. Heavy bag at home, gym twice a week"
          onChange={(event) => setEquipment(event.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="ms-constraints">Constraints (injuries, time limits)</Label>
        <VoiceTextarea
          id="ms-constraints"
          value={constraints}
          maxLength={MASTER_SUBJECT_CONSTRAINTS_MAX}
          rows={2}
          placeholder="e.g. Bad left knee, no training on Sundays"
          onChange={(event) => setConstraints(event.target.value)}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="ms-description">Anything else</Label>
        <VoiceTextarea
          id="ms-description"
          value={description}
          maxLength={MASTER_SUBJECT_DESCRIPTION_MAX}
          rows={3}
          placeholder="Anything else the AI should know about you or this subject."
          onChange={(event) => setDescription(event.target.value)}
        />
        <p className="text-xs text-muted-foreground">{description.length}/{MASTER_SUBJECT_DESCRIPTION_MAX}</p>
      </div>

      {!editing && (
        <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border border-border bg-card p-3 text-sm">
          <Checkbox checked={wantsCoach} onCheckedChange={(value) => setWantsCoach(value === true)} className="mt-0.5" />
          <span className="space-y-0.5">
            <span className="block font-medium">Also create a coach for this subject</span>
            <span className="block text-xs text-muted-foreground">
              An AI agent that remembers your chats about it, reads its tasks and activity, and asks before it changes anything. You can
              also add it later from the By skill dashboard.
            </span>
          </span>
        </label>
      )}

      {!editing && wantsCoach && (
        <div className="space-y-2">
          <Label htmlFor="ms-coach-focus">What should the coach focus on?</Label>
          <VoiceTextarea
            id="ms-coach-focus"
            value={coachFocus}
            maxLength={COACH_FOCUS_MAX}
            rows={2}
            placeholder="e.g. Speaking over grammar. I freeze when asked a question."
            onChange={(event) => setCoachFocus(event.target.value)}
          />
        </div>
      )}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" className={mobileButton} onClick={() => setStep(1)} disabled={pending}>
          Back
        </Button>
        {!editing && (
          <Button type="button" variant="secondary" className={mobileButton} onClick={skipProfile} disabled={pending}>
            Skip and add
          </Button>
        )}
        <Button type="submit" className={mobileButton} disabled={pending || !name.trim()}>
          {pending ? "Saving..." : editing ? "Save changes" : "Add subject"}
        </Button>
      </DialogFooter>
    </form>
  );
}
