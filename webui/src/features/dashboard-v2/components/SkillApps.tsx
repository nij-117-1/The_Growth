"use client";

/** The apps, or the agents, picked for one skill (the Apps and Agents tabs): search, filter by category, add, remove, starter packs. */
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
import { agentKey, appKey, setItems } from "@/features/skill-workspace/lib/items";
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
  /** The active subskills, in the order the person set. */
  subskills: { id: string; name: string }[];
  items: string[];
  /** Null when agents could not be loaded. */
  agents: WorkspaceAgent[] | null;
  pages: SearchablePage[];
  /** Which of the picked items this tab shows. */
  kind: "apps" | "agents";
}

const isAgent = (entry: CatalogEntry) => entry.key.startsWith(agentKey(""));

/** The dropdown value for "the whole skill". Not a subskill id, so it cannot clash with one. */
const WHOLE = "whole";

export function SkillApps({ skill, subskills, items, agents, pages, kind }: Props) {
  const isAgents = kind === "agents";
  const [pending, startTransition] = useTransition();
  const [saved, applyOptimistic] = useOptimistic(items, (current: string[], change: { keys: string[]; on: boolean }) =>
    setItems(current, change.keys, change.on),
  );
  const [picker, setPicker] = useState<PickerTab | null>(null);
  const [filter, setFilter] = useState("All");
  const [query, setQuery] = useState("");
  // The subskill the MCQ and Written cards open for. Falls back to the whole skill if it is no longer listed.
  const [sub, setSub] = useState(WHOLE);
  const chosen = subskills.find((item) => item.id === sub) ?? null;

  const agentEntries = useMemo(() => buildAgents(agents ?? []), [agents]);
  const { apps: allApps, byKey, replaced } = useMemo(() => withReplacements(buildApps(pages), agentEntries), [pages, agentEntries]);
  const apps = useMemo(() => forSkillBoard(allApps), [allApps]);
  const keys = [...new Set(saved.filter((key) => !isRetiredKey(key)).map((key) => byKey.get(key)?.key ?? key))];
  const cards = boardOrder(keys.map((key) => byKey.get(key)).filter((entry): entry is CatalogEntry => Boolean(entry) && isAgent(entry!) === isAgents), allApps);
  const labels = [...new Set(cards.map((card) => card.label))];
  const current = labels.includes(filter) ? filter : "All";
  const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const shown = cards.filter(
    (card) => (current === "All" || card.label === current) && words.every((word) => `${card.title} ${card.description} ${card.label}`.toLowerCase().includes(word)),
  );
  const pack = suggestPack(skill);
  const packKeys = (isAgents ? pack.agents.map(agentKey) : pack.apps.map(appKey))
    .flatMap((key) => byKey.get(key) ?? [])
    .filter((entry) => isAgent(entry) === isAgents && !keys.includes(entry.key))
    .map((entry) => entry.key);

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

  // An agent card opens its chat about the chosen place. A remote agent cannot be told it.
  const href = (card: CatalogEntry) => {
    if (COUNTS_HERE[card.href]) return practiceHref(COUNTS_HERE[card.href], skill.id, chosen?.id);
    if (!isAgent(card)) return card.href;
    if (agents?.find((agent) => agentKey(agent.id) === card.key)?.source === "Remote") return card.href;
    return `${card.href}&skill=${encodeURIComponent(skill.id)}${chosen ? `&sub=${encodeURIComponent(chosen.id)}` : ""}`;
  };

  return (
    <section aria-label={`${isAgents ? "Agents" : "Apps"} for this skill`} className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        {subskills.length > 0 && (
          <div className="flex items-center gap-2">
            <span id="practice-for" className="text-sm text-muted-foreground">{isAgents ? "Chat about" : "Practise for"}</span>
            <Select value={chosen ? chosen.id : WHOLE} onValueChange={setSub}>
              <SelectTrigger aria-labelledby="practice-for" className="h-11 w-56 lg:h-9">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={WHOLE}>Whole skill: {skill.name}</SelectItem>
                {subskills.map((item) => (
                  <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}
        <Input type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder={`Search your ${kind}`} aria-label={`Search your ${kind}`} className="h-11 min-w-48 flex-1 lg:h-9" />
        {!isAgents && <Select value={current} onValueChange={setFilter}>
          <SelectTrigger aria-label="Show category" className="h-11 w-48 lg:h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {["All", ...labels].map((label) => (
              <SelectItem key={label} value={label}>{label}</SelectItem>
            ))}
          </SelectContent>
        </Select>}
        {packKeys.length > 0 && (
          <Button variant="outline" className="h-11 gap-2 lg:h-9" disabled={pending} title={pack.description} onClick={() => change(packKeys, true)}>
            <Package className="size-4" aria-hidden="true" /> Add {pack.name} pack ({packKeys.length})
          </Button>
        )}
        <Button className="h-11 gap-2 lg:h-9" onClick={() => setPicker(kind)}>
          <Plus className="size-4" aria-hidden="true" /> Add {kind}
        </Button>
      </div>

      {shown.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
          {cards.length === 0 ? `No ${kind} for ${skill.name} yet. Add the ones you use for it.` : "Nothing matches. Choose All or clear the search."}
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
                {COUNTS_HERE[card.href] && (
                  <span className="mt-auto text-xs font-medium text-primary">{chosen ? `Counts toward ${chosen.name}` : "Counts toward this skill"}</span>
                )}
              </Link>
              <Button variant="ghost" size="icon" className="absolute right-1.5 top-1.5 size-11 text-muted-foreground" aria-label={`Remove ${card.title} from ${skill.name}`} onClick={() => remove(card)}>
                <X className="size-4" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">
        {isAgents
          ? "A card opens a chat about the skill or subskill above. Chats add no XP."
          : "Only apps marked \u201cCounts toward this skill\u201d add to its level for now. Others move to this layout one at a time."}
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
