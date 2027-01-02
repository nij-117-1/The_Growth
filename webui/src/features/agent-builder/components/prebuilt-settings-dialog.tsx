"use client";

/** One prebuilt agent's model, system prompt and other changes, shown when it is switched on and from its card. */
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SHARED_PROFILE_ID, SHARED_PROFILE_NAME } from "@/features/ai/types";
import { VoiceTextarea } from "@/features/voice";
import { CardsSection, ChatFormSection, changedSections, ChatSection, counts, editState, GeneralSection, MemorySection, toEdits, ToolsSection } from "./prebuilt-edit-fields";
import { loadPrebuiltSettingsAction, savePrebuiltSettingsAction, type LoadedPrebuiltSettings } from "../actions/prebuilt-actions";

/** Select items cannot have an empty value. */
const CHAT_MODEL = "chat-page";

interface Props {
  id: string;
  name: string;
  /** Saving also switches the agent on. */
  turnOn: boolean;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function PrebuiltSettingsDialog({ open, onOpenChange, ...props }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      {/* The content unmounts when closed, so the form loads fresh each time. */}
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 overflow-hidden p-0 sm:max-w-4xl">
        <Body {...props} close={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

type BodyProps = Pick<Props, "id" | "name" | "turnOn"> & { close: () => void };

function Body(props: BodyProps) {
  const [loaded, setLoaded] = useState<LoadedPrebuiltSettings | { ok: false; error: string } | null>(null);

  useEffect(() => {
    let current = true;
    loadPrebuiltSettingsAction(props.id)
      .catch(() => ({ ok: false as const, error: "Could not load the settings. Try again." }))
      .then((result) => current && setLoaded(result));
    return () => {
      current = false;
    };
  }, [props.id]);

  if (loaded?.ok) return <Form {...props} loaded={loaded} />;
  return (
    <div className="space-y-4 p-4">
      <DialogHeader>
        <DialogTitle>{props.name}</DialogTitle>
        <DialogDescription role={loaded ? "alert" : "status"}>{loaded ? loaded.error : "Loading the settings…"}</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button variant="outline" className="h-11 md:h-8" onClick={props.close}>Close</Button>
      </DialogFooter>
    </div>
  );
}

const SECTION = "mx-auto w-full max-w-2xl space-y-4 p-4 data-[state=inactive]:hidden";

function SectionHead({ title, children }: { title: string; children: string }) {
  return (
    <div>
      <h3 className="text-base font-semibold">{title}</h3>
      <p className="text-xs text-muted-foreground">{children}</p>
    </div>
  );
}

function Form({ id, name, turnOn, close, loaded }: BodyProps & { loaded: LoadedPrebuiltSettings }) {
  const known = loaded.profiles.some((profile) => profile.id === loaded.profileId) || (loaded.sharedConfigured && loaded.profileId === SHARED_PROFILE_ID);
  const [profileId, setProfileId] = useState(known ? loaded.profileId : CHAT_MODEL);
  const [instructions, setInstructions] = useState(loaded.instructions);
  const [fields, setFields] = useState(() => loaded.agent && editState(loaded.agent));
  const [memory, setMemory] = useState(loaded.memory);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const edited = instructions.trim() !== loaded.defaultInstructions.trim();

  const memoryChanged = JSON.stringify(memory) !== JSON.stringify(loaded.memory);

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await savePrebuiltSettingsAction(id, { profileId: profileId === CHAT_MODEL ? "" : profileId, instructions, edits: loaded.agent && fields ? toEdits(fields, loaded.agent) : undefined, cards: fields ? fields.custom : undefined, memory: memoryChanged ? memory : undefined }, turnOn).catch(() => ({
        ok: false as const,
        error: "Could not save your settings. Try again.",
      }));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      toast.success(turnOn ? `${name} is on.` : "Settings saved.");
      close();
    });
  }

  const section = loaded.agent && fields ? { agent: loaded.agent, state: fields, onChange: setFields } : null;
  const changed = { ...(section ? changedSections(section) : { general: false, tools: false, cards: false, form: false, chat: false }), prompt: edited };
  const on = section ? counts(section) : { tools: 0, cards: 0 };
  const title = fields?.name.trim() || name;
  const tabs = section
    ? [
        { id: "general", label: "General", summary: "Name and model", changed: changed.general },
        { id: "prompt", label: "Instructions", summary: edited ? "Your version" : "The app's", changed: changed.prompt },
        { id: "tools", label: "Tools", summary: `${on.tools} on`, changed: changed.tools },
        { id: "cards", label: "Cards", summary: `${on.cards} on`, changed: changed.cards },
        {
          id: "memory",
          label: "Memory",
          summary: !memory.memory ? "Off" : memory.everywhere ? "All skills" : "Per skill",
          // The dot means an unsaved change here: these switches are also set from the chat.
          changed: memoryChanged,
        },
        { id: "form", label: "Chat form", summary: section.state.form.length ? `${section.state.form.length} ${section.state.form.length === 1 ? "field" : "fields"}` : "None", changed: changed.form },
        {
          id: "chat",
          label: "Chat",
          summary: [section.state.canvas && "Canvas", section.state.diagram && "Diagrams", section.state.keyConcepts && "Concepts", section.state.followUpsOn && "Follow-ups"].filter(Boolean).join(", ") || "Replies only",
          changed: changed.chat,
        },
      ]
    : [];
  const changes = Object.values(changed).filter(Boolean).length;

  function resetAll() {
    setInstructions(loaded.defaultInstructions);
    if (loaded.agent) setFields(editState({ ...loaded.agent, edits: {} }));
  }

