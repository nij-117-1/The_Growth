"use client";

// src/features/ai/components/profiles-manager.tsx
/**
 * Lists the user's model profiles and lets them add, edit, delete, and set the default for each
 * tier (light or complex). Keys are never shown; the field stays empty and the placeholder says
 * whether one is saved.
 */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Pencil, Plus, Star, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { SecretInput } from "./secret-input";
import { Label } from "@/components/ui/label";
import { deleteAiProfile, saveAiProfile, setDefaultAiProfile } from "../actions/profiles";
import {
  AI_PROFILES_CHANGED_EVENT,
  DEFAULT_MODEL_TIER,
  MODEL_TIER_HINTS,
  MODEL_TIER_LABELS,
  MODEL_TIERS,
  type AiProfileView,
  type ModelTier,
  type TierDefaults,
} from "../types";

interface ProfilesManagerProps {
  profiles: AiProfileView[];
  defaults: TierDefaults;
  sharedConfigured: boolean;
}

type Editing = AiProfileView | "new" | null;

export function ProfilesManager({ profiles, defaults, sharedConfigured }: ProfilesManagerProps) {
  const router = useRouter();
  const [editing, setEditing] = useState<Editing>(null);
  const [pending, startTransition] = useTransition();

  function refreshEverywhere() {
    router.refresh();
    window.dispatchEvent(new Event(AI_PROFILES_CHANGED_EVENT));
  }

  function makeDefault(profile: AiProfileView) {
    startTransition(async () => {
      const result = await setDefaultAiProfile(profile.id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(`Default ${MODEL_TIER_LABELS[profile.tier].toLowerCase()} model updated.`);
      refreshEverywhere();
    });
  }

  function remove(profile: AiProfileView) {
    if (!window.confirm(`Delete the profile "${profile.name}"? Pages that used it will fall back to the default.`)) return;
    startTransition(async () => {
      const result = await deleteAiProfile(profile.id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Profile deleted.");
      refreshEverywhere();
    });
  }

  return (
    <div className="grid gap-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          Mark each model as light (fast, low cost) or complex (most capable). Each page uses the light and complex
          models chosen in the top bar. Pages without a choice use the default for that tier.
        </p>
        <Button className="h-11 sm:h-8 max-lg:pointer-coarse:h-11" onClick={() => setEditing("new")}>
          <Plus aria-hidden="true" />
          Add profile
        </Button>
      </div>

      <div className="grid gap-1 text-sm sm:grid-cols-2" aria-label="Default models">
        {MODEL_TIERS.map((tier) => {
          const def = profiles.find((p) => p.id === defaults[tier]);
          return (
            <p key={tier} className="text-muted-foreground">
              <span className="font-medium text-foreground">Default {MODEL_TIER_LABELS[tier].toLowerCase()}: </span>
              {def ? def.name : "not set"}
            </p>
          );
        })}
      </div>

      {profiles.length === 0 && (
        <Card>
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            No model profiles yet.
            {sharedConfigured
              ? " The admin shared key is available in the top bar, or add your own profile."
              : " Add a profile with your model name and API key."}
          </CardContent>
        </Card>
      )}

      {profiles.map((profile) => (
        <Card key={profile.id}>
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="min-w-0 font-semibold wrap-anywhere">{profile.name}</h3>
                <Badge variant="outline">{MODEL_TIER_LABELS[profile.tier]}</Badge>
                {profile.isDefault && <Badge>Default {MODEL_TIER_LABELS[profile.tier].toLowerCase()}</Badge>}
                <Badge variant={profile.hasApiKey ? "secondary" : "outline"}>
                  {profile.hasApiKey ? "Key saved" : "No key"}
                </Badge>
              </div>
              <p className="break-all text-sm text-muted-foreground">
                <span className="font-medium text-foreground">{profile.modelName}</span>
                {" · "}
                {profile.customEndpoint ? "Custom endpoint" : "OpenAI default endpoint"}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {!profile.isDefault && (
                <Button variant="outline" className="h-11 flex-1 sm:h-8 sm:flex-none max-lg:pointer-coarse:h-11" onClick={() => makeDefault(profile)} disabled={pending}>
                  <Star aria-hidden="true" />
                  Make default {MODEL_TIER_LABELS[profile.tier].toLowerCase()}
                </Button>
              )}
              <Button variant="outline" size="icon" className="size-11 sm:size-8 max-lg:pointer-coarse:size-11" onClick={() => setEditing(profile)} disabled={pending} aria-label={`Edit ${profile.name}`}>
                <Pencil aria-hidden="true" />
              </Button>
              <Button variant="outline" size="icon" className="size-11 text-destructive sm:size-8 max-lg:pointer-coarse:size-11" onClick={() => remove(profile)} disabled={pending} aria-label={`Delete ${profile.name}`}>
                <Trash2 aria-hidden="true" />
              </Button>
            </div>
          </CardContent>
        </Card>
      ))}

      {editing && (
        <ProfileDialog
          key={editing === "new" ? "new" : editing.id}
          editing={editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            refreshEverywhere();
          }}
        />
      )}
    </div>
  );
}

interface ProfileDialogProps {
  editing: Exclude<Editing, null>;
  onClose: () => void;
  onSaved: () => void;
}

function ProfileDialog({ editing, onClose, onSaved }: ProfileDialogProps) {
  const existing = editing === "new" ? null : editing;
  const [name, setName] = useState(existing?.name ?? "");
  const [modelName, setModelName] = useState(existing?.modelName ?? "");
  // Undefined means untouched: the saved address is kept and never sent to the browser.
  const [baseUrl, setBaseUrl] = useState<string | undefined>(undefined);
  const [tier, setTier] = useState<ModelTier>(existing?.tier ?? DEFAULT_MODEL_TIER);
  const [apiKey, setApiKey] = useState("");
  const [pending, startTransition] = useTransition();

  function submit() {
    startTransition(async () => {
      const result = await saveAiProfile({
        id: existing?.id,
        name,
        modelName,
        baseUrl,
        tier,
        apiKey,
      });
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(existing ? "Profile updated." : "Profile added.");
      onSaved();
    });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[100svh] overflow-y-auto max-lg:max-h-[90dvh] sm:max-w-md max-lg:pointer-coarse:*:data-[slot=dialog-close]:size-11">
        <DialogHeader className="max-lg:pr-10">
          <DialogTitle>{existing ? "Edit model profile" : "Add model profile"}</DialogTitle>
          <DialogDescription>
            Any OpenAI-compatible model works. Your key is encrypted on the server and never shown again.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="profile-tier">Model type</Label>
            <Select value={tier} onValueChange={(value) => setTier(value as ModelTier)}>
              <SelectTrigger id="profile-tier" className="h-11 w-full text-base md:h-8 md:text-sm max-lg:pointer-coarse:h-11 max-lg:pointer-coarse:text-base">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {MODEL_TIERS.map((option) => (
                  <SelectItem key={option} value={option} className="max-lg:min-h-11">
                    {MODEL_TIER_LABELS[option]}: {MODEL_TIER_HINTS[option]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="profile-name">Profile name</Label>
            <Input className="h-11 text-base md:h-8 md:text-sm max-lg:pointer-coarse:h-11 max-lg:pointer-coarse:text-base" id="profile-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Fast drafts" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="profile-model">Model name</Label>
            <Input
              className="h-11 text-base md:h-8 md:text-sm max-lg:pointer-coarse:h-11 max-lg:pointer-coarse:text-base"
              id="profile-model"
              value={modelName}
              onChange={(e) => setModelName(e.target.value)}
              placeholder="gpt-4o-mini"
              autoComplete="off"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="profile-base">Base URL (optional)</Label>
            <Input
              className="h-11 text-base md:h-8 md:text-sm max-lg:pointer-coarse:h-11 max-lg:pointer-coarse:text-base"
              inputMode="url"
              id="profile-base"
              value={baseUrl ?? ""}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder={existing?.customEndpoint && baseUrl === undefined ? "Saved. Type a new address to replace it." : "https://api.openai.com/v1"}
              autoComplete="off"
            />
            {existing?.customEndpoint && (
              <Button
                variant="outline"
                className="h-11 justify-self-start sm:h-8 max-lg:pointer-coarse:h-11"
                onClick={() => setBaseUrl("")}
                disabled={pending}
              >
                Use the default OpenAI endpoint
              </Button>
            )}
          </div>
          <div className="grid gap-2">
            <Label htmlFor="profile-key">API key</Label>
            <SecretInput
              id="profile-key"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={existing?.hasApiKey ? "Saved. Enter a new key to replace it." : "sk-..."}
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" className="h-11 sm:h-8 max-lg:pointer-coarse:h-11" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button className="h-11 sm:h-8 max-lg:pointer-coarse:h-11" onClick={submit} disabled={pending || !name.trim() || !modelName.trim()}>
            {pending ? "Saving..." : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
