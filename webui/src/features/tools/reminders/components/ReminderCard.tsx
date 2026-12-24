// src/features/tools/reminders/components/ReminderCard.tsx
"use client";

import { Trash2 } from "lucide-react";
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
import { describeNext, describeReminder } from "../lib/labels";
import type { Reminder } from "../types";

interface ReminderCardProps {
  reminder: Reminder;
  /** Null until the first client render, so the "next" time is never computed on the server. */
  now: Date | null;
  onToggle: () => void;
  onDelete: () => void;
}

/** One reminder: its name, schedule, next time, an On/Off switch, and delete (which asks first). */
export function ReminderCard({ reminder, now, onToggle, onDelete }: ReminderCardProps) {
  const status = now ? describeNext(reminder, now) : reminder.enabled ? "" : "Paused";

  return (
    <Card>
      <CardContent className="space-y-3">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="truncate font-semibold">{reminder.name}</p>
            <p className="text-sm text-muted-foreground">{describeReminder(reminder)}</p>
          </div>
          <span className="flex size-11 shrink-0 items-center justify-center sm:size-8">
            <Switch checked={reminder.enabled} onCheckedChange={() => onToggle()} aria-label={`Reminder ${reminder.name}: ${reminder.enabled ? "on" : "off"}`} />
          </span>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 sm:size-8" aria-label={`Delete reminder ${reminder.name}`}>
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
        <p
          aria-live="polite"
          className={cn("text-sm font-semibold", reminder.enabled ? "text-foreground" : "text-muted-foreground")}
        >
          {status}
        </p>
      </CardContent>
    </Card>
  );
}
