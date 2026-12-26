"use client";

/** Picks apps and agents for one skill. Each row adds or removes at once, so several can be chosen. */
import Link from "next/link";
import { useState } from "react";
import { Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import type { CatalogEntry } from "../lib/catalog";
import { MAX_WORKSPACE_ITEMS } from "../lib/items";
import { AreaLabel } from "./AreaLabel";

export type PickerTab = "apps" | "agents";

interface Props {
  tab: PickerTab | null;
  onTabChange: (tab: PickerTab | null) => void;
  skillName: string;
  apps: CatalogEntry[];
  agents: CatalogEntry[];
  agentsFailed: boolean;
  added: string[];
  onToggle: (key: string, on: boolean) => void;
}

const chip = "min-h-11 rounded-lg border px-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9";

export function AddItemsDialog({ tab, onTabChange, skillName, apps, agents, agentsFailed, added, onToggle }: Props) {
  const [query, setQuery] = useState("");
  const [area, setArea] = useState("All");

  // Added items leave the catalogue. Removing them from the board (×) puts them back.
  const source = (tab === "agents" ? agents : apps).filter((entry) => !added.includes(entry.key));
  const onBoardCount = (tab === "agents" ? agents : apps).length - source.length;
  // Learning and Practice first, because they are what a skill is built from.
  const rank = (label: string) => (label === "Learning" ? 0 : label === "Practice" ? 1 : 2);
  const areas = ["All", ...[...new Set(apps.map((app) => app.label))].sort((a, b) => rank(a) - rank(b))];
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const shown = source
    .filter((entry) => tab === "agents" || area === "All" || entry.label === area)
    .filter((entry) => words.every((word) => `${entry.title} ${entry.description} ${entry.label}`.toLowerCase().includes(word)))
    .sort((a, b) => rank(a.label) - rank(b.label));
  const full = added.length >= MAX_WORKSPACE_ITEMS;

  return (
    <Dialog open={tab !== null} onOpenChange={(open) => !open && onTabChange(null)}>
      <DialogContent className="flex h-[85dvh] flex-col gap-3 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add to {skillName}</DialogTitle>
          <DialogDescription>Pick only what helps with this skill.</DialogDescription>
        </DialogHeader>
        <div className="flex gap-2" role="group" aria-label="What to add">
          {(["apps", "agents"] as const).map((value) => (
            <button key={value} type="button" aria-pressed={tab === value} onClick={() => onTabChange(value)} className={cn(chip, "flex-1", tab === value ? "border-primary bg-primary text-primary-foreground" : "border-border")}>
              {value === "apps" ? "Apps" : "Agents"}
            </button>
          ))}
        </div>
        <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search ${tab ?? "apps"}`} aria-label={`Search ${tab ?? "apps"}`} className="h-11" />
        {tab === "apps" && (
          <div className="flex shrink-0 gap-2 overflow-x-auto p-0.5" role="group" aria-label="Filter by area">
            {areas.map((value) => (
              <button key={value} type="button" aria-pressed={area === value} onClick={() => setArea(value)} className={cn(chip, "shrink-0", area === value ? "border-primary bg-primary/10" : "border-border text-muted-foreground")}>
                {value}
              </button>
            ))}
          </div>
        )}
        {onBoardCount > 0 && (
          <p className="text-xs text-muted-foreground">
            {onBoardCount} already on this board, so not listed here. Remove one with × on the board to add it again.
          </p>
        )}
        {full && <p role="status" className="text-sm text-muted-foreground">This skill holds {MAX_WORKSPACE_ITEMS} items. Remove one to add another.</p>}
        <ul className="min-h-0 flex-1 space-y-2 overflow-y-auto p-0.5">
          {shown.map((entry) => {
            const on = added.includes(entry.key);
            return (
              <li key={entry.key} className="flex items-center gap-3 rounded-xl border border-border p-3">
                <entry.icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium">{entry.title} <AreaLabel label={entry.label} /></p>
                  <p className="line-clamp-2 text-xs text-muted-foreground">{entry.description}</p>
                </div>
                <Button type="button" variant={on ? "secondary" : "outline"} className="h-11 shrink-0 sm:h-9" aria-pressed={on} aria-label={`${on ? "Remove" : "Add"} ${entry.title}`} disabled={!on && full} onClick={() => onToggle(entry.key, !on)}>
                  {on ? <Check className="size-4" aria-hidden="true" /> : <Plus className="size-4" aria-hidden="true" />}
                  {on ? "Added" : "Add"}
                </Button>
              </li>
            );
          })}
        </ul>
        {tab === "agents" && agentsFailed && <p role="alert" className="text-sm text-destructive">Agents could not be loaded. Reload to try again.</p>}
        {shown.length === 0 && !(tab === "agents" && agentsFailed) && <p className="text-sm text-muted-foreground">Nothing matches.</p>}
        {tab === "agents" && (
          <Link href="/agent-builder/setup" className="inline-flex min-h-11 items-center text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
            Switch on built-in agents or make your own
          </Link>
        )}
      </DialogContent>
    </Dialog>
  );
}
