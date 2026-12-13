"use client";

// src/features/ai/components/profiles-manager.tsx
/**
 * Lists the user's model profiles and lets them add, edit, delete, and set the default.
 * Keys are never shown; the field stays empty and the placeholder says whether one is saved.
 */
import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Pencil, Plus, Star, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { deleteAiProfile, saveAiProfile, setDefaultAiProfile } from "../actions/profiles";
import { AI_PROFILES_CHANGED_EVENT, type AiProfileView } from "../types";

interface ProfilesManagerProps {
  profiles: AiProfileView[];
  sharedConfigured: boolean;
}

type Editing = AiProfileView | "new" | null;

export function ProfilesManager({ profiles, sharedConfigured }: ProfilesManagerProps) {
  const router = useRouter();
  const [editing, setEditing] = useState<Editing>(null);
  const [pending, startTransition] = useTransition();

  function refreshEverywhere() {
    router.refresh();
    window.dispatchEvent(new Event(AI_PROFILES_CHANGED_EVENT));
  }

  function makeDefault(id: string) {
    startTransition(async () => {
      const result = await setDefaultAiProfile(id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success("Default model updated.");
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
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">
          Each page uses the model chosen in the top bar. Pages without a choice use your default.
        </p>
        <Button onClick={() => setEditing("new")}>
          <Plus className="mr-1 h-4 w-4" />
          Add profile
        </Button>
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
          <CardContent className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h3 className="font-semibold">{profile.name}</h3>
                {profile.isDefault && <Badge>Default</Badge>}
              </div>
              <p className="truncate text-sm text-muted-foreground">
                {profile.modelName}
                {profile.baseUrl ? ` · ${profile.baseUrl}` : " · OpenAI"}
                {profile.hasApiKey ? " · key saved" : " · no key"}
              </p>
            </div>
            <div className="flex items-center gap-1">
              {!profile.isDefault && (
                <Button variant="outline" size="sm" onClick={() => makeDefault(profile.id)} disabled={pending}>
                  <Star className="mr-1 h-3.5 w-3.5" />
                  Make default
                </Button>
              )}
              <Button variant="ghost" size="sm" onClick={() => setEditing(profile)} disabled={pending} aria-label={`Edit ${profile.name}`}>
                <Pencil className="h-3.5 w-3.5" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => remove(profile)} disabled={pending} aria-label={`Delete ${profile.name}`}>
                <Trash2 className="h-3.5 w-3.5" />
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
  const [baseUrl, setBaseUrl] = useState(existing?.baseUrl ?? "");
  const [apiKey, setApiKey] = useState("");
  const [pending, startTransition] = useTransition();

  function submit() {
    startTransition(async () => {
      const result = await saveAiProfile({
        id: existing?.id,
        name,
        modelName,
        baseUrl,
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
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{existing ? "Edit model profile" : "Add model profile"}</DialogTitle>
          <DialogDescription>
            Any OpenAI-compatible model works. Your key is encrypted on the server and never shown again.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4">
          <div className="grid gap-2">
            <Label htmlFor="profile-name">Profile name</Label>
            <Input id="profile-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Fast drafts" />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="profile-model">Model name</Label>
            <Input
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
              id="profile-base"
              value={baseUrl}
              onChange={(e) => setBaseUrl(e.target.value)}
              placeholder="https://api.openai.com/v1"
              autoComplete="off"
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="profile-key">API key</Label>
            <Input
              id="profile-key"
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder={existing?.hasApiKey ? "Saved. Enter a new key to replace it." : "sk-..."}
              autoComplete="new-password"
            />
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose} disabled={pending}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={pending}>
            {pending ? "Saving..." : "Save"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
