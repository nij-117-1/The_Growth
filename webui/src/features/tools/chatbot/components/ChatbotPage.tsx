"use client";

// src/features/tools/chatbot/components/ChatbotPage.tsx
/** Chatbot page: chat with a persona, manage personas, and change chatbot settings. */
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useChatbot } from "../hooks/useChatbot";
import { ChatView } from "./ChatView";
import { ChatbotSettingsForm } from "./ChatbotSettingsForm";
import { PersonaManager } from "./PersonaManager";

export function ChatbotPage() {
  const chat = useChatbot();

  if (!chat.loaded) return <p className="text-sm text-muted-foreground">Loading chatbot…</p>;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-4">
      {chat.error && (
        <Alert variant="destructive">
          <AlertDescription>{chat.error}</AlertDescription>
        </Alert>
      )}
      <Tabs defaultValue="chat">
        <TabsList>
          <TabsTrigger value="chat">Chat</TabsTrigger>
          <TabsTrigger value="personas">Personas</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>
        <TabsContent value="chat" className="pt-4">
          <ChatView chat={chat} />
        </TabsContent>
        <TabsContent value="personas" className="pt-4">
          <PersonaManager chat={chat} />
        </TabsContent>
        <TabsContent value="settings" className="pt-4">
          <ChatbotSettingsForm chat={chat} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
