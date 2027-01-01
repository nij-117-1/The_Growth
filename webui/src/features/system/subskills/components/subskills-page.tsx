"use client";

/**
 * The Subskills page for one skill: stage, best stage, last result, and the actions from
 * docs/leveling/GAME_RULES.md. Every change waits for the server; the list only changes when it accepts.
 */
import Link from "next/link";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  addSubskillAction,
  mergeSubskillsAction,
  moveSubskillAction,
  removeSubskillAction,
  renameSubskillAction,
  setArchivedAction,
  setFocusAction,
  setStageByHandAction,
  suggestSubskillsAction,
} from "../actions";
import { lastAttempt, type SubSkill } from "../lib/subskill-list";
import { needsRefresher, STAGE_LABELS, STAGES, type Stage } from "../lib/stage";
import type { ActionResult } from "@/lib/action-result";
import type { SkillContext } from "../lib/store";

const BUTTON = "h-8 px-2.5 text-xs";

interface Props {
  context: SkillContext;
  /** YYYY-MM-DD on the server, for the "not tried for 30 days" notice. */
  today: string;
}

export function SubskillsPage({ context, today }: Props) {
  const [items, setItems] = useState<SubSkill[]>(context.items);
  const [newName, setNewName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [suggestions, setSuggestions] = useState<string[] | null>(null);
  const skillId = context.skill.id;

  const run = (call: () => Promise<ActionResult<SubSkill[]>>, onDone?: () => void) => {
    setError(null);
    startTransition(async () => {
      const result = await call();
      if (result.ok) {
        setItems(result.data);
        onDone?.();
      } else {
        setError(result.error);
      }
    });
  };

  /** Suggestions only: nothing is saved, so the list itself is not touched. */
  const loadSuggestions = () => {
    setError(null);
    startTransition(async () => {
      const result = await suggestSubskillsAction(skillId);
      if (result.ok) setSuggestions(result.data);
      else setError(result.error);
    });
  };

  const active = items.filter((s) => !s.archived);
  const archived = items.filter((s) => s.archived);
  const focusCount = items.filter((s) => s.focus).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          <Link href="/skills" className="underline-offset-4 hover:underline">
            Skills
          </Link>{" "}
          / {context.skill.name}
        </p>
        <p className="text-xs text-muted-foreground" aria-live="polite">
          {active.length} active · {focusCount} focus
        </p>
      </div>

      <form
        className="flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          const name = newName;
          run(() => addSubskillAction(skillId, name), () => setNewName(""));
        }}
      >
        <Input
          aria-label="New subskill"
          placeholder="Add a subskill, for example Decorators"
          value={newName}
          maxLength={120}
          onChange={(e) => setNewName(e.target.value)}
          className="max-w-sm"
        />
        <Button type="submit" disabled={pending || !newName.trim()}>
          Add
        </Button>
        <Button type="button" variant="outline" disabled={pending} onClick={loadSuggestions}>
          Suggest from my roadmap
        </Button>
      </form>

      {error && (
        <p role="alert" className="rounded-xl border border-destructive/40 p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      {suggestions && (
        <section aria-labelledby="suggestions" className="rounded-2xl border border-border bg-card p-4">
          <h2 id="suggestions" className="font-semibold">Suggested from your roadmap</h2>
          {suggestions.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">No new names. Add a roadmap for this skill, or type your own above.</p>
          ) : (
            <ul className="mt-3 flex flex-wrap gap-2">
              {suggestions.map((name) => (
                <li key={name}>
                  <Button
                    variant="outline"
                    className={BUTTON}
                    disabled={pending}
                    onClick={() => {
                      run(() => addSubskillAction(skillId, name), () => setSuggestions((list) => list?.filter((n) => n !== name) ?? null));
                    }}
                  >
                    Add “{name}”
                  </Button>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-3 text-xs text-muted-foreground">Nothing is saved until you add it.</p>
        </section>
      )}

      {active.length === 0 ? (
        <p className="text-sm text-muted-foreground">No subskills yet. Add a few, or use a roadmap suggestion.</p>
      ) : (
        <ol className="space-y-3" aria-label="Active subskills">
          {active.map((item, index) => (
            <SubskillRow
              key={item.id}
              item={item}
              index={index}
              total={active.length}
              others={active.filter((s) => s.id !== item.id)}
              today={today}
              skillId={skillId}
              pending={pending}
              editing={editing === item.id}
              draft={draft}
              onEdit={(on, name) => {
                setEditing(on ? item.id : null);
                setDraft(name);
              }}
              onDraft={setDraft}
              onAction={run}
            />
          ))}
        </ol>
      )}

      {archived.length > 0 && (
        <section aria-labelledby="archived" className="space-y-3">
          <h2 id="archived" className="font-semibold text-muted-foreground">Archived</h2>
          <ul className="space-y-2">
            {archived.map((item) => (
              <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border p-3">
                <span className="text-sm">
                  {item.name} <span className="text-muted-foreground">· best {STAGE_LABELS[item.bestStage]}</span>
                </span>
                <Button variant="outline" className={BUTTON} disabled={pending} onClick={() => run(() => setArchivedAction(skillId, item.id, false))}>
                  Restore
                </Button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

interface RowProps {
  item: SubSkill;
  index: number;
  total: number;
  others: SubSkill[];
  today: string;
  skillId: string;
  pending: boolean;
  editing: boolean;
  draft: string;
  onEdit: (on: boolean, name: string) => void;
  onDraft: (value: string) => void;
  onAction: (call: () => Promise<ActionResult<SubSkill[]>>, onDone?: () => void) => void;
}

function SubskillRow(p: RowProps) {
  const { item, skillId } = p;
  const last = lastAttempt(item);
  const [mergeInto, setMergeInto] = useState("");
  const [stage, setStage] = useState<Stage>(item.stage);
  const stale = needsRefresher(last?.day ?? null, p.today);

  return (
    <li className="space-y-3 rounded-2xl border border-border bg-card p-4" aria-label={item.name}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          {p.editing ? (
            <form
              className="flex flex-wrap gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                const name = p.draft;
                p.onAction(() => renameSubskillAction(skillId, item.id, name), () => p.onEdit(false, ""));
              }}
            >
              <Input aria-label="New name" value={p.draft} maxLength={120} onChange={(e) => p.onDraft(e.target.value)} className="max-w-xs" />
              <Button type="submit" className={BUTTON} disabled={p.pending}>Save name</Button>
              <Button type="button" variant="outline" className={BUTTON} onClick={() => p.onEdit(false, "")}>Cancel</Button>
            </form>
          ) : (
            <h3 className="font-semibold break-words">{item.name}</h3>
          )}
          <p className="mt-1 text-sm">
            <span className="font-medium">Stage: {STAGE_LABELS[item.stage]}</span>
            <span className="text-muted-foreground"> · best {STAGE_LABELS[item.bestStage]}</span>
            {item.stageSetByYou && <span className="text-muted-foreground"> · set by you, no XP</span>}
            {item.focus && <span className="text-muted-foreground"> · focus</span>}
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {last
              ? `Last: ${last.percent}% at ${STAGE_LABELS[last.stage]}${last.count ? `, ${last.count} questions` : ""}, ${last.day}${last.helped ? " (with help)" : ""}`
              : "Not tried yet"}
          </p>
          {stale && <p className="mt-1 text-xs text-amber-700 dark:text-amber-300">Not tried for 30 days or more. Try a quick check first.</p>}
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Button asChild variant="outline" className={BUTTON}>
            <Link href={`/test-yourself/mcq?skill=${encodeURIComponent(skillId)}&sub=${encodeURIComponent(item.id)}`}>Practise</Link>
          </Button>
          <Button asChild variant="outline" className={BUTTON}>
            <Link href={`/test-yourself/mcq?skill=${encodeURIComponent(skillId)}&sub=${encodeURIComponent(item.id)}&mode=test`}>Test</Link>
          </Button>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5 text-xs">
        <Button variant="ghost" className={BUTTON} disabled={p.pending || p.index === 0} onClick={() => p.onAction(() => moveSubskillAction(skillId, item.id, p.index - 1))}>
          Move up
        </Button>
        <Button variant="ghost" className={BUTTON} disabled={p.pending || p.index === p.total - 1} onClick={() => p.onAction(() => moveSubskillAction(skillId, item.id, p.index + 1))}>
          Move down
        </Button>
        <Button variant="ghost" className={BUTTON} disabled={p.pending} onClick={() => p.onEdit(true, item.name)}>
          Rename
        </Button>
        <Button
          variant="ghost"
          className={BUTTON}
          disabled={p.pending}
          aria-pressed={item.focus}
          onClick={() => p.onAction(() => setFocusAction(skillId, item.id, !item.focus))}
        >
          {item.focus ? "Remove focus" : "Focus"}
        </Button>
        <Button variant="ghost" className={BUTTON} disabled={p.pending} onClick={() => p.onAction(() => setArchivedAction(skillId, item.id, true))}>
          Archive
        </Button>
        {item.history.length === 0 && (
          <Button variant="ghost" className={`${BUTTON} text-destructive`} disabled={p.pending} onClick={() => p.onAction(() => removeSubskillAction(skillId, item.id))}>
            Delete
          </Button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-xs">
        <label className="flex items-center gap-1.5">
          <span className="text-muted-foreground">Set stage by hand</span>
          <select
            aria-label="Stage"
            value={stage}
            onChange={(e) => setStage(e.target.value as Stage)}
            className="h-8 rounded-md border border-input bg-background px-2"
          >
            {STAGES.map((s) => (
              <option key={s} value={s}>{STAGE_LABELS[s]}</option>
            ))}
          </select>
        </label>
        <Button variant="outline" className={BUTTON} disabled={p.pending || stage === item.stage} onClick={() => p.onAction(() => setStageByHandAction(skillId, item.id, stage))}>
          Set
        </Button>
        {p.others.length > 0 && (
          <label className="flex items-center gap-1.5">
            <span className="text-muted-foreground">Merge into</span>
            <select aria-label="Merge into" value={mergeInto} onChange={(e) => setMergeInto(e.target.value)} className="h-8 rounded-md border border-input bg-background px-2">
              <option value="">Choose…</option>
              {p.others.map((o) => (
                <option key={o.id} value={o.id}>{o.name}</option>
              ))}
            </select>
          </label>
        )}
        {p.others.length > 0 && (
          <Button variant="outline" className={BUTTON} disabled={p.pending || !mergeInto} onClick={() => p.onAction(() => mergeSubskillsAction(skillId, item.id, mergeInto))}>
            Merge
          </Button>
        )}
      </div>
    </li>
  );
}
