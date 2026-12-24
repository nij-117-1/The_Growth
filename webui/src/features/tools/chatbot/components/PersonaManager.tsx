"use client";

// src/features/tools/chatbot/components/PersonaManager.tsx
/** Lists personas and opens the editor to create, edit, duplicate, or delete them. */
import { useState } from "react";
import { Copy, MessageSquare, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import type { ChatbotController } from "../hooks/useChatbot";
import { makeId } from "../lib/ids";
import { createPersona, duplicatePersona, updatePersona } from "../lib/persona-model";
import type { Persona, PersonaDraft } from "../types";
import { PersonaEditorDialog } from "./PersonaEditorDialog";

export function PersonaManager({ chat, onChat }: { chat: ChatbotController; onChat: (personaId: string) => void }) {
  const { personas, settings, threads, defaultPersonaId, sending } = chat;
  const [editing, setEditing] = useState<Persona | "new" | null>(null);
  const [busy, setBusy] = useState(false);

  const persist = async (next: Persona[], message: string) => {
    setBusy(true);
    const problem = await chat.savePersonas(next);
    setBusy(false);
    if (!problem) toast.success(message);
    return problem;
  };

  const persistOrToast = async (next: Persona[], message: string) => {
    const problem = await persist(next, message);
    if (problem) toast.error(problem);
  };

  const handleSave = async (draft: PersonaDraft) => {
    const now = new Date().toISOString();
    const next =
      editing === "new" || editing === null
        ? [...personas, createPersona(draft, makeId("persona"), now)]
        : personas.map((p) => (p.id === editing.id ? updatePersona(p, draft, now) : p));
    const problem = await persist(next, editing === "new" ? "Persona created." : "Persona saved.");
    if (!problem) setEditing(null);
    return problem;
  };

  const handleDelete = (persona: Persona) => {
    const count = threads.filter((t) => t.personaId === persona.id).length;
    const chats = count === 0 ? "" : ` and its ${count} saved ${count === 1 ? "chat" : "chats"}`;
    if (!window.confirm(`Delete "${persona.name}"${chats}? This cannot be undone.`)) return;
    void persistOrToast(personas.filter((p) => p.id !== persona.id), "Persona deleted.");
  };

  const handleMakeDefault = (persona: Persona) => {
    void chat.saveSettings({ ...settings, defaultPersonaId: persona.id }).then((problem) => {
      if (problem) toast.error(problem);
      else toast.success(`${persona.name} is now the default.`);
    });
  };

  const iconClass = "size-11 sm:size-11 lg:size-8";

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-muted-foreground">
          A persona is a saved set of instructions, for example “a patient maths tutor”. Each keeps its own chats.
        </p>
        <Button className="h-11 shrink-0 sm:h-11 lg:h-9" onClick={() => setEditing("new")}>
          <Plus className="size-4" /> New persona
        </Button>
      </div>

      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {personas.map((persona) => {
          const isDefault = persona.id === defaultPersonaId;
          return (
            <li key={persona.id} className="min-w-0">
              <Card className="h-full">
                <CardHeader>
                  <CardTitle className="flex min-w-0 items-center gap-2 text-base">
                    <span aria-hidden>{persona.avatar}</span>
                    <span className="truncate">{persona.name}</span>
                    {isDefault && <Badge variant="secondary">Default</Badge>}
                  </CardTitle>
                  <CardDescription className="line-clamp-2">{persona.description || "No description."}</CardDescription>
                </CardHeader>
                <CardContent className="flex-1">
                  <p className="line-clamp-3 break-words text-xs text-muted-foreground">{persona.systemPrompt || "No system prompt."}</p>
                </CardContent>
                <CardFooter className="flex flex-wrap items-center gap-1">
                  <Button size="sm" className="mr-auto h-11 sm:h-11 lg:h-8" onClick={() => onChat(persona.id)} disabled={sending && persona.id !== chat.activePersona?.id} aria-label={`Chat with ${persona.name}`}>
                    <MessageSquare className="size-3.5" /> Chat
                  </Button>
                  <Button variant="ghost" size="icon" className={iconClass} onClick={() => setEditing(persona)} aria-label={`Edit ${persona.name}`} title="Edit">
                    <Pencil className="size-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className={iconClass} onClick={() => void persistOrToast([...personas, duplicatePersona(persona, makeId("persona"), new Date().toISOString())], "Persona duplicated.")} disabled={busy} aria-label={`Duplicate ${persona.name}`} title="Duplicate">
                    <Copy className="size-4" />
                  </Button>
                  <Button variant="ghost" size="icon" className={iconClass} onClick={() => handleMakeDefault(persona)} disabled={isDefault} aria-label={isDefault ? `${persona.name} is the default` : `Make ${persona.name} default`} title={isDefault ? "Default persona" : "Make default"}>
                    <Star className={isDefault ? "size-4 fill-current" : "size-4"} />
                  </Button>
                  <Button variant="ghost" size="icon" className={iconClass} onClick={() => handleDelete(persona)} disabled={busy || sending || personas.length <= 1} aria-label={`Delete ${persona.name}`} title={personas.length <= 1 ? "Keep at least one persona" : "Delete"}>
                    <Trash2 className="size-4" />
                  </Button>
                </CardFooter>
              </Card>
            </li>
          );
        })}
      </ul>

      {editing !== null && (
        <PersonaEditorDialog
          key={editing === "new" ? "new" : editing.id}
          persona={editing === "new" ? null : editing}
          onCancel={() => setEditing(null)}
          onSave={handleSave}
        />
      )}
    </div>
  );
}