  const model = (
      <div className="space-y-2">
        <Label htmlFor="prebuilt-model">Model</Label>
        <Select value={profileId} onValueChange={setProfileId}>
          <SelectTrigger id="prebuilt-model" className="w-full min-w-0 data-[size=default]:h-11 md:data-[size=default]:h-9">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value={CHAT_MODEL}>Same as the Chat page</SelectItem>
            {loaded.profiles.map((profile) => (
              <SelectItem key={profile.id} value={profile.id}>{profile.name} · {profile.modelName}</SelectItem>
            ))}
            {loaded.sharedConfigured && <SelectItem value={SHARED_PROFILE_ID}>{SHARED_PROFILE_NAME}</SelectItem>}
          </SelectContent>
        </Select>
        <p className="text-xs text-muted-foreground">
          Add models in <Link href="/settings/ai" className="underline underline-offset-4">AI Settings</Link>.
          {loaded.canEditPrompt ? " Its tools need a model that supports tool calling." : ""}
        </p>
      </div>
  );

  return (
    // Enter in a text field must not save and close a form with several sections.
    <form onSubmit={submit} onKeyDown={(event) => event.key === "Enter" && event.target instanceof HTMLInputElement && event.preventDefault()} className="flex min-h-0 flex-1 flex-col">
      <DialogHeader className="border-b p-4 pr-12">
        <DialogTitle>{turnOn ? `Turn on ${title}` : title}</DialogTitle>
        <DialogDescription>{fields?.description || "Your settings for this agent."} Changes apply only to you.</DialogDescription>
      </DialogHeader>

      {section ? (
        <Tabs defaultValue="general" orientation="vertical" className="h-[62dvh] min-h-0 gap-0 max-md:!flex-col">
          <TabsList className="!h-auto !w-full shrink-0 items-stretch justify-start gap-1 overflow-auto rounded-none border-b p-2 max-md:!flex-row md:!w-52 md:border-b-0 md:border-r">
            {tabs.map((tab) => (
              <TabsTrigger key={tab.id} value={tab.id} className="!h-auto min-h-11 !flex-none flex-col !items-start gap-0 px-3 py-2 text-left after:hidden">
                <span className="flex items-center gap-1.5">
                  {tab.label}
                  {tab.changed && <span className="size-1.5 rounded-full bg-primary" aria-label="changed" />}
                </span>
                <span className="max-w-44 truncate text-xs font-normal text-muted-foreground">{tab.summary}</span>
              </TabsTrigger>
            ))}
          </TabsList>
          {/* Every section stays mounted, so nothing typed is lost when you switch. */}
          <div className="min-h-0 min-w-0 flex-1 overflow-y-auto">
            <TabsContent forceMount value="general" className={SECTION}>
              <SectionHead title="General">How the agent appears, and which of your models answers.</SectionHead>
              <GeneralSection {...section} />
              {model}
            </TabsContent>
            <TabsContent forceMount value="prompt" className={SECTION}>
              <SectionHead title="Instructions">The system prompt: how the agent behaves.</SectionHead>
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="prebuilt-prompt">System prompt</Label>
            {edited && (
              <Button type="button" variant="link" className="h-11 px-0 md:h-6" onClick={() => setInstructions(loaded.defaultInstructions)}>
                Reset to default
              </Button>
            )}
          </div>
          <VoiceTextarea id="prebuilt-prompt" rows={18} value={instructions} onChange={(event) => setInstructions(event.target.value)} className="max-h-[48dvh] font-mono text-base md:text-xs" />
          {edited && <p className="text-xs text-muted-foreground">Your version replaces the app&apos;s, including its future improvements, until you reset it.</p>}
        </div>
            </TabsContent>
            <TabsContent forceMount value="tools" className={SECTION}>
              <SectionHead title="Tools">What the agent can read and change in your apps.</SectionHead>
              <ToolsSection {...section} />
            </TabsContent>
            <TabsContent forceMount value="cards" className={SECTION}>
              <SectionHead title="Cards">How it shows data beside the chat. Each card is its own tool.</SectionHead>
              <CardsSection {...section} canWriteCards={loaded.canWriteCards} />
            </TabsContent>
            <TabsContent forceMount value="memory" className={SECTION}>
              <SectionHead title="Memory">What it remembers and reads about you. The chat&apos;s Memory panel has the same switches.</SectionHead>
              <MemorySection value={memory} onChange={setMemory} />
            </TabsContent>
            <TabsContent forceMount value="form" className={SECTION}>
              <SectionHead title="Chat form">Shown first in a new chat. You can always skip it and type instead.</SectionHead>
              <ChatFormSection {...section} />
            </TabsContent>
            <TabsContent forceMount value="chat" className={SECTION}>
              <SectionHead title="Chat">Extras in a conversation.</SectionHead>
              <ChatSection {...section} />
            </TabsContent>
          </div>
        </Tabs>
      ) : (
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
          {model}
          <p className="text-sm text-muted-foreground">A coach&apos;s prompt is built from its skill. Change its goal, focus and coaching style with Edit.</p>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2 border-t p-3">
        <div className="min-w-0 flex-1 text-xs">
          {error ? (
            <p role="alert" className="text-destructive">{error}</p>
          ) : section && changes > 0 ? (
            <p className="text-muted-foreground">
              {changes} {changes === 1 ? "section differs" : "sections differ"} from the default.{" "}
              <Button type="button" variant="link" className="h-11 px-0 text-xs md:h-6" onClick={resetAll}>Reset all</Button>
            </p>
          ) : (
            <p className="text-muted-foreground">Using the app&apos;s defaults.</p>
          )}
        </div>
        <Button type="button" variant="outline" className="h-11 md:h-8" disabled={pending} onClick={close}>Cancel</Button>
        <Button type="submit" className="h-11 md:h-8" disabled={pending}>{pending ? "Saving…" : turnOn ? "Turn on" : "Save"}</Button>
      </div>
    </form>
  );
}
