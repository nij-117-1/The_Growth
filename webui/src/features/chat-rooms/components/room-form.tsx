"use client";

/**
 * Set up a chat room, or change one: the topic, who joins (with search), each agent's
 * job, how turns are taken, and then you. The same form is used to start a room and
 * to edit it. On desktop the Start button sits in a summary card beside the form.
 */
// Adopted design (design-lab, 2026-12-30). Differs on purpose: the agents are picked before the personal fields, the profile and goal are collapsed, and a sticky "Your room" card with the Start button sits beside the form on desktop instead of a bar at the bottom.
import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Search, Users, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createChatRoom, updateChatRoom } from "../actions/room-actions";
import type { RoomAgentOption } from "../lib/room-agents";
import { LIMITS, roomDraftProblem, TURN_MODES, type Room, type RoomDraft, type TurnMode } from "../lib/room-model";
import { STARTER_PERSONAS } from "../lib/starter-personas";

interface Props {
  options: RoomAgentOption[];
  /** The room being edited. Absent when starting a new one. */
  room?: Room;
  /** Your name and avatar from earlier rooms, or your username. */
  defaultUserName: string;
}

interface Picked {
  id: string;
  task: string;
}

const KIND_LABEL: Record<RoomAgentOption["kind"], string> = { starter: "Starter", persona: "Persona", agent: "Agent" };
type KindFilter = "all" | RoomAgentOption["kind"];
const KIND_FILTERS: { value: KindFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "persona", label: "Personas" },
  { value: "starter", label: "Starters" },
  { value: "agent", label: "Agents" },
];
const MODE_HELP: Record<TurnMode, string> = {
  router: "A small model reads the talk and picks who speaks next, or hands you the floor when you are needed.",
  random: "Each agent speaks in a random order, never twice in a row. No model is used to pick.",
};
const STARTER_TEAM = STARTER_PERSONAS.filter((p) => p.id !== "room-starter-teacher").map((p) => p.id);

