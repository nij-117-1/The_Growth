/** Level, time, focus and custom instructions, plus the pain question for practice that can strain. */
import type { FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MASTER_SUBJECT_LEVELS, type MasterSubjectLevel } from "@/features/master-subject/types";
import { LIMITS, PAIN_LEVELS, TASK_MINUTES, type Pain, type TaskForm } from "../types";
import { buttonClass, cardClass, choiceClass, errorClass, fieldClass } from "./shared";

const LEVEL_LABEL: Record<MasterSubjectLevel, string> = {
  beginner: "Complete beginner",
  some: "Some experience",
  intermediate: "Intermediate",
  advanced: "Advanced",
};

interface Props {
  form: TaskForm;
  pain: Pain;
  askPain: boolean;
  busy: boolean;
  onForm: (form: TaskForm) => void;
  onPain: (pain: Pain) => void;
  onSubmit: () => void;
}

export function TaskFormCard({ form, pain, askPain, busy, onForm, onPain, onSubmit }: Props) {
  const sharp = pain.level === "sharp";
  const summary = [LEVEL_LABEL[form.level], `${form.minutes} min`, form.focus ? `focus: ${form.focus}` : ""].filter(Boolean).join(" · ");
  function submit(event: FormEvent) {
    event.preventDefault();
    onSubmit();
  }

  return (
    <form onSubmit={submit} className={`${cardClass} space-y-4`}>
      {askPain ? (
        <fieldset disabled={busy} className="space-y-2">
          <legend className="mb-2 text-sm font-medium">Anything hurting today?</legend>
          <div className="grid grid-cols-3 gap-2 sm:max-w-sm">
            {PAIN_LEVELS.map((level) => (
              <label key={level} className={choiceClass}>
                <input type="radio" name="pain" value={level} checked={pain.level === level} onChange={() => onPain({ ...pain, level })} className="sr-only" />
                {level}
              </label>
            ))}
          </div>
          {pain.level !== "none" ? (
            <>
              <label htmlFor="task-pain-where" className="block text-sm font-medium">
                Where does it hurt?
              </label>
              <Input id="task-pain-where" value={pain.where} maxLength={LIMITS.painWhere} onChange={(e) => onPain({ ...pain, where: e.target.value })} className="h-11 sm:h-9" />
            </>
          ) : null}
          <p className="text-xs text-muted-foreground">
            Chest pain, dizziness, fainting, breathlessness or a recent knock to the head: do not practise, get medical advice.
          </p>
          {sharp ? (
            <p role="alert" className={errorClass}>
              Do not practise with sharp pain. Rest today, and see a doctor if it is severe or does not settle.
            </p>
          ) : null}
        </fieldset>
      ) : null}

      <details className="rounded-lg border border-border">
        <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg px-3 text-sm font-medium focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
          <span className="shrink-0">Your settings</span>
          <span className="min-w-0 truncate text-right font-normal text-muted-foreground">{summary}</span>
        </summary>
        <fieldset disabled={busy} className="space-y-4 border-t border-border p-3">
          <legend className="sr-only">Your task settings</legend>
          <div className="space-y-1.5">
            <label htmlFor="task-level" className="text-sm font-medium">
              Your level
            </label>
            <select id="task-level" value={form.level} onChange={(e) => onForm({ ...form, level: e.target.value as MasterSubjectLevel })} className={`${fieldClass} h-11 sm:h-9`}>
              {MASTER_SUBJECT_LEVELS.map((level) => (
                <option key={level} value={level}>
                  {LEVEL_LABEL[level]}
                </option>
              ))}
            </select>
          </div>
          <fieldset>
            <legend className="mb-2 text-sm font-medium">Minutes</legend>
            <div className="grid grid-cols-4 gap-2 sm:max-w-sm">
              {TASK_MINUTES.map((m) => (
                <label key={m} className={choiceClass}>
                  <input type="radio" name="minutes" value={m} checked={form.minutes === m} onChange={() => onForm({ ...form, minutes: m })} className="sr-only" />
                  {m}
                  <span className="sr-only"> minutes</span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="space-y-1.5">
            <label htmlFor="task-focus" className="text-sm font-medium">
              Focus (optional)
            </label>
            <Input id="task-focus" value={form.focus} maxLength={LIMITS.focus} onChange={(e) => onForm({ ...form, focus: e.target.value })} placeholder="For example: kicks, rhythm" className="h-11 sm:h-9" />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="task-have" className="text-sm font-medium">
              What you have (optional)
            </label>
            <Input id="task-have" value={form.have} maxLength={LIMITS.have} onChange={(e) => onForm({ ...form, have: e.target.value })} placeholder="For example: small room, acoustic guitar" className="h-11 sm:h-9" />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="task-custom" className="text-sm font-medium">
              Custom instructions (optional)
            </label>
            <Textarea id="task-custom" value={form.custom} maxLength={LIMITS.custom} rows={3} onChange={(e) => onForm({ ...form, custom: e.target.value })} placeholder="For example: no jumping" />
          </div>
        </fieldset>
      </details>

      <Button type="submit" size="lg" className={buttonClass} disabled={busy}>
        {sharp ? "Rest today" : "Show me today's choices"}
      </Button>
      <p className="text-xs text-muted-foreground">
        Choices are written by AI. It receives these answers, your last 5 tasks, recent practice log notes and your subject profile, including any injuries listed there.
      </p>
    </form>
  );
}
