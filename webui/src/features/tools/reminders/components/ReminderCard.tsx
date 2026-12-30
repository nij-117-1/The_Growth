// src/features/tools/reminders/components/ReminderCard.tsx
"use client";

import { CalendarPlus, Pencil, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { calendarEvents, downloadCalendar } from "../lib/calendar";
import { describeNext, describeReminder } from "../lib/labels";
import type { AnswerCounts } from "../lib/log";
import type { Reminder } from "../types";

interface ReminderCardProps {
  reminder: Reminder;
  /** Null until the first client render, so the "next" time is never computed on the server. */
  now: Date | null;
  /** This reminder's answers from today, or null before the first client render. */
  answers: AnswerCounts | null;
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

/** One reminder: what, when, the next time, today's answers, an on/off switch, edit, and delete (which asks first). */
export function ReminderCard({ reminder, now, answers, onToggle, onEdit, onDelete }: ReminderCardProps) {
  const status = !reminder.enabled ? "Paused" : now ? describeNext(reminder, now) : "\u00a0";
  const events = calendarEvents(reminder);
  const answered = answers !== null && answers.done + answers.skipped > 0;

  return (
    <Card>
      <CardContent className="space-y-2">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <h2 className="font-semibold break-words">{reminder.name}</h2>
            <p className="text-sm text-muted-foreground">{describeReminder(reminder)}</p>
          </div>
          <span className="relative flex size-11 shrink-0 items-center justify-center md:size-8">
            {/* The pseudo-element widens the switch's tap area to the full 44px box. */}
            <Switch
              checked={reminder.enabled}
              onCheckedChange={onToggle}
              aria-label={`Reminder ${reminder.name}`}
              className="after:absolute after:inset-0"
            />
          </span>
        </div>
        <div className="flex items-center gap-1">
          <p className={cn("min-w-0 flex-1 text-sm", reminder.enabled ? "font-semibold" : "text-muted-foreground")}>{status}</p>
          {events && (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="size-11 md:size-8"
              aria-label={`Download a calendar file for ${reminder.name}`}
              title="Add to your calendar, so it rings when this app is closed"
              onClick={() => downloadCalendar(reminder.name, events, reminder.id)}
            >
              <CalendarPlus />
            </Button>
          )}
          <Button type="button" variant="ghost" size="icon" className="size-11 md:size-8" aria-label={`Edit reminder ${reminder.name}`} onClick={onEdit}>
            <Pencil />
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button type="button" variant="ghost" size="icon" className="size-11 md:size-8" aria-label={`Delete reminder ${reminder.name}`}>
                <Trash2 className="text-destructive" />
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete {reminder.name}?</AlertDialogTitle>
                <AlertDialogDescription>It will stop reminding you.</AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction onClick={onDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
        {answered && answers ? (
          <p className="text-xs text-muted-foreground">
            Today: {answers.done} done · {answers.skipped} skipped
          </p>
        ) : null}
      </CardContent>
    </Card>
  );
}
