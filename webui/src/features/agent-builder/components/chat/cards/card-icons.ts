import { HelpCircle, List, ListOrdered, MessageSquareText, Table2, type LucideIcon } from "lucide-react";
import type { CardToolName } from "../../../lib/cards";

export const CARD_ICONS: Record<CardToolName, LucideIcon> = {
  show_table: Table2,
  show_steps: ListOrdered,
  show_quiz: HelpCircle,
  show_ideas: List,
  show_posts: MessageSquareText,
};
