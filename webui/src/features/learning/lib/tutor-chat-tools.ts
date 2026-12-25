// src/features/learning/lib/tutor-chat-tools.ts
/**
 * The Tutor agent in Chat. It has no sidebar entry; the Learning finder offers it by goal.
 */
import { MessagesSquare } from "lucide-react";
import { TUTOR_HREF } from "@/features/chat/lib/chat-modes";
import type { LearningTool } from "./learning-tools";

export const tutorChatTools: LearningTool[] = [
  {
    id: "chat",
    title: "Tutor",
    shortTitle: "Tutor",
    description:
      "A tutor agent that explains a topic over many turns, quizzes you, and lists the key concepts.",
    href: TUTOR_HREF,
    icon: MessagesSquare,
    accent: "from-amber-500/15 to-orange-500/15 text-amber-500",
  },
];
