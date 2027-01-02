"use client";

import { useState, type ReactNode } from "react";
import { ChevronDown, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { TwoTapDelete } from "@/features/practical/shared/TwoTapDelete";
import { LIMITS, countOf, isComplete, listCount, nextPlace, type Checklist, type Count, type Item, type Section, type Subsection } from "../lib/model";
import type { ChecklistChange } from "../lib/schema";
import { AddForm } from "./AddForm";

export type RunChange = (change: ChecklistChange, done?: () => void) => void;

const times = (n: number) => (n === 1 ? "once" : `${n} times`);
const focusRing = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
const summaryBase = `flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg [&::-webkit-details-marker]:hidden ${focusRing}`;
const chevron = "size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none";
const nested = "rounded-lg border border-border bg-background px-3 py-1";
const isDone = (c: Count) => c.total > 0 && c.done === c.total;
const sectionCount = (section: Section): Count =>
  countOf([...section.items, ...section.subsections.flatMap((s) => s.items)]);

/** Text that says how far a section or subsection has got. */
function ProgressLabel({ done, total }: Count) {
  if (total === 0) return <span className="shrink-0 text-xs text-muted-foreground">No items yet</span>;
  if (done === total) return <span className="shrink-0 text-xs font-medium text-primary">All ready</span>;
  return <span className="shrink-0 text-xs text-muted-foreground">{done} of {total}</span>;
}

/** A thin bar under a heading. Decorative: the text above already says the numbers. */
function MiniBar({ done, total }: Count) {
  const percent = total ? Math.round((done / total) * 100) : 0;
  return (
    <span aria-hidden="true" className="block h-1.5 w-full overflow-hidden rounded-full bg-muted">
      <span className="block h-full rounded-full bg-primary transition-[width] motion-reduce:transition-none" style={{ width: `${percent}%` }} />
    </span>
  );
}

/** A folded-away form. Keeps the page short until the user wants to add something. */
function Reveal({ label, open = false, children }: { label: string; open?: boolean; children: ReactNode }) {
  return (
    <details open={open} className="group rounded-xl border border-dashed border-border">
      <summary className={`${summaryBase} justify-between rounded-xl px-4 text-sm font-medium text-primary`}>
        {label}
        <ChevronDown aria-hidden="true" className={chevron} />
      </summary>
      <div className="px-4 pb-4">{children}</div>
    </details>
  );
}

/** Icon-only remove for one item. The first tap arms it and names the action; the second removes. */
function RemoveItem({ label, disabled, onRemove }: { label: string; disabled: boolean; onRemove: () => void }) {
  const [armed, setArmed] = useState(false);
  return (
    <Button
      type="button"
      variant={armed ? "destructive" : "ghost"}
      className={armed ? "h-11 shrink-0" : "size-11 shrink-0 p-0"}
      disabled={disabled}
      aria-label={armed ? `Tap again to remove ${label}` : `Remove ${label}`}
      onClick={() => (armed ? onRemove() : setArmed(true))}
      onBlur={() => setArmed(false)}
    >
      {armed ? "Remove?" : <Trash2 aria-hidden="true" />}
    </Button>
  );
}

export function ChecklistDetail({ list, pending, run, onBack, onDeleted }: {
  list: Checklist;
  pending: boolean;
  run: RunChange;
  onBack: () => void;
  onDeleted: () => void;
}) {
  const [armed, setArmed] = useState(false);
  const { done, total } = listCount(list);
  const percent = total ? Math.round((done / total) * 100) : 0;
  const next = nextPlace(list);
  const complete = isComplete(list);
  const sectionsFull = list.sections.length >= LIMITS.sections;
  const id = list.id;

  const row = (item: Item) => {
    const isNext = next?.item.id === item.id;
    return (
      <li key={item.id} className={`flex items-center gap-2 rounded-lg ${isNext ? "bg-primary/5 ring-1 ring-primary/40" : ""}`}>
        <label className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-3 px-2 text-sm">
          <input
            type="checkbox"
            className="size-5 shrink-0 accent-primary"
            disabled={pending}
            checked={item.done}
            onChange={(e) => run({ type: "toggle-item", list: id, item: item.id, done: e.target.checked })}
          />
          <span className={`min-w-0 break-words ${item.done ? "text-muted-foreground line-through" : ""}`}>{item.label}</span>
        </label>
        <RemoveItem label={item.label} disabled={pending} onRemove={() => run({ type: "remove-item", list: id, item: item.id })} />
      </li>
    );
  };

  const rows = (items: Item[]) =>
    items.length > 0 ? <ul className="space-y-1">{items.map(row)}</ul> : null;

  const addItemForm = (group: { id: string; title: string; items: Item[] }) => {
    const full = group.items.length >= LIMITS.itemsPerGroup;
    return (
      <>
        <AddForm
          label={`New item in ${group.title}`}
          placeholder="Add an item, e.g. plug adapter"
          button="Add"
          disabled={pending || full}
          onAdd={(label, cleared) => run({ type: "add-item", list: id, group: group.id, label }, cleared)}
        />
        {full && <p className="text-xs text-muted-foreground">This has {LIMITS.itemsPerGroup} items, the most it can hold.</p>}
      </>
    );
  };

  const subsection = (sub: Subsection) => {
    const c = countOf(sub.items);
    return (
      <details key={sub.id} open={!isDone(c)} className={`group ${nested}`}>
        <summary className={summaryBase}>
          <h4 className="min-w-0 flex-1 break-words text-sm font-medium">{sub.title}</h4>
          <ProgressLabel done={c.done} total={c.total} />
          <ChevronDown aria-hidden="true" className={chevron} />
        </summary>
        <div className="space-y-2 pb-3 pt-1">
          <MiniBar done={c.done} total={c.total} />
          {rows(sub.items)}
          {addItemForm(sub)}
          <div className="flex justify-end">
            <TwoTapDelete name="this subsection" disabled={pending} onDelete={() => run({ type: "remove-subsection", list: id, subsection: sub.id })} />
          </div>
        </div>
      </details>
    );
  };

  const section = (s: Section) => {
    const c = sectionCount(s);
    const subFull = s.subsections.length >= LIMITS.subsections;
    return (
      <section key={s.id} aria-label={s.title} className="min-w-0 self-start">
        <details open={!isDone(c)} className="group rounded-xl border border-border bg-card">
          <summary className={`${summaryBase} rounded-xl p-4`}>
            <h3 className="min-w-0 flex-1 break-words font-semibold">{s.title}</h3>
            <ProgressLabel done={c.done} total={c.total} />
            <ChevronDown aria-hidden="true" className={chevron} />
          </summary>
          <div className="space-y-3 px-4 pb-4">
            <MiniBar done={c.done} total={c.total} />
            {rows(s.items)}
            {addItemForm(s)}
            {s.subsections.length > 0 && <div className="space-y-2">{s.subsections.map(subsection)}</div>}
            <Reveal label="+ Add a subsection">
              <AddForm
                label={`New subsection in ${s.title}`}
                placeholder="e.g. Toiletries"
                button="Add"
                disabled={pending || subFull}
                maxLength={LIMITS.titleLength}
                onAdd={(title, cleared) => run({ type: "add-subsection", list: id, section: s.id, title }, cleared)}
              />
              {subFull && <p className="pt-1 text-xs text-muted-foreground">A section can hold {LIMITS.subsections} subsections.</p>}
            </Reveal>
            <div className="flex justify-end border-t border-border pt-3">
              <TwoTapDelete name="this section and its items" disabled={pending} onDelete={() => run({ type: "remove-section", list: id, section: s.id })} />
            </div>
          </div>
        </details>
      </section>
    );
  };

  return (
    <div className="min-w-0 space-y-5">
      <Button type="button" variant="ghost" className="h-11 md:hidden" onClick={onBack}>← All checklists</Button>

      <header className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="min-w-0 break-words text-xl font-bold">{list.title}</h2>
          {list.finished > 0 && <span className="text-xs text-muted-foreground">Finished {times(list.finished)}</span>}
        </div>
        <div className="space-y-1.5">
          <p role="status" className="text-sm text-muted-foreground">{done} of {total} ready</p>
          <div role="progressbar" aria-label={`${list.title} progress`} aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} aria-valuetext={`${done} of ${total} ready`} className="h-2 overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-[width] motion-reduce:transition-none" style={{ width: `${percent}%` }} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Button
            type="button"
            variant={armed ? "destructive" : "outline"}
            className="h-11"
            disabled={pending || done === 0}
            onBlur={() => setArmed(false)}
            onClick={() => (armed ? run({ type: "restart", list: id }, () => setArmed(false)) : setArmed(true))}
          >
            {armed ? "Tap again to untick everything" : "Start again"}
          </Button>
          <p className="text-xs text-muted-foreground">Unticks everything. Your sections and items stay.</p>
        </div>
      </header>

      {next && (
        <section aria-label="Next step" className="flex flex-wrap items-center gap-3 rounded-xl border border-primary/40 bg-primary/5 p-4">
          <div className="min-w-0 flex-1 basis-56 space-y-0.5">
            <p className="text-xs text-muted-foreground">Next up · {next.path.join(" › ")}</p>
            <p className="break-words text-sm font-medium">{next.item.label}</p>
          </div>
          <Button type="button" className="h-11" disabled={pending} onClick={() => run({ type: "toggle-item", list: id, item: next.item.id, done: true })}>Mark done</Button>
        </section>
      )}
      {complete && (
        <div className="space-y-1 rounded-xl border border-primary/40 bg-primary/5 p-4">
          <p className="font-semibold">All {total} ready.</p>
          <p className="text-sm text-muted-foreground">This is saved to your activity log. Start again to use the same checklist next time.</p>
        </div>
      )}

      {list.sections.length === 0 && (
        <p className="rounded-xl border border-dashed border-border p-4 text-sm text-muted-foreground">
          Nothing here yet. Add a section below, such as “Documents” or “Packing”, then add items to it.
        </p>
      )}
      <div className="grid items-start gap-4 md:grid-cols-2">
        {list.sections.map(section)}
      </div>

      <Reveal label="+ Add a section" open={list.sections.length === 0}>
        <AddForm
          label="New section"
          placeholder="e.g. Documents"
          button="Add"
          disabled={pending || sectionsFull}
          maxLength={LIMITS.titleLength}
          onAdd={(title, cleared) => run({ type: "add-section", list: id, title }, cleared)}
        />
        {sectionsFull && <p className="pt-1 text-xs text-muted-foreground">A checklist can hold {LIMITS.sections} sections.</p>}
      </Reveal>

      <div className="flex justify-end border-t border-border pt-4">
        <TwoTapDelete name="this checklist" disabled={pending} onDelete={() => run({ type: "remove-list", list: id }, onDeleted)} />
      </div>
    </div>
  );
}
