"use client";

/**
 * The coach tab: switch the coach on or off, chat with it, and apply or ignore what it proposes.
 * The subskills and their levels are listed beside the chat.
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Check, GraduationCap, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { MarkdownContent } from "@/components/ui/markdown-content";
import { Textarea } from "@/components/ui/textarea";
import type { SubskillLevel } from "@/features/user-data/lib/skill-index";
import { cn } from "@/lib/utils";
import { answerCoachProposal, clearCoachChat, sendToCoach, setCoachOn } from "../lib/coach-actions";
import { COACH_TEXT_MAX, describeChange, type CoachData, type CoachProposal } from "../lib/coach-rules";
import { LevelSelect } from "./LevelSelect";
import { CARD, LINK } from "./skill-ui";

interface Props {
  skillId: string;
  coach: CoachData;
  subskills: { id: string; name: string; level: SubskillLevel | null }[];
}

type Action = () => Promise<{ ok: boolean; error?: string }>;

export function SkillCoach({ skillId, coach, subskills }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState<string | null>(null);
  const log = useRef<HTMLDivElement>(null);

  useEffect(() => {
    log.current?.scrollTo({ top: log.current.scrollHeight });
  }, [coach.messages.length, sending]);

  function run(action: Action, done?: () => void, failed?: () => void) {
    startTransition(async () => {
      const result = await action().catch(() => ({ ok: false, error: "Something went wrong. Please try again." }));
      if (!result.ok) {
        toast.error(result.error);
        failed?.();
      } else done?.();
      router.refresh();
    });
  }

  function send(text: string) {
    const message = text.trim();
    if (!message || pending) return;
    setSending(message);
    setDraft("");
    run(
      async () => {
        const result = await sendToCoach(skillId, message).finally(() => setSending(null));
        return result;
      },
      undefined,
      // The message was not saved, so it goes back into the box.
      () => setDraft(message),
    );
  }

  if (!coach.on) {
    return (
      <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-border p-8 text-center">
        <GraduationCap className="size-8 text-muted-foreground" aria-hidden="true" />
        <p className="text-lg font-semibold">The coach is off</p>
        <p className="max-w-prose text-sm text-muted-foreground">
          Turn it on to plan your subskills and find your level in each one. It uses your own AI model and sends it this skill&apos;s name, goal,
          subskills and results. It changes nothing until you press Apply.
        </p>
        <Button className="h-11 lg:h-9" disabled={pending} onClick={() => run(() => setCoachOn(skillId, true))}>
          {pending ? "Turning on…" : "Turn on coach"}
        </Button>
        {coach.messages.length > 0 && <p className="text-xs text-muted-foreground">Your earlier chat is kept.</p>}
      </div>
    );
  }

  const starters =
    subskills.length === 0
      ? ["Suggest subskills for this skill", "Ask me questions to plan my subskills"]
      : ["Check my level", "What should I practise next?", "Which subskills am I missing?"];

  const proposal = (messageId: string, item: CoachProposal) => (
    <li key={item.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-background p-2.5">
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-medium">{describeChange(item)}</p>
        {item.reason && <p className="break-words text-xs text-muted-foreground">{item.reason}</p>}
      </div>
      {item.status === "pending" ? (
        <div className="flex gap-1">
          <Button size="sm" className="min-h-11 lg:min-h-9" disabled={pending} onClick={() => run(() => answerCoachProposal(skillId, messageId, item.id, true))}>
            Apply
          </Button>
          <Button size="sm" variant="ghost" className="min-h-11 lg:min-h-9" disabled={pending} onClick={() => run(() => answerCoachProposal(skillId, messageId, item.id, false))}>
            Ignore
          </Button>
        </div>
      ) : (
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          {item.status === "applied" && <Check className="size-3.5" aria-hidden="true" />}
          {item.status === "applied" ? "Applied" : "Ignored"}
        </p>
      )}
    </li>
  );

  return (
    <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <section aria-label="Coach chat" className={`${CARD} flex min-w-0 flex-col gap-3`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-semibold">
            <GraduationCap className="size-5 text-primary" aria-hidden="true" /> Coach
          </h2>
          <div className="flex gap-1">
            {coach.messages.length > 0 && (
              <Button
                variant="ghost"
                className="h-11 gap-2 text-muted-foreground lg:h-9"
                disabled={pending}
                onClick={() => window.confirm("Delete this coach chat? Applied changes stay.") && run(() => clearCoachChat(skillId))}
              >
                <Trash2 className="size-4" aria-hidden="true" /> Clear chat
              </Button>
            )}
            <Button variant="outline" className="h-11 lg:h-9" disabled={pending} onClick={() => run(() => setCoachOn(skillId, false))}>
              Turn off
            </Button>
          </div>
        </div>

        <div ref={log} role="log" aria-label="Messages" className="max-h-[55vh] min-h-48 space-y-3 overflow-y-auto pr-1">
          {coach.messages.length === 0 && !sending && (
            <p className="text-sm text-muted-foreground">Ask the coach anything about this skill, or start with one of the buttons below.</p>
          )}
          {coach.messages.map((message) => (
            <div key={message.id} className={cn("space-y-2", message.role === "user" && "flex justify-end")}>
              {message.role === "user" ? (
                <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl bg-primary/10 px-3 py-2 text-sm">{message.text}</p>
              ) : (
                <>
                  <div className="text-sm">
                    <MarkdownContent content={message.text} />
                  </div>
                  {message.proposals.length > 0 && (
                    <ul aria-label="Suggested changes" className="space-y-2">
                      {message.proposals.map((item) => proposal(message.id, item))}
                    </ul>
                  )}
                </>
              )}
            </div>
          ))}
          {sending && (
            <>
              <div className="flex justify-end">
                <p className="max-w-[85%] whitespace-pre-wrap break-words rounded-2xl bg-primary/10 px-3 py-2 text-sm">{sending}</p>
              </div>
              <p role="status" className="animate-pulse text-sm text-muted-foreground">Coach is thinking…</p>
            </>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          {starters.map((text) => (
            <Button key={text} variant="outline" size="sm" className="min-h-11 rounded-full lg:min-h-9" disabled={pending} onClick={() => send(text)}>
              {text}
            </Button>
          ))}
        </div>
        <form className="flex items-end gap-2" onSubmit={(event) => { event.preventDefault(); send(draft); }}>
          <Textarea
            aria-label="Message the coach"
            placeholder="Message the coach. Enter sends, Shift+Enter adds a line."
            rows={2}
            maxLength={COACH_TEXT_MAX}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
              event.preventDefault();
              send(draft);
            }}
            className="min-w-0 flex-1"
          />
          <Button type="submit" className="h-11 gap-2 lg:h-9" disabled={pending || !draft.trim()}>
            <Send className="size-4" aria-hidden="true" /> Send
          </Button>
        </form>
      </section>

      <section aria-labelledby="coach-levels" className={`${CARD} space-y-2`}>
        <h2 id="coach-levels" className="text-sm font-semibold">Subskills and levels</h2>
        {subskills.length === 0 ? (
          <p className="text-sm text-muted-foreground">None yet. Ask the coach to suggest some.</p>
        ) : (
          <ul className="divide-y divide-border">
            {subskills.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-2 py-2">
                <span className="min-w-0 break-words text-sm">{item.name}</span>
                <LevelSelect skillId={skillId} subskillId={item.id} name={item.name} level={item.level} />
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs text-muted-foreground">The level sets the starting difficulty of a new practice session. It gives no XP.</p>
        <Link href={`/dashboardv2/skills/${skillId}?tab=subskills`} className={`${LINK} text-sm`}>Rename or archive subskills</Link>
      </section>
    </div>
  );
}
