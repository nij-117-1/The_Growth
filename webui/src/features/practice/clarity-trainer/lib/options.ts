// src/features/practice/clarity-trainer/lib/options.ts
/**
 * Form options for the Clarity Trainer. "random" lets the model choose; the Custom fields add
 * an "Other / Custom" entry that takes free text.
 */
import type { FieldOption } from "@/features/learning/explainer/components/fields";

export const difficultyOptions: FieldOption[] = [
  { value: "random", label: "Random" },
  { value: "easy", label: "Easy" },
  { value: "medium", label: "Medium" },
  { value: "hard", label: "Hard" },
  { value: "advanced", label: "Advanced" },
];

export const categoryOptions: FieldOption[] = [
  { value: "random", label: "Random" },
  { value: "team update", label: "Team Update" },
  { value: "giving feedback", label: "Giving Feedback" },
  { value: "difficult conversation", label: "Difficult Conversation" },
  { value: "pitch or ask", label: "Pitch or Ask" },
  { value: "status report", label: "Status Report" },
  { value: "conflict resolution", label: "Conflict Resolution" },
  { value: "presentation opening", label: "Presentation Opening" },
  { value: "email", label: "Email" },
  { value: "negotiation", label: "Negotiation" },
  { value: "apology", label: "Apology" },
];

export const audienceOptions: FieldOption[] = [
  { value: "random", label: "Random" },
  { value: "manager", label: "Manager" },
  { value: "peer", label: "Peer" },
  { value: "direct report", label: "Direct report" },
  { value: "executive", label: "Executive" },
  { value: "client", label: "Client" },
  { value: "customer", label: "Customer" },
  { value: "investor", label: "Investor" },
  { value: "cross-functional team", label: "Cross-functional team" },
  { value: "new hire", label: "New hire" },
];

export const channelOptions: FieldOption[] = [
  { value: "random", label: "Random" },
  { value: "in person", label: "In person" },
  { value: "video call", label: "Video call" },
  { value: "phone call", label: "Phone call" },
  { value: "chat message", label: "Chat message" },
  { value: "email", label: "Email" },
  { value: "presentation", label: "Presentation" },
  { value: "written memo", label: "Written memo" },
];

export const toneOptions: FieldOption[] = [
  { value: "random", label: "Random" },
  { value: "warm", label: "Warm" },
  { value: "neutral", label: "Neutral" },
  { value: "firm", label: "Firm" },
  { value: "empathetic", label: "Empathetic" },
  { value: "urgent", label: "Urgent" },
];

export const stakesOptions: FieldOption[] = [
  { value: "random", label: "Random" },
  { value: "low", label: "Low" },
  { value: "medium", label: "Medium" },
  { value: "high", label: "High" },
];

export const timeLimitOptions: FieldOption[] = [
  { value: "random", label: "Random" },
  { value: "30", label: "About 30 seconds" },
  { value: "60", label: "About 1 minute" },
  { value: "90", label: "About 90 seconds" },
  { value: "120", label: "About 2 minutes" },
];