export function RoomForm({ options, room, defaultUserName }: Props) {
  const router = useRouter();
  const [title, setTitle] = useState(room?.title ?? "");
  const [topic, setTopic] = useState(room?.topic ?? "");
  const [mode, setMode] = useState<TurnMode>(room?.mode ?? "router");
  const [turnLimit, setTurnLimit] = useState(room?.turnLimit ?? LIMITS.turnLimit.default);
  const [userName, setUserName] = useState(room?.user.name ?? defaultUserName);
  const [userAvatar, setUserAvatar] = useState(room?.user.avatar ?? "🙂");
  const [userProfile, setUserProfile] = useState(room?.user.profile ?? "");
  const [userTask, setUserTask] = useState(room?.user.task ?? "");
  const [picked, setPicked] = useState<Picked[]>(() => (room?.participants ?? []).map((p) => ({ id: p.id, task: p.task })));
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const byId = useMemo(() => new Map(options.map((o) => [o.id, o])), [options]);
  const counts = useMemo(() => {
    const byKind = { all: options.length, persona: 0, agent: 0, starter: 0 };
    for (const o of options) byKind[o.kind] += 1;
    return byKind;
  }, [options]);
  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return options.filter(
      (o) => (kindFilter === "all" || o.kind === kindFilter) && (!q || o.name.toLowerCase().includes(q) || o.about.toLowerCase().includes(q)),
    );
  }, [options, search, kindFilter]);
  const full = picked.length >= LIMITS.participants;
  const isPicked = (id: string) => picked.some((p) => p.id === id);

  const toggle = (id: string) => {
    setPicked((current) => (current.some((p) => p.id === id) ? current.filter((p) => p.id !== id) : [...current, { id, task: "" }]));
  };
  const setTask = (id: string, task: string) => setPicked((current) => current.map((p) => (p.id === id ? { ...p, task } : p)));

  const draft: RoomDraft = {
    title,
    topic,
    mode,
    turnLimit,
    user: { name: userName, avatar: userAvatar, profile: userProfile, task: userTask },
    participants: picked,
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    const problem = roomDraftProblem(draft);
    setError(problem ?? "");
    if (problem || saving) return;
    setSaving(true);
    let targetId: string;
    if (room) {
      const result = await updateChatRoom(room.id, draft);
      if (!result.ok) {
        setSaving(false);
        setError(result.error);
        return;
      }
      targetId = room.id;
    } else {
      const result = await createChatRoom(draft);
      if (!result.ok) {
        setSaving(false);
        setError(result.error);
        return;
      }
      targetId = result.id;
    }
    router.push(`/communicate/chat-rooms/${targetId}`);
    router.refresh();
  };

  const selectedCount = picked.length;

  return (
    <form id="room-form" onSubmit={submit} className="mx-auto grid w-full max-w-5xl gap-6 pb-28 lg:grid-cols-[minmax(0,1fr)_18rem] lg:pb-0" noValidate>
      <div className="min-w-0 space-y-6">
        <p className="rounded-md border bg-muted/40 p-3 text-sm text-muted-foreground">
          Everything said in the room, including your profile and the topic, is sent to each agent&apos;s model provider as the talk goes on. Agents have no tools here.
        </p>

        <section className="space-y-4" aria-labelledby="room-about">
          <h2 id="room-about" className="text-base font-semibold">About the room</h2>
          <div className="space-y-2">
            <Label htmlFor="room-title">Room name</Label>
            <Input id="room-title" className="h-11 md:h-9" value={title} maxLength={LIMITS.titleChars} placeholder="Launch plan review" onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="room-topic">Topic (optional)</Label>
            <Textarea id="room-topic" rows={2} maxLength={LIMITS.topicChars} value={topic} placeholder="Should we launch in March, or wait for the audit?" onChange={(e) => setTopic(e.target.value)} />
          </div>
        </section>

        <section className="space-y-3" aria-labelledby="room-who">
          <div className="flex flex-wrap items-end justify-between gap-2">
            <div>
              <h2 id="room-who" className="text-base font-semibold">Who joins</h2>
              <p className="text-sm text-muted-foreground">Pick up to {LIMITS.participants}. {selectedCount} chosen.</p>
            </div>
            <Button type="button" variant="outline" onClick={() => setPicked(STARTER_TEAM.map((id) => ({ id, task: "" })))}>
              <Users aria-hidden="true" /> Use the starter team
            </Button>
          </div>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              type="search"
              aria-label="Search agents"
              className="h-11 pl-9 md:h-9"
              placeholder="Search by name or what they do"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div role="group" aria-label="Show" className="flex flex-wrap gap-1 rounded-md border p-1">
              {KIND_FILTERS.map((option) => (
                <Button
                  key={option.value}
                  type="button"
                  size="sm"
                  variant={kindFilter === option.value ? "secondary" : "ghost"}
                  aria-pressed={kindFilter === option.value}
                  className="h-11 md:h-7"
                  onClick={() => setKindFilter(option.value)}
                >
                  {option.label} <span className="text-muted-foreground">{counts[option.value]}</span>
                </Button>
              ))}
            </div>
            <Link href="/agent-builder/setup?view=personas" className="inline-flex min-h-11 items-center text-sm underline-offset-4 hover:underline">
              Manage personas
            </Link>
          </div>

          {options.length === 0 ? (
            <p className="rounded-md border p-4 text-sm text-muted-foreground">
              No agents can join rooms yet. Tick &quot;Can join chat rooms&quot; on an agent, or create a persona of your own.
            </p>
          ) : visible.length === 0 ? (
            <p className="rounded-md border p-4 text-sm text-muted-foreground">
              {search ? `No agent matches "${search}".` : "No agents in this group yet."}
            </p>
          ) : (
            <ul className="grid gap-2 sm:grid-cols-2" aria-label="Agents you can add">
              {visible.map((option) => {
                const checked = isPicked(option.id);
                const disabled = !checked && full;
                return (
                  <li key={option.id}>
                    <label className={`flex min-h-11 items-start gap-3 rounded-md border p-3 text-sm ${disabled ? "opacity-60" : ""}`}>
                      <input type="checkbox" className="mt-1 size-5 shrink-0 accent-primary sm:size-4" checked={checked} disabled={disabled} onChange={() => toggle(option.id)} />
                      <span className="min-w-0">
                        <span className="flex items-center gap-2 font-medium">
                          <span aria-hidden="true">{option.avatar}</span>
                          <span className="truncate">{option.name}</span>
                          <span className="rounded bg-muted px-1.5 py-0.5 text-xs font-normal text-muted-foreground">{KIND_LABEL[option.kind]}</span>
                        </span>
                        {option.about && <span className="line-clamp-2 block text-muted-foreground">{option.about}</span>}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}

          {picked.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-medium">Their job in this room (optional)</h3>
              {picked.map((row) => {
                const option = byId.get(row.id);
                if (!option) return null;
                return (
                  <div key={row.id} className="grid gap-2 rounded-md border p-3 sm:grid-cols-[1fr_auto] sm:items-center">
                    <div className="min-w-0">
                      <p className="truncate font-medium">
                        <span aria-hidden="true">{option.avatar} </span>
                        {option.name}
                      </p>
                      <Input
                        aria-label={`Job for ${option.name}`}
                        className="mt-2 h-11 md:h-9"
                        maxLength={LIMITS.taskChars}
                        placeholder="For example: challenge the budget"
                        value={row.task}
                        onChange={(e) => setTask(row.id, e.target.value)}
                      />
                    </div>
                    <Button type="button" variant="ghost" className="justify-self-start sm:justify-self-end" onClick={() => toggle(row.id)} aria-label={`Remove ${option.name}`}>
                      <X aria-hidden="true" /> Remove
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="space-y-4" aria-labelledby="room-turns">
          <h2 id="room-turns" className="text-base font-semibold">How turns are taken</h2>
          <fieldset className="space-y-2">
            <legend className="sr-only">Who speaks next</legend>
            {TURN_MODES.map((option) => (
              <label key={option} className="flex min-h-11 items-start gap-3 rounded-md border p-3 text-sm">
                <input type="radio" name="room-mode" className="mt-1 size-5 shrink-0 accent-primary sm:size-4" checked={mode === option} onChange={() => setMode(option)} />
                <span className="min-w-0">
                  <span className="block font-medium">{option === "router" ? "Router (a model decides)" : "Random"}</span>
                  <span className="block text-muted-foreground">{MODE_HELP[option]}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <div className="space-y-2">
            <Label htmlFor="room-turn-limit">Replies per round</Label>
            <select
              id="room-turn-limit"
              className="h-11 w-full rounded-md border bg-background px-3 text-base md:h-9 md:w-48 md:text-sm"
              value={turnLimit}
              onChange={(e) => setTurnLimit(Number(e.target.value))}
            >
              {Array.from({ length: LIMITS.turnLimit.max - LIMITS.turnLimit.min + 1 }, (_, i) => LIMITS.turnLimit.min + i).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
            <p className="text-xs text-muted-foreground">How many agents reply each time a round runs. You can always run another round, or raise your hand.</p>
          </div>
        </section>

        <section className="space-y-4" aria-labelledby="room-you">
          <h2 id="room-you" className="text-base font-semibold">You in this room</h2>
          <div className="grid gap-4 sm:grid-cols-[1fr_6rem]">
            <div className="space-y-2">
              <Label htmlFor="room-user-name">Your name here</Label>
              <Input id="room-user-name" className="h-11 md:h-9" maxLength={LIMITS.nameChars} value={userName} onChange={(e) => setUserName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="room-user-avatar">Avatar</Label>
              <Input id="room-user-avatar" className="h-11 md:h-9" maxLength={LIMITS.avatarChars} value={userAvatar} onChange={(e) => setUserAvatar(e.target.value)} />
            </div>
          </div>
          <details className="group rounded-md border p-3" open={Boolean(room?.user.profile || room?.user.task)}>
            <summary className="flex min-h-11 cursor-pointer items-center justify-between gap-2 text-sm font-medium">
              Add a profile or a goal (optional)
              <ChevronDown className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180 motion-reduce:transition-none" aria-hidden="true" />
            </summary>
            <div className="space-y-4 pt-3">
              <div className="space-y-2">
                <Label htmlFor="room-user-profile">Your profile (optional)</Label>
                <Textarea id="room-user-profile" rows={2} maxLength={LIMITS.profileChars} value={userProfile} placeholder="A founder with a small team, who ships fast and dislikes jargon." onChange={(e) => setUserProfile(e.target.value)} />
                <p className="text-xs text-muted-foreground">The agents read this to understand who they are talking to.</p>
              </div>
              <div className="space-y-2">
                <Label htmlFor="room-user-task">What you want from this room (optional)</Label>
                <Input id="room-user-task" className="h-11 md:h-9" maxLength={LIMITS.taskChars} value={userTask} placeholder="Find the weak points before I commit." onChange={(e) => setUserTask(e.target.value)} />
              </div>
            </div>
          </details>
        </section>

        {saving && <p role="status" className="sr-only">Saving the room.</p>}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      </div>

      <aside className="fixed inset-x-0 bottom-0 z-20 flex items-center justify-between gap-3 border-t bg-background p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:sticky lg:top-6 lg:flex-col lg:items-stretch lg:self-start lg:rounded-xl lg:border lg:bg-card lg:p-4 lg:shadow-sm" aria-label="Room summary and actions">
        <div className="hidden space-y-2 text-sm lg:block">
          <p className="font-medium">Your room</p>
          {picked.length === 0 ? (
            <p className="text-muted-foreground">No agents yet. Pick at least one.</p>
          ) : (
            <ul className="space-y-1">
              {picked.map((row) => {
                const option = byId.get(row.id);
                return option ? (
                  <li key={row.id} className="truncate">
                    <span aria-hidden="true">{option.avatar} </span>
                    {option.name}
                  </li>
                ) : null;
              })}
            </ul>
          )}
          <p className="text-xs text-muted-foreground">
            {selectedCount} of {LIMITS.participants} agents · {mode === "router" ? "Router picks the speaker" : "Random order"} · {turnLimit} {turnLimit === 1 ? "reply" : "replies"} per round
          </p>
        </div>
        <Button asChild variant="ghost" className="lg:order-last lg:w-full">
          <Link href={room ? `/communicate/chat-rooms/${room.id}` : "/communicate/chat-rooms"}>Cancel</Link>
        </Button>
        <Button type="submit" className="flex-1 md:flex-none lg:w-full" disabled={saving}>
          {saving ? "Saving..." : room ? "Save room" : "Start room"}
        </Button>
      </aside>
    </form>
  );
}
