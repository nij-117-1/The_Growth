// src/features/tools/reminders/components/RemindersPage.tsx
"use client";

import { useEffect, useState } from "react";
import { Bell, Plus } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useReminderDraft } from "../hooks/useReminderDraft";
import { useReminderScheduler } from "../hooks/useReminderScheduler";
import { useReminderStore } from "../hooks/useReminderStore";
import { getNotifyPermission, requestNotifyPermission, type NotifyPermission } from "../lib/browser-notify";
import { MAX_REMINDERS, validateReminderInput } from "../lib/validate";
import type { Reminder } from "../types";
import { ReminderCard } from "./ReminderCard";
import { ReminderForm } from "./ReminderForm";

interface RemindersPageProps {
  initialReminders: Reminder[];
}

/** Reminders: the saved list, an add dialog, and in-app or browser alerts while the page is open. */
export function RemindersPage({ initialReminders }: RemindersPageProps) {
  const store = useReminderStore(initialReminders);
  const form = useReminderDraft();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [permission, setPermission] = useState<NotifyPermission>("default");
  const [now, setNow] = useState<Date | null>(null);

  useReminderScheduler(store.reminders);

  useEffect(() => {
    const refresh = () => {
      setNow(new Date());
      setPermission(getNotifyPermission());
    };
    refresh();
    const id = setInterval(refresh, 60_000);
    return () => clearInterval(id);
  }, []);

  const full = store.reminders.length >= MAX_REMINDERS;

  async function handleAdd() {
    const check = validateReminderInput(form.draft);
    if (!check.ok) {
      setError(check.error);
      return;
    }
    setError(null);
    setPending(true);
    // Asked from the click, before the await, so browsers accept it as a user gesture.
    void requestNotifyPermission();
    const addError = await store.addReminder(form.draft);
    setPending(false);
    if (addError) {
      setError(addError);
      return;
    }
    form.update("name", "");
    toast.success("Reminder added");
    setOpen(false);
    setPermission(getNotifyPermission());
  }

  async function enableNotifications() {
    await requestNotifyPermission();
    setPermission(getNotifyPermission());
  }

  return (
    <div className="mx-auto w-full max-w-5xl space-y-4 sm:space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-xl font-bold tracking-tight sm:text-2xl">Reminders</h1>
          <p className="text-sm text-muted-foreground">
            Repeat reminders every few minutes, hours, or days, within your active hours and weekdays.
          </p>
        </div>
        <Dialog
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (!next) setError(null);
          }}
        >
          <DialogTrigger asChild>
            <Button disabled={full} className="h-11 sm:h-8">
              <Plus />
              {full ? `Limit of ${MAX_REMINDERS} reminders reached` : "Add reminder"}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>New reminder</DialogTitle>
              <DialogDescription>Reminders alert you while this page is open.</DialogDescription>
            </DialogHeader>
            <ReminderForm form={form} pending={pending} error={error} onSubmit={() => void handleAdd()} />
          </DialogContent>
        </Dialog>
      </div>

      {permission === "default" ? (
        <div className="flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-muted-foreground">Allow browser notifications so reminders can reach you outside this tab.</p>
          <Button variant="outline" className="h-11 sm:h-8" onClick={() => void enableNotifications()}>
            <Bell />
            Allow notifications
          </Button>
        </div>
      ) : null}

      {store.reminders.length > 0 && permission === "denied" ? (
        <p role="alert" className="text-sm font-semibold text-destructive">
          Notifications are turned off for this site. Turn them on in your browser settings so reminders can alert you.
        </p>
      ) : null}

      {store.reminders.length === 0 ? (
        <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">
          No reminders yet. For example, &quot;Drink water&quot; every 2 hours.
        </p>
      ) : (
        <>
          <div className="grid gap-3 md:grid-cols-2 md:gap-4">
            {store.reminders.map((reminder) => (
              <ReminderCard
                key={reminder.id}
                reminder={reminder}
                now={now}
                onToggle={() => store.toggleReminder(reminder.id)}
                onDelete={() => store.removeReminder(reminder.id)}
              />
            ))}
          </div>
          <p className="text-xs text-muted-foreground">
            Reminders fire while this page is open in your browser. Keep the tab open, or leave the browser running in the background.
          </p>
        </>
      )}
    </div>
  );
}
