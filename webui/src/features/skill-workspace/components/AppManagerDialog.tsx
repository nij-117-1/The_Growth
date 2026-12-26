"use client";

/** Chat with the app manager. Suggestions are added only when the user presses Add. */
import { useState, useTransition } from "react";
import { Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { SafetyNote } from "@/features/gym/feel/components/SafetyNote";
import { cn } from "@/lib/utils";
import type { CatalogEntry } from "../lib/catalog";
import { askAppManager, type ManagerMessage } from "../manager";
import { AreaLabel } from "./AreaLabel";

interface Turn extends ManagerMessage {
  picks?: { key: string; why: string }[];
  /** Which AI profile and model wrote this reply. Set on assistant turns only. */
  by?: string;
}

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  subjectId: string;
  skillName: string;
  byKey: Map<string, CatalogEntry>;
  /** Names of the boxes and apps on this board, shown so the person sees what the manager knows. */
  onBoard: string[];
  added: string[];
  onToggle: (key: string, on: boolean) => void;
}

export function AppManagerDialog({ open, onOpenChange, subjectId, skillName, byKey, onBoard, added, onToggle }: Props) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [urgent, setUrgent] = useState(false);
  const [pending, startTransition] = useTransition();

  function send(text: string) {
    const content = text.trim();
    if (!content || pending) return;
    const next: Turn[] = [...turns, { role: "user", content }];
    setTurns(next);
    setDraft("");
    setError(null);
    setUrgent(false);
    startTransition(async () => {
      // The model also sees which apps it named before, so "the second one" makes sense.
      const history = next.slice(-12).map(({ role, content, picks }) => ({
        role,
        content: [content, picks?.length ? `Suggested: ${picks.map((pick) => byKey.get(pick.key)?.title).join(", ")}` : ""].join("\n").trim().slice(0, 1000),
      }));
      const result = await askAppManager(subjectId, history).catch(() => ({ ok: false as const, error: "Could not reach the app manager. Try again." }));
      if (!result.ok || result.urgent) {
        if (result.ok) setUrgent(true);
        else setError(result.error);
        // Keep the person's words so they can send them again.
        setTurns(turns);
        setDraft(content);
        return;
      }
      const by = result.profile ? `AI suggestion from ${result.profile}${result.model ? ` (${result.model})` : ""}` : undefined;
      setTurns([...next, { role: "assistant", content: result.reply || "Here is what I suggest.", picks: result.picks, by }]);
    });
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex h-[85dvh] flex-col gap-3 sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>App manager for {skillName}</DialogTitle>
          <DialogDescription>AI suggestions. Your messages and this skill&apos;s profile are sent to your AI model.</DialogDescription>
        </DialogHeader>
        <div role="group" aria-label="On this board" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
          <span>On this board:</span>
          {onBoard.length === 0 ? <span>nothing yet</span> : onBoard.map((name) => (
            <span key={name} className="rounded-full border border-border px-2 py-0.5 text-foreground">{name}</span>
          ))}
        </div>
        <div className="min-h-0 flex-1 space-y-3 overflow-y-auto p-0.5" aria-live="polite">
          {turns.length === 0 && (
            <div className="space-y-2 text-sm">
              <p>Tell me what you want to get better at, and I will suggest apps and agents.</p>
              <Button variant="outline" className="h-11 sm:h-9" disabled={pending} onClick={() => send(`Suggest what I need for ${skillName}.`)}>
                Suggest for this skill
              </Button>
            </div>
          )}
          {turns.map((turn, index) => (
            <div key={index} className={cn("space-y-2", turn.role === "user" && "flex justify-end")}>
              <p className={cn("max-w-[85%] whitespace-pre-wrap rounded-xl px-3 py-2 text-sm", turn.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted")}>{turn.content}</p>
              {turn.by && <p className="text-xs text-muted-foreground">{turn.by}</p>}
              {turn.picks && turn.picks.length > 0 && (
                <ul className="space-y-2">
                  {turn.picks.map((pick) => {
                    const entry = byKey.get(pick.key);
                    if (!entry) return null;
                    const on = added.includes(pick.key);
                    return (
                      <li key={pick.key} className="flex items-center gap-3 rounded-xl border border-border p-3">
                        <entry.icon className="size-5 shrink-0 text-muted-foreground" aria-hidden="true" />
                        <div className="min-w-0 flex-1">
                          <p className="flex flex-wrap items-center gap-2 text-sm font-medium">{entry.title} <AreaLabel label={entry.label} /></p>
                          <p className="text-xs text-muted-foreground">{pick.why}</p>
                        </div>
                        <Button variant={on ? "secondary" : "outline"} className="h-11 shrink-0 sm:h-9" aria-pressed={on} aria-label={`${on ? "Remove" : "Add"} ${entry.title}`} onClick={() => onToggle(pick.key, !on)}>
                          {on ? <Check className="size-4" aria-hidden="true" /> : <Plus className="size-4" aria-hidden="true" />}
                          {on ? "Added" : "Add"}
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          ))}
          {pending && <p role="status" className="text-sm text-muted-foreground">Looking through apps and agents…</p>}
          {urgent && <SafetyNote />}
        </div>
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            send(draft);
          }}
        >
          <Textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                event.preventDefault();
                send(draft);
              }
            }}
            maxLength={1000}
            rows={2}
            aria-label="Message to the app manager"
            placeholder="For example: I freeze when I have to speak"
          />
          <Button type="submit" className="h-11" disabled={pending || !draft.trim()}>Send</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
