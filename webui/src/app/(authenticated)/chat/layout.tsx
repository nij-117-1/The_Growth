// src/app/(authenticated)/chat/layout.tsx
import { ChatModeBar } from "@/features/chat/components/ChatModeBar";

export default function ChatLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="contents [--chat-bar:3.5rem] md:[--chat-bar:3rem]">
      <ChatModeBar />
      {children}
    </div>
  );
}
