"use client";
// src/features/learning/topic-of-the-day/components/DoneCheckbox.tsx
/** Marks one topic's daily task done. The saved library is passed back so every view updates. */
import { useState } from "react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { setTopicDoneAction } from "../actions";
import type { SavedTopic, TopicLibrary } from "../types";

export function DoneCheckbox({
  topic,
  onChanged,
  id,
}: {
  topic: SavedTopic;
  onChanged: (library: TopicLibrary) => void;
  id: string;
}) {
  const [pending, setPending] = useState(false);
  const done = topic.doneAt !== undefined;

  async function toggle(checked: boolean) {
    setPending(true);
    const result = await setTopicDoneAction(topic.id, checked);
    setPending(false);
    if (!result.ok) {
      toast.error(result.error);
      return;
    }
    onChanged(result.data);
  }

  return (
    <Label htmlFor={id} className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium md:min-h-8">
      <Checkbox id={id} checked={done} disabled={pending} onCheckedChange={(checked) => void toggle(checked === true)} />
      {done ? "Done for today" : "Mark today's task done"}
    </Label>
  );
}
