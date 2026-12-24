// src/features/learning/lib/tutor-chat-tools.ts
/**
 * Registry of Tutor Chat tools. It is a mode of Chat, so it has no sidebar entry; the Learning finder still offers it by goal.
 */
import { MessagesSquare } from "lucide-react";
import type { LearningTool } from "./learning-tools";

export const tutorChatTools: LearningTool[] = [
  {
    id: "chat",
    title: "Tutor Chat",
    shortTitle: "Tutor Chat",
    description:
      "A topic-scoped chatbot that explains concepts conversationally and breaks them down each turn.",
    href: "/chat/tutor",
    icon: MessagesSquare,
    accent: "from-amber-500/15 to-orange-500/15 text-amber-500",
  },
];
