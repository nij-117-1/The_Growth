"use client";

/** Creates a skill's coach or edits it: its goal, what to focus on, how to coach, and its name. */
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { notifyMasterSubjectChanged, MASTER_SUBJECT_GOAL_MAX } from "@/features/master-subject/types";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import { loadCoach, saveCoach, type CoachForm, type LoadedCoach } from "../../actions/coach-actions";
import { COACH_FOCUS_MAX, COACH_NAME_MAX, COACH_STYLE_MAX } from "../../lib/coach-settings";

interface Props {
  subjectId: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function CoachDialog({ subjectId, open, onOpenChange }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* The content unmounts when closed, so the form loads fresh each time. */}
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
        <Body subjectId={subjectId} close={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function Body({ subjectId, close }: { subjectId: string; close: () => void }) {
  const [loaded, setLoaded] = useState<LoadedCoach | { ok: false; error: string } | null>(null);

  useEffect(() => {
    let current = true;
    loadCoach(subjectId)
      .catch(() => ({ ok: false as const, error: "Could not load the coach. Try again." }))
      .then((result) => current && setLoaded(result));
    return () => {
      current = false;
    };
  }, [subjectId]);

  if (loaded?.ok) return <Form subjectId={subjectId} coach={loaded} close={close} />;
  return (
    <>
      <DialogHeader>
        <DialogTitle>Coach</DialogTitle>
        <DialogDescription role={loaded ? "alert" : "status"}>{loaded ? loaded.error : "Loading the coach…"}</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button variant="outline" className="h-11 md:h-8" onClick={close}>Close</Button>
      </DialogFooter>
    </>
  );
}

function Form({ subjectId, coach, close }: { subjectId: string; coach: LoadedCoach; close: () => void }) {
  const router = useRouter();
  const [form, setForm] = useState<CoachForm>({ name: coach.name, focus: coach.focus, style: coach.style, goal: coach.goal });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const set = (key: keyof CoachForm) => (event: { target: { value: string } }) => setForm((current) => ({ ...current, [key]: event.target.value }));

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await saveCoach(subjectId, form).catch(() => ({ ok: false as const, error: "Could not save the coach. Try again." }));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success(coach.exists ? "Coach updated." : "Coach created.");
      if (form.goal.trim() !== coach.goal) notifyMasterSubjectChanged();
      router.refresh();
      close();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>{coach.exists ? "Edit coach" : `Create a coach for ${coach.skillName}`}</DialogTitle>
        <DialogDescription>Every field is optional. What you enter is sent to your AI model when you chat with the coach.</DialogDescription>
      </DialogHeader>

      <div className="space-y-2">
        <Label htmlFor="coach-goal">Your goal for {coach.skillName}</Label>
        <VoiceInput id="coach-goal" value={form.goal} maxLength={MASTER_SUBJECT_GOAL_MAX} placeholder="e.g. Hold a 10 minute conversation by June" onChange={set("goal")} />
        <p className="text-xs text-muted-foreground">Saved on the skill. Progress is tracked against it, so a new goal starts from zero.</p>
      </div>
      <div className="space-y-2">
        <Label htmlFor="coach-focus">What should the coach focus on?</Label>
        <VoiceTextarea id="coach-focus" rows={3} value={form.focus} maxLength={COACH_FOCUS_MAX} placeholder="e.g. Speaking over grammar. I freeze when asked a question." onChange={set("focus")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="coach-style">How should it coach you?</Label>
        <VoiceInput id="coach-style" value={form.style} maxLength={COACH_STYLE_MAX} placeholder="e.g. Short answers, strict, one drill at a time" onChange={set("style")} />
      </div>
      <div className="space-y-2">
        <Label htmlFor="coach-name">Coach name</Label>
        <VoiceInput id="coach-name" value={form.name} maxLength={COACH_NAME_MAX} placeholder={coach.defaultName} onChange={set("name")} />
      </div>

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <DialogFooter>
        <Button type="button" variant="outline" className="h-11 md:h-8" disabled={pending} onClick={close}>Cancel</Button>
        <Button type="submit" className="h-11 md:h-8" disabled={pending}>
          {pending ? "Saving…" : coach.exists ? "Save changes" : "Create coach"}
        </Button>
      </DialogFooter>
    </form>
  );
}
