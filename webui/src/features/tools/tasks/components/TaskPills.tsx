/**
 * One pill per task property, showing what will be saved. A pill fills in as the text is read,
 * and picking from it overrides the text. Unset pills are dashed, set ones are tinted.
 */
"use client";

import { useState, type ComponentProps } from "react";
import { CalendarDays, Flag, Folder, Repeat, Tag, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { TaskFields, TaskPicks } from "../lib/composer";
import { isDateKey } from "../lib/dates";
import { RECURRENCE_OPTIONS } from "../lib/recurrence";
import { dueDateOptions, formatDueDate, PRIORITY_LABELS, PRIORITY_OPTIONS } from "../lib/tasks";
import type { Label, Project, Recurrence, TaskPriority } from "../types";

type PillProps = ComponentProps<typeof Button> & { icon: LucideIcon; name: string; value: string; set: boolean };

function Pill({ icon: Icon, name, value, set, className, ...props }: PillProps) {
  return (
    <Button
      type="button"
      size="sm"
      variant="outline"
      aria-label={`${name}: ${value}`}
      className={cn(
        "h-11 max-w-full rounded-full md:h-8",
        set ? "border-primary/40 bg-primary/10 text-primary" : "border-dashed text-muted-foreground",
        className,
      )}
      {...props}
    >
      <Icon aria-hidden />
      <span className="truncate">{set ? value : name}</span>
    </Button>
  );
}

interface TaskPillsProps {
  fields: TaskFields;
  projects: Project[];
  labels: Label[];
  today: string;
  now: Date;
  onPick: (picks: TaskPicks) => void;
}

export function TaskPills({ fields, projects, labels, today, now, onPick }: TaskPillsProps) {
  const [dateOpen, setDateOpen] = useState(false);
  const dateText = fields.dueDate ? formatDueDate(fields.dueDate, today) : "No date";
  const project = projects.find((item) => item.id === fields.projectId);
  const chosenLabels = labels.filter((item) => fields.labelIds.includes(item.id));
  const repeatText = RECURRENCE_OPTIONS.find((option) => option.value === fields.recurrence)?.label ?? "Never";

  function pickDate(dueDate: string | null) {
    onPick({ dueDate });
    setDateOpen(false);
  }

  return (
    <div role="group" aria-label="Task details" className="flex flex-wrap gap-2">
      <Popover open={dateOpen} onOpenChange={setDateOpen}>
        <PopoverTrigger asChild>
          <Pill icon={CalendarDays} name="Date" value={dateText} set={fields.dueDate !== null} />
        </PopoverTrigger>
        <PopoverContent align="start" className="w-64">
          {dueDateOptions(now).map((option) => {
            const value = option.value === "none" ? null : option.value;
            return (
              <Button
                key={option.value}
                type="button"
                variant={fields.dueDate === value ? "secondary" : "ghost"}
                aria-pressed={fields.dueDate === value}
                className="h-11 justify-start md:h-8"
                onClick={() => pickDate(value)}
              >
                {option.label}
              </Button>
            );
          })}
          <Input
            type="date"
            aria-label="Pick a date"
            className="h-11 md:h-8"
            value={fields.dueDate ?? ""}
            onChange={(event) => {
              if (isDateKey(event.target.value)) onPick({ dueDate: event.target.value });
            }}
          />
        </PopoverContent>
      </Popover>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Pill icon={Flag} name="Priority" value={PRIORITY_LABELS[fields.priority]} set={fields.priority !== 4} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuRadioGroup value={String(fields.priority)} onValueChange={(value) => onPick({ priority: Number(value) as TaskPriority })}>
            {PRIORITY_OPTIONS.map((option) => (
              <DropdownMenuRadioItem key={option.value} value={String(option.value)} className="min-h-11 md:min-h-8">
                {PRIORITY_LABELS[option.value]}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>

      {projects.length > 0 ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Pill icon={Folder} name="Project" value={project?.name ?? "No project"} set={Boolean(project)} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-72">
            <DropdownMenuRadioGroup value={project?.id ?? "none"} onValueChange={(value) => onPick({ projectId: value === "none" ? null : value })}>
              {[{ id: "none", name: "No project" }, ...projects].map((item) => (
                <DropdownMenuRadioItem key={item.id} value={item.id} className="min-h-11 md:min-h-8">
                  {item.name}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}

      {labels.length > 0 ? (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Pill icon={Tag} name="Labels" value={chosenLabels.map((item) => item.name).join(", ")} set={chosenLabels.length > 0} />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="max-h-72">
            {labels.map((item) => (
              <DropdownMenuCheckboxItem
                key={item.id}
                className="min-h-11 md:min-h-8"
                checked={fields.labelIds.includes(item.id)}
                // Stays open, so several labels can be ticked in one go.
                onSelect={(event) => event.preventDefault()}
                onCheckedChange={(checked) =>
                  onPick({ labelIds: checked ? [...fields.labelIds, item.id] : fields.labelIds.filter((id) => id !== item.id) })
                }
              >
                {item.name}
              </DropdownMenuCheckboxItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      ) : null}

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Pill icon={Repeat} name="Repeat" value={repeatText} set={fields.recurrence !== "none"} />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start">
          <DropdownMenuRadioGroup value={fields.recurrence} onValueChange={(value) => onPick({ recurrence: value as Recurrence })}>
            {RECURRENCE_OPTIONS.map((option) => (
              <DropdownMenuRadioItem key={option.value} value={option.value} className="min-h-11 md:min-h-8">
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
