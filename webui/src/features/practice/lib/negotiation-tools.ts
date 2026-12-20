// src/features/practice/lib/negotiation-tools.ts
/**
 * Tool registry for the Negotiation Practice app.
 */
import type { LearningTool } from "@/features/learning/lib/learning-tools";
import { Handshake } from "lucide-react";

export const negotiationTools: LearningTool[] = [
  {
    id: "negotiation",
    title: "Negotiation Practice",
    shortTitle: "Negotiation",
    description: "Bargain with an AI opponent, and get a coach to review your drafts before you send them.",
    href: "/practice/negotiation",
    icon: Handshake,
    accent: "from-green-500/15 to-emerald-500/15 text-green-500",
  },
];
