/**
 * "Build with AI": describe an agent, shape it card by card, test it beside the cards, and save it
 * as your own or (administrators) as a shared agent. The cards are a view of the instructions text.
 */
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Loader2, MessageSquare, Save, Sparkles, Undo2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SHARED_PROFILE_ID, SHARED_PROFILE_NAME, type AiProfileView } from "@/features/ai/types";
import { VoiceInput, VoiceTextarea } from "@/features/voice";
import { chatHeightRef } from "@/hooks/usePhoneViewport";
import { cn } from "@/lib/utils";
import { saveAgentAction } from "../../actions/agent-actions";
import { draftDeckAction, rewriteCardAction, saveDeckAction, type DeckKind } from "../../actions/deck-actions";
import { savePersonalAgent } from "../../actions/personal-actions";
import { useUnsavedGuard } from "../../hooks/use-unsaved-guard";
import type { SkillConfig } from "../../lib/agent-store";
import { KEEP_CURRENT_MODEL } from "../../lib/model-choice";
import { cardBody, compileDeck, DECK_CARDS, parseDeck, setCard, type CardId, type DeckSection } from "../../lib/persona-deck";
import { EMPTY_PERSONAL_DRAFT, parseStarterText, PERSONAL_LIMITS, personalFieldErrors, type PersonalDraft } from "../../lib/personal-model";
import { TestPanel } from "../editor/test-panel";
import { DeckCard } from "./deck-card";

const EXAMPLES = [
  "A patient maths tutor for teenagers",
  "A blunt editor who cuts my writing down",
  "An interviewer who helps me practise for job interviews",
];

export interface DeckModels {
  profiles: AiProfileView[];
  defaultId: string | null;
  sharedConfigured: boolean;
}

/** A saved agent opened in the builder. */
export type DeckSource =
  | { kind: "personal"; id: string; draft: PersonalDraft }
  | { kind: "shared"; id: string; name: string; description: string; instructions: string; starters: string[]; model: string; skills: SkillConfig[] };

interface DeckBuilderProps {
  isAdmin: boolean;
  models: DeckModels;
  source?: DeckSource;
  /** The sentence to start a new build with, from `?idea=`. */
  initialIdea?: string;
}

interface Content {
  name: string;
  description: string;
  avatar: string;
  sections: DeckSection[];
  starters: string;
}

function initialContent(source: DeckSource | undefined): Content {
  if (source?.kind === "personal") {
    const { name, description, avatar, systemPrompt, starters } = source.draft;
    return { name, description, avatar, sections: parseDeck(systemPrompt), starters: starters.join("\n") };
  }
  return {
    name: source?.name ?? "",
    description: source?.description ?? "",
    avatar: EMPTY_PERSONAL_DRAFT.avatar,
    sections: parseDeck(source?.instructions ?? ""),
    starters: source?.starters.join("\n") ?? "",
  };
}

const unreachable = () => ({ ok: false as const, error: "Could not reach the server. Try again." });

