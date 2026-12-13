import { Metadata } from "next";
import { SetPageTitle } from "@/features/navigation/components/SetPageTitle";
import { ChatbotPage } from "@/features/tools/chatbot/components/ChatbotPage";

export const metadata: Metadata = {
  title: "Chatbot | Tools",
  description: "Chat with a persona. Each persona has its own system prompt, model settings, and saved chats.",
};

export default function ChatbotRoutePage() {
  return (
    <>
      <SetPageTitle title="Chatbot" />
      <ChatbotPage />
    </>
  );
}
