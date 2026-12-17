// src/features/learning/lib/tool-section.ts
/**
 * Shared shape for a group of tools in any area (Learning, Practice, Linguistic, Tools).
 * Each area defines its sections once. The sidebar and the area's All page both read them,
 * so their names and order always match.
 */
import type { LucideIcon } from "lucide-react";
import type { LearningTool } from "@/features/learning/lib/learning-tools";

/** A sidebar link to a hub page (for example "All Tools"), not a tool. */
export interface ToolHub {
  label: string;
  href: string;
  icon: LucideIcon;
}

export interface ToolSection {
  id: string;
  /** Group name. Omit for a standalone page with no category. */
  label?: string;
  /** Sidebar dropdown group. Only Learning uses it so far. */
  collapsible?: boolean;
  /** Hub links shown first in the sidebar and as links in the section heading. */
  hubs?: ToolHub[];
  tools: LearningTool[];
}
