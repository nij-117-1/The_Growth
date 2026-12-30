// src/features/tools/reminders/components/RemindersPage.tsx
"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useReminderDraft } from "../hooks/useReminderDraft";
import { useReminderLog } from "../hooks/useReminderLog";
import { useReminderStore } from "../hooks/useReminderStore";
import { getNotifyPermission, requestNotifyPermission, type NotifyPermission } from "../lib/browser-notify";
import type { ReminderDraft } from "../lib/draft";
import { countAnswersToday, type ReminderLogEntry } from "../lib/log";
import { formatClock, nextFireToday } from "../lib/schedule";
import { MAX_REMINDERS, validateReminderInput } from "../lib/validate";
import type { Reminder } from "../types";
import { AlertStatus } from "./AlertStatus";
import { ReminderCard } from "./ReminderCard";
import { ReminderForm, type FormError } from "./ReminderForm";
import { TodaySummary } from "./TodaySummary";

const EXAMPLES: { label: string; preset: Partial<ReminderDraft> }[] = [
  { label: "Drink water, every 2 hours", preset: { name: "Drink water", every: "2", unit: "hours" } },
  {
    label: "Stretch, every 45 minutes on workdays",
    preset: { name: "Stand up and stretch", every: "45", unit: "minutes", weekdays: [1, 2, 3, 4, 5] },
  },
  { label: "Review the day, daily at 20:00", preset: { name: "Review the day", every: "1", unit: "days", windowStart: "20:00" } },
  { label: "Start winding down, daily at 21:30", preset: { name: "Wind down for bed", every: "1", unit: "days", windowStart: "21:30" } },
  { label: "Brush teeth, daily at 07:30", preset: { name: "Brush teeth", every: "1", unit: "days", windowStart: "07:30" } },
  { label: "Brush teeth before bed, at 21:45", preset: { name: "Brush teeth before bed", every: "1", unit: "days", windowStart: "21:45" } },
];

interface RemindersPageProps {
  initialReminders: Reminder[];
  /** Answers to alerts (Done or Skipped) from the last two weeks. */
  initialLog: ReminderLogEntry[];
  /** The signed-in username, used to keep the browser's form cache per user. */
  owner: string;
}

// Adopted design (design-lab, 2026-12-30). Differs on purpose: the page opens with a "Today" count of
// what was done, skipped and still to come, so progress is visible without opening anything; alerts
// carry Done and Skip buttons that log the answer (the loop closes); the form shows the schedule in
// words as you type. Otherwise the layout keeps the shared header and the card grid.

/** Reminders: today's progress, the saved list, an add or edit dialog, and what alerts can reach the user. */
export function RemindersPage({ initialReminders, initialLog, owner }: RemindersPageProps) {
  const store = useReminderStore(initialReminders);
  const log = useReminderLog(initialLog);
  const form = useReminderDraft(owner);
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<FormError | null>(null);
  const [permission, setPermission] = useState<NotifyPermission | null>(null);
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    const refresh = () => {
      setNow(new Date());
      setPermission(getNotifyPermission());
    };
    const first = setTimeout(refresh, 0);
    const id = setInterval(refresh, 15_000);
    return () => {
      clearTimeout(first);
      clearInterval(id);
    };
  }, []);

  const full = store.reminders.length >= MAX_REMINDERS;
  const editing = form.editingId !== null;
  const today = now ? countAnswersToday(log, now) : null;
  const nextToday = useMemo(() => {
    if (!now) return null;
    const next = nextFireToday(store.reminders, now);
    return next ? { clock: formatClock(next.at.getHours() * 60 + next.at.getMinutes()), name: next.name } : null;
  }, [now, store.reminders]);

  function openNew(preset?: Partial<ReminderDraft>) {
    form.openNew(preset);
    setError(null);
    setOpen(true);
  }

  function openEdit(reminder: Reminder) {
    form.openEdit(reminder);
    setError(null);
    setOpen(true);
  }

  async function handleSubmit() {
    const check = validateReminderInput(form.draft);
    if (!check.ok) {
      setError({ message: check.error, field: check.field });
      const id = { name: "reminder-name", every: "reminder-every", window: "reminder-start", weekdays: null }[check.field ?? "weekdays"];
      if (id) document.getElementById(id)?.focus();
      return;
    }
    setError(null);
    if (form.editingId) {
      store.updateReminder(form.editingId, check.value);
      setNow(new Date());
      setOpen(false);
      toast.success("Reminder updated");
      return;
    }
    setPending(true);
    // Asked from the click, before the await, so browsers accept it as a user gesture.
    void requestNotifyPermission().then(() => setPermission(getNotifyPermission()));
    const addError = await store.addReminder(form.draft);
    setPending(false);
    if (addError) {
      setError({ message: addError });
      return;
    }
    form.update("name", "");
    setNow(new Date());
    toast.success("Reminder added");
    setOpen(false);
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 sm:space-y-6">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Reminders</h1>
          <p className="text-sm text-muted-foreground">
            Nudges for small habits, only in the hours and on the days you choose. For a one-off nudge about one task, use “Remind me at” on that task.
          </p>
        </div>
        {store.reminders.length > 0 ? (
          <Button disabled={full} className="h-11 md:h-8" onClick={() => openNew()}>
            <Plus />
            {full ? `Limit of ${MAX_REMINDERS} reached` : "Add reminder"}
          </Button>
        ) : null}
      </header>

      {store.reminders.length > 0 ? (
        <TodaySummary
          ready={now !== null}
          done={today?.done ?? 0}
          skipped={today?.skipped ?? 0}
          next={nextToday}
        />
      ) : null}

      {store.reminders.length === 0 ? (
        <div className="space-y-4 rounded-xl border border-dashed p-6 text-center">
          <p className="text-sm text-muted-foreground">No reminders yet. Start from an example, or make your own.</p>
          <div className="flex flex-col justify-center gap-2 lg:flex-row lg:flex-wrap">
            {EXAMPLES.map((example) => (
              <Button
                key={example.label}
                variant="outline"
                className="h-auto min-h-11 whitespace-normal md:min-h-8"
                onClick={() => openNew(example.preset)}
              >
                {example.label}
              </Button>
            ))}
          </div>
          <Button className="h-11 md:h-8" onClick={() => openNew()}>
            <Plus />
            Add reminder
          </Button>
        </div>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 md:gap-4">
          {store.reminders.map((reminder) => (
            <li key={reminder.id}>
              <ReminderCard
                reminder={reminder}
                now={now}
                answers={now ? countAnswersToday(log, now, reminder.id) : null}
                onToggle={() => store.toggleReminder(reminder.id)}
                onEdit={() => openEdit(reminder)}
                onDelete={() => store.removeReminder(reminder.id)}
              />
            </li>
          ))}
        </ul>
      )}

      {permission ? <AlertStatus permission={permission} onPermissionChange={() => setPermission(getNotifyPermission())} /> : null}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit reminder" : "New reminder"}</DialogTitle>
            <DialogDescription>It alerts you on any page while the app is open in a tab.</DialogDescription>
          </DialogHeader>
          <ReminderForm form={form} pending={pending} error={error} onSubmit={() => void handleSubmit()} onEdit={() => setError(null)} />
        </DialogContent>
      </Dialog>
    </div>
  );
}
