"use client";

/** The apps and agents picked for one skill: search, filter by category, add, remove, starter packs. */
import Link from "next/link";
import { useMemo, useOptimistic, useState, useTransition } from "react";
import { Package, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { MasterSubjectKind } from "@/features/master-subject/types";
import type { SearchablePage } from "@/features/navigation/lib/nav-index";
import { AddItemsDialog, type PickerTab } from "@/features/skill-workspace/components/AddItemsDialog";
import { AreaLabel } from "@/features/skill-workspace/components/AreaLabel";
import { boardOrder, buildAgents, buildApps, forSkillBoard, isRetiredKey, withReplacements, type CatalogEntry, type WorkspaceAgent } from "@/features/skill-workspace/lib/catalog";
import { appKey, setItems } from "@/features/skill-workspace/lib/items";
import { suggestPack } from "@/features/skill-workspace/lib/starter-packs";
import { setSkillApps } from "../lib/skill-page-actions";
import { practiceHref } from "./skill-ui";

/** These two save their work under the skill, so their cards open a session for it. */
const COUNTS_HERE: Record<string, "mcq" | "theoretical"> = {
  "/test-yourself/mcq": "mcq",
  "/test-yourself/theoretical": "theoretical",
};

interface Props {
  skill: { id: string; name: string; kind: MasterSubjectKind };
  items: string[];
  /** Null when agents could not be loaded. */
  agents: WorkspaceAgent[] | null;
  pages: SearchablePage[];
}

export function SkillApps({ skill, items, agents, pages }: Props) {
  const [pending, startTransition] = useTransition();
  const [saved, applyOptimistic] = useOptimistic(items, (current: string[], change: { keys: string[]; on: boolean }) =>
    setItems(current, change.keys, change.on),
  );
  const [picker, setPicker] = useState<PickerTab | null>(null);
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");

  const agentEntries = useMemo(() => buildAgents(agents ?? []), [agents]);
  const { apps: allApps, byKey, replaced } = useMemo(() => withReplacements(buildApps(pages), agentEntries), [pages, agentEntries]);
  const apps = useMemo(() => forSkillBoard(allApps), [allApps]);
  const keys = [...new Set(saved.filter((key) => !isRetiredKey(key)).map((key) => byKey.get(key)?.key ?? key))];
  const cards = boardOrder(keys.map((key) => byKey.get(key)).filter((entry): entry is CatalogEntry => Boolean(entry)), allApps);
  const labels = [...new Set(cards.map((card) => card.label))];
  const current = labels.includes(filter) ? filter : "All";
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const shown = cards.filter(
    (card) => (current === "All" || card.label === current) && words.every((word) => `${card.title} ${card.description} ${card.label}`.toLowerCase().includes(word)),
  );
  const pack = suggestPack(skill);
  const packKeys = pack.apps.flatMap((href) => byKey.get(appKey(href))?.key ?? []).filter((key) => !keys.includes(key));

  function change(list: string[], on: boolean) {
    // Removing an agent also removes the saved app keys it stands for.
    const changed = on ? list : list.flatMap((key) => [key, ...(replaced.get(key) ?? []).filter((old) => saved.includes(old))]);
    if (changed.length === 0) return;
    startTransition(async () => {
      applyOptimistic({ keys: changed, on });
      const result = await setSkillApps(skill.id, changed, on).catch(() => ({ ok: false as const, error: "Could not save. Please try again." }));
      if (!result.ok) toast.error(result.error);
    });
  }

  function remove(entry: CatalogEntry) {
    change([entry.key], false);
    toast(`Removed ${entry.title}`, { action: { label: "Undo", onClick: () => change([entry.key], true) } });
  }

  const href = (card: CatalogEntry) => (COUNTS_HERE[card.href] ? practiceHref(COUNTS_HERE[card.href], skill.id) : card.href);

  return (
    <section aria-label="Apps for this skill" className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search your apps" aria-label="Search your apps" className="h-11 min-w-48 flex-1 lg:h-9" />
        <Select value={current} onValueChange={setFilter}>
          <SelectTrigger aria-label="Show category" className="h-11 w-48 lg:h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {["All", ...labels].map((label) => (
              <SelectItem key={label} value={label}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        {packKeys.length > 0 && (
          <Button variant="outline" className="h-11 gap-2 lg:h-9" disabled={pending} title={pack.description} onClick={() => change(packKeys, true)}>
            <Package className="size-4" aria-hidden="true" /> Add {pack.name} pack ({packKeys.length})
          </Button>
        )}
        <Button className="h-11 gap-2 lg:h-9" onClick={() => setPicker("apps")}>
          <Plus className="size-4" aria-hidden="true" /> Add apps
        </Button>
      </div>

      {shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          {cards.length === 0 ? `No apps for ${skill.name} yet. Add the ones you use for it.` : "Nothing matches. Choose All or clear the search."}
        </p>
      ) : (
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {shown.map((card) => (
            <li key={card.key} className="relative">
              <Link href={href(card)} prefetch={false} className="flex h-full flex-col gap-2 rounded-2xl border border-border bg-card p-4 outline-none hover:border-primary/50 focus-visible:ring-2 focus-visible:ring-ring">
                <span className="flex items-center gap-2 pr-10">
                  <card.icon className="size-5 text-primary" aria-hidden="true" />
                  <AreaLabel label={card.label} />
                </span>
                <span className="font-medium">{card.title}</span>
                <span className="line-clamp-2 text-sm text-muted-foreground">{card.description}</span>
                {COUNTS_HERE[card.href] && <span className="mt-auto text-xs font-medium text-primary">Counts toward this skill</span>}
              </Link>
              <Button variant="ghost" size="icon" className="absolute right-1.5 top-1.5 size-11 text-muted-foreground" aria-label={`Remove ${card.title} from ${skill.name}`} onClick={() => remove(card)}>
                <X className="size-4" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">
        Only apps marked &ldquo;Counts toward this skill&rdquo; add to its level for now. Others move to this layout one at a time.
      </p>
      {agents === null && <p role="alert" className="text-sm text-destructive">Your agents could not be loaded. They are still saved. Reload to try again.</p>}

      <AddItemsDialog
        tab={picker}
        onTabChange={setPicker}
        skillName={skill.name}
        apps={apps}
        agents={agentEntries}
        agentsFailed={agents === null}
        added={keys}
        onToggle={(key, on) => change([key], on)}
        onAddAll={(list) => change(list, true)}
        onRemoveAll={(list) => change(list, false)}
      />
    </section>
  );
}
