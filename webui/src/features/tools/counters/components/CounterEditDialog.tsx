// src/features/tools/counters/components/CounterEditDialog.tsx
"use client";

import { useState, type FormEvent } from "react";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NAME_MAX, parseTarget } from "../lib/counters";
import type { Counter } from "../types";

interface CounterEditDialogProps {
  counter: Counter;
  onSave: (name: string, target: number) => void;
}

/** Changes a counter's name or target without losing its count or streak. */
export function CounterEditDialog({ counter, onSave }: CounterEditDialogProps) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [target, setTarget] = useState("");
  const [error, setError] = useState<{ field: "name" | "target"; message: string } | null>(null);
  const nameId = `edit-name-${counter.id}`;
  const targetId = `edit-target-${counter.id}`;
  const errorId = `edit-error-${counter.id}`;

  const invalid = (field: "name" | "target") =>
    error?.field === field ? { "aria-invalid": true, "aria-describedby": errorId } : {};

  function change(next: boolean) {
    if (next) {
      setName(counter.name);
      setTarget(String(counter.target));
      setError(null);
    }
    setOpen(next);
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = parseTarget(target);
    const fail = (field: "name" | "target", message: string) => {
      setError({ field, message });
      document.getElementById(field === "name" ? nameId : targetId)?.focus();
    };
    if (!name.trim()) return fail("name", "Give the counter a name.");
    if (parsed === null) return fail("target", "Target must be a whole number from 1 to 100000.");
    onSave(name, parsed);
    setOpen(false);
    toast.success("Counter updated");
  }

  return (
    <Dialog open={open} onOpenChange={change}>
      <DialogTrigger asChild>
        <Button type="button" variant="ghost" size="icon" className="size-11 md:size-8" aria-label={`Edit ${counter.name}`}>
          <Pencil />
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Edit counter</DialogTitle>
          <DialogDescription>Your count and streak are kept.</DialogDescription>
        </DialogHeader>
        <form noValidate onChange={() => setError(null)} onSubmit={submit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor={nameId}>Counter name</Label>
            <Input id={nameId} value={name} maxLength={NAME_MAX} onChange={(event) => setName(event.target.value)} {...invalid("name")} />
          </div>
          <div className="space-y-2">
            <Label htmlFor={targetId}>Target</Label>
            <Input id={targetId} inputMode="numeric" value={target} maxLength={6} onChange={(event) => setTarget(event.target.value)} {...invalid("target")} />
          </div>
          {error ? (
            <p id={errorId} role="alert" className="text-sm text-destructive">
              {error.message}
            </p>
          ) : null}
          <Button type="submit" className="h-11 w-full md:h-9">
            Save changes
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
