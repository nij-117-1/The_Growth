"use client";

/** The model and system prompt of one prebuilt agent, shown when it is switched on and from its card. */
import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SHARED_PROFILE_ID, SHARED_PROFILE_NAME } from "@/features/ai/types";
import { VoiceTextarea } from "@/features/voice";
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
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-2xl">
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
    <>
      <DialogHeader>
        <DialogTitle>{props.name}</DialogTitle>
        <DialogDescription role={loaded ? "alert" : "status"}>{loaded ? loaded.error : "Loading the settings…"}</DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button variant="outline" className="h-11 md:h-8" onClick={props.close}>Close</Button>
      </DialogFooter>
    </>
  );
}

function Form({ id, name, turnOn, close, loaded }: BodyProps & { loaded: LoadedPrebuiltSettings }) {
  const known = loaded.profiles.some((profile) => profile.id === loaded.profileId) || (loaded.sharedConfigured && loaded.profileId === SHARED_PROFILE_ID);
  const [profileId, setProfileId] = useState(known ? loaded.profileId : CHAT_MODEL);
  const [instructions, setInstructions] = useState(loaded.instructions);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const edited = instructions.trim() !== loaded.defaultInstructions.trim();

  function submit(event: React.FormEvent) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const result = await savePrebuiltSettingsAction(id, { profileId: profileId === CHAT_MODEL ? "" : profileId, instructions }, turnOn).catch(() => ({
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

  return (
    <form onSubmit={submit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>{turnOn ? `Turn on ${name}` : `${name} settings`}</DialogTitle>
        <DialogDescription>These apply only to you. Keep the defaults if you are not sure.</DialogDescription>
      </DialogHeader>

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

      {loaded.canEditPrompt ? (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="prebuilt-prompt">System prompt</Label>
            {edited && (
              <Button type="button" variant="link" className="h-11 px-0 md:h-6" onClick={() => setInstructions(loaded.defaultInstructions)}>
                Reset to default
              </Button>
            )}
          </div>
          <VoiceTextarea id="prebuilt-prompt" rows={10} value={instructions} onChange={(event) => setInstructions(event.target.value)} className="max-h-[40dvh] font-mono text-base md:text-xs" />
          {edited && <p className="text-xs text-muted-foreground">Your version replaces the app&apos;s, including its future improvements, until you reset it.</p>}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">A coach&apos;s prompt is built from its skill. Change its goal, focus and coaching style with Edit.</p>
      )}

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <DialogFooter>
        <Button type="button" variant="outline" className="h-11 md:h-8" disabled={pending} onClick={close}>Cancel</Button>
        <Button type="submit" className="h-11 md:h-8" disabled={pending}>{pending ? "Saving…" : turnOn ? "Turn on" : "Save"}</Button>
      </DialogFooter>
    </form>
  );
}