export function DeckBuilder({ isAdmin, models, source, initialIdea = "" }: DeckBuilderProps) {
  const router = useRouter();
  const [content, setContent] = useState(() => initialContent(source));
  const [saved, setSaved] = useState(() => JSON.stringify(initialContent(source)));
  const [history, setHistory] = useState<Content[]>([]);
  const [kind, setKind] = useState<DeckKind>(source?.kind ?? "personal");
  const [profileId, setProfileId] = useState(
    () => models.defaultId ?? models.profiles[0]?.id ?? (models.sharedConfigured ? SHARED_PROFILE_ID : ""),
  );
  const [idea, setIdea] = useState(initialIdea);
  const [questions, setQuestions] = useState<string[]>([]);
  const [answers, setAnswers] = useState<string[]>([]);
  const [locked, setLocked] = useState<CardId[]>([]);
  /** "deck" or a card id while the AI is working. Only one request runs at a time. */
  const [busy, setBusy] = useState<CardId | "deck" | null>(null);
  const [aiError, setAiError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [tab, setTab] = useState<"cards" | "test">("cards");
  const [saving, startSaving] = useTransition();

  const instructions = compileDeck(content.sections);
  const dirty = JSON.stringify(content) !== saved;
  useUnsavedGuard(dirty && !saving);

  const hasCards = content.sections.length > 0;
  const extras = content.sections.map((section, index) => ({ section, index })).filter(({ section }) => section.id === null);
  const sharedModel = source?.kind === "shared" ? KEEP_CURRENT_MODEL : profileId;

  function patch(changes: Partial<Content>) {
    setContent((previous) => ({ ...previous, ...changes }));
    setSaveError("");
  }

  function remember() {
    setHistory((previous) => [...previous.slice(-19), content]);
  }

  function undo() {
    const previous = history.at(-1);
    if (!previous) return;
    setContent(previous);
    setHistory(history.slice(0, -1));
  }

  async function build() {
    if (busy || !idea.trim()) return;
    setBusy("deck");
    setAiError("");
    const kept = content.sections.filter((section) => section.id === null || locked.includes(section.id));
    const result = await draftDeckAction({
      kind,
      idea,
      answers: questions.map((question, index) => (answers[index]?.trim() ? `${question} ${answers[index].trim()}` : "")).filter(Boolean).join("\n"),
      keep: compileDeck(kept),
    }).catch(unreachable);
    setBusy(null);
    if (!result.ok) {
      setAiError(result.error);
      return;
    }
    const { deck } = result;
    remember();
    // Functional update: what was typed while the AI worked stays in locked and extra cards.
    setContent((previous) => ({
      name: previous.name.trim() || deck.name,
      description: previous.description.trim() || deck.description,
      avatar: previous.avatar === EMPTY_PERSONAL_DRAFT.avatar ? deck.avatar : previous.avatar,
      sections: DECK_CARDS.reduce(
        (sections, card) => (locked.includes(card.id) ? sections : setCard(sections, card.id, deck.cards[card.id])),
        previous.sections,
      ),
      starters: previous.starters.trim() || deck.starters.join("\n"),
    }));
    setQuestions(deck.questions);
    setAnswers([]);
  }

  async function rewrite(card: CardId, request: string) {
    if (busy) return;
    setBusy(card);
    setAiError("");
    const result = await rewriteCardAction({ kind, card, request, current: cardBody(content.sections, card), instructions }).catch(unreachable);
    setBusy(null);
    if (!result.ok) {
      setAiError(result.error);
      return;
    }
    remember();
    setContent((previous) => ({ ...previous, sections: setCard(previous.sections, card, result.text) }));
  }

  function personalDraft(): PersonalDraft {
    return {
      ...(source?.kind === "personal" ? source.draft : EMPTY_PERSONAL_DRAFT),
      name: content.name,
      description: content.description,
      avatar: content.avatar,
      systemPrompt: instructions,
      starters: parseStarterText(content.starters),
    };
  }

  function problem(): string {
    if (!content.name.trim()) return "Give your agent a name.";
    if (!instructions) return "Fill in at least one card.";
    if (kind === "personal") return Object.values(personalFieldErrors(personalDraft()))[0] ?? "";
    return !source && !profileId ? "Choose a model." : "";
  }

  function send(): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
    if (kind === "personal") return savePersonalAgent(source?.id ?? null, personalDraft());
    const starters = parseStarterText(content.starters);
    if (source) return saveDeckAction(source.id, { name: content.name, description: content.description, instructions, starters });
    const formData = new FormData();
    formData.set("name", content.name);
    formData.set("description", content.description);
    formData.set("instructions", instructions);
    formData.set("starters", starters.join("\n"));
    formData.set("profileId", profileId);
    return saveAgentAction(formData);
  }

  function save() {
    const missing = problem();
    if (missing) {
      setTab("cards");
      setSaveError(missing);
      return;
    }
    setSaveError("");
    startSaving(async () => {
      const result = await send().catch(unreachable);
      if (!result.ok) {
        setSaveError(result.error);
        return;
      }
      setSaved(JSON.stringify(content));
      toast.success(source ? "Agent saved" : "Agent created", {
        action: { label: "Open in Chat", onClick: () => router.push(`/chat/agents?agent=${result.id}`) },
      });
      if (source) router.refresh();
      else router.replace(`/agent-builder/setup/build?${kind === "personal" ? "mine" : "agent"}=${result.id}`);
    });
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-semibold tracking-tight md:text-2xl">{source ? content.name || "Agent" : "Build with AI"}</h1>
          <p className="text-sm text-muted-foreground">Describe your agent, shape the cards, and test it before saving.</p>
        </div>
        {source && (
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" className="h-11 md:h-8">
              <Link href={source.kind === "personal" ? `/agent-builder/setup?edit=${source.id}` : `/agent-builder/setup/${source.id}`}>All settings</Link>
            </Button>
            <Button asChild variant="outline" className="h-11 md:h-8">
              <Link href={`/chat/agents?agent=${source.id}`}>
                <MessageSquare aria-hidden="true" /> Open in Chat
              </Link>
            </Button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 gap-1 rounded-lg border p-1 lg:hidden" role="group" aria-label="View">
        {(["cards", "test"] as const).map((value) => (
          <Button key={value} type="button" variant={tab === value ? "secondary" : "ghost"} className="h-11 md:h-9" aria-pressed={tab === value} onClick={() => setTab(value)}>
            {value === "cards" ? "Cards" : "Test"}
          </Button>
        ))}
      </div>

      <div className="grid items-start gap-6 max-md:grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(20rem,26rem)]">
        <div className={cn("min-w-0 space-y-4", tab === "test" && "hidden lg:block")}>
          <div className="space-y-2 rounded-xl border bg-card p-4">
            <Label htmlFor="deck-idea">What should your agent be?</Label>
            <VoiceTextarea
              id="deck-idea"
              rows={2}
              maxLength={2000}
              value={idea}
              onChange={(event) => setIdea(event.target.value)}
              placeholder="e.g. A patient maths tutor for teenagers who never just gives the answer"
              className="min-h-16 text-base md:text-sm"
            />
            {!hasCards && !idea && (
              <div className="flex flex-wrap gap-2">
                {EXAMPLES.map((example) => (
                  <Button key={example} type="button" variant="outline" size="sm" className="h-auto min-h-11 whitespace-normal text-left font-normal md:min-h-7" onClick={() => setIdea(example)}>
                    {example}
                  </Button>
                ))}
              </div>
            )}

            {questions.length > 0 && (
              <fieldset className="space-y-2 rounded-md border p-3">
                <legend className="px-1 text-sm font-medium">Optional: answer to make it better</legend>
                {questions.map((question, index) => (
                  <label key={question} className="block space-y-1 text-sm">
                    <span>{question}</span>
                    <VoiceInput
                      value={answers[index] ?? ""}
                      maxLength={300}
                      onChange={(event) => {
                        const next = [...answers];
                        next[index] = event.target.value;
                        setAnswers(next);
                      }}
                      className="h-11 text-base md:h-8 md:text-sm"
                    />
                  </label>
                ))}
              </fieldset>
            )}

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-muted-foreground">
                Cards are AI-generated: check them. Your description, answers, and cards go to the AI model set in Settings &gt; AI.
                {hasCards && " Rebuilding replaces unlocked cards."}
              </p>
              <div className="flex shrink-0 gap-2">
                {history.length > 0 && (
                  <Button type="button" variant="ghost" className="h-11 md:h-9" onClick={undo} disabled={Boolean(busy)}>
                    <Undo2 aria-hidden="true" /> Undo
                  </Button>
                )}
                <Button type="button" className="h-11 flex-1 md:h-9" variant={hasCards ? "outline" : "default"} onClick={build} disabled={Boolean(busy) || !idea.trim()}>
                  {busy === "deck" ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Sparkles aria-hidden="true" />}
                  {busy === "deck" ? "Writing cards…" : hasCards ? "Rebuild cards" : "Build cards"}
                </Button>
              </div>
            </div>
            <span role="status" className="sr-only">{busy ? "Writing" : ""}</span>
            {aiError && <p role="alert" className="text-sm text-destructive">{aiError}</p>}
          </div>

          <div className="grid gap-3 rounded-xl border bg-card p-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="deck-name">Name</Label>
              <VoiceInput id="deck-name" value={content.name} maxLength={PERSONAL_LIMITS.nameChars} onChange={(event) => patch({ name: event.target.value })} className="h-11 text-base md:h-9 md:text-sm" />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="deck-description">Short description</Label>
              <VoiceInput id="deck-description" value={content.description} maxLength={PERSONAL_LIMITS.descriptionChars} onChange={(event) => patch({ description: event.target.value })} className="h-11 text-base md:h-9 md:text-sm" />
            </div>
            {kind === "personal" && (
              <div className="space-y-1.5">
                <Label htmlFor="deck-avatar">Avatar</Label>
                <VoiceInput id="deck-avatar" value={content.avatar} onChange={(event) => patch({ avatar: event.target.value })} className="h-11 text-base md:h-9 md:text-sm" />
              </div>
            )}
            {isAdmin && !source && (
              <div className="space-y-1.5">
                <Label htmlFor="deck-kind">Who can use it</Label>
                <Select value={kind} onValueChange={(value) => setKind(value as DeckKind)}>
                  <SelectTrigger id="deck-kind" className="w-full data-[size=default]:h-11 md:data-[size=default]:h-9">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="personal">Only me</SelectItem>
                    <SelectItem value="shared">Everyone using this app</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
            {kind === "shared" && !source && (
              <div className="space-y-1.5">
                <Label htmlFor="deck-model">Model</Label>
                <Select value={profileId} onValueChange={setProfileId}>
                  <SelectTrigger id="deck-model" className="w-full min-w-0 data-[size=default]:h-11 md:data-[size=default]:h-9">
                    <SelectValue placeholder="Choose a model" />
                  </SelectTrigger>
                  <SelectContent>
                    {models.profiles.map((profile) => (
                      <SelectItem key={profile.id} value={profile.id}>{profile.name} · {profile.modelName}</SelectItem>
                    ))}
                    {models.sharedConfigured && <SelectItem value={SHARED_PROFILE_ID}>{SHARED_PROFILE_NAME}</SelectItem>}
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>

          <ul className="grid gap-3 xl:grid-cols-2">
            {extras.map(({ section, index }) => (
              <DeckExtra key={index} index={index} section={section} onChange={(body) => patch({ sections: content.sections.map((item, at) => (at === index ? { ...item, body } : item)) })} />
            ))}
            {DECK_CARDS.map((card) => (
              <DeckCard
                key={card.id}
                id={card.id}
                title={card.title}
                hint={card.hint}
                placeholder={card.placeholder}
                value={cardBody(content.sections, card.id)}
                onChange={(body) => patch({ sections: setCard(content.sections, card.id, body) })}
                ai={{
                  locked: locked.includes(card.id),
                  busy: busy === card.id || (busy === "deck" && !locked.includes(card.id)),
                  disabled: Boolean(busy),
                  onLock: () => setLocked(locked.includes(card.id) ? locked.filter((id) => id !== card.id) : [...locked, card.id]),
                  onRewrite: (request) => void rewrite(card.id, request),
                }}
              />
            ))}
            <li className="space-y-1.5 rounded-xl border bg-card p-3">
              <label htmlFor="deck-starters" className="block text-sm font-semibold">Starter questions</label>
              <p className="text-xs text-muted-foreground">Shown on an empty chat. One per line, up to four.</p>
              <VoiceTextarea id="deck-starters" value={content.starters} onChange={(event) => patch({ starters: event.target.value })} className="max-h-48 min-h-24 text-base md:text-sm" />
            </li>
          </ul>

          <div className="sticky bottom-0 z-20 space-y-2 rounded-xl border bg-card p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] shadow-sm">
            {saveError && <p role="alert" className="text-sm text-destructive">{saveError}</p>}
            <div className="flex items-center justify-between gap-3">
              <span role="status" className="text-xs text-muted-foreground">
                {saving ? "Saving…" : dirty ? "Unsaved changes" : source ? "All changes saved" : "Not saved yet"}
              </span>
              <Button type="button" className="h-11 max-md:flex-1 md:h-9" onClick={save} disabled={saving || Boolean(busy) || (Boolean(source) && !dirty)}>
                {saving ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Save aria-hidden="true" />}
                {source ? "Save changes" : "Create agent"}
              </Button>
            </div>
          </div>
        </div>

        <div
          ref={chatHeightRef}
          className={cn(
            "h-[55svh] min-h-80 max-md:h-[calc(var(--chat-height,70svh)-1rem-env(safe-area-inset-bottom))] lg:sticky lg:top-[calc(var(--navbar-height)+1rem)] lg:block lg:h-[calc(100svh-var(--navbar-height)-10rem)] lg:min-h-96",
            tab === "cards" && "hidden",
          )}
        >
          <TestPanel
            draft={{
              kind: kind === "personal" ? "personal" : undefined,
              model: source?.kind === "personal" ? source.draft.model : undefined,
              agentId: source?.kind === "shared" ? source.id : undefined,
              name: content.name,
              instructions,
              profileId: kind === "personal" ? "" : sharedModel,
              skills: source?.kind === "shared" ? source.skills : [],
            }}
            starters={parseStarterText(content.starters)}
            skipped={[]}
          />
        </div>
      </div>
    </div>
  );
}

function DeckExtra({ index, section, onChange }: { index: number; section: DeckSection; onChange: (body: string) => void }) {
  return (
    <DeckCard
      id={`extra-${index}`}
      title={section.heading ?? "Introduction"}
      hint="From your instructions. AI leaves it as it is."
      value={section.body}
      onChange={onChange}
    />
  );
}
