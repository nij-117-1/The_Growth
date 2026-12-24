"use client";

// src/features/tools/chatbot/components/ChatbotPage.tsx
/** Chatbot page: chat with a persona, manage personas, and change chatbot settings. */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useChatbot } from "../hooks/useChatbot";
import { ChatView } from "./ChatView";
import { ChatbotSettingsForm } from "./ChatbotSettingsForm";
import { PersonaManager } from "./PersonaManager";

export function ChatbotPage() {
  const chat = useChatbot();
  const [tab, setTab] = useState("chat");

  let body;
  if (!chat.loaded) {
    body = <p role="status" className="text-sm text-muted-foreground">Loading chatbot…</p>;
  } else if (chat.loadFailed) {
    body = (
      <div className="space-y-3">
        <p role="alert" className="text-sm text-destructive">Your chatbot data could not be loaded. {chat.error}</p>
        <Button variant="outline" className="h-11 sm:h-11 lg:h-9" onClick={() => window.location.reload()}>Reload</Button>
      </div>
    );
  }

  return (
    <Tabs value={tab} onValueChange={setTab} className="mx-auto w-full max-w-6xl gap-4">
      <header className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0 max-sm:sr-only">
          <h1 className="text-xl font-semibold tracking-tight">Persona chat</h1>
          <p className="text-sm text-muted-foreground">Chat with AI personas you set up, such as a tutor or an editor. Chats are saved.</p>
        </div>
        {!body && (
          <TabsList className="w-full shrink-0 group-data-horizontal/tabs:h-[50px] sm:w-fit lg:group-data-horizontal/tabs:h-9">
            <TabsTrigger value="chat" className="h-full sm:px-3">Chat</TabsTrigger>
            <TabsTrigger value="personas" className="h-full sm:px-3">Personas</TabsTrigger>
            <TabsTrigger value="settings" className="h-full sm:px-3">Settings</TabsTrigger>
          </TabsList>
        )}
      </header>
      {body ?? (
        <>
          <TabsContent value="chat">
            <ChatView chat={chat} onManagePersonas={() => setTab("personas")} />
          </TabsContent>
          <TabsContent value="personas">
            <PersonaManager
              chat={chat}
              onChat={(id) => {
                if (id !== chat.activePersona?.id) chat.selectPersona(id);
                setTab("chat");
              }}
            />
          </TabsContent>
          <TabsContent value="settings">
            <ChatbotSettingsForm chat={chat} />
          </TabsContent>
        </>
      )}
    </Tabs>
  );
}
