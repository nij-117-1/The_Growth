/** Summarise, reorganise, export, study elsewhere, and delete. */
"use client";

import Link from "next/link";
import { useState } from "react";
import { Copy, Download, Focus, Import, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { KIND_LABEL, NODE_KINDS, type NodeKind } from "../../types";
import { allNodes, canReceive, chainTo, pruneSuggestions, countNodes } from "../../lib/node-ops";
import { branchToMarkdown } from "../../lib/outline";
import { ImportDialog } from "../ImportDialog";
import { Synthesis } from "../Synthesis";
import { copyText, downloadText } from "../export";
import type { NodeController } from "./controller";

const SELECT =
  "h-11 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 md:h-8 max-md:text-base";

export function ActionsTab({ c }: { c: NodeController }) {
  const { node, root, ui } = c;
  const [importing, setImporting] = useState(false);
  const isRoot = node.id === root.id;
  const parentId = c.chain.at(-2)?.id;
  const prunable = countNodes(node) - countNodes(pruneSuggestions(node, node.id));
  const query = encodeURIComponent(node.title);

  const others = isRoot
    ? []
    : allNodes(root)
        .filter((other) => canReceive(root, node.id, other.id))
        .map((other) => ({ id: other.id, label: (chainTo(root, other.id) ?? []).map((n) => n.title).join(" › ") }));

  const branchText = () => branchToMarkdown(node.title, node);

  return (
    <div className="space-y-5">
      {!isRoot && (
        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Type and group</h3>
          <Label htmlFor="point-kind" className="text-xs">
            Type (sets the colour)
          </Label>
          <select id="point-kind" value={node.kind} disabled={c.locked} onChange={(event) => c.setKind(event.target.value as NodeKind)} className={SELECT}>
            {NODE_KINDS.map((kind) => (
              <option key={kind} value={kind}>
                {KIND_LABEL[kind]}
              </option>
            ))}
          </select>
          {c.groups.length > 0 && (
            <>
              <Label htmlFor="point-group" className="text-xs">
                Group
              </Label>
              <select id="point-group" value={node.groupId ?? ""} disabled={c.locked} onChange={(event) => c.setGroup(event.target.value || undefined)} className={SELECT}>
                <option value="">No group</option>
                {c.groups.map((group) => (
                  <option key={group.id} value={group.id}>
                    {group.title}
                  </option>
                ))}
              </select>
            </>
          )}
        </section>
      )}

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Make sense of it</h3>
        <Button type="button" variant="outline" className="h-11 sm:h-11 w-full justify-start gap-2 md:h-9" disabled={ui.busy !== null || c.locked} onClick={() => void c.synthesise()}>
          <Sparkles className="size-4" aria-hidden /> {node.synthesis ? "Summarise again" : "Summarise this branch"}
        </Button>
        <Synthesis node={node} busy={ui.busy === "synthesise"} notice={ui.notice.synthesise} />
        <Button type="button" variant="outline" className="h-11 sm:h-11 w-full justify-start gap-2 md:h-9" onClick={c.focusHere} disabled={isRoot}>
          <Focus className="size-4" aria-hidden /> Show only this branch
        </Button>
      </section>

      {!isRoot && (
        <section className="space-y-2">
          <h3 className="text-sm font-semibold">Reorganise</h3>
          <Picker id="move-to" label="Move under" action="Move" disabled={c.locked} options={others.filter((o) => o.id !== parentId)} onPick={c.move} />
          <Picker id="merge-into" label="Merge into" action="Merge" disabled={c.locked} options={others} onPick={c.merge} />
          <p className="text-xs text-muted-foreground">Merging joins the notes and branches into the other point. You can undo either for a few seconds.</p>
        </section>
      )}

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Bring in and take out</h3>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" className="h-11 sm:h-11 gap-2 md:h-8" disabled={c.locked || c.room === 0} onClick={() => setImporting(true)}>
            <Import className="size-4" aria-hidden /> Import here
          </Button>
          <Button type="button" variant="outline" className="h-11 sm:h-11 gap-2 md:h-8" onClick={() => void copyText(branchText(), "Branch copied as Markdown.")}>
            <Copy className="size-4" aria-hidden /> Copy branch
          </Button>
          <Button type="button" variant="outline" className="h-11 sm:h-11 gap-2 md:h-8" onClick={() => downloadText(node.title, branchText())}>
            <Download className="size-4" aria-hidden /> Download
          </Button>
        </div>
      </section>

      <section className="space-y-2">
        <h3 className="text-sm font-semibold">Study “{node.title}” elsewhere</h3>
        <ul className="flex flex-wrap gap-x-4 text-sm">
          {[
            { href: `/learning/explainer?topic=${query}`, label: "Explainer" },
            { href: `/learning/how-to-be-1-percent?field=${query}`, label: "Be 1% in it" },
            { href: `/learning/topic-of-the-day?add=${query}`, label: "Daily topics" },
            { href: `/learning/memory-quiz?topic=${query}`, label: "Quiz" },
          ].map((link) => (
            <li key={link.href}>
              <Link href={link.href} className="inline-flex min-h-11 items-center text-primary underline underline-offset-4 md:min-h-7 max-md:min-h-11">
                {link.label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-2 border-t border-border pt-4">
        {prunable > 0 && (
          <Button type="button" variant="outline" className="h-11 sm:h-11 w-full justify-start gap-2 md:h-9" disabled={c.locked} onClick={c.prune}>
            <Trash2 className="size-4" aria-hidden /> Prune {prunable} untouched AI {prunable === 1 ? "suggestion" : "suggestions"}
          </Button>
        )}
        {!isRoot && (
          <Button type="button" variant="ghost" className="h-11 sm:h-11 w-full justify-start gap-2 text-destructive hover:text-destructive md:h-9" disabled={c.locked} onClick={c.remove}>
            <Trash2 className="size-4" aria-hidden /> Delete this branch
          </Button>
        )}
      </section>

      <ImportDialog
        open={importing}
        onOpenChange={setImporting}
        title={`Import under “${node.title}”`}
        onPick={async (ref) => {
          const problem = await c.importUnder(ref);
          if (!problem) toast.success("Imported as a new branch.");
          return problem;
        }}
      />
    </div>
  );
}

function Picker({
  id,
  label,
  action,
  options,
  disabled,
  onPick,
}: {
  id: string;
  label: string;
  action: string;
  options: { id: string; label: string }[];
  disabled: boolean;
  onPick: (id: string) => void;
}) {
  const [value, setValue] = useState("");
  const valid = options.some((option) => option.id === value);
  return (
    <form
      className="space-y-1"
      onSubmit={(event) => {
        event.preventDefault();
        if (valid) onPick(value);
        setValue("");
      }}
    >
      <Label htmlFor={id} className="text-xs">
        {label}
      </Label>
      <div className="flex gap-2">
        <select
          id={id}
          value={valid ? value : ""}
          onChange={(event) => setValue(event.target.value)}
          disabled={disabled || options.length === 0}
          className="h-11 sm:h-11 min-w-0 flex-1 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 md:h-8 max-md:h-11 max-md:text-base"
        >
          <option value="">{options.length ? "Choose a point…" : "No other place"}</option>
          {options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
        <Button type="submit" variant="outline" className="h-11 sm:h-11 md:h-8 max-md:h-11" disabled={disabled || !valid}>
          {action}
        </Button>
      </div>
    </form>
  );
}
