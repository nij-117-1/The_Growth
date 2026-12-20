"use client";

// src/features/tools/chatbot/components/PersonaManager.tsx
/** Lists personas and opens the editor to create, edit, duplicate, or delete them. */
import { useState } from "react";
import { Copy, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { makeId } from "../lib/ids";
import { createPersona, duplicatePersona, updatePersona } from "../lib/persona-model";
import type { ChatbotController } from "../hooks/useChatbot";
import type { Persona, PersonaDraft } from "../types";
import { PersonaEditorDialog } from "./PersonaEditorDialog";

export function PersonaManager({ chat }: { chat: ChatbotController }) {
  const { personas, settings } = chat;
  const [editing, setEditing] = useState<Persona | "new" | null>(null);

  const persist = async (next: Persona[], message: string) => {
    const problem = await chat.savePersonas(next);
    if (problem) toast.error(problem);
    else toast.success(message);
    return !problem;
  };

  const handleSave = async (draft: PersonaDraft) => {
    const now = new Date().toISOString();
    const next =
      editing === "new" || editing === null
        ? [...personas, createPersona(draft, makeId("persona"), now)]
        : personas.map((p) => (p.id === editing.id ? updatePersona(p, draft, now) : p));
    const saved = await persist(next, editing === "new" ? "Persona created." : "Persona saved.");
    if (saved) setEditing(null);
  };

  const handleDuplicate = (persona: Persona) =>
    persist([...personas, duplicatePersona(persona, makeId("persona"), new Date().toISOString())], "Persona duplicated.");

  const handleDelete = (persona: Persona) => {
    if (personas.length <= 1) {
      toast.error("Keep at least one persona.");
      return;
    }
    if (!window.confirm(`Delete "${persona.name}" and its chats?`)) return;
    void persist(personas.filter((p) => p.id !== persona.id), "Persona deleted.");
  };

  const handleMakeDefault = (persona: Persona) => {
    void chat.saveSettings({ ...settings, defaultPersonaId: persona.id }).then((problem) => {
      if (problem) toast.error(problem);
      else toast.success(`${persona.name} is now the default.`);
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm text-muted-foreground">Each persona has its own system prompt, model settings, and saved chats.</p>
        <Button className="h-11 md:h-9" onClick={() => setEditing("new")}>
          <Plus className="size-4" /> New persona
        </Button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {personas.map((persona) => {
          const isDefault = persona.id === settings.defaultPersonaId || (!settings.defaultPersonaId && persona === personas[0]);
          return (
            <Card key={persona.id}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base">
                  <span aria-hidden>{persona.avatar}</span>
                  <span className="truncate">{persona.name}</span>
                  {isDefault && <Badge variant="secondary">Default</Badge>}
                </CardTitle>
                <CardDescription className="line-clamp-2">{persona.description || "No description."}</CardDescription>
              </CardHeader>
              <CardContent>
                <p className="line-clamp-3 text-xs text-muted-foreground">{persona.systemPrompt || "No system prompt."}</p>
              </CardContent>
              <CardFooter className="flex flex-wrap gap-1">
                <Button variant="outline" size="sm" className="h-11 max-sm:w-11 max-sm:px-0 sm:h-8" onClick={() => setEditing(persona)} aria-label={`Edit ${persona.name}`}>
                  <Pencil className="size-3.5" /> <span className="max-sm:sr-only">Edit</span>
                </Button>
                <Button variant="ghost" size="sm" className="h-11 max-sm:w-11 max-sm:px-0 sm:h-8" onClick={() => void handleDuplicate(persona)} aria-label={`Duplicate ${persona.name}`}>
                  <Copy className="size-3.5" /> <span className="max-sm:sr-only">Duplicate</span>
                </Button>
                {!isDefault && (
                  <Button variant="ghost" size="sm" className="h-11 sm:h-8" onClick={() => handleMakeDefault(persona)} aria-label={`Make ${persona.name} default`}>
                    <Star className="size-3.5" /> Make default
                  </Button>
                )}
                <Button variant="ghost" size="sm" className="h-11 max-sm:w-11 max-sm:px-0 sm:h-8" onClick={() => handleDelete(persona)} aria-label={`Delete ${persona.name}`}>
                  <Trash2 className="size-3.5" />
                </Button>
              </CardFooter>
            </Card>
          );
        })}
      </div>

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
