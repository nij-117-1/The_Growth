"use client";

import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LIMITS } from "../lib/model";

/** A one-field add form. The text stays until the save succeeds, so a failed save loses nothing. */
export function AddForm({
  label,
  placeholder,
  button,
  disabled,
  maxLength = LIMITS.labelLength,
  onAdd,
}: {
  label: string;
  placeholder: string;
  button: string;
  disabled?: boolean;
  maxLength?: number;
  onAdd: (value: string, done: () => void) => void;
}) {
  const [value, setValue] = useState("");
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const text = value.trim();
    if (text) onAdd(text, () => setValue(""));
  };
  return (
    <form onSubmit={submit} className="flex gap-2 pt-2">
      <Input aria-label={label} className="h-11" maxLength={maxLength} value={value} disabled={disabled} onChange={(e) => setValue(e.target.value)} placeholder={placeholder} />
      <Button type="submit" className="h-11" disabled={disabled || !value.trim()}>{button}</Button>
    </form>
  );
}
