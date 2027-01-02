"use client";

/** The built-in card switches and follow-up buttons, the same in every agent form. */
import type { ReactNode } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import type { FollowUp } from "../prebuilt/types";
import { EDIT_LIMITS } from "../lib/agent-edits";
import { CARD_INFO, CARD_TOOLS, type CardToolName } from "../lib/cards";
import { CARD_ICONS } from "./chat/cards/card-icons";

export function BuiltInCards({ names = Object.keys(CARD_TOOLS) as CardToolName[], selected, onChange, footer }: {
  names?: CardToolName[];
  selected: readonly string[];
  onChange: (name: CardToolName, on: boolean) => void;
  /** Extra content under a card, outside its switch. */
  footer?: (name: CardToolName) => ReactNode;
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {names.map((name) => {
        const Icon = CARD_ICONS[name];
        const on = selected.includes(name);
        return (
          <div key={name} className={cn("rounded-xl border p-3", on && "border-primary/50 bg-primary/5")}>
            <label className="flex min-h-11 cursor-pointer items-start gap-2.5">
              <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{CARD_INFO[name].label}</span>
                <span className="block text-xs text-muted-foreground">{CARD_INFO[name].shows}</span>
              </span>
              <Switch checked={on} onCheckedChange={(next) => onChange(name, next)} />
            </label>
            {footer?.(name)}
          </div>
        );
      })}
    </div>
  );
}

const BLANK: FollowUp = { label: "", message: "" };

export function FollowUpsField({ on, rows, onChange }: { on: boolean; rows: FollowUp[]; onChange: (on: boolean, rows: FollowUp[]) => void }) {
  const edit = (index: number, change: Partial<FollowUp>) => onChange(on, rows.map((row, at) => (at === index ? { ...row, ...change } : row)));
  return (
    <div className="space-y-2">
      <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 hover:bg-accent/40">
        <span className="min-w-0 flex-1">
          <span className="block text-sm font-medium">Follow-up buttons</span>
          <span className="block text-xs text-muted-foreground">One-tap requests under the latest reply.</span>
        </span>
        <Switch checked={on} onCheckedChange={(next) => onChange(next, next && !rows.length ? [BLANK] : rows)} />
      </label>
      {on && (
        <>
          {rows.map((row, index) => (
            // Rows have no id, and the inputs are controlled, so the position is a safe key.
            <div key={index} className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
              <Input aria-label={`Button ${index + 1} label`} placeholder="Button label" className="sm:w-40" maxLength={EDIT_LIMITS.followUpLabel} value={row.label} onChange={(event) => edit(index, { label: event.target.value })} />
              <Input aria-label={`Button ${index + 1} message`} placeholder="What it sends" className="min-w-0 flex-1" maxLength={EDIT_LIMITS.starter} value={row.message} onChange={(event) => edit(index, { message: event.target.value })} />
              <Button type="button" variant="ghost" size="icon" className="size-11 shrink-0 md:size-8" aria-label={`Remove button ${index + 1}`} onClick={() => onChange(on, rows.filter((_, at) => at !== index))}>
                <X aria-hidden="true" />
              </Button>
            </div>
          ))}
          <Button type="button" variant="outline" className="h-11 md:h-8" disabled={rows.length >= EDIT_LIMITS.followUps} onClick={() => onChange(on, [...rows, BLANK])}>
            Add a button
          </Button>
        </>
      )}
    </div>
  );
}
